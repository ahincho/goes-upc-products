/**
 * Variables de entorno de la API. Todas son obligatorias y no tienen valor por defecto:
 * un default escondería una variable que nadie configuró. Se crean con `pnpm env:init`.
 */
export interface Env {
  DATABASE_URL: string;
  API_PORT: number;
  /** Registra `POST /load` (sin token). Solo para la prueba; en producción, `false`. */
  LOAD_ENDPOINT_ENABLED: boolean;
  /** Secreto con el que la API firma y verifica los JWT. Nunca se toma del cliente (SEC-01). */
  JWT_SECRET: string;
  /** Vida del token, por ejemplo `8h` (SEC-03). */
  JWT_EXPIRES_IN: string;
  /** Único origen que puede llamar a la API desde el navegador (SEC-11). */
  CORS_ORIGIN: string;
  /** `development` agrega el detalle técnico a las respuestas 500 (SEC-08). */
  NODE_ENV: 'development' | 'production' | 'test';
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

  const jwtSecret = required(raw, 'JWT_SECRET', problems);
  if (jwtSecret !== undefined && Buffer.byteLength(jwtSecret) < 32) {
    // Mínimo de @nestjs/authentication para HS256: un secreto corto se adivina por fuerza bruta.
    problems.push('JWT_SECRET debe tener al menos 32 bytes');
  }

  const jwtExpiresIn = required(raw, 'JWT_EXPIRES_IN', problems);
  if (jwtExpiresIn !== undefined && !/^\d+[smhd]$/.test(jwtExpiresIn)) {
    problems.push('JWT_EXPIRES_IN debe ser un número seguido de s, m, h o d (por ejemplo 8h)');
  }

  const corsOrigin = required(raw, 'CORS_ORIGIN', problems);
  if (corsOrigin !== undefined && !/^https?:\/\/[^/\s]+$/.test(corsOrigin)) {
    problems.push('CORS_ORIGIN debe ser un origen como http://localhost:3001 (sin ruta)');
  }

  const nodeEnv = required(raw, 'NODE_ENV', problems);
  if (nodeEnv !== undefined && !['development', 'production', 'test'].includes(nodeEnv)) {
    problems.push('NODE_ENV debe ser development, production o test');
  }

  if (problems.length > 0) throw new InvalidEnvError(problems);
  return {
    DATABASE_URL: databaseUrl!,
    API_PORT: apiPort,
    LOAD_ENDPOINT_ENABLED: loadEndpoint === 'true',
    JWT_SECRET: jwtSecret!,
    JWT_EXPIRES_IN: jwtExpiresIn!,
    CORS_ORIGIN: corsOrigin!,
    NODE_ENV: nodeEnv as Env['NODE_ENV'],
  };
}
