import { createHash, randomBytes } from 'node:crypto';
import { extname } from 'node:path';
import { hash } from 'bcryptjs';
import { and, eq } from 'drizzle-orm';
import { db } from '@/db/client';
import {
  inquilinos, passwordResetTokens, requisitosCatalogo, solicitudRequisitos,
  solicitudes, usuarios, type TipoRequisito,
} from '@/db/schema';
import { registrarAuditoria } from '@/lib/auditoria';
import { subirArchivo } from '@/lib/blob';
import { enviarCorreo } from '@/lib/email';
import { badRequest, conflict, notFound } from '@/lib/errores';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const HORAS_ACTIVACION = 24;
const URL_BASE = () => (process.env.APP_URL ?? 'http://localhost:3000').replace(/\/$/, '');

export interface DatosRequisito {
  tipo: TipoRequisito;
  descripcion: string;
  montoCentavos?: number | null;
  catalogoId?: number | null;
}

export async function listarRequisitos(solicitudId: number) {
  return db
    .select()
    .from(solicitudRequisitos)
    .where(eq(solicitudRequisitos.solicitudId, solicitudId))
    .limit(100);
}

export async function listarCatalogo() {
  return db
    .select()
    .from(requisitosCatalogo)
    .where(eq(requisitosCatalogo.activo, true))
    .limit(50);
}

export async function crearRequisito(
  solicitudId: number,
  dto: DatosRequisito,
  adminNombre: string,
): Promise<number> {
  const descripcion = (dto.descripcion ?? '').trim();
  if (!descripcion) throw badRequest('La descripción del requisito es obligatoria.');
  if (dto.tipo !== 'pago' && dto.tipo !== 'documento') {
    throw badRequest('El tipo debe ser pago o documento.');
  }

  const [nuevo] = await db.insert(solicitudRequisitos).values({
    solicitudId,
    catalogoId: dto.catalogoId ?? null,
    tipo: dto.tipo,
    descripcion,
    montoCentavos: dto.montoCentavos ?? null,
    verificado: false,
  }).returning({ id: solicitudRequisitos.id });

  await registrarAuditoria(
    adminNombre,
    `Agregó el requisito "${descripcion}" a la solicitud #${solicitudId}`,
  );
  return nuevo.id;
}

export async function eliminarRequisito(
  solicitudId: number,
  requisitoId: number,
  adminNombre: string,
): Promise<void> {
  const eliminados = await db.delete(solicitudRequisitos)
    .where(and(
      eq(solicitudRequisitos.id, requisitoId),
      eq(solicitudRequisitos.solicitudId, solicitudId),
    ))
    .returning({ id: solicitudRequisitos.id });
  if (!eliminados.length) throw notFound('Requisito no encontrado.');
  await registrarAuditoria(
    adminNombre,
    `Eliminó el requisito #${requisitoId} de la solicitud #${solicitudId}`,
  );
}

export async function verificarRequisito(
  solicitudId: number,
  requisitoId: number,
  verificado: boolean,
  verificadoPor: string,
): Promise<void> {
  const actualizados = await db.update(solicitudRequisitos)
    .set({
      verificado,
      verificadoPor: verificado ? verificadoPor : null,
      verificadoEn: verificado ? new Date() : null,
    })
    .where(and(
      eq(solicitudRequisitos.id, requisitoId),
      eq(solicitudRequisitos.solicitudId, solicitudId),
    ))
    .returning({ id: solicitudRequisitos.id });
  if (!actualizados.length) throw notFound('Requisito no encontrado.');
  await registrarAuditoria(
    verificadoPor,
    `${verificado ? 'Verificó' : 'Desverificó'} el requisito #${requisitoId} de la solicitud #${solicitudId}`,
  );
}

/** El nombre del blob lo genera el servidor: nunca se confía en el filename del cliente. */
export async function guardarArchivo(
  solicitudId: number,
  requisitoId: number,
  archivo: Blob & { name?: string },
  adminNombre: string,
): Promise<string> {
  const extension = extname(archivo.name ?? '').toLowerCase().replace(/[^.a-z0-9]/g, '').slice(0, 8);
  const nombre = `solicitudes/${solicitudId}/requisito-${requisitoId}-${Date.now()}-${randomBytes(6).toString('hex')}${extension}`;
  const url = await subirArchivo(nombre, archivo);

  await db.update(solicitudRequisitos)
    .set({ blobUrl: url })
    .where(and(
      eq(solicitudRequisitos.id, requisitoId),
      eq(solicitudRequisitos.solicitudId, solicitudId),
    ));
  await registrarAuditoria(
    adminNombre,
    `Subió un archivo para el requisito #${requisitoId} de la solicitud #${solicitudId}`,
  );
  return url;
}

/**
 * Aprueba una solicitud: valida pagos y papeles verificados, crea (o reutiliza) el usuario
 * y envía el correo con la contraseña temporal. No crea pagos ni contrato.
 */
export async function aprobarSolicitud(
  solicitudId: number,
  aprobadoPor: string,
): Promise<{ ok: true; usuarioCreadoId: number }> {
  const [solicitud] = await db.select()
    .from(solicitudes)
    .where(eq(solicitudes.id, solicitudId))
    .limit(1);
  if (!solicitud) throw notFound('Solicitud no encontrada.');
  if (solicitud.estado === 'aprobada') throw conflict('La solicitud ya está aprobada.');

  const email = (solicitud.visitanteEmail ?? '').trim().toLowerCase();
  if (!EMAIL_RE.test(email)) throw badRequest('La solicitud no tiene un email válido para aprobar.');
  if (!(solicitud.visitanteDni ?? '').trim()) {
    throw badRequest('La solicitud no tiene DNI de visitante.');
  }

  const requisitos = await listarRequisitos(solicitudId);
  const faltantes: string[] = [];
  if (!requisitos.some((r) => r.tipo === 'pago')) faltantes.push('pago');
  if (!requisitos.some((r) => r.tipo === 'documento')) faltantes.push('documento');
  const sinVerificar = requisitos.filter((r) => !r.verificado).map((r) => r.descripcion);

  if (faltantes.length || sinVerificar.length) {
    const detalle = [
      ...(faltantes.length ? [`tipos: ${faltantes.join(', ')}`] : []),
      ...(sinVerificar.length ? [`sin verificar: ${sinVerificar.join(', ')}`] : []),
    ].join('; ');
    throw conflict(`Faltan requisitos. ${detalle}`);
  }

  const [existente] = await db.select()
    .from(usuarios)
    .where(eq(usuarios.email, email))
    .limit(1);

  const aprobadaEn = new Date();

  if (existente) {
    let inquilinoId = existente.inquilinoId ?? null;

    // Un usuario pendiente necesita el rol y la vinculación para ver sus contratos y pagos.
    // No se cambia el rol a cuentas ya privilegiadas (admin, propietario, vendedor).
    if (existente.rol === 'pendiente' || (existente.rol === 'inquilino' && !inquilinoId)) {
      if (!inquilinoId) {
        const [previo] = await db.select({ id: inquilinos.id })
          .from(inquilinos)
          .where(eq(inquilinos.email, email))
          .limit(1);
        inquilinoId = previo?.id ?? null;
      }

      if (!inquilinoId) {
        const dni = (solicitud.visitanteDni ?? '').trim();
        if (!dni) throw badRequest('La solicitud no tiene DNI de visitante.');
        const nombre = (solicitud.visitanteNombre ?? '').trim() || email.split('@')[0];
        const [nuevo] = await db.insert(inquilinos).values({
          dni,
          nombre,
          telefono: null,
          email,
          estado: 'activo',
        }).returning({ id: inquilinos.id });
        inquilinoId = nuevo.id;
      }

      await db.update(usuarios)
        .set({ rol: 'inquilino', inquilinoId })
        .where(eq(usuarios.id, existente.id));
    }

    await db.update(solicitudes)
      .set({
        estado: 'aprobada',
        aprobadaEn,
        aprobadaPor: aprobadoPor,
        usuarioId: existente.id,
        usuarioCreadoId: existente.id,
      })
      .where(eq(solicitudes.id, solicitudId));
    await registrarAuditoria(
      aprobadoPor,
      `Aprobó la solicitud #${solicitudId} (usuario existente)`,
    );
    try {
      await enviarCorreo({
        para: email,
        asunto: 'Tu solicitud fue aprobada en RentAr',
        html: `<p>Hola,</p><p>Tu solicitud fue aprobada. Ya podés ingresar con tu cuenta existente.</p>`,
      });
    } catch (error) {
      console.error('No se pudo enviar el correo de aprobación:', error);
    }
    return { ok: true, usuarioCreadoId: existente.id };
  }

  const dni = (solicitud.visitanteDni ?? '').trim();
  if (!dni) throw badRequest('La solicitud no tiene DNI de visitante.');
  const nombre = (solicitud.visitanteNombre ?? '').trim() || email.split('@')[0];

  const [inquilino] = await db.insert(inquilinos).values({
    dni,
    nombre,
    telefono: null,
    email,
    estado: 'activo',
  }).returning({ id: inquilinos.id });

  const temporal = randomBytes(12).toString('base64url');
  const passwordHash = await hash(temporal, 10);
  const [usuario] = await db.insert(usuarios).values({
    nombre,
    email,
    passwordHash,
    rol: 'inquilino',
    inquilinoId: inquilino.id,
    activo: true,
  }).returning({ id: usuarios.id });

  const token = randomBytes(32).toString('hex');
  await db.insert(passwordResetTokens).values({
    usuarioId: usuario.id,
    tokenHash: createHash('sha256').update(token).digest('hex'),
    tipo: 'activacion',
    expiraEn: new Date(Date.now() + HORAS_ACTIVACION * 60 * 60 * 1000),
  });

  await db.update(solicitudes)
    .set({
      estado: 'aprobada',
      aprobadaEn,
      aprobadaPor: aprobadoPor,
      usuarioId: usuario.id,
      usuarioCreadoId: usuario.id,
    })
    .where(eq(solicitudes.id, solicitudId));

  await registrarAuditoria(aprobadoPor, `Aprobó la solicitud #${solicitudId} y creó al inquilino ${email}`);
  try {
    await enviarCorreo({
      para: email,
      asunto: 'Tu solicitud fue aprobada en RentAr',
      html: [
        '<p>Hola,</p>',
        '<p>Tu solicitud fue aprobada. Te creamos una cuenta para que puedas ingresar.</p>',
        `<p>Contraseña temporal: ${temporal}</p>`,
        `<p><a href="${URL_BASE()}/cambiar-contraseña?token=${token}">Cambiar contraseña</a></p>`,
        '<p>El link y la contraseña vencen en 24 horas. Debés cambiar la contraseña antes de entrar.</p>',
      ].join(''),
    });
  } catch (error) {
    // La aprobación ya quedó persistida: no convertimos un fallo de Resend en un 500.
    console.error('No se pudo enviar el correo de aprobación:', error);
  }

  return { ok: true, usuarioCreadoId: usuario.id };
}
