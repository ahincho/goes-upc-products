import { Module, type OnApplicationShutdown } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { LoggerModule } from 'nestjs-pino';
import type { AppRequest } from '../common/app-request.js';
import type { Env } from '../config/env.validation.js';
import { HttpRouteGuard } from './http-route.guard.js';
import { telemetryLogDestination, traceLogMixin } from './log-telemetry.js';
import { isIgnoredPath, pathOf, REDACTED_LOG_PATHS } from './redaction.js';
import { shutdownTelemetry } from './telemetry.js';

/**
 * Logs estructurados con pino y su correlación con las trazas (ADR-07). La telemetría ya arrancó
 * en `register.ts`; este módulo la conecta con Nest y la apaga junto con la app.
 *
 * Va primero en los `imports` de `AppModule`: su guard tiene que correr antes que los de
 * autenticación para que los 401 y 403 también lleven la ruta.
 */
@Module({
  imports: [
    LoggerModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) => ({
        pinoHttp: [
          {
            level: config.get('NODE_ENV', { infer: true }) === 'test' ? 'silent' : 'info',
            mixin: traceLogMixin,
            // El mismo identificador que devuelve X-Request-Id y que llevan los errores (ADR-06).
            genReqId: (req) => (req as AppRequest).requestId,
            autoLogging: { ignore: (req) => isIgnoredPath(req.url) },
            redact: REDACTED_LOG_PATHS,
            serializers: {
              // Solo la ruta: la query de /auth/login trae la contraseña.
              req: (req: { id: unknown; method: string; url: string }) => ({
                id: req.id,
                method: req.method,
                url: pathOf(req.url),
              }),
              // Los headers de la respuesta no aportan al diagnóstico y llenan cada línea.
              res: (res: { statusCode: number }) => ({ statusCode: res.statusCode }),
            },
            customProps: (req) => ({ user: (req as AppRequest).user?.username }),
          },
          telemetryLogDestination(),
        ],
      }),
    }),
  ],
  providers: [{ provide: APP_GUARD, useClass: HttpRouteGuard }],
})
export class ObservabilityModule implements OnApplicationShutdown {
  onApplicationShutdown(): Promise<void> {
    return shutdownTelemetry();
  }
}
