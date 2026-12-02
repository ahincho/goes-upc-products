import { describe, expect, it } from 'vitest';
import { normalizeApiRoute, normalizePage, parseEvent } from './telemetry-events';

describe('normalizePage', () => {
  it.each([
    ['/', '/'],
    ['/login', '/login'],
    ['/login?motivo=expirada', '/login'],
    ['/products', '/products'],
    ['/products/', '/products'],
    ['/products/new', '/products/new'],
    ['/products/42', '/products/[id]'],
    ['/products/42/edit', '/products/[id]/edit'],
    ['/products/42#detalle', '/products/[id]'],
  ])('maps %s to %s', (path, expected) => {
    expect(normalizePage(path)).toBe(expected);
  });

  it.each(['/admin', '/products/abc', '/products/42/delete', '/products/new/42', '/%2e%2e/etc', ''])(
    'groups the unknown page %s as other, so it never creates a new series',
    (path) => {
      expect(normalizePage(path)).toBe(path === '' ? '/' : 'other');
    },
  );
});

describe('normalizeApiRoute', () => {
  it.each([
    ['/auth/login', '/auth/login'],
    ['/auth/logout', '/auth/logout'],
    ['/auth/me', '/auth/me'],
    ['/products', '/products'],
    ['/products?page=2&search=leche', '/products'],
    ['/products/42', '/products/:id'],
    ['/categories', '/categories'],
    ['/categories/BEB/subcategories', '/categories/:code/subcategories'],
  ])('maps %s to %s', (path, expected) => {
    expect(normalizeApiRoute(path)).toBe(expected);
  });

  it('drops the query string, which may carry personal data', () => {
    expect(normalizeApiRoute('/auth/login?password=secreta')).toBe('/auth/login');
  });

  it.each(['/load', '/products/42/history', '/health', '/categories/BEB'])('groups the unknown route %s as other', (path) => {
    expect(normalizeApiRoute(path)).toBe('other');
  });
});

describe('parseEvent', () => {
  it('accepts a web vital and normalizes its page', () => {
    expect(parseEvent({ type: 'web-vital', name: 'LCP', value: 1800, rating: 'good', page: '/products/7' })).toEqual({
      type: 'web-vital',
      name: 'LCP',
      value: 1800,
      rating: 'good',
      page: '/products/[id]',
    });
  });

  it('accepts CLS only up to its own bound, not the one of the timings', () => {
    expect(parseEvent({ type: 'web-vital', name: 'CLS', value: 0.05, rating: 'good', page: '/' })).toBeDefined();
    expect(parseEvent({ type: 'web-vital', name: 'CLS', value: 500, rating: 'poor', page: '/' })).toBeUndefined();
  });

  it.each([
    { type: 'web-vital', name: 'FID', value: 10, rating: 'good', page: '/' },
    { type: 'web-vital', name: 'LCP', value: 10, rating: 'great', page: '/' },
    { type: 'web-vital', name: 'LCP', value: -1, rating: 'good', page: '/' },
    { type: 'web-vital', name: 'LCP', value: Number.NaN, rating: 'good', page: '/' },
    { type: 'web-vital', name: 'LCP', value: 600_001, rating: 'good', page: '/' },
    { type: 'web-vital', name: 'LCP', value: '100', rating: 'good', page: '/' },
  ])('rejects an invalid web vital %j', (event) => {
    expect(parseEvent(event)).toBeUndefined();
  });

  it('accepts a page view and groups an unknown page as other', () => {
    expect(parseEvent({ type: 'page-view', page: '/products' })).toEqual({ type: 'page-view', page: '/products' });
    expect(parseEvent({ type: 'page-view', page: '/no-existe' })).toEqual({ type: 'page-view', page: 'other' });
    expect(parseEvent({ type: 'page-view' })).toEqual({ type: 'page-view', page: 'other' });
  });

  it('accepts an API call, including status 0 for a network error, and normalizes its route', () => {
    expect(parseEvent({ type: 'api-call', method: 'GET', route: '/products/9', status: 200, durationMs: 35.5 })).toEqual({
      type: 'api-call',
      method: 'GET',
      route: '/products/:id',
      status: 200,
      durationMs: 35.5,
    });
    expect(parseEvent({ type: 'api-call', method: 'POST', route: '/auth/login', status: 0, durationMs: 3 })).toMatchObject({
      status: 0,
    });
  });

  it.each([
    { type: 'api-call', method: 'PATCH', route: '/products', status: 200, durationMs: 1 },
    { type: 'api-call', method: 'GET', route: 42, status: 200, durationMs: 1 },
    { type: 'api-call', method: 'GET', route: '/products', status: 200.5, durationMs: 1 },
    { type: 'api-call', method: 'GET', route: '/products', status: 600, durationMs: 1 },
    { type: 'api-call', method: 'GET', route: '/products', status: 200, durationMs: -5 },
  ])('rejects an invalid API call %j', (event) => {
    expect(parseEvent(event)).toBeUndefined();
  });

  it('accepts the two kinds of browser error and nothing else', () => {
    expect(parseEvent({ type: 'error', kind: 'error', page: '/login' })).toEqual({ type: 'error', kind: 'error', page: '/login' });
    expect(parseEvent({ type: 'error', kind: 'unhandledrejection', page: '/' })).toMatchObject({ kind: 'unhandledrejection' });
    expect(parseEvent({ type: 'error', kind: 'console', page: '/' })).toBeUndefined();
  });

  it.each([null, undefined, 'web-vital', 42, [], { type: 'unknown' }, {}])('rejects %j', (raw) => {
    expect(parseEvent(raw)).toBeUndefined();
  });

  it('never copies fields it does not know, so free text cannot reach a label', () => {
    const event = parseEvent({ type: 'page-view', page: '/', email: 'persona@example.com', message: 'stack trace' });
    expect(event).toEqual({ type: 'page-view', page: '/' });
  });
});
