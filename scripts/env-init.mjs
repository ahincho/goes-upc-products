// Crea los archivos .env locales a partir de sus .env.example.
// Nunca sobrescribe un .env existente: los .env no se versionan y pueden tener cambios locales.
import { copyFileSync, existsSync } from 'node:fs';

const pairs = [
  ['.env.example', '.env'],
  ['apps/web/.env.example', 'apps/web/.env'],
];

for (const [example, target] of pairs) {
  if (existsSync(target)) {
    console.log(`ya existe, no se modifica: ${target}`);
    continue;
  }
  copyFileSync(example, target);
  console.log(`creado: ${target} (desde ${example})`);
}
