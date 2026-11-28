import { configureStore } from '@reduxjs/toolkit';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { respuesta, respuestaError } from '@/test/helpers';
import pagosReducer, {
  cobrar, limpiarError, listar, registrar, type PagoItem,
} from './pagosSlice';

const pago: PagoItem = {
  id: 7,
  contratoId: 5,
  mes: '2026-12',
  montoCentavos: 30000000,
  interesCentavos: 0,
  estado: 'pendiente',
  fechaPago: null,
  propiedadNombre: 'Casa Centro',
  inquilinoNombre: 'Ana Pérez',
  montoContratoCentavos: 30000000,
};

function crearStore() {
  return configureStore({ reducer: { pagos: pagosReducer } });
}

const datos = { contratoId: 5, mes: '2026-12', monto: 300000, interes: 5000, fechaPago: '2026-12-05' };

describe('pagosSlice', () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => vi.unstubAllGlobals());

  it('listar guarda los pagos', async () => {
    fetchMock.mockResolvedValueOnce(respuesta({ pagos: [pago] }));
    const store = crearStore();

    await store.dispatch(listar());

    expect(fetchMock).toHaveBeenCalledWith('/api/pagos', { cache: 'no-store' });
    expect(store.getState().pagos.pagos).toEqual([pago]);
    expect(store.getState().pagos.loading).toBe(false);
  });

  it('listar propaga el error del servidor', async () => {
    fetchMock.mockResolvedValueOnce(respuestaError('Sin acceso.', 403));
    const store = crearStore();

    await store.dispatch(listar());

    expect(store.getState().pagos.error).toBe('Sin acceso.');
  });

  it('registrar envía el DTO por JSON', async () => {
    fetchMock.mockResolvedValueOnce(respuesta({ pago: { ...pago, estado: 'pagado' } }, 201));
    const store = crearStore();

    await store.dispatch(registrar(datos));

    expect(fetchMock).toHaveBeenCalledWith('/api/pagos', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(datos),
    });
  });

  it('registrar propaga el error de validación', async () => {
    fetchMock.mockResolvedValueOnce(respuestaError('Contrato, mes y monto son obligatorios.', 400));
    const store = crearStore();

    await store.dispatch(registrar({ contratoId: 0, mes: '', monto: 0 }));

    expect(store.getState().pagos.error).toBe('Contrato, mes y monto son obligatorios.');
  });

  it('cobrar llama a PATCH y marca el pago como pagado en el estado', async () => {
    fetchMock
      .mockResolvedValueOnce(respuesta({ pagos: [pago] }))
      .mockResolvedValueOnce(respuesta({ ok: true }));
    const store = crearStore();
    await store.dispatch(listar());

    await store.dispatch(cobrar(7));

    expect(fetchMock).toHaveBeenCalledWith('/api/pagos/7/cobrar', { method: 'PATCH' });
    expect(store.getState().pagos.pagos[0].estado).toBe('pagado');
  });

  it('cobrar propaga el 404', async () => {
    fetchMock.mockResolvedValueOnce(respuestaError('Pago no encontrado.', 404));
    const store = crearStore();

    await store.dispatch(cobrar(99));

    expect(store.getState().pagos.error).toBe('Pago no encontrado.');
  });

  it('los thunks que fallan por red usan el mensaje de conexión', async () => {
    fetchMock.mockRejectedValue(new Error('offline'));
    const store = crearStore();

    await store.dispatch(listar());
    await store.dispatch(registrar(datos));
    await store.dispatch(cobrar(7));

    expect(store.getState().pagos.error).toBe('No se pudo conectar con el servidor.');
  });

  it('limpiarError solo limpia el error', async () => {
    fetchMock.mockResolvedValueOnce(respuestaError('Fallo.', 500));
    const store = crearStore();
    await store.dispatch(listar());

    store.dispatch(limpiarError());

    expect(store.getState().pagos.error).toBeNull();
    expect(store.getState().pagos.pagos).toEqual([]);
  });
});
