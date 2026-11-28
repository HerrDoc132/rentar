import { act, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { Provider } from 'react-redux';
import { describe, expect, it } from 'vitest';
import { limpiarError } from '@/features/auth/authSlice';
import { crearStore } from '@/test/helpers';
import { useAppDispatch, useAppSelector } from './redux';

describe('hooks de Redux tipados', () => {
  it('useAppDispatch y useAppSelector acceden al store real', () => {
    const store = crearStore();
    function wrapper({ children }: { children: ReactNode }) {
      return <Provider store={store}>{children}</Provider>;
    }

    const { result } = renderHook(() => ({
      dispatch: useAppDispatch(),
      auth: useAppSelector((state) => state.auth),
    }), { wrapper });

    expect(typeof result.current.dispatch).toBe('function');
    expect(result.current.auth).toEqual({
      usuario: null,
      loading: false,
      error: null,
      initialized: false,
    });

    act(() => { result.current.dispatch(limpiarError()); });

    expect(result.current.auth.error).toBeNull();
  });
});
