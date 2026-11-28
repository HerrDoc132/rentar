import { fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { PropietarioItem } from '@/features/propietarios/propietariosSlice';
import { respuesta, respuestaError, renderConStore } from '@/test/helpers';
import { PropietariosTable } from './PropietariosTable';

vi.mock('@/components/ui/dialog', async () => await import('@/test/dialog-falso'));

const propietario: PropietarioItem = {
  id: 2,
  nombre: 'Juan Pérez',
  dni: '30111222',
  telefono: '3815551234',
  email: 'juan@example.com',
  creadoEn: null,
};

describe('PropietariosTable', () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    fetchMock = vi.fn().mockResolvedValue(respuesta({ ok: true }));
    vi.stubGlobal('fetch', fetchMock);
    vi.stubGlobal('confirm', vi.fn(() => true));
  });

  afterEach(() => vi.unstubAllGlobals());

  it('renderiza los propietarios', () => {
    renderConStore(<PropietariosTable iniciales={[propietario]} />);

    expect(screen.getByText('Juan Pérez')).toBeInTheDocument();
    expect(screen.getByText('30111222')).toBeInTheDocument();
  });

  it('muestra el estado vacío', () => {
    renderConStore(<PropietariosTable iniciales={[]} />);

    expect(screen.getByText('Sin propietarios.')).toBeInTheDocument();
  });

  it('abre el formulario de edición', async () => {
    renderConStore(<PropietariosTable iniciales={[propietario]} />);

    fireEvent.click(screen.getByRole('button', { name: 'Editar' }));

    expect(await screen.findByLabelText('Nombre')).toHaveValue('Juan Pérez');
  });

  it('elimina con confirmación y actualiza la tabla', async () => {
    renderConStore(<PropietariosTable iniciales={[propietario]} />);

    fireEvent.click(screen.getByRole('button', { name: 'Eliminar' }));

    await waitFor(() => expect(screen.queryByText('Juan Pérez')).not.toBeInTheDocument());
    expect(fetchMock).toHaveBeenCalledWith('/api/propietarios/2', { method: 'DELETE' });
  });

  it('muestra las propiedades asociadas', async () => {
    fetchMock.mockResolvedValueOnce(respuesta({
      propiedades: [{ id: 3, nombre: 'Casa Centro' }],
    }));
    renderConStore(<PropietariosTable iniciales={[propietario]} />);

    fireEvent.click(screen.getByRole('button', { name: 'Ver propiedades' }));

    expect(await screen.findByText('Casa Centro')).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith('/api/propietarios/2/propiedades', { cache: 'no-store' });
  });

  it('muestra el error del servidor al eliminar', async () => {
    fetchMock.mockResolvedValue(respuestaError('Propietario no encontrado.', 404));
    renderConStore(<PropietariosTable iniciales={[propietario]} />);

    fireEvent.click(screen.getByRole('button', { name: 'Eliminar' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Propietario no encontrado.');
  });
});
