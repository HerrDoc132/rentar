'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';

export function LogoutButton() {
  const router = useRouter();
  const { cerrarSesion, loading } = useAuth();
  const [error, setError] = useState(false);

  async function salir() {
    setError(false);
    try {
      await cerrarSesion();
      router.push('/login');
      router.refresh();
    } catch {
      setError(true);
    }
  }

  return (
    <div className="flex items-center gap-2">
      <Button onClick={salir} disabled={loading} variant="outline" size="sm">
        {loading ? 'Saliendo...' : 'Cerrar sesión'}
      </Button>
      {error && <span className="text-xs text-red-600">No se pudo cerrar la sesión.</span>}
    </div>
  );
}
