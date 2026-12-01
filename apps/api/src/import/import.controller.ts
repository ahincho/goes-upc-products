import { Controller, HttpCode, Post } from '@nestjs/common';
import { Can } from '@nestjs/authorization';
import { CatalogPolicy } from '../catalog/catalog.policies.js';
import { DEFAULT_CSV_FILE } from '../config/env.paths.js';
import { CatalogImportService, type ImportSummary } from './catalog-import.service.js';

/**
 * `POST /load`: vuelve a ejecutar la carga del CSV. Solo para el administrador (API-05): una
 * escritura masiva no queda expuesta sin autenticación. La primera carga, que crea los usuarios,
 * se hace con `pnpm load`, que exige acceso al servidor.
 */
@Controller('load')
@Can(CatalogPolicy, 'manage')
export class ImportController {
  constructor(private readonly importService: CatalogImportService) {}

  @Post()
  @HttpCode(200)
  load(): Promise<ImportSummary> {
    return this.importService.run(DEFAULT_CSV_FILE);
  }
}
