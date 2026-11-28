import { fireEvent, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderConStore, respuesta, respuestaError } from '@/test/helpers';
import { ContratoForm } from './ContratoForm';

describe('ContratoForm', () => {
  let fetchMock: ReturnType<typeof vi.fn>;
  let onCreado: ReturnType<typeof vi.fn<() => void>>;

  beforeEach(() => {
    onCreado = vi.fn<() => void>();
    fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
      if (init?.method === 'POST') return respuesta({ ok: true });
      if (url.startsWith('/api/propiedades')) {
        return respuesta({ propiedades: [{ id: 3, nombre: 'Depto Centro' }] });
      }
      if (url === '/api/inquilinos') {
        return respuesta({ inquilinos: [{ id: 2, nombre: 'Ana Pérez' }] });
      }
      throw new Error(`fetch inesperado: ${url}`);
    });
    vi.stubGlobal('fetch', fetchMock);
  });

  function completarFormulario() {
    fireEvent.change(screen.getByLabelText('Propiedad'), { target: { value: '3' } });
    fireEvent.change(screen.getByLabelText('Inquilino'), { target: { value: '2' } });
    fireEvent.change(screen.getByLabelText('Fecha de inicio'), {
      target: { value: '2026-12-01' },
    });
    fireEvent.change(screen.getByLabelText('Fecha de fin'), {
      target: { value: '2027-11-30' },
    });
    fireEvent.change(screen.getByLabelText('Monto mensual ($)'), {
      target: { value: '300000' },
    });
  }

  it('carga las opciones de propiedades e inquilinos', async () => {
    renderConStore(<ContratoForm onCreado={onCreado} />);

    expect(await screen.findByRole('option', { name: 'Depto Centro' })).toBeInTheDocument();
    expect(await screen.findByRole('option', { name: 'Ana Pérez' })).toBeInTheDocument();
  });

  it('crea el contrato y notifica al padre', async () => {
    renderConStore(<ContratoForm onCreado={onCreado} />);
    await screen.findByRole('option', { name: 'Depto Centro' });
    completarFormulario();

    fireEvent.click(screen.getByRole('button', { name: 'Crear contrato' }));

    await waitFor(() => expect(onCreado).toHaveBeenCalledTimes(1));
    expect(fetchMock).toHaveBeenCalledWith('/api/contratos', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        propiedadId: 3,
        inquilinoId: 2,
        fechaInicio: '2026-12-01',
        fechaFin: '2027-11-30',
        monto: 300000,
      }),
    });
  });

  it('valida que todos los campos sean obligatorios', async () => {
    renderConStore(<ContratoForm onCreado={onCreado} />);
    await screen.findByRole('option', { name: 'Depto Centro' });

    fireEvent.click(screen.getByRole('button', { name: 'Crear contrato' }));

    expect(screen.getByRole('alert')).toHaveTextContent('Todos los campos son obligatorios.');
    expect(onCreado).not.toHaveBeenCalled();
  });

  it('muestra tal cual el mensaje del 409 cuando la propiedad está ocupada', async () => {
    fetchMock.mockImplementation(async (url: string, init?: RequestInit) => {
      if (init?.method === 'POST') {
        return respuestaError('La propiedad ya está ocupada.', 409);
      }
      if (url.startsWith('/api/propiedades')) {
        return respuesta({ propiedades: [{ id: 3, nombre: 'Depto Centro' }] });
      }
      return respuesta({ inquilinos: [{ id: 2, nombre: 'Ana Pérez' }] });
    });
    renderConStore(<ContratoForm onCreado={onCreado} />);
    await screen.findByRole('option', { name: 'Depto Centro' });
    completarFormulario();

    fireEvent.click(screen.getByRole('button', { name: 'Crear contrato' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('La propiedad ya está ocupada.');
    expect(onCreado).not.toHaveBeenCalled();
  });

  it('avisa si no se pueden cargar las opciones', async () => {
    fetchMock.mockResolvedValue(respuestaError('Fallo.', 500));
    renderConStore(<ContratoForm onCreado={onCreado} />);

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'No se pudieron cargar las opciones del formulario.',
    );
  });
});

vi.mock('@/components/ui/select', async () => await import('@/test/select-falso'));
