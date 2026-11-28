'use client';

import { useState } from 'react';
import {
  listar, type FiltrosPropiedades as Filtros, type PropiedadItem,
} from '@/features/propiedades/propiedadesSlice';
import { useAppDispatch } from '@/hooks/redux';
import { FiltrosPropiedades } from './FiltrosPropiedades';
import { Paginador } from './Paginador';
import { PropiedadesGrid } from './PropiedadesGrid';

interface Props {
  iniciales: PropiedadItem[];
  total: number;
  page: number;
  totalPages: number;
}

export function CatalogoPropiedades({ iniciales, total, page, totalPages }: Props) {
  const dispatch = useAppDispatch();
  const [filtros, setFiltros] = useState<Filtros>({});
  const [propiedades, setPropiedades] = useState(iniciales);
  const [cantidad, setCantidad] = useState(total);
  const [pagina, setPagina] = useState(page);
  const [paginas, setPaginas] = useState(totalPages);
  const [error, setError] = useState<string | null>(null);

  async function recargar(nuevosFiltros: Filtros, nuevaPagina: number) {
    try {
      const datos = await dispatch(listar({ ...nuevosFiltros, page: nuevaPagina, limit: 12 })).unwrap();
      setPropiedades(datos.propiedades);
      setCantidad(datos.total);
      setPagina(datos.page);
      setPaginas(datos.totalPages);
      setError(null);
    } catch (e) {
      setError(String(e));
    }
  }

  function aplicarFiltros(nuevosFiltros: Filtros) {
    setFiltros(nuevosFiltros);
    void recargar(nuevosFiltros, 1);
  }

  function cambiarPagina(nuevaPagina: number) {
    setPagina(nuevaPagina);
    void recargar(filtros, nuevaPagina);
  }

  return (
    <>
      <FiltrosPropiedades valores={filtros} onChange={aplicarFiltros} />
      {error && <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      <p className="mt-6 text-sm text-slate-600">{cantidad} propiedades disponibles</p>
      <PropiedadesGrid propiedades={propiedades} />
      {paginas > 1 && <Paginador page={pagina} totalPages={paginas} onPage={cambiarPagina} />}
    </>
  );
}
