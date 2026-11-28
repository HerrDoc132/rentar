import { describe, expect, it } from 'vitest';
import { aCentavos, aPesos, fmtMoneda, fmtMonedaDetallada } from './dinero';

describe('dinero', () => {
  it('convierte pesos a centavos sin errores de punto flotante', () => {
    expect(aCentavos(300000)).toBe(30000000);
    expect(aCentavos('1500.50')).toBe(150050);
    expect(aCentavos(0)).toBe(0);
  });

  it('convierte centavos a pesos', () => {
    expect(aPesos(30000000)).toBe(300000);
  });

  it('formatea pesos argentinos sin decimales', () => {
    expect(fmtMoneda(30000000)).toBe('$ 300.000');
    expect(fmtMoneda(0)).toBe('$ 0');
  });

  it('formatea pesos argentinos con dos decimales', () => {
    expect(fmtMonedaDetallada(30000050)).toBe('$ 300.000,50');
  });
});
