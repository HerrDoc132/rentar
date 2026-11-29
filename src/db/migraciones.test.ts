import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const raiz = process.cwd();
const esquema = readFileSync(path.join(raiz, 'src/db/schema.ts'), 'utf8');
const migracion = readFileSync(path.join(raiz, 'migrations/0002_complex_kabuki.sql'), 'utf8');

describe('alineación de esquema y migraciones', () => {
  it('aprobada_en no tiene valor por defecto en el esquema', () => {
    expect(esquema).toMatch(/aprobadaEn:\s*timestamp\('aprobada_en'\),/);
  });

  it('la migración 0002 no le agrega DEFAULT a aprobada_en', () => {
    expect(migracion).toMatch(/ALTER TABLE `solicitudes` ADD `aprobada_en` integer;/);
    expect(migracion).not.toMatch(/ADD `aprobada_en`[^;]*DEFAULT/);
  });
});
