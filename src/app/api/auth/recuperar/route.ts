import { NextResponse, type NextRequest } from 'next/server';
import { errorResponse } from '@/lib/errores';
import { MENSAJE_RECUPERACION, solicitarRecuperacion } from '@/services/password-reset-service';

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as { email?: string };
    await solicitarRecuperacion(body.email ?? '');
    return NextResponse.json({ ok: true, mensaje: MENSAJE_RECUPERACION });
  } catch (error) {
    return errorResponse(error);
  }
}
