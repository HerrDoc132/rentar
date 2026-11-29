import { beforeEach, describe, expect, it, vi } from 'vitest';

const m = vi.hoisted(() => ({
  requireAuth: vi.fn(),
  requireAdmin: vi.fn(),
  guardarArchivo: vi.fn(),
}));

vi.mock('next/server', () => ({
  NextResponse: {
    json: vi.fn((body: unknown, init?: { status?: number }) => ({ body, status: init?.status ?? 200 })),
  },
}));
vi.mock('@/lib/auth', () => ({
  requireAuth: m.requireAuth,
  requireAdmin: m.requireAdmin,
}));
vi.mock('@/services/solicitud-aprobacion-service', () => ({
  guardarArchivo: m.guardarArchivo,
}));

import { POST } from './route';

const ctx = { params: Promise.resolve({ id: '4', requisitoId: '1' }) };

describe('POST /api/solicitudes/[id]/requisitos/[requisitoId]/archivo', () => {
  beforeEach(() => {
    m.requireAuth.mockResolvedValue({ email: 'admin@gmail.com' });
    m.guardarArchivo.mockResolvedValue('https://blob.test/requisito.pdf');
  });

  it('acepta un File con name de solo lectura (runtime de Vercel)', async () => {
    const archivo = new Blob(['x'], { type: 'application/pdf' });
    Object.defineProperty(archivo, 'name', { get: () => 'dni.pdf' });
    const request = {
      formData: vi.fn(async () => ({ get: () => archivo })),
    } as unknown as Request;

    const res = await POST(request, ctx);

    expect(res).toMatchObject({ body: { blobUrl: 'https://blob.test/requisito.pdf' }, status: 200 });
    expect(m.guardarArchivo).toHaveBeenCalledWith(4, 1, archivo, 'admin@gmail.com');
  });
});
