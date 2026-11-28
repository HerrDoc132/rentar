'use client';

import { useEffect, useState } from 'react';
import { limpiarError, registrar, type DatosPago } from '@/features/pagos/pagosSlice';
import { useAppDispatch } from '@/hooks/redux';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

interface Props {
  onGuardado: () => void;
}

interface ContratoOption {
  id: number;
  propiedadNombre?: string;
  inquilinoNombre?: string;
}

export function PagoForm({ onGuardado }: Props) {
  const dispatch = useAppDispatch();
  const [contratos, setContratos] = useState<ContratoOption[]>([]);
  const [contratoId, setContratoId] = useState('0');
  const [mes, setMes] = useState('');
  const [monto, setMonto] = useState('');
  const [interes, setInteres] = useState('');
  const [fechaPago, setFechaPago] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    let activo = true;
    void (async () => {
      try {
        const res = await fetch('/api/contratos', { cache: 'no-store' });
        if (!res.ok) throw new Error('No se pudieron cargar los contratos.');
        const data = (await res.json()) as { contratos: ContratoOption[] };
        if (activo) setContratos(data.contratos);
      } catch {
        if (activo) setError('No se pudieron cargar los contratos del formulario.');
      }
    })();
    return () => { activo = false; };
  }, []);

  async function guardar(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    dispatch(limpiarError());

    if (contratoId === '0' || !mes || !monto) {
      setError('Contrato, mes y monto son obligatorios.');
      return;
    }

    const datos: DatosPago = {
      contratoId: Number(contratoId),
      mes,
      monto: Number(monto),
    };
    if (interes) datos.interes = Number(interes);
    if (fechaPago) datos.fechaPago = fechaPago;

    setGuardando(true);
    try {
      await dispatch(registrar(datos)).unwrap();
      onGuardado();
    } catch (e) {
      setError(String(e));
    } finally {
      setGuardando(false);
    }
  }

  return (
    <form onSubmit={guardar} className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="pago-contrato">Contrato</Label>
        <select
          id="pago-contrato"
          className="input"
          value={contratoId}
          onChange={(e) => setContratoId(e.target.value)}
        >
          <option value="0">Elegí un contrato</option>
          {contratos.map((c) => (
            <option key={c.id} value={String(c.id)}>
              {`#${c.id} · ${c.propiedadNombre ?? ''} · ${c.inquilinoNombre ?? ''}`}
            </option>
          ))}
        </select>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label htmlFor="pago-mes">Mes</Label>
          <Input id="pago-mes" type="month" value={mes} onChange={(e) => setMes(e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="pago-monto">Monto</Label>
          <Input id="pago-monto" type="number" min="0" value={monto} onChange={(e) => setMonto(e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="pago-interes">Interés</Label>
          <Input id="pago-interes" type="number" min="0" value={interes} onChange={(e) => setInteres(e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="pago-fecha">Fecha de pago</Label>
          <Input id="pago-fecha" type="date" value={fechaPago} onChange={(e) => setFechaPago(e.target.value)} />
        </div>
      </div>
      {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      <Button type="submit" disabled={guardando}>{guardando ? 'Guardando…' : 'Registrar pago'}</Button>
    </form>
  );
}
