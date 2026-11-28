import { configureStore } from '@reduxjs/toolkit';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { respuesta, respuestaError } from '@/test/helpers';
import usuariosReducer, {
  actualizar, eliminar, limpiarError, listar, type UsuarioItem,
} from './usuariosSlice';

const usuario: UsuarioItem = {
  id: 3,
  nombre: 'Juan Pérez',
  email: 'juan@example.com',
  rol: 'pendiente',
  propietarioId: null,
  inquilinoId: null,
  activo: true,
  creadoEn: null,
  ultimoAcceso: null,
};

function crearStore() {
  return configureStore({ reducer: { usuarios: usuariosReducer } });
}

describe('usuariosSlice', () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => vi.unstubAllGlobals());

  it('listar guarda los usuarios', async () => {
    fetchMock.mockResolvedValueOnce(respuesta({ usuarios: [usuario] }));
    const store = crearStore();

    await store.dispatch(listar());

    expect(fetchMock).toHaveBeenCalledWith('/api/usuarios', { cache: 'no-store' });
    expect(store.getState().usuarios.usuarios).toEqual([usuario]);
    expect(store.getState().usuarios.loading).toBe(false);
  });

  it('listar expone el estado de carga mientras espera', async () => {
    fetchMock.mockReturnValueOnce(new Promise(() => undefined));
    const store = crearStore();

    void store.dispatch(listar());

    expect(store.getState().usuarios.loading).toBe(true);
  });

  it('listar propaga el error del servidor', async () => {
    fetchMock.mockResolvedValueOnce(respuestaError('Sin acceso.', 403));
    const store = crearStore();

    await store.dispatch(listar());

    expect(store.getState().usuarios.error).toBe('Sin acceso.');
    expect(store.getState().usuarios.loading).toBe(false);
  });

  it('actualizar vincula propietarioId y deja inquilinoId en null', async () => {
    const actualizado = { ...usuario, rol: 'propietario' as const, propietarioId: 2 };
    fetchMock
      .mockResolvedValueOnce(respuesta({ usuarios: [usuario] }))
      .mockResolvedValueOnce(respuesta({ usuario: actualizado }));
    const store = crearStore();
    await store.dispatch(listar());

    await store.dispatch(actualizar({
      id: 3,
      datos: { rol: 'propietario', propietarioId: 2, inquilinoId: null },
    }));

    expect(fetchMock).toHaveBeenCalledWith('/api/usuarios/3', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ rol: 'propietario', propietarioId: 2, inquilinoId: null }),
    });
    expect(store.getState().usuarios.usuarios[0]).toEqual(actualizado);
  });

  it('actualizar vincula inquilinoId y deja propietarioId en null', async () => {
    fetchMock.mockResolvedValueOnce(respuesta({
      usuario: { ...usuario, rol: 'inquilino', inquilinoId: 4 },
    }));
    const store = crearStore();

    await store.dispatch(actualizar({
      id: 3,
      datos: { rol: 'inquilino', propietarioId: null, inquilinoId: 4 },
    }));

    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({
      rol: 'inquilino', propietarioId: null, inquilinoId: 4,
    });
  });

  it('actualizar a un rol sin vinculación deja ambos ids en null', async () => {
    fetchMock.mockResolvedValueOnce(respuesta({ usuario: { ...usuario, rol: 'admin' } }));
    const store = crearStore();

    await store.dispatch(actualizar({
      id: 3,
      datos: { rol: 'admin', propietarioId: null, inquilinoId: null },
    }));

    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({
      rol: 'admin', propietarioId: null, inquilinoId: null,
    });
  });

  it('actualizar activo envía false para desactivar', async () => {
    fetchMock.mockResolvedValueOnce(respuesta({ usuario: { ...usuario, activo: false } }));
    const store = crearStore();

    await store.dispatch(actualizar({ id: 3, datos: { activo: false } }));

    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({ activo: false });
  });

  it('actualizar propaga el error de rol inválido', async () => {
    fetchMock.mockResolvedValueOnce(respuestaError('Rol inválido. Opciones: admin, propietario.', 400));
    const store = crearStore();

    await store.dispatch(actualizar({ id: 3, datos: { rol: 'otro' as 'admin' } }));

    expect(store.getState().usuarios.error).toBe('Rol inválido. Opciones: admin, propietario.');
  });

  it('eliminar llama a DELETE y quita el usuario del estado', async () => {
    fetchMock
      .mockResolvedValueOnce(respuesta({ usuarios: [usuario] }))
      .mockResolvedValueOnce(respuesta({ ok: true }));
    const store = crearStore();
    await store.dispatch(listar());

    await store.dispatch(eliminar(3));

    expect(fetchMock).toHaveBeenCalledWith('/api/usuarios/3', { method: 'DELETE' });
    expect(store.getState().usuarios.usuarios).toEqual([]);
  });

  it('eliminar propaga el 404 sin quitar la fila', async () => {
    fetchMock
      .mockResolvedValueOnce(respuesta({ usuarios: [usuario] }))
      .mockResolvedValueOnce(respuestaError('Usuario no encontrado.', 404));
    const store = crearStore();
    await store.dispatch(listar());

    await store.dispatch(eliminar(99));

    expect(store.getState().usuarios.error).toBe('Usuario no encontrado.');
    expect(store.getState().usuarios.usuarios).toEqual([usuario]);
  });

  it('los thunks que fallan por red usan el mensaje de conexión', async () => {
    fetchMock.mockRejectedValue(new Error('offline'));
    const store = crearStore();

    await store.dispatch(listar());
    await store.dispatch(actualizar({ id: 3, datos: { activo: false } }));
    await store.dispatch(eliminar(3));

    expect(store.getState().usuarios.error).toBe('No se pudo conectar con el servidor.');
  });

  it('limpiarError solo limpia el error', async () => {
    fetchMock.mockResolvedValueOnce(respuestaError('Fallo.', 500));
    const store = crearStore();
    await store.dispatch(listar());

    store.dispatch(limpiarError());

    expect(store.getState().usuarios.error).toBeNull();
    expect(store.getState().usuarios.usuarios).toEqual([]);
  });
});
