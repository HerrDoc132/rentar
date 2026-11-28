interface Props {
  pagoId: number;
  pagado: boolean;
}

/** Enlace reutilizable al PDF generado en memoria por /api/pagos/:id/recibo. */
export function ReciboLink({ pagoId, pagado }: Props) {
  if (!pagado) return <span className="text-slate-400">—</span>;

  return (
    <a
      href={`/api/pagos/${pagoId}/recibo`}
      target="_blank"
      rel="noopener noreferrer"
      className="text-verde hover:underline"
    >
      PDF
    </a>
  );
}
