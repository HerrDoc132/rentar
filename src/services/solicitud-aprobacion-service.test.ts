import { beforeEach, describe, expect, it, vi } from 'vitest';

type Valores = Record<string, unknown>;
type Correo = { para: string; asunto: string; html: string };

const m = vi.hoisted(() => {
  const usar = (...valores: unknown[]) => void valores;
  const selectChain = {
    from: vi.fn((tabla: unknown) => { usar(tabla); return selectChain; }),
    innerJoin: vi.fn((tabla: unknown) => { usar(tabla); return selectChain; }),
    leftJoin: vi.fn((tabla: unknown) => { usar(tabla); return selectChain; }),
    where: vi.fn((condicion: unknown) => { usar(condicion); return selectChain; }),
    orderBy: vi.fn((orden: unknown) => { usar(orden); return selectChain; }),
    limit: vi.fn(async (limite?: number) => { usar(limite); return [] as unknown[]; }),
  };
  const whereUpdate = vi.fn(async (condicion: unknown) => { usar(condicion); return [] as unknown[]; });
  const setUpdate = vi.fn((valores: Valores) => {
    usar(valores);
    return { where: () => ({ returning: whereUpdate }) };
  });
  const returningInsert = vi.fn(async () => [{ id: 99 }] as unknown[]);
  const valuesInsert = vi.fn((valores: Valores) => {
    usar(valores);
    return { returning: returningInsert };
  });
  const whereDelete = vi.fn((condicion: unknown) => {
    usar(condicion);
    return { returning: vi.fn(async () => [{ id: 12 }]) };
  });
  return {
    selectChain, whereUpdate, setUpdate, returningInsert, valuesInsert, whereDelete,
    select: vi.fn((campos?: unknown) => { usar(campos); return selectChain; }),
    insert: vi.fn((tabla: unknown) => { usar(tabla); return { values: valuesInsert }; }),
    update: vi.fn((tabla: unknown) => { usar(tabla); return { set: setUpdate }; }),
    delete: vi.fn((tabla: unknown) => { usar(tabla); return ({ where: whereDelete }); }),
    hash: vi.fn(async (password: string, costo?: number) => { usar(password, costo); return 'hash-temporal'; }),
    compare: vi.fn(async (password: string, hash: string) => { usar(password, hash); return false; }),
    enviarCorreo: vi.fn(async (correo: Correo) => { usar(correo); }),
    registrarAuditoria: vi.fn(async (email: string, accion: string) => { usar(email, accion); }),
    subirArchivo: vi.fn(async (nombre: string, archivo: Blob) => {
      usar(nombre, archivo);
      return 'https://blob.test/requisito.pdf';
    }),
  };
});

vi.mock('@/db/client', () => ({
  db: { select: m.select, insert: m.insert, update: m.update, delete: m.delete },
}));
vi.mock('bcryptjs', () => ({ hash: m.hash, compare: m.compare }));
vi.mock('@/lib/email', () => ({ enviarCorreo: m.enviarCorreo }));
vi.mock('@/lib/auditoria', () => ({ registrarAuditoria: m.registrarAuditoria }));
vi.mock('@/lib/blob', () => ({ subirArchivo: m.subirArchivo }));

import { inquilinos, passwordResetTokens, solicitudes, usuarios } from '@/db/schema';
import {
  aprobarSolicitud, crearRequisito, eliminarRequisito, guardarArchivo,
  listarRequisitos, verificarRequisito,
} from './solicitud-aprobacion-service';

const solicitud = {
  id: 7,
  propiedadId: 3,
  visitanteNombre: 'Juan Pérez',
  visitanteEmail: 'juan@test.com',
  visitanteDni: '12345678',
  estado: 'contactado',
};

const pago = {
  id: 1, solicitudId: 7, tipo: 'pago', descripcion: 'Reserva', verificado: true,
  montoCentavos: 50000, blobUrl: null, verificadoPor: 'admin@test.com', verificadoEn: new Date(),
};
const documento = {
  id: 2, solicitudId: 7, tipo: 'documento', descripcion: 'DNI', verificado: true,
  montoCentavos: null, blobUrl: 'https://blob.test/dni.pdf', verificadoPor: 'admin@test.com', verificadoEn: new Date(),
};

describe('services/solicitud-aprobacion-service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    m.hash.mockResolvedValue('hash-temporal');
    m.compare.mockResolvedValue(false);
    m.selectChain.limit.mockReset().mockResolvedValue([]);
  });

  it('aprueba creando inquilino, usuario inquilino, token de 24 h y correo con la contraseña temporal', async () => {
    m.selectChain.limit
      .mockResolvedValueOnce([solicitud])
      .mockResolvedValueOnce([pago, documento])
      .mockResolvedValueOnce([]);

    const resultado = await aprobarSolicitud(7, 'admin@test.com');

    expect(resultado).toMatchObject({ ok: true, usuarioCreadoId: 99 });

    expect(m.insert.mock.calls.some((c) => c[0] === inquilinos)).toBe(true);
    expect(m.valuesInsert.mock.calls[0][0]).toMatchObject({
      dni: '12345678', nombre: 'Juan Pérez', email: 'juan@test.com',
    });

    expect(m.insert.mock.calls.some((c) => c[0] === usuarios)).toBe(true);
    const valoresUsuario = m.valuesInsert.mock.calls[1][0] as unknown as {
      passwordHash: string; rol: string; inquilinoId: number; activo: boolean;
    };
    expect(valoresUsuario).toMatchObject({ rol: 'inquilino', inquilinoId: 99, activo: true });
    expect(valoresUsuario.passwordHash).toBe('hash-temporal');

    expect(m.insert.mock.calls.some((c) => c[0] === passwordResetTokens)).toBe(true);
    const valoresToken = m.valuesInsert.mock.calls[2][0] as unknown as {
      tokenHash: string; tipo: string; expiraEn: Date;
    };
    expect(valoresToken.tipo).toBe('activacion');
    expect(valoresToken.tokenHash).toMatch(/^[0-9a-f]{64}$/);
    expect(valoresToken.expiraEn.getTime()).toBeGreaterThan(Date.now() + 86_000_000);

    expect(m.update.mock.calls.some((c) => c[0] === solicitudes)).toBe(true);
    expect(m.setUpdate.mock.calls[0][0]).toMatchObject({ estado: 'aprobada', aprobadaPor: 'admin@test.com' });

    const correo = m.enviarCorreo.mock.calls[0][0];
    expect(correo.para).toBe('juan@test.com');
    const temporal = correo.html.split('Contraseña temporal: ')[1].split('<')[0];
    expect(temporal.length).toBeGreaterThanOrEqual(16);
    expect(m.hash).toHaveBeenCalledWith(temporal, 10);
    expect(correo.html).toContain('/cambiar-contraseña?token=');
    expect(correo.html).toContain('24 horas');
    expect(m.registrarAuditoria).toHaveBeenCalledWith(
      'admin@test.com',
      expect.stringContaining('Aprobó la solicitud #7'),
    );
  });

  it('devuelve 409 con el detalle cuando faltan requisitos verificados', async () => {
    m.selectChain.limit
      .mockResolvedValueOnce([solicitud])
      .mockResolvedValueOnce([{ ...pago, verificado: false }]);

    await expect(aprobarSolicitud(7, 'admin@test.com')).rejects.toMatchObject({
      status: 409,
      message: expect.stringContaining('Faltan requisitos.'),
    });
    expect(m.insert).not.toHaveBeenCalled();
    expect(m.enviarCorreo).not.toHaveBeenCalled();
  });

  it('exige email del visitante antes de aprobar', async () => {
    m.selectChain.limit.mockResolvedValueOnce([{ ...solicitud, visitanteEmail: null }]);

    await expect(aprobarSolicitud(7, 'admin@test.com')).rejects.toMatchObject({ status: 400 });
    expect(m.selectChain.limit).toHaveBeenCalledTimes(1);
  });

  it('si el usuario existente está pendiente lo promueve a inquilino y lo vincula', async () => {
    m.selectChain.limit
      .mockResolvedValueOnce([solicitud])
      .mockResolvedValueOnce([pago, documento])
      .mockResolvedValueOnce([{ id: 55, email: 'juan@test.com', rol: 'pendiente', inquilinoId: null }])
      .mockResolvedValueOnce([]);

    const resultado = await aprobarSolicitud(7, 'admin@test.com');

    expect(resultado).toMatchObject({ ok: true, usuarioCreadoId: 55 });
    expect(m.insert.mock.calls.some((c) => c[0] === inquilinos)).toBe(true);
    const indice = m.update.mock.calls.findIndex((c) => c[0] === usuarios);
    expect(indice).toBeGreaterThanOrEqual(0);
    expect(m.setUpdate.mock.calls[indice][0]).toMatchObject({
      rol: 'inquilino', inquilinoId: 99,
    });
    const correo = m.enviarCorreo.mock.calls[0][0];
    expect(correo.html).not.toContain('Contraseña temporal');
    expect(correo.html).toContain('Tu solicitud fue aprobada');
  });

  it('reutiliza el inquilino existente con el mismo email en vez de crear otro', async () => {
    m.selectChain.limit
      .mockResolvedValueOnce([solicitud])
      .mockResolvedValueOnce([pago, documento])
      .mockResolvedValueOnce([{ id: 55, email: 'juan@test.com', rol: 'pendiente', inquilinoId: null }])
      .mockResolvedValueOnce([{ id: 12, email: 'juan@test.com' }]);

    await expect(aprobarSolicitud(7, 'admin@test.com')).resolves.toMatchObject({
      ok: true, usuarioCreadoId: 55,
    });

    expect(m.insert).not.toHaveBeenCalled();
    const indice = m.update.mock.calls.findIndex((c) => c[0] === usuarios);
    expect(m.setUpdate.mock.calls[indice][0]).toMatchObject({
      rol: 'inquilino', inquilinoId: 12,
    });
  });

  it('no cambia el rol de un usuario ya privilegiado', async () => {
    m.selectChain.limit
      .mockResolvedValueOnce([solicitud])
      .mockResolvedValueOnce([pago, documento])
      .mockResolvedValueOnce([{ id: 55, email: 'juan@test.com', rol: 'admin', inquilinoId: null }]);

    await expect(aprobarSolicitud(7, 'admin@test.com')).resolves.toMatchObject({
      ok: true, usuarioCreadoId: 55,
    });

    expect(m.insert).not.toHaveBeenCalled();
    expect(m.update.mock.calls.some((c) => c[0] === usuarios)).toBe(false);
  });

  it('verificarRequisito guarda quién y cuándo verificó, y falla con 404 si no existe', async () => {
    m.whereUpdate.mockResolvedValueOnce([{ id: 2 }]);

    await expect(verificarRequisito(7, 2, true, 'admin@test.com')).resolves.toBeUndefined();
    const valores = m.setUpdate.mock.calls[0][0] as unknown as {
      verificado: boolean; verificadoPor: string; verificadoEn: Date;
    };
    expect(valores.verificado).toBe(true);
    expect(valores.verificadoPor).toBe('admin@test.com');
    expect(valores.verificadoEn).toBeInstanceOf(Date);

    m.whereUpdate.mockResolvedValueOnce([]);
    await expect(verificarRequisito(7, 99, true, 'admin@test.com')).rejects.toMatchObject({ status: 404 });
  });

  it('listarRequisitos devuelve la lista (incluida vacía) sin exponer secretos', async () => {
    m.selectChain.limit.mockResolvedValueOnce([pago, documento]);
    await expect(listarRequisitos(7)).resolves.toEqual([pago, documento]);

    m.selectChain.limit.mockResolvedValueOnce([]);
    await expect(listarRequisitos(8)).resolves.toEqual([]);
  });

  it('guardarArchivo genera el nombre en el servidor y guarda la URL', async () => {
    await expect(guardarArchivo(
      7, 2, new File(['x'], 'dni.pdf', { type: 'application/pdf' }), 'admin@test.com',
    ))
      .resolves.toBe('https://blob.test/requisito.pdf');

    const nombre = m.subirArchivo.mock.calls[0][0];
    expect(nombre).toMatch(/^solicitudes\/7\/requisito-2-\d+-[0-9a-f]+\.pdf$/);
    const valores = m.setUpdate.mock.calls[0][0] as unknown as { blobUrl: string };
    expect(valores.blobUrl).toBe('https://blob.test/requisito.pdf');
  });

  it('crearRequisito y eliminarRequisito usan la solicitud correcta', async () => {
    m.returningInsert.mockResolvedValueOnce([{ id: 12 }]);

    await expect(crearRequisito(
      7, { tipo: 'pago', descripcion: 'Primer mes', montoCentavos: 10000 }, 'admin@test.com',
    ))
      .resolves.toBe(12);
    expect(m.valuesInsert.mock.calls[0][0]).toMatchObject({
      solicitudId: 7, tipo: 'pago', descripcion: 'Primer mes', montoCentavos: 10000,
    });

    await expect(eliminarRequisito(7, 12, 'admin@test.com')).resolves.toBeUndefined();
    expect(m.whereDelete).toHaveBeenCalled();
  });
});
