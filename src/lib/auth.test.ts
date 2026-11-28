import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { UsuarioPublico } from '@/db/schema';

type FilaSesion = UsuarioPublico & { activo: boolean };

const m = vi.hoisted(() => {
  const values = vi.fn(async () => undefined);
  const deleteWhere = vi.fn(async () => undefined);
  const limit = vi.fn(async () => [] as unknown[]);
  const chain = {
    from: vi.fn(() => chain),
    innerJoin: vi.fn(() => chain),
    where: vi.fn(() => chain),
    limit,
  };
  return {
    values,
    deleteWhere,
    limit,
    chain,
    insert: vi.fn(() => ({ values })),
    del: vi.fn(() => ({ where: deleteWhere })),
    select: vi.fn(() => chain),
    cookieGet: vi.fn(),
    cookieSet: vi.fn(),
    cookieDelete: vi.fn(),
  };
});

vi.mock('@/db/client', () => ({ db: { insert: m.insert, delete: m.del, select: m.select } }));
vi.mock('next/headers', () => ({
  cookies: vi.fn(async () => ({
    get: m.cookieGet,
    set: m.cookieSet,
    delete: m.cookieDelete,
  })),
}));
vi.mock('next/server', () => ({ NextResponse: { json: vi.fn((body: unknown) => body) } }));

import { COOKIE_SESION, datosPublicos, generarToken } from './auth';
import {
  borrarSesion, crearSesion, obtenerUsuarioOpcional, requireAdmin, requireAuth,
} from './auth';

const usuario: UsuarioPublico = {
  id: 9,
  nombre: 'Ana',
  email: 'ana@test.com',
  rol: 'admin',
  propietarioId: null,
  inquilinoId: null,
};

describe('lib/auth', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    m.cookieGet.mockReturnValue(undefined);
    m.limit.mockResolvedValue([]);
    m.values.mockResolvedValue(undefined);
    m.deleteWhere.mockResolvedValue(undefined);
  });

  it('generarToken crea un token opaco de 64 caracteres hex', () => {
    const token = generarToken();
    expect(token).toMatch(/^[0-9a-f]{64}$/);
    expect(generarToken()).not.toBe(token);
  });

  it('datosPublicos no expone campos sensibles', () => {
    expect(datosPublicos({ ...usuario, passwordHash: 'secreto' } as UsuarioPublico)).toEqual(usuario);
    expect(JSON.stringify(datosPublicos(usuario))).not.toContain('secreto');
  });

  it('crearSesion guarda el token en DB y en cookie HttpOnly', async () => {
    const token = await crearSesion(9);

    expect(token).toMatch(/^[0-9a-f]{64}$/);
    expect(m.insert).toHaveBeenCalled();
    expect(m.values).toHaveBeenCalledWith(expect.objectContaining({
      token,
      usuarioId: 9,
    }));
    expect(m.cookieSet).toHaveBeenCalledWith(
      COOKIE_SESION,
      token,
      expect.objectContaining({
        httpOnly: true,
        secure: false,
        sameSite: 'lax',
        path: '/',
      }),
    );
  });

  it('borrarSesion elimina la fila y la cookie cuando hay token', async () => {
    m.cookieGet.mockReturnValue({ value: 'token-actual' });

    await borrarSesion();

    expect(m.del).toHaveBeenCalled();
    expect(m.deleteWhere).toHaveBeenCalled();
    expect(m.cookieDelete).toHaveBeenCalledWith(COOKIE_SESION);
  });

  it('borrarSesion sin cookie solo borra la cookie', async () => {
    await borrarSesion();

    expect(m.del).not.toHaveBeenCalled();
    expect(m.cookieDelete).toHaveBeenCalledWith(COOKIE_SESION);
  });

  it('requireAuth falla con 401 si no hay cookie', async () => {
    await expect(requireAuth()).rejects.toMatchObject({
      status: 401,
      message: 'No autenticado. Falta el token.',
    });
  });

  it('requireAuth falla con 401 si la sesión es inválida o vencida', async () => {
    m.cookieGet.mockReturnValue({ value: 'token-vencido' });

    await expect(requireAuth()).rejects.toMatchObject({
      status: 401,
      message: 'Sesión inválida o vencida. Iniciá sesión de nuevo.',
    });
  });

  it('requireAuth falla con 403 si la cuenta está desactivada', async () => {
    m.cookieGet.mockReturnValue({ value: 'token-valido' });
    m.limit.mockResolvedValue([{ ...usuario, activo: false }]);

    await expect(requireAuth()).rejects.toMatchObject({
      status: 403,
      message: 'Esta cuenta está desactivada.',
    });
  });

  it('requireAuth devuelve los datos públicos del usuario activo', async () => {
    m.cookieGet.mockReturnValue({ value: 'token-valido' });
    m.limit.mockResolvedValue([{ ...usuario, activo: true } satisfies FilaSesion]);

    expect(await requireAuth()).toEqual(usuario);
  });

  it('obtenerUsuarioOpcional devuelve null sin sesión', async () => {
    expect(await obtenerUsuarioOpcional()).toBeNull();
  });

  it('obtenerUsuarioOpcional devuelve el usuario con sesión válida', async () => {
    m.cookieGet.mockReturnValue({ value: 'token-valido' });
    m.limit.mockResolvedValue([{ ...usuario, activo: true }]);

    expect(await obtenerUsuarioOpcional()).toEqual(usuario);
  });

  it('obtenerUsuarioOpcional ignora cuentas desactivadas', async () => {
    m.cookieGet.mockReturnValue({ value: 'token-valido' });
    m.limit.mockResolvedValue([{ ...usuario, activo: false }]);

    expect(await obtenerUsuarioOpcional()).toBeNull();
  });

  it('requireAdmin solo permite al rol admin', () => {
    expect(() => requireAdmin(usuario)).not.toThrow();
    expect(() => requireAdmin({ ...usuario, rol: 'inquilino' })).toThrow();
  });
});
