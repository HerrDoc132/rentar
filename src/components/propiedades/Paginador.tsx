'use client';

import { Button } from '@/components/ui/button';

interface Props {
  page: number;
  totalPages: number;
  onPage: (pagina: number) => void;
}

export function Paginador({ page, totalPages, onPage }: Props) {
  return (
    <div className="mt-6 flex items-center justify-center gap-4">
      <Button
        type="button"
        variant="outline"
        disabled={page <= 1}
        onClick={() => onPage(page - 1)}
      >
        Anterior
      </Button>
      <span className="text-sm text-slate-600">{`Página ${page} de ${totalPages}`}</span>
      <Button
        type="button"
        variant="outline"
        disabled={page >= totalPages}
        onClick={() => onPage(page + 1)}
      >
        Siguiente
      </Button>
    </div>
  );
}
