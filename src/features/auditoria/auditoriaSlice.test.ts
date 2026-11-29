import { configureStore } from '@reduxjs/toolkit';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { respuesta, respuestaError } from '@/test/helpers';
import auditoriaReducer, { fetchAuditoriaThunk, limpiarError, type AuditoriaItem } from './auditoriaSlice';

const fila: AuditoriaItem = {
  id: 1,
  usuario: 'admin@gmail.com',
  accion: 'Creó la propiedad Casa Centro',
  creadoEn: '2026-11-29T00:00:00.000Z',
};

function crearStore() {
  return configureStore({ reducer: { auditoria: auditoriaReducer } });
}

describe('auditoriaSlice', () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => vi.unstubAllGlobals());

  it('fetchAuditoriaThunk guarda el listado y marca loading', async () => {
    fetchMock.mockResolvedValueOnce(respuesta({ auditoria: [fila] }));
    const store = crearStore();

    const promesa = store.dispatch(fetchAuditoriaThunk());
    expect(store.getState().auditoria.loading).toBe(true);
    await promesa;

    expect(fetchMock).toHaveBeenCalledWith('/api/auditoria', { cache: 'no-store' });
    expect(store.getState().auditoria.auditoria).toEqual([fila]);
    expect(store.getState().auditoria.loading).toBe(false);
  });

  it('fetchAuditoriaThunk propaga el 403', async () => {
    fetchMock.mockResolvedValueOnce(respuestaError('Sin acceso.', 403));
    const store = crearStore();

    await store.dispatch(fetchAuditoriaThunk());

    expect(store.getState().auditoria.error).toBe('Sin acceso.');
  });

  it('fetchAuditoriaThunk usa el mensaje de conexión ante error de red', async () => {
    fetchMock.mockRejectedValue(new Error('offline'));
    const store = crearStore();

    await store.dispatch(fetchAuditoriaThunk());

    expect(store.getState().auditoria.error).toBe('No se pudo conectar con el servidor.');
  });

  it('limpiarError sólo limpia el error', async () => {
    fetchMock.mockResolvedValueOnce(respuestaError('Fallo.', 500));
    const store = crearStore();
    await store.dispatch(fetchAuditoriaThunk());

    store.dispatch(limpiarError());

    expect(store.getState().auditoria.error).toBeNull();
    expect(store.getState().auditoria.auditoria).toEqual([]);
  });
});
