import type { DataSourceOptions } from 'typeorm';
import { Category } from '../catalog/category.entity.js';
import { Product } from '../catalog/product.entity.js';
import { Subcategory } from '../catalog/subcategory.entity.js';
import { ImportRow } from '../import/import-row.entity.js';
import { ImportRun } from '../import/import-run.entity.js';
import { RevokedToken } from '../auth/revoked-token.entity.js';
import { User } from '../users/user.entity.js';
import { CreateCatalogSchema1796157000000 } from './migrations/1796157000000-create-catalog-schema.js';
import { CreateRevokedTokens1796176700000 } from './migrations/1796176700000-create-revoked-tokens.js';

/**
 * Entidades y migraciones se listan explícitamente (sin globs): funciona igual desde `src` con
 * tsx que desde `dist` compilado, y una migración nueva no se aplica sin que alguien la agregue.
 */
export const ENTITIES = [Category, Subcategory, Product, User, ImportRun, ImportRow, RevokedToken];
export const MIGRATIONS = [CreateCatalogSchema1796157000000, CreateRevokedTokens1796176700000];

/** Opciones compartidas por la API y por el CLI de TypeORM. El esquema solo cambia con migraciones. */
export function buildDataSourceOptions(databaseUrl: string): DataSourceOptions {
  return {
    type: 'postgres',
    url: databaseUrl,
    entities: ENTITIES,
    migrations: MIGRATIONS,
    migrationsTableName: 'typeorm_migrations',
    synchronize: false,
    migrationsRun: false,
  };
}
