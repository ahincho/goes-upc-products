import { UnauthorizedException } from '@nestjs/common';
import type { TokenService } from '@nestjs/authentication';
import bcrypt from 'bcryptjs';
import type { UsersService } from '../users/users.service.js';
import { UserRole } from '../users/user-role.enum.js';
import { AuthService } from './auth.service.js';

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
      accessToken: 'signed.jwt.token',
      expiresIn: 28_800,
    });
    expect(tokens.issue).toHaveBeenCalledWith('1', {
      method: 'password',
      claims: { username: 'admin@prueba.local', role: 'admin', amr: ['pwd'] },
    });
  });

  it('says the user does not exist (HU-03 CA2)', async () => {
    const { service, tokens } = await createService();
    await expect(service.login('noexiste@prueba.local', 'Admin123!')).rejects.toThrow(
      new UnauthorizedException('El usuario no existe'),
    );
    expect(tokens.issue).not.toHaveBeenCalled();
  });

  it('says the password is wrong (HU-03 CA2)', async () => {
    const { service, tokens } = await createService();
    await expect(service.login('admin@prueba.local', 'incorrecta')).rejects.toThrow(
      new UnauthorizedException('La contraseña es incorrecta'),
    );
    expect(tokens.issue).not.toHaveBeenCalled();
  });
});
