'use client';

import { useState } from 'react';
import {
  actualizar, eliminar, limpiarError, listar, type UsuarioItem,
} from '@/features/usuarios/usuariosSlice';
import { useAppDispatch } from '@/hooks/redux';
import { Button } from '@/components/ui/button';
import { AsignarRolModal } from './AsignarRolModal';

export function UsuariosTable({ iniciales }: { iniciales: UsuarioItem[] }) {
  const dispatch = useAppDispatch();
  const [filas, setFilas] = useState(iniciales);
  const [error, setError] = useState<string | null>(null);
  const [procesando, setProcesando] = useState<number | null>(null);

  async function recargar() {
    try {
      setFilas(await dispatch(listar()).unwrap());
      setError(null);
    } catch (e) {
      setError(String(e));
    }
  }

  async function cambiarActivo(usuario: UsuarioItem) {
    setError(null);
    dispatch(limpiarError());
    setProcesando(usuario.id);
    try {
      const actualizado = await dispatch(actualizar({
        id: usuario.id, datos: { activo: !usuario.activo },
      })).unwrap();
      setFilas((anteriores) => anteriores.map((u) => (
        u.id === actualizado.id ? actualizado : u
      )));
    } catch (e) {
      setError(String(e));
    } finally {
      setProcesando(null);
    }
  }

  async function borrar(usuario: UsuarioItem) {
    if (!window.confirm(`¿Eliminar la cuenta de "${usuario.nombre}"?`)) return;
    setError(null);
    dispatch(limpiarError());
    setProcesando(usuario.id);
    try {
      await dispatch(eliminar(usuario.id)).unwrap();
      setFilas((anteriores) => anteriores.filter((u) => u.id !== usuario.id));
    } catch (e) {
      setError(String(e));
    } finally {
      setProcesando(null);
    }
  }

  return (
    <>
      <div>
        <h1 className="text-2xl font-bold">Usuarios y roles</h1>
        <p className="mt-1 text-sm text-slate-500">
          Las cuentas nuevas entran como «pendiente» hasta que les asignes un rol.
        </p>
      </div>

      {error && <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}

      <div className="card mt-6 overflow-x-auto">
        <table>
          <thead>
            <tr>
              <th>Nombre</th><th>Email</th><th>Rol</th><th>Activo</th>
              <th>Último acceso</th><th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {filas.map((u) => (
              <tr key={u.id}>
                <td className="font-medium">{u.nombre}</td>
                <td>{u.email}</td>
                <td><span className="badge bg-slate-100">{u.rol}</span></td>
                <td>{u.activo ? 'Sí' : 'No'}</td>
                <td>
                  {u.ultimoAcceso
                    ? new Date(u.ultimoAcceso).toLocaleString('es-AR')
                    : '—'}
                </td>
                <td>
                  <div className="flex flex-wrap items-center gap-1">
                    <AsignarRolModal usuario={u} onAsignado={() => void recargar()} />
                    <Button
                      variant="outline"
                      size="xs"
                      disabled={procesando === u.id}
                      onClick={() => void cambiarActivo(u)}
                    >
                      {u.activo ? 'Desactivar' : 'Activar'}
                    </Button>
                    <Button
                      variant="destructive"
                      size="xs"
                      disabled={procesando === u.id}
                      onClick={() => void borrar(u)}
                    >
                      Eliminar
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
            {filas.length === 0 && (
              <tr><td colSpan={6} className="py-6 text-center text-slate-500">Sin usuarios.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}
