import { Module, RequestMethod, type MiddlewareConsumer, type NestModule } from '@nestjs/common';
import { ConditionalModule, ConfigModule } from '@nestjs/config';
import { AuthorizationModule } from '@nestjs/authorization';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { AuthModule } from './auth/auth.module.js';
import { bodyTokenMiddleware } from './auth/body-token.middleware.js';
import { CatalogModule } from './catalog/catalog.module.js';
import { ROOT_ENV_FILE } from './config/env.paths.js';
import { validateEnv } from './config/env.validation.js';
import { DatabaseModule } from './database/database.module.js';
import { LoadEndpointModule } from './import/import.module.js';

@Module({
  imports: [
    // Lee el .env de la raíz del monorepo; las variables del entorno tienen prioridad.
    // Si falta alguna, la API no arranca (validateEnv).
    ConfigModule.forRoot({ isGlobal: true, envFilePath: ROOT_ENV_FILE, validate: validateEnv }),
    DatabaseModule,
    // Autenticación antes que autorización: su guard deja el usuario en request.user, que la
    // autorización lee. Una ruta sin @Can() ni @Public() se deniega por defecto.
    AuthModule,
    AuthorizationModule.forRoot(),
    CatalogModule,
    ConditionalModule.registerWhen(LoadEndpointModule, (env) => env.LOAD_ENDPOINT_ENABLED === 'true'),
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule implements NestModule {
  /** Middleware de Nest: corre después del parser JSON (el body ya existe) y antes de los guards. */
  configure(consumer: MiddlewareConsumer): void {
    consumer.apply(bodyTokenMiddleware).forRoutes({ path: '{*path}', method: RequestMethod.ALL });
  }
}
