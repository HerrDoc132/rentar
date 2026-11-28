'use client';

import { useEffect, useState } from 'react';
import { useAppDispatch } from '@/hooks/redux';
import { crear, limpiarError } from '@/features/contratos/contratosSlice';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';

interface PropiedadOption { id: number; nombre: string }
interface InquilinoOption { id: number; nombre: string }

function fechaHoy() {
  return new Date().toISOString().slice(0, 10);
}

function fechaEnUnAnio() {
  const d = new Date();
  d.setFullYear(d.getFullYear() + 1);
  return d.toISOString().slice(0, 10);
}

export function ContratoForm({ onCreado }: { onCreado: () => void }) {
  const dispatch = useAppDispatch();
  const [propiedades, setPropiedades] = useState<PropiedadOption[]>([]);
  const [inquilinos, setInquilinos] = useState<InquilinoOption[]>([]);
  const [propiedadId, setPropiedadId] = useState('0');
  const [inquilinoId, setInquilinoId] = useState('0');
  const [fechaInicio, setFechaInicio] = useState(fechaHoy);
  const [fechaFin, setFechaFin] = useState(fechaEnUnAnio);
  const [monto, setMonto] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    let activo = true;
    void (async () => {
      try {
        const [resProp, resInq] = await Promise.all([
          fetch('/api/propiedades?limit=100', { cache: 'no-store' }),
          fetch('/api/inquilinos', { cache: 'no-store' }),
        ]);
        if (!resProp.ok || !resInq.ok) throw new Error('No se pudieron cargar las opciones.');
        const propData = (await resProp.json()) as { propiedades: PropiedadOption[] };
        const inqData = (await resInq.json()) as { inquilinos: InquilinoOption[] };
        if (activo) {
          setPropiedades(propData.propiedades);
          setInquilinos(inqData.inquilinos);
        }
      } catch {
        if (activo) setError('No se pudieron cargar las opciones del formulario.');
      }
    })();
    return () => { activo = false; };
  }, []);

  async function guardar(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    dispatch(limpiarError());
    if (propiedadId === '0' || inquilinoId === '0' || !fechaInicio || !fechaFin || !monto) {
      setError('Todos los campos son obligatorios.');
      return;
    }
    setGuardando(true);
    try {
      await dispatch(crear({
        propiedadId: Number(propiedadId),
        inquilinoId: Number(inquilinoId),
        fechaInicio,
        fechaFin,
        monto: Number(monto),
      })).unwrap();
      onCreado();
    } catch (e) {
      // Incluye el 409 cuando la propiedad ya está ocupada.
      setError(String(e));
    } finally {
      setGuardando(false);
    }
  }

  return (
    <form onSubmit={guardar} className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="contrato-propiedad">Propiedad</Label>
        <Select value={propiedadId} onValueChange={setPropiedadId}>
          <SelectTrigger id="contrato-propiedad" className="w-full">
            <SelectValue placeholder="Elegí una propiedad" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="0" disabled>Elegí una propiedad</SelectItem>
            {propiedades.map((p) => (
              <SelectItem key={p.id} value={String(p.id)}>{p.nombre}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="contrato-inquilino">Inquilino</Label>
        <Select value={inquilinoId} onValueChange={setInquilinoId}>
          <SelectTrigger id="contrato-inquilino" className="w-full">
            <SelectValue placeholder="Elegí un inquilino" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="0" disabled>Elegí un inquilino</SelectItem>
            {inquilinos.map((i) => (
              <SelectItem key={i.id} value={String(i.id)}>{i.nombre}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label htmlFor="contrato-inicio">Fecha de inicio</Label>
          <Input id="contrato-inicio" type="date" value={fechaInicio}
            onChange={(e) => setFechaInicio(e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="contrato-fin">Fecha de fin</Label>
          <Input id="contrato-fin" type="date" value={fechaFin}
            onChange={(e) => setFechaFin(e.target.value)} />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="contrato-monto">Monto mensual ($)</Label>
        <Input id="contrato-monto" type="number" min="1" step="1" placeholder="300000"
          value={monto} onChange={(e) => setMonto(e.target.value)} />
      </div>

      {error && (
        <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>
      )}

      <Button type="submit" disabled={guardando} className="w-full">
        {guardando ? 'Creando...' : 'Crear contrato'}
      </Button>
    </form>
  );
}
