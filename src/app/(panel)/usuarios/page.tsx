import { UsuariosTable } from '@/components/usuarios/UsuariosTable';
import { requerirPagina } from '@/lib/pagina';
import { listar } from '@/services/usuarios-service';

export const dynamic = 'force-dynamic';

export default async function UsuariosPage() {
  await requerirPagina(true);
  const usuarios = await listar();

  return <UsuariosTable iniciales={usuarios} />;
}
