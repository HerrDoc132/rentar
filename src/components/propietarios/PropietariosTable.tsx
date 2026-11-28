'use client';

import { useState } from 'react';
import {
  eliminar, getPropiedades, limpiarError, type PropiedadAsociada, type PropietarioItem,
} from '@/features/propietarios/propietariosSlice';
import { useAppDispatch } from '@/hooks/redux';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { PropietarioForm } from './PropietarioForm';

export function PropietariosTable({ iniciales }: { iniciales: PropietarioItem[] }) {
  const dispatch = useAppDispatch();
  const [filas, setFilas] = useState(iniciales);
  const [error, setError] = useState<string | null>(null);
  const [formAbierto, setFormAbierto] = useState(false);
  const [editando, setEditando] = useState<PropietarioItem | undefined>();
  const [propiedades, setPropiedades] = useState<PropiedadAsociada[]>([]);
  const [verPropiedadesDe, setVerPropiedadesDe] = useState<number | null>(null);

  function abrirNueva() {
    setEditando(undefined);
    setFormAbierto(true);
  }

  function abrirEdicion(propietario: PropietarioItem) {
    setEditando(propietario);
    setFormAbierto(true);
  }

  async function borrar(propietario: PropietarioItem) {
    if (!window.confirm(`¿Eliminar al propietario "${propietario.nombre}"?`)) return;
    setError(null);
    dispatch(limpiarError());
    try {
      await dispatch(eliminar(propietario.id)).unwrap();
      setFilas((anteriores) => anteriores.filter((p) => p.id !== propietario.id));
    } catch (e) {
      setError(String(e));
    }
  }

  async function mostrarPropiedades(id: number) {
    if (verPropiedadesDe === id) {
      setVerPropiedadesDe(null);
      return;
    }
    try {
      const lista = await dispatch(getPropiedades(id)).unwrap();
      setPropiedades(lista);
      setVerPropiedadesDe(id);
      setError(null);
    } catch (e) {
      setError(String(e));
    }
  }

  return (
    <>
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Propietarios</h1>
        <Button onClick={abrirNueva}>Nuevo propietario</Button>
      </div>
      {error && <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      <div className="card mt-6 overflow-x-auto">
        <table>
          <thead>
            <tr><th>Nombre</th><th>DNI</th><th>Teléfono</th><th>Email</th><th></th></tr>
          </thead>
          <tbody>
            {filas.map((p) => (
              <tr key={p.id}>
                <td className="font-medium">{p.nombre}</td>
                <td>{p.dni}</td>
                <td>{p.telefono ?? '—'}</td>
                <td>{p.email ?? '—'}</td>
                <td className="space-x-3">
                  <Button variant="link" size="xs" onClick={() => void mostrarPropiedades(p.id)}>Ver propiedades</Button>
                  <Button variant="link" size="xs" onClick={() => abrirEdicion(p)}>Editar</Button>
                  <Button variant="link" size="xs" onClick={() => void borrar(p)}>Eliminar</Button>
                </td>
              </tr>
            ))}
            {verPropiedadesDe !== null && (
              <tr>
                <td colSpan={5}>
                  <ul className="list-disc pl-5 text-sm text-slate-600">
                    {propiedades.length === 0
                      ? <li>Sin propiedades asociadas.</li>
                      : propiedades.map((prop) => <li key={prop.id}>{prop.nombre}</li>)}
                  </ul>
                </td>
              </tr>
            )}
            {filas.length === 0 && (
              <tr><td colSpan={5} className="py-6 text-center text-slate-500">Sin propietarios.</td></tr>
            )}
          </tbody>
        </table>
      </div>
      <Dialog open={formAbierto} onOpenChange={setFormAbierto}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editando ? 'Editar propietario' : 'Nuevo propietario'}</DialogTitle>
          </DialogHeader>
          <PropietarioForm
            key={editando?.id ?? 'nuevo'}
            propietario={editando}
            onGuardado={() => setFormAbierto(false)}
          />
        </DialogContent>
      </Dialog>
    </>
  );
}
