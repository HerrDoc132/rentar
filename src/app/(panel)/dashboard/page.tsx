import { requerirPagina } from '@/lib/pagina';
import { getStats } from '@/services/dashboard-service';
import { DashboardConectado } from '@/components/dashboard/DashboardConectado';
import type { Estadisticas } from '@/features/dashboard/dashboardSlice';

export const dynamic = 'force-dynamic';

export default async function DashboardPage() {
  const usuario = await requerirPagina();
  const stats: Estadisticas = {};
  for (const [clave, valor] of Object.entries(await getStats(usuario))) {
    if (typeof valor === 'number') stats[clave] = valor;
  }

  return (
    <>
      <h1 className="text-2xl font-bold">Resumen</h1>
      <p className="mt-1 text-sm text-slate-500">
        Datos correspondientes a tu perfil: <strong>{usuario.rol}</strong>.
      </p>
      <DashboardConectado iniciales={stats} />
    </>
  );
}
