// Sesión del front. El JWT vive en una cookie httpOnly que el JavaScript no puede leer (SEC-05):
// el front solo conoce al usuario que le devuelve la API.

export type Role = 'admin' | 'manager';

export interface SessionUser {
  id: number;
  username: string;
  role: Role;
}

type SessionMessage = { type: 'login' } | { type: 'logout'; reason?: string };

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
