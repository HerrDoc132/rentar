import { NextResponse, type NextRequest } from 'next/server';
import { crearSesion, requireAuth } from '@/lib/auth';
import { badRequest, errorResponse } from '@/lib/errores';
import { cambiarPasswordTemporal } from '@/services/password-reset-service';

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as { token?: string; password?: string };
    if (!body.token?.trim()) throw badRequest('El link no es válido o venció.');

    const { usuarioId } = await cambiarPasswordTemporal(body.token, body.password ?? '');
    await crearSesion(usuarioId);
    const usuario = await requireAuth();

    return NextResponse.json({ ok: true, usuario });
  } catch (error) {
    return errorResponse(error);
  }
}
