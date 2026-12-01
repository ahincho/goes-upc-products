import { UnauthorizedException } from '@nestjs/common';
import type { TokenService } from '@nestjs/authentication';
import bcrypt from 'bcryptjs';
import type { UsersService } from '../users/users.service.js';
import { UserRole } from '../users/user-role.enum.js';
import { AuthService, INVALID_CREDENTIALS } from './auth.service.js';

async function createService() {
  const admin = {
    id: 1,
    username: 'admin@prueba.local',
    passwordHash: await bcrypt.hash('Admin123!', 4),
    role: UserRole.Admin,
  };
  const users = { findByUsername: vi.fn(async (u: string) => (u === admin.username ? admin : null)) };
  const tokens = { issue: vi.fn(async () => ({ accessToken: 'signed.jwt.token', expiresIn: 28_800 })) };
  return {
    service: new AuthService(users as unknown as UsersService, tokens as unknown as TokenService),
    tokens,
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
