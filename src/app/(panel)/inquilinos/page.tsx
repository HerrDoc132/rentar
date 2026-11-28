import { InquilinosTable } from '@/components/inquilinos/InquilinosTable';
import { requerirPagina } from '@/lib/pagina';
import { listar } from '@/services/inquilinos-service';

export const dynamic = 'force-dynamic';

export default async function InquilinosPage() {
  await requerirPagina(true);
  const inquilinos = await listar();

  return <InquilinosTable iniciales={inquilinos} />;
}
