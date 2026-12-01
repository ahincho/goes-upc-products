import { Injectable, UnauthorizedException } from '@nestjs/common';
import { TokenService } from '@nestjs/authentication';
import bcrypt from 'bcryptjs';
import type { AuthUser } from '../common/app-request.js';
import { UsersService } from '../users/users.service.js';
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
  ) {}

  /**
   * Compara la contraseña con su hash bcrypt (HU-01 CA6) y emite el JWT con `TokenService`.
   * Un solo mensaje para usuario inexistente y contraseña incorrecta, y el mismo tiempo de respuesta
   * en los dos casos: no se puede averiguar qué usuarios existen (SEC-10).
   */
  async login(username: string, password: string): Promise<LoginResult> {
    const user = await this.users.findByUsername(username);
    const valid = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);
    if (!user || !valid) throw new UnauthorizedException(INVALID_CREDENTIALS);

    const { accessToken, expiresIn } = await this.tokens.issue(String(user.id), {
      method: 'password',
      claims: { username: user.username, role: user.role, amr: ['pwd'] },
    });
    return { token: accessToken, expiresIn, user: { id: user.id, username: user.username, role: user.role } };
  }
}
