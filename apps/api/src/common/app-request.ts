import type { Request } from 'express';
import type { UserRole } from '../users/user-role.enum.js';

/** Usuario autenticado, tomado del JWT ya verificado. */
export interface AuthUser {
  id: number;
  username: string;
  role: UserRole;
}

export interface AppRequest extends Request {
  /** Identificador de la petición: viaja en `X-Request-Id`, en los errores y en los logs (ADR-06). */
  requestId: string;
  user?: AuthUser;
}
