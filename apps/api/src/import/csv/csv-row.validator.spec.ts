import { validateCsvRow } from './csv-row.validator.js';

// Fila válida de referencia; cada prueba cambia un solo campo.
const base = [
  '2',
  'Leche Entera 1L',
  '778100434956',
  'LAC',
  'LAC-LEC',
  '2026-01-19T13:52:50Z',
  '2026-01-31T14:36:50Z',
  'mrivera',
  'kmartinez',
];
const withField = (index: number, value: string) => base.map((field, i) => (i === index ? value : field));

describe('validateCsvRow', () => {
  it('accepts a valid row and returns the normalized product', () => {
    const { product, reasons, warnings } = validateCsvRow(base);
    expect(reasons).toEqual([]);
    expect(warnings).toEqual([]);
    expect(product).toEqual({
      sourceId: 2,
      upcCode: '778100434956',
      upcDescription: 'Leche Entera 1L',
      categoryCode: 'LAC',
      subCategoryCode: 'LAC-LEC',
      createdAt: new Date('2026-01-19T13:52:50Z'),
      updatedAt: new Date('2026-01-31T14:36:50Z'),
      createdBy: 'mrivera',
      updatedBy: 'kmartinez',
    });
  });

  it('keeps the leading zero of a 12-digit UPC (CSV-05, Id 102)', () => {
    expect(validateCsvRow(withField(2, '010433218194')).product?.upcCode).toBe('010433218194');
  });

  it.each([
    ['an 11-digit UPC (CSV-05, Id 103)', '10433218194', 'UpcCode debe tener 12 dígitos (tiene 11: 10433218194)'],
    ['a UPC in scientific notation (CSV-06)', '4.24E+11', 'UpcCode solo admite dígitos (4.24E+11)'],
    ['a UPC with the letter O (CSV-07)', '32871O122691', 'UpcCode solo admite dígitos (32871O122691)'],
    ['an empty UPC', '', 'UpcCode es obligatorio'],
  ])('rejects %s', (_case, upc, reason) => {
    expect(validateCsvRow(withField(2, upc))).toEqual({ product: null, reasons: [reason], warnings: [] });
  });

  it('trims spaces around the UPC (CSV-09)', () => {
    expect(validateCsvRow(withField(2, ' 863794026546 ')).product?.upcCode).toBe('863794026546');
  });

  it('upper-cases category and subcategory codes (CSV-10)', () => {
    const fields = withField(3, 'lac').map((f, i) => (i === 4 ? 'lac-yog' : f));
    expect(validateCsvRow(fields).product).toMatchObject({ categoryCode: 'LAC', subCategoryCode: 'LAC-YOG' });
  });

  it('rejects a row with 10 columns (CSV-12)', () => {
    expect(validateCsvRow([...base, 'extra']).reasons).toEqual(['La fila tiene 10 columnas; se esperaban 9']);
  });

  it('rejects a subcategory from another category (CSV-14)', () => {
    expect(validateCsvRow(withField(3, 'BEB')).reasons).toEqual([
      'La subcategoría LAC-LEC no pertenece a la categoría BEB',
    ]);
  });

  it.each([
    ['an empty category (CSV-15)', 3, 'CategoryCode es obligatorio'],
    ['an empty subcategory (CSV-16)', 4, 'SubCategoryCode es obligatorio'],
    ['an empty AddedBy', 7, 'AddedBy es obligatorio'],
  ])('rejects %s', (_case, index, reason) => {
    expect(validateCsvRow(withField(index, '')).reasons).toEqual([reason]);
  });

  it('rejects a date that does not exist instead of rolling it over (CSV-17)', () => {
    expect(validateCsvRow(withField(5, '2026-02-30T10:00:00Z')).reasons).toEqual([
      'DateAdded no es una fecha válida (2026-02-30T10:00:00Z)',
    ]);
  });

  it('rejects a date in another format (CSV-18)', () => {
    expect(validateCsvRow(withField(5, '15/03/2026 10:00')).reasons).toEqual([
      'DateAdded no tiene el formato YYYY-MM-DDTHH:mm:ssZ (15/03/2026 10:00)',
    ]);
  });

  it.each([
    ['an invalid UPC-A check digit (CSV-08)', 2, '600133890832', 'Dígito verificador UPC-A inválido'],
    ['an empty description (CSV-13)', 1, '', 'UpcDescription vacía'],
    ['DateAdded after UpdatedDate (CSV-19)', 5, '2026-06-20T00:00:00Z', 'DateAdded es posterior a UpdatedDate'],
  ])('loads with a warning: %s', (_case, index, value, warning) => {
    const { product, warnings } = validateCsvRow(withField(index, value));
    expect(product).not.toBeNull();
    expect(warnings).toEqual([warning]);
  });
});
