'use client';

import { useState } from 'react';
import { useAppDispatch, useAppSelector } from '@/hooks/redux';
import {
  aprobar, borrarRequisito, cargarRequisitos, crearRequisito, limpiarError,
  subirDocumento, verificarRequisito,
  type CatalogoItem, type RequisitoItem, type SolicitudItem,
} from '@/features/solicitudes/solicitudesSlice';
import { formatearFechaHora } from '@/lib/fechas';
import { urlBlobServida } from '@/lib/blob-url';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger,
} from '@/components/ui/dialog';

interface Props {
  solicitud: SolicitudItem;
  requisitos: RequisitoItem[];
  catalogo?: CatalogoItem[];
  label?: string;
  onActualizado?: () => void;
  onCerrar?: () => void;
  /** Control externo del panel (el botón vive en la fila de la tabla). */
  open?: boolean;
  onOpenChange?: (abierto: boolean) => void;
  trigger?: boolean;
}

const money = (centavos: number | null) =>
  centavos === null ? '—' : new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS' }).format(centavos / 100);

export function RequisitosModal({
  solicitud, requisitos, catalogo = [], label = 'Requisitos', onActualizado, onCerrar,
  open: openProp, onOpenChange, trigger = true,
}: Props) {
  const dispatch = useAppDispatch();
  const errorSlice = useAppSelector((state) => state.solicitudes.error);
  const [openLocal, setOpenLocal] = useState(false);
  const abierto = openProp ?? openLocal;
  const [error, setError] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [catalogoId, setCatalogoId] = useState('');

  function cambiarApertura(siguiente: boolean) {
    setOpenLocal(siguiente);
    onOpenChange?.(siguiente);
  }

  async function ejecutar(accion: () => Promise<unknown>, recargar = true): Promise<boolean> {
    setError(null);
    setOcupado(true);
    dispatch(limpiarError());
    try {
      await accion();
      if (recargar) {
        await dispatch(cargarRequisitos(solicitud.id)).unwrap();
        onActualizado?.();
      }
      return true;
    } catch (e) {
      setError(String(e));
      return false;
    } finally {
      setOcupado(false);
    }
  }

  function alternar(requisito: RequisitoItem, verificado: boolean) {
    void ejecutar(() => dispatch(verificarRequisito({
      id: solicitud.id, requisitoId: requisito.id, verificado,
    })).unwrap());
  }

  function agregar() {
    const item = catalogo.find((c) => c.id === Number(catalogoId));
    if (!item) return;
    void ejecutar(() => dispatch(crearRequisito({
      id: solicitud.id,
      dto: {
        catalogoId: item.id,
        tipo: item.tipo,
        descripcion: item.descripcion,
        montoCentavos: item.montoCentavos,
      },
    })).unwrap());
    setCatalogoId('');
  }

  function confirmarAprobacion() {
    void ejecutar(() => dispatch(aprobar(solicitud.id)).unwrap(), false).then((ok) => {
      if (ok) {
        onActualizado?.();
        onCerrar?.();
        cambiarApertura(false);
      }
    });
  }

  const puedeAprobar = !!solicitud.visitanteEmail && solicitud.estado !== 'aprobada';

  return (
    <Dialog open={abierto} onOpenChange={cambiarApertura}>
      {trigger && (
        <DialogTrigger asChild>
          <Button type="button" variant="outline" size="sm" aria-label={label}>{label}</Button>
        </DialogTrigger>
      )}
      <DialogContent className="max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{`Requisitos de la solicitud #${solicitud.id}`}</DialogTitle>
          <DialogDescription>
            Verificá los pagos y documentos antes de aprobar. Los papeles se suben a Vercel Blob.
          </DialogDescription>
        </DialogHeader>

        {(error || errorSlice) && (
          <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
            {error ?? errorSlice}
          </p>
        )}

        {requisitos.length === 0 ? (
          <p className="py-4 text-sm text-slate-500">Sin requisitos todavía.</p>
        ) : (
          <ul className="mt-4 space-y-2">
            {requisitos.map((requisito) => (
              <li key={requisito.id} className="flex items-center gap-3 rounded-lg border p-3">
                <Checkbox
                  id={`requisito-${requisito.id}`}
                  checked={requisito.verificado}
                  disabled={ocupado}
                  onCheckedChange={(valor) => alternar(requisito, valor === true)}
                  aria-label={`Verificar ${requisito.descripcion}`}
                />
                <Label htmlFor={`requisito-${requisito.id}`} className="flex-1">
                  <span className="font-normal text-slate-500">{requisito.tipo}:</span>{' '}
                  <span>{requisito.descripcion}</span>
                  {requisito.verificado && (
                    <span className="block text-xs text-green-700">
                      {`Verificado por ${requisito.verificadoPor ?? '—'} el ${formatearFechaHora(requisito.verificadoEn)}`}
                    </span>
                  )}
                </Label>
                <span className="text-xs text-slate-500">{money(requisito.montoCentavos)}</span>
                {requisito.blobUrl && (
                  <a href={urlBlobServida(requisito.blobUrl)} target="_blank" rel="noreferrer" className="text-xs text-verde underline">
                    Ver papel
                  </a>
                )}
                <Input
                  type="file"
                  aria-label={`Subir ${requisito.descripcion}`}
                  className="w-40 text-xs"
                  disabled={ocupado}
                  onChange={(e) => {
                    const archivo = e.target.files?.[0];
                    if (archivo) {
                      void ejecutar(() => dispatch(subirDocumento({
                        id: solicitud.id, requisitoId: requisito.id, archivo,
                      })).unwrap());
                    }
                  }}
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={ocupado}
                  onClick={() => void ejecutar(() => dispatch(borrarRequisito({
                    id: solicitud.id, requisitoId: requisito.id,
                  })).unwrap())}
                >
                  Quitar
                </Button>
              </li>
            ))}
          </ul>
        )}

        {catalogo.length > 0 && (
          <div className="mt-4 flex gap-2">
            <select
              aria-label="Requisito del catálogo"
              value={catalogoId}
              onChange={(e) => setCatalogoId(e.target.value)}
              className="rounded border p-2 text-sm"
            >
              <option value="">Agregar del catálogo...</option>
              {catalogo.map((item) => (
                <option key={item.id} value={item.id}>{item.tipo}: {item.descripcion}</option>
              ))}
            </select>
            <Button type="button" size="sm" disabled={!catalogoId || ocupado} onClick={agregar}>Agregar</Button>
          </div>
        )}

        <div className="mt-6 flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={() => cambiarApertura(false)}>Cerrar</Button>
          <Button type="button" disabled={!puedeAprobar || ocupado} onClick={confirmarAprobacion}>
            Aprobar solicitud
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
