import { describe, expect, it } from 'vitest';
import { formatearFechaHora } from './fechas';

describe('formatearFechaHora', () => {
  const iso = '2026-11-28T12:00:00.000Z';
  const esperado = '28/11/2026 09:00:00'; // America/Argentina/Buenos_Aires

  it('muestra la fecha en hora argentina con zona horaria explícita', () => {
    expect(formatearFechaHora(iso)).toBe(esperado);
  });

  it('da el mismo texto aunque cambie el TZ del proceso (regresión error #418)', () => {
    const tzOriginal = process.env.TZ;
    try {
      process.env.TZ = 'UTC';
      expect(formatearFechaHora(iso)).toBe(esperado);
      process.env.TZ = 'Asia/Tokyo';
      expect(formatearFechaHora(iso)).toBe(esperado);
      process.env.TZ = 'America/Los_Angeles';
      expect(formatearFechaHora(iso)).toBe(esperado);
    } finally {
      if (tzOriginal === undefined) delete process.env.TZ;
      else process.env.TZ = tzOriginal;
    }
  });

  it('acepta objetos Date', () => {
    expect(formatearFechaHora(new Date(iso))).toBe(esperado);
  });

  it.each([null, undefined, '', 'no-es-una-fecha'])('devuelve "—" para %s', (valor) => {
    expect(formatearFechaHora(valor)).toBe('—');
  });
});
