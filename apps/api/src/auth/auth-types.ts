import type { AuthUser } from '../common/app-request.js';

/** Tipos de `@nestjs/authentication` para esta app: usuario de `@CurrentUser()` y tokens sin refresh. */
declare module '@nestjs/authentication' {
  interface AuthenticationTypes {
    user: AuthUser;
    refreshTokens: false;
  }
}
