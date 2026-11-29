import { NextResponse } from 'next/server';
import { requireAdmin, requireAuth } from '@/lib/auth';
import { errorResponse } from '@/lib/errores';
import { idPositivo } from '@/lib/validacion';
import { eliminarRequisito } from '@/services/solicitud-aprobacion-service';

type Ctx = { params: Promise<{ id: string; requisitoId: string }> };

export async function DELETE(_request: Request, { params }: Ctx) {
  try {
    const usuario = await requireAuth();
    requireAdmin(usuario);
    const { id, requisitoId } = await params;
    await eliminarRequisito(idPositivo(id), idPositivo(requisitoId), usuario.email);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return errorResponse(error);
  }
}
