import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const m = vi.hoisted(() => ({
  restablecerPassword: vi.fn(async () => undefined),
  resetError: vi.fn(),
  push: vi.fn(),
  refresh: vi.fn(),
  loading: false,
  error: null as string | null,
  token: 'token-crudo',
}));

vi.mock('@/hooks/useAuth', () => ({
  useAuth: () => ({
    restablecerPassword: m.restablecerPassword,
    resetError: m.resetError,
    loading: m.loading,
    error: m.error,
  }),
}));
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: m.push, refresh: m.refresh }),
  useSearchParams: () => new URLSearchParams({ token: m.token }),
}));

import { RestablecerPasswordForm } from './RestablecerPasswordForm';

describe('RestablecerPasswordForm', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    m.loading = false;
    m.error = null;
    m.token = 'token-crudo';
  });

  it('envía el token de la query y la nueva contraseña, y entra al panel', async () => {
    render(<RestablecerPasswordForm />);

    fireEvent.change(screen.getByLabelText('Nueva contraseña'), {
      target: { value: 'nueva-clave' },
    });
    fireEvent.submit(screen.getByRole('button', { name: 'Guardar contraseña' }).closest('form')!);

    await waitFor(() => expect(m.restablecerPassword).toHaveBeenCalledWith({
      token: 'token-crudo',
      password: 'nueva-clave',
    }));
    expect(m.push).toHaveBeenCalledWith('/dashboard');
  });

  it('muestra el error y no redirige si el token venció', async () => {
    m.error = 'El link no es válido o venció.';
    m.restablecerPassword.mockRejectedValueOnce(new Error('token vencido'));
    render(<RestablecerPasswordForm />);

    fireEvent.change(screen.getByLabelText('Nueva contraseña'), {
      target: { value: 'nueva-clave' },
    });
    fireEvent.submit(screen.getByRole('button', { name: 'Guardar contraseña' }).closest('form')!);

    expect(await screen.findByRole('alert')).toHaveTextContent('El link no es válido o venció.');
    expect(m.push).not.toHaveBeenCalled();
  });

  it('deshabilita el botón mientras guarda', () => {
    m.loading = true;
    render(<RestablecerPasswordForm />);

    expect(screen.getByRole('button', { name: 'Guardando...' })).toBeDisabled();
  });

  it('avisa cuando no hay token en la URL', () => {
    m.token = '';
    render(<RestablecerPasswordForm />);

    expect(screen.getByRole('alert')).toHaveTextContent('El link no es válido o venció.');
  });
});
