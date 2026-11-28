import { describe, expect, it, vi } from 'vitest';

const m = vi.hoisted(() => ({ values: vi.fn(async () => undefined) }));

vi.mock('@/db/client', () => ({ db: { insert: vi.fn(() => ({ values: m.values })) } }));

import { registrarHistorialContrato } from './historial';

describe('registrarHistorialContrato', () => {
  it('guarda los cambios como texto y normaliza nulos', async () => {
    await registrarHistorialContrato(5, 'montoCentavos', 29000000, 30000000, 'admin@test.com');

    expect(m.values).toHaveBeenCalledWith({
      contratoId: 5,
      campo: 'montoCentavos',
      valorAnterior: '29000000',
      valorNuevo: '30000000',
      usuario: 'admin@test.com',
    });
  });

  it('convierte undefined y null en null', async () => {
    await registrarHistorialContrato(5, 'fechaFin', undefined, null, 'admin@test.com');

    expect(m.values).toHaveBeenCalledWith(expect.objectContaining({
      valorAnterior: null,
      valorNuevo: null,
    }));
  });
});
