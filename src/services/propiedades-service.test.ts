import { beforeEach, describe, expect, it, vi } from 'vitest';

const m = vi.hoisted(() => {
  const cadena = {
    from: vi.fn(() => cadena),
    innerJoin: vi.fn(() => cadena),
    where: vi.fn(() => cadena),
    limit: vi.fn(async () => [] as unknown[]),
  };
  return {
    cadena,
    select: vi.fn(() => cadena),
    registrarAuditoria: vi.fn(async () => undefined),
  };
});

vi.mock('@/db/client', () => ({ db: { select: m.select } }));
vi.mock('@/lib/auditoria', () => ({ registrarAuditoria: m.registrarAuditoria }));
vi.mock('next/server', () => ({ NextResponse: { json: vi.fn((body: unknown) => body) } }));
vi.mock('drizzle-orm', async (importOriginal) => {
  const real = await importOriginal<typeof import('drizzle-orm')>();
  return { ...real, eq: vi.fn(real.eq), and: vi.fn(real.and) };
});

import { and, eq } from 'drizzle-orm';
import { propiedades } from '@/db/schema';
import { getById, getByIdPublico } from './propiedades-service';

const propiedad = { id: 3, nombre: 'Casa Centro', estado: 'disponible' };

describe('services/propiedades-service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    m.cadena.limit.mockReset().mockResolvedValue([propiedad]);
  });

  it('getById no filtra por estado (lo usa el panel)', async () => {
    await expect(getById(3)).resolves.toEqual(propiedad);
    expect(eq).toHaveBeenCalledWith(propiedades.id, 3);
    expect(eq).not.toHaveBeenCalledWith(propiedades.estado, 'disponible');
    expect(and).not.toHaveBeenCalled();
  });

  it('getByIdPublico exige estado disponible', async () => {
    await expect(getByIdPublico(3)).resolves.toEqual(propiedad);
    expect(eq).toHaveBeenCalledWith(propiedades.estado, 'disponible');
    expect(and).toHaveBeenCalled();
  });

  it('getByIdPublico devuelve 404 si la propiedad no está disponible', async () => {
    m.cadena.limit.mockResolvedValueOnce([]);
    await expect(getByIdPublico(3)).rejects.toMatchObject({ status: 404 });
  });
});
