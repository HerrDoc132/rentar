/**
 * Verifica las variables de entorno necesarias para desplegar RentAr.
 * NUNCA imprime los valores: solo el nombre de la variable y el resultado.
 *
 * Uso: npm run env:check
 * En local carga .env.local si existe; en Vercel las variables ya vienen inyectadas.
 * Si no hay TURSO_DATABASE_URL, se asume el fallback file:./local.db de src/db/client.ts.
 */
import { existsSync } from 'node:fs';

export interface ResultadoEntorno {
  errores: string[];
  avisos: string[];
  esReal: boolean;
}

export function verificarEntorno(): ResultadoEntorno {
  const url = process.env.TURSO_DATABASE_URL || 'file:./local.db';
  const token = process.env.TURSO_AUTH_TOKEN ?? '';
  const blob = process.env.BLOB_READ_WRITE_TOKEN ?? '';
  const resend = process.env.RESEND_API_KEY ?? '';
  const emailFrom = process.env.EMAIL_FROM ?? '';
  const appUrl = process.env.APP_URL ?? '';
  const esReal = url.startsWith('libsql://');

  const errores: string[] = [];
  const avisos: string[] = [];

  if (!esReal && !url.startsWith('file:')) {
    errores.push('TURSO_DATABASE_URL debe empezar con libsql:// o file:');
  }
  if (esReal && token.trim() === '') errores.push('TURSO_AUTH_TOKEN no está definida');
  if (esReal && token.trim() === 'dummy') errores.push('TURSO_AUTH_TOKEN sigue siendo el placeholder "dummy"');
  if (esReal && blob.trim() === '') errores.push('BLOB_READ_WRITE_TOKEN no está definida');
  if (!esReal && blob.trim() === '') {
    avisos.push('BLOB_READ_WRITE_TOKEN vacía: la subida de imágenes no funcionará en local');
  }
  if (esReal && resend.trim() === '') errores.push('RESEND_API_KEY no está definida');
  if (esReal && emailFrom.trim() === '') {
    errores.push('EMAIL_FROM no está definida (debe usar un dominio verificado en Resend)');
  }
  if (!esReal && resend.trim() === '') {
    avisos.push('RESEND_API_KEY vacía: el recupero de contraseña no enviará correos en local');
  }
  if (esReal && appUrl.trim() === '') errores.push('APP_URL no está definida');

  return { errores, avisos, esReal };
}

function main() {
  if (existsSync('.env.local')) process.loadEnvFile('.env.local');
  const { errores, avisos, esReal } = verificarEntorno();
  const urlDefinida = !!process.env.TURSO_DATABASE_URL;
  const token = process.env.TURSO_AUTH_TOKEN ?? '';
  const blob = process.env.BLOB_READ_WRITE_TOKEN ?? '';
  const resend = process.env.RESEND_API_KEY ?? '';
  const emailFrom = process.env.EMAIL_FROM ?? '';
  const appUrl = process.env.APP_URL ?? '';

  console.log(`Entorno detectado: ${esReal ? 'Turso remoto (producción)' : 'SQLite local (desarrollo)'}`);
  const estado = (nombre: string, definida: boolean, requerida: boolean) => {
    const marca = definida ? '✓' : requerida ? '✗' : '·';
    const texto = definida ? 'definida' : requerida ? 'falta' : 'no requerida en local';
    console.log(`  ${marca} ${nombre}: ${texto}`);
  };

  if (urlDefinida) console.log('  ✓ TURSO_DATABASE_URL: definida');
  else console.log('  · TURSO_DATABASE_URL: usa fallback file:./local.db');
  estado('TURSO_AUTH_TOKEN', token.trim() !== '', esReal);
  estado('BLOB_READ_WRITE_TOKEN', blob.trim() !== '', esReal);
  estado('RESEND_API_KEY', resend.trim() !== '', esReal);
  estado('EMAIL_FROM', emailFrom.trim() !== '', esReal);
  estado('APP_URL', appUrl.trim() !== '', esReal);

  for (const aviso of avisos) console.log(`Aviso: ${aviso}`);
  if (errores.length > 0) {
    console.error('No se puede desplegar:');
    for (const error of errores) console.error(`  - ${error}`);
    process.exit(1);
  }
  console.log('OK: el entorno tiene las variables mínimas. No se mostraron valores.');
}

if (process.argv[1]?.endsWith('verificar-entorno.ts')) main();
