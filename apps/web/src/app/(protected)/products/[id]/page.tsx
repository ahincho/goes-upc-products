'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useIsAdmin } from '@/components/admin-only';
import { Alert, BackLink, ConfirmDialog, button, errorMessage } from '@/components/ui';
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

  const groups: Array<{ title: string; rows: Array<[string, string]> }> = product
    ? [
        {
          title: 'Clasificación',
          rows: [
            ['Categoría', categoryLabel(product.categoryCode, product.categoryName)],
            ['Subcategoría', product.subCategoryCode],
            ['Id', String(product.id)],
          ],
        },
        {
          title: 'Auditoría',
          rows: [
            ['Fecha de alta', formatDate(product.dateAdded)],
            ['Registrado por', product.addedBy],
            ['Fecha de modificación', formatDate(product.updatedDate)],
            ['Modificado por', product.modifiedBy],
          ],
        },
      ]
    : [];

  return (
    <section className="max-w-3xl space-y-5">
      <BackLink />
      {(failure || deleteError) && <Alert flash={{ kind: 'error', message: (failure ?? deleteError)! }} />}

      {product ? (
        <>
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0">
              <h1 className="text-2xl font-semibold tracking-tight text-balance">
                {product.upcDescription ?? <span className="italic text-slate-500">(sin descripción)</span>}
              </h1>
              <p className="mt-1 text-sm text-slate-600">
                UPC <span className="font-mono tabular-nums text-slate-900">{product.upcCode}</span>
              </p>
            </div>
            {isAdmin && (
              <div className="flex gap-3">
                <Link href={`/products/${product.id}/edit`} className={button.primary}>
                  Editar
                </Link>
                <button type="button" onClick={() => setConfirming(true)} className={button.dangerOutline}>
                  Eliminar
                </button>
              </div>
            )}
          </div>

          {groups.map((group) => (
            <section key={group.title} aria-labelledby={`detail-${group.title}`} className="space-y-2">
              <h2 id={`detail-${group.title}`} className="text-sm font-semibold text-slate-700">
                {group.title}
              </h2>
              <dl className="divide-y divide-slate-100 rounded-lg bg-white ring-1 ring-slate-200">
                {group.rows.map(([label, value]) => (
                  <div key={label} className="grid gap-1 px-5 py-3 text-sm sm:grid-cols-3 sm:gap-4">
                    <dt className="text-slate-500">{label}</dt>
                    <dd className="break-words tabular-nums sm:col-span-2">{value}</dd>
                  </div>
                ))}
              </dl>
            </section>
          ))}
        </>
      ) : (
        <>
          <h1 className="text-2xl font-semibold tracking-tight">Detalle del producto</h1>
          {!failure && <p className="text-slate-500">Cargando…</p>}
        </>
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
