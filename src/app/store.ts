import { configureStore } from '@reduxjs/toolkit';
import authReducer from '@/features/auth/authSlice';
import solicitudesReducer from '@/features/solicitudes/solicitudesSlice';
import contratosReducer from '@/features/contratos/contratosSlice';
import propiedadesReducer from '@/features/propiedades/propiedadesSlice';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    solicitudes: solicitudesReducer,
    contratos: contratosReducer,
    propiedades: propiedadesReducer,
  },
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
