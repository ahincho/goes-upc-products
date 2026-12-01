import { parse } from 'csv-parse/sync';
import { CSV_HEADER } from './csv-row.validator.js';

export interface CsvRecord {
  /** Línea del archivo físico (la 1 es el encabezado). */
  lineNumber: number;
  /** El texto original de la fila, sin normalizar. */
  raw: string;
  fields: string[];
}

export class CsvFormatError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'CsvFormatError';
  }
}

/**
 * Lee el CSV con un parser RFC 4180 real (comillas y comas dentro de campos, CSV-11) y conserva el
 * orden físico, el número de línea y el texto original de cada fila. No descarta filas con un número
 * de columnas distinto: las devuelve para que queden en cuarentena (CSV-12).
 */
export function readCsv(content: string): CsvRecord[] {
  const parsed = parse(content, {
    bom: true,
    raw: true,
    info: true,
    relax_column_count: true,
    skip_empty_lines: true,
  }) as unknown as Array<{ record: string[]; raw: string; info: { lines: number } }>;

  const [header, ...rows] = parsed;
  const headerFields = header?.record.map((field) => field.trim()) ?? [];
  if (headerFields.join(',') !== CSV_HEADER.join(',')) {
    throw new CsvFormatError(
      `El encabezado del CSV no coincide. Se esperaba: ${CSV_HEADER.join(',')}. Se encontró: ${headerFields.join(',')}`,
    );
  }

  return rows.map(({ record, raw, info }) => ({
    lineNumber: info.lines,
    raw: raw.replace(/\r?\n$/, ''),
    fields: record,
  }));
}
