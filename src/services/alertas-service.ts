import { desc, eq } from 'drizzle-orm';
import { db } from '@/db/client';
import { alertas } from '@/db/schema';
import { registrarAuditoria } from '@/lib/auditoria';

export async function listar() {
  return db.select().from(alertas).orderBy(desc(alertas.creadoEn));
}

export async function marcarLeida(id: number, adminNombre: string) {
  await db.update(alertas).set({ leido: true }).where(eq(alertas.id, id));
  await registrarAuditoria(adminNombre, `Marcó la alerta #${id} como leída`);
}

export async function marcarTodasLeidas(adminNombre: string) {
  await db.update(alertas).set({ leido: true });
  await registrarAuditoria(adminNombre, 'Marcó todas las alertas como leídas');
}
