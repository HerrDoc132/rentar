import { beforeEach, describe, expect, it, vi } from 'vitest';

const m = vi.hoisted(() => {
  const fila = { id: 1, nombre: 'Entidad' };
  const awaitable = {
    then: (onF: (v: unknown) => unknown, onR?: (e: unknown) => unknown) =>
      Promise.resolve(undefined).then(onF, onR),
    returning: vi.fn(async () => [fila]),
  };
  const selectCadena = {
    from: vi.fn(() => selectCadena),
    where: vi.fn(() => selectCadena),
    limit: vi.fn(async () => [fila] as unknown[]),
  };
  const insertCadena = { values: vi.fn(() => ({ returning: async () => [fila] })) };
  const updateCadena = {
    set: vi.fn(() => ({ ...awaitable, where: vi.fn(() => awaitable) })),
  };
  const deleteCadena = { where: vi.fn(async () => undefined) };
  return {
    selectCadena,
    select: vi.fn(() => selectCadena),
    insert: vi.fn(() => insertCadena),
    update: vi.fn(() => updateCadena),
    delete: vi.fn(() => deleteCadena),
    registrarAuditoria: vi.fn(async () => undefined),
  };
});

vi.mock('@/db/client', () => ({
  db: { select: m.select, insert: m.insert, update: m.update, delete: m.delete },
}));
vi.mock('@/lib/auditoria', () => ({ registrarAuditoria: m.registrarAuditoria }));
vi.mock('next/server', () => ({ NextResponse: { json: vi.fn((body: unknown) => body) } }));

import { cobrar } from './pagos-service';
import {
  crear as crearPropietario, actualizar as actualizarPropietario, eliminar as eliminarPropietario,
} from './propietarios-service';
import {
  crear as crearInquilino, actualizar as actualizarInquilino, eliminar as eliminarInquilino,
} from './inquilinos-service';
import { eliminar as eliminarUsuario } from './usuarios-service';
import { actualizarEstado } from './solicitudes-service';
import { marcarLeida, marcarTodasLeidas } from './alertas-service';

describe('auditoría de mutaciones administrativas', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    m.selectCadena.limit.mockReset().mockResolvedValue([{ id: 1, nombre: 'Ana' }]);
  });

  it('registra el cobro de un pago', async () => {
    await cobrar(1, 'Admin');
    expect(m.registrarAuditoria).toHaveBeenCalledWith('Admin', expect.stringContaining('Cobr'));
  });

  it('registra alta, edición y baja de propietarios', async () => {
    await crearPropietario({ nombre: 'P', dni: '123' }, 'Admin');
    await actualizarPropietario(1, { nombre: 'P', dni: '123' }, 'Admin');
    await eliminarPropietario(1, 'Admin');
    expect(m.registrarAuditoria).toHaveBeenCalledTimes(3);
  });

  it('registra alta, edición y baja de inquilinos', async () => {
    await crearInquilino({ nombre: 'I', dni: '456' }, 'Admin');
    await actualizarInquilino(1, { nombre: 'I', dni: '456' }, 'Admin');
    await eliminarInquilino(1, 'Admin');
    expect(m.registrarAuditoria).toHaveBeenCalledTimes(3);
  });

  it('rechaza borrar un usuario inexistente y registra el borrado', async () => {
    m.selectCadena.limit.mockResolvedValueOnce([]);
    await expect(eliminarUsuario(9, 'Admin')).rejects.toMatchObject({ status: 404 });
    await eliminarUsuario(2, 'Admin');
    expect(m.registrarAuditoria).toHaveBeenCalledWith('Admin', expect.stringContaining('Ana'));
  });

  it('registra el cambio de estado de una solicitud y las alertas leídas', async () => {
    await actualizarEstado(5, 'cerrada', 'Admin');
    await marcarLeida(7, 'Admin');
    await marcarTodasLeidas('Admin');
    expect(m.registrarAuditoria).toHaveBeenCalledTimes(3);
  });
});
