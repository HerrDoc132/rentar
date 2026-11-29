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
    update: vi.fn(() => ({ set: vi.fn(() => ({ where: vi.fn(async () => undefined) })) })),
    registrarAuditoria: vi.fn(async () => undefined),
  };
});

vi.mock('@/db/client', () => ({ db: { select: m.select, update: m.update } }));
vi.mock('@/lib/auditoria', () => ({ registrarAuditoria: m.registrarAuditoria }));

import { actualizar } from './usuarios-service';

const usuario = { id: 1, nombre: 'Ana', email: 'ana@test.com', rol: 'pendiente', activo: true };

describe('validación de vínculos al asignar rol', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    m.cadena.limit.mockReset().mockResolvedValue([usuario]);
  });

  it('rechaza un propietario inexistente con 400', async () => {
    m.cadena.limit.mockResolvedValueOnce([usuario]).mockResolvedValueOnce([]);

    await expect(actualizar(1, { rol: 'propietario', propietarioId: 99 }, 'Admin'))
      .rejects.toMatchObject({ status: 400 });
    expect(m.update).not.toHaveBeenCalled();
  });

  it('rechaza un inquilino inexistente con 400', async () => {
    m.cadena.limit.mockResolvedValueOnce([usuario]).mockResolvedValueOnce([]);

    await expect(actualizar(1, { rol: 'inquilino', inquilinoId: 99 }, 'Admin'))
      .rejects.toMatchObject({ status: 400 });
    expect(m.update).not.toHaveBeenCalled();
  });
});
