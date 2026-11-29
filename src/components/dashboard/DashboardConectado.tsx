'use client';

import { useEffect } from 'react';
import { fetchDashboardThunk, type Estadisticas } from '@/features/dashboard/dashboardSlice';
import { useAppDispatch, useAppSelector } from '@/hooks/redux';
import { DashboardGrid } from './DashboardGrid';

export function DashboardConectado({ iniciales }: { iniciales: Estadisticas }) {
  const dispatch = useAppDispatch();
  const { stats, error, cargado } = useAppSelector((state) => state.dashboard);

  useEffect(() => {
    void dispatch(fetchDashboardThunk());
  }, [dispatch]);

  function actualizar() {
    void dispatch(fetchDashboardThunk({ forzar: true }));
  }

  return (
    <div>
      <div className="flex justify-end">
        <button type="button" className="btn-primary" onClick={actualizar}>Actualizar resumen</button>
      </div>
      {error && <p role="alert" className="mt-4 text-sm text-red-600">{error}</p>}
      <DashboardGrid stats={cargado || Object.keys(stats).length > 0 ? stats : iniciales} />
    </div>
  );
}
