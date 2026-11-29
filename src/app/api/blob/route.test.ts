import { beforeEach, describe, expect, it, vi } from 'vitest';
import { HttpError } from '@/lib/errores';

const m = vi.hoisted(() => ({ get: vi.fn(), requireAuth: vi.fn() }));

vi.mock('@vercel/blob', () => ({ get: m.get }));
vi.mock('@/lib/auth', () => ({ requireAuth: m.requireAuth }));
vi.mock('next/server', () => {
  class NextResponseMock {
    body: unknown;
    status: number;
    headers: Headers;
    constructor(body: unknown, init?: { status?: number; headers?: Record<string, string> }) {
      this.body = body;
      this.status = init?.status ?? 200;
      this.headers = new Headers(init?.headers ?? {});
    }
    static json(body: unknown, init?: { status?: number }) {
      return { body, status: init?.status ?? 200 };
    }
  }
  return { NextResponse: NextResponseMock };
});

import { GET } from './route';

const request = (pathname: string) =>
  new Request(`http://localhost/api/blob?pathname=${encodeURIComponent(pathname)}`);
const blob = {
  stream: new ReadableStream(),
  statusCode: 200,
  blob: { contentType: 'image/png' },
};

describe('GET /api/blob', () => {
  beforeEach(() => {
    m.get.mockReset().mockResolvedValue(blob);
    m.requireAuth.mockReset().mockResolvedValue({ email: 'admin@gmail.com' });
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
  });

  it('sirve imágenes de propiedades sin exigir sesión', async () => {
    const res = await GET(request('prop_123_456.png'));

    expect(res.status).toBe(200);
    expect(res.body).toBe(blob.stream);
    expect(res.headers.get('content-type')).toBe('image/png');
    expect(res.headers.get('x-content-type-options')).toBe('nosniff');
    expect(res.headers.get('cache-control')).toBe('private, no-cache');
    expect(m.get).toHaveBeenCalledWith('prop_123_456.png', { access: 'private' });
    expect(m.requireAuth).not.toHaveBeenCalled();
  });

  it('exige sesión para los papeles de una solicitud', async () => {
    m.requireAuth.mockRejectedValueOnce(new HttpError(401, 'No autenticado.'));

    const res = await GET(request('solicitudes/7/requisito-2-123-a1b2.pdf'));

    expect(res).toMatchObject({ status: 401, body: { error: 'No autenticado.' } });
    expect(m.get).not.toHaveBeenCalled();
  });

  it('rechaza pathnames fuera del store de la aplicación', async () => {
    for (const pathname of ['', '../secreto.pdf', 'otro/archivo.pdf', 'solicitudes/7/../x.pdf']) {
      const res = await GET(request(pathname));
      expect(res.status).toBe(400);
    }
    expect(m.get).not.toHaveBeenCalled();
  });

  it('devuelve 404 cuando el blob no existe', async () => {
    m.get.mockResolvedValueOnce({ ...blob, statusCode: 404 });

    const res = await GET(request('prop_123_456.png'));

    expect(res).toMatchObject({ status: 404, body: { error: 'Archivo no encontrado.' } });
  });

  it('usa el handler con contexto si falla la lectura', async () => {
    m.get.mockRejectedValueOnce(new Error('fallo de Blob'));

    const res = await GET(request('prop_123_456.png'));
    const id = (res as unknown as { body: { id: string } }).body.id;

    expect(res).toMatchObject({ status: 500, body: { error: 'fallo de Blob', id } });
    expect(console.error).toHaveBeenCalledWith(
      '[error]',
      expect.objectContaining({ id, contexto: 'blob', mensaje: 'fallo de Blob' }),
    );
  });
});
