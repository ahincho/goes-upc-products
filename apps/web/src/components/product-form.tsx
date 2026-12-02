'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState, type FormEvent } from 'react';
import { useSession } from '@/components/session-provider';
import { Alert, button, errorMessage } from '@/components/ui';
import { ApiError } from '@/lib/api';
import { setFlash } from '@/lib/flash';
import {
  categoryLabel,
  createProduct,
  formatDate,
  listCategories,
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

function Required() {
  return (
    <span className="text-red-600" aria-hidden="true">
      *
    </span>
  );
}

function FieldError({ id, children }: { id: string; children: string }) {
  return (
    <span id={id} className="mt-1 block text-red-700">
      {children}
    </span>
  );
}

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

  // Listas para el formulario (CA6). No se descarga el catálogo para validar el UPC (API-01): la
  // unicidad la garantiza la API, y su 409 se muestra junto al campo.
  useEffect(() => {
    listCategories().then(setCategories, (error: unknown) => setFailure(errorMessage(error)));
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
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    // Sin campos de auditoría: los asigna la API con la hora del servidor y el usuario de la sesión (SEC-09).
    const input: ProductInput = { ...values, upcCode: upc, upcDescription: values.upcDescription.trim() };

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

      <p className="text-sm text-slate-500">
        Los campos con <Required /> son obligatorios. La fecha y el usuario de auditoría los asigna el sistema al guardar.
      </p>

      <label className="block text-sm">
        <span className="font-medium">
          UPC <Required />
        </span>
        <input
          inputMode="numeric"
          aria-required="true"
          aria-describedby={errors.upcCode ? 'upcCode-error' : 'upcCode-hint'}
          maxLength={12}
          value={values.upcCode}
          onChange={(e) => change('upcCode', e.target.value)}
          aria-invalid={!!errors.upcCode}
          className={`${inputClass(!!errors.upcCode)} font-mono`}
          placeholder="12 dígitos"
        />
        {errors.upcCode ? (
          <FieldError id="upcCode-error">{errors.upcCode}</FieldError>
        ) : (
          <span id="upcCode-hint" className="mt-1 block text-slate-500">
            Código de 12 dígitos; debe ser único en el catálogo.
          </span>
        )}
      </label>

      <label className="block text-sm">
        <span className="font-medium">Descripción</span>
        <input
          value={values.upcDescription}
          maxLength={255}
          onChange={(e) => change('upcDescription', e.target.value)}
          aria-invalid={!!errors.upcDescription}
          aria-describedby={errors.upcDescription ? 'upcDescription-error' : undefined}
          className={inputClass(!!errors.upcDescription)}
        />
        {errors.upcDescription && <FieldError id="upcDescription-error">{errors.upcDescription}</FieldError>}
      </label>

      <div className="grid gap-5 sm:grid-cols-2">
        <label className="block text-sm">
          <span className="font-medium">
            Categoría <Required />
          </span>
          <select
            value={values.categoryCode}
            onChange={(e) => change('categoryCode', e.target.value)}
            aria-required="true"
            aria-invalid={!!errors.categoryCode}
            aria-describedby={errors.categoryCode ? 'categoryCode-error' : undefined}
            className={inputClass(!!errors.categoryCode)}
          >
            <option value="">Elige una categoría</option>
            {categories.map((c) => (
              <option key={c.code} value={c.code}>
                {categoryLabel(c.code, c.name)}
              </option>
            ))}
          </select>
          {errors.categoryCode && <FieldError id="categoryCode-error">{errors.categoryCode}</FieldError>}
        </label>

        <label className="block text-sm">
          <span className="font-medium">
            Subcategoría <Required />
          </span>
          <select
            value={values.subCategoryCode}
            onChange={(e) => change('subCategoryCode', e.target.value)}
            disabled={!values.categoryCode}
            aria-required="true"
            aria-invalid={!!errors.subCategoryCode}
            aria-describedby={errors.subCategoryCode ? 'subCategoryCode-error' : undefined}
            className={inputClass(!!errors.subCategoryCode)}
          >
            <option value="">{values.categoryCode ? 'Elige una subcategoría' : 'Primero elige una categoría'}</option>
            {subcategories.map((s) => (
              <option key={s.code} value={s.code}>
                {categoryLabel(s.code, s.name)}
              </option>
            ))}
          </select>
          {errors.subCategoryCode && <FieldError id="subCategoryCode-error">{errors.subCategoryCode}</FieldError>}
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
        <button type="button" onClick={() => router.back()} className={button.secondary}>
          Cancelar
        </button>
        <button type="submit" disabled={saving} className={button.primary}>
          {saving ? 'Guardando…' : 'Guardar'}
        </button>
      </div>
    </form>
  );
}
