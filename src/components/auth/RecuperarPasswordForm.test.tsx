import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const m = vi.hoisted(() => ({
  recuperarPassword: vi.fn(async () => undefined),
  resetError: vi.fn(),
  loading: false,
  error: null as string | null,
}));

vi.mock('@/hooks/useAuth', () => ({
  useAuth: () => ({
    recuperarPassword: m.recuperarPassword,
    resetError: m.resetError,
    loading: m.loading,
    error: m.error,
  }),
}));

import { RecuperarPasswordForm } from './RecuperarPasswordForm';

describe('RecuperarPasswordForm', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    m.loading = false;
    m.error = null;
  });

  it('pide el email y muestra el mensaje uniforme', async () => {
    render(<RecuperarPasswordForm />);

    fireEvent.change(screen.getByLabelText('Email'), {
      target: { value: 'ana@test.com' },
    });
    fireEvent.submit(screen.getByRole('button', { name: 'Enviar link' }).closest('form')!);

    expect(m.recuperarPassword).toHaveBeenCalledWith('ana@test.com');
    expect(await screen.findByRole('status')).toHaveTextContent(
      'Si la cuenta existe, enviamos un link para recuperar la contraseña.',
    );
  });

  it('muestra el error del slice y no oculta el formulario', () => {
    m.error = 'Email inválido.';
    render(<RecuperarPasswordForm />);

    expect(screen.getByRole('alert')).toHaveTextContent('Email inválido.');
    expect(screen.getByLabelText('Email')).toBeInTheDocument();
  });

  it('deshabilita el botón mientras carga', () => {
    m.loading = true;
    render(<RecuperarPasswordForm />);

    expect(screen.getByRole('button', { name: 'Enviando...' })).toBeDisabled();
  });
});
