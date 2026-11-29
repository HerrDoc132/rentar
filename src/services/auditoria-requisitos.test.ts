import { beforeEach, describe, expect, it, vi } from 'vitest';

const m = vi.hoisted(() => {
  const insertReturning = vi.fn(async () => [{ id: 12 }] as unknown[]);
  const updateReturning = vi.fn(async () => [{ id: 2 }] as unknown[]);
  const deleteReturning = vi.fn(async () => [{ id: 12 }] as unknown[]);
  const values = vi.fn(() => ({ returning: insertReturning }));
  const set = vi.fn(() => ({ where: vi.fn(() => ({ returning: updateReturning })) }));
  const whereDelete = vi.fn(() => ({ returning: deleteReturning }));
  return {
    insertReturning,
    updateReturning,
    deleteReturning,
    values,
    set,
    whereDelete,
    insert: vi.fn(() => ({ values })),
    update: vi.fn(() => ({ set })),
    delete: vi.fn(() => ({ where: whereDelete })),
    subirArchivo: vi.fn(async () => 'https://blob.test/requisito.pdf'),
    enviarCorreo: vi.fn(async () => undefined),
    registrarAuditoria: vi.fn(async () => undefined),
  };
});

vi.mock('@/db/client', () => ({
  db: { insert: m.insert, update: m.update, delete: m.delete },
}));
vi.mock('@/lib/blob', () => ({ subirArchivo: m.subirArchivo }));
vi.mock('@/lib/email', () => ({ enviarCorreo: m.enviarCorreo }));
vi.mock('@/lib/auditoria', () => ({ registrarAuditoria: m.registrarAuditoria }));
vi.mock('bcryptjs', () => ({ hash: vi.fn(), compare: vi.fn() }));

import {
  crearRequisito, eliminarRequisito, guardarArchivo, verificarRequisito,
} from './solicitud-aprobacion-service';

type ConActor<T> = T extends (...args: infer A) => infer R
  ? (...args: [...A, actor: string]) => R
  : never;

const crear = crearRequisito as ConActor<typeof crearRequisito>;
const eliminar = eliminarRequisito as ConActor<typeof eliminarRequisito>;
const guardar = guardarArchivo as ConActor<typeof guardarArchivo>;
const verificar = verificarRequisito as ConActor<typeof verificarRequisito>;

describe('auditoría de requisitos y archivos', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    m.insertReturning.mockResolvedValue([{ id: 12 }]);
    m.updateReturning.mockResolvedValue([{ id: 2 }]);
    m.deleteReturning.mockResolvedValue([{ id: 12 }]);
  });

  it('registra quién agregó un requisito', async () => {
    await crear(7, { tipo: 'pago', descripcion: 'Reserva' }, 'admin@gmail.com');

    expect(m.registrarAuditoria).toHaveBeenCalledWith(
      'admin@gmail.com', expect.stringContaining('Agregó el requisito'),
    );
  });

  it('registra quién verificó un requisito', async () => {
    await verificar(7, 2, true, 'admin@gmail.com');

    expect(m.registrarAuditoria).toHaveBeenCalledWith(
      'admin@gmail.com', expect.stringContaining('Verificó el requisito'),
    );
  });

  it('registra quién borró un requisito', async () => {
    await eliminar(7, 12, 'admin@gmail.com');

    expect(m.registrarAuditoria).toHaveBeenCalledWith(
      'admin@gmail.com', expect.stringContaining('Eliminó el requisito'),
    );
  });

  it('registra quién subió un archivo', async () => {
    await guardar(7, 2, new File(['x'], 'dni.pdf'), 'admin@gmail.com');

    expect(m.registrarAuditoria).toHaveBeenCalledWith(
      'admin@gmail.com', expect.stringContaining('Subió un archivo'),
    );
  });
});
