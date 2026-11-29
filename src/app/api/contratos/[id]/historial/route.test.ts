import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { UsuarioPublico } from '@/db/schema';

const m = vi.hoisted(() => ({
  requireAuth: vi.fn(),
  getById: vi.fn(),
  getHistorial: vi.fn(),
  esInquilinoDelContrato: vi.fn(),
  esPropietarioDelContrato: vi.fn(),
}));

vi.mock('next/server', () => ({
  NextResponse: { json: vi.fn((body: unknown, init?: { status?: number }) => ({ body, status: init?.status ?? 200 })) },
}));
vi.mock('@/lib/auth', () => ({ requireAuth: m.requireAuth }));
vi.mock('@/services/contratos-service', () => ({
  getById: m.getById,
  getHistorial: m.getHistorial,
  esInquilinoDelContrato: m.esInquilinoDelContrato,
  esPropietarioDelContrato: m.esPropietarioDelContrato,
}));

import { GET } from './route';

const ctx = { params: Promise.resolve({ id: '5' }) };
const contrato = { id: 5, propiedadId: 3, inquilinoId: 7 };
const historial = [{ id: 1, accion: 'Creó el contrato' }];

function usuario(rol: string, extra: Partial<UsuarioPublico> = {}): UsuarioPublico {
  return {
    id: 1, nombre: 'Usuario', email: 'u@test.com', rol,
    propietarioId: null, inquilinoId: null, ...extra,
  } as UsuarioPublico;
}

describe('GET /api/contratos/[id]/historial', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    m.esInquilinoDelContrato.mockReset();
    m.esPropietarioDelContrato.mockReset();
    m.getById.mockResolvedValue(contrato);
    m.getHistorial.mockResolvedValue(historial);
  });

  it.each([
    ['admin', {}],
    ['inquilino', { inquilinoId: 7 }],
    ['propietario', { propietarioId: 2 }],
  ])('permite a %s con vínculo', async (rol, extra) => {
    m.requireAuth.mockResolvedValueOnce(usuario(rol, extra));
    m.getById.mockResolvedValueOnce(contrato);
    m.getHistorial.mockResolvedValueOnce(historial);
    m.esInquilinoDelContrato.mockResolvedValueOnce(true);
    m.esPropietarioDelContrato.mockResolvedValueOnce(true);

    const res = await GET(new Request('http://localhost/api/contratos/5/historial'), ctx);

    expect(res).toMatchObject({ body: { historial }, status: 200 });
  });

  it('rechaza a un inquilino de otro contrato con 403', async () => {
    m.requireAuth.mockResolvedValueOnce(usuario('inquilino', { inquilinoId: 99 }));
    m.getById.mockResolvedValueOnce(contrato);
    m.esInquilinoDelContrato.mockResolvedValueOnce(false);

    const res = await GET(new Request('http://localhost/api/contratos/5/historial'), ctx);

    expect(res).toMatchObject({ status: 403 });
    expect(m.getHistorial).not.toHaveBeenCalled();
  });

  it('rechaza a un propietario de otra propiedad con 403', async () => {
    m.requireAuth.mockResolvedValueOnce(usuario('propietario', { propietarioId: 99 }));
    m.getById.mockResolvedValueOnce(contrato);
    m.esPropietarioDelContrato.mockResolvedValueOnce(false);

    const res = await GET(new Request('http://localhost/api/contratos/5/historial'), ctx);

    expect(res).toMatchObject({ status: 403 });
    expect(m.getHistorial).not.toHaveBeenCalled();
  });

  it('rechaza a un usuario sin vínculo con 403', async () => {
    m.requireAuth.mockResolvedValueOnce(usuario('pendiente'));
    m.getById.mockResolvedValueOnce(contrato);

    const res = await GET(new Request('http://localhost/api/contratos/5/historial'), ctx);

    expect(res).toMatchObject({ status: 403 });
  });
});
