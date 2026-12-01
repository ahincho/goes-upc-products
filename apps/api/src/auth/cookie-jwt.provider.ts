import { Injectable, type ExecutionContext } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  AuthenticationError,
  AuthenticationProvider,
  AuthenticationRegistry,
  JwtVerifier,
  type AuthenticationResult,
  type JwtClaims,
} from '@nestjs/authentication';
import type { AuthUser } from '../common/app-request.js';
import type { Env } from '../config/env.validation.js';
import { UsersService } from '../users/users.service.js';
import { TOKEN_AUDIENCE, TOKEN_ISSUER } from './auth-types.js';
import { readCookie, SESSION_COOKIE } from './session-cookie.js';

/**
 * Autentica con el JWT de la cookie httpOnly de sesión. Lo verifica con el secreto de la API
 * (nunca uno que envíe el cliente, SEC-01), HS256, emisor, audiencia y expiración.
 * El rol se lee de la base en cada petición: si a un usuario se le quita el rol admin, su sesión deja
 * de servir para escribir aunque el token no haya expirado (SEC-03).
 */
@Injectable()
export class CookieJwtAuth extends AuthenticationProvider<AuthUser, JwtClaims> {
  private readonly verifier: JwtVerifier;

  constructor(
    private readonly users: UsersService,
    config: ConfigService<Env, true>,
    registry: AuthenticationRegistry,
  ) {
    super();
    this.verifier = new JwtVerifier({
      key: config.get('JWT_SECRET', { infer: true }),
      algorithms: ['HS256'],
      issuer: TOKEN_ISSUER,
      audience: TOKEN_AUDIENCE,
    });
    registry.registerProvider(this);
  }

  async authenticate(context: ExecutionContext): Promise<AuthenticationResult<AuthUser, JwtClaims> | null> {
    const token = readCookie(this.header(context, 'cookie'), SESSION_COOKIE);
    // Sin cookie no hay credenciales: el guard responde 401 «Falta…».
    if (!token) return null;
    // Firma, algoritmo, emisor, audiencia o expiración inválidos: JwtError → 401.
    const claims = await this.verifier.verify(token);
    const id = Number(claims.sub);
    const user = Number.isInteger(id) ? await this.users.findById(id) : null;
    if (!user) throw new AuthenticationError('unknown subject');
    return { user: { id: user.id, username: user.username, role: user.role }, session: claims };
  }
}
