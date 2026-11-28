import { describe, expect, it, vi } from 'vitest';
import { NextResponse } from 'next/server';
import {
  badRequest, conflict, errorResponse, forbidden, HttpError, notFound, unauthorized,
} from './errores';

vi.mock('next/server', () => ({
  NextResponse: {
    json: vi.fn((body: unknown, init?: { status?: number }) => ({
      body,
      status: init?.status ?? 200,
    })),
  },
}));

describe('errores HTTP', () => {
  it.each([
    [badRequest('Dato inválido.'), 400, 'Dato inválido.'],
    [unauthorized(), 401, 'No autenticado.'],
    [unauthorized('Falta el token.'), 401, 'Falta el token.'],
    [forbidden(), 403, 'No tenés permiso para acceder a esta sección.'],
    [forbidden('Solo admin.'), 403, 'Solo admin.'],
    [notFound('No existe.'), 404, 'No existe.'],
    [conflict('Propiedad ocupada.'), 409, 'Propiedad ocupada.'],
  ])('crea HttpError con status y mensaje', (error, status, mensaje) => {
    expect(error).toBeInstanceOf(HttpError);
    expect(error.name).toBe('HttpError');
    expect(error.status).toBe(status);
    expect(error.message).toBe(mensaje);
  });

  it('errorResponse conserva el status y el mensaje de un HttpError', () => {
    const respuesta = errorResponse(conflict('La propiedad ya está ocupada.'));

    expect(NextResponse.json).toHaveBeenCalledWith(
      { error: 'La propiedad ya está ocupada.' },
      { status: 409 },
    );
    expect(respuesta.status).toBe(409);
  });

  it('errorResponse oculta el detalle de errores internos', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => undefined);

    const respuesta = errorResponse(new Error('contrasena=secreto'));

    expect(NextResponse.json).toHaveBeenCalledWith(
      { error: 'Error interno.' },
      { status: 500 },
    );
    expect(respuesta.status).toBe(500);
    expect(spy).toHaveBeenCalled();
    expect(JSON.stringify(respuesta)).not.toContain('secreto');
  });
});
