import { describe, expect, it } from 'vitest';
import { idPositivo } from './validacion';

describe('lib/validacion', () => {
  it('acepta ids enteros positivos', () => {
    expect(idPositivo('7')).toBe(7);
  });

  it.each(['abc', '0', '-1', '1.5', '', 'Infinity'])(
    'rechaza el id %s con 400',
    (valor) => {
      expect(() => idPositivo(valor)).toThrow(expect.objectContaining({ status: 400 }));
    },
  );
});
