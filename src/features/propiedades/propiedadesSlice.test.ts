import { configureStore } from '@reduxjs/toolkit';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { respuesta, respuestaError } from '@/test/helpers';
import propiedadesReducer, {
  actualizar,
  crear,
  eliminar,
  limpiarError,
  listar,
  obtenerDetalle,
  type PropiedadItem,
} from './propiedadesSlice';

const propiedad: PropiedadItem = {
  id: 3,
  nombre: 'Casa Centro',
  direccion: 'Av. Siempre Viva 123',
  tipo: 'Casa',
  precioCentavos: 30000000,
  estado: 'disponible',
  habitaciones: 3,
  banos: 2,
  garage: true,
  propietarioId: 2,
  imagenSeed: null,
  imagenUrl: null,
  creadoEn: '2026-11-28T12:00:00.000Z',
};

function crearStore() {
  return configureStore({ reducer: { propiedades: propiedadesReducer } });
}

function formDataPropiedad(): FormData {
  const datos = new FormData();
  datos.set('nombre', 'Casa Centro');
  datos.set('direccion', 'Av. Siempre Viva 123');
  datos.set('tipo', 'Casa');
  datos.set('precio', '300000');
  datos.set('estado', 'disponible');
  datos.set('habitaciones', '3');
  datos.set('banos', '2');
  datos.set('garage', '1');
  datos.set('propietarioId', '2');
  datos.set('imagen', new File(['contenido'], 'casa.png', { type: 'image/png' }));
  return datos;
}

describe('propiedadesSlice', () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => vi.unstubAllGlobals());

  it('listar envía todos los filtros combinables y guarda la paginación', async () => {
    fetchMock.mockResolvedValueOnce(respuesta({
      propiedades: [propiedad], total: 25, page: 2, limit: 12, totalPages: 3,
    }));
    const store = crearStore();

    await store.dispatch(listar({
      q: 'centro', tipo: 'Casa', estado: 'disponible', precioMin: 100000,
      precioMax: 400000, habitaciones: 3, banos: 2, garage: true, page: 2, limit: 12,
    }));

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/propiedades?q=centro&tipo=Casa&estado=disponible&precioMin=100000&precioMax=400000&habitaciones=3&banos=2&garage=true&page=2&limit=12',
      { cache: 'no-store' },
    );
    const estado = store.getState().propiedades;
    expect(estado.propiedades).toEqual([propiedad]);
    expect(estado.total).toBe(25);
    expect(estado.page).toBe(2);
    expect(estado.totalPages).toBe(3);
    expect(estado.loading).toBe(false);
  });

  it('listar usa page=1 y limit=12 por defecto y omite filtros vacíos', async () => {
    fetchMock.mockResolvedValueOnce(respuesta({ propiedades: [], total: 0, page: 1, limit: 12, totalPages: 0 }));
    const store = crearStore();

    await store.dispatch(listar({ q: '', garage: false }));

    expect(fetchMock).toHaveBeenCalledWith('/api/propiedades?page=1&limit=12', { cache: 'no-store' });
    expect(store.getState().propiedades.propiedades).toEqual([]);
  });

  it('listar propaga el error del servidor', async () => {
    fetchMock.mockResolvedValueOnce(respuestaError('Sin acceso.', 403));
    const store = crearStore();

    await store.dispatch(listar({}));

    expect(store.getState().propiedades.error).toBe('Sin acceso.');
  });

  it('obtenerDetalle guarda la propiedad consultada', async () => {
    fetchMock.mockResolvedValueOnce(respuesta({ propiedad }));
    const store = crearStore();

    const accion = await store.dispatch(obtenerDetalle(3));

    expect(fetchMock).toHaveBeenCalledWith('/api/propiedades/3', { cache: 'no-store' });
    expect(accion.payload).toEqual(propiedad);
    expect(store.getState().propiedades.actual).toEqual(propiedad);
  });

  it('obtenerDetalle propaga el 404', async () => {
    fetchMock.mockResolvedValueOnce(respuestaError('Propiedad no encontrada.', 404));
    const store = crearStore();

    await store.dispatch(obtenerDetalle(99));

    expect(store.getState().propiedades.error).toBe('Propiedad no encontrada.');
  });

  it('crear envía FormData con la imagen y no la guarda en el estado', async () => {
    fetchMock.mockResolvedValueOnce(respuesta({ propiedad }, 201));
    const store = crearStore();
    const datos = formDataPropiedad();

    await store.dispatch(crear(datos));

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('/api/propiedades');
    expect(init.method).toBe('POST');
    expect(init.body).toBeInstanceOf(FormData);
    expect((init.body as FormData).get('nombre')).toBe('Casa Centro');
    expect((init.body as FormData).get('imagen')).toMatchObject({ name: 'casa.png', type: 'image/png' });
    expect(store.getState().propiedades.actual).toBeNull();
  });

  it('crear propaga el error de validación del servidor', async () => {
    fetchMock.mockResolvedValueOnce(respuestaError('Formato de imagen no soportado.', 400));
    const store = crearStore();

    await store.dispatch(crear(formDataPropiedad()));

    expect(store.getState().propiedades.error).toBe('Formato de imagen no soportado.');
  });

  it('actualizar envía PUT con FormData al id indicado', async () => {
    fetchMock.mockResolvedValueOnce(respuesta({ propiedad }));
    const store = crearStore();

    await store.dispatch(actualizar({ id: 3, datos: formDataPropiedad() }));

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('/api/propiedades/3');
    expect(init.method).toBe('PUT');
    expect(init.body).toBeInstanceOf(FormData);
    expect(store.getState().propiedades.error).toBeNull();
  });

  it('actualizar propaga el 404', async () => {
    fetchMock.mockResolvedValueOnce(respuestaError('Propiedad no encontrada.', 404));
    const store = crearStore();

    await store.dispatch(actualizar({ id: 99, datos: formDataPropiedad() }));

    expect(store.getState().propiedades.error).toBe('Propiedad no encontrada.');
  });

  it('eliminar llama a DELETE y quita la propiedad del estado', async () => {
    fetchMock
      .mockResolvedValueOnce(respuesta({ propiedades: [propiedad], total: 1, page: 1, limit: 12, totalPages: 1 }))
      .mockResolvedValueOnce(respuesta({ ok: true }));
    const store = crearStore();
    await store.dispatch(listar({}));

    await store.dispatch(eliminar(3));

    expect(fetchMock).toHaveBeenCalledWith('/api/propiedades/3', { method: 'DELETE' });
    expect(store.getState().propiedades.propiedades).toEqual([]);
  });

  it('eliminar propaga el error del servidor', async () => {
    fetchMock.mockResolvedValueOnce(respuestaError('Propiedad no encontrada.', 404));
    const store = crearStore();

    await store.dispatch(eliminar(99));

    expect(store.getState().propiedades.error).toBe('Propiedad no encontrada.');
  });

  it('los thunks que fallan por red usan el mensaje de conexión', async () => {
    fetchMock.mockRejectedValue(new Error('offline'));
    const store = crearStore();

    await store.dispatch(listar({}));
    await store.dispatch(obtenerDetalle(3));
    await store.dispatch(crear(formDataPropiedad()));
    await store.dispatch(actualizar({ id: 3, datos: formDataPropiedad() }));
    await store.dispatch(eliminar(3));

    expect(store.getState().propiedades.error).toBe('No se pudo conectar con el servidor.');
  });

  it('limpiarError solo limpia el error', async () => {
    fetchMock.mockResolvedValueOnce(respuestaError('Fallo.', 500));
    const store = crearStore();
    await store.dispatch(listar({}));

    store.dispatch(limpiarError());

    expect(store.getState().propiedades.error).toBeNull();
    expect(store.getState().propiedades.propiedades).toEqual([]);
  });
});
