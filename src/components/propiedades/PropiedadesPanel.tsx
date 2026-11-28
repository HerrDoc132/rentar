'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  eliminar, listar, limpiarError,
  type FiltrosPropiedades as Filtros, type PropiedadItem,
} from '@/features/propiedades/propiedadesSlice';
import { useAppDispatch } from '@/hooks/redux';
import { fmtMoneda } from '@/lib/dinero';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { FiltrosPropiedades } from './FiltrosPropiedades';
import { Paginador } from './Paginador';
import { PropiedadForm } from './PropiedadForm';

interface Props {
  iniciales: PropiedadItem[];
  total: number;
  page: number;
  totalPages: number;
  esAdmin: boolean;
}

export function PropiedadesPanel({
  iniciales, total, page, totalPages, esAdmin,
}: Props) {
  const dispatch = useAppDispatch();
  const [filtros, setFiltros] = useState<Filtros>({});
  const [filas, setFilas] = useState(iniciales);
  const [cantidad, setCantidad] = useState(total);
  const [pagina, setPagina] = useState(page);
  const [paginas, setPaginas] = useState(totalPages);
  const [error, setError] = useState<string | null>(null);
  const [formAbierto, setFormAbierto] = useState(false);
  const [editando, setEditando] = useState<PropiedadItem | undefined>();

  async function recargar(nuevosFiltros: Filtros, nuevaPagina: number) {
    try {
      const datos = await dispatch(listar({ ...nuevosFiltros, page: nuevaPagina, limit: 12 })).unwrap();
      setFilas(datos.propiedades);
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

  function abrirNueva() {
    setEditando(undefined);
    setFormAbierto(true);
  }

  function abrirEdicion(propiedad: PropiedadItem) {
    setEditando(propiedad);
    setFormAbierto(true);
  }

  async function borrar(propiedad: PropiedadItem) {
    if (!window.confirm(`¿Eliminar la propiedad "${propiedad.nombre}"?`)) return;
    setError(null);
    dispatch(limpiarError());
    try {
      await dispatch(eliminar(propiedad.id)).unwrap();
      setFilas((anteriores) => anteriores.filter((p) => p.id !== propiedad.id));
      setCantidad((anterior) => Math.max(0, anterior - 1));
    } catch (e) {
      setError(String(e));
    }
  }

  return (
    <>
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Propiedades</h1>
          <p className="mt-1 text-sm text-slate-500">
            {esAdmin ? 'Todas las propiedades.' : 'Propiedades según tu perfil.'} {cantidad} en total.
          </p>
        </div>
        {esAdmin && <Button onClick={abrirNueva}>Nueva propiedad</Button>}
      </div>

      <FiltrosPropiedades valores={filtros} onChange={aplicarFiltros} />
      {error && <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}

      <div className="card mt-6 overflow-x-auto">
        <table>
          <thead>
            <tr>
              <th>Nombre</th><th>Dirección</th><th>Tipo</th><th>Precio</th>
              <th>Estado</th><th>Propietario</th><th></th>
            </tr>
          </thead>
          <tbody>
            {filas.map((p) => (
              <tr key={p.id}>
                <td className="font-medium">{p.nombre}</td>
                <td>{p.direccion}</td>
                <td>{p.tipo}</td>
                <td>{fmtMoneda(p.precioCentavos)}</td>
                <td><span className="badge bg-slate-100">{p.estado}</span></td>
                <td>{p.propietarioNombre}</td>
                <td className="space-x-3">
                  <Link href={`/propiedades/${p.id}`} className="text-verde hover:underline">Ver</Link>
                  {esAdmin && <Button variant="link" size="xs" onClick={() => abrirEdicion(p)}>Editar</Button>}
                  {esAdmin && <Button variant="link" size="xs" onClick={() => void borrar(p)}>Eliminar</Button>}
                </td>
              </tr>
            ))}
            {filas.length === 0 && (
              <tr><td colSpan={7} className="py-6 text-center text-slate-500">Sin propiedades.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {paginas > 1 && <Paginador page={pagina} totalPages={paginas} onPage={(n) => void recargar(filtros, n)} />}

      <Dialog open={formAbierto} onOpenChange={setFormAbierto}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editando ? 'Editar propiedad' : 'Nueva propiedad'}</DialogTitle>
          </DialogHeader>
          <PropiedadForm
            key={editando?.id ?? 'nueva'}
            propiedad={editando}
            onGuardado={() => {
              setFormAbierto(false);
              void recargar(filtros, pagina);
            }}
          />
        </DialogContent>
      </Dialog>
    </>
  );
}
