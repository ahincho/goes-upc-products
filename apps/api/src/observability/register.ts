/**
 * Arranca la telemetría antes que Nest. Tiene que ser el primer import de `main.ts`:
 *
 * ```ts
 * import './observability/register.js';
 * ```
 *
 * La instrumentación solo engancha los módulos que se cargan después (`http`, `pg`). Si se carga
 * tarde, las trazas no aparecen y nada avisa.
 *
 * Corre antes que `ConfigModule`, así que lee el `.env` de la raíz por su cuenta. Las variables
 * que ya están en el entorno (las del compose, por ejemplo) tienen prioridad.
 */
import { existsSync } from 'node:fs';
import { ROOT_ENV_FILE } from '../config/env.paths.js';
import { readTelemetryConfig } from './telemetry-config.js';
import { startTelemetry } from './telemetry.js';

if (existsSync(ROOT_ENV_FILE)) process.loadEnvFile(ROOT_ENV_FILE);
startTelemetry(readTelemetryConfig(process.env));
