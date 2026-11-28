import { fireEvent, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ContratoItem } from '@/features/contratos/contratosSlice';
import { renderConStore, respuesta, respuestaError } from '@/test/helpers';
import { ActualizarMontoModal } from './ActualizarMontoModal';

vi.mock('@/components/ui/dialog', async () => await import('@/test/dialog-falso'));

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

describe('ActualizarMontoModal', () => {
  let fetchMock: ReturnType<typeof vi.fn>;
  let onCambio: ReturnType<typeof vi.fn<() => void>>;

  beforeEach(() => {
    onCambio = vi.fn<() => void>();
    fetchMock = vi.fn().mockResolvedValue(respuesta({ ok: true }));
    vi.stubGlobal('fetch', fetchMock);
  });

  function abrir() {
    renderConStore(<ActualizarMontoModal contrato={contrato} onCambio={onCambio} />);
    fireEvent.click(screen.getByRole('button', { name: 'Cambiar monto' }));
  }

  it('precarga el monto actual en pesos', () => {
    abrir();

    expect(screen.getByLabelText('Nuevo monto mensual ($)')).toHaveValue(300000);
    expect(screen.getByLabelText('Nota (opcional)')).toHaveValue('');
  });

  it('rechaza un monto menor o igual a cero sin llamar al servidor', () => {
    abrir();
    fireEvent.change(screen.getByLabelText('Nuevo monto mensual ($)'), { target: { value: '0' } });

    fireEvent.submit(screen.getByRole('button', { name: 'Guardar' }).closest('form')!);

    expect(screen.getByRole('alert')).toHaveTextContent('El monto tiene que ser mayor a cero.');
    expect(fetchMock).not.toHaveBeenCalled();
    expect(onCambio).not.toHaveBeenCalled();
  });

  it('guarda el monto con la nota y notifica al padre', async () => {
    abrir();
    fireEvent.change(screen.getByLabelText('Nuevo monto mensual ($)'), {
      target: { value: '310000' },
    });
    fireEvent.change(screen.getByLabelText('Nota (opcional)'), {
      target: { value: 'Ajuste por inflación' },
    });

    fireEvent.submit(screen.getByRole('button', { name: 'Guardar' }).closest('form')!);

    await waitFor(() => expect(onCambio).toHaveBeenCalledTimes(1));
    expect(fetchMock).toHaveBeenCalledWith('/api/contratos/5/monto', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ monto: 310000, nota: 'Ajuste por inflación' }),
    });
  });

  it('omite la nota cuando está vacía', async () => {
    abrir();
    fireEvent.change(screen.getByLabelText('Nuevo monto mensual ($)'), {
      target: { value: '310000' },
    });

    fireEvent.submit(screen.getByRole('button', { name: 'Guardar' }).closest('form')!);

    await waitFor(() => expect(onCambio).toHaveBeenCalledTimes(1));
    expect(fetchMock).toHaveBeenCalledWith('/api/contratos/5/monto', expect.objectContaining({
      body: JSON.stringify({ monto: 310000 }),
    }));
  });

  it('muestra el error del servidor sin notificar', async () => {
    fetchMock.mockResolvedValue(respuestaError('El monto tiene que ser mayor a cero.', 400));
    abrir();

    fireEvent.submit(screen.getByRole('button', { name: 'Guardar' }).closest('form')!);

    expect(await screen.findByRole('alert')).toHaveTextContent('El monto tiene que ser mayor a cero.');
    expect(onCambio).not.toHaveBeenCalled();
  });
});
