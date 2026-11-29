import { configureStore } from '@reduxjs/toolkit';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { formatearFechaHora } from '@/lib/fechas';
import { respuesta, respuestaError } from '@/test/helpers';
import solicitudesReducer, {
  actualizarEstado, aprobar, borrarRequisito, cargarRequisitos, crear, crearRequisito,
  limpiarError, listar, subirDocumento, verificarRequisito,
} from './solicitudesSlice';

/** Objeto plano tal como lo devuelve GET /api/solicitudes (regresión PR #5). */
const filaPlana = {
  id: 7,
  propiedadId: 3,
  usuarioId: null,
  visitanteNombre: 'Juan Pérez',
  visitanteEmail: 'juan@test.com',
  estado: 'nueva' as const,
  creadoEn: '2026-11-28T12:00:00.000Z',
  propiedadNombre: 'Depto Centro',
};

function crearStore() {
  return configureStore({ reducer: { solicitudes: solicitudesReducer } });
}

describe('solicitudesSlice', () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => vi.unstubAllGlobals());

  it('listar consume las filas planas y conserva todas las columnas (regresión PR #5)', async () => {
    fetchMock.mockResolvedValueOnce(respuesta({ solicitudes: [filaPlana] }));
    const store = crearStore();

    await store.dispatch(listar());

    expect(fetchMock).toHaveBeenCalledWith('/api/solicitudes', { cache: 'no-store' });
    expect(store.getState().solicitudes.solicitudes).toEqual([{
      ...filaPlana,
      creadoEnTexto: formatearFechaHora(filaPlana.creadoEn),
    }]);
    expect(store.getState().solicitudes.solicitudes[0]).toMatchObject({
      visitanteNombre: 'Juan Pérez',
      visitanteEmail: 'juan@test.com',
      estado: 'nueva',
      propiedadNombre: 'Depto Centro',
    });
    expect(store.getState().solicitudes.error).toBeNull();
  });

  it('listar muestra "—" cuando no hay fecha', async () => {
    fetchMock.mockResolvedValueOnce(respuesta({ solicitudes: [{ ...filaPlana, creadoEn: null }] }));
    const store = crearStore();

    await store.dispatch(listar());

    expect(store.getState().solicitudes.solicitudes[0].creadoEnTexto).toBe('—');
  });

  it('listar propaga el error del servidor', async () => {
    fetchMock.mockResolvedValueOnce(respuestaError('No hay permisos.', 403));
    const store = crearStore();

    await store.dispatch(listar());

    expect(store.getState().solicitudes).toEqual({
      solicitudes: [],
      requisitos: [],
      catalogo: [],
      loading: false,
      error: 'No hay permisos.',
    });
  });

  it('listar maneja la pérdida de conexión', async () => {
    fetchMock.mockRejectedValueOnce(new Error('offline'));
    const store = crearStore();

    await store.dispatch(listar());

    expect(store.getState().solicitudes.error).toBe('No se pudo conectar con el servidor.');
  });

  it('crear devuelve el id generado', async () => {
    fetchMock.mockResolvedValueOnce(respuesta({ id: 42 }));
    const store = crearStore();
    const dto = { propiedadId: 3, visitanteNombre: 'Juan', visitanteEmail: 'juan@test.com' };

    const accion = await store.dispatch(crear(dto));

    expect(fetchMock).toHaveBeenCalledWith('/api/solicitudes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(dto),
    });
    expect(accion.payload).toBe(42);
  });

  it('crear propaga el error del servidor', async () => {
    fetchMock.mockResolvedValueOnce(respuestaError('La propiedad no existe.', 404));
    const store = crearStore();

    await store.dispatch(crear({ propiedadId: 99 }));

    expect(store.getState().solicitudes.error).toBe('La propiedad no existe.');
  });

  it('actualizarEstado envía solo estados manuales, nunca "aprobada"', async () => {
    fetchMock.mockResolvedValueOnce(respuesta({ ok: true }));
    const store = crearStore();

    await store.dispatch(actualizarEstado({ id: 7, estado: 'contactado' }));

    expect(fetchMock).toHaveBeenCalledWith('/api/solicitudes/7', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ estado: 'contactado' }),
    });
    expect(JSON.stringify(store.getState())).not.toContain('aprobada');
  });

  it('actualizarEstado propaga el mensaje de error y mantiene las filas', async () => {
    fetchMock.mockResolvedValueOnce(respuestaError('Estado no permitido.', 400));
    const store = crearStore();
    store.dispatch({
      type: 'solicitudes/listar/fulfilled',
      payload: [{ ...filaPlana, creadoEnTexto: formatearFechaHora(filaPlana.creadoEn) }],
    });

    await store.dispatch(actualizarEstado({ id: 7, estado: 'cerrada' }));

    expect(store.getState().solicitudes.error).toBe('Estado no permitido.');
    expect(store.getState().solicitudes.solicitudes).toHaveLength(1);
    expect(store.getState().solicitudes.solicitudes[0].visitanteEmail).toBe('juan@test.com');
  });

  it('verificarRequisito envía el par requisito/verificado', async () => {
    fetchMock.mockResolvedValueOnce(respuesta({ ok: true }));
    const store = crearStore();

    await store.dispatch(verificarRequisito({ id: 7, requisitoId: 2, verificado: true }));

    expect(fetchMock).toHaveBeenCalledWith('/api/solicitudes/7/requisitos', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ requisitoId: 2, verificado: true }),
    });
    expect(store.getState().solicitudes.error).toBeNull();
  });

  it('verificarRequisito propaga el error del servidor', async () => {
    fetchMock.mockResolvedValueOnce(respuestaError('Requisito inexistente.', 404));
    const store = crearStore();

    await store.dispatch(verificarRequisito({ id: 7, requisitoId: 99, verificado: false }));

    expect(store.getState().solicitudes.error).toBe('Requisito inexistente.');
  });

  it('aprobar usa únicamente el endpoint de aprobación', async () => {
    fetchMock.mockResolvedValueOnce(respuesta({ ok: true }));
    const store = crearStore();

    await store.dispatch(aprobar(7));

    expect(fetchMock).toHaveBeenCalledWith('/api/solicitudes/7/aprobar', { method: 'POST' });
    expect(store.getState().solicitudes.error).toBeNull();
  });

  it('aprobar propaga el error del servidor', async () => {
    fetchMock.mockResolvedValueOnce(respuestaError('Faltan requisitos.', 409));
    const store = crearStore();

    await store.dispatch(aprobar(7));

    expect(store.getState().solicitudes.error).toBe('Faltan requisitos.');
  });

  it('los thunks que fallan por red usan el mensaje de conexión', async () => {
    fetchMock.mockRejectedValue(new Error('offline'));
    const store = crearStore();

    await store.dispatch(crear({ propiedadId: 3 }));
    expect(store.getState().solicitudes.error).toBe('No se pudo conectar con el servidor.');

    await store.dispatch(actualizarEstado({ id: 7, estado: 'nueva' }));
    await store.dispatch(verificarRequisito({ id: 7, requisitoId: 1, verificado: true }));
    await store.dispatch(aprobar(7));
    expect(store.getState().solicitudes.error).toBe('No se pudo conectar con el servidor.');
  });

  it('limpiarError solo limpia el error', async () => {
    fetchMock.mockResolvedValueOnce(respuestaError('Fallo.', 500));
    const store = crearStore();
    await store.dispatch(listar());

    store.dispatch(limpiarError());

    expect(store.getState().solicitudes.error).toBeNull();
  });

  it('cargarRequisitos consume la lista y acepta lista vacía', async () => {
    const requisito = {
      id: 1, solicitudId: 7, tipo: 'pago' as const, descripcion: 'Reserva',
      verificado: true, montoCentavos: 100, blobUrl: null,
      verificadoPor: 'admin@test.com', verificadoEn: null, creadoEn: null,
    };
    fetchMock.mockResolvedValueOnce(respuesta({ requisitos: [requisito] }));
    const store = crearStore();

    await store.dispatch(cargarRequisitos(7));

    expect(fetchMock).toHaveBeenCalledWith('/api/solicitudes/7/requisitos', { cache: 'no-store' });
    expect(store.getState().solicitudes.requisitos).toEqual([requisito]);

    fetchMock.mockResolvedValueOnce(respuesta({ requisitos: [] }));
    await store.dispatch(cargarRequisitos(8));
    expect(store.getState().solicitudes.requisitos).toEqual([]);
  });

  it('cargarRequisitos propaga el error del servidor', async () => {
    fetchMock.mockResolvedValueOnce(respuestaError('Sin permisos.', 403));
    const store = crearStore();

    await store.dispatch(cargarRequisitos(7));

    expect(store.getState().solicitudes.error).toBe('Sin permisos.');
  });

  it('crearRequisito y borrarRequisito usan los endpoints correctos', async () => {
    fetchMock.mockResolvedValueOnce(respuesta({ id: 12 }));
    const store = crearStore();
    const dto = { tipo: 'documento' as const, descripcion: 'DNI', montoCentavos: null };

    await expect(store.dispatch(crearRequisito({ id: 7, dto })).unwrap()).resolves.toBe(12);
    expect(fetchMock).toHaveBeenCalledWith('/api/solicitudes/7/requisitos', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(dto),
    });

    fetchMock.mockResolvedValueOnce(respuesta({ ok: true }));
    await store.dispatch(borrarRequisito({ id: 7, requisitoId: 12 }));
    expect(fetchMock).toHaveBeenCalledWith('/api/solicitudes/7/requisitos/12', { method: 'DELETE' });
  });

  it('subirDocumento envía FormData sin guardar el archivo en Redux', async () => {
    fetchMock.mockResolvedValueOnce(respuesta({ blobUrl: 'https://blob.test/x.pdf' }));
    const store = crearStore();
    const archivo = new File(['x'], 'dni.pdf', { type: 'application/pdf' });

    await expect(store.dispatch(subirDocumento({ id: 7, requisitoId: 2, archivo })).unwrap())
      .resolves.toBe('https://blob.test/x.pdf');

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('/api/solicitudes/7/requisitos/2/archivo');
    expect(init.method).toBe('POST');
    expect((init.body as FormData).get('archivo')).toBe(archivo);
    expect(JSON.stringify(store.getState())).not.toContain('dni.pdf');
  });
});
