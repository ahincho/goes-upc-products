// Sesión del front. El JWT vive en una cookie httpOnly que el JavaScript no puede leer (SEC-05):
// el front solo conoce al usuario que le devuelve la API.

export type Role = 'admin' | 'manager';

export interface SessionUser {
  id: number;
  username: string;
  role: Role;
}

type SessionMessage = { type: 'login' } | { type: 'logout'; reason?: LogoutReason };

/**
 * Por qué terminó la sesión. La URL del login lleva solo este código (`/login?motivo=expired`), nunca
 * un texto: un enlace manipulado como `/login?motivo=Tu cuenta fue bloqueada, llama al…` mostraría el
 * mensaje del atacante en la pantalla de la app (inyección de contenido, OWASP A05).
 */
export type LogoutReason = 'expired' | 'invalid';

const LOGOUT_NOTICES: Record<LogoutReason, string> = {
  expired: 'La sesión expiró; inicia sesión de nuevo',
  invalid: 'Tu sesión ya no es válida; inicia sesión de nuevo',
};

/** El código para un 401 de la API, según su mensaje (`La sesión expiró…` o cualquier otro). */
export function logoutReasonFor(apiMessage: string): LogoutReason {
  return /expir/i.test(apiMessage) ? 'expired' : 'invalid';
}

/** El aviso fijo para un código de la URL; un valor desconocido no muestra nada. */
export function logoutNotice(code: string | null): string | null {
  return code !== null && Object.hasOwn(LOGOUT_NOTICES, code) ? LOGOUT_NOTICES[code as LogoutReason] : null;
}

const CHANNEL = 'catalogo-upc-session';

/** Avisa a las otras pestañas que la sesión cambió (HU-03 CA6: cerrar sesión en todas). */
export function broadcastSession(message: SessionMessage): void {
  try {
    const channel = new BroadcastChannel(CHANNEL);
    channel.postMessage(message);
    channel.close();
  } catch {
    // Sin BroadcastChannel, las otras pestañas se enteran en su próxima petición (401).
  }
}

export function onSessionMessage(listener: (message: SessionMessage) => void): () => void {
  try {
    const channel = new BroadcastChannel(CHANNEL);
    channel.onmessage = (event: MessageEvent<SessionMessage>) => listener(event.data);
    return () => channel.close();
  } catch {
    return () => undefined;
  }
}
