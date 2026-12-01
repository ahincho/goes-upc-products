import { BadRequestException, ValidationPipe, type ValidationError } from '@nestjs/common';
import type { FieldError } from './all-exceptions.filter.js';

function flatten(errors: ValidationError[], parent = ''): FieldError[] {
  return errors.flatMap((error) => {
    const field = parent ? `${parent}.${error.property}` : error.property;
    const own = Object.entries(error.constraints ?? {}).map(([constraint, message]) => ({
      field,
      // El único mensaje que class-validator genera solo (forbidNonWhitelisted) viene en inglés.
      message: constraint === 'whitelistValidation' ? `${field} no es un campo permitido` : message,
    }));
    return [...own, ...flatten(error.children ?? [], field)];
  });
}

/**
 * Validación global: descarta propiedades no declaradas y rechaza las desconocidas, con un error por
 * campo para que el front lo muestre junto a cada input (HU-02 CA4, API-06).
 */
export function createValidationPipe(): ValidationPipe {
  return new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
    // Un mensaje por campo: el primero que falla, en el orden en que se declaran los decoradores.
    stopAtFirstError: true,
    exceptionFactory: (errors) =>
      new BadRequestException({ message: 'Datos inválidos', details: flatten(errors) }),
  });
}
