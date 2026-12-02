import { SpanKind, SpanStatusCode } from '@opentelemetry/api';
import { resourceFromAttributes } from '@opentelemetry/resources';
import { describe, expect, it } from 'vitest';
import { toBrowserSpan } from './browser-spans';
import { parseBrowserTrace, parseEvent } from './telemetry-events';

const trace = { traceId: '4bf92f3577b34da6a3ce929d0e0e4736', spanId: '00f067aa0ba902b7', startEpochMs: Date.now() };

describe('parseBrowserTrace', () => {
  it('accepts W3C trace and span ids with a believable start', () => {
    expect(parseBrowserTrace(trace)).toEqual(trace);
  });

  it.each([
    { ...trace, traceId: '0'.repeat(32) },
    { ...trace, spanId: '0'.repeat(16) },
    { ...trace, traceId: '4BF92F3577B34DA6A3CE929D0E0E4736' },
    { ...trace, traceId: 'abc' },
    { ...trace, spanId: '00f067aa0ba902b7ff' },
    { ...trace, startEpochMs: Date.now() + 2 * 86_400_000 },
    { ...trace, startEpochMs: Number.NaN },
    null,
    'traceparent',
  ])('rejects %j', (raw) => {
    expect(parseBrowserTrace(raw)).toBeUndefined();
  });

  it('keeps an API call with an invalid trace, without the trace', () => {
    const event = parseEvent({ type: 'api-call', method: 'GET', route: '/products', status: 200, durationMs: 5, trace: { traceId: 'x' } });
    expect(event).toEqual({ type: 'api-call', method: 'GET', route: '/products', status: 200, durationMs: 5 });
  });

  it('keeps a valid trace on the API call', () => {
    const event = parseEvent({ type: 'api-call', method: 'GET', route: '/products/3', status: 200, durationMs: 5, trace });
    expect(event).toMatchObject({ route: '/products/:id', trace });
  });
});

describe('toBrowserSpan', () => {
  const resource = resourceFromAttributes({ 'service.name': 'catalogo-web-browser' });

  it('builds a client span with the ids the browser sent in traceparent', () => {
    const span = toBrowserSpan({ type: 'api-call', method: 'GET', route: '/products/:id', status: 200, durationMs: 120, trace }, resource);
    expect(span.name).toBe('GET /products/:id');
    expect(span.kind).toBe(SpanKind.CLIENT);
    expect(span.spanContext()).toMatchObject({ traceId: trace.traceId, spanId: trace.spanId });
    expect(span.status.code).toBe(SpanStatusCode.UNSET);
    expect(span.attributes).toEqual({ 'http.request.method': 'GET', 'url.template': '/products/:id', 'http.response.status_code': 200 });
  });

  it('converts the start and the duration to high resolution time', () => {
    const start = 1_700_000_000_123.5;
    const span = toBrowserSpan(
      { type: 'api-call', method: 'GET', route: '/products', status: 200, durationMs: 250, trace: { ...trace, startEpochMs: start } },
      resource,
    );
    expect(span.startTime).toEqual([1_700_000_000, 123_500_000]);
    expect(span.endTime).toEqual([1_700_000_000, 373_500_000]);
    expect(span.duration).toEqual([0, 250_000_000]);
  });

  it.each([
    [0, 'Sin conexión con la API'],
    [503, 'HTTP 503'],
  ])('marks status %i as an error', (status, message) => {
    const span = toBrowserSpan({ type: 'api-call', method: 'POST', route: '/auth/login', status, durationMs: 1, trace }, resource);
    expect(span.status).toEqual({ code: SpanStatusCode.ERROR, message });
  });

  it('does not mark a 4xx as an error: it is an expected answer of the API', () => {
    const span = toBrowserSpan({ type: 'api-call', method: 'POST', route: '/auth/login', status: 401, durationMs: 1, trace }, resource);
    expect(span.status.code).toBe(SpanStatusCode.UNSET);
  });
});
