import { beforeEach, describe, expect, it, vi } from 'vitest';

const m = vi.hoisted(() => ({ put: vi.fn(), del: vi.fn() }));

vi.mock('@vercel/blob', () => ({ put: m.put, del: m.del }));
vi.mock('next/server', () => ({
  NextResponse: { json: vi.fn((body: unknown) => body) },
}));

import { borrarImagen, subirArchivo, subirImagen } from './blob';

function archivo(tipo: string, bytes = 10): File {
  return new File([new Uint8Array(bytes)], 'foto', { type: tipo });
}

describe('subirImagen', () => {
  beforeEach(() => {
    m.put.mockReset();
    m.del.mockReset();
    m.put.mockResolvedValue({ url: 'https://blob.vercel-storage.com/prop_1.png' });
    m.del.mockResolvedValue(undefined);
  });

  it('devuelve null si no hay archivo o está vacío', async () => {
    expect(await subirImagen(null)).toBeNull();
    expect(await subirImagen('no es archivo')).toBeNull();
    expect(await subirImagen(archivo('image/png', 0))).toBeNull();
    expect(m.put).not.toHaveBeenCalled();
  });

  it('rechaza formatos que no son imagen', async () => {
    await expect(subirImagen(archivo('application/pdf'))).rejects.toMatchObject({
      status: 400,
      message: 'Formato de imagen no soportado. Usá JPG, PNG, WEBP o GIF.',
    });
    expect(m.put).not.toHaveBeenCalled();
  });

  it('rechaza imágenes de más de 5 MB', async () => {
    await expect(subirImagen(archivo('image/png', 5 * 1024 * 1024 + 1))).rejects.toMatchObject({
      status: 400,
      message: 'La imagen no puede pesar más de 5 MB.',
    });
  });

  it('sube la imagen con nombre único y acceso privado', async () => {
    const url = await subirImagen(archivo('image/jpeg'));

    expect(url).toBe('https://blob.vercel-storage.com/prop_1.png');
    const [nombre, contenido, opciones] = m.put.mock.calls[0];
    expect(nombre).toMatch(/^prop_\d+_\d+\.jpg$/);
    expect(contenido).toBeInstanceOf(File);
    expect(opciones).toEqual({ access: 'private' });
  });
});

describe('borrarImagen', () => {
  beforeEach(() => {
    m.del.mockReset();
    m.del.mockResolvedValue(undefined);
  });

  it('ignora URLs vacías o que no son HTTPS', async () => {
    await borrarImagen(null);
    await borrarImagen(undefined);
    await borrarImagen('http://ejemplo.com/foto.png');
    expect(m.del).not.toHaveBeenCalled();
  });

  it('borra una URL propia de Blob', async () => {
    await borrarImagen('https://blob.vercel-storage.com/prop_1.png');
    expect(m.del).toHaveBeenCalledWith('https://blob.vercel-storage.com/prop_1.png');
  });

  it('ignora errores si la imagen ya no existe', async () => {
    m.del.mockRejectedValueOnce(new Error('404'));
    await expect(borrarImagen('https://blob.vercel-storage.com/prop_1.png')).resolves.toBeUndefined();
  });
});

describe('subirArchivo', () => {
  beforeEach(() => {
    m.put.mockReset();
    m.put.mockResolvedValue({ url: 'https://blob.vercel-storage.com/requisito.pdf' });
  });

  it('sube el papel con el nombre del servidor, sufijo aleatorio y acceso privado', async () => {
    const contenido = archivo('application/pdf');

    expect(await subirArchivo('solicitudes/7/requisito-2.pdf', contenido))
      .toBe('https://blob.vercel-storage.com/requisito.pdf');

    const [nombre, archivoSubido, opciones] = m.put.mock.calls[0];
    expect(nombre).toBe('solicitudes/7/requisito-2.pdf');
    expect(archivoSubido).toBe(contenido);
    expect(opciones).toEqual({ access: 'private', addRandomSuffix: true, contentType: 'application/pdf' });
  });
});
