import { resolve } from 'node:path';

/**
 * Raíz del monorepo. `src/config` (con tsx o Vitest) y `dist/config` (compilado) están a la misma
 * profundidad, así que la ruta relativa sirve en los dos casos.
 */
export const REPO_ROOT = resolve(import.meta.dirname, '../../../..');

/** `.env` de la raíz: lo crea `pnpm env:init` desde `.env.example`. */
export const ROOT_ENV_FILE = resolve(REPO_ROOT, '.env');

/** CSV entregado con la prueba: la fuente de la carga inicial. */
export const DEFAULT_CSV_FILE = resolve(REPO_ROOT, 'data/productos.csv');
