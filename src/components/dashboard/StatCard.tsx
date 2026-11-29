import { fmtMoneda } from '@/lib/dinero';

interface Props {
  etiqueta: string;
  valor: number;
  esMoneda?: boolean;
}

export function StatCard({ etiqueta, valor, esMoneda = false }: Props) {
  return (
    <div className="card p-5">
      <p className="text-sm text-slate-500">{etiqueta}</p>
      <p className="mt-2 text-3xl font-bold text-navy">
        {esMoneda ? fmtMoneda(valor) : valor.toLocaleString('es-AR')}
      </p>
    </div>
  );
}
