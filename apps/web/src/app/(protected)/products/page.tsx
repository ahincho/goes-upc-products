'use client';

import { useEffect, useState } from 'react';
import { apiFetch } from '@/lib/api';

/** Provisional hasta HU-02: confirma contra la API que la sesión guardada sigue siendo válida. */
export default function ProductsPage() {
  const [me, setMe] = useState<{ username: string; role: string } | null>(null);

  useEffect(() => {
    apiFetch<{ username: string; role: string }>('/auth/me').then(setMe, () => undefined);
  }, []);

  return (
    <section>
      <h1 className="text-2xl font-semibold">Productos</h1>
      <p className="mt-2 text-slate-600">
        {me ? `Sesión verificada por la API para ${me.username} (${me.role}).` : 'Verificando la sesión…'}
      </p>
    </section>
  );
}
