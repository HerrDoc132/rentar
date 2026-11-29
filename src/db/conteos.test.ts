import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const raiz = process.cwd();

function listarArchivos(directorio: string): string[] {
  return readdirSync(directorio, { withFileTypes: true }).flatMap((entrada) => {
    const ruta = path.join(directorio, entrada.name);
    return entrada.isDirectory() ? listarArchivos(ruta) : [ruta];
  });
}

const esquema = readFileSync(path.join(raiz, 'src/db/schema.ts'), 'utf8');
const tablas = [...esquema.matchAll(/sqliteTable\('([^']+)'/g)].length;
const rutas = listarArchivos(path.join(raiz, 'src/app/api'))
  .filter((archivo) => archivo.endsWith('route.ts'));
const endpoints = rutas.reduce((total, ruta) => {
  const codigo = readFileSync(ruta, 'utf8');
  return total
    + [...codigo.matchAll(/export async function (GET|POST|PUT|PATCH|DELETE)\b/g)].length;
}, 0);
const readme = readFileSync(path.join(raiz, 'README.md'), 'utf8');

describe('conteos documentados', () => {
  it('README declara la cantidad real de tablas', () => {
    expect(tablas).toBeGreaterThan(11);
    expect(readme).toContain(`${tablas} tablas`);
  });

  it('README declara la cantidad real de endpoints', () => {
    expect(endpoints).toBeGreaterThan(0);
    expect(readme).toContain(`${endpoints} endpoints`);
  });
});
