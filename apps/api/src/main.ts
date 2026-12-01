import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { AllExceptionsFilter } from './common/all-exceptions.filter.js';
import { requestIdMiddleware } from './common/request-id.middleware.js';
import { createValidationPipe } from './common/validation.pipe.js';
import type { Env } from './config/env.validation.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const config = app.get<ConfigService<Env, true>>(ConfigService);

  app.use(requestIdMiddleware);
  // Solo el origen del front, con los headers que usa (SEC-11).
  app.enableCors({
    origin: config.get('CORS_ORIGIN', { infer: true }),
    allowedHeaders: ['Authorization', 'Content-Type', 'X-Jwt-Secret', 'X-Request-Id'],
    exposedHeaders: ['X-Request-Id'],
  });
  app.useGlobalPipes(createValidationPipe());
  app.useGlobalFilters(new AllExceptionsFilter(config.get('NODE_ENV', { infer: true }) === 'development'));

  await app.listen(config.get('API_PORT', { infer: true }));
}
await bootstrap();
