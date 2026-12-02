import { SpanKind, SpanStatusCode, TraceFlags, type HrTime } from '@opentelemetry/api';
import type { Resource } from '@opentelemetry/resources';
import type { tracing } from '@opentelemetry/sdk-node';
import type { TelemetryEvent } from './telemetry-events';

/**
 * Spans de las llamadas a la API hechas desde el navegador (ADR-07). El navegador genera los IDs y
 * los envía en `traceparent`, así que el span de la API ya cuelga de ellos. Aquí se exporta el span
 * del navegador con esos mismos IDs, para que Tempo muestre navegador → API → SQL en una traza.
 *
 * El SDK no deja crear un span con IDs dados, así que se arma el `ReadableSpan` y se entrega directo
 * al exportador que registra `instrumentation.node.ts`. Con la telemetría apagada no hay exportador
 * y no se hace nada. Se guarda en `globalThis` porque Next.js puede cargar este módulo en más de un
 * bundle dentro del mismo proceso.
 */
const KEY = Symbol.for('catalogo-web.browser-spans');

interface BrowserSpanSink {
  exporter: tracing.SpanExporter;
  resource: Resource;
}

type ApiCall = Extract<TelemetryEvent, { type: 'api-call' }>;

export function registerBrowserSpanExporter(sink: BrowserSpanSink): void {
  (globalThis as Record<symbol, unknown>)[KEY] = sink;
}

function toHrTime(epochMs: number): HrTime {
  const seconds = Math.floor(epochMs / 1000);
  return [seconds, Math.round((epochMs - seconds * 1000) * 1e6)];
}

/** El span `CLIENT` de una llamada, con los IDs que el navegador envió en `traceparent`. */
export function toBrowserSpan(call: ApiCall & { trace: NonNullable<ApiCall['trace']> }, resource: Resource): tracing.ReadableSpan {
  const { traceId, spanId, startEpochMs } = call.trace;
  const failed = call.status === 0 || call.status >= 500;
  return {
    name: `${call.method} ${call.route}`,
    kind: SpanKind.CLIENT,
    spanContext: () => ({ traceId, spanId, traceFlags: TraceFlags.SAMPLED }),
    startTime: toHrTime(startEpochMs),
    endTime: toHrTime(startEpochMs + call.durationMs),
    duration: toHrTime(call.durationMs),
    ended: true,
    status: failed
      ? { code: SpanStatusCode.ERROR, message: call.status === 0 ? 'Sin conexión con la API' : `HTTP ${call.status}` }
      : { code: SpanStatusCode.UNSET },
    attributes: {
      'http.request.method': call.method,
      'url.template': call.route,
      'http.response.status_code': call.status,
    },
    links: [],
    events: [],
    resource,
    instrumentationScope: { name: 'catalogo-web.browser' },
    droppedAttributesCount: 0,
    droppedEventsCount: 0,
    droppedLinksCount: 0,
  };
}

/** Exporta los spans de las llamadas que traen traza. No espera ni falla: la telemetría no bloquea. */
export function exportBrowserSpans(events: TelemetryEvent[]): void {
  const sink = (globalThis as Record<symbol, BrowserSpanSink | undefined>)[KEY];
  if (!sink) return;
  const spans = events
    .filter((e): e is ApiCall & { trace: NonNullable<ApiCall['trace']> } => e.type === 'api-call' && e.trace !== undefined)
    .map((call) => toBrowserSpan(call, sink.resource));
  if (spans.length > 0) sink.exporter.export(spans, () => undefined);
}
