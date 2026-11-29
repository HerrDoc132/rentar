'use client';

import { useEffect, useState } from 'react';
import { useAppDispatch, useAppSelector } from '@/hooks/redux';
import {
  actualizarEstado, cargarCatalogo, cargarRequisitos, listar, limpiarError,
  type RequisitoItem, type SolicitudItem,
} from '@/features/solicitudes/solicitudesSlice';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import { formatearFechaHora } from '@/lib/fechas';
import { RequisitosModal } from './RequisitosModal';

const ESTADOS = ['nueva', 'contactado', 'cerrada'] as const;

export function SolicitudesTable({ iniciales }: { iniciales: SolicitudItem[] }) {
  const dispatch = useAppDispatch();
  const requisitos = useAppSelector((state): RequisitoItem[] => state.solicitudes.requisitos);
  const catalogo = useAppSelector((state) => state.solicitudes.catalogo);
  const [filas, setFilas] = useState(iniciales);
  const [guardando, setGuardando] = useState<number | null>(null);
  const [seleccionada, setSeleccionada] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void dispatch(cargarCatalogo());
  }, [dispatch]);

  function abrirRequisitos(id: number) {
    setSeleccionada(id);
    dispatch(limpiarError());
    void dispatch(cargarRequisitos(id)).unwrap().catch(() => undefined);
  }

  async function recargar() {
    setFilas(await dispatch(listar()).unwrap());
  }

  async function cambiarEstado(id: number, estado: (typeof ESTADOS)[number]) {
    setGuardando(id);
    setError(null);
    dispatch(limpiarError());
    try {
      await dispatch(actualizarEstado({ id, estado })).unwrap();
      await recargar();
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
              <th>Estado</th><th>Fecha</th><th>Acciones</th>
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
                    <>
                      <span className="badge bg-green-100 text-green-800">aprobada</span>
                      <span className="mt-1 block text-xs text-slate-500">
                        {`Aprobada el ${formatearFechaHora(s.aprobadaEn)} por ${s.aprobadaPor ?? '—'}`}
                      </span>
                      {s.usuarioCreadoId != null && (
                        <span className="block text-xs text-slate-500">{`Usuario creado: #${s.usuarioCreadoId}`}</span>
                      )}
                    </>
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
                <td suppressHydrationWarning>{s.creadoEnTexto}</td>
                <td>
                  <button
                    type="button"
                    aria-label={`Requisitos de la solicitud ${s.id}`}
                    className="text-sm font-medium text-verde hover:underline"
                    onClick={() => abrirRequisitos(s.id)}
                  >
                    Requisitos
                  </button>
                </td>
              </tr>
            ))}
            {filas.length === 0 && (
              <tr><td colSpan={7} className="py-6 text-center text-slate-500">Sin solicitudes.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {filas.filter((s) => s.id === seleccionada).map((s) => (
        <RequisitosModal
          key={s.id}
          solicitud={s}
          requisitos={requisitos}
          catalogo={catalogo}
          open={seleccionada === s.id}
          onOpenChange={(abierto) => { if (!abierto) setSeleccionada(null); }}
          trigger={false}
          onActualizado={() => void recargar().catch(() => undefined)}
        />
      ))}
    </>
  );
}
