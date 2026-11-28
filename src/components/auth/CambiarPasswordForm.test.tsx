import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const m = vi.hoisted(() => ({
  cambiarPasswordTemporal: vi.fn(async () => undefined),
  resetError: vi.fn(),
  push: vi.fn(),
  refresh: vi.fn(),
  loading: false,
  error: null as string | null,
  token: 'token-activacion',
}));

vi.mock('@/hooks/useAuth', () => ({
  useAuth: () => ({
    cambiarPasswordTemporal: m.cambiarPasswordTemporal,
    resetError: m.resetError,
    loading: m.loading,
    error: m.error,
  }),
}));
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: m.push, refresh: m.refresh }),
  useSearchParams: () => new URLSearchParams({ token: m.token }),
}));

import { CambiarPasswordForm } from './CambiarPasswordForm';

describe('CambiarPasswordForm', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    m.loading = false;
    m.error = null;
    m.token = 'token-activacion';
  });

  it('envía el token y la nueva contraseña y entra al panel', async () => {
    render(<CambiarPasswordForm />);

    fireEvent.change(screen.getByLabelText('Nueva contraseña'), {
      target: { value: 'clave-nueva-segura' },
    });
    fireEvent.submit(screen.getByRole('button', { name: 'Cambiar contraseña' }).closest('form')!);

    await waitFor(() => expect(m.cambiarPasswordTemporal).toHaveBeenCalledWith({
      token: 'token-activacion',
      password: 'clave-nueva-segura',
    }));
    expect(m.push).toHaveBeenCalledWith('/dashboard');
  });

  it('muestra el error si reutiliza la temporal y no redirige', async () => {
    m.error = 'No podés reutilizar la contraseña temporal.';
    m.cambiarPasswordTemporal.mockRejectedValueOnce(new Error('reutilizada'));
    render(<CambiarPasswordForm />);

    fireEvent.change(screen.getByLabelText('Nueva contraseña'), { target: { value: 'temporal' } });
    fireEvent.submit(screen.getByRole('button', { name: 'Cambiar contraseña' }).closest('form')!);

    expect(await screen.findByRole('alert')).toHaveTextContent('No podés reutilizar la contraseña temporal.');
    expect(m.push).not.toHaveBeenCalled();
  });

  it('avisa si el link venció o no tiene token', () => {
    m.token = '';
    render(<CambiarPasswordForm />);

    expect(screen.getByRole('alert')).toHaveTextContent('El link no es válido o venció.');
    expect(screen.getByRole('button', { name: 'Cambiar contraseña' })).toBeDisabled();
  });

  it('deshabilita el botón mientras guarda', () => {
    m.loading = true;
    render(<CambiarPasswordForm />);

    expect(screen.getByRole('button', { name: 'Guardando...' })).toBeDisabled();
  });
});
