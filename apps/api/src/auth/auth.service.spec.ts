import { UnauthorizedException } from '@nestjs/common';
import { JwtError, type JwtClaims, type TokenService } from '@nestjs/authentication';
import bcrypt from 'bcryptjs';
import type { UsersService } from '../users/users.service.js';
import { UserRole } from '../users/user-role.enum.js';
import { AuthService, INVALID_CREDENTIALS } from './auth.service.js';
import { LoginAttemptsService, MAX_FAILED_LOGINS, TooManyLoginAttemptsException } from './login-attempts.service.js';
import type { RevokedTokensService } from './revoked-tokens.service.js';
import type { SessionTokenVerifier } from './session-token.verifier.js';
import type { SecurityContext, SecurityEvents } from '../security/security-events.js';

const CTX: SecurityContext = { ip: '203.0.113.7', requestId: 'req-test-1' };

async function createService() {
  const admin = {
    id: 1,
    username: 'admin@prueba.local',
    passwordHash: await bcrypt.hash('Admin123!', 4),
    role: UserRole.Admin,
  };
  const users = { findByUsername: vi.fn(async (u: string) => (u === admin.username ? admin : null)) };
  const tokens = { issue: vi.fn(async () => ({ accessToken: 'signed.jwt.token', expiresIn: 28_800 })) };
  const sessionTokens = {
    verify: vi.fn(async (token: string): Promise<JwtClaims> => {
      if (token === 'signed.jwt.token') return { sub: '1', jti: 'jti-1', exp: 1_800_000_000 };
      throw new JwtError('invalid signature');
    }),
  };
  const revokedTokens = { revoke: vi.fn(async () => undefined) };
  const loginAttempts = new LoginAttemptsService();
  const securityEvents = { record: vi.fn() };
  return {
    service: new AuthService(
      users as unknown as UsersService,
      tokens as unknown as TokenService,
      sessionTokens as unknown as SessionTokenVerifier,
      revokedTokens as unknown as RevokedTokensService,
      loginAttempts,
      securityEvents as unknown as SecurityEvents,
    ),
    securityEvents,
    users,
    loginAttempts,
    tokens,
    sessionTokens,
    revokedTokens,
  };
}

describe('AuthService.login', () => {
  it('issues a token for the user id carrying username and role (HU-03 CA1)', async () => {
    const { service, tokens } = await createService();
    await expect(service.login('admin@prueba.local', 'Admin123!', CTX)).resolves.toEqual({
      token: 'signed.jwt.token',
      expiresIn: 28_800,
      user: { id: 1, username: 'admin@prueba.local', role: 'admin' },
    });
    expect(tokens.issue).toHaveBeenCalledWith('1', {
      method: 'password',
      claims: { username: 'admin@prueba.local', role: 'admin', amr: ['pwd'] },
    });
  });

  it.each([
    ['an unknown user', 'noexiste@prueba.local', 'Admin123!'],
    ['a wrong password', 'admin@prueba.local', 'incorrecta'],
  ])('answers the same message for %s, so users cannot be enumerated (SEC-10)', async (_case, username, password) => {
    const { service, tokens } = await createService();
    await expect(service.login(username, password, CTX)).rejects.toThrow(new UnauthorizedException(INVALID_CREDENTIALS));
    expect(tokens.issue).not.toHaveBeenCalled();
  });
});

describe('AuthService.login with too many failures (SEG-10)', () => {
  async function failLogins(service: AuthService, username: string, times: number) {
    for (let i = 0; i < times; i++) {
      await expect(service.login(username, 'incorrecta', CTX)).rejects.toThrow(UnauthorizedException);
    }
  }

  it('answers 429 once the account reaches the limit, even with the right password', async () => {
    const { service, tokens, users } = await createService();
    await failLogins(service, 'admin@prueba.local', MAX_FAILED_LOGINS);
    users.findByUsername.mockClear();

    await expect(service.login('admin@prueba.local', 'Admin123!', CTX)).rejects.toThrow(TooManyLoginAttemptsException);
    expect(users.findByUsername).not.toHaveBeenCalled();
    expect(tokens.issue).not.toHaveBeenCalled();
  });

  it('answers the same 429 for an unknown user, so it does not reveal which accounts exist', async () => {
    const { service } = await createService();
    await failLogins(service, 'admin@prueba.local', MAX_FAILED_LOGINS);
    await failLogins(service, 'noexiste@prueba.local', MAX_FAILED_LOGINS);

    const known = (await service.login('admin@prueba.local', 'x', CTX).catch((error: unknown) => error)) as Error;
    const unknown = (await service.login('noexiste@prueba.local', 'x', CTX).catch((error: unknown) => error)) as Error;
    expect(known).toBeInstanceOf(TooManyLoginAttemptsException);
    expect(unknown).toBeInstanceOf(TooManyLoginAttemptsException);
    expect(unknown.message).toBe(known.message);
  });

  it('resets the count after a successful login', async () => {
    const { service } = await createService();
    await failLogins(service, 'admin@prueba.local', MAX_FAILED_LOGINS - 1);
    await service.login('admin@prueba.local', 'Admin123!', CTX);
    await failLogins(service, 'admin@prueba.local', MAX_FAILED_LOGINS - 1);
    await expect(service.login('admin@prueba.local', 'Admin123!', CTX)).resolves.toMatchObject({ token: 'signed.jwt.token' });
  });
});

describe('AuthService security events (SEG-11)', () => {
  it('records a successful login with the user, the IP and the request id', async () => {
    const { service, securityEvents } = await createService();
    await service.login('admin@prueba.local', 'Admin123!', CTX);
    expect(securityEvents.record).toHaveBeenCalledWith('security.login.succeeded', CTX, { outcome: 'success', userId: 1, username: 'admin@prueba.local' });
  });

  it('records a wrong password with the user it belongs to', async () => {
    const { service, securityEvents } = await createService();
    await service.login('admin@prueba.local', 'incorrecta', CTX).catch(() => undefined);
    expect(securityEvents.record).toHaveBeenCalledWith('security.login.failed', CTX, {
      outcome: 'failure',
      reason: 'wrong_password',
      userId: 1,
      username: 'admin@prueba.local',
    });
  });

  it('records an unknown user without the typed name, which may be a password in the wrong field', async () => {
    const { service, securityEvents } = await createService();
    await service.login('Admin123!', 'admin@prueba.local', CTX).catch(() => undefined);
    expect(securityEvents.record).toHaveBeenCalledWith('security.login.failed', CTX, { outcome: 'failure', reason: 'unknown_user' });
  });

  it('records a blocked attempt with the account under attack', async () => {
    const { service, securityEvents } = await createService();
    for (let i = 0; i < MAX_FAILED_LOGINS; i++) await service.login('admin@prueba.local', 'incorrecta', CTX).catch(() => undefined);
    await service.login('admin@prueba.local', 'Admin123!', CTX).catch(() => undefined);
    expect(securityEvents.record).toHaveBeenLastCalledWith('security.login.blocked', CTX, { outcome: 'blocked', username: 'admin@prueba.local' });
  });

  it('never puts the password in any login event', async () => {
    const { service, securityEvents } = await createService();
    await service.login('admin@prueba.local', 'Admin123!', CTX);
    await service.login('admin@prueba.local', 'incorrecta', CTX).catch(() => undefined);
    expect(JSON.stringify(securityEvents.record.mock.calls)).not.toMatch(/Admin123!|incorrecta/);
  });

  it('records a logout with the user of the revoked session', async () => {
    const { service, securityEvents, sessionTokens } = await createService();
    sessionTokens.verify.mockResolvedValueOnce({ sub: '1', jti: 'jti-1', exp: 1_800_000_000, username: 'admin@prueba.local' });
    await service.logout('signed.jwt.token', CTX);
    expect(securityEvents.record).toHaveBeenCalledWith('security.logout', CTX, { outcome: 'success', userId: 1, username: 'admin@prueba.local' });
  });
});

describe('AuthService.logout', () => {
  it('revokes the session token until it expires, so a copied cookie stops working (OWASP A07)', async () => {
    const { service, revokedTokens } = await createService();
    await service.logout('signed.jwt.token', CTX);
    expect(revokedTokens.revoke).toHaveBeenCalledWith('jti-1', 1, new Date(1_800_000_000 * 1000));
  });

  it.each([
    ['no cookie', undefined],
    ['an expired or forged token', 'forged.jwt.token'],
  ])('has nothing to revoke with %s, and does not fail', async (_case, token) => {
    const { service, revokedTokens } = await createService();
    await expect(service.logout(token, CTX)).resolves.toBeUndefined();
    expect(revokedTokens.revoke).not.toHaveBeenCalled();
  });

  it('lets an unexpected verification error through instead of hiding it', async () => {
    const { service, sessionTokens } = await createService();
    sessionTokens.verify.mockRejectedValueOnce(new Error('config broken'));
    await expect(service.logout('signed.jwt.token', CTX)).rejects.toThrow('config broken');
  });
});
