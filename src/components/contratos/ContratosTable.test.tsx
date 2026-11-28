import { fireEvent, screen, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ContratoItem } from '@/features/contratos/contratosSlice';
import { renderConStore, respuesta, respuestaError } from '@/test/helpers';
import { ContratosTable } from './ContratosTable';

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

vi.mock('@/components/ui/dialog', () => ({
  Dialog: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  DialogTrigger: ({ children }: { children: ReactNode }) => <>{children}</>,
  DialogContent: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  DialogHeader: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  DialogTitle: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  DialogDescription: ({ children }: { children: ReactNode }) => <div>{children}</div>,
}));
vi.mock('./ContratoForm', () => ({ ContratoForm: () => <div>Formulario</div> }));
vi.mock('./ActualizarMontoModal', () => ({
  ActualizarMontoModal: () => <button type="button">Actualizar monto</button>,
}));
vi.mock('./ContratoHistorialModal', () => ({
  ContratoHistorialModal: () => <button type="button">Historial</button>,
}));

describe('ContratosTable', () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    fetchMock = vi.fn(async (url: string) => {
      if (url === '/api/contratos') return respuesta({ contratos: [contrato] });
      throw new Error(`fetch inesperado: ${url}`);
    });
    vi.stubGlobal('fetch', fetchMock);
  });

  it('muestra los datos del contrato sin acciones para un no admin', () => {
    renderConStore(<ContratosTable iniciales={[contrato]} esAdmin={false} />);

    expect(screen.getByText('Depto Centro')).toBeInTheDocument();
    expect(screen.getByText('Ana Pérez')).toBeInTheDocument();
    expect(screen.getByText('2027-11-30')).toBeInTheDocument();
    expect(screen.getByText('$ 300.000')).toBeInTheDocument();
    expect(screen.getByText('activo')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Renovar' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Nuevo contrato' })).not.toBeInTheDocument();
  });

  it('muestra las acciones de administrador', () => {
    renderConStore(<ContratosTable iniciales={[contrato]} esAdmin />);

    expect(screen.getByRole('button', { name: 'Nuevo contrato' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Renovar' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Finalizar' })).toBeInTheDocument();
  });

  it('renueva y recarga la tabla con la nueva fecha', async () => {
    fetchMock.mockImplementation(async (url: string, init?: RequestInit) => {
      if (init?.method === 'PATCH' && url === '/api/contratos/5/renovar') {
        return respuesta({ nuevaFechaFin: '2028-11-30' });
      }
      if (url === '/api/contratos') {
        return respuesta({ contratos: [{ ...contrato, fechaFin: '2028-11-30' }] });
      }
      throw new Error(`fetch inesperado: ${url}`);
    });
    renderConStore(<ContratosTable iniciales={[contrato]} esAdmin />);

    fireEvent.click(screen.getByRole('button', { name: 'Renovar' }));

    await waitFor(() => {
      expect(screen.getByText('2028-11-30')).toBeInTheDocument();
    });
    expect(fetchMock).toHaveBeenCalledWith('/api/contratos/5/renovar', { method: 'PATCH' });
  });

  it('muestra el error del servidor al renovar sin perder la fila', async () => {
    fetchMock.mockImplementation(async (url: string, init?: RequestInit) => {
      if (init?.method === 'PATCH') return respuestaError('No se pudo renovar.', 409);
      return respuesta({ contratos: [contrato] });
    });
    renderConStore(<ContratosTable iniciales={[contrato]} esAdmin />);

    fireEvent.click(screen.getByRole('button', { name: 'Renovar' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('No se pudo renovar.');
    expect(screen.getByText('Depto Centro')).toBeInTheDocument();
    expect(screen.getByText('2027-11-30')).toBeInTheDocument();
  });

  it('finaliza el contrato tras confirmar', async () => {
    const confirmar = vi.spyOn(window, 'confirm').mockReturnValue(true);
    fetchMock.mockImplementation(async (url: string, init?: RequestInit) => {
      if (init?.method === 'PATCH' && url === '/api/contratos/5/finalizar') {
        return respuesta({ ok: true });
      }
      return respuesta({ contratos: [{ ...contrato, estado: 'finalizado' }] });
    });
    renderConStore(<ContratosTable iniciales={[contrato]} esAdmin />);

    fireEvent.click(screen.getByRole('button', { name: 'Finalizar' }));

    await waitFor(() => expect(screen.getByText('finalizado')).toBeInTheDocument());
    expect(confirmar).toHaveBeenCalled();
    expect(fetchMock).toHaveBeenCalledWith('/api/contratos/5/finalizar', { method: 'PATCH' });
  });

  it('no finaliza si se cancela la confirmación', () => {
    vi.spyOn(window, 'confirm').mockReturnValue(false);
    renderConStore(<ContratosTable iniciales={[contrato]} esAdmin />);

    fireEvent.click(screen.getByRole('button', { name: 'Finalizar' }));

    expect(fetchMock).not.toHaveBeenCalled();
    expect(screen.getByText('activo')).toBeInTheDocument();
  });

  it('muestra un mensaje cuando no hay contratos', () => {
    renderConStore(<ContratosTable iniciales={[]} esAdmin={false} />);
    expect(screen.getByText('Sin contratos.')).toBeInTheDocument();
  });
});
