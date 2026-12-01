import { Injectable } from '@nestjs/common';
import { AuthenticationRegistry, JwtBearerProvider, type JwtClaims } from '@nestjs/authentication';
import type { AuthUser } from '../common/app-request.js';
import { UsersService } from '../users/users.service.js';
import './auth-types.js';

/**
 * Verifica `Authorization: Bearer <jwt>` con las opciones de `accessToken` del módulo: el secreto de
 * la API (nunca el que envía el cliente, SEC-01), HS256, emisor, audiencia y expiración.
 * El rol se lee de la base en cada petición: si a un usuario se le quita el rol admin, su token deja
 * de servir para escribir aunque no haya expirado (SEC-03).
 */
@Injectable()
export class JwtAuth extends JwtBearerProvider<AuthUser> {
  constructor(
    private readonly users: UsersService,
    registry: AuthenticationRegistry,
  ) {
    super({ realm: 'catalogo-upc' });
    registry.registerProvider(this);
  }

  /** `null` (usuario borrado o `sub` inválido) rechaza el token con 401. */
  protected async validate(claims: JwtClaims): Promise<AuthUser | null> {
    const id = Number(claims.sub);
    if (!Number.isInteger(id)) return null;
    const user = await this.users.findById(id);
    return user ? { id: user.id, username: user.username, role: user.role } : null;
  }
}
