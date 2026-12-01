import { SetMetadata } from '@nestjs/common';

export const SKIP_SECRET_HEADER = 'auth:skipSecretHeader';

/**
 * La ruta no exige `X-Jwt-Secret` (carga y raíz, que usa un operador y no el front).
 * Para no exigir token se usa `@Public()` de `@nestjs/authentication`.
 */
export const SkipSecretHeader = () => SetMetadata(SKIP_SECRET_HEADER, true);
