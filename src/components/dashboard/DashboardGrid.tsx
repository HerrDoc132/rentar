import type { Estadisticas } from '@/features/dashboard/dashboardSlice';
import { StatCard } from './StatCard';

export const etiquetasStats: Record<string, string> = {
  propiedades: 'Propiedades',
  disponibles: 'Disponibles',
  contratosActivos: 'Contratos activos',
  proximosVencer: 'Próximos a vencer',
  pagosPendientes: 'Pagos pendientes',
  pagosAtrasados: 'Pagos atrasados',
  ingresosCobrados: 'Ingresos cobrados',
  totalPagado: 'Total pagado',
  alertasNuevas: 'Alertas nuevas',
  solicitudesNuevas: 'Solicitudes nuevas',
};

function esMoneda(clave: string) {
  return clave.toLowerCase().includes('pagado') || clave === 'ingresosCobrados';
}

export function DashboardGrid({ stats }: { stats: Estadisticas }) {
  const entradas = Object.entries(stats);
  if (entradas.length === 0) {
    return <p className="card mt-6 p-5 text-sm text-slate-500">Sin métricas para mostrar.</p>;
  }

  return (
    <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {entradas.map(([clave, valor]) => (
        <StatCard
          key={clave}
          etiqueta={etiquetasStats[clave] ?? clave}
          valor={Number(valor)}
          esMoneda={esMoneda(clave)}
        />
      ))}
    </div>
  );
}
