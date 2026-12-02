import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtError, TokenService, type JwtClaims } from '@nestjs/authentication';
import bcrypt from 'bcryptjs';
import type { AuthUser } from '../common/app-request.js';
import { UsersService } from '../users/users.service.js';
import { LoginAttemptsService, TooManyLoginAttemptsException } from './login-attempts.service.js';
import { RevokedTokensService } from './revoked-tokens.service.js';
import { SessionTokenVerifier } from './session-token.verifier.js';
import './auth-types.js';

export const INVALID_CREDENTIALS = 'Usuario o contraseña incorrectos';

/** Hash con el que se compara cuando el usuario no existe, para que la respuesta tarde lo mismo. */
const DUMMY_HASH = bcrypt.hashSync('usuario-inexistente', 10);

export interface LoginResult {
  token: string;
  /** Segundos hasta que expira la sesión. */
  expiresIn: number;
  user: AuthUser;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly users: UsersService,
    private readonly tokens: TokenService,
    private readonly sessionTokens: SessionTokenVerifier,
    private readonly revokedTokens: RevokedTokensService,
    private readonly loginAttempts: LoginAttemptsService,
  ) {}

  /**
   * Cierra la sesión del token: lo revoca hasta su expiración, así que una copia de la cookie deja de
   * servir (OWASP A07). Solo esa sesión: las de otros navegadores con el mismo usuario siguen.
   * Un token ausente, vencido o inválido no tiene nada que revocar: el cierre igual borra la cookie.
   */
  async logout(token: string | undefined): Promise<void> {
    if (!token) return;
    let claims: JwtClaims;
    try {
      claims = await this.sessionTokens.verify(token);
    } catch (error) {
      if (error instanceof JwtError) return;
      throw error;
    }
    const userId = Number(claims.sub);
    if (!claims.jti || claims.exp === undefined || !Number.isInteger(userId)) return;
    await this.revokedTokens.revoke(claims.jti, userId, new Date(claims.exp * 1000));
  }

  /**
   * Compara la contraseña con su hash bcrypt (HU-01 CA6) y emite el JWT con `TokenService`.
   * Un solo mensaje para usuario inexistente y contraseña incorrecta, y el mismo tiempo de respuesta
   * en los dos casos: no se puede averiguar qué usuarios existen (SEC-10).
   *
   * Una cuenta con demasiados fallos recientes responde 429 antes de mirar la contraseña, aunque sea
   * la correcta: si no, el atacante seguiría probando (SEG-10).
   */
  async login(username: string, password: string): Promise<LoginResult> {
    const retryAfterMs = this.loginAttempts.retryAfterMs(username);
    if (retryAfterMs > 0) throw new TooManyLoginAttemptsException(retryAfterMs);

    const user = await this.users.findByUsername(username);
    const valid = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);
    if (!user || !valid) {
      this.loginAttempts.recordFailure(username);
      throw new UnauthorizedException(INVALID_CREDENTIALS);
    }
    this.loginAttempts.recordSuccess(username);

    const { accessToken, expiresIn } = await this.tokens.issue(String(user.id), {
      method: 'password',
      claims: { username: user.username, role: user.role, amr: ['pwd'] },
    });
    return { token: accessToken, expiresIn, user: { id: user.id, username: user.username, role: user.role } };
  }
}
