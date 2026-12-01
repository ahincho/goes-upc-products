import { resolve } from 'node:path';

/**
 * Ruta del `.env` de la raíz del monorepo. `src/config` (con tsx o Vitest) y `dist/config`
 * (compilado) están a la misma profundidad, así que la ruta relativa sirve en los dos casos.
 */
export const ROOT_ENV_FILE = resolve(import.meta.dirname, '../../../../.env');
