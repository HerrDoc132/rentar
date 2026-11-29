import { NextResponse } from 'next/server';
import { requireAdmin, requireAuth } from '@/lib/auth';
import { errorResponse } from '@/lib/errores';
import * as service from '@/services/solicitudes-service';
import * as usuariosService from '@/services/usuarios-service';

export async function GET() {
  try {
    const u = await requireAuth(); requireAdmin(u);
    const filas = await service.listar();
    return NextResponse.json({ solicitudes: filas.map(f => ({ ...f.solicitud, propiedadNombre: f.propiedadNombre })) });
  } catch (e) { return errorResponse(e); }
}
export async function POST(request: Request) {
  try {
    const dto = await request.json();
    if (dto.usuarioId != null) await usuariosService.existeUsuario(Number(dto.usuarioId));
    return NextResponse.json({ id: await service.crear(dto) }, { status: 201 });
  } catch (e) { return errorResponse(e); }
}
