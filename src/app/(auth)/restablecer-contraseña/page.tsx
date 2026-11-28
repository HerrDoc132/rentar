import { Suspense } from 'react';
import { RestablecerPasswordForm } from '@/components/auth/RestablecerPasswordForm';

export default function RestablecerPasswordPage() {
  return (
    <Suspense fallback={<p className="text-sm text-slate-500">Cargando...</p>}>
      <RestablecerPasswordForm />
    </Suspense>
  );
}
