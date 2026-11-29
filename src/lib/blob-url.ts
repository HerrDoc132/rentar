const HOST_BLOB_PRIVADO = /^[a-z0-9-]+\.private\.blob\.vercel-storage\.com$/i;

/** Extrae el pathname de una URL del store privado; null si no es una URL válida del mismo. */
export function pathnameBlob(url: string | null | undefined): string | null {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'https:' || !HOST_BLOB_PRIVADO.test(parsed.hostname)) return null;
    const pathname = decodeURIComponent(parsed.pathname).replace(/^\/+/, '');
    return pathname || null;
  } catch {
    return null;
  }
}

/** Convierte la URL privada en la ruta que sirve el archivo con autorización. */
export function urlBlobServida(url: string): string {
  const pathname = pathnameBlob(url);
  return pathname ? `/api/blob?pathname=${encodeURIComponent(pathname)}` : url;
}
