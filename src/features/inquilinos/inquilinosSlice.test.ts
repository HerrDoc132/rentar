import { configureStore } from '@reduxjs/toolkit';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { respuesta, respuestaError } from '@/test/helpers';
import inquilinosReducer, {
  actualizar, crear, eliminar, getContratos, limpiarError, listar,
  type InquilinoItem,
} from './inquilinosSlice';

const inquilino: InquilinoItem = {
  id: 4,
  dni: '40123456',
  nombre: 'Ana Pérez',
  telefono: '3815559999',
  email: 'ana@example.com',
  estado: 'activo',
};

function crearStore() {
  return configureStore({ reducer: { inquilinos: inquilinosReducer } });
}

const datos = { dni: '40123456', nombre: 'Ana Pérez', telefono: '3815559999', email: 'ana@example.com', estado: 'activo' as const };

describe('inquilinosSlice', () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => vi.unstubAllGlobals());

  it('listar guarda los inquilinos', async () => {
    fetchMock.mockResolvedValueOnce(respuesta({ inquilinos: [inquilino] }));
    const store = crearStore();

    await store.dispatch(listar());

    expect(fetchMock).toHaveBeenCalledWith('/api/inquilinos', { cache: 'no-store' });
    expect(store.getState().inquilinos.inquilinos).toEqual([inquilino]);
    expect(store.getState().inquilinos.loading).toBe(false);
  });

  it('listar propaga el error del servidor', async () => {
    fetchMock.mockResolvedValueOnce(respuestaError('Sin acceso.', 403));
    const store = crearStore();

    await store.dispatch(listar());

    expect(store.getState().inquilinos.error).toBe('Sin acceso.');
  });

  it('crear envía el DTO por JSON', async () => {
    fetchMock.mockResolvedValueOnce(respuesta({ inquilino }, 201));
    const store = crearStore();

    await store.dispatch(crear(datos));

    expect(fetchMock).toHaveBeenCalledWith('/api/inquilinos', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(datos),
    });
  });

  it('crear muestra tal cual el mensaje del 409 (DNI duplicado)', async () => {
    fetchMock.mockResolvedValueOnce(respuestaError('Ya existe un inquilino con ese DNI.', 409));
    const store = crearStore();

    await store.dispatch(crear(datos));

    expect(store.getState().inquilinos.error).toBe('Ya existe un inquilino con ese DNI.');
  });

  it('actualizar envía el estado para no perder el inactivo', async () => {
    fetchMock.mockResolvedValueOnce(respuesta({ inquilino: { ...inquilino, estado: 'inactivo' } }));
    const store = crearStore();

    await store.dispatch(actualizar({ id: 4, datos: { ...datos, estado: 'inactivo' } }));

    expect(fetchMock).toHaveBeenCalledWith('/api/inquilinos/4', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...datos, estado: 'inactivo' }),
    });
  });

  it('actualizar propaga el error de estado inválido', async () => {
    fetchMock.mockResolvedValueOnce(respuestaError('Estado inválido.', 400));
    const store = crearStore();

    await store.dispatch(actualizar({ id: 4, datos: { ...datos, estado: 'otro' as 'activo' } }));

    expect(store.getState().inquilinos.error).toBe('Estado inválido.');
  });

  it('eliminar llama a DELETE y quita el inquilino del estado', async () => {
    fetchMock
      .mockResolvedValueOnce(respuesta({ inquilinos: [inquilino] }))
      .mockResolvedValueOnce(respuesta({ ok: true }));
    const store = crearStore();
    await store.dispatch(listar());

    await store.dispatch(eliminar(4));

    expect(fetchMock).toHaveBeenCalledWith('/api/inquilinos/4', { method: 'DELETE' });
    expect(store.getState().inquilinos.inquilinos).toEqual([]);
  });

  it('getContratos carga los contratos del inquilino', async () => {
    const contratos = [{ id: 7, propiedadNombre: 'Casa Centro' }];
    fetchMock.mockResolvedValueOnce(respuesta({ contratos }));
    const store = crearStore();

    const accion = await store.dispatch(getContratos(4));

    expect(fetchMock).toHaveBeenCalledWith('/api/inquilinos/4/contratos', { cache: 'no-store' });
    expect(accion.payload).toEqual(contratos);
    expect(store.getState().inquilinos.contratos).toEqual(contratos);
  });

  it('los thunks que fallan por red usan el mensaje de conexión', async () => {
    fetchMock.mockRejectedValue(new Error('offline'));
    const store = crearStore();

    await store.dispatch(listar());
    await store.dispatch(crear(datos));
    await store.dispatch(actualizar({ id: 4, datos }));
    await store.dispatch(eliminar(4));
    await store.dispatch(getContratos(4));

    expect(store.getState().inquilinos.error).toBe('No se pudo conectar con el servidor.');
  });

  it('limpiarError solo limpia el error', async () => {
    fetchMock.mockResolvedValueOnce(respuestaError('Fallo.', 500));
    const store = crearStore();
    await store.dispatch(listar());

    store.dispatch(limpiarError());

    expect(store.getState().inquilinos.error).toBeNull();
    expect(store.getState().inquilinos.inquilinos).toEqual([]);
  });
});
