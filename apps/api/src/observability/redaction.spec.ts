import { isIgnoredPath, pathOf, redactQuery } from './redaction.js';

describe('redactQuery', () => {
  it('hides the password of the login URL and keeps the username', () => {
    expect(redactQuery('/auth/login?username=admin@prueba.local&password=Admin123!')).toBe(
      '/auth/login?username=admin@prueba.local&password=[REDACTED]',
    );
  });

  it('works on a bare query string, as url.query carries it', () => {
    expect(redactQuery('password=secreto&username=a')).toBe('password=[REDACTED]&username=a');
  });

  it('hides tokens in any position and leaves other parameters alone', () => {
    expect(redactQuery('http://api/x?page=2&token=abc&accessToken=def#top')).toBe(
      'http://api/x?page=2&token=[REDACTED]&accessToken=[REDACTED]#top',
    );
    expect(redactQuery('/products?page=2')).toBe('/products?page=2');
  });
});

describe('pathOf', () => {
  it('drops the query string', () => {
    expect(pathOf('/auth/login?password=x')).toBe('/auth/login');
    expect(pathOf('?a=1')).toBe('/');
  });
});

describe('isIgnoredPath', () => {
  it('ignores /health and what hangs from it, not similar paths', () => {
    expect(isIgnoredPath('/health')).toBe(true);
    expect(isIgnoredPath('/health/?verbose=1')).toBe(true);
    expect(isIgnoredPath('/health/db')).toBe(true);
    expect(isIgnoredPath('/healthz')).toBe(false);
    expect(isIgnoredPath('/products')).toBe(false);
  });
});
