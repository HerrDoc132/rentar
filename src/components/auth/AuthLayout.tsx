import Link from 'next/link';
import { Card, CardContent } from '@/components/ui/card';

interface AuthLayoutProps {
  children: React.ReactNode;
}

export function AuthLayout({ children }: AuthLayoutProps) {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-6 py-12">
      <Link href="/" className="mb-8 text-3xl font-bold text-navy">
        RentAr
      </Link>
      <Card className="w-full max-w-md py-0">
        <CardContent className="p-8">{children}</CardContent>
      </Card>
      <p className="mt-6 text-sm text-slate-500">Gestión inteligente de alquileres · Tucumán</p>
    </main>
  );
}
