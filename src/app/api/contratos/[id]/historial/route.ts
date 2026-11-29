import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth';
import { forbidden, errorResponse } from '@/lib/errores';
import { idPositivo } from '@/lib/validacion';
import * as service from '@/services/contratos-service';
import type { UsuarioPublico } from '@/db/schema';

type Ctx = { params: Promise<{ id: string }> };

async function puedeVer(usuario: UsuarioPublico, contratoId: number) {
  if (usuario.rol === 'admin') return true;
  if (usuario.rol === 'inquilino') {
    return usuario.inquilinoId != null
      && service.esInquilinoDelContrato(usuario.inquilinoId, contratoId);
  }
  if ((usuario.rol === 'propietario' || usuario.rol === 'vendedor') && usuario.propietarioId != null) {
    return service.esPropietarioDelContrato(usuario.propietarioId, contratoId);
  }
  return false;
}

export async function GET(_r: Request, { params }: Ctx) {
  try {
    const usuario = await requireAuth();
    const { id } = await params;
    const contratoId = idPositivo(id);
    const contrato = await service.getById(contratoId);
    if (!await puedeVer(usuario, contrato.id)) {
      throw forbidden('No tenés permiso para ver el historial de este contrato.');
    }
    return NextResponse.json({ historial: await service.getHistorial(contratoId) });
  } catch (e) { return errorResponse(e); }
}
