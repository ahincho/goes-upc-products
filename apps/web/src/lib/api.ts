import { API_URL } from './config';
import { broadcastSession, logoutReasonFor } from './session';
import { report } from './telemetry-client';
import type { BrowserTrace } from './telemetry-events';

export interface FieldError {
  field: string;
  message: string;
}

/** Error de la API con el formato único de ADR-06. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly details: FieldError[] = [],
    readonly requestId?: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

type Method = 'GET' | 'POST' | 'PUT' | 'DELETE';

function randomHex(bytes: number): string {
  return Array.from(crypto.getRandomValues(new Uint8Array(bytes)), (b) => b.toString(16).padStart(2, '0')).join('');
}

/** IDs W3C aleatorios (16 y 8 bytes) para el `traceparent` de una llamada. */
function newBrowserTrace(): BrowserTrace {
  return { traceId: randomHex(16), spanId: randomHex(8), startEpochMs: Date.now() };
}

interface RequestOptions {
  method?: Method;
  body?: Record<string, unknown>;
  /**
   * `false` para el login y para consultar la sesión: un 401 ahí es una respuesta esperada y no debe
   * mandar al usuario al login.
   */
  redirectOn401?: boolean;
}

/**
 * Cliente HTTP único (ADR-12). La sesión viaja sola en la cookie httpOnly (`credentials: 'include'`):
 * el front no maneja tokens ni secretos. Ante un 401 de una ruta protegida, la sesión se dio por
 * terminada y se vuelve al login con el motivo.
 */
export async function apiFetch<T>(path: string, { method = 'GET', body, redirectOn401 = true }: RequestOptions = {}): Promise<T> {
  let response: Response;
  const startedAt = performance.now();
  // Traza W3C de esta llamada: la API la continúa, y el span del navegador se exporta con los
  // mismos IDs desde /api/telemetry (ADR-07). Así Tempo une navegador, API y SQL en una traza.
  const trace = newBrowserTrace();
  // Latencia y estado de cada llamada vistos desde el navegador (ADR-07). Solo la ruta: la query
  // del login trae la contraseña.
  const measure = (status: number) =>
    report({
      type: 'api-call',
      method,
      route: path.split('?', 1)[0],
      status,
      durationMs: performance.now() - startedAt,
      trace,
    });
  try {
    response = await fetch(`${API_URL}${path}`, {
      method,
      credentials: 'include',
      headers: {
        ...(body ? { 'Content-Type': 'application/json' } : {}),
        traceparent: `00-${trace.traceId}-${trace.spanId}-01`,
      },
      body: body ? JSON.stringify(body) : undefined,
      cache: 'no-store',
    });
  } catch {
    measure(0);
    throw new ApiError(0, 'No se pudo conectar con la API. Verifica que esté levantada.');
  }
  measure(response.status);

  if (response.status === 204) return undefined as T;
  const data = (await response.json().catch(() => null)) as Record<string, unknown> | null;

  if (!response.ok) {
    const message = typeof data?.message === 'string' ? data.message : `Error ${response.status}`;
    const error = new ApiError(
      response.status,
      message,
      Array.isArray(data?.details) ? (data.details as FieldError[]) : [],
      typeof data?.requestId === 'string' ? data.requestId : undefined,
    );
    if (response.status === 401 && redirectOn401) {
      const reason = logoutReasonFor(message);
      broadcastSession({ type: 'logout', reason });
      window.location.replace(`/login?motivo=${reason}`);
    }
    throw error;
  }
  return data as T;
}
