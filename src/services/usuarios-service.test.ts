import { beforeEach, describe, expect, it, vi } from 'vitest';

type Valores = Record<string, unknown>;

const m = vi.hoisted(() => {
  const cadena = {
    from: vi.fn(() => cadena),
    where: vi.fn(() => cadena),
    limit: vi.fn(async () => [] as unknown[]),
  };
  const set = vi.fn((valores: Valores) => {
    void valores;
    return { where: vi.fn(async () => undefined) };
  });
  return {
    cadena,
    set,
    select: vi.fn(() => cadena),
    update: vi.fn(() => ({ set })),
    registrarAuditoria: vi.fn(async () => undefined),
  };
});

vi.mock('@/db/client', () => ({ db: { select: m.select, update: m.update } }));
vi.mock('@/lib/auditoria', () => ({ registrarAuditoria: m.registrarAuditoria }));
vi.mock('next/server', () => ({ NextResponse: { json: vi.fn((body: unknown) => body) } }));

import { actualizar } from './usuarios-service';

const usuario = { id: 3, nombre: 'Ana Pérez', email: 'ana@test.com' };

describe('services/usuarios-service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    m.cadena.limit
      .mockReset()
      .mockImplementation(() => Promise.resolve([usuario]));
    m.cadena.limit
      .mockResolvedValueOnce([usuario])
      .mockResolvedValueOnce([{ id: 2 }])
      .mockResolvedValueOnce([{ ...usuario, rol: 'propietario', propietarioId: 2 }]);
  });

  it('rechaza asignar propietario sin vincular un propietario', async () => {
    await expect(actualizar(3, { rol: 'propietario' }, 'admin@test.com')).rejects.toMatchObject({
      status: 400,
      message: expect.stringContaining('propietario'),
    });
    expect(m.update).not.toHaveBeenCalled();
  });

  it('rechaza asignar propietario con el id 0 del placeholder', async () => {
    await expect(actualizar(3, { rol: 'propietario', propietarioId: 0 }, 'admin@test.com'))
      .rejects.toMatchObject({ status: 400 });
    expect(m.update).not.toHaveBeenCalled();
  });

  it('rechaza asignar inquilino sin vincular un inquilino', async () => {
    await expect(actualizar(3, { rol: 'inquilino' }, 'admin@test.com')).rejects.toMatchObject({
      status: 400,
      message: expect.stringContaining('inquilino'),
    });
    expect(m.update).not.toHaveBeenCalled();
  });

  it('guarda la vinculación cuando el id es válido', async () => {
    await expect(actualizar(3, { rol: 'propietario', propietarioId: 2 }, 'admin@test.com'))
      .resolves.toMatchObject({ propietarioId: 2 });

    expect(m.set).toHaveBeenCalledWith({
      rol: 'propietario', propietarioId: 2, inquilinoId: null,
    });
    expect(m.registrarAuditoria).toHaveBeenCalledWith(
      'admin@test.com',
      expect.stringContaining('Asignó el rol "propietario"'),
    );
  });

  it('los roles sin vinculación guardan ambos ids en null', async () => {
    await expect(actualizar(3, { rol: 'admin', propietarioId: 2 }, 'admin@test.com'))
      .resolves.toBeDefined();

    expect(m.set).toHaveBeenCalledWith({
      rol: 'admin', propietarioId: null, inquilinoId: null,
    });
  });
});
