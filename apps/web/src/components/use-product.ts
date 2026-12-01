'use client';

import { useParams, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { errorMessage } from '@/components/ui';
import { ApiError } from '@/lib/api';
import { setFlash } from '@/lib/flash';
import { getProduct, type Product } from '@/lib/products';

/**
 * Carga el producto de la ruta `/products/[id]`. Si no existe, vuelve a la tabla con el mensaje de la
 * API (HU-02 CA3); otro error se devuelve para mostrarlo en la pantalla.
 */
export function useProduct(): { product: Product | null; failure: string | null } {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [product, setProduct] = useState<Product | null>(null);
  const [failure, setFailure] = useState<string | null>(null);

  useEffect(() => {
    getProduct(id).then(setProduct, (error: unknown) => {
      if (error instanceof ApiError && error.status === 404) {
        setFlash('error', error.message);
        router.replace('/products');
      } else setFailure(errorMessage(error));
    });
  }, [id, router]);

  return { product, failure };
}
