'use client';

import { useState } from 'react';
import { useAppDispatch } from '@/hooks/redux';
import { actualizarMonto, limpiarError, type ContratoItem } from '@/features/contratos/contratosSlice';
import { aPesos } from '@/lib/dinero';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog, DialogContent, DialogDescription, DialogFooter,
  DialogHeader, DialogTitle, DialogTrigger,
} from '@/components/ui/dialog';

interface Props {
  contrato: ContratoItem;
  onCambio: () => void;
}

export function ActualizarMontoModal({ contrato, onCambio }: Props) {
  const dispatch = useAppDispatch();
  const [open, setOpen] = useState(false);
  const [monto, setMonto] = useState(String(aPesos(contrato.montoCentavos)));
  const [nota, setNota] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);

  async function guardar(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    dispatch(limpiarError());
    if (!monto || Number(monto) <= 0) {
      setError('El monto tiene que ser mayor a cero.');
      return;
    }
    setGuardando(true);
    try {
      await dispatch(actualizarMonto({
        id: contrato.id,
        monto: Number(monto),
        nota: nota.trim() || undefined,
      })).unwrap();
      setOpen(false);
      onCambio();
    } catch (e) {
      setError(String(e));
    } finally {
      setGuardando(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">Cambiar monto</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Actualizar monto — contrato #{contrato.id}</DialogTitle>
          <DialogDescription>
            El cambio queda registrado en el historial del contrato.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={guardar} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor={`monto-${contrato.id}`}>Nuevo monto mensual ($)</Label>
            <Input id={`monto-${contrato.id}`} type="number" min="1" step="1"
              value={monto} onChange={(e) => setMonto(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor={`nota-${contrato.id}`}>Nota (opcional)</Label>
            <Input id={`nota-${contrato.id}`} placeholder="Motivo del ajuste"
              value={nota} onChange={(e) => setNota(e.target.value)} />
          </div>
          {error && (
            <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>
          )}
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>Cancelar</Button>
            <Button type="submit" disabled={guardando}>
              {guardando ? 'Guardando...' : 'Guardar'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
