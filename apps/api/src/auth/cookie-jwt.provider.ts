import { Injectable, type ExecutionContext } from '@nestjs/common';
import {
  AuthenticationError,
  AuthenticationProvider,
  AuthenticationRegistry,
  type AuthenticationResult,
  type JwtClaims,
} from '@nestjs/authentication';
import type { AppRequest, AuthUser } from '../common/app-request.js';
import { SecurityEvents, securityContext } from '../security/security-events.js';
import { UsersService } from '../users/users.service.js';
import { RevokedTokensService } from './revoked-tokens.service.js';
import { readCookie, SESSION_COOKIE } from './session-cookie.js';
import { SessionTokenVerifier } from './session-token.verifier.js';

/** `errorCode` del 401 de una sesión cerrada: el filtro de errores lo traduce. */
export const SESSION_REVOKED = 'session_revoked';

/**
 * Autentica con el JWT de la cookie httpOnly de sesión: lo verifica (SEC-01), comprueba que su sesión
 * no se haya cerrado (OWASP A07) y lee el usuario de la base.
 * El rol se lee de la base en cada petición: si a un usuario se le quita el rol admin, su sesión deja
 * de servir para escribir aunque el token no haya expirado (SEC-03).
 */
@Injectable()
export class CookieJwtAuth extends AuthenticationProvider<AuthUser, JwtClaims> {
  constructor(
    private readonly users: UsersService,
    private readonly sessionTokens: SessionTokenVerifier,
    private readonly revokedTokens: RevokedTokensService,
    private readonly securityEvents: SecurityEvents,
    registry: AuthenticationRegistry,
  ) {
    super();
    registry.registerProvider(this);
  }

  async authenticate(context: ExecutionContext): Promise<AuthenticationResult<AuthUser, JwtClaims> | null> {
    const token = readCookie(this.header(context, 'cookie'), SESSION_COOKIE);
    // Sin cookie no hay credenciales: el guard responde 401 «Falta…».
    if (!token) return null;
    // Firma, algoritmo, emisor, audiencia o expiración inválidos: JwtError → 401.
    const claims = await this.sessionTokens.verify(token);
    // La API siempre emite un jti; un token sin él no se podría revocar, así que no se acepta.
    if (!claims.jti) throw new AuthenticationError('token without jti');
    if (await this.revokedTokens.isRevoked(claims.jti)) {
      // Alguien usa una cookie de una sesión ya cerrada: puede ser una copia robada (SEG-11).
      const userId = Number(claims.sub);
      this.securityEvents.record('security.session.revoked_used', securityContext(context.switchToHttp().getRequest<AppRequest>()), {
        outcome: 'denied',
        ...(Number.isInteger(userId) ? { userId } : {}),
      });
      throw new AuthenticationError('session revoked', { code: SESSION_REVOKED });
    }
    const id = Number(claims.sub);
    const user = Number.isInteger(id) ? await this.users.findById(id) : null;
    if (!user) throw new AuthenticationError('unknown subject');
    return { user: { id: user.id, username: user.username, role: user.role }, session: claims };
  }
}
