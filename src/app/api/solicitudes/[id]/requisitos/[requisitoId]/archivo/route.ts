import { NextResponse } from 'next/server';
import { requireAdmin, requireAuth } from '@/lib/auth';
import { badRequest, errorResponse } from '@/lib/errores';
import { idPositivo } from '@/lib/validacion';
import { guardarArchivo } from '@/services/solicitud-aprobacion-service';

type Ctx = { params: Promise<{ id: string; requisitoId: string }> };
const MAX_BYTES = 10 * 1024 * 1024;

export async function POST(request: Request, { params }: Ctx) {
  try {
    const usuario = await requireAuth();
    requireAdmin(usuario);
    const { id, requisitoId } = await params;

    const body = await request.formData();
    const archivo = body.get('archivo');
    if (!(archivo instanceof Blob)) throw badRequest('Falta el archivo.');
    if (archivo.size > MAX_BYTES) throw badRequest('El archivo supera los 10 MB.');

    const blobUrl = await guardarArchivo(
      idPositivo(id),
      idPositivo(requisitoId),
      Object.assign(archivo, { name: archivo instanceof File ? archivo.name : '' }),
      usuario.email,
    );
    return NextResponse.json({ blobUrl });
  } catch (error) {
    return errorResponse(error);
  }
}
