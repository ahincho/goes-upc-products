import { createHash, timingSafeEqual } from 'node:crypto';
import { Injectable, UnauthorizedException, type CanActivate, type ExecutionContext } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Reflector } from '@nestjs/core';
import type { AppRequest } from '../common/app-request.js';
import type { Env } from '../config/env.validation.js';
import { SKIP_SECRET_HEADER } from './decorators.js';

const digest = (value: string) => createHash('sha256').update(value).digest();

/**
 * Primer eslabón de la cadena (D-10): exige `X-Jwt-Secret` como pide el PDF, pero solo lo **compara**
 * con el secreto de la API, en tiempo constante. Nunca lo usa para firmar ni verificar (SEC-01).
 */
@Injectable()
export class JwtSecretGuard implements CanActivate {
  private readonly expected: Buffer;

  constructor(
    private readonly reflector: Reflector,
    config: ConfigService<Env, true>,
  ) {
    this.expected = digest(config.get('JWT_SECRET', { infer: true }));
  }

  canActivate(context: ExecutionContext): boolean {
    const skip = this.reflector.getAllAndOverride<boolean>(SKIP_SECRET_HEADER, [context.getHandler(), context.getClass()]);
    if (skip) return true;
    const header = context.switchToHttp().getRequest<AppRequest>().header('x-jwt-secret');
    // Se comparan los hash para que la longitud del valor recibido no se filtre por el tiempo.
    if (!header || !timingSafeEqual(digest(header), this.expected)) {
      throw new UnauthorizedException('El header X-Jwt-Secret falta o no es válido');
    }
    return true;
  }
}
