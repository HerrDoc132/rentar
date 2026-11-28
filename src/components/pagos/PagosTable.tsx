'use client';

import { useState } from 'react';
import {
  cobrar, limpiarError, listar, type PagoItem,
} from '@/features/pagos/pagosSlice';
import { useAppDispatch } from '@/hooks/redux';
import { fmtMoneda } from '@/lib/dinero';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { PagoForm } from './PagoForm';
import { ReciboLink } from './ReciboLink';

interface Props {
  iniciales: PagoItem[];
  esAdmin: boolean;
}

export function PagosTable({ iniciales, esAdmin }: Props) {
  const dispatch = useAppDispatch();
  const [filas, setFilas] = useState(iniciales);
  const [error, setError] = useState<string | null>(null);
  const [formAbierto, setFormAbierto] = useState(false);

  async function recargar() {
    try {
      setFilas(await dispatch(listar()).unwrap());
      setError(null);
    } catch (e) {
      setError(String(e));
    }
  }

  async function cobrarPago(pago: PagoItem) {
    setError(null);
    dispatch(limpiarError());
    try {
      await dispatch(cobrar(pago.id)).unwrap();
      setFilas((anteriores) => anteriores.map((p) => (
        p.id === pago.id ? { ...p, estado: 'pagado' } : p
      )));
    } catch (e) {
      setError(String(e));
    }
  }

  return (
    <>
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Pagos</h1>
        {esAdmin && <Button onClick={() => setFormAbierto(true)}>Registrar pago</Button>}
      </div>
      {error && <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      <div className="card mt-6 overflow-x-auto">
        <table>
          <thead>
            <tr>
              <th>#</th><th>Propiedad</th><th>Inquilino</th><th>Mes</th>
              <th>Monto</th><th>Interés</th><th>Estado</th><th>Recibo</th><th></th>
            </tr>
          </thead>
          <tbody>
            {filas.map((p) => (
              <tr key={p.id}>
                <td>{p.id}</td>
                <td>{p.propiedadNombre ?? '—'}</td>
                <td>{p.inquilinoNombre ?? '—'}</td>
                <td>{p.mes}</td>
                <td>{fmtMoneda(p.montoCentavos)}</td>
                <td>{p.interesCentavos ? fmtMoneda(p.interesCentavos) : '—'}</td>
                <td><span className="badge bg-slate-100">{p.estado}</span></td>
                <td><ReciboLink pagoId={p.id} pagado={p.estado === 'pagado'} /></td>
                <td>
                  {esAdmin && p.estado !== 'pagado' && (
                    <Button variant="link" size="xs" onClick={() => void cobrarPago(p)}>Cobrar</Button>
                  )}
                </td>
              </tr>
            ))}
            {filas.length === 0 && (
              <tr><td colSpan={9} className="py-6 text-center text-slate-500">Sin pagos.</td></tr>
            )}
          </tbody>
        </table>
      </div>
      <Dialog open={formAbierto} onOpenChange={setFormAbierto}>
        <DialogContent>
          <DialogHeader><DialogTitle>Registrar pago</DialogTitle></DialogHeader>
          <PagoForm onGuardado={() => { setFormAbierto(false); void recargar(); }} />
        </DialogContent>
      </Dialog>
    </>
  );
}
