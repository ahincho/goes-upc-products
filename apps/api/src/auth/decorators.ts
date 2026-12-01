import { SetMetadata } from '@nestjs/common';

export const SKIP_SECRET_HEADER = 'auth:skipSecretHeader';

/**
 * La ruta no exige `X-Jwt-Secret`: solo `/health`, que consulta el healthcheck de Docker (API-09).
 * Para no exigir token se usa `@Public()` de `@nestjs/authentication`.
 */
export const SkipSecretHeader = () => SetMetadata(SKIP_SECRET_HEADER, true);
