import { Controller, HttpCode, Post } from '@nestjs/common';
import { Public } from '@nestjs/authentication';
import { SkipSecretHeader } from '../auth/decorators.js';
import { DEFAULT_CSV_FILE } from '../config/env.paths.js';
import { CatalogImportService, type ImportSummary } from './catalog-import.service.js';

/**
 * `POST /load` sin token, como pide el PDF. Solo se registra con `LOAD_ENDPOINT_ENABLED=true`
 * (ver ImportModule): en producción quedaría apagado (API-05).
 */
@Controller('load')
@Public()
@SkipSecretHeader()
export class ImportController {
  constructor(private readonly importService: CatalogImportService) {}

  @Post()
  @HttpCode(200)
  load(): Promise<ImportSummary> {
    return this.importService.run(DEFAULT_CSV_FILE);
  }
}
