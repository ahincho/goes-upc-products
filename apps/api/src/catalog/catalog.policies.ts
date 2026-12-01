import { Policy } from '@nestjs/authorization';
import type { AuthUser } from '../common/app-request.js';
import { UserRole } from '../users/user-role.enum.js';

/**
 * Permisos del catálogo (HU-03 CA5, HU-04, API-08). Las habilidades reciben `null` para un invitado;
 * en la práctica no llega ninguno, porque la autenticación responde 401 antes.
 */
@Policy()
export class CatalogPolicy {
  /** Listar y ver productos, categorías y subcategorías: cualquier usuario autenticado. */
  view(user: AuthUser | null): boolean {
    return user !== null;
  }

  /** Registrar, editar y eliminar productos: solo el administrador. El manager recibe 403. */
  manage(user: AuthUser | null): boolean {
    return user?.role === UserRole.Admin;
  }
}
