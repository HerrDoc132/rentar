import Link from 'next/link';
import type { ReactNode } from 'react';
import type { PropiedadItem } from '@/features/propiedades/propiedadesSlice';
import { fmtMoneda } from '@/lib/dinero';
import { urlImagenPropiedad } from '@/lib/imagen';

interface Props {
  propiedad: PropiedadItem;
  acciones?: ReactNode;
}

export function PropiedadCard({ propiedad, acciones }: Props) {
  const urlImagen = urlImagenPropiedad(propiedad);
  return (
    <article className="card overflow-hidden">
      <div className="flex h-40 items-center justify-center overflow-hidden bg-slate-100 text-5xl">
        {urlImagen ? (
          // eslint-disable-next-line @next/next/no-img-element -- URL externa/Blob; no requiere optimización.
          <img src={urlImagen} alt={propiedad.nombre} className="h-full w-full object-cover" />
        ) : (
          <span aria-hidden="true">🏠</span>
        )}
      </div>
      <div className="p-4">
        <span className="badge bg-green-100 text-green-800">{propiedad.tipo}</span>
        <h2 className="mt-2 text-lg font-semibold">
          <Link href={`/propiedades/${propiedad.id}`} className="hover:text-verde hover:underline">
            {propiedad.nombre}
          </Link>
        </h2>
        <p className="text-sm text-slate-500">{propiedad.direccion}</p>
        <p className="mt-3 text-xl font-bold text-verde">
          {fmtMoneda(propiedad.precioCentavos)}<span className="text-sm font-normal text-slate-500"> /mes</span>
        </p>
        <p className="mt-2 text-xs text-slate-500">
          {`${propiedad.habitaciones} hab · ${propiedad.banos} baños · ${propiedad.garage ? 'Garage' : 'Sin garage'}`}
        </p>
      </div>
      {acciones && <div className="flex gap-2 border-t border-slate-100 px-4 py-3">{acciones}</div>}
    </article>
  );
}
