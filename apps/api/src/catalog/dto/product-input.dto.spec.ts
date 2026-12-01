import { BadRequestException } from '@nestjs/common';
import type { FieldError } from '../../common/all-exceptions.filter.js';
import { createValidationPipe } from '../../common/validation.pipe.js';
import { ProductInputDto } from './product-input.dto.js';

const valid = { upcCode: '778100434956', upcDescription: 'Leche entera', categoryCode: 'CAT01', subCategoryCode: 'SUB0101' };

/** Pasa el body por el mismo pipe global que usa la API. */
function validate(body: Record<string, unknown>): Promise<ProductInputDto> {
  return createValidationPipe().transform(body, { type: 'body', metatype: ProductInputDto });
}

/** Devuelve los errores por campo del 400, o falla si el body se aceptó. */
async function fieldErrors(body: Record<string, unknown>): Promise<FieldError[]> {
  const error: unknown = await validate(body).then(
    () => expect.fail('the body should have been rejected'),
    (rejection: unknown) => rejection,
  );
  expect(error).toBeInstanceOf(BadRequestException);
  const response = (error as BadRequestException).getResponse() as { message: string; details: FieldError[] };
  expect(response.message).toBe('Datos inválidos');
  return response.details;
}

describe('ProductInputDto', () => {
  it('accepts a valid product and normalizes the codes', async () => {
    const dto = await validate({ ...valid, upcCode: ' 778100434956 ', categoryCode: 'cat01', subCategoryCode: ' sub0101 ' });
    expect(dto).toBeInstanceOf(ProductInputDto);
    expect(dto).toMatchObject({ upcCode: '778100434956', categoryCode: 'CAT01', subCategoryCode: 'SUB0101' });
  });

  it('requires upcCode, categoryCode and subCategoryCode with one message per field (HU-02 CA4)', async () => {
    const details = await fieldErrors({ upcDescription: 'Sin códigos' });
    expect(details).toHaveLength(3);
    expect(details).toEqual(
      expect.arrayContaining([
        { field: 'upcCode', message: 'upcCode es obligatorio' },
        { field: 'categoryCode', message: 'categoryCode es obligatorio' },
        { field: 'subCategoryCode', message: 'subCategoryCode es obligatorio' },
      ]),
    );
  });

  it.each(['upcCode', 'categoryCode', 'subCategoryCode'])('treats a blank %s as missing', async (field) => {
    await expect(fieldErrors({ ...valid, [field]: '   ' })).resolves.toEqual([
      { field, message: `${field} es obligatorio` },
    ]);
  });

  it.each([
    ['11 digits', '78100434956'],
    ['13 digits', '0778100434956'],
    ['a letter O instead of a zero', '7781OO434956'],
    ['scientific notation', '7.78100E+11'],
  ])('rejects a UPC with %s', async (_case, upcCode) => {
    await expect(fieldErrors({ ...valid, upcCode })).resolves.toEqual([
      { field: 'upcCode', message: 'upcCode debe tener exactamente 12 dígitos' },
    ]);
  });

  it('rejects audit fields and the session token sent by the client (SEC-06, SEC-09)', async () => {
    const details = await fieldErrors({ ...valid, addedBy: 'falso', modifiedBy: 'falso', token: 'eyJ...' });
    expect(details.map(({ field }) => field).sort()).toEqual(['addedBy', 'modifiedBy', 'token']);
    expect(details).toContainEqual({ field: 'addedBy', message: 'addedBy no es un campo permitido' });
  });
});
