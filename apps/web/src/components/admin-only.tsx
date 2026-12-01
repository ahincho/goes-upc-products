'use client';

import { useRouter } from 'next/navigation';
import { useEffect, type ReactNode } from 'react';
import { useSession } from '@/components/session-provider';
import { setFlash } from '@/lib/flash';

export const NO_PERMISSION = 'No tienes permisos para esta acción';

/**
 * Rutas de escritura (`/products/new`, `/products/[id]/edit`): un manager que las abre a mano vuelve a
 * `/products` con el aviso, **sin** que se monte nada que llame a la API (ADR-12, HU-04 CA3). La API
 * le respondería 403 de todas formas.
 */
export function AdminOnly({ children }: { children: ReactNode }) {
  const { user } = useSession();
  const router = useRouter();
  const allowed = user?.role === 'admin';

  useEffect(() => {
    if (user && !allowed) {
      setFlash('error', NO_PERMISSION);
      router.replace('/products');
    }
  }, [user, allowed, router]);

  return allowed ? <>{children}</> : null;
}

export function useIsAdmin(): boolean {
  return useSession().user?.role === 'admin';
}
