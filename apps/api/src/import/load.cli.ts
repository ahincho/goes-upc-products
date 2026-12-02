// pnpm load [ruta-del-csv]: carga inicial desde la línea de comandos (mecanismo principal, ADR-05).
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import dataSource, { env } from '../database/data-source.js';
import { DEFAULT_CSV_FILE } from '../config/env.paths.js';
import { CatalogImportService, type ImportSummary } from './catalog-import.service.js';

function printSummary(summary: ImportSummary): void {
  const lines = [
    `Carga #${summary.runId} de ${summary.sourceFile}: ${summary.totalRows} filas`,
    `  Categorías:    ${summary.categories.created} creadas, ${summary.categories.existing} existentes`,
    `  Subcategorías: ${summary.subcategories.created} creadas, ${summary.subcategories.existing} existentes`,
    `  Productos:     ${summary.products.inserted} insertados, ${summary.products.skipped} ya existían`,
    `  Usuarios:      ${summary.users.created} creados, ${summary.users.updated} actualizados`,
    `  Rechazadas:    ${summary.rejected.length}`,
    ...summary.rejected.map((r) => `    línea ${r.line} (Id ${r.sourceId || '-'}): ${r.reasons.join('; ')}`),
    `  Advertencias:  ${summary.warnings.length}`,
    ...summary.warnings.map((w) => `    línea ${w.line} (Id ${w.sourceId || '-'}): ${w.warnings.join('; ')}`),
  ];
  console.log(lines.join('\n'));
}

async function main(): Promise<void> {
  const file = process.argv[2] ? resolve(process.argv[2]) : DEFAULT_CSV_FILE;
  if (!existsSync(file)) throw new Error(`No existe el archivo CSV: ${file}`);

  try {
    await dataSource.initialize();
  } catch (error) {
    throw new Error(`No se pudo conectar a PostgreSQL: ejecuta pnpm db:up (${(error as Error).message})`);
  }
  try {
    if (await dataSource.showMigrations()) throw new Error('Hay migraciones pendientes: ejecuta pnpm db:migrate antes de la carga');
    const seedPasswords = { admin: env.SEED_ADMIN_PASSWORD, manager: env.SEED_MANAGER_PASSWORD };
    printSummary(await new CatalogImportService(dataSource, seedPasswords).run(file));
  } finally {
    await dataSource.destroy();
  }
}

main().catch((error: unknown) => {
  console.error(`Error en la carga: ${(error as Error).message}`);
  process.exitCode = 1;
});
