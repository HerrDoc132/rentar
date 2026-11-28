import { fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { PagoItem } from '@/features/pagos/pagosSlice';
import { respuesta, respuestaError, renderConStore } from '@/test/helpers';
import { PagosTable } from './PagosTable';

vi.mock('@/components/ui/dialog', async () => await import('@/test/dialog-falso'));

const pagoPendiente: PagoItem = {
  id: 7,
  contratoId: 5,
  mes: '2026-12',
  montoCentavos: 30000000,
  interesCentavos: 500000,
  estado: 'pendiente',
  fechaPago: null,
  propiedadNombre: 'Casa Centro',
  inquilinoNombre: 'Ana Pérez',
  montoContratoCentavos: 30000000,
};

describe('PagosTable', () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    fetchMock = vi.fn().mockImplementation((url: string) => {
      if (String(url) === '/api/contratos') {
        return Promise.resolve(respuesta({ contratos: [{ id: 5, propiedadNombre: 'Casa Centro' }] }));
      }
      return Promise.resolve(respuesta({ ok: true }));
    });
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => vi.unstubAllGlobals());

  it('renderiza los pagos y el enlace de recibo sólo cuando está cobrado', () => {
    renderConStore(<PagosTable iniciales={[pagoPendiente]} esAdmin />);

    expect(screen.getByText('Ana Pérez')).toBeInTheDocument();
    expect(screen.getByText('Casa Centro')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'PDF' })).not.toBeInTheDocument();
  });

  it('muestra el estado vacío', () => {
    renderConStore(<PagosTable iniciales={[]} esAdmin />);

    expect(screen.getByText('Sin pagos.')).toBeInTheDocument();
  });

  it('cobra un pago pendiente y actualiza la fila', async () => {
    renderConStore(<PagosTable iniciales={[pagoPendiente]} esAdmin />);

    fireEvent.click(screen.getByRole('button', { name: 'Cobrar' }));

    await waitFor(() => expect(screen.queryByRole('button', { name: 'Cobrar' })).not.toBeInTheDocument());
    expect(fetchMock).toHaveBeenCalledWith('/api/pagos/7/cobrar', { method: 'PATCH' });
    expect(screen.getByRole('link', { name: 'PDF' })).toHaveAttribute('href', '/api/pagos/7/recibo');
  });

  it('abre el formulario de registro', async () => {
    renderConStore(<PagosTable iniciales={[pagoPendiente]} esAdmin />);

    fireEvent.click(screen.getByRole('button', { name: 'Registrar pago' }));

    expect(await screen.findByLabelText('Mes')).toBeInTheDocument();
  });

  it('muestra el error del servidor al cobrar', async () => {
    fetchMock.mockImplementation((url: string) => {
      if (String(url) === '/api/contratos') {
        return Promise.resolve(respuesta({ contratos: [] }));
      }
      return Promise.resolve(respuestaError('Pago no encontrado.', 404));
    });
    renderConStore(<PagosTable iniciales={[pagoPendiente]} esAdmin />);

    fireEvent.click(screen.getByRole('button', { name: 'Cobrar' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Pago no encontrado.');
  });

  it('oculta las acciones de escritura para un inquilino', () => {
    renderConStore(<PagosTable iniciales={[pagoPendiente]} esAdmin={false} />);

    expect(screen.queryByRole('button', { name: 'Cobrar' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Registrar pago' })).not.toBeInTheDocument();
  });
});
