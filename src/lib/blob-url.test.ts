import { describe, expect, it } from 'vitest';
import { pathnameBlob, urlBlobServida } from './blob-url';

describe('pathnameBlob', () => {
  it('extrae el pathname de una URL de Blob privado', () => {
    expect(pathnameBlob('https://abc123.private.blob.vercel-storage.com/solicitudes/7/dni.pdf'))
      .toBe('solicitudes/7/dni.pdf');
  });

  it('decodifica el pathname', () => {
    expect(pathnameBlob('https://abc123.private.blob.vercel-storage.com/prop_1%20casa.png'))
      .toBe('prop_1 casa.png');
  });

  it('devuelve null para URLs que no son del store privado', () => {
    expect(pathnameBlob('https://abc123.public.blob.vercel-storage.com/prop_1.png')).toBeNull();
    expect(pathnameBlob('https://ejemplo.com/prop_1.png')).toBeNull();
    expect(pathnameBlob('http://abc123.private.blob.vercel-storage.com/prop_1.png')).toBeNull();
    expect(pathnameBlob(null)).toBeNull();
    expect(pathnameBlob('no es una url')).toBeNull();
  });
});

describe('urlBlobServida', () => {
  it('convierte una URL privada en la ruta del endpoint autorizado', () => {
    expect(urlBlobServida('https://abc123.private.blob.vercel-storage.com/solicitudes/7/dni.pdf'))
      .toBe('/api/blob?pathname=solicitudes%2F7%2Fdni.pdf');
  });

  it('deja pasar URLs que no son del store privado', () => {
    expect(urlBlobServida('https://picsum.photos/seed/casa/400/250'))
      .toBe('https://picsum.photos/seed/casa/400/250');
  });
});
