import { createHash } from 'node:crypto';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const m = vi.hoisted(() => {
  const limit = vi.fn(async () => [] as unknown[]);
  const whereSelect = vi.fn(() => chain);
  const chain = {
    from: vi.fn(() => chain),
    innerJoin: vi.fn(() => chain),
    where: whereSelect,
    limit,
  };
  const valuesInsert = vi.fn(async (valores: Record<string, unknown>) => { void valores; });
  const insert = vi.fn(() => ({ values: valuesInsert }));
  const whereUpdate = vi.fn(async () => undefined);
  const update = vi.fn(() => ({ set: vi.fn(() => ({ where: whereUpdate })) }));
  const whereDelete = vi.fn(async () => undefined);
  const del = vi.fn(() => ({ where: whereDelete }));
  return {
    limit, chain, valuesInsert, insert, whereUpdate, update, whereDelete, del,
    select: vi.fn(() => chain),
    hash: vi.fn(async () => 'hash-bcrypt'),
    enviarCorreo: vi.fn(async (correo: { para: string; asunto: string; html: string }) => { void correo; }),
    registrarAuditoria: vi.fn(async () => undefined),
  };
});

vi.mock('@/db/client', () => ({
  db: { select: m.select, insert: m.insert, update: m.update, delete: m.del },
}));
vi.mock('bcryptjs', () => ({ hash: m.hash }));
vi.mock('@/lib/email', () => ({ enviarCorreo: m.enviarCorreo }));
vi.mock('@/lib/auditoria', () => ({ registrarAuditoria: m.registrarAuditoria }));

import { solicitarRecuperacion, restablecerPassword } from './password-reset-service';

const usuarioFila = {
  id: 7,
  email: 'ana@test.com',
  nombre: 'Ana',
};

const tokenFila = {
  id: 3,
  usuarioId: 7,
  tokenHash: 'hash-del-token',
  expiraEn: new Date(Date.now() + 60_000),
  usadoEn: null,
  email: 'ana@test.com',
};

describe('services/password-reset-service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    m.limit.mockResolvedValue([usuarioFila]);
    m.hash.mockResolvedValue('hash-bcrypt');
  });

  it('solicitarRecuperacion guarda solo el hash y envía el link con el token sin revelar la cuenta', async () => {
    await solicitarRecuperacion('ANA@test.com');

    const valores = m.valuesInsert.mock.calls[0][0];
    const correo = m.enviarCorreo.mock.calls[0][0];
    const tokenDelLink = correo.html.split('token=')[1].split('"')[0];

    expect(valores).toMatchObject({ usuarioId: 7 });
    expect(valores).not.toHaveProperty('token');
    expect(valores.tokenHash).toBe(createHash('sha256').update(tokenDelLink).digest('hex'));
    const expiraEn = valores.expiraEn as Date;
    expect(expiraEn.getTime()).toBeGreaterThan(Date.now() + 3_500_000);
    expect(expiraEn.getTime()).toBeLessThan(Date.now() + 3_650_000);
    expect(correo.para).toBe('ana@test.com');
    expect(correo.html).toContain('/restablecer-contraseña?token=');
    expect(correo.html).toContain(tokenDelLink);
    expect(correo.html).not.toContain(valores.tokenHash);
  });

  it('solicitarRecuperacion responde igual y no envía correo si el email no existe', async () => {
    m.limit.mockResolvedValue([]);

    await expect(solicitarRecuperacion('nadie@test.com')).resolves.toBeUndefined();

    expect(m.insert).not.toHaveBeenCalled();
    expect(m.enviarCorreo).not.toHaveBeenCalled();
  });

  it('restablecerPassword valida longitud antes de tocar la base', async () => {
    await expect(restablecerPassword('token', '12345')).rejects.toMatchObject({ status: 400 });
    expect(m.select).not.toHaveBeenCalled();
  });

  it('restablecerPassword rechaza tokens usados, vencidos o inexistentes', async () => {
    m.limit.mockResolvedValueOnce([]);
    await expect(restablecerPassword('token', 'nueva-clave')).rejects.toMatchObject({ status: 400 });

    m.limit.mockResolvedValueOnce([{ ...tokenFila, usadoEn: new Date() }]);
    await expect(restablecerPassword('token', 'nueva-clave')).rejects.toMatchObject({ status: 400 });

    m.limit.mockResolvedValueOnce([{ ...tokenFila, expiraEn: new Date(Date.now() - 1000) }]);
    await expect(restablecerPassword('token', 'nueva-clave')).rejects.toMatchObject({ status: 400 });
  });

  it('restablecerPassword hashea a cost 10, revoca sesiones y marca el token como usado', async () => {
    m.limit.mockResolvedValue([tokenFila]);

    expect(await restablecerPassword('token-crudo', 'nueva-clave')).toEqual({ usuarioId: 7 });

    expect(m.hash).toHaveBeenCalledWith('nueva-clave', 10);
    expect(m.whereUpdate).toHaveBeenCalled();
    expect(m.whereDelete).toHaveBeenCalled();
    expect(m.registrarAuditoria).toHaveBeenCalledWith(
      'ana@test.com',
      expect.stringContaining('Restableció su contraseña'),
    );
  });
});
