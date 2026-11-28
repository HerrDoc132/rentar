'use client';

import { useState } from 'react';
import { useAppDispatch } from '@/hooks/redux';
import {
  actualizarEstado, listar, limpiarError,
  type SolicitudItem,
} from '@/features/solicitudes/solicitudesSlice';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';

const ESTADOS = ['nueva', 'contactado', 'cerrada'] as const;

export function SolicitudesTable({ iniciales }: { iniciales: SolicitudItem[] }) {
  const dispatch = useAppDispatch();
  const [filas, setFilas] = useState(iniciales);
  const [guardando, setGuardando] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function cambiarEstado(id: number, estado: (typeof ESTADOS)[number]) {
    setGuardando(id);
    setError(null);
    dispatch(limpiarError());
    try {
      await dispatch(actualizarEstado({ id, estado })).unwrap();
      setFilas(await dispatch(listar()).unwrap());
    } catch (e) {
      setError(String(e));
    } finally {
      setGuardando(null);
    }
  }

  return (
    <>
      {error && (
        <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>
      )}
      <div className="card mt-6 overflow-x-auto">
        <table>
          <thead>
            <tr>
              <th>#</th><th>Propiedad</th><th>Visitante</th><th>Email</th>
              <th>Estado</th><th>Fecha</th>
            </tr>
          </thead>
          <tbody>
            {filas.map((s) => (
              <tr key={s.id}>
                <td className="font-medium">#{s.id}</td>
                <td>{s.propiedadNombre}</td>
                <td>{s.visitanteNombre ?? 'Usuario registrado'}</td>
                <td>{s.visitanteEmail ?? '—'}</td>
                <td>
                  {s.estado === 'aprobada' ? (
                    <span className="badge bg-green-100 text-green-800">aprobada</span>
                  ) : (
                    <Select
                      value={s.estado}
                      disabled={guardando === s.id}
                      onValueChange={(valor) => cambiarEstado(s.id, valor as (typeof ESTADOS)[number])}
                    >
                      <SelectTrigger className="w-32" aria-label={`Estado de la solicitud ${s.id}`}>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {ESTADOS.map((estado) => (
                          <SelectItem key={estado} value={estado}>{estado}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                </td>
                <td>{s.creadoEn ? new Date(s.creadoEn).toLocaleString('es-AR') : '—'}</td>
              </tr>
            ))}
            {filas.length === 0 && (
              <tr><td colSpan={6} className="py-6 text-center text-slate-500">Sin solicitudes.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}
