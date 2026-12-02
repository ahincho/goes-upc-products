import { Injectable } from '@nestjs/common';
import { InjectPinoLogger, PinoLogger } from 'nestjs-pino';
import type { AppRequest, AuthUser } from '../common/app-request.js';

/**
 * Eventos de seguridad (SEG-11, OWASP A09): lo que hace falta para investigar un incidente, como un
 * log estructurado aparte de los logs HTTP. Cada evento lleva quién, desde qué IP, con qué
 * `requestId` y con qué resultado. Nunca la contraseña, el token ni la cookie.
 */
export type SecurityEventName =
  | 'security.login.succeeded'
  | 'security.login.failed'
  | 'security.login.blocked'
  | 'security.logout'
  | 'security.session.revoked_used'
  | 'security.access.denied'
  | 'security.product.created'
  | 'security.product.updated'
  | 'security.product.deleted'
  | 'security.catalog.loaded';

export type SecurityOutcome = 'success' | 'failure' | 'blocked' | 'denied';

/** De dónde viene la petición. Se toma del request en el controlador o el guard. */
export interface SecurityContext {
  ip: string | undefined;
  requestId: string;
}

/** Datos propios de cada evento. Ninguno puede ser un secreto. */
export interface SecurityEventFields {
  outcome: SecurityOutcome;
  userId?: number;
  username?: string;
  /** Motivo de un fallo, para quien investiga: nunca se devuelve al cliente. */
  reason?: string;
  productId?: number;
  upcCode?: string;
  method?: string;
  path?: string;
  products?: { inserted: number; skipped: number };
}

/** Largo máximo de un nombre de usuario en el log: el login acepta hasta 255 caracteres. */
const MAX_LOGGED_USERNAME = 64;

export function securityContext(req: Pick<AppRequest, 'ip' | 'requestId'>): SecurityContext {
  return { ip: req.ip, requestId: req.requestId };
}

/** El usuario de la sesión, en los campos de un evento. */
export function actor(user: AuthUser): Pick<SecurityEventFields, 'userId' | 'username'> {
  return { userId: user.id, username: user.username };
}

@Injectable()
export class SecurityEvents {
  constructor(@InjectPinoLogger('Security') private readonly logger: PinoLogger) {}

  record(event: SecurityEventName, context: SecurityContext, fields: SecurityEventFields): void {
    const username = fields.username?.slice(0, MAX_LOGGED_USERNAME);
    const entry = { event, ...fields, ...(username === undefined ? {} : { username }), ip: context.ip, requestId: context.requestId };
    // Un fallo o un rechazo se registran como advertencia: son los que se buscan al investigar.
    if (fields.outcome === 'success') this.logger.info(entry, event);
    else this.logger.warn(entry, event);
  }
}
