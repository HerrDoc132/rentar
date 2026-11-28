import { configureStore } from '@reduxjs/toolkit';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { UsuarioPublico } from '@/db/schema';
import { respuesta, respuestaError } from '@/test/helpers';
import authReducer, { limpiarError, login, logout, me, registro } from './authSlice';

const usuario: UsuarioPublico = {
  id: 1,
  nombre: 'Ana',
  email: 'ana@test.com',
  rol: 'admin',
  propietarioId: null,
  inquilinoId: null,
};

function crearStore() {
  return configureStore({ reducer: { auth: authReducer } });
}

describe('authSlice', () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => vi.unstubAllGlobals());

  it('login guarda el usuario y no filtra credenciales ni tokens al estado', async () => {
    fetchMock.mockResolvedValueOnce(respuesta({ usuario }));
    const store = crearStore();

    await store.dispatch(login({ email: 'ana@test.com', password: 'super-secreto' }));

    expect(fetchMock).toHaveBeenCalledWith('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'ana@test.com', password: 'super-secreto' }),
    });
    expect(store.getState().auth).toEqual({
      usuario,
      loading: false,
      error: null,
      initialized: true,
    });
    expect(JSON.stringify(store.getState())).not.toContain('super-secreto');
    expect(JSON.stringify(store.getState())).not.toContain('token');
  });

  it('login propaga el mensaje del servidor en un 401', async () => {
    fetchMock.mockResolvedValueOnce(respuestaError('Correo o contraseña incorrectos.', 401));
    const store = crearStore();

    const accion = await store.dispatch(login({ email: 'x@test.com', password: 'mala' }));

    expect(accion.meta.requestStatus).toBe('rejected');
    expect(store.getState().auth.error).toBe('Correo o contraseña incorrectos.');
    expect(store.getState().auth.usuario).toBeNull();
  });

  it('login usa el mensaje por defecto si la respuesta de error no es JSON', async () => {
    fetchMock.mockResolvedValueOnce(new Response('no es json', { status: 400 }));
    const store = crearStore();

    await store.dispatch(login({ email: 'x@test.com', password: 'mala' }));

    expect(store.getState().auth.error).toBe('No se pudo iniciar sesión.');
  });

  it('login maneja la pérdida de conexión', async () => {
    fetchMock.mockRejectedValueOnce(new Error('offline'));
    const store = crearStore();

    await store.dispatch(login({ email: 'x@test.com', password: 'mala' }));

    expect(store.getState().auth.error).toBe('No se pudo conectar con el servidor.');
  });

  it('registro crea la sesión con la cookie del servidor y sin token en Redux', async () => {
    fetchMock.mockResolvedValueOnce(respuesta({ usuario }));
    const store = crearStore();
    const datos = { nombre: 'Ana', email: 'ana@test.com', password: 'secreto' };

    await store.dispatch(registro(datos));

    expect(fetchMock).toHaveBeenCalledWith('/api/auth/registro', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(datos),
    });
    expect(store.getState().auth.usuario).toEqual(usuario);
    expect(JSON.stringify(store.getState())).not.toContain('secreto');
  });

  it('registro propaga el mensaje del servidor en un 400', async () => {
    fetchMock.mockResolvedValueOnce(respuestaError('Ese correo ya está registrado.', 400));
    const store = crearStore();

    await store.dispatch(registro({ nombre: 'Ana', email: 'ana@test.com', password: 'secreto' }));

    expect(store.getState().auth.error).toBe('Ese correo ya está registrado.');
  });

  it('logout limpia el usuario y conserva initialized', async () => {
    fetchMock.mockResolvedValueOnce(respuesta({ ok: true }));
    const store = crearStore();
    store.dispatch({
      type: 'auth/login/fulfilled',
      payload: usuario,
    });

    await store.dispatch(logout());

    expect(fetchMock).toHaveBeenCalledWith('/api/auth/logout', { method: 'POST' });
    expect(store.getState().auth).toEqual({
      usuario: null,
      loading: false,
      error: null,
      initialized: true,
    });
  });

  it('logout en error mantiene el usuario y muestra el mensaje', async () => {
    fetchMock.mockResolvedValueOnce(respuestaError('No se pudo cerrar la sesión.', 500));
    const store = crearStore();

    await store.dispatch(logout());

    expect(store.getState().auth.error).toBe('No se pudo cerrar la sesión.');
    expect(store.getState().auth.usuario).toBeNull();
  });

  it('me hidrata al usuario desde la cookie HttpOnly (sin token en el cliente)', async () => {
    fetchMock.mockResolvedValueOnce(respuesta({ usuario }));
    const store = crearStore();

    await store.dispatch(me());

    expect(fetchMock).toHaveBeenCalledWith('/api/auth/me', { cache: 'no-store' });
    expect(store.getState().auth).toEqual({
      usuario,
      loading: false,
      error: null,
      initialized: true,
    });
  });

  it.each([401, 403])('me devuelve null y marca initialized en un %i', async (status) => {
    fetchMock.mockResolvedValueOnce(respuestaError('Sin sesión.', status));
    const store = crearStore();

    await store.dispatch(me());

    expect(store.getState().auth).toEqual({
      usuario: null,
      loading: false,
      error: null,
      initialized: true,
    });
  });

  it('me propaga otros errores del servidor', async () => {
    fetchMock.mockResolvedValueOnce(respuestaError('Sesión rota.', 500));
    const store = crearStore();

    await store.dispatch(me());

    expect(store.getState().auth.error).toBe('Sesión rota.');
    expect(store.getState().auth.initialized).toBe(true);
  });

  it('me maneja la pérdida de conexión', async () => {
    fetchMock.mockRejectedValueOnce(new Error('offline'));
    const store = crearStore();

    await store.dispatch(me());

    expect(store.getState().auth.error).toBe('No se pudo conectar con el servidor.');
  });

  it('limpiarError deja el resto del estado intacto', async () => {
    fetchMock.mockResolvedValueOnce(respuestaError('Fallo.', 400));
    const store = crearStore();
    await store.dispatch(login({ email: 'x@test.com', password: 'mala' }));
    expect(store.getState().auth.error).toBe('Fallo.');

    store.dispatch(limpiarError());

    expect(store.getState().auth.error).toBeNull();
    expect(store.getState().auth.usuario).toBeNull();
  });
});
