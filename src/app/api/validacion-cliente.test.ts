import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { UsuarioPublico } from '@/db/schema';
import { badRequest, conflict } from '@/lib/errores';

const m = vi.hoisted(() => ({
  requireAuth: vi.fn(),
  requireAdmin: vi.fn(),
  subirImagen: vi.fn(),
  crearPropiedad: vi.fn(),
  existePropietario: vi.fn(),
  crearSolicitud: vi.fn(),
  existeUsuario: vi.fn(),
}));

vi.mock('next/server', () => ({
  NextResponse: {
    json: vi.fn((body: unknown, init?: { status?: number }) => ({
      body,
      status: init?.status ?? 200,
    })),
  },
}));
vi.mock('@/lib/auth', () => ({
  requireAuth: m.requireAuth,
  requireAdmin: m.requireAdmin,
  obtenerUsuarioOpcional: vi.fn(),
}));
vi.mock('@/lib/blob', () => ({ subirImagen: m.subirImagen }));
vi.mock('@/services/propiedades-service', () => ({
  crear: m.crearPropiedad,
  existePropietario: m.existePropietario,
}));
vi.mock('@/services/solicitudes-service', () => ({ crear: m.crearSolicitud }));
vi.mock('@/services/usuarios-service', () => ({ existeUsuario: m.existeUsuario }));

import { POST as postPropiedad } from './propiedades/route';
import { POST as postSolicitud } from './solicitudes/route';

const admin: UsuarioPublico = {
  id: 1,
  nombre: 'Admin',
  email: 'admin@gmail.com',
  rol: 'admin',
  propietarioId: null,
  inquilinoId: null,
};

function formDataPropiedad(propietarioId: string): FormData {
  const datos = new FormData();
  datos.set('nombre', 'Casa Centro');
  datos.set('direccion', 'Calle 1');
  datos.set('precio', '100000');
  datos.set('propietarioId', propietarioId);
  return datos;
}

describe('no confiar en parámetros del cliente', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    m.requireAuth.mockResolvedValue(admin);
    m.subirImagen.mockResolvedValue('https://blob.test/imagen.png');
    m.existePropietario.mockResolvedValue(true);
    m.crearPropiedad.mockResolvedValue({ id: 1 });
    m.existeUsuario.mockResolvedValue(true);
    m.crearSolicitud.mockResolvedValue(11);
  });

  it('POST /api/propiedades rechaza un propietario inexistente antes de subir la imagen', async () => {
    m.existePropietario.mockRejectedValueOnce(conflict('El propietario indicado no existe.'));

    const res = await postPropiedad(new Request('http://localhost/api/propiedades', {
      method: 'POST',
      body: formDataPropiedad('99'),
    }));

    expect(res.status).toBe(409);
    expect(m.existePropietario).toHaveBeenCalledWith(99);
    expect(m.subirImagen).not.toHaveBeenCalled();
    expect(m.crearPropiedad).not.toHaveBeenCalled();
  });

  it('POST /api/solicitudes rechaza un usuarioId inexistente antes de insertar', async () => {
    m.existeUsuario.mockRejectedValueOnce(badRequest('El usuario indicado no existe.'));

    const res = await postSolicitud(new Request('http://localhost/api/solicitudes', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ propiedadId: 3, usuarioId: 99 }),
    }));

    expect(res.status).toBe(400);
    expect(m.existeUsuario).toHaveBeenCalledWith(99);
    expect(m.crearSolicitud).not.toHaveBeenCalled();
  });
});
