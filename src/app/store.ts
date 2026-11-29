import { configureStore } from '@reduxjs/toolkit';
import authReducer from '@/features/auth/authSlice';
import solicitudesReducer from '@/features/solicitudes/solicitudesSlice';
import contratosReducer from '@/features/contratos/contratosSlice';
import propiedadesReducer from '@/features/propiedades/propiedadesSlice';
import propietariosReducer from '@/features/propietarios/propietariosSlice';
import inquilinosReducer from '@/features/inquilinos/inquilinosSlice';
import pagosReducer from '@/features/pagos/pagosSlice';
import usuariosReducer from '@/features/usuarios/usuariosSlice';
import alertasReducer from '@/features/alertas/alertasSlice';
import dashboardReducer from '@/features/dashboard/dashboardSlice';
import auditoriaReducer from '@/features/auditoria/auditoriaSlice';

export const store = configureStore({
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

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
