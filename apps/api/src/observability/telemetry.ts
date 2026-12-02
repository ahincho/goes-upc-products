import { context, isSpanContextValid, trace } from '@opentelemetry/api';
import { logs, type AnyValueMap, type SeverityNumber } from '@opentelemetry/api-logs';
import { getRPCMetadata, RPCType } from '@opentelemetry/core';
import { OTLPLogExporter } from '@opentelemetry/exporter-logs-otlp-proto';
import { OTLPMetricExporter } from '@opentelemetry/exporter-metrics-otlp-proto';
import { OTLPTraceExporter } from '@opentelemetry/exporter-trace-otlp-proto';
import { HttpInstrumentation } from '@opentelemetry/instrumentation-http';
import { PgInstrumentation } from '@opentelemetry/instrumentation-pg';
import { RuntimeNodeInstrumentation } from '@opentelemetry/instrumentation-runtime-node';
import { resourceFromAttributes } from '@opentelemetry/resources';
import { BatchLogRecordProcessor } from '@opentelemetry/sdk-logs';
import { PeriodicExportingMetricReader } from '@opentelemetry/sdk-metrics';
import { NodeSDK, tracing } from '@opentelemetry/sdk-node';
import { ATTR_SERVICE_NAME } from '@opentelemetry/semantic-conventions';
import { isIgnoredPath, redactQuery, URL_SPAN_ATTRIBUTES } from './redaction.js';
import type { TelemetryConfig } from './telemetry-config.js';

/** Nombre con el que la API emite sus propios logs por OTLP. */
const SCOPE = 'catalogo-api';

/** Lo que se espera al collector al apagar: un collector caído no puede retener el cierre. */
const SHUTDOWN_TIMEOUT_MS = 5000;

export interface TraceContext {
  readonly traceId: string;
  readonly spanId: string;
}

export interface TelemetryLogRecord {
  readonly timestamp: number;
  readonly severityNumber: SeverityNumber;
  readonly severityText: string;
  readonly body?: string;
  readonly attributes: AnyValueMap;
}

/**
 * Limpia la query string sensible de los atributos del span al crearlo, antes de que llegue al
 * exportador. Los atributos de la instrumentación HTTP ya están puestos en `onStart`.
 */
class RedactUrlSpanProcessor implements tracing.SpanProcessor {
  onStart(span: tracing.Span): void {
    for (const key of URL_SPAN_ATTRIBUTES) {
      const value = span.attributes[key];
      if (typeof value === 'string') span.setAttribute(key, redactQuery(value));
    }
  }
  onEnd(): void {}
  forceFlush(): Promise<void> {
    return Promise.resolve();
  }
  shutdown(): Promise<void> {
    return Promise.resolve();
  }
}

let sdk: NodeSDK | undefined;
let collectorEndpoint: string | undefined;
let shutdownOnce: Promise<void> | undefined;

/**
 * Arranca OpenTelemetry una sola vez por proceso. Con la telemetría apagada no hace nada: ni
 * instrumenta ni abre conexiones.
 *
 * Instrumenta solo lo que usa la API: el servidor HTTP, PostgreSQL (`pg`, que TypeORM carga con
 * `require`) y el runtime de Node. Express y Nest no se instrumentan: Nest 12 carga Express como
 * ESM y las instrumentaciones oficiales no lo enganchan; la ruta la pone `HttpRouteGuard`.
 */
export function startTelemetry(config: TelemetryConfig): void {
  if (!config.enabled || sdk !== undefined) return;

  const collector = new URL(config.endpoint);
  sdk = new NodeSDK({
    resource: resourceFromAttributes({ [ATTR_SERVICE_NAME]: config.serviceName }),
    spanProcessors: [
      new RedactUrlSpanProcessor(),
      new tracing.BatchSpanProcessor(new OTLPTraceExporter({ url: `${config.endpoint}/v1/traces` })),
    ],
    metricReaders: [
      new PeriodicExportingMetricReader({
        exporter: new OTLPMetricExporter({ url: `${config.endpoint}/v1/metrics` }),
        exportIntervalMillis: 15_000,
      }),
    ],
    logRecordProcessors: [
      new BatchLogRecordProcessor({ exporter: new OTLPLogExporter({ url: `${config.endpoint}/v1/logs` }) }),
    ],
    instrumentations: [
      new HttpInstrumentation({
        ignoreIncomingRequestHook: (request) => isIgnoredPath(request.url),
        // Las llamadas del propio exportador al collector no se trazan.
        ignoreOutgoingRequestHook: (options) =>
          String(options.hostname ?? options.host ?? '').split(':')[0] === collector.hostname &&
          String(options.port ?? '') === collector.port,
      }),
      // Solo las consultas que ocurren dentro de una petición: las de arranque y migraciones, no.
      new PgInstrumentation({ requireParentSpan: true }),
      new RuntimeNodeInstrumentation(),
    ],
  });
  sdk.start();
  collectorEndpoint = config.endpoint;
}

/** Si el SDK arrancó: los logs solo se exportan entonces. */
export function isTelemetryEnabled(): boolean {
  return sdk !== undefined;
}

/** El endpoint OTLP del collector si la telemetría está encendida; lo revisa el readiness. */
export function telemetryEndpoint(): string | undefined {
  return collectorEndpoint;
}

/** La traza activa, para correlacionar cada línea de log. `undefined` fuera de una petición. */
export function activeTrace(): TraceContext | undefined {
  const span = trace.getActiveSpan()?.spanContext();
  return span !== undefined && isSpanContextValid(span) ? { traceId: span.traceId, spanId: span.spanId } : undefined;
}

/**
 * Pone la ruta de Nest (`/products/:id`) en el span del servidor y en las métricas HTTP. La
 * instrumentación HTTP la lee de este metadato al terminar la petición; sin ella, el span se llama
 * solo `GET` y las métricas no distinguen endpoints.
 */
export function recordHttpRoute(route: string): void {
  const metadata = getRPCMetadata(context.active());
  if (metadata?.type === RPCType.HTTP) metadata.route = route;
}

/** Exporta una línea de log con la traza del contexto activo. */
export function emitLog(record: TelemetryLogRecord): void {
  logs.getLogger(SCOPE).emit({ ...record, context: context.active() });
}

/** Envía lo pendiente y apaga el SDK. Idempotente y con tiempo máximo. */
export function shutdownTelemetry(): Promise<void> {
  if (sdk === undefined) return Promise.resolve();
  shutdownOnce ??= Promise.race([
    sdk.shutdown(),
    new Promise<void>((resolve) => setTimeout(resolve, SHUTDOWN_TIMEOUT_MS).unref()),
  ]).catch(() => undefined);
  return shutdownOnce;
}
