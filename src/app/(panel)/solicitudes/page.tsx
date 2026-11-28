import { requerirPagina } from '@/lib/pagina';
import { listar } from '@/services/solicitudes-service';
import { formatearFechaHora } from '@/lib/fechas';
import { SolicitudesTable } from '@/components/solicitudes/SolicitudesTable';
import type { SolicitudItem } from '@/features/solicitudes/solicitudesSlice';

export const dynamic = 'force-dynamic';

export default async function SolicitudesPage() {
  await requerirPagina(true);
  const filas = await listar();
  const iniciales: SolicitudItem[] = filas.map(({ solicitud, propiedadNombre }) => ({
    ...solicitud,
    aprobadaEn: solicitud.aprobadaEn?.toISOString() ?? null,
    creadoEn: solicitud.creadoEn?.toISOString() ?? null,
    creadoEnTexto: formatearFechaHora(solicitud.creadoEn),
    propiedadNombre,
  }));

  return (
    <>
      <h1 className="text-2xl font-bold">Solicitudes</h1>
      <SolicitudesTable iniciales={iniciales} />
    </>
  );
}
