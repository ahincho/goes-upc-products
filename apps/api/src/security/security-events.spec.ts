import type { PinoLogger } from 'nestjs-pino';
import { UserRole } from '../users/user-role.enum.js';
import { actor, SecurityEvents, securityContext } from './security-events.js';

function createEvents() {
  const logger = { info: vi.fn(), warn: vi.fn() };
  return { events: new SecurityEvents(logger as unknown as PinoLogger), logger };
}

const CTX = { ip: '203.0.113.7', requestId: 'req-test-1' };

describe('SecurityEvents (SEG-11)', () => {
  it('writes a success as info, with the event, the actor, the IP and the request id', () => {
    const { events, logger } = createEvents();
    events.record('security.product.deleted', CTX, { outcome: 'success', userId: 1, username: 'admin@prueba.local', productId: 7 });
    expect(logger.info).toHaveBeenCalledWith(
      {
        event: 'security.product.deleted',
        outcome: 'success',
        userId: 1,
        username: 'admin@prueba.local',
        productId: 7,
        ip: '203.0.113.7',
        requestId: 'req-test-1',
      },
      'security.product.deleted',
    );
    expect(logger.warn).not.toHaveBeenCalled();
  });

  it.each(['failure', 'blocked', 'denied'] as const)('writes a %s as a warning', (outcome) => {
    const { events, logger } = createEvents();
    events.record('security.login.failed', CTX, { outcome });
    expect(logger.warn).toHaveBeenCalledWith(expect.objectContaining({ event: 'security.login.failed', outcome }), 'security.login.failed');
    expect(logger.info).not.toHaveBeenCalled();
  });

  it('cuts a long username, since the login accepts up to 255 characters', () => {
    const { events, logger } = createEvents();
    events.record('security.login.blocked', CTX, { outcome: 'blocked', username: 'x'.repeat(255) });
    expect(logger.warn.mock.calls[0][0].username).toHaveLength(64);
  });

  it('takes the IP and the request id from the request', () => {
    expect(securityContext({ ip: '198.51.100.4', requestId: 'abc-12345' })).toEqual({ ip: '198.51.100.4', requestId: 'abc-12345' });
  });

  it('describes the session user by id and username, without the role', () => {
    expect(actor({ id: 3, username: 'manager@prueba.local', role: UserRole.Manager })).toEqual({ userId: 3, username: 'manager@prueba.local' });
  });
});
