import { Injectable, UnauthorizedException } from '@nestjs/common';
import { TokenService } from '@nestjs/authentication';
import bcrypt from 'bcryptjs';
import { UsersService } from '../users/users.service.js';
import './auth-types.js';

export interface LoginResponse {
  accessToken: string;
  /** Segundos hasta que expira el token. */
  expiresIn: number;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly users: UsersService,
    private readonly tokens: TokenService,
  ) {}

  /**
   * Compara la contraseña con su hash bcrypt (el que guarda la carga, HU-01 CA6) y emite el token con
   * `TokenService`. El token lleva el rol porque el PDF lo pide y el front lo usa para mostrar u ocultar
   * acciones; la API no confía en él: `JwtAuth` vuelve a leer el rol de la base.
   * Los mensajes distinguen usuario inexistente y contraseña incorrecta, como pide HU-03 CA2; el
   * riesgo de enumerar usuarios se mitiga con el límite de intentos del login (SEC-10).
   */
  async login(username: string, password: string): Promise<LoginResponse> {
    const user = await this.users.findByUsername(username);
    if (!user) throw new UnauthorizedException('El usuario no existe');
    if (!(await bcrypt.compare(password, user.passwordHash))) {
      throw new UnauthorizedException('La contraseña es incorrecta');
    }
    const { accessToken, expiresIn } = await this.tokens.issue(String(user.id), {
      method: 'password',
      claims: { username: user.username, role: user.role, amr: ['pwd'] },
    });
    return { accessToken, expiresIn };
  }
}
