import { eq } from 'drizzle-orm';
import { db } from '@/db/client';
import { inquilinos, propietarios, usuarios, type Rol } from '@/db/schema';
import { registrarAuditoria } from '@/lib/auditoria';
import { badRequest, notFound } from '@/lib/errores';

const ROLES = ['admin', 'propietario', 'vendedor', 'inquilino', 'pendiente'] as const;

export async function listar() {
  return db.select({
    id: usuarios.id,
    nombre: usuarios.nombre,
    email: usuarios.email,
    rol: usuarios.rol,
    propietarioId: usuarios.propietarioId,
    inquilinoId: usuarios.inquilinoId,
    activo: usuarios.activo,
    creadoEn: usuarios.creadoEn,
    ultimoAcceso: usuarios.ultimoAcceso,
  }).from(usuarios);
}

export async function actualizar(
  id: number,
  dto: { rol?: string; propietarioId?: number | null; inquilinoId?: number | null; activo?: boolean },
  adminNombre: string,
) {
  const [existe] = await db.select().from(usuarios).where(eq(usuarios.id, id)).limit(1);
  if (!existe) throw notFound('Usuario no encontrado.');

  if (dto.rol !== undefined) {
    if (!ROLES.includes(dto.rol as (typeof ROLES)[number])) {
      throw badRequest('Rol inválido. Opciones: ' + ROLES.join(', '));
    }

    // Los roles con vinculación no pueden quedar sin la entidad asociada:
    // sin ese id los filtros por propietario/inquilino no mostrarían nada.
    let propietarioId: number | null = null;
    let inquilinoId: number | null = null;
    if (dto.rol === 'propietario') {
      const idPropietario = dto.propietarioId;
      if (!idPropietario || idPropietario <= 0 || !Number.isInteger(idPropietario)) {
        throw badRequest('Debe vincular un propietario para asignar el rol propietario.');
      }
      const [vinculo] = await db.select({ id: propietarios.id })
        .from(propietarios).where(eq(propietarios.id, idPropietario)).limit(1);
      if (!vinculo) throw badRequest('El propietario indicado no existe.');
      propietarioId = idPropietario;
    } else if (dto.rol === 'inquilino') {
      const idInquilino = dto.inquilinoId;
      if (!idInquilino || idInquilino <= 0 || !Number.isInteger(idInquilino)) {
        throw badRequest('Debe vincular un inquilino para asignar el rol inquilino.');
      }
      const [vinculo] = await db.select({ id: inquilinos.id })
        .from(inquilinos).where(eq(inquilinos.id, idInquilino)).limit(1);
      if (!vinculo) throw badRequest('El inquilino indicado no existe.');
      inquilinoId = idInquilino;
    }

    await db.update(usuarios).set({
      rol: dto.rol as Rol,
      propietarioId,
      inquilinoId,
    }).where(eq(usuarios.id, id));
    await registrarAuditoria(adminNombre, `Asignó el rol "${dto.rol}" a ${existe.nombre}`);
  }

  if (dto.activo !== undefined) {
    await db.update(usuarios).set({ activo: dto.activo }).where(eq(usuarios.id, id));
    await registrarAuditoria(
      adminNombre,
      `${dto.activo ? 'Activó' : 'Desactivó'} la cuenta de ${existe.nombre}`,
    );
  }

  const [actualizado] = await db.select({
    id: usuarios.id,
    nombre: usuarios.nombre,
    email: usuarios.email,
    rol: usuarios.rol,
    propietarioId: usuarios.propietarioId,
    inquilinoId: usuarios.inquilinoId,
    activo: usuarios.activo,
    creadoEn: usuarios.creadoEn,
    ultimoAcceso: usuarios.ultimoAcceso,
  }).from(usuarios).where(eq(usuarios.id, id)).limit(1);
  return actualizado;
}

export async function eliminar(id: number, adminNombre: string) {
  const [anterior] = await db.select().from(usuarios).where(eq(usuarios.id, id)).limit(1);
  if (!anterior) throw notFound('Usuario no encontrado.');
  await db.delete(usuarios).where(eq(usuarios.id, id));
  await registrarAuditoria(adminNombre, `Eliminó al usuario "${anterior.nombre}"`);
}

export async function existeUsuario(id: number): Promise<boolean> {
  const [fila] = await db.select({ id: usuarios.id }).from(usuarios)
    .where(eq(usuarios.id, id)).limit(1);
  if (!fila) throw badRequest('El usuario indicado no existe.');
  return true;
}
