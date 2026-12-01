import type { AuthUser } from '../common/app-request.js';

/** Tipos de `@nestjs/authentication` para esta app: usuario de `@CurrentUser()` y tokens sin refresh. */
declare module '@nestjs/authentication' {
  interface AuthenticationTypes {
    user: AuthUser;
    refreshTokens: false;
  }
}

/** Emisor y audiencia de los tokens: se escriben al firmar y se exigen al verificar. */
export const TOKEN_ISSUER = 'catalogo-upc-api';
export const TOKEN_AUDIENCE = 'catalogo-upc-web';
