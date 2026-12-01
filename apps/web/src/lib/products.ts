import { apiFetch } from './api';

export interface Product {
  id: number;
  upcCode: string;
  upcDescription: string | null;
  categoryCode: string;
  categoryName: string | null;
  subCategoryCode: string;
  dateAdded: string;
  updatedDate: string;
  addedBy: string;
  modifiedBy: string;
}

export interface Category {
  code: string;
  name: string | null;
}

export interface Subcategory {
  code: string;
  name: string | null;
  categoryCode: string;
}

export interface ProductInput {
  upcCode: string;
  upcDescription: string;
  categoryCode: string;
  subCategoryCode: string;
  /** El PDF pide enviarlos (HU-02 CA7); la API los ignora y pone la hora del servidor y el usuario del token. */
  dateAdded?: string;
  addedBy?: string;
  updatedDate?: string;
  modifiedBy?: string;
}

export const listProducts = () => apiFetch<Product[]>('/products');
export const getProduct = (id: string | number) => apiFetch<Product>(`/products/${id}`);
export const createProduct = (input: ProductInput) =>
  apiFetch<Product>('/products', { method: 'POST', body: { ...input } });
export const updateProduct = (id: string | number, input: ProductInput) =>
  apiFetch<Product>(`/products/${id}`, { method: 'PUT', body: { ...input } });
export const deleteProduct = (id: string | number) => apiFetch<void>(`/products/${id}`, { method: 'DELETE' });
export const listCategories = () => apiFetch<Category[]>('/categories');
export const listSubcategories = (categoryCode: string) =>
  apiFetch<Subcategory[]>(`/categories/${encodeURIComponent(categoryCode)}/subcategories`);

/** `2026-01-15T14:30:00Z` → `15/01/2026 14:30 UTC`. La API siempre entrega UTC. */
export function formatDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  const text = date.toLocaleString('es-PE', {
    timeZone: 'UTC',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  return `${text} UTC`;
}

export function categoryLabel(code: string, name: string | null): string {
  return name ? `${code} – ${name}` : code;
}
