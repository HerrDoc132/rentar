import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { UsuarioPublico } from '@/db/schema';

const m = vi.hoisted(() => ({ getRecibo: vi.fn(), esInquilinoDelContrato: vi.fn() }));

vi.mock('@/services/pagos-service', () => ({ getRecibo: m.getRecibo }));
vi.mock('@/services/contratos-service', () => ({ esInquilinoDelContrato: m.esInquilinoDelContrato }));
vi.mock('next/server', () => ({ NextResponse: { json: vi.fn((body: unknown) => body) } }));

import { cabecerasPdf, generarRecibo } from './pdf-recibo';

const admin: UsuarioPublico = {
  id: 1, nombre: 'Admin', email: 'admin@test.com', rol: 'admin',
  propietarioId: null, inquilinoId: null,
};
const inquilino: UsuarioPublico = {
  id: 2, nombre: 'Ana', email: 'ana@test.com', rol: 'inquilino',
  propietarioId: null, inquilinoId: 8,
};
const propietario: UsuarioPublico = {
  id: 3, nombre: 'Pedro', email: 'pedro@test.com', rol: 'propietario',
  propietarioId: 4, inquilinoId: null,
};

const fila = {
  pago: {
    id: 3,
    contratoId: 5,
    mes: '2026-11',
    montoCentavos: 30000000,
    interesCentavos: 0,
    estado: 'pagado',
    fechaPago: '2026-11-28',
  },
  fechaInicio: '2026-12-01',
  fechaFin: '2027-11-30',
  propiedadNombre: 'Depto Centro',
  propiedadDireccion: 'Calle Falsa 123',
  propietarioId: 4,
  inquilinoNombre: 'Ana Pérez',
  inquilinoDni: '12345678',
  propietarioNombre: 'Pedro Gómez',
};

describe('cabecerasPdf', () => {
  it('devuelve headers de descarga inline y sin caché', () => {
    expect(cabecerasPdf(7)).toEqual({
      'Content-Type': 'application/pdf',
      'Content-Disposition': 'inline; filename="recibo-pago-000007.pdf"',
      'Cache-Control': 'no-store',
    });
  });
});

describe('generarRecibo', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    m.getRecibo.mockResolvedValue(fila);
    m.esInquilinoDelContrato.mockResolvedValue(false);
  });

  it('genera un PDF válido para un admin', async () => {
    const pdf = await generarRecibo(3, admin);

    expect(m.getRecibo).toHaveBeenCalledWith(3);
    expect(pdf).toBeInstanceOf(Uint8Array);
    expect(Buffer.from(pdf.slice(0, 5)).toString()).toBe('%PDF-');
  });

  it('permite al inquilino del contrato', async () => {
    m.esInquilinoDelContrato.mockResolvedValue(true);

    await expect(generarRecibo(3, inquilino)).resolves.toBeInstanceOf(Uint8Array);
    expect(m.esInquilinoDelContrato).toHaveBeenCalledWith(8, 5);
  });

  it('permite al propietario de la propiedad', async () => {
    await expect(generarRecibo(3, propietario)).resolves.toBeInstanceOf(Uint8Array);
    expect(m.esInquilinoDelContrato).not.toHaveBeenCalled();
  });

  it('rechaza a un inquilino de otro contrato con 403', async () => {
    await expect(generarRecibo(3, inquilino)).rejects.toMatchObject({
      status: 403,
      message: 'No tenés permiso para ver este comprobante.',
    });
  });

  it('rechaza a un usuario sin vinculación con 403', async () => {
    await expect(generarRecibo(3, {
      ...admin, rol: 'otro' as UsuarioPublico['rol'], propietarioId: null,
    })).rejects.toMatchObject({ status: 403 });
  });

  it('rechaza un pago no cobrado con 400', async () => {
    m.getRecibo.mockResolvedValue({
      ...fila,
      pago: { ...fila.pago, estado: 'pendiente' },
    });

    await expect(generarRecibo(3, admin)).rejects.toMatchObject({
      status: 400,
      message: 'Este pago todavía no fue cobrado, no se puede generar el comprobante.',
    });
  });

  it('incluye el interés por mora cuando corresponde', async () => {
    m.getRecibo.mockResolvedValue({
      ...fila,
      pago: { ...fila.pago, interesCentavos: 150000 },
    });

    await expect(generarRecibo(3, admin)).resolves.toBeInstanceOf(Uint8Array);
  });
});
