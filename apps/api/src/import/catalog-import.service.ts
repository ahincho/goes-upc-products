import { readFile } from 'node:fs/promises';
import { relative } from 'node:path';
import { Inject, Injectable } from '@nestjs/common';
import bcrypt from 'bcryptjs';
import { DataSource, type EntityManager } from 'typeorm';
import { REPO_ROOT } from '../config/env.paths.js';
import { classifyRows, type ClassifiedRow } from './csv/classify-rows.js';
import { readCsv } from './csv/csv-reader.js';
import { ImportRowStatus } from './import-row-status.enum.js';
import { BCRYPT_ROUNDS, CATEGORY_NAMES, SEED_PASSWORDS, seedUsers, type SeedPasswords } from './seed.js';

export interface ImportSummary {
  runId: number;
  sourceFile: string;
  totalRows: number;
  categories: { created: number; existing: number };
  subcategories: { created: number; existing: number };
  products: { inserted: number; skipped: number };
  users: { created: number; updated: number };
  rejected: Array<{ line: number; sourceId: string; reasons: string[] }>;
  warnings: Array<{ line: number; sourceId: string; warnings: string[] }>;
}

/**
 * Carga inicial del CSV (HU-01, CU-01, ADR-05). Todo ocurre en una sola transacción: ante cualquier
 * error no queda una carga a medias. Es idempotente: volver a ejecutarla no duplica ni pisa ediciones.
 */
@Injectable()
export class CatalogImportService {
  constructor(
    private readonly dataSource: DataSource,
    @Inject(SEED_PASSWORDS) private readonly seedPasswords: SeedPasswords,
  ) {}

  async run(filePath: string): Promise<ImportSummary> {
    const content = await readFile(filePath, 'utf8');
    const rows = classifyRows(readCsv(content));
    const users = seedUsers(this.seedPasswords);
    const passwordHashes = await Promise.all(users.map((user) => bcrypt.hash(user.password, BCRYPT_ROUNDS)));
    const sourceFile = relative(REPO_ROOT, filePath).replaceAll('\\', '/');

    return this.dataSource.transaction(async (manager) => {
      const [{ id: runId }] = (await manager.query(
        `INSERT INTO import_runs (source_file) VALUES ($1) RETURNING id`,
        [sourceFile],
      )) as Array<{ id: number }>;

      const valid = rows.filter((row) => row.product !== null);
      const categories = await this.insertCategories(manager, valid);
      const subcategories = await this.insertSubcategories(manager, valid);
      const insertedUpcs = await this.insertProducts(manager, valid);
      await this.insertImportRows(manager, runId, rows, insertedUpcs);
      const userCounts = await this.upsertUsers(manager, users, passwordHashes);

      const summary: ImportSummary = {
        runId,
        sourceFile,
        totalRows: rows.length,
        categories,
        subcategories,
        products: { inserted: insertedUpcs.size, skipped: valid.length - insertedUpcs.size },
        users: userCounts,
        rejected: rows
          .filter((row) => row.product === null)
          .map((row) => ({ line: row.lineNumber, sourceId: row.sourceId, reasons: row.reasons })),
        warnings: valid
          .filter((row) => row.warnings.length > 0)
          .map((row) => ({ line: row.lineNumber, sourceId: row.sourceId, warnings: row.warnings })),
      };

      await manager.query(`UPDATE import_runs SET finished_at = now(), summary = $2 WHERE id = $1`, [
        runId,
        JSON.stringify(summary),
      ]);
      return summary;
    });
  }

  private async insertCategories(manager: EntityManager, valid: ClassifiedRow[]) {
    const codes = [...new Set(valid.map((row) => row.product!.categoryCode))];
    const created = (await manager.query(
      `INSERT INTO categories (code, name)
       SELECT code, name FROM unnest($1::varchar[], $2::varchar[]) AS c(code, name)
       ON CONFLICT (code) DO NOTHING
       RETURNING code`,
      [codes, codes.map((code) => CATEGORY_NAMES[code] ?? null)],
    )) as unknown[];
    return { created: created.length, existing: codes.length - created.length };
  }

  private async insertSubcategories(manager: EntityManager, valid: ClassifiedRow[]) {
    const pairs = new Map(valid.map((row) => [row.product!.subCategoryCode, row.product!.categoryCode]));
    const created = (await manager.query(
      `INSERT INTO subcategories (code, category_id)
       SELECT s.code, c.id
       FROM unnest($1::varchar[], $2::varchar[]) AS s(code, category_code)
       JOIN categories c ON c.code = s.category_code
       ON CONFLICT (code) DO NOTHING
       RETURNING code`,
      [[...pairs.keys()], [...pairs.values()]],
    )) as unknown[];
    return { created: created.length, existing: pairs.size - created.length };
  }

  /** Devuelve los UPC insertados; los demás ya estaban en el catálogo y se respetan (DB-05). */
  private async insertProducts(manager: EntityManager, valid: ClassifiedRow[]): Promise<Set<string>> {
    const payload = valid.map(({ lineNumber, product }) => ({
      line: lineNumber,
      source_id: product!.sourceId,
      upc_code: product!.upcCode,
      upc_description: product!.upcDescription,
      sub_code: product!.subCategoryCode,
      created_at: product!.createdAt.toISOString(),
      updated_at: product!.updatedAt.toISOString(),
      created_by: product!.createdBy,
      updated_by: product!.updatedBy,
    }));
    const inserted = (await manager.query(
      `INSERT INTO products
         (source_id, upc_code, upc_description, subcategory_id, created_at, updated_at, created_by, updated_by)
       SELECT r.source_id, r.upc_code, r.upc_description, s.id, r.created_at, r.updated_at, r.created_by, r.updated_by
       FROM jsonb_to_recordset($1::jsonb) AS r(
         line int, source_id int, upc_code text, upc_description text, sub_code text,
         created_at timestamptz, updated_at timestamptz, created_by text, updated_by text)
       JOIN subcategories s ON s.code = r.sub_code
       ORDER BY r.line
       ON CONFLICT (upc_code) DO NOTHING
       RETURNING upc_code`,
      [JSON.stringify(payload)],
    )) as Array<{ upc_code: string }>;
    return new Set(inserted.map((row) => row.upc_code));
  }

  /** Staging: las filas del archivo, válidas o no, con su estado. Ninguna se pierde (CSV-01). */
  private async insertImportRows(manager: EntityManager, runId: number, rows: ClassifiedRow[], inserted: Set<string>) {
    const payload = rows.map((row) => ({
      line_number: row.lineNumber,
      raw: row.raw,
      status: !row.product
        ? ImportRowStatus.Rejected
        : inserted.has(row.product.upcCode)
          ? ImportRowStatus.Loaded
          : ImportRowStatus.Skipped,
      reasons: row.reasons,
      warnings: row.warnings,
    }));
    await manager.query(
      `INSERT INTO import_rows (run_id, line_number, raw, status, reasons, warnings)
       SELECT $1, r.line_number, r.raw, r.status::import_row_status, r.reasons, r.warnings
       FROM jsonb_to_recordset($2::jsonb) AS r(line_number int, raw text, status text, reasons jsonb, warnings jsonb)`,
      [runId, JSON.stringify(payload)],
    );
  }

  /** Crea los usuarios del PDF; si ya existen, actualiza el rol y conserva la contraseña. */
  private async upsertUsers(manager: EntityManager, users: ReturnType<typeof seedUsers>, passwordHashes: string[]) {
    const result = (await manager.query(
      `INSERT INTO users (username, password_hash, role)
       SELECT * FROM unnest($1::varchar[], $2::varchar[], $3::user_role[])
       ON CONFLICT (username) DO UPDATE SET role = EXCLUDED.role, updated_at = now()
       RETURNING (xmax = 0) AS created`,
      [users.map((user) => user.username), passwordHashes, users.map((user) => user.role)],
    )) as Array<{ created: boolean }>;
    const created = result.filter((row) => row.created).length;
    return { created, updated: result.length - created };
  }
}
