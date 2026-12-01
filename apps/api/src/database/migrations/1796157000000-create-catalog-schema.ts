import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Esquema inicial (ADR-10): catálogo, usuarios y staging de la carga.
 * SQL explícito para que las reglas vivan en la base de datos y no solo en el código:
 * UPC de 12 dígitos como texto, códigos en mayúsculas, llaves foráneas y fechas en UTC.
 */
export class CreateCatalogSchema1796157000000 implements MigrationInterface {
  name = 'CreateCatalogSchema1796157000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE categories (
        id   integer GENERATED ALWAYS AS IDENTITY,
        code varchar(20)  NOT NULL,
        name varchar(100),
        CONSTRAINT pk_categories PRIMARY KEY (id),
        CONSTRAINT uq_categories_code UNIQUE (code),
        CONSTRAINT ck_categories_code_format CHECK (code ~ '^[A-Z0-9]+$')
      )
    `);

    await queryRunner.query(`
      CREATE TABLE subcategories (
        id          integer GENERATED ALWAYS AS IDENTITY,
        code        varchar(30)  NOT NULL,
        name        varchar(100),
        category_id integer      NOT NULL,
        CONSTRAINT pk_subcategories PRIMARY KEY (id),
        CONSTRAINT uq_subcategories_code UNIQUE (code),
        CONSTRAINT ck_subcategories_code_format CHECK (code ~ '^[A-Z0-9]+-[A-Z0-9]+$'),
        CONSTRAINT fk_subcategories_category FOREIGN KEY (category_id)
          REFERENCES categories (id) ON DELETE RESTRICT
      )
    `);
    await queryRunner.query(`CREATE INDEX ix_subcategories_category_id ON subcategories (category_id)`);

    await queryRunner.query(`
      CREATE TABLE products (
        id              integer GENERATED ALWAYS AS IDENTITY,
        source_id       integer,
        upc_code        char(12)     NOT NULL,
        upc_description varchar(255),
        subcategory_id  integer      NOT NULL,
        created_at      timestamptz  NOT NULL DEFAULT now(),
        updated_at      timestamptz  NOT NULL DEFAULT now(),
        created_by      varchar(100) NOT NULL,
        updated_by      varchar(100) NOT NULL,
        CONSTRAINT pk_products PRIMARY KEY (id),
        CONSTRAINT uq_products_upc_code UNIQUE (upc_code),
        CONSTRAINT ck_products_upc_code_format CHECK (upc_code ~ '^[0-9]{12}$'),
        CONSTRAINT fk_products_subcategory FOREIGN KEY (subcategory_id)
          REFERENCES subcategories (id) ON DELETE RESTRICT
      )
    `);
    await queryRunner.query(`CREATE INDEX ix_products_subcategory_id ON products (subcategory_id)`);

    await queryRunner.query(`CREATE TYPE user_role AS ENUM ('admin', 'manager')`);
    await queryRunner.query(`
      CREATE TABLE users (
        id            integer GENERATED ALWAYS AS IDENTITY,
        username      varchar(255) NOT NULL,
        password_hash varchar(255) NOT NULL,
        role          user_role    NOT NULL,
        created_at    timestamptz  NOT NULL DEFAULT now(),
        updated_at    timestamptz  NOT NULL DEFAULT now(),
        CONSTRAINT pk_users PRIMARY KEY (id),
        CONSTRAINT uq_users_username UNIQUE (username)
      )
    `);

    await queryRunner.query(`
      CREATE TABLE import_runs (
        id          integer GENERATED ALWAYS AS IDENTITY,
        source_file varchar(255) NOT NULL,
        started_at  timestamptz  NOT NULL DEFAULT now(),
        finished_at timestamptz,
        summary     jsonb,
        CONSTRAINT pk_import_runs PRIMARY KEY (id)
      )
    `);

    await queryRunner.query(`CREATE TYPE import_row_status AS ENUM ('loaded', 'skipped', 'rejected')`);
    await queryRunner.query(`
      CREATE TABLE import_rows (
        id          integer GENERATED ALWAYS AS IDENTITY,
        run_id      integer           NOT NULL,
        line_number integer           NOT NULL,
        raw         text              NOT NULL,
        status      import_row_status NOT NULL,
        reasons     jsonb             NOT NULL DEFAULT '[]'::jsonb,
        warnings    jsonb             NOT NULL DEFAULT '[]'::jsonb,
        CONSTRAINT pk_import_rows PRIMARY KEY (id),
        CONSTRAINT uq_import_rows_run_line UNIQUE (run_id, line_number),
        CONSTRAINT ck_import_rows_line_number CHECK (line_number > 0),
        CONSTRAINT fk_import_rows_run FOREIGN KEY (run_id)
          REFERENCES import_runs (id) ON DELETE CASCADE
      )
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE import_rows`);
    await queryRunner.query(`DROP TYPE import_row_status`);
    await queryRunner.query(`DROP TABLE import_runs`);
    await queryRunner.query(`DROP TABLE users`);
    await queryRunner.query(`DROP TYPE user_role`);
    await queryRunner.query(`DROP TABLE products`);
    await queryRunner.query(`DROP TABLE subcategories`);
    await queryRunner.query(`DROP TABLE categories`);
  }
}
