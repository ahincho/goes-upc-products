import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AuthenticationModule } from '@nestjs/authentication';
import { ThrottlerModule } from '@nestjs/throttler';
import type { Env } from '../config/env.validation.js';
import { UsersModule } from '../users/users.module.js';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { TOKEN_AUDIENCE, TOKEN_ISSUER } from './auth-types.js';
import { CookieJwtAuth } from './cookie-jwt.provider.js';

/** Intentos de login permitidos por IP en una ventana de un minuto. */
export const LOGIN_ATTEMPTS_PER_MINUTE = 10;

@Module({
  imports: [
    UsersModule,
    // Registra AuthenticationGuard como guard global: toda ruta exige sesión salvo @Public() (401).
    AuthenticationModule.forRootAsync({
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
        // Solo el JWT de la cookie: sin refresh tokens no hace falta un almacén.
        refreshToken: false as const,
      }),
    }),
    ThrottlerModule.forRoot({
      throttlers: [{ ttl: 60_000, limit: LOGIN_ATTEMPTS_PER_MINUTE }],
      errorMessage: 'Demasiados intentos de inicio de sesión. Espera un minuto antes de reintentar.',
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService, CookieJwtAuth],
})
export class AuthModule {}
