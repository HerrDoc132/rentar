import { beforeEach, describe, expect, it, vi } from 'vitest';

const m = vi.hoisted(() => {
  const insercion = {
    values: vi.fn((valores?: unknown) => {
      void valores;
      return { returning: vi.fn(async () => [{ id: 9 }]) };
    }),
  };
  const actualizacion = { set: vi.fn(() => ({ where: vi.fn(async () => undefined) })) };
  return {
    insercion,
    actualizacion,
    insert: vi.fn(() => insercion),
    update: vi.fn(() => actualizacion),
    registrarAuditoria: vi.fn(async () => undefined),
  };
});

vi.mock('@/db/client', () => ({ db: { insert: m.insert, update: m.update } }));
vi.mock('@/lib/auditoria', () => ({ registrarAuditoria: m.registrarAuditoria }));
vi.mock('next/server', () => ({ NextResponse: { json: vi.fn((body: unknown) => body) } }));

import { crear } from './propiedades-service';

const dto = {
  nombre: 'Casa Centro',
  direccion: 'Av. Siempre Viva 123',
  precio: 300000,
  propietarioId: 2,
  imagenSeed: '   ',
};

describe('crear propiedad', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('genera un imagenSeed por defecto cuando el formulario envía un string vacío', async () => {
    await crear(dto, 'Admin');

    const valores = m.insercion.values.mock.calls[0][0] as { imagenSeed: string };
    expect(valores.imagenSeed).toMatch(/^prop\d+$/);
  });

  it('conserva un imagenSeed provisto', async () => {
    await crear({ ...dto, imagenSeed: 'casa-centro' }, 'Admin');

    expect(m.insercion.values).toHaveBeenCalledWith(
      expect.objectContaining({ imagenSeed: 'casa-centro' }),
    );
  });
});
