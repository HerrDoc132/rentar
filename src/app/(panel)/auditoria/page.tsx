import { requerirPagina } from '@/lib/pagina';
import { listar } from '@/services/auditoria-service';
import { AuditoriaTable } from '@/components/auditoria/AuditoriaTable';
import type { AuditoriaItem } from '@/features/auditoria/auditoriaSlice';

export const dynamic = 'force-dynamic';

export default async function AuditoriaPage() {
  await requerirPagina(true);
  const filas = await listar();
  const iniciales: AuditoriaItem[] = filas.map((f) => ({
    ...f,
    creadoEn: f.creadoEn?.toISOString() ?? null,
  }));

  return (
    <>
      <h1 className="text-2xl font-bold">Auditoría</h1>
      <AuditoriaTable iniciales={iniciales} />
    </>
  );
}
