import { beforeEach, describe, expect, it, vi } from 'vitest';

const m = vi.hoisted(() => {
  const returning = vi.fn(async () => [] as { id: number }[]);
  const values = vi.fn(() => ({ returning }));
  const whereUpdate = vi.fn(() => ({ returning }));
  const set = vi.fn(() => ({ where: whereUpdate }));
  return {
    returning,
    values,
    whereUpdate,
    set,
    insert: vi.fn(() => ({ values })),
    update: vi.fn(() => ({ set })),
  };
});

vi.mock('@/db/client', () => ({
  db: { insert: m.insert, update: m.update },
}));

import { crear, actualizarEstado } from './solicitudes-service';

describe('services/solicitudes-service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    m.returning.mockResolvedValue([{ id: 11 }]);
  });

  it('crear exige un propiedadId positivo', async () => {
    await expect(crear({ propiedadId: 0 })).rejects.toMatchObject({ status: 400 });
    expect(m.insert).not.toHaveBeenCalled();
  });

  it('crear devuelve el id de la solicitud insertada', async () => {
    expect(await crear({ propiedadId: 3, visitanteEmail: 'ana@test.com' })).toBe(11);
  });

  it('actualizarEstado rechaza aprobada (solo lo escribe /aprobar)', async () => {
    await expect(actualizarEstado(11, 'aprobada', 'Admin')).rejects.toMatchObject({ status: 400 });
    expect(m.update).not.toHaveBeenCalled();
  });

  it('actualizarEstado devuelve 404 cuando la solicitud no existe', async () => {
    m.returning.mockResolvedValue([]);

    await expect(actualizarEstado(999, 'contactado', 'Admin')).rejects.toMatchObject({ status: 404 });
  });

  it('actualizarEstado persiste los estados permitidos', async () => {
    await actualizarEstado(11, 'cerrada', 'Admin');

    expect(m.set).toHaveBeenCalledWith({ estado: 'cerrada' });
  });
});
