import { metrics } from '@opentelemetry/api';
import { exportBrowserSpans } from '@/lib/browser-spans';
import { MAX_BODY_BYTES, MAX_EVENTS, parseEvent } from '@/lib/telemetry-events';

/**
 * Recibe las métricas del navegador y las registra en OpenTelemetry (ADR-07). Con la telemetría
 * apagada el medidor es un no-op: el endpoint responde igual y no guarda nada.
 *
 * Siempre responde 204, también ante un cuerpo inválido: el navegador lo envía con `sendBeacon` y
 * no lee la respuesta, y un error no le daría a un tercero ninguna pista útil.
 */
const meter = metrics.getMeter('catalogo-web');

const webVitalDuration = meter.createHistogram('browser.web_vital.duration', {
  description: 'Web Vitals medidos en milisegundos (TTFB, FCP, LCP, INP).',
  unit: 'ms',
  advice: { explicitBucketBoundaries: [50, 100, 200, 500, 800, 1000, 1800, 2500, 4000, 6000, 10000] },
});
const webVitalCls = meter.createHistogram('browser.web_vital.cls', {
  description: 'Cumulative Layout Shift de cada página.',
  advice: { explicitBucketBoundaries: [0.01, 0.05, 0.1, 0.15, 0.25, 0.5, 1] },
});
const pageViews = meter.createCounter('browser.page_view', { description: 'Páginas vistas en el navegador.' });
const apiCalls = meter.createHistogram('browser.api.request.duration', {
  description: 'Duración de las llamadas a la API medida desde el navegador. Estado 0 = sin conexión.',
  unit: 'ms',
  advice: { explicitBucketBoundaries: [25, 50, 100, 200, 400, 800, 1500, 3000, 6000, 10000] },
});
const jsErrors = meter.createCounter('browser.error', { description: 'Errores de JavaScript no capturados.' });

export async function POST(request: Request): Promise<Response> {
  const body = await request.text();
  if (body.length > MAX_BODY_BYTES) return new Response(null, { status: 204 });

  let events: unknown;
  try {
    events = JSON.parse(body);
  } catch {
    return new Response(null, { status: 204 });
  }
  if (!Array.isArray(events) || events.length > MAX_EVENTS) return new Response(null, { status: 204 });

  const parsed = events.map((raw) => parseEvent(raw)).filter((e) => e !== undefined);
  // Las llamadas con traza también se exportan como span, para unir el navegador con la API.
  exportBrowserSpans(parsed);

  for (const event of parsed) {
    switch (event.type) {
      case 'web-vital': {
        const attributes = { 'web_vital.name': event.name, 'web_vital.rating': event.rating, 'page.route': event.page };
        if (event.name === 'CLS') webVitalCls.record(event.value, attributes);
        else webVitalDuration.record(event.value, attributes);
        break;
      }
      case 'page-view':
        pageViews.add(1, { 'page.route': event.page });
        break;
      case 'api-call':
        apiCalls.record(event.durationMs, {
          'http.request.method': event.method,
          'http.route': event.route,
          'http.response.status_code': event.status,
        });
        break;
      case 'error':
        jsErrors.add(1, { 'error.kind': event.kind, 'page.route': event.page });
        break;
    }
  }
  return new Response(null, { status: 204 });
}
