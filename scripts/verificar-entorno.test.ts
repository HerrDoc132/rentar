import { afterEach, describe, expect, it } from 'vitest';
import { verificarEntorno } from './verificar-entorno';

const original = { ...process.env };

afterEach(() => {
  process.env = { ...original };
});

describe('verificar-entorno', () => {
  it('exige APP_URL cuando la base es real', () => {
    process.env.TURSO_DATABASE_URL = 'libsql://db.turso.io';
    delete process.env.APP_URL;

    expect(verificarEntorno().errores).toEqual(expect.arrayContaining([
      expect.stringContaining('APP_URL'),
    ]));
  });

  it('acepta APP_URL configurada', () => {
    process.env.TURSO_DATABASE_URL = 'libsql://db.turso.io';
    process.env.APP_URL = 'https://rentar.example.com';

    expect(verificarEntorno().errores).not.toEqual(expect.arrayContaining([
      expect.stringContaining('APP_URL'),
    ]));
  });
});
