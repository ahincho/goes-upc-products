'use client';

import { AdminOnly } from '@/components/admin-only';
import { ProductForm } from '@/components/product-form';
import { BackLink } from '@/components/ui';

export default function NewProductPage() {
  return (
    <AdminOnly>
      <section className="space-y-4">
        <BackLink />
        <h1 className="text-2xl font-semibold tracking-tight">Nuevo producto</h1>
        <ProductForm />
      </section>
    </AdminOnly>
  );
}
