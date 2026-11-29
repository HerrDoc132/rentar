import { beforeEach, describe, expect, it, vi } from 'vitest';

const m = vi.hoisted(() => {
  const cadena = {
    from: vi.fn(() => cadena),
    where: vi.fn(() => cadena),
    limit: vi.fn(async () => [] as unknown[]),
  };
  return {
    cadena,
    select: vi.fn(() => cadena),
    insert: vi.fn(() => ({ values: vi.fn(() => ({ returning: vi.fn(async () => [{ id: 9 }]) })) })),
    update: vi.fn(() => ({ set: vi.fn(() => ({ where: vi.fn(async () => undefined) })) })),
    delete: vi.fn(() => ({ where: vi.fn(async () => undefined) })),
    enviarCorreo: vi.fn(),
    registrarAuditoria: vi.fn(async () => undefined),
  };
});

vi.mock('@/db/client', () => ({
  db: { select: m.select, insert: m.insert, update: m.update, delete: m.delete },
}));
vi.mock('@/lib/email', () => ({ enviarCorreo: m.enviarCorreo }));
vi.mock('@/lib/auditoria', () => ({ registrarAuditoria: m.registrarAuditoria }));
vi.mock('next/server', () => ({ NextResponse: { json: vi.fn((body: unknown) => body) } }));

import { solicitarRecuperacion } from './password-reset-service';
import { aprobarSolicitud } from './solicitud-aprobacion-service';

describe('fallo de Resend no rompe la operación', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    m.cadena.limit.mockReset().mockResolvedValue([]);
    m.enviarCorreo.mockReset().mockResolvedValue(undefined);
  });

  it('solicitarRecuperacion responde igual aunque falle el correo', async () => {
    m.cadena.limit.mockResolvedValueOnce([{ id: 2, email: 'ana@test.com', nombre: 'Ana' }]);
    m.enviarCorreo.mockRejectedValueOnce(new Error('Resend caído'));

    await expect(solicitarRecuperacion('ana@test.com')).resolves.toBeUndefined();
    expect(m.insert).toHaveBeenCalled();
  });

  it('aprobarSolicitud exige DNI también para usuarios existentes', async () => {
    m.cadena.limit
      .mockResolvedValueOnce([{ id: 5, estado: 'nueva', visitanteEmail: 'existente@test.com', visitanteDni: '' }])
      .mockResolvedValueOnce([
        { tipo: 'pago', verificado: true }, { tipo: 'documento', verificado: true },
      ])
      .mockResolvedValueOnce([{ id: 3, email: 'existente@test.com', rol: 'inquilino', inquilinoId: 4 }]);

    await expect(aprobarSolicitud(5, 'Admin')).rejects.toMatchObject({ status: 400 });
  });

  it('aprobarSolicitud no lanza aunque falle el correo de activación', async () => {
    m.cadena.limit
      .mockResolvedValueOnce([{
      id: 5, estado: 'nueva', visitanteEmail: 'nuevo@test.com', visitanteDni: '12345678', visitanteNombre: 'Nuevo',
    }])
      .mockResolvedValueOnce([
        { tipo: 'pago', verificado: true },
        { tipo: 'documento', verificado: true },
      ])
      .mockResolvedValueOnce([]);
    m.enviarCorreo.mockRejectedValueOnce(new Error('Resend caído'));

    await expect(aprobarSolicitud(5, 'Admin')).resolves.toMatchObject({ ok: true });
  });
});
