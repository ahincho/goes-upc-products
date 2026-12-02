import { createServer, type Server } from 'node:net';
import { tcpPing } from './tcp-ping.js';

describe('tcpPing', () => {
  let server: Server;
  let port: number;

  beforeAll(async () => {
    server = createServer((socket) => socket.end());
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
    port = (server.address() as { port: number }).port;
  });

  afterAll(async () => {
    await new Promise((resolve) => server.close(resolve));
  });

  it('resolves when something listens on the host and port of the URL', async () => {
    await expect(tcpPing(`http://127.0.0.1:${port}/v1/traces`)).resolves.toBeUndefined();
  });

  it('rejects when nothing listens', async () => {
    const probe = createServer();
    await new Promise<void>((resolve) => probe.listen(0, '127.0.0.1', resolve));
    const closed = (probe.address() as { port: number }).port;
    await new Promise((resolve) => probe.close(resolve));
    await expect(tcpPing(`http://127.0.0.1:${closed}`)).rejects.toThrow();
  });

  it('rejects at once when the signal is already aborted', async () => {
    await expect(tcpPing(`http://127.0.0.1:${port}`, AbortSignal.abort())).rejects.toThrow('Conexión cancelada');
  });
});
