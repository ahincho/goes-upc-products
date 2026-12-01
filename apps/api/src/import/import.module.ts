import { Module } from '@nestjs/common';
import { CatalogImportService } from './catalog-import.service.js';
import { ImportController } from './import.controller.js';

/** El servicio de carga, que usan el CLI y el endpoint. */
@Module({
  providers: [CatalogImportService],
  exports: [CatalogImportService],
})
export class ImportModule {}

/**
 * `POST /load`. Se importa con `ConditionalModule.registerWhen` solo si `LOAD_ENDPOINT_ENABLED=true`:
 * con el endpoint apagado la ruta ni siquiera se registra y responde 404 (CU-01 E4).
 */
@Module({
  imports: [ImportModule],
  controllers: [ImportController],
})
export class LoadEndpointModule {}
