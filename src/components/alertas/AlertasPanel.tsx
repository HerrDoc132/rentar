'use client';

import { useEffect } from 'react';
import {
  fetchAlertasThunk, marcarLeidaThunk, marcarTodasLeidasThunk,
  type AlertaItem,
} from '@/features/alertas/alertasSlice';
import { useAppDispatch, useAppSelector } from '@/hooks/redux';
import { AlertaItem as ItemAlerta } from './AlertaItem';

export function AlertasPanel({ iniciales }: { iniciales: AlertaItem[] }) {
  const dispatch = useAppDispatch();
  const { alertas, error, cargado } = useAppSelector((state) => state.alertas);
  const filas = cargado || alertas.length > 0 ? alertas : iniciales;
  const hayNuevas = filas.some((alerta) => !alerta.leido);

  useEffect(() => {
    void dispatch(fetchAlertasThunk());
  }, [dispatch]);

  function marcarLeida(id: number) {
    void dispatch(marcarLeidaThunk(id));
  }

  function marcarTodas() {
    void dispatch(marcarTodasLeidasThunk());
  }

  return (
    <div>
      <div className="flex justify-end">
        <button
          type="button"
          className="btn-primary"
          onClick={marcarTodas}
          disabled={!hayNuevas}
        >
          Marcar todas como leídas
        </button>
      </div>
      {error && <p role="alert" className="mt-4 text-sm text-red-600">{error}</p>}
      <div className="mt-4 space-y-3">
        {filas.length === 0 ? (
          <p className="card p-4 text-sm text-slate-500">Sin alertas.</p>
        ) : (
          filas.map((alerta) => (
            <ItemAlerta key={alerta.id} alerta={alerta} onMarcarLeida={marcarLeida} />
          ))
        )}
      </div>
    </div>
  );
}
