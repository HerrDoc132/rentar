import { fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { PropiedadItem } from '@/features/propiedades/propiedadesSlice';
import { respuesta, respuestaError, renderConStore } from '@/test/helpers';
import { CatalogoPropiedades } from './CatalogoPropiedades';
import { PropiedadesPanel } from './PropiedadesPanel';

vi.mock('@/components/ui/dialog', async () => await import('@/test/dialog-falso'));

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
  propietarioNombre: 'Juan Pérez',
  imagenSeed: null,
  imagenUrl: null,
  creadoEn: null,
};

describe('CatalogoPropiedades', () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    fetchMock = vi.fn().mockResolvedValue(respuesta({
      propiedades: [{ ...propiedad, id: 4, nombre: 'Depto Norte' }],
      total: 1, page: 1, limit: 12, totalPages: 1,
    }));
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => vi.unstubAllGlobals());

  it('muestra los datos iniciales del servidor', () => {
    renderConStore(<CatalogoPropiedades
      iniciales={[propiedad]} total={1} page={1} totalPages={1}
    />);

    expect(screen.getByText('Casa Centro')).toBeInTheDocument();
    expect(screen.getByText('1 propiedades disponibles')).toBeInTheDocument();
  });

  it('filtra y muestra los resultados del servidor', async () => {
    renderConStore(<CatalogoPropiedades
      iniciales={[propiedad]} total={1} page={1} totalPages={1}
    />);

    fireEvent.change(screen.getByLabelText('Buscar'), { target: { value: 'norte' } });
    fireEvent.click(screen.getByRole('button', { name: 'Aplicar filtros' }));

    await waitFor(() => expect(screen.getByText('Depto Norte')).toBeInTheDocument());
    expect(fetchMock).toHaveBeenCalledWith('/api/propiedades?q=norte&page=1&limit=12', { cache: 'no-store' });
    expect(screen.getByText('1 propiedades disponibles')).toBeInTheDocument();
  });

  it('cambia de página conservando los filtros', async () => {
    fetchMock.mockResolvedValue(respuesta({
      propiedades: [propiedad], total: 25, page: 2, limit: 12, totalPages: 3,
    }));
    renderConStore(<CatalogoPropiedades
      iniciales={[propiedad]} total={25} page={1} totalPages={3}
    />);

    fireEvent.click(screen.getByRole('button', { name: 'Siguiente' }));

    await waitFor(() => expect(fetchMock).toHaveBeenCalledWith('/api/propiedades?page=2&limit=12', { cache: 'no-store' }));
  });
});

describe('PropiedadesPanel', () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    fetchMock = vi.fn().mockImplementation((url: string) => {
      if (String(url).startsWith('/api/propietarios')) {
        return Promise.resolve(respuesta({ propietarios: [{ id: 2, nombre: 'Juan Pérez' }] }));
      }
      return Promise.resolve(respuesta({ propiedades: [propiedad], total: 1, page: 1, limit: 12, totalPages: 1 }));
    });
    vi.stubGlobal('fetch', fetchMock);
    vi.stubGlobal('confirm', vi.fn(() => true));
  });

  afterEach(() => vi.unstubAllGlobals());

  it('abre el formulario para crear una propiedad', async () => {
    renderConStore(<PropiedadesPanel
      iniciales={[propiedad]} total={1} page={1} totalPages={1} esAdmin
    />);

    fireEvent.click(screen.getByRole('button', { name: 'Nueva propiedad' }));

    expect(await screen.findByLabelText('Nombre')).toBeInTheDocument();
  });

  it('elimina con confirmación y actualiza la tabla', async () => {
    renderConStore(<PropiedadesPanel
      iniciales={[propiedad]} total={1} page={1} totalPages={1} esAdmin
    />);

    fireEvent.click(screen.getByRole('button', { name: 'Eliminar' }));

    await waitFor(() => expect(screen.queryByText('Casa Centro')).not.toBeInTheDocument());
    expect(fetchMock).toHaveBeenCalledWith('/api/propiedades/3', { method: 'DELETE' });
  });

  it('muestra el error del servidor al eliminar', async () => {
    fetchMock.mockImplementation((url: string) => {
      if (String(url).startsWith('/api/propietarios')) {
        return Promise.resolve(respuesta({ propietarios: [] }));
      }
      return Promise.resolve(respuestaError('Propiedad no encontrada.', 404));
    });
    renderConStore(<PropiedadesPanel
      iniciales={[propiedad]} total={1} page={1} totalPages={1} esAdmin
    />);

    fireEvent.click(screen.getByRole('button', { name: 'Eliminar' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Propiedad no encontrada.');
  });

  it('no muestra acciones de escritura para un usuario no admin', () => {
    renderConStore(<PropiedadesPanel
      iniciales={[propiedad]} total={1} page={1} totalPages={1} esAdmin={false}
    />);

    expect(screen.queryByRole('button', { name: 'Nueva propiedad' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Eliminar' })).not.toBeInTheDocument();
  });
});
