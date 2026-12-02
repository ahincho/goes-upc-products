'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useIsAdmin } from '@/components/admin-only';
import { Alert, ConfirmDialog, IconPlus, IconSearch, button, errorMessage, textAction } from '@/components/ui';
import { takeFlash, type Flash } from '@/lib/flash';
import { categoryLabel, deleteProduct, formatDate, listProducts, type Product } from '@/lib/products';

/** Minúsculas y sin tildes: «lacteos» encuentra «Lácteos». */
function normalize(text: string): string {
  return text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim();
}

function searchableText(product: Product): string {
  return normalize(
    [product.upcDescription ?? '', product.upcCode, product.categoryCode, product.categoryName ?? '', product.subCategoryCode].join(' '),
  );
}

function ProductActions({ product, isAdmin, onDelete }: { product: Product; isAdmin: boolean; onDelete: (product: Product) => void }) {
  // El texto visible se repite en cada fila; el UPC oculto le da contexto al lector de pantalla.
  const context = <span className="sr-only"> el producto {product.upcCode}</span>;
  return (
    <>
      <Link href={`/products/${product.id}`} className={textAction.default}>
        Ver{context}
      </Link>
      {isAdmin && (
        <>
          <Link href={`/products/${product.id}/edit`} className={textAction.default}>
            Editar{context}
          </Link>
          <button type="button" onClick={() => onDelete(product)} className={textAction.danger}>
            Eliminar{context}
          </button>
        </>
      )}
    </>
  );
}

const noDescription = <span className="italic text-slate-400">(sin descripción)</span>;

export default function ProductsPage() {
  // El manager solo consulta: no ve crear, editar ni eliminar (HU-04 CA3). La API igual le responde 403.
  const isAdmin = useIsAdmin();
  const [products, setProducts] = useState<Product[] | null>(null);
  const [query, setQuery] = useState('');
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

  // Búsqueda local sobre el listado ya cargado (HU-02 CA1 pide todos los productos; no hay paginación).
  const visible = useMemo(() => {
    if (!products) return null;
    const term = normalize(query);
    return term ? products.filter((product) => searchableText(product).includes(term)) : products;
  }, [products, query]);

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

  const filtering = query.trim() !== '';

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Productos</h1>
          {products && (
            <p className="mt-1 text-sm text-slate-500" aria-live="polite">
              {filtering ? `${visible?.length ?? 0} de ${products.length} productos` : `${products.length} productos en el catálogo`} · fechas en UTC
            </p>
          )}
        </div>
        {isAdmin && (
          <Link href="/products/new" className={button.primary}>
            <IconPlus />
            Nuevo producto
          </Link>
        )}
      </div>

      {flash && <Alert flash={flash} onClose={() => setFlashState(null)} />}

      {products !== null && products.length > 0 && (
        <label className="relative block max-w-md">
          <span className="sr-only">Buscar productos</span>
          <IconSearch className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar por descripción, UPC o categoría"
            className="w-full rounded-md border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm placeholder:text-slate-500 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
        </label>
      )}

      {visible === null ? (
        <p className="text-slate-500">Cargando productos…</p>
      ) : visible.length === 0 ? (
        <div className="rounded-lg bg-white px-6 py-12 text-center ring-1 ring-slate-200">
          {filtering ? (
            <>
              <p className="font-medium">Ningún producto coincide con «{query.trim()}».</p>
              <button type="button" onClick={() => setQuery('')} className={`${textAction.default} mt-2 text-sm`}>
                Limpiar la búsqueda
              </button>
            </>
          ) : (
            <>
              <p className="font-medium">El catálogo está vacío.</p>
              <p className="mt-1 text-sm text-slate-500">
                {isAdmin ? 'Registra el primer producto o ejecuta la carga inicial.' : 'Cuando se carguen productos, aparecerán aquí.'}
              </p>
            </>
          )}
        </div>
      ) : (
        <>
          {/* Móvil: lista apilada, con las acciones siempre a la vista. */}
          <ul className="divide-y divide-slate-100 rounded-lg bg-white ring-1 ring-slate-200 md:hidden">
            {visible.map((product) => (
              <li key={product.id} className="space-y-1 px-4 py-3">
                <p className="font-medium">{product.upcDescription ?? noDescription}</p>
                <p className="font-mono text-sm tabular-nums text-slate-700">{product.upcCode}</p>
                <p className="text-sm text-slate-600">
                  {categoryLabel(product.categoryCode, product.categoryName)} · {product.subCategoryCode}
                </p>
                <p className="text-xs tabular-nums text-slate-500">
                  Alta {formatDate(product.dateAdded, { zone: false })} · Modificación {formatDate(product.updatedDate, { zone: false })}
                </p>
                <div className="flex gap-5 pt-1 text-sm">
                  <ProductActions product={product} isAdmin={isAdmin} onDelete={setToDelete} />
                </div>
              </li>
            ))}
          </ul>

          {/* Escritorio: tabla completa (HU-02 CA1, HU-04 CA1). */}
          <div className="hidden overflow-x-auto rounded-lg bg-white ring-1 ring-slate-200 md:block">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-600">
                <tr>
                  <th scope="col" className="px-4 py-3">
                    Descripción
                  </th>
                  <th scope="col" className="px-4 py-3">
                    UPC
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Categoría
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Subcategoría
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Fecha de alta
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Fecha de modificación
                  </th>
                  <th scope="col" className="px-4 py-3 text-right">
                    Acciones
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visible.map((product) => (
                  <tr key={product.id} className="hover:bg-slate-50">
                    <td className="min-w-56 px-4 py-2.5">{product.upcDescription ?? noDescription}</td>
                    <td className="px-4 py-2.5 font-mono tabular-nums">{product.upcCode}</td>
                    <td className="whitespace-nowrap px-4 py-2.5">{categoryLabel(product.categoryCode, product.categoryName)}</td>
                    <td className="whitespace-nowrap px-4 py-2.5">{product.subCategoryCode}</td>
                    <td className="whitespace-nowrap px-4 py-2.5 tabular-nums text-slate-600">{formatDate(product.dateAdded, { zone: false })}</td>
                    <td className="whitespace-nowrap px-4 py-2.5 tabular-nums text-slate-600">{formatDate(product.updatedDate, { zone: false })}</td>
                    <td className="whitespace-nowrap px-4 py-2.5 text-right">
                      <div className="flex justify-end gap-4">
                        <ProductActions product={product} isAdmin={isAdmin} onDelete={setToDelete} />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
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
