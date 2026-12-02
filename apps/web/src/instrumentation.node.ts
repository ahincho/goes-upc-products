import { OTLPMetricExporter } from '@opentelemetry/exporter-metrics-otlp-proto';
import { OTLPTraceExporter } from '@opentelemetry/exporter-trace-otlp-proto';
import { RuntimeNodeInstrumentation } from '@opentelemetry/instrumentation-runtime-node';
import { resourceFromAttributes } from '@opentelemetry/resources';
import { PeriodicExportingMetricReader } from '@opentelemetry/sdk-metrics';
import type { Attributes } from '@opentelemetry/api';
import { NodeSDK, tracing } from '@opentelemetry/sdk-node';
import { ATTR_SERVICE_NAME } from '@opentelemetry/semantic-conventions';
import { registerBrowserSpanExporter } from './lib/browser-spans';

/**
 * OpenTelemetry del servidor de Next.js. Exporta por OTLP/HTTP al collector:
 *
 * - las trazas que Next.js ya genera para cada render y cada route handler;
 * - las métricas del navegador (Web Vitals, llamadas a la API, errores), que el navegador envía a
 *   `/api/telemetry` y ese route handler registra aquí.
 *
 * El navegador nunca habla con el collector: así usa el HTTPS del propio sitio, sin contenido mixto
 * ni CORS, y el collector no queda expuesto a internet.
 *
 * Mismas variables que la API: `OTEL_SDK_DISABLED` es obligatoria y con `false` también lo son el
 * endpoint y el nombre del servicio.
 */
function readConfig(): { endpoint: string; serviceName: string } | undefined {
  const disabled = process.env.OTEL_SDK_DISABLED?.trim();
  if (disabled !== 'true' && disabled !== 'false') {
    throw new Error('Falta OTEL_SDK_DISABLED (true o false) en apps/web/.env. pnpm env:init lo crea desde .env.example');
  }
  if (disabled === 'true') return undefined;

  const endpoint = process.env.OTEL_EXPORTER_OTLP_ENDPOINT?.trim().replace(/\/+$/, '');
  const serviceName = process.env.OTEL_SERVICE_NAME?.trim();
  if (!endpoint || !/^https?:\/\/[^/\s]+$/.test(endpoint) || !serviceName) {
    throw new Error(
      'Con OTEL_SDK_DISABLED=false, apps/web/.env necesita OTEL_EXPORTER_OTLP_ENDPOINT (la base del collector, ' +
        'como http://localhost:4318) y OTEL_SERVICE_NAME',
    );
  }
  return { endpoint, serviceName };
}

/**
 * No traza `/api/telemetry`: el navegador lo llama cada pocos segundos y cada envío sería una
 * traza sin valor. Sus métricas se registran igual. El resto de las trazas se guarda completo.
 */
class SkipTelemetryRouteSampler implements tracing.Sampler {
  shouldSample(_context: unknown, _traceId: string, spanName: string, _kind: unknown, attributes: Attributes) {
    const route = attributes['next.route'] ?? attributes['http.target'] ?? attributes['url.path'];
    const skip = spanName.includes('/api/telemetry') || (typeof route === 'string' && route.startsWith('/api/telemetry'));
    return { decision: skip ? tracing.SamplingDecision.NOT_RECORD : tracing.SamplingDecision.RECORD_AND_SAMPLED };
  }
  toString(): string {
    return 'SkipTelemetryRouteSampler';
  }
}

const config = readConfig();
if (config) {
  const sdk = new NodeSDK({
    resource: resourceFromAttributes({ [ATTR_SERVICE_NAME]: config.serviceName }),
    // ParentBased: los spans hijos siguen la decisión de su raíz.
    sampler: new tracing.ParentBasedSampler({ root: new SkipTelemetryRouteSampler() }),
    traceExporter: new OTLPTraceExporter({ url: `${config.endpoint}/v1/traces` }),
    metricReaders: [
      new PeriodicExportingMetricReader({
        exporter: new OTLPMetricExporter({ url: `${config.endpoint}/v1/metrics` }),
        exportIntervalMillis: 15_000,
      }),
    ],
    // Event loop, memoria y GC del servidor de Next.js, con los mismos nombres que en la API.
    instrumentations: [new RuntimeNodeInstrumentation()],
  });
  sdk.start();

  // Spans de las llamadas a la API hechas desde el navegador, como un servicio aparte en Tempo
  // (catalogo-web-browser): el código corre en el navegador, no en este servidor (browser-spans.ts).
  const browserSpans = new OTLPTraceExporter({ url: `${config.endpoint}/v1/traces` });
  registerBrowserSpanExporter({
    exporter: browserSpans,
    resource: resourceFromAttributes({ [ATTR_SERVICE_NAME]: `${config.serviceName}-browser` }),
  });

  process.once('SIGTERM', () => void Promise.all([sdk.shutdown(), browserSpans.shutdown()]));
}
