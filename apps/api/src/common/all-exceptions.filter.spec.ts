import { ForbiddenException, Logger, NotFoundException, type ArgumentsHost } from '@nestjs/common';
import { QueryFailedError } from 'typeorm';
import type { SecurityEvents } from '../security/security-events.js';
import { UserRole } from '../users/user-role.enum.js';
import { AllExceptionsFilter, type ErrorResponse } from './all-exceptions.filter.js';

/** Ejecuta el filtro con una petición y una respuesta simuladas y devuelve el body enviado. */
function respond(exception: unknown, securityEvents?: SecurityEvents): ErrorResponse {
  const res = { status: vi.fn().mockReturnThis(), json: vi.fn() };
  const req = {
    requestId: 'req-1',
    method: 'POST',
    path: '/products',
    ip: '203.0.113.7',
    user: { id: 2, username: 'manager@prueba.local', role: UserRole.Manager },
  };
  const host = { switchToHttp: () => ({ getRequest: () => req, getResponse: () => res }) } as unknown as ArgumentsHost;
  new AllExceptionsFilter(securityEvents).catch(exception, host);
  const body = res.json.mock.calls[0][0] as ErrorResponse;
  expect(res.status).toHaveBeenCalledWith(body.statusCode);
  return body;
}

function databaseError(code: string, constraint?: string): QueryFailedError {
  return new QueryFailedError('INSERT INTO products ...', [], Object.assign(new Error('db'), { code, constraint }));
}

describe('AllExceptionsFilter', () => {
  beforeEach(() => {
    vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
    vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
  });
  afterEach(() => vi.restoreAllMocks());

  it('answers 409 when the UPC is already in the catalog (HU-02 CA5)', () => {
    expect(respond(databaseError('23505', 'uq_products_upc_code'))).toMatchObject({
      statusCode: 409,
      error: 'Conflict',
      message: 'El código UPC ya existe',
      requestId: 'req-1',
      path: '/products',
    });
  });

  it('answers a generic 409 for another unique constraint', () => {
    expect(respond(databaseError('23505', 'uq_other'))).toMatchObject({ statusCode: 409, message: 'El registro ya existe' });
  });

  it.each(['23503', '23514'])('answers 400 when the database rejects a foreign key or a check (%s)', (code) => {
    expect(respond(databaseError(code))).toMatchObject({ statusCode: 400, message: 'Los datos no cumplen las reglas del catálogo' });
  });

  it('translates the authorization 403 of a manager (HU-04 CA4)', () => {
    expect(respond(new ForbiddenException())).toMatchObject({ statusCode: 403, message: 'No tienes permisos para esta acción' });
  });

  it('records a 403 as a security event with the user, the route and the IP (SEG-11)', () => {
    const securityEvents = { record: vi.fn() };
    respond(new ForbiddenException(), securityEvents as unknown as SecurityEvents);
    expect(securityEvents.record).toHaveBeenCalledWith(
      'security.access.denied',
      { ip: '203.0.113.7', requestId: 'req-1' },
      { outcome: 'denied', userId: 2, username: 'manager@prueba.local', method: 'POST', path: '/products' },
    );
  });

  it('records no security event for other errors', () => {
    const securityEvents = { record: vi.fn() };
    respond(new NotFoundException(), securityEvents as unknown as SecurityEvents);
    expect(securityEvents.record).not.toHaveBeenCalled();
  });

  it('hides the technical detail of an unexpected error (SEC-08)', () => {
    const body = respond(new Error('relation "products" does not exist'));
    expect(body).toMatchObject({ statusCode: 500, message: 'Ocurrió un error inesperado. Comunica a soporte el requestId.' });
    expect(JSON.stringify(body)).not.toContain('relation');
    expect(body.timestamp).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/);
  });
});
