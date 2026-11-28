import { act, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { Provider } from 'react-redux';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { UsuarioPublico } from '@/db/schema';
import { crearStore, respuesta, respuestaError, type StoreDePrueba } from '@/test/helpers';
import { useAuth } from './useAuth';

const usuario: UsuarioPublico = {
  id: 1,
  nombre: 'Ana',
  email: 'ana@test.com',
  rol: 'admin',
  propietarioId: null,
  inquilinoId: null,
};

describe('useAuth', () => {
  let store: StoreDePrueba;
  let fetchMock: ReturnType<typeof vi.fn>;
  let setItem: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    store = crearStore();
    fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    setItem = vi.spyOn(Storage.prototype, 'setItem');
    window.localStorage.clear();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  function wrapper({ children }: { children: ReactNode }) {
    return <Provider store={store}>{children}</Provider>;
  }

  it('inicia sesión y expone el usuario sin guardar token en localStorage ni Redux', async () => {
    fetchMock.mockResolvedValueOnce(respuesta({ usuario }));
    const { result } = renderHook(() => useAuth(), { wrapper });

    await act(async () => {
      await result.current.iniciarSesion({ email: 'ana@test.com', password: 'secreto' });
    });

    expect(result.current.usuario).toEqual(usuario);
    expect(result.current.isAuthenticated).toBe(true);
    expect(result.current.initialized).toBe(true);
    expect(result.current.loading).toBe(false);
    expect(JSON.stringify(store.getState())).not.toContain('secreto');
    expect(JSON.stringify(store.getState())).not.toContain('token');
    expect(window.localStorage.length).toBe(0);
    expect(setItem).not.toHaveBeenCalled();
  });

  it('registra una cuenta nueva', async () => {
    fetchMock.mockResolvedValueOnce(respuesta({ usuario }));
    const { result } = renderHook(() => useAuth(), { wrapper });

    await act(async () => {
      await result.current.registrarse({ nombre: 'Ana', email: 'ana@test.com', password: 'secreto' });
    });

    expect(result.current.isAuthenticated).toBe(true);
    expect(result.current.error).toBeNull();
  });

  it('carga la sesión desde la cookie HttpOnly', async () => {
    fetchMock.mockResolvedValueOnce(respuesta({ usuario }));
    const { result } = renderHook(() => useAuth(), { wrapper });

    await act(async () => { await result.current.cargarSesion(); });

    expect(result.current.usuario).toEqual(usuario);
    expect(result.current.initialized).toBe(true);
    expect(setItem).not.toHaveBeenCalled();
  });

  it('un 401 al cargar la sesión deja al usuario desautenticado', async () => {
    fetchMock.mockResolvedValueOnce(respuestaError('Sin sesión.', 401));
    const { result } = renderHook(() => useAuth(), { wrapper });

    await act(async () => { await result.current.cargarSesion(); });

    expect(result.current.isAuthenticated).toBe(false);
    expect(result.current.initialized).toBe(true);
    expect(result.current.error).toBeNull();
  });

  it('cierra la sesión y limpia el usuario', async () => {
    fetchMock.mockResolvedValueOnce(respuesta({ usuario }));
    const { result } = renderHook(() => useAuth(), { wrapper });
    await act(async () => {
      await result.current.iniciarSesion({ email: 'ana@test.com', password: 'secreto' });
    });

    fetchMock.mockResolvedValueOnce(respuesta({ ok: true }));
    await act(async () => { await result.current.cerrarSesion(); });

    expect(result.current.usuario).toBeNull();
    expect(result.current.isAuthenticated).toBe(false);
  });

  it('expone y limpia el error del slice', async () => {
    fetchMock.mockResolvedValueOnce(respuestaError('Credenciales incorrectas.', 401));
    const { result } = renderHook(() => useAuth(), { wrapper });
    await act(async () => {
      await expect(
        result.current.iniciarSesion({ email: 'x@test.com', password: 'mala' }),
      ).rejects.toBe('Credenciales incorrectas.');
    });

    expect(result.current.error).toBe('Credenciales incorrectas.');

    act(() => { result.current.resetError(); });

    expect(result.current.error).toBeNull();
  });
});
