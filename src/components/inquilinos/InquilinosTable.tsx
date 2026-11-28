'use client';

import { useState } from 'react';
import {
  eliminar, getContratos, limpiarError, type ContratoItem, type InquilinoItem,
} from '@/features/inquilinos/inquilinosSlice';
import { useAppDispatch } from '@/hooks/redux';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { InquilinoForm } from './InquilinoForm';

export function InquilinosTable({ iniciales }: { iniciales: InquilinoItem[] }) {
  const dispatch = useAppDispatch();
  const [filas, setFilas] = useState(iniciales);
  const [error, setError] = useState<string | null>(null);
  const [formAbierto, setFormAbierto] = useState(false);
  const [editando, setEditando] = useState<InquilinoItem | undefined>();
  const [contratos, setContratos] = useState<ContratoItem[]>([]);
  const [verContratosDe, setVerContratosDe] = useState<number | null>(null);

  function abrirNueva() {
    setEditando(undefined);
    setFormAbierto(true);
  }

  function abrirEdicion(inquilino: InquilinoItem) {
    setEditando(inquilino);
    setFormAbierto(true);
  }

  async function borrar(inquilino: InquilinoItem) {
    if (!window.confirm(`¿Eliminar al inquilino "${inquilino.nombre}"?`)) return;
    setError(null);
    dispatch(limpiarError());
    try {
      await dispatch(eliminar(inquilino.id)).unwrap();
      setFilas((anteriores) => anteriores.filter((i) => i.id !== inquilino.id));
    } catch (e) {
      setError(String(e));
    }
  }

  async function mostrarContratos(id: number) {
    if (verContratosDe === id) {
      setVerContratosDe(null);
      return;
    }
    try {
      const lista = await dispatch(getContratos(id)).unwrap();
      setContratos(lista);
      setVerContratosDe(id);
      setError(null);
    } catch (e) {
      setError(String(e));
    }
  }

  return (
    <>
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Inquilinos</h1>
        <Button onClick={abrirNueva}>Nuevo inquilino</Button>
      </div>
      {error && <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      <div className="card mt-6 overflow-x-auto">
        <table>
          <thead>
            <tr><th>Nombre</th><th>DNI</th><th>Teléfono</th><th>Email</th><th>Estado</th><th></th></tr>
          </thead>
          <tbody>
            {filas.map((i) => (
              <tr key={i.id}>
                <td className="font-medium">{i.nombre}</td>
                <td>{i.dni}</td>
                <td>{i.telefono ?? '—'}</td>
                <td>{i.email ?? '—'}</td>
                <td><span className="badge bg-slate-100">{i.estado}</span></td>
                <td className="space-x-3">
                  <Button variant="link" size="xs" onClick={() => void mostrarContratos(i.id)}>Ver contratos</Button>
                  <Button variant="link" size="xs" onClick={() => abrirEdicion(i)}>Editar</Button>
                  <Button variant="link" size="xs" onClick={() => void borrar(i)}>Eliminar</Button>
                </td>
              </tr>
            ))}
            {verContratosDe !== null && (
              <tr>
                <td colSpan={6}>
                  <ul className="list-disc pl-5 text-sm text-slate-600">
                    {contratos.length === 0
                      ? <li>Sin contratos.</li>
                      : contratos.map((c) => (
                        <li key={c.id}>#{c.id}{c.propiedadNombre ? ` · ${c.propiedadNombre}` : ''}</li>
                      ))}
                  </ul>
                </td>
              </tr>
            )}
            {filas.length === 0 && (
              <tr><td colSpan={6} className="py-6 text-center text-slate-500">Sin inquilinos.</td></tr>
            )}
          </tbody>
        </table>
      </div>
      <Dialog open={formAbierto} onOpenChange={setFormAbierto}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editando ? 'Editar inquilino' : 'Nuevo inquilino'}</DialogTitle>
          </DialogHeader>
          <InquilinoForm
            key={editando?.id ?? 'nuevo'}
            inquilino={editando}
            onGuardado={() => setFormAbierto(false)}
          />
        </DialogContent>
      </Dialog>
    </>
  );
}
