import { PagosTable } from '@/components/pagos/PagosTable';
import { requerirPagina } from '@/lib/pagina';
import { listar as listarPagos } from '@/services/pagos-service';

export const dynamic = 'force-dynamic';

export default async function PagosPage() {
  const usuario = await requerirPagina();
  const pagos = await listarPagos(usuario);

  return <PagosTable iniciales={pagos} esAdmin={usuario.rol === 'admin'} />;
}
