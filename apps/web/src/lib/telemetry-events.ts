/**
 * Eventos que el navegador envía a `/api/telemetry`. Ese endpoint es público (el login también
 * mide), así que todo lo que llega se valida contra listas cerradas: un valor libre en una etiqueta
 * crearía una serie nueva en Prometheus por cada valor distinto.
 */

export const WEB_VITALS = ['TTFB', 'FCP', 'LCP', 'INP', 'CLS'] as const;
export type WebVitalName = (typeof WEB_VITALS)[number];
const RATINGS = ['good', 'needs-improvement', 'poor'] as const;
const METHODS = ['GET', 'POST', 'PUT', 'DELETE'] as const;
const ERROR_KINDS = ['error', 'unhandledrejection'] as const;

export type TelemetryEvent =
  | { type: 'web-vital'; name: WebVitalName; value: number; rating: (typeof RATINGS)[number]; page: string }
  | { type: 'page-view'; page: string }
  | {
      type: 'api-call';
      method: (typeof METHODS)[number];
      route: string;
      status: number;
      durationMs: number;
      /** La traza W3C que el navegador envió en `traceparent`: la de la API cuelga de ella. */
      trace?: BrowserTrace;
    }
  | { type: 'error'; kind: (typeof ERROR_KINDS)[number]; page: string };

/** Identificadores W3C de la llamada y cuándo empezó (epoch en ms). */
export interface BrowserTrace {
  traceId: string;
  spanId: string;
  startEpochMs: number;
}

const TRACE_ID = /^(?!0{32})[0-9a-f]{32}$/;
const SPAN_ID = /^(?!0{16})[0-9a-f]{16}$/;
/** Un día de margen para el reloj del navegador: fuera de eso el inicio no es creíble. */
const MAX_CLOCK_SKEW_MS = 86_400_000;

/** La traza de una llamada, validada; `undefined` si falta o no es W3C válida. */
export function parseBrowserTrace(raw: unknown, now = Date.now()): BrowserTrace | undefined {
  if (typeof raw !== 'object' || raw === null) return undefined;
  const t = raw as Record<string, unknown>;
  return typeof t.traceId === 'string' &&
    TRACE_ID.test(t.traceId) &&
    typeof t.spanId === 'string' &&
    SPAN_ID.test(t.spanId) &&
    typeof t.startEpochMs === 'number' &&
    Number.isFinite(t.startEpochMs) &&
    Math.abs(t.startEpochMs - now) <= MAX_CLOCK_SKEW_MS
    ? { traceId: t.traceId, spanId: t.spanId, startEpochMs: t.startEpochMs }
    : undefined;
}

/** Máximo de eventos por envío y de bytes por cuerpo: lo que pase de ahí se descarta entero. */
export const MAX_EVENTS = 50;
export const MAX_BODY_BYTES = 16_384;

/** Las páginas del front, con sus segmentos dinámicos: `/products/42/edit` → `/products/[id]/edit`. */
export function normalizePage(path: string): string {
  const clean = (path.split(/[?#]/, 1)[0] || '/').replace(/\/+$/, '') || '/';
  const pattern = clean.replace(/^\/products\/\d+(?=\/|$)/, '/products/[id]');
  return ['/', '/login', '/products', '/products/new', '/products/[id]', '/products/[id]/edit'].includes(pattern)
    ? pattern
    : 'other';
}

/** Las rutas de la API que llama el front: `/products/42` → `/products/:id`. */
export function normalizeApiRoute(path: string): string {
  const clean = path.split(/[?#]/, 1)[0] || '/';
  const pattern = clean.replace(/^\/products\/\d+$/, '/products/:id').replace(/^\/categories\/[^/]+\//, '/categories/:code/');
  return ['/auth/login', '/auth/logout', '/auth/me', '/products', '/products/:id', '/categories', '/categories/:code/subcategories'].includes(
    pattern,
  )
    ? pattern
    : 'other';
}

function oneOf<T extends string>(list: readonly T[], value: unknown): value is T {
  return typeof value === 'string' && (list as readonly string[]).includes(value);
}

function boundedNumber(value: unknown, max: number): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= max;
}

/** Un evento válido, ya normalizado, o `undefined` si no cumple. */
export function parseEvent(raw: unknown): TelemetryEvent | undefined {
  if (typeof raw !== 'object' || raw === null) return undefined;
  const e = raw as Record<string, unknown>;
  const page = typeof e.page === 'string' ? normalizePage(e.page) : 'other';

  switch (e.type) {
    case 'web-vital':
      return oneOf(WEB_VITALS, e.name) && oneOf(RATINGS, e.rating) && boundedNumber(e.value, e.name === 'CLS' ? 100 : 600_000)
        ? { type: 'web-vital', name: e.name, value: e.value, rating: e.rating, page }
        : undefined;
    case 'page-view':
      return { type: 'page-view', page };
    case 'api-call': {
      if (
        !oneOf(METHODS, e.method) ||
        typeof e.route !== 'string' ||
        !Number.isInteger(e.status) ||
        !boundedNumber(e.status, 599) ||
        !boundedNumber(e.durationMs, 600_000)
      ) {
        return undefined;
      }
      // Una traza inválida no invalida la llamada: la métrica se registra igual, sin span.
      const trace = parseBrowserTrace(e.trace);
      return {
        type: 'api-call',
        method: e.method,
        route: normalizeApiRoute(e.route),
        status: e.status,
        durationMs: e.durationMs,
        ...(trace ? { trace } : {}),
      };
    }
    case 'error':
      return oneOf(ERROR_KINDS, e.kind) ? { type: 'error', kind: e.kind, page } : undefined;
    default:
      return undefined;
  }
}
