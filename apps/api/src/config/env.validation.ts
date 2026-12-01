/**
 * Variables de entorno de la API. Todas son obligatorias y no tienen valor por defecto:
 * un default escondería una variable que nadie configuró. Se crean con `pnpm env:init`.
 */
export interface Env {
  DATABASE_URL: string;
  API_PORT: number;
  /** Registra `POST /load` (sin token). Solo para la prueba; en producción, `false`. */
  LOAD_ENDPOINT_ENABLED: boolean;
}

export class InvalidEnvError extends Error {
  constructor(readonly problems: string[]) {
    super(
      `Configuración inválida. Revisa el .env de la raíz (pnpm env:init lo crea desde .env.example):\n` +
        problems.map((p) => `  - ${p}`).join('\n'),
    );
    this.name = 'InvalidEnvError';
  }
}

function required(raw: Record<string, unknown>, name: string, problems: string[]): string | undefined {
  const value = raw[name];
  if (typeof value !== 'string' || value.trim() === '') {
    problems.push(`${name} es obligatoria`);
    return undefined;
  }
  return value.trim();
}

export function validateEnv(raw: Record<string, unknown>): Env {
  const problems: string[] = [];

  const databaseUrl = required(raw, 'DATABASE_URL', problems);
  if (databaseUrl !== undefined && !/^postgres(ql)?:\/\//.test(databaseUrl)) {
    problems.push('DATABASE_URL debe empezar con postgres:// o postgresql://');
  }

  const apiPortRaw = required(raw, 'API_PORT', problems);
  const apiPort = Number(apiPortRaw);
  if (apiPortRaw !== undefined && !(Number.isInteger(apiPort) && apiPort >= 1 && apiPort <= 65535)) {
    problems.push('API_PORT debe ser un entero entre 1 y 65535');
  }

  const loadEndpoint = required(raw, 'LOAD_ENDPOINT_ENABLED', problems);
  if (loadEndpoint !== undefined && loadEndpoint !== 'true' && loadEndpoint !== 'false') {
    problems.push('LOAD_ENDPOINT_ENABLED debe ser true o false');
  }

  if (problems.length > 0) throw new InvalidEnvError(problems);
  return { DATABASE_URL: databaseUrl!, API_PORT: apiPort, LOAD_ENDPOINT_ENABLED: loadEndpoint === 'true' };
}
