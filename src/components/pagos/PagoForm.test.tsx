import { fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { respuesta, respuestaError, renderConStore } from '@/test/helpers';
import { PagoForm } from './PagoForm';

describe('PagoForm', () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    fetchMock = vi.fn()
      .mockResolvedValueOnce(respuesta({
        contratos: [{ id: 5, propiedadNombre: 'Casa Centro', inquilinoNombre: 'Ana Pérez' }],
      }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ ok: true }), { status: 201 }));
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => vi.unstubAllGlobals());

  it('carga los contratos y registra el pago con interés y fecha opcional', async () => {
    const onGuardado = vi.fn();
    renderConStore(<PagoForm onGuardado={onGuardado} />);

    fireEvent.change(await screen.findByLabelText('Contrato'), { target: { value: '5' } });
    fireEvent.change(screen.getByLabelText('Mes'), { target: { value: '2026-12' } });
    fireEvent.change(screen.getByLabelText('Monto'), { target: { value: '300000' } });
    fireEvent.change(screen.getByLabelText('Interés'), { target: { value: '5000' } });
    fireEvent.change(screen.getByLabelText('Fecha de pago'), { target: { value: '2026-12-05' } });
    fireEvent.click(screen.getByRole('button', { name: 'Registrar pago' }));

    await waitFor(() => expect(onGuardado).toHaveBeenCalled());
    expect(fetchMock.mock.calls[1]).toEqual([
      '/api/pagos',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contratoId: 5, mes: '2026-12', monto: 300000, interes: 5000, fechaPago: '2026-12-05',
        }),
      },
    ]);
  });

  it('omite interés y fecha cuando están vacíos', async () => {
    renderConStore(<PagoForm onGuardado={vi.fn()} />);

    fireEvent.change(await screen.findByLabelText('Contrato'), { target: { value: '5' } });
    fireEvent.change(screen.getByLabelText('Mes'), { target: { value: '2026-12' } });
    fireEvent.change(screen.getByLabelText('Monto'), { target: { value: '300000' } });
    fireEvent.click(screen.getByRole('button', { name: 'Registrar pago' }));

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
    expect(JSON.parse(fetchMock.mock.calls[1][1].body)).toEqual({
      contratoId: 5, mes: '2026-12', monto: 300000,
    });
  });

  it('valida contrato, mes y monto en el cliente', async () => {
    renderConStore(<PagoForm onGuardado={vi.fn()} />);

    await screen.findByLabelText('Contrato');
    fireEvent.click(screen.getByRole('button', { name: 'Registrar pago' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Contrato, mes y monto son obligatorios.');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('muestra el error del servidor', async () => {
    fetchMock.mockReset()
      .mockResolvedValueOnce(respuesta({ contratos: [{ id: 5, propiedadNombre: 'Casa Centro' }] }))
      .mockResolvedValueOnce(respuestaError('Contrato, mes y monto son obligatorios.', 400));
    renderConStore(<PagoForm onGuardado={vi.fn()} />);

    fireEvent.change(await screen.findByLabelText('Contrato'), { target: { value: '5' } });
    fireEvent.change(screen.getByLabelText('Mes'), { target: { value: '2026-12' } });
    fireEvent.change(screen.getByLabelText('Monto'), { target: { value: '300000' } });
    fireEvent.click(screen.getByRole('button', { name: 'Registrar pago' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Contrato, mes y monto son obligatorios.');
  });
});
