'use client';

import { useCallback } from 'react';
import { useAppDispatch, useAppSelector } from '@/hooks/redux';
import {
  cambiarPasswordTemporal, login, logout, me, recuperarPassword, registro,
  restablecerPassword, limpiarError,
} from '@/features/auth/authSlice';

export function useAuth() {
  const dispatch = useAppDispatch();
  const { usuario, loading, error, initialized } = useAppSelector((state) => state.auth);

  const iniciarSesion = useCallback(
    (credenciales: { email: string; password: string }) => dispatch(login(credenciales)).unwrap(),
    [dispatch],
  );

  const registrarse = useCallback(
    (datos: { nombre: string; email: string; password: string }) => dispatch(registro(datos)).unwrap(),
    [dispatch],
  );

  const cerrarSesion = useCallback(() => dispatch(logout()).unwrap(), [dispatch]);

  const cargarSesion = useCallback(() => dispatch(me()).unwrap(), [dispatch]);

  const recuperar = useCallback(
    (email: string) => dispatch(recuperarPassword(email)).unwrap(),
    [dispatch],
  );

  const restablecer = useCallback(
    (datos: { token: string; password: string }) => dispatch(restablecerPassword(datos)).unwrap(),
    [dispatch],
  );

  const cambiarPassword = useCallback(
    (datos: { token: string; password: string }) => dispatch(cambiarPasswordTemporal(datos)).unwrap(),
    [dispatch],
  );

  const resetError = useCallback(() => dispatch(limpiarError()), [dispatch]);

  return {
    usuario,
    isAuthenticated: usuario !== null,
    rol: usuario?.rol ?? null,
    loading,
    error,
    initialized,
    iniciarSesion,
    registrarse,
    cerrarSesion,
    cargarSesion,
    recuperarPassword: recuperar,
    restablecerPassword: restablecer,
    cambiarPasswordTemporal: cambiarPassword,
    resetError,
  };
}
