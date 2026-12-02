// Punto de entrada del CLI de TypeORM (pnpm db:migrate). La API no importa este archivo.
import { existsSync } from 'node:fs';
import { DataSource } from 'typeorm';
import { ROOT_ENV_FILE } from '../config/env.paths.js';
import { validateEnv } from '../config/env.validation.js';
import { buildDataSourceOptions } from './data-source.options.js';

// Las variables ya definidas en el entorno tienen prioridad: loadEnvFile no las sobrescribe.
if (existsSync(ROOT_ENV_FILE)) process.loadEnvFile(ROOT_ENV_FILE);

/** La configuración ya validada, que también usa `pnpm load`. */
export const env = validateEnv(process.env);

export default new DataSource(buildDataSourceOptions(env.DATABASE_URL));
