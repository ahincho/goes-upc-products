import { Column, Entity, PrimaryColumn } from 'typeorm';

/**
 * Un JWT cuya sesión se cerró antes de su expiración (OWASP A07). El token sigue siendo criptográficamente
 * válido hasta su `exp`: esta fila es lo que hace que la API lo rechace. Pasada la expiración ya no
 * hace falta, porque la verificación lo rechaza sola, y se purga.
 */
@Entity({ name: 'revoked_tokens' })
export class RevokedToken {
  /** El `jti` del token: aleatorio y único por inicio de sesión. */
  @PrimaryColumn({ type: 'varchar', length: 64 })
  jti: string;

  @Column({ name: 'user_id', type: 'integer' })
  userId: number;

  /** El `exp` del token: hasta entonces hay que recordar la revocación. */
  @Column({ name: 'expires_at', type: 'timestamptz' })
  expiresAt: Date;

  @Column({ name: 'revoked_at', type: 'timestamptz', default: () => 'now()' })
  revokedAt: Date;
}
