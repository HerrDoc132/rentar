import { Suspense } from 'react';
import { CambiarPasswordForm } from '@/components/auth/CambiarPasswordForm';

export default function CambiarPasswordPage() {
  return (
    <Suspense fallback={<p className="text-sm text-slate-500">Cargando...</p>}>
      <CambiarPasswordForm />
    </Suspense>
  );
}
