import { describe, expect, it } from 'vitest';
import { cn } from './utils';

describe('cn', () => {
  it('une clases y descarta valores falsos', () => {
    expect(cn('card', false && 'oculto', undefined, 'mt-6')).toBe('card mt-6');
  });

  it('acepta arreglos y objetos', () => {
    expect(cn(['a', 'b'], { c: true, d: false })).toBe('a b c');
  });
});
