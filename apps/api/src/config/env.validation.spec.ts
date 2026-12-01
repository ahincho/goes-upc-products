import { InvalidEnvError, validateEnv } from './env.validation.js';

const valid = {
  DATABASE_URL: 'postgresql://prueba:prueba123@localhost:5432/productos_upc',
  API_PORT: '3000',
  LOAD_ENDPOINT_ENABLED: 'true',
};

describe('validateEnv', () => {
  it('accepts a complete configuration and parses the port as a number', () => {
    expect(validateEnv(valid)).toEqual({ DATABASE_URL: valid.DATABASE_URL, API_PORT: 3000, LOAD_ENDPOINT_ENABLED: true });
  });

  it('requires every variable instead of falling back to defaults', () => {
    expect(() => validateEnv({})).toThrow(InvalidEnvError);
    try {
      validateEnv({});
    } catch (error) {
      expect((error as InvalidEnvError).problems).toEqual([
        'DATABASE_URL es obligatoria',
        'API_PORT es obligatoria',
        'LOAD_ENDPOINT_ENABLED es obligatoria',
      ]);
    }
  });

  it('treats a blank variable as missing', () => {
    expect(() => validateEnv({ ...valid, DATABASE_URL: '  ' })).toThrow(/DATABASE_URL es obligatoria/);
  });

  it('rejects a non-PostgreSQL URL', () => {
    expect(() => validateEnv({ ...valid, DATABASE_URL: 'mysql://x' })).toThrow(/postgres/);
  });

  it('only accepts true or false for LOAD_ENDPOINT_ENABLED', () => {
    expect(validateEnv({ ...valid, LOAD_ENDPOINT_ENABLED: 'false' }).LOAD_ENDPOINT_ENABLED).toBe(false);
    expect(() => validateEnv({ ...valid, LOAD_ENDPOINT_ENABLED: 'yes' })).toThrow(/true o false/);
  });

  it.each(['0', '70000', '30.5', 'abc'])('rejects port %s', (port) => {
    expect(() => validateEnv({ ...valid, API_PORT: port })).toThrow(/API_PORT/);
  });
});
