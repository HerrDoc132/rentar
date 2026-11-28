'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/hooks/useAuth';

const MENSAJE_UNIFORME = 'Si la cuenta existe, enviamos un link para recuperar la contraseña.';

export function RecuperarPasswordForm() {
  const { recuperarPassword, resetError, loading, error } = useAuth();
  const [email, setEmail] = useState('');
  const [enviado, setEnviado] = useState(false);

  async function enviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    resetError();
    setEnviado(false);
    try {
      await recuperarPassword(email);
      setEnviado(true);
    } catch {
      // El error se expone desde el slice.
    }
  }

  return (
    <>
      <h1 className="text-2xl font-bold text-navy">Recuperar contraseña</h1>
      <p className="mt-1 text-sm text-slate-500">
        Ingresá tu email y te enviaremos un link válido por 1 hora.
      </p>

      <form onSubmit={enviar} className="mt-6 space-y-4">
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
        {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700" role="alert">{error}</p>}
        {enviado && <p className="rounded-lg bg-green-50 p-3 text-sm text-green-700" role="status">{MENSAJE_UNIFORME}</p>}
        <Button type="submit" disabled={loading} className="w-full">
          {loading ? 'Enviando...' : 'Enviar link'}
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-slate-600">
        <Link href="/login" className="font-medium text-verde hover:underline">
          Volver a ingresar
        </Link>
      </p>
    </>
  );
}
