import type { CsvRecord } from './csv-reader.js';
import { validateCsvRow, type CsvProduct } from './csv-row.validator.js';

export interface ClassifiedRow {
  lineNumber: number;
  raw: string;
  /** `Id` del CSV tal como vino, para el resumen. */
  sourceId: string;
  product: CsvProduct | null;
  reasons: string[];
  warnings: string[];
}

/**
 * Aplica el validador a cada fila y, en el orden del archivo, las reglas que dependen de las filas
 * anteriores: fila idéntica a otra (CSV-02) y UPC repetido, donde gana la primera aparición (CSV-04).
 */
export function classifyRows(records: readonly CsvRecord[]): ClassifiedRow[] {
  const firstLineByRaw = new Map<string, number>();
  const firstLineByUpc = new Map<string, number>();

  return records.map(({ lineNumber, raw, fields }) => {
    const sourceId = (fields[0] ?? '').trim();
    const duplicateOf = firstLineByRaw.get(raw);
    if (duplicateOf !== undefined) {
      return {
        lineNumber,
        raw,
        sourceId,
        product: null,
        reasons: [`Fila idéntica a la línea ${duplicateOf} (duplicado exacto)`],
        warnings: [],
      };
    }
    firstLineByRaw.set(raw, lineNumber);

    const { product, reasons, warnings } = validateCsvRow(fields);
    if (!product) return { lineNumber, raw, sourceId, product: null, reasons, warnings: [] };

    const upcLine = firstLineByUpc.get(product.upcCode);
    if (upcLine !== undefined) {
      return {
        lineNumber,
        raw,
        sourceId,
        product: null,
        reasons: [`UPC ${product.upcCode} repetido (ya cargado en la línea ${upcLine})`],
        warnings: [],
      };
    }
    firstLineByUpc.set(product.upcCode, lineNumber);
    return { lineNumber, raw, sourceId, product, reasons: [], warnings };
  });
}
