import { configureStore } from '@reduxjs/toolkit';
import { render } from '@testing-library/react';
import type { ReactElement } from 'react';
import { Provider } from 'react-redux';
import authReducer from '@/features/auth/authSlice';
import contratosReducer from '@/features/contratos/contratosSlice';
import propiedadesReducer from '@/features/propiedades/propiedadesSlice';
import propietariosReducer from '@/features/propietarios/propietariosSlice';
import inquilinosReducer from '@/features/inquilinos/inquilinosSlice';
import pagosReducer from '@/features/pagos/pagosSlice';
import usuariosReducer from '@/features/usuarios/usuariosSlice';
import solicitudesReducer from '@/features/solicitudes/solicitudesSlice';
import alertasReducer from '@/features/alertas/alertasSlice';
import dashboardReducer from '@/features/dashboard/dashboardSlice';
import auditoriaReducer from '@/features/auditoria/auditoriaSlice';

/** Store real con los mismos reducers que la app; sin Turso ni secretos. */
export function crearStore() {
  return configureStore({
    reducer: {
      auth: authReducer,
      solicitudes: solicitudesReducer,
      contratos: contratosReducer,
      propiedades: propiedadesReducer,
      propietarios: propietariosReducer,
      inquilinos: inquilinosReducer,
      pagos: pagosReducer,
      usuarios: usuariosReducer,
      alertas: alertasReducer,
      dashboard: dashboardReducer,
      auditoria: auditoriaReducer,
    },
  });
}

export type StoreDePrueba = ReturnType<typeof crearStore>;

export function renderConStore(ui: ReactElement, store: StoreDePrueba = crearStore()) {
  return { store, ...render(<Provider store={store}>{ui}</Provider>) };
}

export function respuesta(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

export function respuestaError(mensaje: string, status: number): Response {
  return respuesta({ error: mensaje }, status);
}
