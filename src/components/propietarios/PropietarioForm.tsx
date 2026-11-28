'use client';

import { useState } from 'react';
import {
  actualizar, crear, limpiarError, type DatosPropietario, type PropietarioItem,
} from '@/features/propietarios/propietariosSlice';
import { useAppDispatch } from '@/hooks/redux';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

interface Props {
  propietario?: PropietarioItem;
  onGuardado: () => void;
}

export function PropietarioForm({ propietario, onGuardado }: Props) {
  const dispatch = useAppDispatch();
  const [nombre, setNombre] = useState(propietario?.nombre ?? '');
  const [dni, setDni] = useState(propietario?.dni ?? '');
  const [telefono, setTelefono] = useState(propietario?.telefono ?? '');
  const [email, setEmail] = useState(propietario?.email ?? '');
  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);

  async function guardar(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    dispatch(limpiarError());

    if (!nombre.trim() || !dni.trim()) {
      setError('Nombre y DNI son obligatorios.');
      return;
    }

    const datos: DatosPropietario = {
      nombre: nombre.trim(),
      dni: dni.trim(),
      telefono: telefono || undefined,
      email: email || undefined,
    };

    setGuardando(true);
    try {
      if (propietario) {
        await dispatch(actualizar({ id: propietario.id, datos })).unwrap();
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
        <Label htmlFor="propietario-nombre">Nombre</Label>
        <Input id="propietario-nombre" value={nombre} onChange={(e) => setNombre(e.target.value)} />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="propietario-dni">DNI</Label>
        <Input id="propietario-dni" value={dni} onChange={(e) => setDni(e.target.value)} />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="propietario-telefono">Teléfono</Label>
        <Input id="propietario-telefono" value={telefono} onChange={(e) => setTelefono(e.target.value)} />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="propietario-email">Email</Label>
        <Input id="propietario-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
      </div>
      {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      <Button type="submit" disabled={guardando}>{guardando ? 'Guardando…' : 'Guardar'}</Button>
    </form>
  );
}
