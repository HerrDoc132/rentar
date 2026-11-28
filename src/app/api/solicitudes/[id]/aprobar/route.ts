import { NextResponse } from 'next/server';
import { requireAdmin, requireAuth } from '@/lib/auth';
import { errorResponse } from '@/lib/errores';
import { idPositivo } from '@/lib/validacion';
import { aprobarSolicitud } from '@/services/solicitud-aprobacion-service';

type Ctx = { params: Promise<{ id: string }> };

export async function POST(_request: Request, { params }: Ctx) {
  try {
    const usuario = await requireAuth();
    requireAdmin(usuario);
    const { id } = await params;
    const resultado = await aprobarSolicitud(idPositivo(id), usuario.email);
    return NextResponse.json(resultado);
  } catch (error) {
    return errorResponse(error);
  }
}
