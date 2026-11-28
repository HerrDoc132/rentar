import { configureStore } from '@reduxjs/toolkit';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { respuesta, respuestaError } from '@/test/helpers';
import propietariosReducer, {
  actualizar, crear, eliminar, getPropiedades, limpiarError, listar,
  type PropietarioItem,
} from './propietariosSlice';

const propietario: PropietarioItem = {
  id: 2,
  nombre: 'Juan Pérez',
  dni: '30111222',
  telefono: '3815551234',
  email: 'juan@example.com',
  creadoEn: null,
};

function crearStore() {
  return configureStore({ reducer: { propietarios: propietariosReducer } });
}

const datos = { nombre: 'Juan Pérez', dni: '30111222', telefono: '3815551234', email: 'juan@example.com' };

describe('propietariosSlice', () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => vi.unstubAllGlobals());

  it('listar guarda los propietarios', async () => {
    fetchMock.mockResolvedValueOnce(respuesta({ propietarios: [propietario] }));
    const store = crearStore();

    await store.dispatch(listar());

    expect(fetchMock).toHaveBeenCalledWith('/api/propietarios', { cache: 'no-store' });
    expect(store.getState().propietarios.propietarios).toEqual([propietario]);
    expect(store.getState().propietarios.loading).toBe(false);
  });

  it('listar propaga el error del servidor', async () => {
    fetchMock.mockResolvedValueOnce(respuestaError('Sin acceso.', 403));
    const store = crearStore();

    await store.dispatch(listar());

    expect(store.getState().propietarios.error).toBe('Sin acceso.');
  });

  it('crear envía el DTO por JSON', async () => {
    fetchMock.mockResolvedValueOnce(respuesta({ propietario }, 201));
    const store = crearStore();

    await store.dispatch(crear(datos));

    expect(fetchMock).toHaveBeenCalledWith('/api/propietarios', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(datos),
    });
    expect(store.getState().propietarios.error).toBeNull();
  });

  it('crear muestra tal cual el mensaje del 409 (DNI duplicado)', async () => {
    fetchMock.mockResolvedValueOnce(respuestaError('Ya existe un propietario con ese DNI o email.', 409));
    const store = crearStore();

    await store.dispatch(crear(datos));

    expect(store.getState().propietarios.error).toBe('Ya existe un propietario con ese DNI o email.');
  });

  it('actualizar envía PUT al id indicado', async () => {
    fetchMock.mockResolvedValueOnce(respuesta({ propietario }));
    const store = crearStore();

    await store.dispatch(actualizar({ id: 2, datos }));

    expect(fetchMock).toHaveBeenCalledWith('/api/propietarios/2', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(datos),
    });
  });

  it('actualizar propaga el 404', async () => {
    fetchMock.mockResolvedValueOnce(respuestaError('Propietario no encontrado.', 404));
    const store = crearStore();

    await store.dispatch(actualizar({ id: 99, datos }));

    expect(store.getState().propietarios.error).toBe('Propietario no encontrado.');
  });

  it('eliminar llama a DELETE y quita el propietario del estado', async () => {
    fetchMock
      .mockResolvedValueOnce(respuesta({ propietarios: [propietario] }))
      .mockResolvedValueOnce(respuesta({ ok: true }));
    const store = crearStore();
    await store.dispatch(listar());

    await store.dispatch(eliminar(2));

    expect(fetchMock).toHaveBeenCalledWith('/api/propietarios/2', { method: 'DELETE' });
    expect(store.getState().propietarios.propietarios).toEqual([]);
  });

  it('getPropiedades carga las propiedades asociadas', async () => {
    const propiedades = [{ id: 3, nombre: 'Casa Centro' }];
    fetchMock.mockResolvedValueOnce(respuesta({ propiedades }));
    const store = crearStore();

    const accion = await store.dispatch(getPropiedades(2));

    expect(fetchMock).toHaveBeenCalledWith('/api/propietarios/2/propiedades', { cache: 'no-store' });
    expect(accion.payload).toEqual(propiedades);
    expect(store.getState().propietarios.propiedadesAsociadas).toEqual(propiedades);
  });

  it('los thunks que fallan por red usan el mensaje de conexión', async () => {
    fetchMock.mockRejectedValue(new Error('offline'));
    const store = crearStore();

    await store.dispatch(listar());
    await store.dispatch(crear(datos));
    await store.dispatch(actualizar({ id: 2, datos }));
    await store.dispatch(eliminar(2));
    await store.dispatch(getPropiedades(2));

    expect(store.getState().propietarios.error).toBe('No se pudo conectar con el servidor.');
  });

  it('limpiarError solo limpia el error', async () => {
    fetchMock.mockResolvedValueOnce(respuestaError('Fallo.', 500));
    const store = crearStore();
    await store.dispatch(listar());

    store.dispatch(limpiarError());

    expect(store.getState().propietarios.error).toBeNull();
    expect(store.getState().propietarios.propietarios).toEqual([]);
  });
});
