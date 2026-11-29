import { randomUUID } from 'node:crypto';
import { NextResponse } from 'next/server';

export class HttpError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = 'HttpError';
  }
}

// Un mensaje con credenciales (clave=valor, Bearer, URL con usuario) no se devuelve al cliente.
const PATRON_SENSIBLE = /(?:^|\s)[a-z_]*\s*=\s*\S|\bBearer\s+\S|libsql:\/\/|https?:\/\/[^/\s]+@/i;

function mensajeSeguro(error: unknown): string {
  if (!(error instanceof Error)) return 'Error interno.';
  const mensaje = error.message.trim();
  if (!mensaje || mensaje.length > 200 || /[\r\n]/.test(mensaje)) return 'Error interno.';
  if (PATRON_SENSIBLE.test(mensaje)) return 'Error interno.';
  return mensaje;
}

export function errorResponse(error: unknown, contexto?: string): NextResponse {
  if (error instanceof HttpError) {
    return NextResponse.json({ error: error.message }, { status: error.status });
  }

  const id = randomUUID();
  const detalle = error instanceof Error
    ? { nombre: error.name, mensaje: error.message, stack: error.stack }
    : { valor: String(error) };
  console.error('[error]', { id, contexto: contexto ?? 'no especificado', ...detalle });

  return NextResponse.json(
    { error: mensajeSeguro(error), id },
    { status: 500 },
  );
}

export const badRequest = (m: string) => new HttpError(400, m);
export const unauthorized = (m = 'No autenticado.') => new HttpError(401, m);
export const forbidden = (m = 'No tenés permiso para acceder a esta sección.') => new HttpError(403, m);
export const notFound = (m: string) => new HttpError(404, m);
export const conflict = (m: string) => new HttpError(409, m);
