import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from '../config/env.validation.js';
import { CatalogImportService } from './catalog-import.service.js';
import { ImportController } from './import.controller.js';
import { SEED_PASSWORDS, type SeedPasswords } from './seed.js';

/** La carga inicial: el servicio, que usan el CLI (`pnpm load`) y `POST /load` (solo admin). */
@Module({
  controllers: [ImportController],
  providers: [
    CatalogImportService,
    {
      provide: SEED_PASSWORDS,
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>): SeedPasswords => ({
        admin: config.get('SEED_ADMIN_PASSWORD', { infer: true }),
        manager: config.get('SEED_MANAGER_PASSWORD', { infer: true }),
      }),
    },
  ],
  exports: [CatalogImportService],
})
export class ImportModule {}
