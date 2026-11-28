import { describe, expect, it, vi } from 'vitest';

const m = vi.hoisted(() => ({ values: vi.fn(async () => undefined) }));

vi.mock('@/db/client', () => ({ db: { insert: vi.fn(() => ({ values: m.values })) } }));

import { registrarAuditoria } from './auditoria';

describe('registrarAuditoria', () => {
  it('registra usuario y acción sin depender de secretos', async () => {
    await registrarAuditoria('admin@test.com', 'Aprobó la solicitud #7');

    expect(m.values).toHaveBeenCalledWith({
      usuario: 'admin@test.com',
      accion: 'Aprobó la solicitud #7',
    });
  });
});
