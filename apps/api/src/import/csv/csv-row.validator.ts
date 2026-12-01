import { hasValidUpcCheckDigit, UPC_PATTERN } from '../../common/upc.js';
import { hasUtcSecondsShape, parseStrictUtc } from '../../common/utc-date.js';

export const CSV_HEADER = [
  'Id',
  'UpcDescription',
  'UpcCode',
  'CategoryCode',
  'SubCategoryCode',
  'DateAdded',
  'UpdatedDate',
  'AddedBy',
  'ModifiedBy',
] as const;

const CATEGORY_CODE = /^[A-Z0-9]+$/;
const SUBCATEGORY_CODE = /^[A-Z0-9]+-[A-Z0-9]+$/;

/** Producto listo para el catálogo, ya normalizado. */
export interface CsvProduct {
  sourceId: number | null;
  upcCode: string;
  upcDescription: string | null;
  categoryCode: string;
  subCategoryCode: string;
  createdAt: Date;
  updatedAt: Date;
  createdBy: string;
  updatedBy: string;
}

export interface CsvRowValidation {
  /** `null` si la fila se rechaza. */
  product: CsvProduct | null;
  /** Motivos de rechazo: la fila no entra al catálogo. */
  reasons: string[];
  /** Advertencias: la fila entra al catálogo, pero se reporta. */
  warnings: string[];
}

function parseDate(name: string, value: string, reasons: string[]): Date | null {
  if (!hasUtcSecondsShape(value)) {
    reasons.push(`${name} no tiene el formato YYYY-MM-DDTHH:mm:ssZ (${value || 'vacío'})`);
    return null;
  }
  const date = parseStrictUtc(value);
  if (!date) reasons.push(`${name} no es una fecha válida (${value})`);
  return date;
}

/**
 * Valida una fila del CSV sin tocar la base de datos (reglas de ADR-05 y CU-01 RN-06).
 * Normaliza lo seguro (`trim`, códigos en mayúsculas) y no corrige nada más: no inventa datos.
 * Los duplicados contra otras filas del archivo se detectan fuera, en el servicio de carga.
 */
export function validateCsvRow(fields: readonly string[]): CsvRowValidation {
  if (fields.length !== CSV_HEADER.length) {
    return {
      product: null,
      reasons: [`La fila tiene ${fields.length} columnas; se esperaban ${CSV_HEADER.length}`],
      warnings: [],
    };
  }

  const [id, description, upc, category, subcategory, dateAdded, updatedDate, addedBy, modifiedBy] =
    fields.map((field) => field.trim());
  const categoryCode = category.toUpperCase();
  const subCategoryCode = subcategory.toUpperCase();
  const reasons: string[] = [];

  if (upc === '') reasons.push('UpcCode es obligatorio');
  else if (/^\d+$/.test(upc) && !UPC_PATTERN.test(upc)) {
    reasons.push(`UpcCode debe tener 12 dígitos (tiene ${upc.length}: ${upc})`);
  } else if (!UPC_PATTERN.test(upc)) reasons.push(`UpcCode solo admite dígitos (${upc})`);

  if (categoryCode === '') reasons.push('CategoryCode es obligatorio');
  else if (!CATEGORY_CODE.test(categoryCode)) reasons.push(`CategoryCode con formato inválido (${categoryCode})`);

  if (subCategoryCode === '') reasons.push('SubCategoryCode es obligatorio');
  else if (!SUBCATEGORY_CODE.test(subCategoryCode)) {
    reasons.push(`SubCategoryCode con formato inválido (${subCategoryCode})`);
  } else if (categoryCode !== '' && subCategoryCode.split('-')[0] !== categoryCode) {
    reasons.push(`La subcategoría ${subCategoryCode} no pertenece a la categoría ${categoryCode}`);
  }

  const createdAt = parseDate('DateAdded', dateAdded, reasons);
  const updatedAt = parseDate('UpdatedDate', updatedDate, reasons);

  if (addedBy === '') reasons.push('AddedBy es obligatorio');
  if (modifiedBy === '') reasons.push('ModifiedBy es obligatorio');

  if (reasons.length > 0 || !createdAt || !updatedAt) return { product: null, reasons, warnings: [] };

  const warnings: string[] = [];
  if (description === '') warnings.push('UpcDescription vacía');
  if (!hasValidUpcCheckDigit(upc)) warnings.push('Dígito verificador UPC-A inválido');
  if (createdAt > updatedAt) warnings.push('DateAdded es posterior a UpdatedDate');

  const sourceId = /^\d+$/.test(id) ? Number(id) : null;
  if (sourceId === null) warnings.push(`Id no numérico (${id || 'vacío'}); se guarda sin referencia al origen`);

  return {
    product: {
      sourceId,
      upcCode: upc,
      upcDescription: description === '' ? null : description,
      categoryCode,
      subCategoryCode,
      createdAt,
      updatedAt,
      createdBy: addedBy,
      updatedBy: modifiedBy,
    },
    reasons: [],
    warnings,
  };
}
