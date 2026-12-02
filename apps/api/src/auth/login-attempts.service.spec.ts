import { HttpStatus } from '@nestjs/common';
import { FAILED_LOGIN_WINDOW_MS, LoginAttemptsService, MAX_FAILED_LOGINS, TooManyLoginAttemptsException } from './login-attempts.service.js';

function failTimes(service: LoginAttemptsService, username: string, times: number): void {
  for (let i = 0; i < times; i++) service.recordFailure(username);
}

describe('LoginAttemptsService (SEG-10)', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-02T00:00:00Z'));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('lets an account try while it has fewer failures than the limit', () => {
    const service = new LoginAttemptsService();
    failTimes(service, 'admin@prueba.local', MAX_FAILED_LOGINS - 1);
    expect(service.retryAfterMs('admin@prueba.local')).toBe(0);
  });

  it('blocks the account once it reaches the limit, until the window ends', () => {
    const service = new LoginAttemptsService();
    failTimes(service, 'admin@prueba.local', MAX_FAILED_LOGINS);
    expect(service.retryAfterMs('admin@prueba.local')).toBe(FAILED_LOGIN_WINDOW_MS);

    vi.advanceTimersByTime(FAILED_LOGIN_WINDOW_MS - 1);
    expect(service.retryAfterMs('admin@prueba.local')).toBe(1);

    vi.advanceTimersByTime(1);
    expect(service.retryAfterMs('admin@prueba.local')).toBe(0);
  });

  it('starts a new window after the previous one expires', () => {
    const service = new LoginAttemptsService();
    failTimes(service, 'admin@prueba.local', MAX_FAILED_LOGINS - 1);
    vi.advanceTimersByTime(FAILED_LOGIN_WINDOW_MS);
    service.recordFailure('admin@prueba.local');
    expect(service.retryAfterMs('admin@prueba.local')).toBe(0);
  });

  it('resets the account after a successful login', () => {
    const service = new LoginAttemptsService();
    failTimes(service, 'admin@prueba.local', MAX_FAILED_LOGINS - 1);
    service.recordSuccess('admin@prueba.local');
    failTimes(service, 'admin@prueba.local', MAX_FAILED_LOGINS - 1);
    expect(service.retryAfterMs('admin@prueba.local')).toBe(0);
  });

  it('counts the same account written with other casing or spaces as one', () => {
    const service = new LoginAttemptsService();
    failTimes(service, 'Admin@Prueba.local', 2);
    failTimes(service, ' admin@prueba.local ', MAX_FAILED_LOGINS - 2);
    expect(service.retryAfterMs('admin@prueba.local')).toBeGreaterThan(0);
  });

  it('keeps accounts apart: blocking one does not affect another', () => {
    const service = new LoginAttemptsService();
    failTimes(service, 'admin@prueba.local', MAX_FAILED_LOGINS);
    expect(service.retryAfterMs('manager@prueba.local')).toBe(0);
  });

  it('answers 429 with the minutes left, rounded up', () => {
    const exception = new TooManyLoginAttemptsException(FAILED_LOGIN_WINDOW_MS - 30_000);
    expect(exception.getStatus()).toBe(HttpStatus.TOO_MANY_REQUESTS);
    expect(exception.message).toBe('Demasiados intentos fallidos para este usuario. Espera 15 minutos antes de reintentar.');
    expect(new TooManyLoginAttemptsException(5_000).message).toContain('Espera 1 minuto antes');
  });
});
