'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { useIsAdmin } from '@/components/admin-only';
import { Alert, ConfirmDialog, errorMessage } from '@/components/ui';
import { takeFlash, type Flash } from '@/lib/flash';
import { categoryLabel, deleteProduct, formatDate, listProducts, type Product } from '@/lib/products';

export default function ProductsPage() {
  // El manager solo consulta: no ve crear, editar ni eliminar (HU-04 CA3). La API igual le responde 403.
  const isAdmin = useIsAdmin();
  const [products, setProducts] = useState<Product[] | null>(null);
  const [flash, setFlashState] = useState<Flash | null>(() => takeFlash());
  const [toDelete, setToDelete] = useState<Product | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(() => {
    listProducts().then(setProducts, (error: unknown) => {
      setProducts([]);
      setFlashState({ kind: 'error', message: errorMessage(error) });
    });
  }, []);

  useEffect(load, [load]);

  async function confirmDelete() {
    if (!toDelete) return;
    setDeleting(true);
    try {
      await deleteProduct(toDelete.id);
      setFlashState({ kind: 'success', message: `Producto ${toDelete.upcCode} eliminado.` });
      setProducts((current) => current?.filter((p) => p.id !== toDelete.id) ?? null);
    } catch (error) {
      setFlashState({ kind: 'error', message: errorMessage(error) });
    } finally {
      setDeleting(false);
      setToDelete(null);
    }
  }

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Productos</h1>
          {products && <p className="text-sm text-slate-500">{products.length} productos en el catálogo</p>}
        </div>
        {isAdmin && (
          <Link href="/products/new" className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700">
            Nuevo producto
          </Link>
        )}
      </div>

      {flash && <Alert flash={flash} onClose={() => setFlashState(null)} />}

      {products === null ? (
        <p className="text-slate-500">Cargando productos…</p>
      ) : (
        <div className="overflow-x-auto rounded-lg bg-white ring-1 ring-slate-200">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-600">
              <tr>
                <th className="px-4 py-3">Descripción</th>
                <th className="px-4 py-3">UPC</th>
                <th className="px-4 py-3">Categoría</th>
                <th className="px-4 py-3">Subcategoría</th>
                <th className="px-4 py-3">Fecha de alta</th>
                <th className="px-4 py-3">Fecha de modificación</th>
                <th className="px-4 py-3 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {products.map((product) => (
                <tr key={product.id} className="hover:bg-slate-50">
                  <td className="px-4 py-2">{product.upcDescription ?? <span className="italic text-slate-400">(sin descripción)</span>}</td>
                  <td className="px-4 py-2 font-mono">{product.upcCode}</td>
                  <td className="px-4 py-2 whitespace-nowrap">{categoryLabel(product.categoryCode, product.categoryName)}</td>
                  <td className="px-4 py-2 whitespace-nowrap">{product.subCategoryCode}</td>
                  <td className="px-4 py-2 whitespace-nowrap">{formatDate(product.dateAdded)}</td>
                  <td className="px-4 py-2 whitespace-nowrap">{formatDate(product.updatedDate)}</td>
                  <td className="px-4 py-2 text-right whitespace-nowrap">
                    <div className="flex justify-end gap-3">
                      <Link href={`/products/${product.id}`} className="text-blue-700 hover:underline">
                        Ver
                      </Link>
                      {isAdmin && (
                        <>
                          <Link href={`/products/${product.id}/edit`} className="text-blue-700 hover:underline">
                            Editar
                          </Link>
                          <button type="button" onClick={() => setToDelete(product)} className="text-red-700 hover:underline">
                            Eliminar
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <ConfirmDialog
        open={toDelete !== null}
        title="Eliminar producto"
        confirmLabel="Eliminar"
        busy={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      >
        ¿Eliminar <strong>{toDelete?.upcDescription ?? toDelete?.upcCode}</strong> (UPC {toDelete?.upcCode})? Esta acción no se puede
        deshacer.
      </ConfirmDialog>
    </section>
  );
}

