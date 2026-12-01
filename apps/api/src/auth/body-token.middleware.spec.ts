import type { Request, Response } from 'express';
import { bodyTokenMiddleware } from './body-token.middleware.js';

function run(body: unknown, authorization?: string) {
  const req = { body, headers: authorization ? { authorization } : {} } as unknown as Request;
  const next = vi.fn();
  bodyTokenMiddleware(req, {} as Response, next);
  expect(next).toHaveBeenCalledOnce();
  return req;
}

describe('bodyTokenMiddleware', () => {
  it('moves the body token to the Authorization header (HU-02 CA9)', () => {
    const req = run({ upcCode: '778100434956', token: 'abc.def.ghi' });
    expect(req.headers.authorization).toBe('Bearer abc.def.ghi');
    expect(req.body).toEqual({ upcCode: '778100434956' });
  });

  it('keeps an explicit Authorization header and still strips the body field', () => {
    const req = run({ token: 'from-body' }, 'Bearer from-header');
    expect(req.headers.authorization).toBe('Bearer from-header');
    expect(req.body).toEqual({});
  });

  it('leaves requests without a token untouched', () => {
    const req = run({ upcCode: '778100434956' });
    expect(req.headers.authorization).toBeUndefined();
    expect(req.body).toEqual({ upcCode: '778100434956' });
  });
});
