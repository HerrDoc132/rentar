interface ImagenPropiedad {
  imagenUrl?: string | null;
  imagenSeed?: string | null;
}

/** Imagen subida, o fallback determinístico por seed (specs: módulo de propiedades). */
export function urlImagenPropiedad(p: ImagenPropiedad): string | null {
  if (p.imagenUrl) return p.imagenUrl;
  if (p.imagenSeed) return `https://picsum.photos/seed/${encodeURIComponent(p.imagenSeed)}/400/250`;
  return null;
}
