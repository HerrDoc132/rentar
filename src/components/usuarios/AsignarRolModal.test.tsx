import { fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { UsuarioItem } from '@/features/usuarios/usuariosSlice';
import { respuesta, respuestaError, renderConStore } from '@/test/helpers';
import { AsignarRolModal } from './AsignarRolModal';

vi.mock('@/components/ui/dialog', async () => await import('@/test/dialog-falso'));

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

describe('AsignarRolModal', () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
      if (init?.method === 'PATCH' && url === '/api/usuarios/3') {
        return respuesta({ usuario: { ...usuario, rol: 'propietario' } });
      }
      throw new Error(`fetch inesperado: ${url}`);
    });
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => vi.unstubAllGlobals());

  function abrir() {
    renderConStore(<AsignarRolModal usuario={usuario} onAsignado={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: 'Asignar rol' }));
  }

  it('muestra el rol actual y las opciones del enum', async () => {
    abrir();

    expect(await screen.findByLabelText('Rol')).toHaveValue('pendiente');
    for (const rol of ['admin', 'propietario', 'vendedor', 'inquilino', 'pendiente']) {
      expect(screen.getByRole('option', { name: rol })).toBeInTheDocument();
    }
  });

  it('asigna propietario vinculando propietarioId y dejando inquilinoId en null', async () => {
    fetchMock.mockImplementation(async (url: string, init?: RequestInit) => {
      if (url === '/api/propietarios') {
        return respuesta({ propietarios: [{ id: 2, nombre: 'Juan Pérez' }] });
      }
      if (init?.method === 'PATCH' && url === '/api/usuarios/3') {
        return respuesta({ usuario: { ...usuario, rol: 'propietario', propietarioId: 2 } });
      }
      throw new Error(`fetch inesperado: ${url}`);
    });
    const onAsignado = vi.fn();
    renderConStore(<AsignarRolModal usuario={usuario} onAsignado={onAsignado} />);

    fireEvent.click(screen.getByRole('button', { name: 'Asignar rol' }));
    fireEvent.change(await screen.findByLabelText('Rol'), { target: { value: 'propietario' } });
    fireEvent.change(await screen.findByLabelText('Propietario'), { target: { value: '2' } });
    fireEvent.click(screen.getByRole('button', { name: 'Guardar rol' }));

    await waitFor(() => expect(onAsignado).toHaveBeenCalled());
    expect(fetchMock).toHaveBeenCalledWith('/api/usuarios/3', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ rol: 'propietario', propietarioId: 2, inquilinoId: null }),
    });
  });

  it('asigna inquilino vinculando inquilinoId y dejando propietarioId en null', async () => {
    fetchMock.mockImplementation(async (url: string, init?: RequestInit) => {
      if (url === '/api/inquilinos') {
        return respuesta({ inquilinos: [{ id: 4, nombre: 'Ana Pérez' }] });
      }
      if (init?.method === 'PATCH' && url === '/api/usuarios/3') {
        return respuesta({ usuario: { ...usuario, rol: 'inquilino', inquilinoId: 4 } });
      }
      throw new Error(`fetch inesperado: ${url}`);
    });
    const onAsignado = vi.fn();
    renderConStore(<AsignarRolModal usuario={usuario} onAsignado={onAsignado} />);

    fireEvent.click(screen.getByRole('button', { name: 'Asignar rol' }));
    fireEvent.change(await screen.findByLabelText('Rol'), { target: { value: 'inquilino' } });
    fireEvent.change(await screen.findByLabelText('Inquilino'), { target: { value: '4' } });
    fireEvent.click(screen.getByRole('button', { name: 'Guardar rol' }));

    await waitFor(() => expect(onAsignado).toHaveBeenCalled());
    expect(JSON.parse(fetchMock.mock.calls.find(
      ([url, init]) => url === '/api/usuarios/3' && init?.method === 'PATCH',
    )![1].body)).toEqual({ rol: 'inquilino', propietarioId: null, inquilinoId: 4 });
  });

  it('los roles sin vinculación envían ambos ids en null', async () => {
    const onAsignado = vi.fn();
    renderConStore(<AsignarRolModal usuario={usuario} onAsignado={onAsignado} />);

    fireEvent.click(screen.getByRole('button', { name: 'Asignar rol' }));
    fireEvent.change(await screen.findByLabelText('Rol'), { target: { value: 'admin' } });
    fireEvent.click(screen.getByRole('button', { name: 'Guardar rol' }));

    await waitFor(() => expect(onAsignado).toHaveBeenCalled());
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({
      rol: 'admin', propietarioId: null, inquilinoId: null,
    });
    expect(screen.queryByLabelText('Propietario')).not.toBeInTheDocument();
    expect(screen.queryByLabelText('Inquilino')).not.toBeInTheDocument();
  });

  it('conserva el propietario vinculado si el admin no vuelve a elegirlo', async () => {
    const vinculado: UsuarioItem = { ...usuario, rol: 'propietario', propietarioId: 2 };
    fetchMock.mockImplementation(async (url: string, init?: RequestInit) => {
      if (url === '/api/propietarios') {
        return respuesta({ propietarios: [{ id: 2, nombre: 'Juan Pérez' }] });
      }
      if (init?.method === 'PATCH' && url === '/api/usuarios/3') {
        return respuesta({ usuario: vinculado });
      }
      throw new Error(`fetch inesperado: ${url}`);
    });
    const onAsignado = vi.fn();
    renderConStore(<AsignarRolModal usuario={vinculado} onAsignado={onAsignado} />);

    fireEvent.click(screen.getByRole('button', { name: 'Asignar rol' }));
    expect(await screen.findByLabelText('Propietario')).toHaveValue('2');
    fireEvent.click(screen.getByRole('button', { name: 'Guardar rol' }));

    await waitFor(() => expect(onAsignado).toHaveBeenCalled());
    expect(JSON.parse(fetchMock.mock.calls.find(
      ([url, init]) => url === '/api/usuarios/3' && init?.method === 'PATCH',
    )![1].body)).toEqual({ rol: 'propietario', propietarioId: 2, inquilinoId: null });
  });

  it('conserva el inquilino vinculado si el admin no vuelve a elegirlo', async () => {
    const vinculado: UsuarioItem = { ...usuario, rol: 'inquilino', inquilinoId: 4 };
    fetchMock.mockImplementation(async (url: string, init?: RequestInit) => {
      if (url === '/api/inquilinos') {
        return respuesta({ inquilinos: [{ id: 4, nombre: 'Ana Pérez' }] });
      }
      if (init?.method === 'PATCH' && url === '/api/usuarios/3') {
        return respuesta({ usuario: vinculado });
      }
      throw new Error(`fetch inesperado: ${url}`);
    });
    const onAsignado = vi.fn();
    renderConStore(<AsignarRolModal usuario={vinculado} onAsignado={onAsignado} />);

    fireEvent.click(screen.getByRole('button', { name: 'Asignar rol' }));
    expect(await screen.findByLabelText('Inquilino')).toHaveValue('4');
    fireEvent.click(screen.getByRole('button', { name: 'Guardar rol' }));

    await waitFor(() => expect(onAsignado).toHaveBeenCalled());
    expect(JSON.parse(fetchMock.mock.calls.find(
      ([url, init]) => url === '/api/usuarios/3' && init?.method === 'PATCH',
    )![1].body)).toEqual({ rol: 'inquilino', propietarioId: null, inquilinoId: 4 });
  });

  it('muestra el error del servidor', async () => {
    fetchMock.mockImplementation(async (url: string, init?: RequestInit) => {
      if (init?.method === 'PATCH' && url === '/api/usuarios/3') {
        return respuestaError('Rol inválido.', 400);
      }
      throw new Error(`fetch inesperado: ${url}`);
    });
    abrir();

    fireEvent.change(await screen.findByLabelText('Rol'), { target: { value: 'admin' } });
    fireEvent.click(screen.getByRole('button', { name: 'Guardar rol' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Rol inválido.');
  });
});
