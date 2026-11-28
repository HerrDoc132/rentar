'use client';

import { useState } from 'react';
import {
  actualizar, crear, limpiarError, type DatosInquilino, type InquilinoItem,
} from '@/features/inquilinos/inquilinosSlice';
import { useAppDispatch } from '@/hooks/redux';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

interface Props {
  inquilino?: InquilinoItem;
  onGuardado: () => void;
}

export function InquilinoForm({ inquilino, onGuardado }: Props) {
  const dispatch = useAppDispatch();
  const [dni, setDni] = useState(inquilino?.dni ?? '');
  const [nombre, setNombre] = useState(inquilino?.nombre ?? '');
  const [telefono, setTelefono] = useState(inquilino?.telefono ?? '');
  const [email, setEmail] = useState(inquilino?.email ?? '');
  const [estado, setEstado] = useState<'activo' | 'inactivo'>(inquilino?.estado ?? 'activo');
  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);

  async function guardar(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    dispatch(limpiarError());

    if (!dni.trim() || !nombre.trim()) {
      setError('DNI y nombre son obligatorios.');
      return;
    }

    const datos: DatosInquilino = {
      dni: dni.trim(),
      nombre: nombre.trim(),
      telefono: telefono || undefined,
      email: email || undefined,
      // El servicio defaulta a 'activo' si falta: siempre se envía el estado actual.
      estado,
    };

    setGuardando(true);
    try {
      if (inquilino) {
        await dispatch(actualizar({ id: inquilino.id, datos })).unwrap();
      } else {
        await dispatch(crear(datos)).unwrap();
      }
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
        <Label htmlFor="inquilino-dni">DNI</Label>
        <Input id="inquilino-dni" value={dni} onChange={(e) => setDni(e.target.value)} />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="inquilino-nombre">Nombre</Label>
        <Input id="inquilino-nombre" value={nombre} onChange={(e) => setNombre(e.target.value)} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label htmlFor="inquilino-telefono">Teléfono</Label>
          <Input id="inquilino-telefono" value={telefono} onChange={(e) => setTelefono(e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="inquilino-email">Email</Label>
          <Input id="inquilino-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="inquilino-estado">Estado</Label>
        <select
          id="inquilino-estado"
          className="input"
          value={estado}
          onChange={(e) => setEstado(e.target.value as 'activo' | 'inactivo')}
        >
          <option value="activo">Activo</option>
          <option value="inactivo">Inactivo</option>
        </select>
      </div>
      {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      <Button type="submit" disabled={guardando}>{guardando ? 'Guardando…' : 'Guardar'}</Button>
    </form>
  );
}
