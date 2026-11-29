import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { UsuarioPublico } from '@/db/schema';

const m = vi.hoisted(() => ({
  obtenerUsuarioOpcional: vi.fn(),
  requireAuth: vi.fn(),
  requireAdmin: vi.fn(),
  getById: vi.fn(),
  getByIdPara: vi.fn(),
}));

vi.mock('next/server', () => ({
  NextResponse: { json: vi.fn((body: unknown, init?: { status?: number }) => ({ body, status: init?.status ?? 200 })) },
}));
vi.mock('@/lib/auth', () => ({
  obtenerUsuarioOpcional: m.obtenerUsuarioOpcional,
  requireAuth: m.requireAuth,
  requireAdmin: m.requireAdmin,
}));
vi.mock('@/lib/blob', () => ({ subirImagen: vi.fn(), borrarImagen: vi.fn() }));
vi.mock('@/services/propiedades-service', () => ({
  getById: m.getById,
  getByIdPara: m.getByIdPara,
  actualizar: vi.fn(),
  eliminar: vi.fn(),
}));

import { GET } from './route';

const propiedad = { id: 3, nombre: 'Casa Centro', estado: 'disponible' };
const admin: UsuarioPublico = {
  id: 1, nombre: 'Admin', email: 'admin@gmail.com', rol: 'admin', propietarioId: null, inquilinoId: null,
};

const ctx = { params: Promise.resolve({ id: '3' }) };

describe('GET /api/propiedades/[id]', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    m.obtenerUsuarioOpcional.mockResolvedValue(null);
    m.getByIdPara.mockResolvedValue(propiedad);
    m.getById.mockResolvedValue(propiedad);
  });

  it('un visitante obtiene la propiedad filtrada por disponibilidad', async () => {
    const res = await GET(new Request('http://localhost/api/propiedades/3'), ctx);

    expect(res).toMatchObject({ body: { propiedad }, status: 200 });
    expect(m.obtenerUsuarioOpcional).toHaveBeenCalledTimes(1);
    expect(m.getByIdPara).toHaveBeenCalledWith(3, null);
    expect(m.getById).not.toHaveBeenCalled();
  });

  it('un admin autenticado obtiene la propiedad con su sesión', async () => {
    m.obtenerUsuarioOpcional.mockResolvedValueOnce(admin);

    await GET(new Request('http://localhost/api/propiedades/3'), ctx);

    expect(m.getByIdPara).toHaveBeenCalledWith(3, admin);
  });
});
