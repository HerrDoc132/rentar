const formateador = new Intl.DateTimeFormat('es-AR', {
  timeZone: 'America/Argentina/Buenos_Aires',
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
});

/**
 * Texto de fecha armado con `formatToParts` y zona horaria explícita.
 * Es idéntico en el servidor y en el navegador: evita el error de hidratación
 * que produce `Date.prototype.toLocaleString()` cuando cambia el timezone.
 */
export function formatearFechaHora(iso: string | Date | null | undefined): string {
  if (!iso) return '—';
  const fecha = typeof iso === 'string' ? new Date(iso) : iso;
  if (Number.isNaN(fecha.getTime())) return '—';

  const partes = formateador.formatToParts(fecha);
  const valor = (tipo: string) => partes.find((p) => p.type === tipo)?.value ?? '';
  return `${valor('day')}/${valor('month')}/${valor('year')} `
    + `${valor('hour')}:${valor('minute')}:${valor('second')}`;
}
