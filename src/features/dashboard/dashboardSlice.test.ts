import { configureStore } from '@reduxjs/toolkit';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { respuesta, respuestaError } from '@/test/helpers';
import dashboardReducer, { fetchDashboardThunk, limpiarError } from './dashboardSlice';

const stats = { propiedades: 12, ingresosCobrados: 450000 };

function crearStore() {
  return configureStore({ reducer: { dashboard: dashboardReducer } });
}

describe('dashboardSlice', () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => vi.unstubAllGlobals());

  it('fetchDashboardThunk guarda las estadísticas y marca loading', async () => {
    fetchMock.mockResolvedValueOnce(respuesta({ stats }));
    const store = crearStore();

    const promesa = store.dispatch(fetchDashboardThunk());
    expect(store.getState().dashboard.loading).toBe(true);
    await promesa;

    expect(fetchMock).toHaveBeenCalledWith('/api/dashboard', { cache: 'no-store' });
    expect(store.getState().dashboard.stats).toEqual(stats);
    expect(store.getState().dashboard.loading).toBe(false);
  });

  it('fetchDashboardThunk propaga el 401', async () => {
    fetchMock.mockResolvedValueOnce(respuestaError('Sin sesión.', 401));
    const store = crearStore();

    await store.dispatch(fetchDashboardThunk());

    expect(store.getState().dashboard.error).toBe('Sin sesión.');
  });

  it('fetchDashboardThunk usa el mensaje de conexión ante error de red', async () => {
    fetchMock.mockRejectedValue(new Error('offline'));
    const store = crearStore();

    await store.dispatch(fetchDashboardThunk());

    expect(store.getState().dashboard.error).toBe('No se pudo conectar con el servidor.');
  });

  it('limpiarError sólo limpia el error', async () => {
    fetchMock.mockResolvedValueOnce(respuestaError('Fallo.', 500));
    const store = crearStore();
    await store.dispatch(fetchDashboardThunk());

    store.dispatch(limpiarError());

    expect(store.getState().dashboard.error).toBeNull();
    expect(store.getState().dashboard.stats).toEqual({});
  });
});
