import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import type { Repository } from 'typeorm';
import { RevokedToken } from './revoked-token.entity.js';

/** Lista de `jti` revocados: lo que hace que un JWT deje de servir antes de su expiración. */
@Injectable()
export class RevokedTokensService {
  constructor(@InjectRepository(RevokedToken) private readonly tokens: Repository<RevokedToken>) {}

  /**
   * Revoca un token hasta su expiración. Revocar dos veces el mismo es inocuo (un doble clic en
   * «Cerrar sesión»). De paso purga las revocaciones ya vencidas: cerrar sesión es poco frecuente y la
   * tabla no crece sin límite.
   */
  async revoke(jti: string, userId: number, expiresAt: Date): Promise<void> {
    await this.tokens.createQueryBuilder().insert().values({ jti, userId, expiresAt }).orIgnore().execute();
    await this.tokens.createQueryBuilder().delete().where('expires_at < now()').execute();
  }

  isRevoked(jti: string): Promise<boolean> {
    return this.tokens.existsBy({ jti });
  }
}
