import { STATUS_CODES } from 'node:http';
import { Catch, HttpException, HttpStatus, Logger, type ArgumentsHost, type ExceptionFilter } from '@nestjs/common';
import type { Response } from 'express';
import { AuthenticationError } from '@nestjs/authentication';
import { EntityNotFoundError, QueryFailedError } from 'typeorm';
import { SESSION_REVOKED } from '../auth/cookie-jwt.provider.js';
import { actor, type SecurityEvents, securityContext } from '../security/security-events.js';
import type { AppRequest } from './app-request.js';
import { formatUtc } from './utc-date.js';

export interface FieldError {
  field: string;
  message: string;
}

/** Formato único de error de toda la API (ADR-06, API-06). */
export interface ErrorResponse {
  statusCode: number;
  error: string;
  message: string;
  details?: FieldError[];
  requestId: string;
  path: string;
  timestamp: string;
}

/**
 * `@nestjs/authentication` responde 401 con un `errorCode` y mensajes en inglés (`token expired`,
 * `invalid signature`…), y `@nestjs/authorization` 403 con `Forbidden`. Se traducen para que el front
 * muestre un texto en español. Los 401 propios (los del login) no traen `errorCode` y se conservan.
 */
function translateAuthMessage(status: number, message: string, errorCode: string | undefined, cause: unknown): string {
  if (status === 401 && errorCode === 'missing_credentials') return 'Falta el token de acceso';
  if (status === 401 && errorCode === SESSION_REVOKED) return 'La sesión se cerró; inicia sesión de nuevo';
  if (status === 401 && (errorCode || cause instanceof AuthenticationError)) {
    return /expired/i.test(message) ? 'La sesión expiró; inicia sesión de nuevo' : 'El token no es válido';
  }
  if (status === 403 && message === 'Forbidden') return 'No tienes permisos para esta acción';
  return message;
}

/** Mensajes para las restricciones con nombre de la migración (ADR-10). */
const UNIQUE_MESSAGES: Record<string, string> = {
  uq_products_upc_code: 'El código UPC ya existe',
};

/**
 * Traduce cualquier excepción al formato único. Un error inesperado devuelve un mensaje genérico con
 * el `requestId`; el detalle completo va al log con ese mismo `requestId`, para que soporte lo encuentre
 * sin exponer SQL ni stack traces (SEC-08).
 */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger('Errors');

  /** Con `securityEvents`, un 403 deja un evento de seguridad: alguien intentó algo sin permiso (SEG-11). */
  constructor(private readonly securityEvents?: SecurityEvents) {}

  catch(exception: unknown, host: ArgumentsHost): void {
    const http = host.switchToHttp();
    const req = http.getRequest<AppRequest>();
    const res = http.getResponse<Response>();
    const { statusCode, message, details } = this.describe(exception);
    // req.path no incluye la query: lo que un cliente mande en ella no llega al log ni a la respuesta (SEC-02).
    const path = req.path;

    if (statusCode >= 500) {
      const stack = exception instanceof Error ? exception.stack : String(exception);
      this.logger.error(`[${req.requestId}] ${req.method} ${path}: ${stack}`);
    } else {
      this.logger.warn(`[${req.requestId}] ${req.method} ${path} -> ${statusCode} ${message}`);
    }
    if (statusCode === HttpStatus.FORBIDDEN && this.securityEvents) {
      this.securityEvents.record('security.access.denied', securityContext(req), {
        outcome: 'denied',
        ...(req.user ? actor(req.user) : {}),
        method: req.method,
        path,
      });
    }

    const body: ErrorResponse = {
      statusCode,
      error: STATUS_CODES[statusCode] ?? 'Error',
      message,
      ...(details ? { details } : {}),
      requestId: req.requestId,
      path,
      timestamp: formatUtc(new Date()),
    };
    res.status(statusCode).json(body);
  }

  private describe(exception: unknown): { statusCode: number; message: string; details?: FieldError[] } {
    if (exception instanceof HttpException) {
      const response = exception.getResponse();
      if (typeof response === 'string') return { statusCode: exception.getStatus(), message: response };
      const { message, details, errorCode } = response as { message?: unknown; details?: FieldError[]; errorCode?: string };
      const text = Array.isArray(message) ? message.join('; ') : typeof message === 'string' ? message : exception.message;
      return { statusCode: exception.getStatus(), message: translateAuthMessage(exception.getStatus(), text, errorCode, exception.cause), details };
    }
    if (exception instanceof EntityNotFoundError) {
      return { statusCode: HttpStatus.NOT_FOUND, message: 'El recurso no existe' };
    }
    if (exception instanceof QueryFailedError) {
      const { code, constraint } = exception.driverError as { code?: string; constraint?: string };
      if (code === '23505') {
        return { statusCode: HttpStatus.CONFLICT, message: UNIQUE_MESSAGES[constraint ?? ''] ?? 'El registro ya existe' };
      }
      if (code === '23503' || code === '23514') {
        return { statusCode: HttpStatus.BAD_REQUEST, message: 'Los datos no cumplen las reglas del catálogo' };
      }
    }
    return {
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      message: 'Ocurrió un error inesperado. Comunica a soporte el requestId.',
    };
  }
}
