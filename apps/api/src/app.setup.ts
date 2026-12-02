import type { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Application } from 'express';
import { AllExceptionsFilter } from './common/all-exceptions.filter.js';
import { requestIdMiddleware } from './common/request-id.middleware.js';
import { securityHeaders } from './common/security-headers.middleware.js';
import { createValidationPipe } from './common/validation.pipe.js';
import type { Env } from './config/env.validation.js';
import { SecurityEvents } from './security/security-events.js';

/** Lo que `main.ts` aplica a la app; las pruebas e2e lo reutilizan para probar la misma API. */
export function configureApp(app: INestApplication): void {
  const config = app.get<ConfigService<Env, true>>(ConfigService);

  const express = app.getHttpAdapter().getInstance() as Application;
  // Express anuncia `X-Powered-By: Express`: no se le da al atacante la pila exacta (OWASP A02).
  express.disable('x-powered-by');
  // Cuántos proxies se creen al leer la IP del cliente, que usa el límite de login (SEG-10).
  express.set('trust proxy', config.get('TRUST_PROXY', { infer: true }));
  app.use(securityHeaders({ hsts: config.get('NODE_ENV', { infer: true }) === 'production' }));
  app.use(requestIdMiddleware);
  // Solo el origen del front (SEC-11), con credenciales para que el navegador envíe la cookie de sesión.
  app.enableCors({
    origin: config.get('CORS_ORIGIN', { infer: true }),
    credentials: true,
    // traceparent: el front envía la traza W3C de cada llamada para que la API la continúe (ADR-07).
    allowedHeaders: ['Content-Type', 'X-Request-Id', 'traceparent'],
    exposedHeaders: ['X-Request-Id'],
  });
  app.useGlobalPipes(createValidationPipe());
  app.useGlobalFilters(new AllExceptionsFilter(app.get(SecurityEvents)));
}
