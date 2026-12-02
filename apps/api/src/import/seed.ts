import { UserRole } from '../users/user-role.enum.js';

/**
 * Nombres de categorías: el CSV solo trae códigos. Diccionario fijo documentado como supuesto (DB-02).
 * Una categoría que no esté aquí se crea sin nombre.
 */
export const CATEGORY_NAMES: Readonly<Record<string, string>> = {
  BEB: 'Bebidas',
  LAC: 'Lácteos',
  LIM: 'Limpieza',
  PAN: 'Panadería',
  SNK: 'Snacks',
};

/** Contraseñas de los usuarios semilla, tomadas de `SEED_ADMIN_PASSWORD` y `SEED_MANAGER_PASSWORD`. */
export interface SeedPasswords {
  admin: string;
  manager: string;
}

/** Token de inyección de las contraseñas semilla: la carga no lee la configuración por su cuenta. */
export const SEED_PASSWORDS = Symbol('SEED_PASSWORDS');

/**
 * Contraseñas que publica el PDF (§7) para los usuarios de prueba. Sirven en desarrollo y en las
 * pruebas; `validateEnv` las rechaza con `NODE_ENV=production` (SEG-09).
 */
export const PUBLIC_SEED_PASSWORDS: readonly string[] = ['Admin123!', 'Manager123!'];

/**
 * Usuarios de prueba que exige el PDF (§7), con la contraseña que da la configuración. La
 * contraseña se guarda como hash bcrypt (SEC-04).
 */
export function seedUsers(passwords: SeedPasswords): ReadonlyArray<{ username: string; password: string; role: UserRole }> {
  return [
    { username: 'admin@prueba.local', password: passwords.admin, role: UserRole.Admin },
    { username: 'manager@prueba.local', password: passwords.manager, role: UserRole.Manager },
  ];
}

export const BCRYPT_ROUNDS = 10;
