import type { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { DataSource } from 'typeorm';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';
import { DEFAULT_CSV_FILE } from '../src/config/env.paths.js';
import type { Env } from '../src/config/env.validation.js';
import { MAX_FAILED_LOGINS } from '../src/auth/login-attempts.service.js';
import { CatalogImportService } from '../src/import/catalog-import.service.js';

/*
 * Límite de intentos fallidos por cuenta (SEG-10). Va en su propio archivo, con su propia app: los
 * contadores viven en memoria y el límite por IP (10 por minuto) no alcanza para esto y para las
 * pruebas de catalog.e2e-spec.ts juntas. Bloquea al manager solo dentro de esta app.
 */

let app: INestApplication<App>;
let managerPassword: string;

const api = () => request(app.getHttpServer());

beforeAll(async () => {
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
  app = moduleRef.createNestApplication();
  configureApp(app);
  await app.init();

  await app.get(DataSource).runMigrations();
  await app.get(CatalogImportService).run(DEFAULT_CSV_FILE);
  managerPassword = app.get<ConfigService<Env, true>>(ConfigService).get('SEED_MANAGER_PASSWORD', { infer: true });
});

afterAll(async () => {
  await app.close();
});

describe('failed login attempts per account (SEG-10)', () => {
  it('answers 429 after too many failures, even with the right password', async () => {
    for (let i = 0; i < MAX_FAILED_LOGINS; i++) {
      await api().post('/auth/login').send({ username: 'manager@prueba.local', password: 'incorrecta' }).expect(401);
    }

    const blocked = await api().post('/auth/login').send({ username: 'manager@prueba.local', password: managerPassword }).expect(429);
    expect(blocked.body.message).toBe('Demasiados intentos fallidos para este usuario. Espera 15 minutos antes de reintentar.');
    expect(blocked.headers['set-cookie']).toBeUndefined();
  });
});
