'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState, type FormEvent } from 'react';
import { useSession } from '@/components/session-provider';
import { Alert, errorMessage } from '@/components/ui';
import { ApiError } from '@/lib/api';
import { setFlash } from '@/lib/flash';
import {
  categoryLabel,
  createProduct,
  formatDate,
  listCategories,
  listProducts,
  listSubcategories,
  updateProduct,
  type Category,
  type Product,
  type ProductInput,
  type Subcategory,
} from '@/lib/products';

type Field = 'upcCode' | 'upcDescription' | 'categoryCode' | 'subCategoryCode';
type Errors = Partial<Record<Field, string>>;

const inputClass = (invalid: boolean) =>
  `mt-1 w-full rounded-md border px-3 py-2 focus:outline-none focus:ring-1 disabled:bg-slate-100 ${
    invalid ? 'border-red-400 focus:border-red-500 focus:ring-red-500' : 'border-slate-300 focus:border-blue-500 focus:ring-blue-500'
  }`;

/** Validación del front (HU-02 CA4): no se envía nada si falta un obligatorio. La API vuelve a validar. */
function validate(values: ProductInput): Errors {
  const errors: Errors = {};
  if (!values.upcCode.trim()) errors.upcCode = 'El UPC es obligatorio';
  else if (!/^\d{12}$/.test(values.upcCode.trim())) errors.upcCode = 'El UPC debe tener exactamente 12 dígitos';
  if (!values.categoryCode) errors.categoryCode = 'La categoría es obligatoria';
  if (!values.subCategoryCode) errors.subCategoryCode = 'La subcategoría es obligatoria';
  return errors;
}

/** Formulario de alta y edición (CU-06, CU-07). `product` presente = edición. */
export function ProductForm({ product }: { product?: Product }) {
  const router = useRouter();
  const { user } = useSession();
  const [values, setValues] = useState<ProductInput>({
    upcCode: product?.upcCode ?? '',
    upcDescription: product?.upcDescription ?? '',
    categoryCode: product?.categoryCode ?? '',
    subCategoryCode: product?.subCategoryCode ?? '',
  });
  const [errors, setErrors] = useState<Errors>({});
  const [failure, setFailure] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [categories, setCategories] = useState<Category[]>([]);
  const [subcategories, setSubcategories] = useState<Subcategory[]>([]);
  const [catalog, setCatalog] = useState<Product[]>([]);

  // Listas para el formulario (CA6) y catálogo completo para el aviso temprano de UPC repetido (CA5).
  useEffect(() => {
    listCategories().then(setCategories, (error: unknown) => setFailure(errorMessage(error)));
    listProducts().then(setCatalog, () => undefined);
  }, []);

  // Subcategorías de la categoría elegida (HU-E3). Sin categoría, la lista queda vacía y deshabilitada.
  useEffect(() => {
    if (!values.categoryCode) return;
    let active = true;
    listSubcategories(values.categoryCode).then(
      (rows) => active && setSubcategories(rows),
      (error: unknown) => active && setFailure(errorMessage(error)),
    );
    return () => {
      active = false;
    };
  }, [values.categoryCode]);

  function change(field: Field, value: string) {
    setValues((current) =>
      // Al cambiar de categoría se limpia la subcategoría elegida (HU-E3).
      field === 'categoryCode' ? { ...current, categoryCode: value, subCategoryCode: '' } : { ...current, [field]: value },
    );
    if (field === 'categoryCode') setSubcategories([]);
    setErrors((current) => ({ ...current, [field]: undefined }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFailure(null);
    const found = validate(values);
    const upc = values.upcCode.trim();
    // Aviso rápido con la lista ya cargada (CA5). La garantía real es el 409 de la API (API-01).
    if (!found.upcCode && catalog.some((p) => p.upcCode === upc && p.id !== product?.id)) {
      found.upcCode = 'El código UPC ya existe';
    }
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    const now = new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
    const input: ProductInput = {
      ...values,
      upcCode: upc,
      upcDescription: values.upcDescription.trim(),
      dateAdded: product?.dateAdded ?? now,
      addedBy: product?.addedBy ?? user?.username,
      updatedDate: now,
      modifiedBy: user?.username,
    };

    setSaving(true);
    try {
      if (product) await updateProduct(product.id, input);
      else await createProduct(input);
      setFlash('success', product ? `Producto ${upc} actualizado.` : `Producto ${upc} registrado.`);
      router.push('/products');
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) setErrors({ upcCode: error.message });
      else if (error instanceof ApiError && error.details.length > 0) {
        setErrors(Object.fromEntries(error.details.map((d) => [d.field, d.message])) as Errors);
      } else if (error instanceof ApiError && error.status === 404) {
        setFlash('error', error.message);
        router.push('/products');
      } else setFailure(errorMessage(error));
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="max-w-2xl space-y-5 rounded-lg bg-white p-6 ring-1 ring-slate-200">
      {failure && <Alert flash={{ kind: 'error', message: failure }} />}

      <label className="block text-sm">
        <span className="font-medium">
          UPC <span className="text-red-600">*</span>
        </span>
        <input
          inputMode="numeric"
          maxLength={12}
          value={values.upcCode}
          onChange={(e) => change('upcCode', e.target.value)}
          aria-invalid={!!errors.upcCode}
          className={`${inputClass(!!errors.upcCode)} font-mono`}
          placeholder="12 dígitos"
        />
        {errors.upcCode && <span className="mt-1 block text-red-600">{errors.upcCode}</span>}
      </label>

      <label className="block text-sm">
        <span className="font-medium">Descripción</span>
        <input
          value={values.upcDescription}
          maxLength={255}
          onChange={(e) => change('upcDescription', e.target.value)}
          className={inputClass(!!errors.upcDescription)}
        />
        {errors.upcDescription && <span className="mt-1 block text-red-600">{errors.upcDescription}</span>}
      </label>

      <div className="grid gap-5 sm:grid-cols-2">
        <label className="block text-sm">
          <span className="font-medium">
            Categoría <span className="text-red-600">*</span>
          </span>
          <select
            value={values.categoryCode}
            onChange={(e) => change('categoryCode', e.target.value)}
            aria-invalid={!!errors.categoryCode}
            className={inputClass(!!errors.categoryCode)}
          >
            <option value="">Elige una categoría</option>
            {categories.map((c) => (
              <option key={c.code} value={c.code}>
                {categoryLabel(c.code, c.name)}
              </option>
            ))}
          </select>
          {errors.categoryCode && <span className="mt-1 block text-red-600">{errors.categoryCode}</span>}
        </label>

        <label className="block text-sm">
          <span className="font-medium">
            Subcategoría <span className="text-red-600">*</span>
          </span>
          <select
            value={values.subCategoryCode}
            onChange={(e) => change('subCategoryCode', e.target.value)}
            disabled={!values.categoryCode}
            aria-invalid={!!errors.subCategoryCode}
            className={inputClass(!!errors.subCategoryCode)}
          >
            <option value="">{values.categoryCode ? 'Elige una subcategoría' : 'Primero elige una categoría'}</option>
            {subcategories.map((s) => (
              <option key={s.code} value={s.code}>
                {categoryLabel(s.code, s.name)}
              </option>
            ))}
          </select>
          {errors.subCategoryCode && <span className="mt-1 block text-red-600">{errors.subCategoryCode}</span>}
        </label>
      </div>

      {/* Auditoría visible y de solo lectura: la asigna la API (HU-02 CA7, SEC-09). */}
      <dl className="grid gap-3 rounded-md bg-slate-50 p-4 text-sm sm:grid-cols-2">
        <div>
          <dt className="text-slate-500">Alta</dt>
          <dd>{product ? `${formatDate(product.dateAdded)} · ${product.addedBy}` : `Al guardar · ${user?.username ?? ''}`}</dd>
        </div>
        <div>
          <dt className="text-slate-500">Última modificación</dt>
          <dd>{`Al guardar · ${user?.username ?? ''}`}</dd>
        </div>
      </dl>

      <div className="flex justify-end gap-3">
        <button type="button" onClick={() => router.back()} className="rounded-md border border-slate-300 px-4 py-2 text-sm hover:bg-slate-100">
          Cancelar
        </button>
        <button type="submit" disabled={saving} className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60">
          {saving ? 'Guardando…' : 'Guardar'}
        </button>
      </div>
    </form>
  );
}
