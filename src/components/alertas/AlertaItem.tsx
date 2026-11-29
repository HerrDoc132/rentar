import type { AlertaItem as Alerta } from '@/features/alertas/alertasSlice';

interface Props {
  alerta: Alerta;
  onMarcarLeida: (id: number) => void;
}

export function AlertaItem({ alerta, onMarcarLeida }: Props) {
  return (
    <div className={`card flex items-center justify-between gap-4 p-4 ${alerta.leido ? 'opacity-60' : ''}`}>
      <div>
        <span className="badge bg-slate-100">{alerta.tipo}</span>
        <p className="mt-1 font-medium">{alerta.mensaje}</p>
        <p className="text-sm text-slate-500">{alerta.detalle ?? ''}</p>
      </div>
      <div className="flex shrink-0 items-center gap-3">
        <span className="text-xs text-slate-400">{alerta.leido ? 'Leída' : 'Nueva'}</span>
        {!alerta.leido && (
          <button type="button" className="btn-primary" onClick={() => onMarcarLeida(alerta.id)}>
            Marcar leída
          </button>
        )}
      </div>
    </div>
  );
}
