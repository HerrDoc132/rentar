import { PropietariosTable } from '@/components/propietarios/PropietariosTable';
import { requerirPagina } from '@/lib/pagina';
import { listar } from '@/services/propietarios-service';

export const dynamic = 'force-dynamic';

export default async function PropietariosPage() {
  await requerirPagina(true);
  const propietarios = await listar();

  return <PropietariosTable iniciales={propietarios} />;
}
