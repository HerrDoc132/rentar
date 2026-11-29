import { NextResponse } from 'next/server';
import { requireAdmin, requireAuth } from '@/lib/auth';
import { badRequest, errorResponse } from '@/lib/errores';
import { idPositivo } from '@/lib/validacion';
import * as service from '@/services/solicitud-aprobacion-service';

type Ctx = { params: Promise<{ id: string }> };

function idRequisito(valor: unknown): number {
  const id = Number(valor);
  if (!Number.isSafeInteger(id) || id <= 0) throw badRequest('ID de requisito inválido.');
  return id;
}

export async function GET(_request: Request, { params }: Ctx) {
  try {
    const usuario = await requireAuth();
    requireAdmin(usuario);
    const { id } = await params;
    const requisitos = await service.listarRequisitos(idPositivo(id));
    return NextResponse.json({ requisitos });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: Request, { params }: Ctx) {
  try {
    const usuario = await requireAuth();
    requireAdmin(usuario);
    const { id } = await params;
    const body = (await request.json()) as service.DatosRequisito;
    const requisitoId = await service.crearRequisito(idPositivo(id), body, usuario.email);
    return NextResponse.json({ id: requisitoId }, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function PATCH(request: Request, { params }: Ctx) {
  try {
    const usuario = await requireAuth();
    requireAdmin(usuario);
    const { id } = await params;
    const body = (await request.json()) as { requisitoId?: number; verificado?: boolean };
    if (typeof body.verificado !== 'boolean') throw badRequest('verificado debe ser true o false.');
    await service.verificarRequisito(
      idPositivo(id),
      idRequisito(body.requisitoId),
      body.verificado,
      usuario.email,
    );
    return NextResponse.json({ ok: true });
  } catch (error) {
    return errorResponse(error);
  }
}
