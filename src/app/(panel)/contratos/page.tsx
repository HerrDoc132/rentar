import { requerirPagina } from '@/lib/pagina';
import { listar as listarContratos } from '@/services/contratos-service';
import { ContratosTable } from '@/components/contratos/ContratosTable';
import type { ContratoItem } from '@/features/contratos/contratosSlice';

export const dynamic = 'force-dynamic';

export default async function ContratosPage() {
  const usuario = await requerirPagina();
  const contratos: ContratoItem[] = await listarContratos(usuario);

  return (
    <>
      <h1 className="text-2xl font-bold">Contratos</h1>
      <ContratosTable iniciales={contratos} esAdmin={usuario.rol === 'admin'} />
    </>
  );
}
