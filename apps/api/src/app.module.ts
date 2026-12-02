import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AuthorizationModule } from '@nestjs/authorization';
import { AuthModule } from './auth/auth.module.js';
import { CatalogModule } from './catalog/catalog.module.js';
import { ROOT_ENV_FILE } from './config/env.paths.js';
import { validateEnv } from './config/env.validation.js';
import { DatabaseModule } from './database/database.module.js';
import { HealthModule } from './health/health.module.js';
import { ImportModule } from './import/import.module.js';
import { ObservabilityModule } from './observability/observability.module.js';
import { SecurityModule } from './security/security.module.js';

@Module({
  imports: [
    // Lee el .env de la raíz del monorepo; las variables del entorno tienen prioridad.
    // Si falta alguna, la API no arranca (validateEnv).
    ConfigModule.forRoot({ isGlobal: true, envFilePath: ROOT_ENV_FILE, validate: validateEnv }),
    // Antes que AuthModule: su guard registra la ruta antes de que la autenticación rechace (ADR-07).
    ObservabilityModule,
    // Eventos de seguridad (SEG-11): usa el logger de ObservabilityModule.
    SecurityModule,
    DatabaseModule,
    // Autenticación antes que autorización: su guard deja el usuario en request.user, que la
    // autorización lee. Una ruta sin @Can() ni @Public() se deniega por defecto.
    AuthModule,
    AuthorizationModule.forRoot(),
    CatalogModule,
    ImportModule,
    HealthModule,
  ],
})
export class AppModule {}
