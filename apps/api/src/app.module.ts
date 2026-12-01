import { Module } from '@nestjs/common';
import { ConditionalModule, ConfigModule } from '@nestjs/config';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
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
    ConditionalModule.registerWhen(LoadEndpointModule, (env) => env.LOAD_ENDPOINT_ENABLED === 'true'),
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
