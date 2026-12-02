// Primero: la telemetría tiene que arrancar antes de que se carguen `http` y `pg` (ADR-07).
import './observability/register.js';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { Logger } from 'nestjs-pino';
import { AppModule } from './app.module.js';
import { configureApp } from './app.setup.js';
import type { Env } from './config/env.validation.js';

async function bootstrap() {
  // Los logs de arranque esperan a pino, para salir todos en JSON.
  const app = await NestFactory.create(AppModule, { bufferLogs: true });
  app.useLogger(app.get(Logger));
  // Sin esto Nest no avisa del apagado y las trazas pendientes no se envían.
  app.enableShutdownHooks();
  configureApp(app);
  await app.listen(app.get<ConfigService<Env, true>>(ConfigService).get('API_PORT', { infer: true }));
}
await bootstrap();
