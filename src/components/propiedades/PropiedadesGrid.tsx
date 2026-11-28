import type { ReactNode } from 'react';
import type { PropiedadItem } from '@/features/propiedades/propiedadesSlice';
import { PropiedadCard } from './PropiedadCard';

interface Props {
  propiedades: PropiedadItem[];
  accionesPor?: (propiedad: PropiedadItem) => ReactNode;
}

export function PropiedadesGrid({ propiedades, accionesPor }: Props) {
  if (propiedades.length === 0) {
    return <p className="card mt-6 py-10 text-center text-slate-500">Sin propiedades.</p>;
  }

  return (
    <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {propiedades.map((propiedad) => (
        <PropiedadCard
          key={propiedad.id}
          propiedad={propiedad}
          acciones={accionesPor?.(propiedad)}
        />
      ))}
    </div>
  );
}
