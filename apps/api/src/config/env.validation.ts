import { PUBLIC_SEED_PASSWORDS } from '../import/seed.js';

/**
 * Variables de entorno de la API. Todas son obligatorias y no tienen valor por defecto:
 * un default escondería una variable que nadie configuró. Se crean con `pnpm env:init`.
 */
export interface Env {
  DATABASE_URL: string;
  API_PORT: number;
  /** Secreto con el que la API firma y verifica los JWT. Nunca se toma del cliente (SEC-01). */
  JWT_SECRET: string;
  /** Vida del token, por ejemplo `8h` (SEC-03). */
  JWT_EXPIRES_IN: string;
  /**
   * Emisor (`iss`) y audiencia (`aud`) del JWT: se escriben al firmar y se exigen al verificar.
   * No son secretos (viajan legibles en el token), pero cambian por ambiente, así que son configuración.
   */
  JWT_ISSUER: string;
  JWT_AUDIENCE: string;
  /** Único origen que puede llamar a la API desde el navegador (SEC-11). */
  CORS_ORIGIN: string;
  /**
   * Proxies de confianza delante de la API, como número exacto de saltos (SEG-10). Con `0`, la IP es
   * la de la conexión y se ignora `X-Forwarded-For`. Detrás de un proxy, sin esto, todos los clientes
   * comparten la IP del proxy y el límite de login de uno bloquea a todos; con un número mayor que el
   * real, un cliente falsifica `X-Forwarded-For` y se salta el límite.
   */
  TRUST_PROXY: number;
  /** `production` marca la cookie de sesión como `Secure` (solo HTTPS). */
  NODE_ENV: 'development' | 'production' | 'test';
  /**
   * Contraseñas con las que la carga crea los usuarios semilla (SEG-09). En desarrollo pueden ser las
   * del enunciado; en producción no, porque serían credenciales por defecto conocidas por cualquiera.
   */
  SEED_ADMIN_PASSWORD: string;
  SEED_MANAGER_PASSWORD: string;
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

/** Largo mínimo de una contraseña semilla: las del enunciado tienen 9 y 11 caracteres. */
const SEED_PASSWORD_MIN_LENGTH = 8;

/** Un identificador o una URL, como `catalogo-upc-api` o `https://api.ejemplo.com`. */
const CLAIM_VALUE = /^\S+$/;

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

  const jwtSecret = required(raw, 'JWT_SECRET', problems);
  if (jwtSecret !== undefined && Buffer.byteLength(jwtSecret) < 32) {
    // Mínimo de @nestjs/authentication para HS256: un secreto corto se adivina por fuerza bruta.
    problems.push('JWT_SECRET debe tener al menos 32 bytes');
  }

  const jwtExpiresIn = required(raw, 'JWT_EXPIRES_IN', problems);
  if (jwtExpiresIn !== undefined && !/^\d+[smhd]$/.test(jwtExpiresIn)) {
    problems.push('JWT_EXPIRES_IN debe ser un número seguido de s, m, h o d (por ejemplo 8h)');
  }

  const jwtIssuer = required(raw, 'JWT_ISSUER', problems);
  if (jwtIssuer !== undefined && !CLAIM_VALUE.test(jwtIssuer)) {
    problems.push('JWT_ISSUER no puede tener espacios');
  }

  const jwtAudience = required(raw, 'JWT_AUDIENCE', problems);
  if (jwtAudience !== undefined && !CLAIM_VALUE.test(jwtAudience)) {
    problems.push('JWT_AUDIENCE no puede tener espacios');
  }
  if (jwtIssuer !== undefined && jwtIssuer === jwtAudience) {
    // Un token emitido para otro servicio del mismo emisor no debe servir aquí.
    problems.push('JWT_AUDIENCE debe ser distinta de JWT_ISSUER');
  }

  const corsOrigin = required(raw, 'CORS_ORIGIN', problems);
  if (corsOrigin !== undefined && !/^https?:\/\/[^/\s]+$/.test(corsOrigin)) {
    problems.push('CORS_ORIGIN debe ser un origen como http://localhost:3001 (sin ruta)');
  }

  const trustProxyRaw = required(raw, 'TRUST_PROXY', problems);
  const trustProxy = Number(trustProxyRaw);
  if (trustProxyRaw !== undefined && !(/^\d+$/.test(trustProxyRaw) && trustProxy <= 10)) {
    problems.push('TRUST_PROXY debe ser el número de proxies delante de la API, entre 0 y 10 (0 sin proxy)');
  }

  const nodeEnv = required(raw, 'NODE_ENV', problems);
  if (nodeEnv !== undefined && !['development', 'production', 'test'].includes(nodeEnv)) {
    problems.push('NODE_ENV debe ser development, production o test');
  }

  const seedAdminPassword = seedPassword(raw, 'SEED_ADMIN_PASSWORD', nodeEnv, problems);
  const seedManagerPassword = seedPassword(raw, 'SEED_MANAGER_PASSWORD', nodeEnv, problems);

  if (problems.length > 0) throw new InvalidEnvError(problems);
  return {
    DATABASE_URL: databaseUrl!,
    API_PORT: apiPort,
    JWT_SECRET: jwtSecret!,
    JWT_EXPIRES_IN: jwtExpiresIn!,
    JWT_ISSUER: jwtIssuer!,
    JWT_AUDIENCE: jwtAudience!,
    CORS_ORIGIN: corsOrigin!,
    TRUST_PROXY: trustProxy,
    NODE_ENV: nodeEnv as Env['NODE_ENV'],
    SEED_ADMIN_PASSWORD: seedAdminPassword!,
    SEED_MANAGER_PASSWORD: seedManagerPassword!,
  };
}

/**
 * Contraseña de un usuario semilla. Con `NODE_ENV=production` se rechazan las del enunciado: están
 * publicadas, así que un despliegue con ellas tendría un administrador que cualquiera puede usar.
 * El mensaje nunca repite el valor.
 */
function seedPassword(raw: Record<string, unknown>, name: string, nodeEnv: string | undefined, problems: string[]): string | undefined {
  const value = required(raw, name, problems);
  if (value === undefined) return undefined;
  if (value.length < SEED_PASSWORD_MIN_LENGTH) {
    problems.push(`${name} debe tener al menos ${SEED_PASSWORD_MIN_LENGTH} caracteres`);
  }
  if (nodeEnv === 'production' && PUBLIC_SEED_PASSWORDS.includes(value)) {
    problems.push(`${name} no puede ser una contraseña pública del enunciado con NODE_ENV=production`);
  }
  return value;
}
