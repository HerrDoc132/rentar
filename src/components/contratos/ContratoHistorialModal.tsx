'use client';

import { useState } from 'react';
import { useAppDispatch } from '@/hooks/redux';
import { getHistorial, type HistorialItem } from '@/features/contratos/contratosSlice';
import { formatearFechaHora } from '@/lib/fechas';
import { Button } from '@/components/ui/button';
import {
  Dialog, DialogContent, DialogDescription,
  DialogHeader, DialogTitle, DialogTrigger,
} from '@/components/ui/dialog';

export function ContratoHistorialModal({ contratoId }: { contratoId: number }) {
  const dispatch = useAppDispatch();
  const [open, setOpen] = useState(false);
  const [historial, setHistorial] = useState<HistorialItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function cambiarOpen(siguiente: boolean) {
    setOpen(siguiente);
    if (!siguiente) return;
    setLoading(true);
    setError(null);
    void dispatch(getHistorial(contratoId)).unwrap()
      .then(setHistorial)
      .catch((e: unknown) => setError(String(e)))
      .finally(() => setLoading(false));
  }

  return (
    <Dialog open={open} onOpenChange={cambiarOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm">Historial</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Historial del contrato #{contratoId}</DialogTitle>
          <DialogDescription>Cambios registrados con fecha y usuario.</DialogDescription>
        </DialogHeader>
        {loading && <p className="text-sm text-slate-500">Cargando...</p>}
        {error && (
          <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>
        )}
        {!loading && !error && (
          <div className="max-h-80 overflow-y-auto">
            {historial.length === 0 && (
              <p className="text-sm text-slate-500">Sin movimientos registrados.</p>
            )}
            {historial.map((h) => (
              <div key={h.id} className="border-b border-slate-100 py-2 text-sm last:border-0">
                <span className="font-medium">{h.campo}</span>
                <span className="ml-2 text-slate-600">
                  {h.valorAnterior ?? '—'} → {h.valorNuevo ?? '—'}
                </span>
                <div className="mt-0.5 text-xs text-slate-400">
                  {h.usuario}
                  {h.creadoEn && ` · ${formatearFechaHora(h.creadoEn)}`}
                </div>
              </div>
            ))}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
