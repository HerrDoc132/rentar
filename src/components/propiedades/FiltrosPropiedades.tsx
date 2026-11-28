'use client';

import { useState } from 'react';
import type { FiltrosPropiedades as Filtros } from '@/features/propiedades/propiedadesSlice';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

interface Props {
  valores: Filtros;
  onChange: (filtros: Filtros) => void;
}

function numero(valor: string): number | undefined {
  return valor === '' ? undefined : Number(valor);
}

export function FiltrosPropiedades({ valores, onChange }: Props) {
  const [q, setQ] = useState(valores.q ?? '');
  const [tipo, setTipo] = useState(valores.tipo ?? '');
  const [estado, setEstado] = useState(valores.estado ?? '');
  const [precioMin, setPrecioMin] = useState(valores.precioMin?.toString() ?? '');
  const [precioMax, setPrecioMax] = useState(valores.precioMax?.toString() ?? '');
  const [habitaciones, setHabitaciones] = useState(valores.habitaciones?.toString() ?? '');
  const [banos, setBanos] = useState(valores.banos?.toString() ?? '');
  const [garage, setGarage] = useState(valores.garage ?? false);

  function aplicar() {
    onChange({
      q: q || undefined,
      tipo: tipo || undefined,
      estado: estado || undefined,
      precioMin: numero(precioMin),
      precioMax: numero(precioMax),
      habitaciones: numero(habitaciones),
      banos: numero(banos),
      garage,
    });
  }

  function limpiar() {
    setQ('');
    setTipo('');
    setEstado('');
    setPrecioMin('');
    setPrecioMax('');
    setHabitaciones('');
    setBanos('');
    setGarage(false);
    onChange({});
  }

  return (
    <div className="card mt-6 p-4">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-1.5">
          <Label htmlFor="filtro-q">Buscar</Label>
          <Input id="filtro-q" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Nombre o dirección" />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="filtro-tipo">Tipo</Label>
          <select
            id="filtro-tipo"
            className="input"
            value={tipo}
            onChange={(e) => setTipo(e.target.value)}
          >
            <option value="">Todos</option>
            <option value="Casa">Casa</option>
            <option value="Departamento">Departamento</option>
            <option value="Dúplex">Dúplex</option>
            <option value="Monoambiente">Monoambiente</option>
            <option value="Quinta">Quinta</option>
          </select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="filtro-estado">Estado</Label>
          <select
            id="filtro-estado"
            className="input"
            value={estado}
            onChange={(e) => setEstado(e.target.value)}
          >
            <option value="">Todos</option>
            <option value="disponible">Disponible</option>
            <option value="ocupada">Ocupada</option>
            <option value="mantenimiento">Mantenimiento</option>
          </select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="filtro-precio-min">Precio mínimo</Label>
          <Input id="filtro-precio-min" type="number" min="0" value={precioMin} onChange={(e) => setPrecioMin(e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="filtro-precio-max">Precio máximo</Label>
          <Input id="filtro-precio-max" type="number" min="0" value={precioMax} onChange={(e) => setPrecioMax(e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="filtro-habitaciones">Habitaciones</Label>
          <Input id="filtro-habitaciones" type="number" min="0" value={habitaciones} onChange={(e) => setHabitaciones(e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="filtro-banos">Baños</Label>
          <Input id="filtro-banos" type="number" min="0" value={banos} onChange={(e) => setBanos(e.target.value)} />
        </div>
        <div className="flex items-end gap-2">
          <div className="flex items-center gap-2">
            <input
              id="filtro-garage"
              type="checkbox"
              checked={garage}
              onChange={(e) => setGarage(e.target.checked)}
            />
            <Label htmlFor="filtro-garage">Con garage</Label>
          </div>
        </div>
      </div>
      <div className="mt-4 flex gap-2">
        <Button type="button" onClick={aplicar}>Aplicar filtros</Button>
        <Button type="button" variant="outline" onClick={limpiar}>Limpiar</Button>
      </div>
    </div>
  );
}
