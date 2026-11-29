import { configureStore } from '@reduxjs/toolkit';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { respuesta, respuestaError } from '@/test/helpers';
import alertasReducer, {
  fetchAlertasThunk, limpiarError, marcarLeidaThunk, marcarTodasLeidasThunk,
  type AlertaItem,
} from './alertasSlice';

const nueva: AlertaItem = {
  id: 7,
  tipo: 'pago',
  mensaje: 'Pago vencido',
  detalle: 'Contrato #5',
  leido: false,
  creadoEn: '2026-11-29T00:00:00.000Z',
};
const leida: AlertaItem = { ...nueva, id: 8, mensaje: 'Contrato renovado', leido: true };

function crearStore() {
  return configureStore({ reducer: { alertas: alertasReducer } });
}

describe('alertasSlice', () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => vi.unstubAllGlobals());

  it('fetchAlertasThunk guarda las alertas y marca loading', async () => {
    fetchMock.mockResolvedValueOnce(respuesta({ alertas: [nueva, leida] }));
    const store = crearStore();

    const promesa = store.dispatch(fetchAlertasThunk());
    expect(store.getState().alertas.loading).toBe(true);
    await promesa;

    expect(fetchMock).toHaveBeenCalledWith('/api/alertas', { cache: 'no-store' });
    expect(store.getState().alertas.alertas).toEqual([nueva, leida]);
    expect(store.getState().alertas.loading).toBe(false);
  });

  it('fetchAlertasThunk propaga el error del servidor', async () => {
    fetchMock.mockResolvedValueOnce(respuestaError('Sin acceso.', 403));
    const store = crearStore();

    await store.dispatch(fetchAlertasThunk());

    expect(store.getState().alertas.error).toBe('Sin acceso.');
    expect(store.getState().alertas.loading).toBe(false);
  });

  it('marcarLeidaThunk llama a PATCH y actualiza el estado sin recargar', async () => {
    fetchMock
      .mockResolvedValueOnce(respuesta({ alertas: [nueva, leida] }))
      .mockResolvedValueOnce(respuesta({ ok: true }));
    const store = crearStore();
    await store.dispatch(fetchAlertasThunk());

    await store.dispatch(marcarLeidaThunk(7));

    expect(fetchMock).toHaveBeenCalledWith('/api/alertas/7/leer', { method: 'PATCH' });
    expect(store.getState().alertas.alertas[0].leido).toBe(true);
  });

  it('marcarLeidaThunk propaga el 404', async () => {
    fetchMock.mockResolvedValueOnce(respuestaError('Alerta no encontrada.', 404));
    const store = crearStore();

    await store.dispatch(marcarLeidaThunk(99));

    expect(store.getState().alertas.error).toBe('Alerta no encontrada.');
  });

  it('marcarTodasLeidasThunk marca todas como leídas', async () => {
    fetchMock
      .mockResolvedValueOnce(respuesta({ alertas: [nueva, leida] }))
      .mockResolvedValueOnce(respuesta({ ok: true }));
    const store = crearStore();
    await store.dispatch(fetchAlertasThunk());

    await store.dispatch(marcarTodasLeidasThunk());

    expect(fetchMock).toHaveBeenCalledWith('/api/alertas/leer-todas', { method: 'PATCH' });
    expect(store.getState().alertas.alertas.every((a) => a.leido)).toBe(true);
  });

  it('marcarTodasLeidasThunk propaga el error de red', async () => {
    fetchMock.mockRejectedValue(new Error('offline'));
    const store = crearStore();

    await store.dispatch(marcarTodasLeidasThunk());

    expect(store.getState().alertas.error).toBe('No se pudo conectar con el servidor.');
  });

  it('limpiarError sólo limpia el error', async () => {
    fetchMock.mockResolvedValueOnce(respuestaError('Fallo.', 500));
    const store = crearStore();
    await store.dispatch(fetchAlertasThunk());

    store.dispatch(limpiarError());

    expect(store.getState().alertas.error).toBeNull();
    expect(store.getState().alertas.alertas).toEqual([]);
  });
});
