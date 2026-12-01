import { readCookie, sessionCookieOptions } from './session-cookie.js';

describe('session cookie', () => {
  it('is httpOnly and SameSite=Strict, so scripts cannot read it and other sites cannot send it', () => {
    expect(sessionCookieOptions(false, 60)).toEqual({ httpOnly: true, sameSite: 'strict', secure: false, path: '/', maxAge: 60_000 });
    expect(sessionCookieOptions(true).secure).toBe(true);
  });

  it('reads one cookie among several', () => {
    expect(readCookie('a=1; catalogo_session=abc.def.ghi; b=2', 'catalogo_session')).toBe('abc.def.ghi');
    expect(readCookie('a=1', 'catalogo_session')).toBeUndefined();
    expect(readCookie(undefined, 'catalogo_session')).toBeUndefined();
  });
});
