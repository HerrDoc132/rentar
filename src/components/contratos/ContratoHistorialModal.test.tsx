import { fireEvent, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { HistorialItem } from '@/features/contratos/contratosSlice';
import { renderConStore, respuestaError, respuesta } from '@/test/helpers';
import { ContratoHistorialModal } from './ContratoHistorialModal';

vi.mock('@/components/ui/dialog', async () => await import('@/test/dialog-falso'));

const item: HistorialItem = {
  id: 1,
  contratoId: 5,
  campo: 'estado',
  valorAnterior: 'proximo',
  valorNuevo: 'activo',
  usuario: 'Ana',
  creadoEn: '2026-11-28T12:34:56.000Z',
};

describe('ContratoHistorialModal', () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    fetchMock = vi.fn().mockResolvedValue(respuesta({ historial: [item] }));
    vi.stubGlobal('fetch', fetchMock);
  });

  function abrir() {
    renderConStore(<ContratoHistorialModal contratoId={5} />);
    fireEvent.click(screen.getByRole('button', { name: 'Historial' }));
  }

  it('carga el historial al abrir y lo muestra con fecha determinista', async () => {
    abrir();

    expect(await screen.findByText('estado')).toBeInTheDocument();
    expect(screen.getByText(/proximo → activo/)).toBeInTheDocument();
    expect(screen.getByText(/Ana · 28\/11\/2026 09:34:56/)).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith('/api/contratos/5/historial', {
      cache: 'no-store',
    });
  });

  it('muestra el estado de carga mientras espera', () => {
    fetchMock.mockReturnValue(new Promise(() => undefined));
    abrir();

    expect(screen.getByText('Cargando...')).toBeInTheDocument();
  });

  it('muestra el error del servidor', async () => {
    fetchMock.mockResolvedValue(respuestaError('No se pudo cargar el historial.', 500));
    abrir();

    expect(await screen.findByRole('alert')).toHaveTextContent('No se pudo cargar el historial.');
  });

  it('muestra un mensaje cuando no hay movimientos', async () => {
    fetchMock.mockResolvedValue(respuesta({ historial: [] }));
    abrir();

    expect(await screen.findByText('Sin movimientos registrados.')).toBeInTheDocument();
  });
});
