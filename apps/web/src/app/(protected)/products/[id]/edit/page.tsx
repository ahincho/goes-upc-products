'use client';

import Link from 'next/link';
import { ProductForm } from '@/components/product-form';
import { Alert } from '@/components/ui';
import { useProduct } from '@/components/use-product';

export default function EditProductPage() {
  const { product, failure } = useProduct();

  return (
    <section className="space-y-4">
      <Link href="/products" className="text-sm text-blue-700 hover:underline">
        ← Volver a productos
      </Link>
      <h1 className="text-2xl font-semibold">Editar producto</h1>
      {failure && <Alert flash={{ kind: 'error', message: failure }} />}
      {product ? <ProductForm product={product} /> : !failure && <p className="text-slate-500">Cargando…</p>}
    </section>
  );
}
