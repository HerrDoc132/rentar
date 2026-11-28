import { beforeEach, describe, expect, it, vi } from 'vitest';

const m = vi.hoisted(() => {
  const cadena = {
    from: vi.fn(() => cadena),
    where: vi.fn(() => cadena),
    limit: vi.fn(async () => [] as unknown[]),
  };
  const usar = (...valores: unknown[]) => void valores;
  return {
    cadena,
    select: vi.fn((campos?: unknown) => { usar(campos); return cadena; }),
    update: vi.fn((tabla: unknown) => {
      usar(tabla);
      return { set: vi.fn((valores: unknown) => {
        usar(valores);
        return { where: vi.fn(async () => undefined) };
      }) };
    }),
    compare: vi.fn(async (password: string, hash: string) => { usar(password, hash); return true; }),
    crearSesion: vi.fn(async (id: number) => { usar(id); return 'token-de-sesion'; }),
    datosPublicos: vi.fn((usuario: unknown) => {
      usar(usuario);
      return { id: 7, email: 'ana@test.com', rol: 'inquilino' };
    }),
  };
});

vi.mock('@/db/client', () => ({ db: { select: m.select, update: m.update } }));
vi.mock('bcryptjs', () => ({ default: { compare: m.compare, hash: vi.fn() } }));
vi.mock('@/lib/auth', () => ({ crearSesion: m.crearSesion, datosPublicos: m.datosPublicos }));
vi.mock('@/lib/auditoria', () => ({ registrarAuditoria: vi.fn() }));

import { login } from './auth-service';

const usuario = {
  id: 7,
  email: 'ana@test.com',
  passwordHash: 'hash-bcrypt',
  activo: true,
};

describe('services/auth-service.login', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    m.compare.mockResolvedValue(true);
    m.cadena.limit.mockReset();
  });

  it('bloquea el login mientras haya un token de activación vigente', async () => {
    m.cadena.limit
      .mockResolvedValueOnce([usuario])
      .mockResolvedValueOnce([{ id: 3 }]);

    await expect(login({ email: 'ana@test.com', password: 'temporal' }))
      .rejects.toMatchObject({ status: 401, message: 'Debés cambiar tu contraseña temporal antes de ingresar.' });
    expect(m.compare).not.toHaveBeenCalled();
  });

  it('permite el login con un token de recuperación vigente (SCRUM-19)', async () => {
    m.cadena.limit
      .mockResolvedValueOnce([usuario])
      .mockResolvedValueOnce([]);

    const resultado = await login({ email: 'ana@test.com', password: 'clave' });

    expect(resultado).toMatchObject({ token: 'token-de-sesion', usuario: { id: 7 } });
    expect(m.compare).toHaveBeenCalledWith('clave', 'hash-bcrypt');
    expect(m.crearSesion).toHaveBeenCalledWith(7);
  });
});
