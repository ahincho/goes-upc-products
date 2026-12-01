import { randomUUID } from 'node:crypto';
import type { NextFunction, Response } from 'express';
import type { AppRequest } from './app-request.js';

const VALID_REQUEST_ID = /^[A-Za-z0-9-]{8,64}$/;

/** Reutiliza el `X-Request-Id` del cliente si es razonable; si no, genera uno. Lo devuelve siempre. */
export function requestIdMiddleware(req: AppRequest, res: Response, next: NextFunction): void {
  const incoming = req.header('x-request-id');
  req.requestId = incoming && VALID_REQUEST_ID.test(incoming) ? incoming : randomUUID();
  res.setHeader('X-Request-Id', req.requestId);
  next();
}
