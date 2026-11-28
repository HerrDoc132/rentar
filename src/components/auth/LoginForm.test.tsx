import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

const m = vi.hoisted(() => ({
  iniciarSesion: vi.fn(async () => undefined),
  resetError: vi.fn(),
}));

vi.mock('@/hooks/useAuth', () => ({
  useAuth: () => ({
    iniciarSesion: m.iniciarSesion,
    resetError: m.resetError,
    loading: false,
    error: null,
  }),
}));
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}));

import { LoginForm } from './LoginForm';

describe('LoginForm', () => {
  it('ofrece el link de recuperación de contraseña', () => {
    render(<LoginForm />);

    expect(screen.getByRole('link', { name: '¿Olvidaste tu contraseña?' }))
      .toHaveAttribute('href', '/recuperar-contraseña');
  });
});
