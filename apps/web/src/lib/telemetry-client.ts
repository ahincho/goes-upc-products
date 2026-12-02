import type { TelemetryEvent } from './telemetry-events';

/**
 * Envía las métricas del navegador a `/api/telemetry`, en el mismo origen del sitio (ADR-07): usa
 * su HTTPS, no necesita CORS y nunca habla con el collector. Junta los eventos y los envía cada
 * 5 segundos o al ocultarse la página, con `sendBeacon`, que sobrevive al cierre de la pestaña.
 */

const ENDPOINT = '/api/telemetry';
const FLUSH_MS = 5000;
const MAX_QUEUE = 50;

let queue: TelemetryEvent[] = [];
let timer: ReturnType<typeof setTimeout> | undefined;
let listening = false;

function flush(): void {
  if (timer) clearTimeout(timer);
  timer = undefined;
  if (queue.length === 0) return;
  const body = JSON.stringify(queue);
  queue = [];
  const sent = typeof navigator.sendBeacon === 'function' && navigator.sendBeacon(ENDPOINT, body);
  if (!sent) void fetch(ENDPOINT, { method: 'POST', body, keepalive: true }).catch(() => undefined);
}

/** Encola un evento. Fuera del navegador (render en el servidor) no hace nada. */
export function report(event: TelemetryEvent): void {
  if (typeof window === 'undefined') return;
  if (!listening) {
    listening = true;
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') flush();
    });
  }
  queue.push(event);
  if (queue.length >= MAX_QUEUE) flush();
  else timer ??= setTimeout(flush, FLUSH_MS);
}
