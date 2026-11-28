'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/hooks/useAuth';

export function LoginForm() {
  const router = useRouter();
  const { iniciarSesion, loading, error, resetError } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  async function entrar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    resetError();
    try {
      await iniciarSesion({ email, password });
      router.push('/dashboard');
      router.refresh();
    } catch {
      // El error se expone desde el slice.
    }
  }

  return (
    <>
      <h1 className="text-2xl font-bold text-navy">Ingresar a RentAr</h1>
      <p className="mt-1 text-sm text-slate-500">Usá tu cuenta para acceder al panel.</p>

      <form onSubmit={entrar} className="mt-6 space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            autoComplete="email"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="password">Contraseña</Label>
          <Input
            id="password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            autoComplete="current-password"
          />
          <div className="text-right">
            <Link href="/recuperar-contraseña" className="text-xs font-medium text-verde hover:underline">
              ¿Olvidaste tu contraseña?
            </Link>
          </div>
        </div>
        {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        <Button type="submit" disabled={loading} className="w-full">
          {loading ? 'Ingresando...' : 'Ingresar'}
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-slate-600">
        ¿No tenés cuenta?{' '}
        <Link href="/registro" className="font-medium text-verde hover:underline">
          Registrate
        </Link>
      </p>
      <div className="mt-6 rounded-lg bg-slate-50 p-3 text-xs text-slate-500">
        Demo: <strong>admin@gmail.com</strong> / admin123
      </div>
    </>
  );
}
