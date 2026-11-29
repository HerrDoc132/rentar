'use client';

import { useEffect } from 'react';
import { fetchAlertasThunk } from '@/features/alertas/alertasSlice';
import { useAppDispatch, useAppSelector } from '@/hooks/redux';

export function AlertasBadge() {
  const dispatch = useAppDispatch();
  const alertas = useAppSelector((state) => state.alertas.alertas);

  useEffect(() => {
    void dispatch(fetchAlertasThunk());
  }, [dispatch]);

  const nuevas = alertas.filter((alerta) => !alerta.leido).length;
  if (nuevas === 0) return null;

  return (
    <span
      aria-label="Alertas nuevas"
      className="inline-flex min-w-5 items-center justify-center rounded-full bg-red-600 px-1.5 py-0.5 text-xs font-bold text-white"
    >
      {nuevas}
    </span>
  );
}
