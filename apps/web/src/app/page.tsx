'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { useSession } from '@/components/session-provider';

/** La raíz solo redirige: al catálogo con sesión, al login sin ella. */
export default function HomePage() {
  const { user } = useSession();
  const router = useRouter();

  useEffect(() => {
    if (user === undefined) return;
    router.replace(user ? '/products' : '/login');
  }, [user, router]);

  return <p className="p-8 text-slate-500">Cargando…</p>;
}
