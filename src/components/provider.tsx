'use client';

import { useEffect } from 'react';
import { Provider as ReduxProvider } from 'react-redux';
import { store } from '@/app/store';
import { me } from '@/features/auth/authSlice';

export function Provider({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    // La cookie HttpOnly es la única fuente de la sesión: al cargar la app se
    // consulta /api/auth/me para hidratar el slice. El token nunca pasa al cliente.
    void store.dispatch(me());
  }, []);

  return <ReduxProvider store={store}>{children}</ReduxProvider>;
}
