import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { UsuarioPublico } from '@/db/schema';

const m = vi.hoisted(() => ({ obtenerUsuarioOpcional: vi.fn() }));

vi.mock('next/navigation', () => ({
  redirect: vi.fn(() => { throw new Error('REDIRECT'); }),
}));
vi.mock('@/lib/auth', () => ({ obtenerUsuarioOpcional: m.obtenerUsuarioOpcional }));

import { redirect } from 'next/navigation';
import { esAdmin, requerirPagina } from './pagina';

const usuario: UsuarioPublico = {
  id: 1,
  nombre: 'Ana',
  email: 'ana@test.com',
  rol: 'admin',
  propietarioId: null,
  inquilinoId: null,
};

describe('requerirPagina', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    m.obtenerUsuarioOpcional.mockResolvedValue(usuario);
  });

  it('redirige al login si no hay sesión', async () => {
    m.obtenerUsuarioOpcional.mockResolvedValue(null);

    await expect(requerirPagina()).rejects.toThrow('REDIRECT');
    expect(redirect).toHaveBeenCalledWith('/login');
  });

  it('redirige al dashboard si se pide admin y el usuario no lo es', async () => {
    m.obtenerUsuarioOpcional.mockResolvedValue({ ...usuario, rol: 'inquilino' });

    await expect(requerirPagina(true)).rejects.toThrow('REDIRECT');
    expect(redirect).toHaveBeenCalledWith('/dashboard');
  });

  it('devuelve el usuario cuando la sesión es válida', async () => {
    expect(await requerirPagina(true)).toEqual(usuario);
    expect(redirect).not.toHaveBeenCalled();
  });
});

describe('esAdmin', () => {
  it('solo reconoce el rol admin', () => {
    expect(esAdmin(usuario)).toBe(true);
    expect(esAdmin({ ...usuario, rol: 'propietario' })).toBe(false);
  });
});
