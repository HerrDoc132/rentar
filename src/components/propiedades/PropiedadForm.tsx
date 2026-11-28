'use client';

import { useEffect, useState } from 'react';
import {
  actualizar, crear, limpiarError,
  type PropiedadItem,
} from '@/features/propiedades/propiedadesSlice';
import { useAppDispatch } from '@/hooks/redux';
import { aPesos } from '@/lib/dinero';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

const MIME_PERMITIDOS = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const MAX_BYTES = 5 * 1024 * 1024;

interface Props {
  propiedad?: PropiedadItem;
  onGuardado: () => void;
}

interface OpcionPropietario {
  id: number;
  nombre: string;
}

export function PropiedadForm({ propiedad, onGuardado }: Props) {
  const dispatch = useAppDispatch();
  const [propietarios, setPropietarios] = useState<OpcionPropietario[]>([]);
  const [nombre, setNombre] = useState(propiedad?.nombre ?? '');
  const [direccion, setDireccion] = useState(propiedad?.direccion ?? '');
  const [tipo, setTipo] = useState(propiedad?.tipo ?? 'Casa');
  const [precio, setPrecio] = useState(propiedad ? String(aPesos(propiedad.precioCentavos)) : '');
  const [estado, setEstado] = useState(propiedad?.estado ?? 'disponible');
  const [habitaciones, setHabitaciones] = useState(String(propiedad?.habitaciones ?? 1));
  const [banos, setBanos] = useState(String(propiedad?.banos ?? 1));
  const [garage, setGarage] = useState(propiedad?.garage ?? false);
  const [propietarioId, setPropietarioId] = useState(String(propiedad?.propietarioId ?? '0'));
  const [imagen, setImagen] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    let activo = true;
    void (async () => {
      try {
        const res = await fetch('/api/propietarios', { cache: 'no-store' });
        if (!res.ok) throw new Error('No se pudieron cargar los propietarios.');
        const data = (await res.json()) as { propietarios: OpcionPropietario[] };
        if (activo) setPropietarios(data.propietarios);
      } catch {
        if (activo) setError('No se pudieron cargar los propietarios.');
      }
    })();
    return () => { activo = false; };
  }, []);

  async function guardar(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    dispatch(limpiarError());

    if (!nombre.trim() || !direccion.trim() || !precio || propietarioId === '0') {
      setError('Nombre, dirección, precio y propietario son obligatorios.');
      return;
    }
    if (imagen && !MIME_PERMITIDOS.includes(imagen.type)) {
      setError('Formato de imagen no soportado. Usá JPG, PNG, WEBP o GIF.');
      return;
    }
    if (imagen && imagen.size > MAX_BYTES) {
      setError('La imagen no puede pesar más de 5 MB.');
      return;
    }

    const datos = new FormData();
    datos.set('nombre', nombre.trim());
    datos.set('direccion', direccion.trim());
    datos.set('tipo', tipo);
    datos.set('precio', precio);
    datos.set('estado', estado);
    datos.set('habitaciones', habitaciones);
    datos.set('banos', banos);
    datos.set('garage', garage ? '1' : '0');
    datos.set('propietarioId', propietarioId);
    if (imagen) datos.set('imagen', imagen);

    setGuardando(true);
    try {
      if (propiedad) {
        await dispatch(actualizar({ id: propiedad.id, datos })).unwrap();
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
        <Label htmlFor="propiedad-nombre">Nombre</Label>
        <Input id="propiedad-nombre" value={nombre} onChange={(e) => setNombre(e.target.value)} />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="propiedad-direccion">Dirección</Label>
        <Input id="propiedad-direccion" value={direccion} onChange={(e) => setDireccion(e.target.value)} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label htmlFor="propiedad-tipo">Tipo</Label>
          <select id="propiedad-tipo" className="input" value={tipo} onChange={(e) => setTipo(e.target.value)}>
            <option value="Casa">Casa</option>
            <option value="Departamento">Departamento</option>
            <option value="Dúplex">Dúplex</option>
            <option value="Monoambiente">Monoambiente</option>
            <option value="Quinta">Quinta</option>
          </select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="propiedad-estado">Estado</Label>
          <select id="propiedad-estado" className="input" value={estado} onChange={(e) => setEstado(e.target.value)}>
            <option value="disponible">Disponible</option>
            <option value="ocupada">Ocupada</option>
            <option value="mantenimiento">Mantenimiento</option>
          </select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="propiedad-precio">Precio</Label>
          <Input id="propiedad-precio" type="number" min="0" value={precio} onChange={(e) => setPrecio(e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="propiedad-propietario">Propietario</Label>
          <select
            id="propiedad-propietario"
            className="input"
            value={propietarioId}
            onChange={(e) => setPropietarioId(e.target.value)}
          >
            <option value="0">Elegí un propietario</option>
            {propietarios.map((p) => <option key={p.id} value={String(p.id)}>{p.nombre}</option>)}
          </select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="propiedad-habitaciones">Habitaciones</Label>
          <Input id="propiedad-habitaciones" type="number" min="0" value={habitaciones} onChange={(e) => setHabitaciones(e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="propiedad-banos">Baños</Label>
          <Input id="propiedad-banos" type="number" min="0" value={banos} onChange={(e) => setBanos(e.target.value)} />
        </div>
      </div>
      <div className="flex items-center gap-2">
        <input
          id="propiedad-garage"
          type="checkbox"
          checked={garage}
          onChange={(e) => setGarage(e.target.checked)}
        />
        <Label htmlFor="propiedad-garage">Con garage</Label>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="propiedad-imagen">Imagen</Label>
        <Input
          id="propiedad-imagen"
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
          onChange={(e) => setImagen(e.target.files?.[0] ?? null)}
        />
      </div>
      {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      <Button type="submit" disabled={guardando}>{guardando ? 'Guardando…' : 'Guardar'}</Button>
    </form>
  );
}
