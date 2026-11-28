import { NextResponse } from 'next/server';
import { requireAdmin, requireAuth } from '@/lib/auth';
import { errorResponse } from '@/lib/errores';
import { idPositivo } from '@/lib/validacion';
import * as service from '@/services/contratos-service';
type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(_r: Request, { params }: Ctx) {
  try {
    const u = await requireAuth(); requireAdmin(u);
    const { id } = await params;
    return NextResponse.json({ ok: true, nuevaFechaFin: await service.renovar(idPositivo(id), u.nombre) });
  } catch (e) { return errorResponse(e); }
}
