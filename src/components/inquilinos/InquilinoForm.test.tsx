import { fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { InquilinoItem } from '@/features/inquilinos/inquilinosSlice';
import { respuestaError, renderConStore } from '@/test/helpers';
import { InquilinoForm } from './InquilinoForm';

const inquilino: InquilinoItem = {
  id: 4,
  dni: '40123456',
  nombre: 'Ana Pérez',
  telefono: '3815559999',
  email: 'ana@example.com',
  estado: 'inactivo',
};

describe('InquilinoForm', () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ ok: true }), { status: 201 }));
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => vi.unstubAllGlobals());

  it('crea un inquilino activo con DNI y nombre obligatorios', async () => {
    const onGuardado = vi.fn();
    renderConStore(<InquilinoForm onGuardado={onGuardado} />);

    fireEvent.change(screen.getByLabelText('DNI'), { target: { value: '40123456' } });
    fireEvent.change(screen.getByLabelText('Nombre'), { target: { value: 'Ana Pérez' } });
    fireEvent.change(screen.getByLabelText('Teléfono'), { target: { value: '3815559999' } });
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'ana@example.com' } });
    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }));

    await waitFor(() => expect(onGuardado).toHaveBeenCalled());
    expect(fetchMock).toHaveBeenCalledWith('/api/inquilinos', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        dni: '40123456', nombre: 'Ana Pérez', telefono: '3815559999',
        email: 'ana@example.com', estado: 'activo',
      }),
    });
  });

  it('valida DNI y nombre en el cliente', async () => {
    renderConStore(<InquilinoForm onGuardado={vi.fn()} />);

    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('DNI y nombre son obligatorios.');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('en modo edición conserva el estado inactivo y envía PUT', async () => {
    renderConStore(<InquilinoForm inquilino={inquilino} onGuardado={vi.fn()} />);

    expect(screen.getByLabelText('Estado')).toHaveValue('inactivo');
    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }));

    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    expect(fetchMock.mock.calls[0][0]).toBe('/api/inquilinos/4');
    expect(fetchMock.mock.calls[0][1].method).toBe('PUT');
    expect(JSON.parse(fetchMock.mock.calls[0][1].body).estado).toBe('inactivo');
  });

  it('muestra el error del servidor', async () => {
    fetchMock.mockResolvedValue(respuestaError('Ya existe un inquilino con ese DNI.', 409));
    renderConStore(<InquilinoForm onGuardado={vi.fn()} />);

    fireEvent.change(screen.getByLabelText('DNI'), { target: { value: '40123456' } });
    fireEvent.change(screen.getByLabelText('Nombre'), { target: { value: 'Ana Pérez' } });
    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Ya existe un inquilino con ese DNI.');
  });
});
