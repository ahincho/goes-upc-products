import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { DataSource } from 'typeorm';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';
import { DEFAULT_CSV_FILE } from '../src/config/env.paths.js';
import { CatalogImportService } from '../src/import/catalog-import.service.js';

/*
 * Pruebas de punta a punta contra la API real y la base del docker-compose (pnpm db:up).
 * Aplican las migraciones y la carga, que son idempotentes, así que se pueden repetir.
 * Cubren lo que HU-E1 pide probar: obligatorios, UPC único, login y permisos por rol.
 */

const TEST_UPC = '999999999993';
let app: INestApplication<App>;
let secret: string;
let adminToken: string;
let managerToken: string;

const api = () => request(app.getHttpServer());

async function login(username: string, password: string): Promise<string> {
  const response = await api().post('/auth/login').set('X-Jwt-Secret', secret).send({ username, password }).expect(200);
  return response.body.accessToken as string;
}

const product = (upcCode = TEST_UPC) => ({
  upcCode,
  upcDescription: 'Producto de prueba e2e',
  categoryCode: 'BEB',
  subCategoryCode: 'BEB-GAS',
});

beforeAll(async () => {
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
  app = moduleRef.createNestApplication();
  configureApp(app);
  await app.init();

  const dataSource = app.get(DataSource);
  await dataSource.runMigrations();
  await new CatalogImportService(dataSource).run(DEFAULT_CSV_FILE);
  await dataSource.query('DELETE FROM products WHERE upc_code = $1', [TEST_UPC]);

  secret = process.env.JWT_SECRET!;
  adminToken = await login('admin@prueba.local', 'Admin123!');
  managerToken = await login('manager@prueba.local', 'Manager123!');
});

afterAll(async () => {
  await app.get(DataSource).query('DELETE FROM products WHERE upc_code = $1', [TEST_UPC]);
  await app.close();
});

describe('authentication (HU-03)', () => {
  it('distinguishes an unknown user from a wrong password (CA2)', async () => {
    const unknown = await api().post('/auth/login').set('X-Jwt-Secret', secret).send({ username: 'nadie@prueba.local', password: 'x' });
    expect(unknown.status).toBe(401);
    expect(unknown.body.message).toBe('El usuario no existe');

    const wrong = await api().post('/auth/login').set('X-Jwt-Secret', secret).send({ username: 'admin@prueba.local', password: 'x' });
    expect(wrong.status).toBe(401);
    expect(wrong.body.message).toBe('La contraseña es incorrecta');
    expect(wrong.body.requestId).toEqual(expect.any(String));
  });

  it('keeps the GET login of the PDF without caching it (CA1)', async () => {
    const response = await api()
      .get('/auth/login')
      .query({ username: 'admin@prueba.local', password: 'Admin123!' })
      .set('X-Jwt-Secret', secret)
      .expect(200);
    expect(response.headers['cache-control']).toBe('no-store');
    expect(response.body.accessToken).toEqual(expect.any(String));
  });

  it('answers 401 without a token, with a forged token or with another X-Jwt-Secret (CA3)', async () => {
    await api().get('/products').set('X-Jwt-Secret', secret).expect(401);
    await api().get('/products').set('X-Jwt-Secret', secret).set('Authorization', `Bearer ${adminToken.slice(0, -2)}xx`).expect(401);
    await api().get('/products').set('X-Jwt-Secret', 'otro-secreto').set('Authorization', `Bearer ${adminToken}`).expect(401);
  });
});

describe('manager role (HU-04)', () => {
  it('lets the manager list and read products (CA1, CA2)', async () => {
    const list = await api().get('/products').set('X-Jwt-Secret', secret).set('Authorization', `Bearer ${managerToken}`).expect(200);
    expect(list.body.length).toBeGreaterThanOrEqual(109);
    await api().get(`/products/${list.body[0].id}`).set('X-Jwt-Secret', secret).set('Authorization', `Bearer ${managerToken}`).expect(200);
  });

  it('answers 403 to every write of the manager and leaves the catalog unchanged (CA4)', async () => {
    const auth = { 'X-Jwt-Secret': secret, Authorization: `Bearer ${managerToken}` };
    const before = await api().get('/products').set(auth);

    const create = await api().post('/products').set(auth).send(product());
    expect(create.status).toBe(403);
    expect(create.body.message).toBe('No tienes permisos para esta acción');
    await api().put(`/products/${before.body[0].id}`).set(auth).send(product()).expect(403);
    await api().delete(`/products/${before.body[0].id}`).set(auth).expect(403);

    const after = await api().get('/products').set(auth);
    expect(after.body).toEqual(before.body);
  });
});

describe('products CRUD (HU-02)', () => {
  const admin = () => ({ 'X-Jwt-Secret': secret, Authorization: `Bearer ${adminToken}` });

  it('requires upcCode, categoryCode and subCategoryCode (CA4)', async () => {
    const response = await api().post('/products').set(admin()).send({}).expect(400);
    expect(response.body.details.map((d: { field: string }) => d.field)).toEqual(['upcCode', 'categoryCode', 'subCategoryCode']);
  });

  it('rejects a UPC that already exists with 409 (CA5)', async () => {
    const response = await api().post('/products').set(admin()).send(product('778100434956')).expect(409);
    expect(response.body.message).toBe('El código UPC ya existe');
  });

  it('creates with server-side audit, accepts the token in the body and deletes (CA7, CA8, CA9)', async () => {
    const created = await api()
      .post('/products')
      .set('X-Jwt-Secret', secret)
      .send({ ...product(), addedBy: 'falso', dateAdded: '2000-01-01T00:00:00Z', token: adminToken })
      .expect(201);
    expect(created.body).toMatchObject({ upcCode: TEST_UPC, addedBy: 'admin@prueba.local', modifiedBy: 'admin@prueba.local' });
    expect(created.body.dateAdded).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/);

    await api().delete(`/products/${created.body.id}`).set(admin()).expect(204);
    const gone = await api().get(`/products/${created.body.id}`).set(admin()).expect(404);
    expect(gone.body.message).toBe('El producto no existe');
  });
});
