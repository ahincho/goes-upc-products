import type { NextFunction, Request, Response } from 'express';

/**
 * El PDF pide el token en el campo `token` del body en crear, editar y eliminar (SEC-06).
 * `JwtBearerProvider` solo lee `Authorization: Bearer`, así que este middleware, que corre después
 * del parser JSON y antes de los guards, lo copia al header si el header no vino. El campo se quita
 * del body en cualquier caso: no es un dato del producto y la validación del DTO lo rechazaría.
 */
export function bodyTokenMiddleware(req: Request, _res: Response, next: NextFunction): void {
  const body = req.body as Record<string, unknown> | undefined;
  if (body && typeof body === 'object' && 'token' in body) {
    const { token } = body;
    delete body.token;
    if (typeof token === 'string' && token !== '' && !req.headers.authorization) {
      req.headers.authorization = `Bearer ${token}`;
    }
  }
  next();
}
