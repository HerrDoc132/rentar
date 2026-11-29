import { describe, expect, it } from 'vitest';
import { urlImagenPropiedad } from './imagen';

describe('urlImagenPropiedad', () => {
  it('prefiere la imagen subida y la sirve por el endpoint autorizado', () => {
    expect(urlImagenPropiedad({
      imagenUrl: 'https://abc123.private.blob.vercel-storage.com/prop_1.png',
      imagenSeed: 'casa',
    })).toBe('/api/blob?pathname=prop_1.png');
    expect(urlImagenPropiedad({ imagenUrl: 'https://blob.vercel/x.png', imagenSeed: 'casa' }))
      .toBe('https://blob.vercel/x.png');
  });

  it('usa el seed cuando no hay imagen subida', () => {
    expect(urlImagenPropiedad({ imagenUrl: null, imagenSeed: 'casa centro' }))
      .toBe('https://picsum.photos/seed/casa%20centro/400/250');
  });

  it('devuelve null si no hay ninguna imagen', () => {
    expect(urlImagenPropiedad({ imagenUrl: null, imagenSeed: null })).toBeNull();
  });
});
