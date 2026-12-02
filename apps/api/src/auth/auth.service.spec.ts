import { UnauthorizedException } from '@nestjs/common';
import { JwtError, type JwtClaims, type TokenService } from '@nestjs/authentication';
import bcrypt from 'bcryptjs';
import type { UsersService } from '../users/users.service.js';
import { UserRole } from '../users/user-role.enum.js';
import { AuthService, INVALID_CREDENTIALS } from './auth.service.js';
import type { RevokedTokensService } from './revoked-tokens.service.js';
import type { SessionTokenVerifier } from './session-token.verifier.js';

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
  return {
    service: new AuthService(
      users as unknown as UsersService,
      tokens as unknown as TokenService,
      sessionTokens as unknown as SessionTokenVerifier,
      revokedTokens as unknown as RevokedTokensService,
    ),
    tokens,
    sessionTokens,
    revokedTokens,
  };
}

describe('AuthService.login', () => {
  it('issues a token for the user id carrying username and role (HU-03 CA1)', async () => {
    const { service, tokens } = await createService();
    await expect(service.login('admin@prueba.local', 'Admin123!')).resolves.toEqual({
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
    await expect(service.login(username, password)).rejects.toThrow(new UnauthorizedException(INVALID_CREDENTIALS));
    expect(tokens.issue).not.toHaveBeenCalled();
  });
});

describe('AuthService.logout', () => {
  it('revokes the session token until it expires, so a copied cookie stops working (OWASP A07)', async () => {
    const { service, revokedTokens } = await createService();
    await service.logout('signed.jwt.token');
    expect(revokedTokens.revoke).toHaveBeenCalledWith('jti-1', 1, new Date(1_800_000_000 * 1000));
  });

  it.each([
    ['no cookie', undefined],
    ['an expired or forged token', 'forged.jwt.token'],
  ])('has nothing to revoke with %s, and does not fail', async (_case, token) => {
    const { service, revokedTokens } = await createService();
    await expect(service.logout(token)).resolves.toBeUndefined();
    expect(revokedTokens.revoke).not.toHaveBeenCalled();
  });

  it('lets an unexpected verification error through instead of hiding it', async () => {
    const { service, sessionTokens } = await createService();
    sessionTokens.verify.mockRejectedValueOnce(new Error('config broken'));
    await expect(service.logout('signed.jwt.token')).rejects.toThrow('config broken');
  });
});
