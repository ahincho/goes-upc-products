import { readFileSync } from 'node:fs';
import { DEFAULT_CSV_FILE } from '../../config/env.paths.js';
import { classifyRows } from './classify-rows.js';
import { readCsv } from './csv-reader.js';

const row = (id: string, upc: string, description = 'Producto') =>
  `${id},${description},${upc},BEB,BEB-AGU,2026-01-01T00:00:00Z,2026-01-02T00:00:00Z,a,b`;

describe('classifyRows', () => {
  it('rejects an exact duplicate line (CSV-02)', () => {
    const records = readCsv(['Id,UpcDescription,UpcCode,CategoryCode,SubCategoryCode,DateAdded,UpdatedDate,AddedBy,ModifiedBy', row('1', '778100434956'), row('1', '778100434956')].join('\n'));
    const [, second] = classifyRows(records);
    expect(second.reasons).toEqual(['Fila idéntica a la línea 2 (duplicado exacto)']);
  });

  it('keeps the first appearance of a repeated UPC (CSV-04)', () => {
    const records = readCsv(['Id,UpcDescription,UpcCode,CategoryCode,SubCategoryCode,DateAdded,UpdatedDate,AddedBy,ModifiedBy', row('9', '731135748917', 'Pack'), row('101', '731135748917', 'Natural')].join('\n'));
    const [first, second] = classifyRows(records);
    expect(first.product?.upcDescription).toBe('Pack');
    expect(second.reasons).toEqual(['UPC 731135748917 repetido (ya cargado en la línea 2)']);
  });

  it('classifies the delivered CSV as documented in CU-01', () => {
    const rows = classifyRows(readCsv(readFileSync(DEFAULT_CSV_FILE, 'utf8')));
    expect(rows).toHaveLength(120);
    expect(rows.filter((r) => r.product).length).toBe(109);
    expect(rows.filter((r) => !r.product).map((r) => r.lineNumber)).toEqual([11, 17, 32, 39, 45, 81, 86, 91, 101, 106, 116]);
    expect(rows.filter((r) => r.product && r.warnings.length).map((r) => r.lineNumber)).toEqual([49, 76, 111]);
  });
});
