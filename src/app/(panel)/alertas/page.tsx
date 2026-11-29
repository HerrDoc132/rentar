import { requerirPagina } from '@/lib/pagina';
import { listar } from '@/services/alertas-service';
import { AlertasPanel } from '@/components/alertas/AlertasPanel';
import type { AlertaItem } from '@/features/alertas/alertasSlice';

export const dynamic = 'force-dynamic';

export default async function AlertasPage() {
  await requerirPagina(true);
  const alertas = await listar();
  const iniciales: AlertaItem[] = alertas.map((alerta) => ({
    ...alerta,
    creadoEn: alerta.creadoEn?.toISOString() ?? null,
  }));

  return (
    <>
      <h1 className="text-2xl font-bold">Alertas</h1>
      <AlertasPanel iniciales={iniciales} />
    </>
  );
}
