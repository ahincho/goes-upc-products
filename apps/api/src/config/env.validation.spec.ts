import { InvalidEnvError, validateEnv } from './env.validation.js';

const valid = {
  DATABASE_URL: 'postgresql://prueba:prueba123@localhost:5432/productos_upc',
  API_PORT: '3000',
  JWT_SECRET: 'cambia-este-secreto-de-al-menos-32-bytes',
  JWT_EXPIRES_IN: '8h',
  JWT_ISSUER: 'catalogo-upc-api',
  JWT_AUDIENCE: 'catalogo-upc-web',
  CORS_ORIGIN: 'http://localhost:3001',
  NODE_ENV: 'development',
};

describe('validateEnv', () => {
  it('accepts a complete configuration and parses the port as a number', () => {
    expect(validateEnv(valid)).toMatchObject({ DATABASE_URL: valid.DATABASE_URL, API_PORT: 3000 });
  });

  it('requires every variable instead of falling back to defaults', () => {
    expect(() => validateEnv({})).toThrow(InvalidEnvError);
    try {
      validateEnv({});
    } catch (error) {
      expect((error as InvalidEnvError).problems).toEqual([
        'DATABASE_URL es obligatoria',
        'API_PORT es obligatoria',
        'JWT_SECRET es obligatoria',
        'JWT_EXPIRES_IN es obligatoria',
        'JWT_ISSUER es obligatoria',
        'JWT_AUDIENCE es obligatoria',
        'CORS_ORIGIN es obligatoria',
        'NODE_ENV es obligatoria',
      ]);
    }
  });

  it('treats a blank variable as missing', () => {
    expect(() => validateEnv({ ...valid, DATABASE_URL: '  ' })).toThrow(/DATABASE_URL es obligatoria/);
  });

  it('rejects a non-PostgreSQL URL', () => {
    expect(() => validateEnv({ ...valid, DATABASE_URL: 'mysql://x' })).toThrow(/postgres/);
  });

  it('rejects a short JWT secret and a malformed expiration', () => {
    expect(() => validateEnv({ ...valid, JWT_SECRET: 'corto' })).toThrow(/32 bytes/);
    expect(() => validateEnv({ ...valid, JWT_EXPIRES_IN: 'nunca' })).toThrow(/JWT_EXPIRES_IN/);
  });

  it('reads the JWT issuer and audience from the environment', () => {
    expect(validateEnv(valid)).toMatchObject({ JWT_ISSUER: 'catalogo-upc-api', JWT_AUDIENCE: 'catalogo-upc-web' });
  });

  it('rejects an issuer or audience with spaces, and an audience equal to the issuer', () => {
    expect(() => validateEnv({ ...valid, JWT_ISSUER: 'catalogo upc' })).toThrow(/JWT_ISSUER no puede tener espacios/);
    expect(() => validateEnv({ ...valid, JWT_AUDIENCE: 'catalogo web' })).toThrow(/JWT_AUDIENCE no puede tener espacios/);
    expect(() => validateEnv({ ...valid, JWT_AUDIENCE: valid.JWT_ISSUER })).toThrow(/distinta de JWT_ISSUER/);
  });

  it.each(['0', '70000', '30.5', 'abc'])('rejects port %s', (port) => {
    expect(() => validateEnv({ ...valid, API_PORT: port })).toThrow(/API_PORT/);
  });
});
