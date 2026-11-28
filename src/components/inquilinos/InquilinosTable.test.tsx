import { fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { InquilinoItem } from '@/features/inquilinos/inquilinosSlice';
import { respuesta, respuestaError, renderConStore } from '@/test/helpers';
import { InquilinosTable } from './InquilinosTable';

vi.mock('@/components/ui/dialog', async () => await import('@/test/dialog-falso'));

const inquilino: InquilinoItem = {
  id: 4,
  dni: '40123456',
  nombre: 'Ana Pérez',
  telefono: '3815559999',
  email: 'ana@example.com',
  estado: 'activo',
};

describe('InquilinosTable', () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    fetchMock = vi.fn().mockResolvedValue(respuesta({ ok: true }));
    vi.stubGlobal('fetch', fetchMock);
    vi.stubGlobal('confirm', vi.fn(() => true));
  });

  afterEach(() => vi.unstubAllGlobals());

  it('renderiza los inquilinos', () => {
    renderConStore(<InquilinosTable iniciales={[inquilino]} />);

    expect(screen.getByText('Ana Pérez')).toBeInTheDocument();
    expect(screen.getByText('40123456')).toBeInTheDocument();
    expect(screen.getByText('activo')).toBeInTheDocument();
  });

  it('muestra el estado vacío', () => {
    renderConStore(<InquilinosTable iniciales={[]} />);

    expect(screen.getByText('Sin inquilinos.')).toBeInTheDocument();
  });

  it('abre el formulario de edición', async () => {
    renderConStore(<InquilinosTable iniciales={[inquilino]} />);

    fireEvent.click(screen.getByRole('button', { name: 'Editar' }));

    expect(await screen.findByLabelText('Nombre')).toHaveValue('Ana Pérez');
  });

  it('elimina con confirmación y actualiza la tabla', async () => {
    renderConStore(<InquilinosTable iniciales={[inquilino]} />);

    fireEvent.click(screen.getByRole('button', { name: 'Eliminar' }));

    await waitFor(() => expect(screen.queryByText('Ana Pérez')).not.toBeInTheDocument());
    expect(fetchMock).toHaveBeenCalledWith('/api/inquilinos/4', { method: 'DELETE' });
  });

  it('muestra los contratos del inquilino', async () => {
    fetchMock.mockResolvedValueOnce(respuesta({
      contratos: [{ id: 7, propiedadNombre: 'Casa Centro' }],
    }));
    renderConStore(<InquilinosTable iniciales={[inquilino]} />);

    fireEvent.click(screen.getByRole('button', { name: 'Ver contratos' }));

    expect(await screen.findByText(/Casa Centro/)).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith('/api/inquilinos/4/contratos', { cache: 'no-store' });
  });

  it('muestra el error del servidor al eliminar', async () => {
    fetchMock.mockResolvedValue(respuestaError('Inquilino no encontrado.', 404));
    renderConStore(<InquilinosTable iniciales={[inquilino]} />);

    fireEvent.click(screen.getByRole('button', { name: 'Eliminar' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Inquilino no encontrado.');
  });
});
