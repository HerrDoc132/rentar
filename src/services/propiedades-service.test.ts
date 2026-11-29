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
import { propiedades, type UsuarioPublico } from '@/db/schema';
import { getById, getByIdPara, getByIdPublico } from './propiedades-service';

const propiedad = { id: 3, nombre: 'Casa Centro', estado: 'disponible', propietarioId: 8 };

function usuario(rol: UsuarioPublico['rol'], propietarioId: number | null = null): UsuarioPublico {
  return { id: 1, nombre: 'Ana', email: 'ana@test.com', rol, propietarioId, inquilinoId: null };
}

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

  it('el detalle para un visitante sin sesión exige disponible', async () => {
    await expect(getByIdPara(3, null)).resolves.toEqual(propiedad);
    expect(eq).toHaveBeenCalledWith(propiedades.estado, 'disponible');
  });

  it('el detalle para un inquilino exige disponible', async () => {
    await expect(getByIdPara(3, usuario('inquilino'))).resolves.toEqual(propiedad);
    expect(eq).toHaveBeenCalledWith(propiedades.estado, 'disponible');
  });

  it('el detalle para el admin ve cualquier propiedad, incluso ocupada', async () => {
    await expect(getByIdPara(3, usuario('admin'))).resolves.toEqual(propiedad);
    expect(eq).not.toHaveBeenCalledWith(propiedades.estado, 'disponible');
  });

  it('el detalle para el propietario ve sus propiedades aunque estén ocupadas', async () => {
    await expect(getByIdPara(3, usuario('propietario', 8))).resolves.toEqual(propiedad);
    expect(eq).not.toHaveBeenCalledWith(propiedades.estado, 'disponible');
  });

  it('el detalle para el propietario oculta las propiedades de otro', async () => {
    await expect(getByIdPara(3, usuario('propietario', 99))).rejects.toMatchObject({ status: 404 });
  });
});
