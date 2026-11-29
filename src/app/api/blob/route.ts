import { NextResponse } from 'next/server';
import { get } from '@vercel/blob';
import { requireAuth } from '@/lib/auth';
import { badRequest, errorResponse, notFound } from '@/lib/errores';

const PATH_PERMITIDO = /^(?:prop_[\w.-]+|solicitudes\/[1-9]\d*\/(?:[\w.-]+\/)*[\w.-]+)$/;

export async function GET(request: Request) {
  try {
    const pathname = new URL(request.url).searchParams.get('pathname');
    if (
      !pathname || pathname.length > 500 || !PATH_PERMITIDO.test(pathname)
      || pathname.split('/').some((parte) => parte === '.' || parte === '..')
    ) {
      throw badRequest('Pathname de archivo inválido.');
    }

    // Los papeles de una solicitud requieren sesión; las fotos de propiedades siguen siendo públicas.
    if (pathname.startsWith('solicitudes/')) await requireAuth();

    const resultado = await get(pathname, { access: 'private' });
    if (!resultado || resultado.statusCode !== 200) throw notFound('Archivo no encontrado.');

    return new NextResponse(resultado.stream, {
      headers: {
        'Content-Type': resultado.blob.contentType ?? 'application/octet-stream',
        'X-Content-Type-Options': 'nosniff',
        'Cache-Control': 'private, no-cache',
      },
    });
  } catch (error) {
    return errorResponse(error, 'blob');
  }
}
