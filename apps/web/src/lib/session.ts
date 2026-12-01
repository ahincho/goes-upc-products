// Sesión del front: el token vive en localStorage, como pide HU-03 CA4 (riesgo en SEC-05).

export type Role = 'admin' | 'manager';

export interface SessionUser {
  username: string;
  role: Role;
  /** Expiración del token en milisegundos (epoch). */
  expiresAt: number;
}

const TOKEN_KEY = 'catalogo-upc.accessToken';

/** Evento propio para avisar a la misma pestaña; el evento `storage` solo llega a las otras. */
export const SESSION_EVENT = 'catalogo-upc:session';

function decodePayload(token: string): Record<string, unknown> | null {
  try {
    const part = token.split('.')[1];
    const binary = atob(part.replace(/-/g, '+').replace(/_/g, '/'));
    const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
    return JSON.parse(new TextDecoder().decode(bytes)) as Record<string, unknown>;
  } catch {
    return null;
  }
}

export function getToken(): string | null {
  try {
    return window.localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setToken(token: string): void {
  window.localStorage.setItem(TOKEN_KEY, token);
  window.dispatchEvent(new Event(SESSION_EVENT));
}

export function clearToken(): void {
  try {
    window.localStorage.removeItem(TOKEN_KEY);
  } finally {
    window.dispatchEvent(new Event(SESSION_EVENT));
  }
}

/**
 * Lee usuario, rol y expiración del token guardado. Solo sirve para decidir qué mostrar: la firma la
 * verifica la API en cada petición, que además vuelve a leer el rol de la base.
 */
export function readSession(): SessionUser | null {
  const token = getToken();
  if (!token) return null;
  const payload = decodePayload(token);
  const role = payload?.role;
  if (!payload || typeof payload.username !== 'string' || (role !== 'admin' && role !== 'manager')) return null;
  const expiresAt = typeof payload.exp === 'number' ? payload.exp * 1000 : 0;
  if (expiresAt <= Date.now()) return null;
  return { username: payload.username, role, expiresAt };
}
