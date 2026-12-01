import { Transform } from 'class-transformer';
import { Allow, IsNotEmpty, IsOptional, IsString, Matches, MaxLength } from 'class-validator';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);
const upper = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim().toUpperCase() : value);

/**
 * Body de `POST /products` y `PUT /products/:id` (reemplazo completo, API-04). UPC, categoría y
 * subcategoría son obligatorios al crear y al editar (PDF §6).
 * Con `stopAtFirstError`, class-validator evalúa los decoradores de abajo hacia arriba: el de
 * obligatorio va último para que sea el primero en reportarse.
 */
export class ProductInputDto {
  @Matches(/^\d{12}$/, { message: 'upcCode debe tener exactamente 12 dígitos' })
  @IsString({ message: 'upcCode debe ser texto' })
  @IsNotEmpty({ message: 'upcCode es obligatorio' })
  @Transform(trim)
  upcCode: string;

  /** Opcional: el PDF no la declara obligatoria (CSV-13). Vacía se guarda como nula. */
  @IsOptional()
  @MaxLength(255, { message: 'upcDescription admite hasta 255 caracteres' })
  @IsString({ message: 'upcDescription debe ser texto' })
  @Transform(trim)
  upcDescription?: string | null;

  @MaxLength(20, { message: 'categoryCode admite hasta 20 caracteres' })
  @IsString({ message: 'categoryCode debe ser texto' })
  @IsNotEmpty({ message: 'categoryCode es obligatorio' })
  @Transform(upper)
  categoryCode: string;

  @MaxLength(30, { message: 'subCategoryCode admite hasta 30 caracteres' })
  @IsString({ message: 'subCategoryCode debe ser texto' })
  @IsNotEmpty({ message: 'subCategoryCode es obligatorio' })
  @Transform(upper)
  subCategoryCode: string;

  /*
   * Campos de auditoría que el PDF pide enviar desde el formulario (HU-02 CA7). Se aceptan para no
   * romper ese contrato, pero se ignoran: la API pone la hora del servidor y el usuario del token (SEC-09).
   */
  @Allow() dateAdded?: unknown;
  @Allow() addedBy?: unknown;
  @Allow() updatedDate?: unknown;
  @Allow() modifiedBy?: unknown;
}
