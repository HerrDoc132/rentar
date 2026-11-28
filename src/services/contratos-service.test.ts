import { beforeEach, describe, expect, it, vi } from 'vitest';

const m = vi.hoisted(() => {
  const limit = vi.fn(async () => [] as unknown[]);
  const whereSelect = vi.fn(() => chain);
  const chain = {
    from: vi.fn(() => chain),
    where: whereSelect,
    limit,
  };
  const returning = vi.fn(async () => [] as unknown[]);
  const values = vi.fn(() => ({ returning }));
  const whereUpdate = vi.fn(async () => [] as unknown[]);
  const set = vi.fn(() => ({ where: whereUpdate }));
  return {
    limit,
    chain,
    returning,
    values,
    whereUpdate,
    set,
    select: vi.fn(() => chain),
    insert: vi.fn(() => ({ values })),
    update: vi.fn(() => ({ set })),
  };
});

vi.mock('@/db/client', () => ({
  db: { select: m.select, insert: m.insert, update: m.update },
}));
vi.mock('@/lib/auditoria', () => ({ registrarAuditoria: vi.fn(async () => undefined) }));
vi.mock('@/lib/historial', () => ({ registrarHistorialContrato: vi.fn(async () => undefined) }));

import { crear, actualizarMonto } from './contratos-service';

const dto = {
  propiedadId: 3,
  inquilinoId: 2,
  fechaInicio: '2026-12-01',
  fechaFin: '2027-11-30',
  monto: 300000,
};

describe('services/contratos-service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    m.limit.mockResolvedValue([{ id: 1, estado: 'disponible' }]);
    m.returning.mockResolvedValue([{ id: 7 }]);
    m.whereUpdate.mockResolvedValue([]);
  });

  it('crear rechaza montos iguales o menores a cero', async () => {
    await expect(crear({ ...dto, monto: 0 }, 'Ana')).rejects.toMatchObject({ status: 400 });
    await expect(crear({ ...dto, monto: -5 }, 'Ana')).rejects.toMatchObject({ status: 400 });
    expect(m.insert).not.toHaveBeenCalled();
  });

  it('crear rechaza fechas invertidas o iguales', async () => {
    await expect(crear({ ...dto, fechaFin: '2026-11-01' }, 'Ana')).rejects.toMatchObject({
      status: 400,
    });
    await expect(crear({ ...dto, fechaFin: dto.fechaInicio }, 'Ana')).rejects.toMatchObject({
      status: 400,
    });
    expect(m.insert).not.toHaveBeenCalled();
  });

  it('crear mantiene el error 409 si la propiedad está ocupada', async () => {
    m.limit.mockResolvedValue([{ id: 3, estado: 'ocupada' }]);

    await expect(crear(dto, 'Ana')).rejects.toMatchObject({ status: 409 });
    expect(m.insert).not.toHaveBeenCalled();
  });

  it('crear guarda el monto en centavos', async () => {
    expect(await crear(dto, 'Ana')).toMatchObject({ id: 7 });
    expect(m.values).toHaveBeenCalledWith(expect.objectContaining({ montoCentavos: 30000000 }));
  });

  it('actualizarMonto rechaza montos negativos', async () => {
    await expect(actualizarMonto(7, { monto: '-5' }, 'Ana')).rejects.toMatchObject({
      status: 400,
    });
    expect(m.update).not.toHaveBeenCalled();
  });
});
