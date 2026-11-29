import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { NextRequest } from 'next/server';

const m = vi.hoisted(() => ({
  redirect: vi.fn((destino: { pathname: string }) => {
    void destino;
    return { tipo: 'redirect' };
  }),
  next: vi.fn(() => ({ tipo: 'next' })),
}));

vi.mock('next/server', () => ({ NextResponse: { redirect: m.redirect, next: m.next } }));

import { proxy } from '../proxy';

function pedido(pathname: string, conSesion = false) {
  const clon = { pathname: '' };
  return {
    nextUrl: { pathname, clone: () => clon },
    cookies: {
      get: (nombre: string) =>
        conSesion && nombre === 'rentar_sesion' ? { value: 'token' } : undefined,
    },
  } as unknown as NextRequest;
}

describe('proxy', () => {
  beforeEach(() => vi.clearAllMocks());

  it('permite el detalle público de una propiedad sin sesión', () => {
    expect(proxy(pedido('/propiedades/3'))).toEqual({ tipo: 'next' });
    expect(m.redirect).not.toHaveBeenCalled();
  });

  it('sigue protegiendo el panel de propiedades', () => {
    proxy(pedido('/propiedades'));
    expect(m.redirect).toHaveBeenCalled();
    expect(vi.mocked(m.redirect).mock.calls[0][0].pathname).toBe('/login');
  });

  it('sigue protegiendo otras rutas del panel', () => {
    proxy(pedido('/solicitudes'));
    expect(m.redirect).toHaveBeenCalled();
  });

  it('deja pasar el detalle cuando hay sesión', () => {
    expect(proxy(pedido('/propiedades/3', true))).toEqual({ tipo: 'next' });
    expect(m.redirect).not.toHaveBeenCalled();
  });
});
