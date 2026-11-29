'use client';

import { useEffect, useState } from 'react';
import {
  actualizar, limpiarError, type DatosUsuario, type Rol, type UsuarioItem,
} from '@/features/usuarios/usuariosSlice';
import { useAppDispatch } from '@/hooks/redux';
import { Button } from '@/components/ui/button';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';

const ROLES: Rol[] = ['admin', 'propietario', 'vendedor', 'inquilino', 'pendiente'];

interface Opcion {
  id: number;
  nombre: string;
}

interface Props {
  usuario: UsuarioItem;
  onAsignado: () => void;
}

export function AsignarRolModal({ usuario, onAsignado }: Props) {
  const dispatch = useAppDispatch();
  const [abierto, setAbierto] = useState(false);
  const [rol, setRol] = useState<Rol>(usuario.rol);
  // Partir de la vinculación actual evita borrarla al guardar sin reelegir.
  const [propietarioId, setPropietarioId] = useState(String(usuario.propietarioId ?? '0'));
  const [inquilinoId, setInquilinoId] = useState(String(usuario.inquilinoId ?? '0'));
  const [propietarios, setPropietarios] = useState<Opcion[]>([]);
  const [inquilinos, setInquilinos] = useState<Opcion[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);

  // Las opciones de vinculación se cargan sólo para los roles que las requieren.
  useEffect(() => {
    let activo = true;
    if (rol !== 'propietario' && rol !== 'inquilino') return () => { activo = false; };

    const url = rol === 'propietario' ? '/api/propietarios' : '/api/inquilinos';
    const clave = rol === 'propietario' ? 'propietarios' : 'inquilinos';
    void (async () => {
      try {
        const res = await fetch(url, { cache: 'no-store' });
        if (!res.ok) throw new Error('No se pudieron cargar las opciones.');
        const data = (await res.json()) as Record<string, Opcion[]>;
        if (activo) {
          if (clave === 'propietarios') setPropietarios(data.propietarios);
          else setInquilinos(data.inquilinos);
        }
      } catch {
        if (activo) setError(`No se pudieron cargar los ${clave}.`);
      }
    })();
    return () => { activo = false; };
  }, [rol]);

  async function guardar(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    dispatch(limpiarError());

    const datos: DatosUsuario = {
      rol,
      propietarioId: rol === 'propietario' && propietarioId !== '0'
        ? Number(propietarioId) : null,
      inquilinoId: rol === 'inquilino' && inquilinoId !== '0'
        ? Number(inquilinoId) : null,
    };

    setGuardando(true);
    try {
      await dispatch(actualizar({ id: usuario.id, datos })).unwrap();
      setAbierto(false);
      onAsignado();
    } catch (e) {
      setError(String(e));
    } finally {
      setGuardando(false);
    }
  }

  return (
    <Dialog open={abierto} onOpenChange={setAbierto}>
      <DialogTrigger asChild>
        <Button variant="outline" size="xs">Asignar rol</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Asignar rol a {usuario.nombre}</DialogTitle>
        </DialogHeader>
        <form onSubmit={guardar} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor={`rol-${usuario.id}`}>Rol</Label>
            <select
              id={`rol-${usuario.id}`}
              className="input"
              value={rol}
              onChange={(e) => setRol(e.target.value as Rol)}
            >
              {ROLES.map((opcion) => (
                <option key={opcion} value={opcion}>{opcion}</option>
              ))}
            </select>
          </div>

          {rol === 'propietario' && (
            <div className="space-y-1.5">
              <Label htmlFor={`propietario-${usuario.id}`}>Propietario</Label>
              <select
                id={`propietario-${usuario.id}`}
                className="input"
                value={propietarioId}
                onChange={(e) => setPropietarioId(e.target.value)}
              >
                <option value="0">Elegí un propietario</option>
                {propietarioId !== '0'
                  && !propietarios.some((p) => p.id === Number(propietarioId)) && (
                    <option value={propietarioId}>Propietario #{propietarioId}</option>
                  )}
                {propietarios.map((p) => (
                  <option key={p.id} value={String(p.id)}>{p.nombre}</option>
                ))}
              </select>
            </div>
          )}

          {rol === 'inquilino' && (
            <div className="space-y-1.5">
              <Label htmlFor={`inquilino-${usuario.id}`}>Inquilino</Label>
              <select
                id={`inquilino-${usuario.id}`}
                className="input"
                value={inquilinoId}
                onChange={(e) => setInquilinoId(e.target.value)}
              >
                <option value="0">Elegí un inquilino</option>
                {inquilinoId !== '0'
                  && !inquilinos.some((i) => i.id === Number(inquilinoId)) && (
                    <option value={inquilinoId}>Inquilino #{inquilinoId}</option>
                  )}
                {inquilinos.map((i) => (
                  <option key={i.id} value={String(i.id)}>{i.nombre}</option>
                ))}
              </select>
            </div>
          )}

          {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
          <Button type="submit" disabled={guardando}>
            {guardando ? 'Guardando…' : 'Guardar rol'}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
