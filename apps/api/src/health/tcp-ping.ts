import { connect } from 'node:net';

/**
 * Abre y cierra una conexión TCP al host y puerto de la URL: prueba que el servicio es alcanzable
 * sin depender de qué responda su protocolo. Se cancela con `signal` (el timeout de Terminus).
 */
export function tcpPing(url: string, signal?: AbortSignal): Promise<void> {
  const { hostname, port, protocol } = new URL(url);
  const target = { host: hostname.replace(/^\[|\]$/g, ''), port: Number(port || (protocol === 'https:' ? 443 : 80)) };

  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new Error('Conexión cancelada'));
      return;
    }
    const socket = connect(target);
    const onAbort = () => {
      socket.destroy();
      reject(new Error('Conexión cancelada'));
    };
    signal?.addEventListener('abort', onAbort, { once: true });
    socket.once('connect', () => {
      signal?.removeEventListener('abort', onAbort);
      socket.end();
      resolve();
    });
    socket.once('error', (error) => {
      signal?.removeEventListener('abort', onAbort);
      socket.destroy();
      reject(error);
    });
  });
}
