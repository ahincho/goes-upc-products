'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useIsAdmin } from '@/components/admin-only';
import { Alert, ConfirmDialog, errorMessage } from '@/components/ui';
import { useProduct } from '@/components/use-product';
import { setFlash } from '@/lib/flash';
import { categoryLabel, deleteProduct, formatDate } from '@/lib/products';

export default function ProductDetailPage() {
  const router = useRouter();
  const { product, failure } = useProduct();
  const isAdmin = useIsAdmin();
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  async function confirmDelete() {
    if (!product) return;
    setDeleting(true);
    try {
      await deleteProduct(product.id);
      setFlash('success', `Producto ${product.upcCode} eliminado.`);
      router.push('/products');
    } catch (error) {
      setDeleteError(errorMessage(error));
      setConfirming(false);
    } finally {
      setDeleting(false);
    }
  }

  const rows: Array<[string, string]> = product
    ? [
        ['Id', String(product.id)],
        ['UPC', product.upcCode],
        ['Descripción', product.upcDescription ?? '(sin descripción)'],
        ['Categoría', categoryLabel(product.categoryCode, product.categoryName)],
        ['Subcategoría', product.subCategoryCode],
        ['Fecha de alta', formatDate(product.dateAdded)],
        ['Registrado por', product.addedBy],
        ['Fecha de modificación', formatDate(product.updatedDate)],
        ['Modificado por', product.modifiedBy],
      ]
    : [];

  return (
    <section className="space-y-4">
      <Link href="/products" className="text-sm text-blue-700 hover:underline">
        ← Volver a productos
      </Link>
      <h1 className="text-2xl font-semibold">Detalle del producto</h1>
      {(failure || deleteError) && <Alert flash={{ kind: 'error', message: (failure ?? deleteError)! }} />}

      {product ? (
        <>
          <dl className="max-w-2xl divide-y divide-slate-100 rounded-lg bg-white ring-1 ring-slate-200">
            {rows.map(([label, value]) => (
              <div key={label} className="grid grid-cols-3 gap-4 px-5 py-3 text-sm">
                <dt className="text-slate-500">{label}</dt>
                <dd className="col-span-2 break-words">{value}</dd>
              </div>
            ))}
          </dl>
          {isAdmin && (
            <div className="flex gap-3">
              <Link href={`/products/${product.id}/edit`} className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700">
                Editar
              </Link>
              <button
                type="button"
                onClick={() => setConfirming(true)}
                className="rounded-md border border-red-300 px-4 py-2 text-sm font-medium text-red-700 hover:bg-red-50"
              >
                Eliminar
              </button>
            </div>
          )}
        </>
      ) : (
        !failure && <p className="text-slate-500">Cargando…</p>
      )}

      <ConfirmDialog
        open={confirming}
        title="Eliminar producto"
        confirmLabel="Eliminar"
        busy={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setConfirming(false)}
      >
        ¿Eliminar <strong>{product?.upcDescription ?? product?.upcCode}</strong> (UPC {product?.upcCode})? Esta acción no se puede deshacer.
      </ConfirmDialog>
    </section>
  );
}
