'use client';

import { useState } from 'react';
import { useAppDispatch } from '@/hooks/redux';
import {
  finalizar, listar, limpiarError, renovar, type ContratoItem,
} from '@/features/contratos/contratosSlice';
import { fmtMoneda } from '@/lib/dinero';
import { Button } from '@/components/ui/button';
import {
  Dialog, DialogContent, DialogDescription,
  DialogHeader, DialogTitle, DialogTrigger,
} from '@/components/ui/dialog';
import { ContratoForm } from './ContratoForm';
import { ActualizarMontoModal } from './ActualizarMontoModal';
import { ContratoHistorialModal } from './ContratoHistorialModal';

export function ContratosTable({
  iniciales, esAdmin,
}: { iniciales: ContratoItem[]; esAdmin: boolean }) {
  const dispatch = useAppDispatch();
  const [filas, setFilas] = useState(iniciales);
  const [procesando, setProcesando] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [crearOpen, setCrearOpen] = useState(false);

  async function recargar() {
    setFilas(await dispatch(listar()).unwrap());
  }

  async function ejecutar(id: number, accion: () => Promise<unknown>) {
    setProcesando(id);
    setError(null);
    dispatch(limpiarError());
    try {
      await accion();
      await recargar();
    } catch (e) {
      setError(String(e));
    } finally {
      setProcesando(null);
    }
  }

  return (
    <>
      {error && (
        <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>
      )}

      {esAdmin && (
        <Dialog open={crearOpen} onOpenChange={setCrearOpen}>
          <DialogTrigger asChild>
            <Button className="mt-6">Nuevo contrato</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Nuevo contrato</DialogTitle>
              <DialogDescription>
                La propiedad pasa a estar ocupada al crear el contrato.
              </DialogDescription>
            </DialogHeader>
            <ContratoForm onCreado={() => { setCrearOpen(false); void recargar(); }} />
          </DialogContent>
        </Dialog>
      )}

      <div className="card mt-6 overflow-x-auto">
        <table>
          <thead>
            <tr>
              <th>#</th><th>Propiedad</th><th>Inquilino</th><th>Inicio</th>
              <th>Fin</th><th>Monto</th><th>Estado</th>
              {esAdmin && <th>Acciones</th>}
            </tr>
          </thead>
          <tbody>
            {filas.map((c) => (
              <tr key={c.id}>
                <td className="font-medium">#{c.id}</td>
                <td>{c.propiedadNombre}</td>
                <td>{c.inquilinoNombre}</td>
                <td>{c.fechaInicio}</td>
                <td>{c.fechaFin}</td>
                <td>{fmtMoneda(c.montoCentavos)}</td>
                <td><span className="badge bg-slate-100">{c.estado}</span></td>
                {esAdmin && (
                  <td>
                    <div className="flex flex-wrap gap-1">
                      <Button variant="outline" size="sm" disabled={procesando === c.id}
                        onClick={() => void ejecutar(c.id, () => dispatch(renovar(c.id)).unwrap())}>
                        Renovar
                      </Button>
                      <ActualizarMontoModal contrato={c} onCambio={() => { void recargar(); }} />
                      <ContratoHistorialModal contratoId={c.id} />
                      <Button variant="destructive" size="sm" disabled={procesando === c.id}
                        onClick={() => {
                          if (window.confirm(
                            `¿Finalizar el contrato #${c.id}? La propiedad volverá a estar disponible.`,
                          )) {
                            void ejecutar(c.id, () => dispatch(finalizar(c.id)).unwrap());
                          }
                        }}>
                        Finalizar
                      </Button>
                    </div>
                  </td>
                )}
              </tr>
            ))}
            {filas.length === 0 && (
              <tr>
                <td colSpan={esAdmin ? 8 : 7} className="py-6 text-center text-slate-500">
                  Sin contratos.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}
