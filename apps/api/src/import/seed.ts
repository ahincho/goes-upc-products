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

/**
 * Usuarios de prueba que exige el PDF (§7). Son credenciales públicas del enunciado, no secretos.
 * La contraseña se guarda como hash bcrypt (SEC-04).
 */
export const SEED_USERS: ReadonlyArray<{ username: string; password: string; role: UserRole }> = [
  { username: 'admin@prueba.local', password: 'Admin123!', role: UserRole.Admin },
  { username: 'manager@prueba.local', password: 'Manager123!', role: UserRole.Manager },
];

export const BCRYPT_ROUNDS = 10;
