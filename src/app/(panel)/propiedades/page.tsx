import { PropiedadesPanel } from '@/components/propiedades/PropiedadesPanel';
import { requerirPagina } from '@/lib/pagina';
import { listar } from '@/services/propiedades-service';

export const dynamic = 'force-dynamic';

export default async function PropiedadesPage() {
  const usuario = await requerirPagina();
  const datos = await listar({
    q: undefined, tipo: undefined, estado: undefined,
    precioMin: undefined, precioMax: undefined,
    habitaciones: undefined, banos: undefined,
    garage: false, page: 1, limit: 12,
  }, usuario);

  return (
    <PropiedadesPanel
      iniciales={datos.propiedades}
      total={datos.total}
      page={datos.page}
      totalPages={datos.totalPages}
      esAdmin={usuario.rol === 'admin'}
    />
  );
}
