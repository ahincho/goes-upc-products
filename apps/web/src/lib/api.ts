import { API_URL, JWT_SECRET_HEADER } from './config';
import { clearToken, getToken } from './session';
import { report } from './telemetry-client';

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

interface RequestOptions {
  method?: Method;
  body?: Record<string, unknown>;
  /** `false` para el login: no envía token ni trata el 401 como sesión vencida. */
  auth?: boolean;
}

/**
 * Cliente HTTP único (ADR-12). Agrega `X-Jwt-Secret` siempre y, con sesión, el token en
 * `Authorization` y, en las escrituras, también en el campo `token` del body, como pide el PDF
 * (HU-02 CA9). Ante un 401 de una ruta protegida borra la sesión y vuelve al login.
 */
export async function apiFetch<T>(path: string, { method = 'GET', body, auth = true }: RequestOptions = {}): Promise<T> {
  const token = auth ? getToken() : null;
  const headers: Record<string, string> = { 'X-Jwt-Secret': JWT_SECRET_HEADER };
  if (token) headers.Authorization = `Bearer ${token}`;

  let payload = body;
  if (token && method !== 'GET') payload = { ...(body ?? {}), token };
  if (payload) headers['Content-Type'] = 'application/json';

  let response: Response;
  const startedAt = performance.now();
  // Latencia y estado de cada llamada vistos desde el navegador (ADR-07). Solo la ruta: la query
  // del login trae la contraseña.
  const measure = (status: number) =>
    report({ type: 'api-call', method, route: path.split('?', 1)[0], status, durationMs: performance.now() - startedAt });
  try {
    response = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      body: payload ? JSON.stringify(payload) : undefined,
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
    if (response.status === 401 && auth) {
      clearToken();
      window.location.replace(`/login?motivo=${encodeURIComponent(message)}`);
    }
    throw error;
  }
  return data as T;
}
