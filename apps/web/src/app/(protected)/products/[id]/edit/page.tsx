'use client';

import { AdminOnly } from '@/components/admin-only';
import { ProductForm } from '@/components/product-form';
import { Alert, BackLink } from '@/components/ui';
import { useProduct } from '@/components/use-product';

/** Separado de la página para que `useProduct` (que llama a la API) solo se monte si el usuario es admin. */
function EditProduct() {
  const { product, failure } = useProduct();

  return (
    <section className="space-y-4">
      <BackLink />
      <h1 className="text-2xl font-semibold tracking-tight">Editar producto</h1>
      {failure && <Alert flash={{ kind: 'error', message: failure }} />}
      {product ? <ProductForm product={product} /> : !failure && <p className="text-slate-500">Cargando…</p>}
    </section>
  );
}

export default function EditProductPage() {
  return (
    <AdminOnly>
      <EditProduct />
    </AdminOnly>
  );
}
