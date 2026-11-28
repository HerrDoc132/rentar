'use client';

import { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/hooks/useAuth';

export function RestablecerPasswordForm() {
  const router = useRouter();
  const token = useSearchParams().get('token') ?? '';
  const { restablecerPassword, resetError, loading, error } = useAuth();
  const [password, setPassword] = useState('');

  async function guardar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!token) return;
    resetError();
    try {
      await restablecerPassword({ token, password });
      router.push('/dashboard');
      router.refresh();
    } catch {
      // El error se expone desde el slice.
    }
  }

  return (
    <>
      <h1 className="text-2xl font-bold text-navy">Nueva contraseña</h1>
      <p className="mt-1 text-sm text-slate-500">Elegí una contraseña de al menos 6 caracteres.</p>

      <form onSubmit={guardar} className="mt-6 space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="nueva-password">Nueva contraseña</Label>
          <Input
            id="nueva-password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={6}
            autoComplete="new-password"
            disabled={!token}
          />
        </div>
        {(!token || error) && (
          <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700" role="alert">
            {error ?? 'El link no es válido o venció.'}
          </p>
        )}
        <Button type="submit" disabled={loading || !token} className="w-full">
          {loading ? 'Guardando...' : 'Guardar contraseña'}
        </Button>
      </form>
    </>
  );
}
