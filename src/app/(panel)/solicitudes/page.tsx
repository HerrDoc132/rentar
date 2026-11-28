import { requerirPagina } from '@/lib/pagina';
import { listar } from '@/services/solicitudes-service';
import { SolicitudesTable } from '@/components/solicitudes/SolicitudesTable';
import type { SolicitudItem } from '@/features/solicitudes/solicitudesSlice';

export const dynamic = 'force-dynamic';

export default async function SolicitudesPage() {
  await requerirPagina(true);
  const filas = await listar();
  const iniciales: SolicitudItem[] = filas.map(({ solicitud, propiedadNombre }) => ({
    ...solicitud,
    creadoEn: solicitud.creadoEn?.toISOString() ?? null,
    propiedadNombre,
  }));

  return (
    <>
      <h1 className="text-2xl font-bold">Solicitudes</h1>
      <SolicitudesTable iniciales={iniciales} />
    </>
  );
}
