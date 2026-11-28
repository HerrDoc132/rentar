import { fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { UsuarioItem } from '@/features/usuarios/usuariosSlice';
import { respuesta, respuestaError, renderConStore } from '@/test/helpers';
import { UsuariosTable } from './UsuariosTable';

vi.mock('./AsignarRolModal', () => ({
  AsignarRolModal: () => <button type="button">Asignar rol</button>,
}));

const usuario: UsuarioItem = {
  id: 3,
  nombre: 'Juan Pérez',
  email: 'juan@example.com',
  rol: 'pendiente',
  propietarioId: null,
  inquilinoId: null,
  activo: true,
  creadoEn: null,
  ultimoAcceso: null,
};

describe('UsuariosTable', () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
      if (init?.method === 'PATCH' && url === '/api/usuarios/3') {
        return respuesta({ usuario: { ...usuario, activo: false } });
      }
      if (init?.method === 'DELETE' && url === '/api/usuarios/3') {
        return respuesta({ ok: true });
      }
      throw new Error(`fetch inesperado: ${url}`);
    });
    vi.stubGlobal('fetch', fetchMock);
    vi.stubGlobal('confirm', vi.fn(() => true));
  });

  afterEach(() => vi.unstubAllGlobals());

  it('renderiza los usuarios con sus acciones', () => {
    renderConStore(<UsuariosTable iniciales={[usuario]} />);

    expect(screen.getByText('Juan Pérez')).toBeInTheDocument();
    expect(screen.getByText('juan@example.com')).toBeInTheDocument();
    expect(screen.getByText('pendiente')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Asignar rol' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Desactivar' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Eliminar' })).toBeInTheDocument();
  });

  it('muestra el estado vacío', () => {
    renderConStore(<UsuariosTable iniciales={[]} />);

    expect(screen.getByText('Sin usuarios.')).toBeInTheDocument();
  });

  it('desactiva la cuenta y actualiza la fila', async () => {
    renderConStore(<UsuariosTable iniciales={[usuario]} />);

    fireEvent.click(screen.getByRole('button', { name: 'Desactivar' }));

    await waitFor(() => expect(screen.getByText('No')).toBeInTheDocument());
    expect(fetchMock).toHaveBeenCalledWith('/api/usuarios/3', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ activo: false }),
    });
    expect(await screen.findByRole('button', { name: 'Activar' })).toBeInTheDocument();
  });

  it('activa una cuenta inactiva', async () => {
    fetchMock.mockImplementation(async (url: string, init?: RequestInit) => {
      if (init?.method === 'PATCH' && url === '/api/usuarios/3') {
        return respuesta({ usuario: { ...usuario, activo: true } });
      }
      throw new Error(`fetch inesperado: ${url}`);
    });
    renderConStore(<UsuariosTable iniciales={[{ ...usuario, activo: false }]} />);

    fireEvent.click(screen.getByRole('button', { name: 'Activar' }));

    await waitFor(() => expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({ activo: true }));
  });

  it('elimina con confirmación y quita la fila', async () => {
    renderConStore(<UsuariosTable iniciales={[usuario]} />);

    fireEvent.click(screen.getByRole('button', { name: 'Eliminar' }));

    await waitFor(() => expect(screen.queryByText('Juan Pérez')).not.toBeInTheDocument());
    expect(fetchMock).toHaveBeenCalledWith('/api/usuarios/3', { method: 'DELETE' });
    expect(window.confirm).toHaveBeenCalled();
  });

  it('no elimina si se cancela la confirmación', () => {
    vi.stubGlobal('confirm', vi.fn(() => false));
    renderConStore(<UsuariosTable iniciales={[usuario]} />);

    fireEvent.click(screen.getByRole('button', { name: 'Eliminar' }));

    expect(fetchMock).not.toHaveBeenCalled();
    expect(screen.getByText('Juan Pérez')).toBeInTheDocument();
  });

  it('muestra el error del servidor al eliminar y conserva la fila', async () => {
    fetchMock.mockImplementation(async (url: string, init?: RequestInit) => {
      if (init?.method === 'DELETE' && url === '/api/usuarios/3') {
        return respuestaError('Usuario no encontrado.', 404);
      }
      throw new Error(`fetch inesperado: ${url}`);
    });
    renderConStore(<UsuariosTable iniciales={[usuario]} />);

    fireEvent.click(screen.getByRole('button', { name: 'Eliminar' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Usuario no encontrado.');
    expect(screen.getByText('Juan Pérez')).toBeInTheDocument();
  });
});
