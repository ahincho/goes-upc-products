import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtVerifier, type JwtClaims } from '@nestjs/authentication';
import type { Env } from '../config/env.validation.js';

/**
 * Verifica el JWT de la cookie de sesión con el secreto de la API (nunca uno que envíe el cliente,
 * SEC-01): HS256, emisor, audiencia y expiración. Lo comparten la autenticación de cada petición y el
 * cierre de sesión, que necesita el `jti` y el `exp` de un token válido para revocarlo.
 */
@Injectable()
export class SessionTokenVerifier {
  private readonly verifier: JwtVerifier;

  constructor(config: ConfigService<Env, true>) {
    this.verifier = new JwtVerifier({
      key: config.get('JWT_SECRET', { infer: true }),
      algorithms: ['HS256'],
      issuer: config.get('JWT_ISSUER', { infer: true }),
      audience: config.get('JWT_AUDIENCE', { infer: true }),
    });
  }

  /** Lanza `JwtError` (401) si la firma, el algoritmo, el emisor, la audiencia o la expiración no valen. */
  verify(token: string): Promise<JwtClaims> {
    return this.verifier.verify(token);
  }
}
