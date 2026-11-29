'use client';

import { useEffect } from 'react';
import { fetchAuditoriaThunk, type AuditoriaItem } from '@/features/auditoria/auditoriaSlice';
import { useAppDispatch, useAppSelector } from '@/hooks/redux';

export function AuditoriaTable({ iniciales }: { iniciales: AuditoriaItem[] }) {
  const dispatch = useAppDispatch();
  const { auditoria, error, cargado } = useAppSelector((state) => state.auditoria);
  const filas = cargado || auditoria.length > 0 ? auditoria : iniciales;

  useEffect(() => {
    void dispatch(fetchAuditoriaThunk());
  }, [dispatch]);

  function actualizar() {
    void dispatch(fetchAuditoriaThunk({ forzar: true }));
  }

  return (
    <div>
      <div className="flex justify-end">
        <button type="button" className="btn-primary" onClick={actualizar}>Actualizar auditoría</button>
      </div>
      {error && <p role="alert" className="mt-4 text-sm text-red-600">{error}</p>}
      <div className="card mt-6 overflow-x-auto">
        <table>
          <thead><tr><th>Usuario</th><th>Acción</th><th>Fecha</th></tr></thead>
          <tbody>
            {filas.length === 0 ? (
              <tr><td colSpan={3}>Sin registros de auditoría.</td></tr>
            ) : (
              filas.map((f) => (
                <tr key={f.id}>
                  <td className="font-medium">{f.usuario}</td>
                  <td>{f.accion}</td>
                  <td>{f.creadoEn ? new Date(f.creadoEn).toLocaleString('es-AR') : '—'}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
