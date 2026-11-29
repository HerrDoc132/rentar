import { createHash, randomBytes } from 'node:crypto';
import { compare, hash } from 'bcryptjs';
import { and, eq, gt, isNull } from 'drizzle-orm';
import { db } from '@/db/client';
import { passwordResetTokens, sesiones, usuarios } from '@/db/schema';
import { registrarAuditoria } from '@/lib/auditoria';
import { enviarCorreo } from '@/lib/email';
import { badRequest } from '@/lib/errores';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const HORAS_TOKEN = 1;

/** Respuesta uniforme: no revela si la cuenta existe. */
export const MENSAJE_RECUPERACION = 'Si la cuenta existe, enviamos un link para recuperar la contraseña.';

function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

function urlBase(): string {
  return (process.env.APP_URL ?? 'http://localhost:3000').replace(/\/$/, '');
}

/** Genera un token de un solo uso y envía el link. Siempre responde igual ante un email inexistente. */
export async function solicitarRecuperacion(emailCrudo: string): Promise<void> {
  const email = (emailCrudo ?? '').trim().toLowerCase();
  if (!EMAIL_RE.test(email)) throw badRequest('Ingresá un email válido.');

  const encontrados = await db
    .select({ id: usuarios.id, email: usuarios.email })
    .from(usuarios)
    .where(eq(usuarios.email, email))
    .limit(1);
  if (!encontrados.length) return;

  const token = randomBytes(32).toString('hex');
  const expiraEn = new Date(Date.now() + HORAS_TOKEN * 60 * 60 * 1000);

  await db.insert(passwordResetTokens).values({
    usuarioId: encontrados[0].id,
    tokenHash: hashToken(token),
    tipo: 'recuperacion',
    expiraEn,
  });

  try {
    await enviarCorreo({
      para: encontrados[0].email,
      asunto: 'Recuperá tu contraseña en RentAr',
      html: [
        '<p>Hola,</p>',
        '<p>Usá este link para restablecer tu contraseña. Válido por 1 hora:</p>',
        `<p><a href="${urlBase()}/restablecer-contraseña?token=${token}">Restablecer contraseña</a></p>`,
        '<p>Si no fuiste vos, ignorá este correo.</p>',
      ].join(''),
    });
  } catch (error) {
    // La respuesta al cliente siempre es uniforme; el token queda persistido para reenvío manual.
    console.error('No se pudo enviar el correo de recuperación:', error);
  }
}

/** Valida el token, hashea la contraseña nueva, revoca sesiones y deja el listo para iniciar sesión. */
export async function restablecerPassword(token: string, password: string): Promise<{ usuarioId: number }> {
  if (!token?.trim()) throw badRequest('El link no es válido o venció.');
  if (!password || password.length < 6) {
    throw badRequest('La contraseña debe tener al menos 6 caracteres.');
  }

  const filas = await db
    .select({
      id: passwordResetTokens.id,
      usuarioId: passwordResetTokens.usuarioId,
      expiraEn: passwordResetTokens.expiraEn,
      usadoEn: passwordResetTokens.usadoEn,
      tipo: passwordResetTokens.tipo,
      email: usuarios.email,
    })
    .from(passwordResetTokens)
    .innerJoin(usuarios, eq(passwordResetTokens.usuarioId, usuarios.id))
    .where(
      and(
        eq(passwordResetTokens.tokenHash, hashToken(token)),
        eq(passwordResetTokens.tipo, 'recuperacion'),
        gt(passwordResetTokens.expiraEn, new Date()),
        isNull(passwordResetTokens.usadoEn),
      ),
    )
    .limit(1);
  const fila = filas[0];
  // Doble control: la BD filtra, pero el servicio también rechaza filas usadas/vencidas.
  if (!fila || fila.tipo !== 'recuperacion' || fila.usadoEn || fila.expiraEn.getTime() <= Date.now()) {
    throw badRequest('El link no es válido o venció.');
  }

  const passwordHash = await hash(password, 10);
  await db.update(usuarios).set({ passwordHash }).where(eq(usuarios.id, fila.usuarioId));
  await db.update(passwordResetTokens).set({ usadoEn: new Date() }).where(eq(passwordResetTokens.id, fila.id));
  await db.delete(sesiones).where(eq(sesiones.usuarioId, fila.usuarioId));
  await registrarAuditoria(fila.email, 'Restableció su contraseña');

  return { usuarioId: fila.usuarioId };
}

/** Cambia la contraseña temporal entregada al aprobar una solicitud (24 h, un solo uso). */
export async function cambiarPasswordTemporal(token: string, passwordNueva: string): Promise<{ usuarioId: number }> {
  if (!token?.trim()) throw badRequest('El link no es válido o venció.');
  if (!passwordNueva || passwordNueva.length < 6) {
    throw badRequest('La contraseña debe tener al menos 6 caracteres.');
  }

  const filas = await db
    .select({
      id: passwordResetTokens.id,
      usuarioId: passwordResetTokens.usuarioId,
      expiraEn: passwordResetTokens.expiraEn,
      usadoEn: passwordResetTokens.usadoEn,
      tipo: passwordResetTokens.tipo,
      email: usuarios.email,
      passwordHash: usuarios.passwordHash,
    })
    .from(passwordResetTokens)
    .innerJoin(usuarios, eq(passwordResetTokens.usuarioId, usuarios.id))
    .where(
      and(
        eq(passwordResetTokens.tokenHash, hashToken(token)),
        eq(passwordResetTokens.tipo, 'activacion'),
        gt(passwordResetTokens.expiraEn, new Date()),
        isNull(passwordResetTokens.usadoEn),
      ),
    )
    .limit(1);
  const fila = filas[0];
  if (!fila || fila.tipo !== 'activacion' || fila.usadoEn || fila.expiraEn.getTime() <= Date.now()) {
    throw badRequest('El link no es válido o venció.');
  }
  if (await compare(passwordNueva, fila.passwordHash)) {
    throw badRequest('No podés reutilizar la contraseña temporal.');
  }

  const passwordHash = await hash(passwordNueva, 10);
  await db.update(usuarios).set({ passwordHash }).where(eq(usuarios.id, fila.usuarioId));
  await db.update(passwordResetTokens).set({ usadoEn: new Date() }).where(eq(passwordResetTokens.id, fila.id));
  await db.delete(sesiones).where(eq(sesiones.usuarioId, fila.usuarioId));
  await registrarAuditoria(fila.email, 'Cambió su contraseña temporal y activó su cuenta');

  return { usuarioId: fila.usuarioId };
}
