import { fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { PropiedadItem } from '@/features/propiedades/propiedadesSlice';
import { respuesta, respuestaError, renderConStore } from '@/test/helpers';
import { PropiedadForm } from './PropiedadForm';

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
  creadoEn: null,
};

describe('PropiedadForm', () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    fetchMock = vi.fn().mockResolvedValue(respuesta({
      propietarios: [{ id: 2, nombre: 'Juan Pérez' }],
    }));
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => vi.unstubAllGlobals());

  it('carga los propietarios y crea la propiedad con FormData e imagen', async () => {
    fetchMock
      .mockResolvedValueOnce(respuesta({ propietarios: [{ id: 2, nombre: 'Juan Pérez' }] }))
      .mockResolvedValueOnce(respuesta({ propiedad }, 201));
    const onGuardado = vi.fn();
    renderConStore(<PropiedadForm onGuardado={onGuardado} />);

    fireEvent.change(await screen.findByLabelText('Propietario'), { target: { value: '2' } });
    fireEvent.change(screen.getByLabelText('Nombre'), { target: { value: 'Casa Centro' } });
    fireEvent.change(screen.getByLabelText('Dirección'), { target: { value: 'Av. Siempre Viva 123' } });
    fireEvent.change(screen.getByLabelText('Precio'), { target: { value: '300000' } });
    fireEvent.change(screen.getByLabelText('Imagen'), {
      target: { files: [new File(['img'], 'casa.png', { type: 'image/png' })] },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }));

    await waitFor(() => expect(onGuardado).toHaveBeenCalled());
    const [, init] = fetchMock.mock.calls[1];
    expect(init.method).toBe('POST');
    expect(init.body).toBeInstanceOf(FormData);
    expect((init.body as FormData).get('nombre')).toBe('Casa Centro');
    expect((init.body as FormData).get('direccion')).toBe('Av. Siempre Viva 123');
    expect((init.body as FormData).get('precio')).toBe('300000');
    expect((init.body as FormData).get('propietarioId')).toBe('2');
    expect((init.body as FormData).get('imagen')).toMatchObject({ name: 'casa.png' });
  });

  it('rechaza imágenes con formato no permitido antes de llamar al servidor', async () => {
    renderConStore(<PropiedadForm onGuardado={vi.fn()} />);

    fireEvent.change(await screen.findByLabelText('Propietario'), { target: { value: '2' } });
    fireEvent.change(screen.getByLabelText('Nombre'), { target: { value: 'Casa Centro' } });
    fireEvent.change(screen.getByLabelText('Dirección'), { target: { value: 'Av. Siempre Viva 123' } });
    fireEvent.change(screen.getByLabelText('Precio'), { target: { value: '300000' } });
    fireEvent.change(screen.getByLabelText('Imagen'), {
      target: { files: [new File(['x'], 'documento.pdf', { type: 'application/pdf' })] },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Formato de imagen no soportado.');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('rechaza imágenes de más de 5 MB', async () => {
    renderConStore(<PropiedadForm onGuardado={vi.fn()} />);

    fireEvent.change(await screen.findByLabelText('Propietario'), { target: { value: '2' } });
    fireEvent.change(screen.getByLabelText('Nombre'), { target: { value: 'Casa Centro' } });
    fireEvent.change(screen.getByLabelText('Dirección'), { target: { value: 'Av. Siempre Viva 123' } });
    fireEvent.change(screen.getByLabelText('Precio'), { target: { value: '300000' } });
    fireEvent.change(screen.getByLabelText('Imagen'), {
      target: { files: [new File([new Uint8Array(5 * 1024 * 1024 + 1)], 'grande.png', { type: 'image/png' })] },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('La imagen no puede pesar más de 5 MB.');
  });

  it('en modo edición precarga los datos y envía PUT sin imagen nueva', async () => {
    fetchMock
      .mockResolvedValueOnce(respuesta({ propietarios: [{ id: 2, nombre: 'Juan Pérez' }] }))
      .mockResolvedValueOnce(respuesta({ propiedad }));
    renderConStore(<PropiedadForm propiedad={propiedad} onGuardado={vi.fn()} />);

    expect(await screen.findByLabelText('Nombre')).toHaveValue('Casa Centro');
    expect(screen.getByLabelText('Precio')).toHaveValue(300000);
    expect(screen.getByLabelText('Propietario')).toHaveValue('2');
    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }));

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
    const [url, init] = fetchMock.mock.calls[1];
    expect(url).toBe('/api/propiedades/3');
    expect(init.method).toBe('PUT');
    expect((init.body as FormData).get('imagen')).toBeNull();
  });

  it('muestra el error del servidor', async () => {
    fetchMock
      .mockResolvedValueOnce(respuesta({ propietarios: [{ id: 2, nombre: 'Juan Pérez' }] }))
      .mockResolvedValueOnce(respuestaError('Nombre, dirección, precio y propietario son obligatorios.', 400));
    renderConStore(<PropiedadForm onGuardado={vi.fn()} />);

    fireEvent.change(await screen.findByLabelText('Propietario'), { target: { value: '2' } });
    fireEvent.change(screen.getByLabelText('Nombre'), { target: { value: 'Casa Centro' } });
    fireEvent.change(screen.getByLabelText('Dirección'), { target: { value: 'Av. Siempre Viva 123' } });
    fireEvent.change(screen.getByLabelText('Precio'), { target: { value: '300000' } });
    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('obligatorios');
  });
});
