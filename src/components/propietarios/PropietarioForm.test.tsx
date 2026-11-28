import { fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { PropietarioItem } from '@/features/propietarios/propietariosSlice';
import { respuestaError, renderConStore } from '@/test/helpers';
import { PropietarioForm } from './PropietarioForm';

const propietario: PropietarioItem = {
  id: 2,
  nombre: 'Juan Pérez',
  dni: '30111222',
  telefono: '3815551234',
  email: 'juan@example.com',
  creadoEn: null,
};

describe('PropietarioForm', () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ ok: true }), { status: 201 }));
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => vi.unstubAllGlobals());

  it('crea un propietario con nombre y DNI obligatorios', async () => {
    const onGuardado = vi.fn();
    renderConStore(<PropietarioForm onGuardado={onGuardado} />);

    fireEvent.change(screen.getByLabelText('Nombre'), { target: { value: 'Juan Pérez' } });
    fireEvent.change(screen.getByLabelText('DNI'), { target: { value: '30111222' } });
    fireEvent.change(screen.getByLabelText('Teléfono'), { target: { value: '3815551234' } });
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'juan@example.com' } });
    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }));

    await waitFor(() => expect(onGuardado).toHaveBeenCalled());
    expect(fetchMock).toHaveBeenCalledWith('/api/propietarios', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        nombre: 'Juan Pérez', dni: '30111222', telefono: '3815551234', email: 'juan@example.com',
      }),
    });
  });

  it('valida nombre y DNI en el cliente', async () => {
    renderConStore(<PropietarioForm onGuardado={vi.fn()} />);

    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Nombre y DNI son obligatorios.');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('en modo edición precarga los datos y envía PUT', async () => {
    renderConStore(<PropietarioForm propietario={propietario} onGuardado={vi.fn()} />);

    expect(screen.getByLabelText('Nombre')).toHaveValue('Juan Pérez');
    expect(screen.getByLabelText('DNI')).toHaveValue('30111222');
    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }));

    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    expect(fetchMock.mock.calls[0][0]).toBe('/api/propietarios/2');
    expect(fetchMock.mock.calls[0][1].method).toBe('PUT');
  });

  it('muestra el error del servidor', async () => {
    fetchMock.mockResolvedValue(respuestaError('Ya existe un propietario con ese DNI o email.', 409));
    renderConStore(<PropietarioForm onGuardado={vi.fn()} />);

    fireEvent.change(screen.getByLabelText('Nombre'), { target: { value: 'Juan Pérez' } });
    fireEvent.change(screen.getByLabelText('DNI'), { target: { value: '30111222' } });
    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Ya existe un propietario');
  });
});
