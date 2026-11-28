import { configureStore } from '@reduxjs/toolkit';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { respuesta, respuestaError } from '@/test/helpers';
import contratosReducer, {
  actualizarMonto, crear, finalizar, getHistorial, limpiarError, listar, renovar,
  type ContratoItem, type HistorialItem,
} from './contratosSlice';

const contrato: ContratoItem = {
  id: 5,
  propiedadId: 3,
  inquilinoId: 2,
  fechaInicio: '2026-12-01',
  fechaFin: '2027-11-30',
  montoCentavos: 30000000,
  estado: 'activo',
  propiedadNombre: 'Depto Centro',
  inquilinoNombre: 'Ana Pérez',
};

const historial: HistorialItem[] = [{
  id: 1,
  contratoId: 5,
  campo: 'montoCentavos',
  valorAnterior: '29000000',
  valorNuevo: '30000000',
  usuario: 'admin@test.com',
  creadoEn: '2026-11-28T12:00:00.000Z',
}];

function crearStore() {
  return configureStore({ reducer: { contratos: contratosReducer } });
}

describe('contratosSlice', () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => vi.unstubAllGlobals());

  it('listar guarda los contratos del servidor', async () => {
    fetchMock.mockResolvedValueOnce(respuesta({ contratos: [contrato] }));
    const store = crearStore();

    await store.dispatch(listar());

    expect(fetchMock).toHaveBeenCalledWith('/api/contratos', { cache: 'no-store' });
    expect(store.getState().contratos.contratos).toEqual([contrato]);
    expect(store.getState().contratos.loading).toBe(false);
  });

  it('listar propaga el error del servidor', async () => {
    fetchMock.mockResolvedValueOnce(respuestaError('Sin acceso.', 403));
    const store = crearStore();

    await store.dispatch(listar());

    expect(store.getState().contratos.error).toBe('Sin acceso.');
  });

  it('crear envía el DTO completo', async () => {
    fetchMock.mockResolvedValueOnce(respuesta({ ok: true }));
    const store = crearStore();
    const dto = {
      propiedadId: 3,
      inquilinoId: 2,
      fechaInicio: '2026-12-01',
      fechaFin: '2027-11-30',
      monto: 300000,
    };

    await store.dispatch(crear(dto));

    expect(fetchMock).toHaveBeenCalledWith('/api/contratos', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(dto),
    });
    expect(store.getState().contratos.error).toBeNull();
  });

  it('crear muestra tal cual el mensaje del 409 (propiedad ocupada)', async () => {
    fetchMock.mockResolvedValueOnce(respuestaError('La propiedad ya está ocupada.', 409));
    const store = crearStore();

    await store.dispatch(crear({
      propiedadId: 3, inquilinoId: 2, fechaInicio: '2026-12-01', fechaFin: '2027-11-30', monto: 300000,
    }));

    expect(store.getState().contratos.error).toBe('La propiedad ya está ocupada.');
  });

  it('renovar devuelve la nueva fecha de fin', async () => {
    fetchMock.mockResolvedValueOnce(respuesta({ nuevaFechaFin: '2028-11-30' }));
    const store = crearStore();

    const accion = await store.dispatch(renovar(5));

    expect(fetchMock).toHaveBeenCalledWith('/api/contratos/5/renovar', { method: 'PATCH' });
    expect(accion.payload).toBe('2028-11-30');
  });

  it('renovar propaga el error del servidor', async () => {
    fetchMock.mockResolvedValueOnce(respuestaError('No se pudo renovar.', 409));
    const store = crearStore();

    await store.dispatch(renovar(5));

    expect(store.getState().contratos.error).toBe('No se pudo renovar.');
  });

  it('actualizarMonto envía monto y nota opcional', async () => {
    fetchMock.mockResolvedValueOnce(respuesta({ ok: true }));
    const store = crearStore();

    await store.dispatch(actualizarMonto({ id: 5, monto: 320000, nota: 'Ajuste anual' }));

    expect(fetchMock).toHaveBeenCalledWith('/api/contratos/5/monto', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ monto: 320000, nota: 'Ajuste anual' }),
    });
    expect(store.getState().contratos.error).toBeNull();
  });

  it('actualizarMonto propaga el error del servidor', async () => {
    fetchMock.mockResolvedValueOnce(respuestaError('Monto inválido.', 400));
    const store = crearStore();

    await store.dispatch(actualizarMonto({ id: 5, monto: -1 }));

    expect(store.getState().contratos.error).toBe('Monto inválido.');
  });

  it('finalizar llama al endpoint correcto', async () => {
    fetchMock.mockResolvedValueOnce(respuesta({ ok: true }));
    const store = crearStore();

    await store.dispatch(finalizar(5));

    expect(fetchMock).toHaveBeenCalledWith('/api/contratos/5/finalizar', { method: 'PATCH' });
    expect(store.getState().contratos.error).toBeNull();
  });

  it('finalizar propaga el error del servidor', async () => {
    fetchMock.mockResolvedValueOnce(respuestaError('Contrato no encontrado.', 404));
    const store = crearStore();

    await store.dispatch(finalizar(5));

    expect(store.getState().contratos.error).toBe('Contrato no encontrado.');
  });

  it('getHistorial carga el historial y gestiona su estado de carga', async () => {
    fetchMock.mockResolvedValueOnce(respuesta({ historial }));
    const store = crearStore();

    await store.dispatch(getHistorial(5));

    expect(fetchMock).toHaveBeenCalledWith('/api/contratos/5/historial', { cache: 'no-store' });
    expect(store.getState().contratos.historial).toEqual(historial);
    expect(store.getState().contratos.historialLoading).toBe(false);
  });

  it('getHistorial propaga el error del servidor', async () => {
    fetchMock.mockResolvedValueOnce(respuestaError('Historial no disponible.', 500));
    const store = crearStore();

    await store.dispatch(getHistorial(5));

    expect(store.getState().contratos.error).toBe('Historial no disponible.');
    expect(store.getState().contratos.historialLoading).toBe(false);
  });

  it('los thunks que fallan por red usan el mensaje de conexión', async () => {
    fetchMock.mockRejectedValue(new Error('offline'));
    const store = crearStore();

    await store.dispatch(listar());
    expect(store.getState().contratos.error).toBe('No se pudo conectar con el servidor.');

    await store.dispatch(crear({
      propiedadId: 3, inquilinoId: 2, fechaInicio: '2026-12-01', fechaFin: '2027-11-30', monto: 300000,
    }));
    await store.dispatch(renovar(5));
    await store.dispatch(actualizarMonto({ id: 5, monto: 1 }));
    await store.dispatch(finalizar(5));
    await store.dispatch(getHistorial(5));
    expect(store.getState().contratos.error).toBe('No se pudo conectar con el servidor.');
  });

  it('limpiarError solo limpia el error', async () => {
    fetchMock.mockResolvedValueOnce(respuestaError('Fallo.', 500));
    const store = crearStore();
    await store.dispatch(listar());

    store.dispatch(limpiarError());

    expect(store.getState().contratos.error).toBeNull();
    expect(store.getState().contratos.contratos).toEqual([]);
  });
});
