import { Module } from '@nestjs/common';
import { CatalogImportService } from './catalog-import.service.js';
import { ImportController } from './import.controller.js';

/** La carga inicial: el servicio, que usan el CLI (`pnpm load`) y `POST /load` (solo admin). */
@Module({
  controllers: [ImportController],
  providers: [CatalogImportService],
  exports: [CatalogImportService],
})
export class ImportModule {}
