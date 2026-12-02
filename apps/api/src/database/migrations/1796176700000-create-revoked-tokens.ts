import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Tokens revocados al cerrar sesión (OWASP A07): el JWT sigue siendo válido hasta su `exp`, así que la
 * API guarda su `jti` hasta entonces y lo rechaza. El índice sobre `expires_at` sirve a la purga.
 */
export class CreateRevokedTokens1796176700000 implements MigrationInterface {
  name = 'CreateRevokedTokens1796176700000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE revoked_tokens (
        jti        varchar(64)  NOT NULL,
        user_id    integer      NOT NULL,
        expires_at timestamptz  NOT NULL,
        revoked_at timestamptz  NOT NULL DEFAULT now(),
        CONSTRAINT pk_revoked_tokens PRIMARY KEY (jti),
        CONSTRAINT fk_revoked_tokens_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
      )
    `);
    await queryRunner.query(`CREATE INDEX ix_revoked_tokens_expires_at ON revoked_tokens (expires_at)`);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE revoked_tokens`);
  }
}
