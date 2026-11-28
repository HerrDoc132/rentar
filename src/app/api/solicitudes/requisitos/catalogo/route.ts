import { NextResponse } from 'next/server';
import { requireAdmin, requireAuth } from '@/lib/auth';
import { errorResponse } from '@/lib/errores';
import { listarCatalogo } from '@/services/solicitud-aprobacion-service';

export async function GET() {
  try {
    const usuario = await requireAuth();
    requireAdmin(usuario);
    const catalogo = await listarCatalogo();
    return NextResponse.json({ catalogo });
  } catch (error) {
    return errorResponse(error);
  }
}
