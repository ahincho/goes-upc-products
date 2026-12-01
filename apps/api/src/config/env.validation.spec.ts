import { InvalidEnvError, validateEnv } from './env.validation.js';

const valid = {
  DATABASE_URL: 'postgresql://prueba:prueba123@localhost:5432/productos_upc',
  API_PORT: '3000',
};

describe('validateEnv', () => {
  it('accepts a complete configuration and parses the port as a number', () => {
    expect(validateEnv(valid)).toEqual({ DATABASE_URL: valid.DATABASE_URL, API_PORT: 3000 });
  });

  it('requires every variable instead of falling back to defaults', () => {
    expect(() => validateEnv({})).toThrow(InvalidEnvError);
    try {
      validateEnv({});
    } catch (error) {
      expect((error as InvalidEnvError).problems).toEqual([
        'DATABASE_URL es obligatoria',
        'API_PORT es obligatoria',
      ]);
    }
  });

  it('treats a blank variable as missing', () => {
    expect(() => validateEnv({ ...valid, DATABASE_URL: '  ' })).toThrow(/DATABASE_URL es obligatoria/);
  });

  it('rejects a non-PostgreSQL URL', () => {
    expect(() => validateEnv({ ...valid, DATABASE_URL: 'mysql://x' })).toThrow(/postgres/);
  });

  it.each(['0', '70000', '30.5', 'abc'])('rejects port %s', (port) => {
    expect(() => validateEnv({ ...valid, API_PORT: port })).toThrow(/API_PORT/);
  });
});
