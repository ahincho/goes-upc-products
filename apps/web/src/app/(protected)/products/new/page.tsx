'use client';

import Link from 'next/link';
import { AdminOnly } from '@/components/admin-only';
import { ProductForm } from '@/components/product-form';

export default function NewProductPage() {
  return (
    <AdminOnly>
      <section className="space-y-4">
        <Link href="/products" className="text-sm text-blue-700 hover:underline">
          ← Volver a productos
        </Link>
        <h1 className="text-2xl font-semibold">Nuevo producto</h1>
        <ProductForm />
      </section>
    </AdminOnly>
  );
}
