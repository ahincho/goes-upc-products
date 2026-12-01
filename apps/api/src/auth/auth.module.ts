import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { AuthenticationGuard, AuthenticationModule } from '@nestjs/authentication';
import { ThrottlerModule } from '@nestjs/throttler';
import type { Env } from '../config/env.validation.js';
import { UsersModule } from '../users/users.module.js';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { TOKEN_AUDIENCE, TOKEN_ISSUER } from './auth-types.js';
import { JwtAuth } from './jwt-auth.provider.js';
import { JwtSecretGuard } from './jwt-secret.guard.js';

/** Intentos de login permitidos por IP en una ventana de un minuto. */
export const LOGIN_ATTEMPTS_PER_MINUTE = 10;

@Module({
  imports: [
    UsersModule,
    AuthenticationModule.forRootAsync({
      // El guard se registra abajo, después de JwtSecretGuard, para respetar el orden de D-10.
      globalGuard: false,
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) => ({
        accessToken: {
          key: config.get('JWT_SECRET', { infer: true }),
          alg: 'HS256' as const,
          issuer: TOKEN_ISSUER,
          audience: TOKEN_AUDIENCE,
          // validateEnv ya garantizó la forma <número><s|m|h|d>.
          ttl: config.get('JWT_EXPIRES_IN', { infer: true }) as `${number}${'s' | 'm' | 'h' | 'd'}`,
        },
        // Solo access token: el PDF no pide refresh tokens y así no hace falta un almacén.
        refreshToken: false as const,
      }),
    }),
    ThrottlerModule.forRoot({
      throttlers: [{ ttl: 60_000, limit: LOGIN_ATTEMPTS_PER_MINUTE }],
      errorMessage: 'Demasiados intentos de inicio de sesión. Espera un minuto antes de reintentar.',
    }),
  ],
  controllers: [AuthController],
  providers: [
    AuthService,
    JwtAuth,
    // La cadena de D-10, en este orden: X-Jwt-Secret (401) → token (401). El rol (403) lo decide
    // AuthorizationGuard, que AuthorizationModule registra después.
    { provide: APP_GUARD, useClass: JwtSecretGuard },
    { provide: APP_GUARD, useClass: AuthenticationGuard },
  ],
})
export class AuthModule {}
