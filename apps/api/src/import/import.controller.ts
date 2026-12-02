import { Controller, HttpCode, Post, Req } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { CatalogPolicy } from '../catalog/catalog.policies.js';
import type { AppRequest, AuthUser } from '../common/app-request.js';
import { DEFAULT_CSV_FILE } from '../config/env.paths.js';
import { actor, SecurityEvents, securityContext } from '../security/security-events.js';
import { CatalogImportService, type ImportSummary } from './catalog-import.service.js';

/**
 * `POST /load`: vuelve a ejecutar la carga del CSV. Solo para el administrador (API-05): una
 * escritura masiva no queda expuesta sin autenticación. La primera carga, que crea los usuarios,
 * se hace con `pnpm load`, que exige acceso al servidor.
 */
@Controller('load')
@Can(CatalogPolicy, 'manage')
export class ImportController {
  constructor(
    private readonly importService: CatalogImportService,
    private readonly securityEvents: SecurityEvents,
  ) {}

  /** Una escritura masiva: queda como evento de seguridad (SEG-11). */
  @Post()
  @HttpCode(200)
  async load(@CurrentUser() user: AuthUser, @Req() req: AppRequest): Promise<ImportSummary> {
    const summary = await this.importService.run(DEFAULT_CSV_FILE);
    this.securityEvents.record('security.catalog.loaded', securityContext(req), { outcome: 'success', ...actor(user), products: summary.products });
    return summary;
  }
}
