import Link from 'next/link';
import { CatalogoPropiedades } from '@/components/propiedades/CatalogoPropiedades';
import { obtenerUsuarioOpcional } from '@/lib/auth';
import { listar } from '@/services/propiedades-service';

export const dynamic = 'force-dynamic';

export default async function Catalogo() {
  // La cookie HttpOnly es la fuente de la sesión: el catálogo es público, pero
  // debe reconocer al usuario logueado para no mostrarlo como deslogueado.
  const usuario = await obtenerUsuarioOpcional();
  const datos = await listar({
    q: undefined, tipo: undefined, estado: undefined,
    precioMin: undefined, precioMax: undefined,
    habitaciones: undefined, banos: undefined,
    garage: false, page: 1, limit: 12,
  }, null);

  return (
    <main className="mx-auto max-w-6xl px-6 py-12">
      <header className="mb-10 flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-bold text-navy">RentAr</h1>
          <p className="mt-2 text-slate-600">Alquileres en Tucumán</p>
        </div>
        <nav className="flex items-center gap-3">
          {usuario ? (
            <>
              <span className="text-sm text-slate-600">
                Hola, {usuario.nombre}{' '}
                <span className="badge ml-1 bg-slate-100">{usuario.rol}</span>
              </span>
              <Link href="/dashboard" className="btn-primary">Ir al panel</Link>
            </>
          ) : (
            <>
              <Link href="/login" className="btn-outline">Ingresar</Link>
              <Link href="/registro" className="btn-primary">Crear cuenta</Link>
            </>
          )}
        </nav>
      </header>

      <CatalogoPropiedades
        iniciales={datos.propiedades}
        total={datos.total}
        page={datos.page}
        totalPages={datos.totalPages}
      />
    </main>
  );
}
