import type { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { DataSource } from 'typeorm';
import type { MockInstance } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';
import { DEFAULT_CSV_FILE } from '../src/config/env.paths.js';
import type { Env } from '../src/config/env.validation.js';
import { CatalogImportService } from '../src/import/catalog-import.service.js';
import { SecurityEvents } from '../src/security/security-events.js';

/*
 * Pruebas de punta a punta contra la API real y la base del docker-compose (pnpm db:up).
 * Aplican las migraciones y la carga, que son idempotentes, así que se pueden repetir.
 * Cubren lo que HU-E1 pide probar: obligatorios, UPC único, login y permisos por rol.
 */

const TEST_UPC = '999999999993';
let app: INestApplication<App>;
let adminCookie: string;
let managerCookie: string;
// Las contraseñas semilla vienen de la configuración (SEG-09), igual que en la carga.
let adminPassword: string;
let managerPassword: string;
// Los eventos de seguridad (SEG-11) van a un log silenciado en las pruebas: se espía el servicio.
let securityEvents: MockInstance<SecurityEvents['record']>;

const api = () => request(app.getHttpServer());

/** Inicia sesión y devuelve la cookie de sesión, tal como la guardaría el navegador. */
async function login(username: string, password: string): Promise<string> {
  const response = await api().post('/auth/login').send({ username, password }).expect(200);
  const setCookie = ([] as string[]).concat(response.headers['set-cookie'] ?? []);
  const session = setCookie.find((c) => c.startsWith('catalogo_session='));
  if (!session) throw new Error('el login no devolvió la cookie de sesión');
  return session.split(';')[0];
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
  securityEvents = vi.spyOn(app.get(SecurityEvents), 'record');

  const dataSource = app.get(DataSource);
  await dataSource.runMigrations();
  await app.get(CatalogImportService).run(DEFAULT_CSV_FILE);
  await dataSource.query('DELETE FROM products WHERE upc_code = $1', [TEST_UPC]);

  const config = app.get<ConfigService<Env, true>>(ConfigService);
  adminPassword = config.get('SEED_ADMIN_PASSWORD', { infer: true });
  managerPassword = config.get('SEED_MANAGER_PASSWORD', { infer: true });
  adminCookie = await login('admin@prueba.local', adminPassword);
  managerCookie = await login('manager@prueba.local', managerPassword);
});

afterAll(async () => {
  await app.get(DataSource).query('DELETE FROM products WHERE upc_code = $1', [TEST_UPC]);
  await app.close();
});

describe('authentication (HU-03)', () => {
  it('sets an httpOnly SameSite=Strict cookie and never returns the token in the body (SEC-05)', async () => {
    const response = await api().post('/auth/login').send({ username: 'admin@prueba.local', password: adminPassword }).expect(200);
    expect(response.body).toEqual({ user: { id: expect.any(Number), username: 'admin@prueba.local', role: 'admin' }, expiresIn: expect.any(Number) });
    const cookie = ([] as string[]).concat(response.headers['set-cookie'] ?? []).join(';');
    expect(cookie).toMatch(/catalogo_session=/);
    expect(cookie).toMatch(/HttpOnly/);
    expect(cookie).toMatch(/SameSite=Strict/);
  });

  it('answers the same message for an unknown user and a wrong password (SEC-10)', async () => {
    const unknown = await api().post('/auth/login').send({ username: 'nadie@prueba.local', password: 'x' });
    const wrong = await api().post('/auth/login').send({ username: 'admin@prueba.local', password: 'x' });
    expect(unknown.status).toBe(401);
    expect(wrong.status).toBe(401);
    expect(unknown.body.message).toBe('Usuario o contraseña incorrectos');
    expect(wrong.body.message).toBe(unknown.body.message);
  });

  it('has no GET login with the password in the URL (SEC-02)', async () => {
    await api().get('/auth/login').query({ username: 'admin@prueba.local', password: adminPassword }).expect(404);
  });

  it('answers 401 without a session or with a forged one (CA3)', async () => {
    await api().get('/products').expect(401);
    await api().get('/products').set('Cookie', `${adminCookie.slice(0, -2)}xx`).expect(401);
  });

  it('ignores a token sent in the body (SEC-06)', async () => {
    const token = adminCookie.split('=')[1];
    await api().post('/products').send({ ...product(), token }).expect(401);
  });

  // Cada prueba de cierre usa su propia sesión: cerrar la de adminCookie la revocaría para el resto.
  it('clears the cookie on logout (CA6)', async () => {
    const session = await login('admin@prueba.local', adminPassword);
    const response = await api().post('/auth/logout').set('Cookie', session).expect(204);
    expect(([] as string[]).concat(response.headers['set-cookie'] ?? []).join(';')).toMatch(/catalogo_session=;/);
  });

  it('revokes the session on logout: a copy of the cookie stops working before it expires (OWASP A07)', async () => {
    const session = await login('admin@prueba.local', adminPassword);
    await api().get('/auth/me').set('Cookie', session).expect(200);
    await api().post('/auth/logout').set('Cookie', session).expect(204);

    const reused = await api().get('/auth/me').set('Cookie', session).expect(401);
    expect(reused.body.message).toBe('La sesión se cerró; inicia sesión de nuevo');
    await api().get('/products').set('Cookie', session).expect(401);

    // Los dos quedan como eventos de seguridad (SEG-11).
    expect(securityEvents).toHaveBeenCalledWith('security.logout', expect.objectContaining({ requestId: expect.any(String) }), expect.objectContaining({ username: 'admin@prueba.local' }));
    expect(securityEvents).toHaveBeenCalledWith('security.session.revoked_used', expect.anything(), expect.objectContaining({ outcome: 'denied', userId: expect.any(Number) }));
  });

  it('revokes only that session: other sessions of the same user keep working', async () => {
    const closed = await login('admin@prueba.local', adminPassword);
    const other = await login('admin@prueba.local', adminPassword);
    await api().post('/auth/logout').set('Cookie', closed).expect(204);
    await api().get('/auth/me').set('Cookie', other).expect(200);
  });

  it('answers 204 to a repeated logout or one without a session', async () => {
    const session = await login('admin@prueba.local', adminPassword);
    await api().post('/auth/logout').set('Cookie', session).expect(204);
    await api().post('/auth/logout').set('Cookie', session).expect(204);
    await api().post('/auth/logout').expect(204);
  });
});

describe('manager role (HU-04)', () => {
  it('lets the manager list and read products (CA1, CA2)', async () => {
    const list = await api().get('/products').set('Cookie', managerCookie).expect(200);
    expect(list.body.length).toBeGreaterThanOrEqual(109);
    await api().get(`/products/${list.body[0].id}`).set('Cookie', managerCookie).expect(200);
  });

  it('answers 403 to every write of the manager and leaves the catalog unchanged (CA4)', async () => {
    const before = await api().get('/products').set('Cookie', managerCookie);

    const create = await api().post('/products').set('Cookie', managerCookie).send(product());
    expect(create.status).toBe(403);
    expect(create.body.message).toBe('No tienes permisos para esta acción');
    await api().put(`/products/${before.body[0].id}`).set('Cookie', managerCookie).send(product()).expect(403);
    await api().delete(`/products/${before.body[0].id}`).set('Cookie', managerCookie).expect(403);
    await api().post('/load').set('Cookie', managerCookie).expect(403);
    expect(securityEvents).toHaveBeenCalledWith(
      'security.access.denied',
      expect.anything(),
      expect.objectContaining({ username: 'manager@prueba.local', method: 'POST', path: '/load' }),
    );

    const after = await api().get('/products').set('Cookie', managerCookie);
    expect(after.body).toEqual(before.body);
  });
});

describe('products CRUD (HU-02)', () => {
  it('requires upcCode, categoryCode and subCategoryCode (CA4)', async () => {
    const response = await api().post('/products').set('Cookie', adminCookie).send({}).expect(400);
    expect(response.body.details.map((d: { field: string }) => d.field)).toEqual(['upcCode', 'categoryCode', 'subCategoryCode']);
  });

  it('rejects a UPC that already exists with 409 (CA5)', async () => {
    const response = await api().post('/products').set('Cookie', adminCookie).send(product('778100434956')).expect(409);
    expect(response.body.message).toBe('El código UPC ya existe');
  });

  it('rejects audit fields sent by the client (SEC-09)', async () => {
    const response = await api()
      .post('/products')
      .set('Cookie', adminCookie)
      .send({ ...product(), addedBy: 'falso', dateAdded: '2000-01-01T00:00:00Z' })
      .expect(400);
    expect(response.body.details.map((d: { field: string }) => d.field)).toEqual(['addedBy', 'dateAdded']);
  });

  it('creates with server-side audit and deletes (CA7, CA8)', async () => {
    const created = await api().post('/products').set('Cookie', adminCookie).send(product()).expect(201);
    expect(created.body).toMatchObject({ upcCode: TEST_UPC, addedBy: 'admin@prueba.local', modifiedBy: 'admin@prueba.local' });
    expect(created.body.dateAdded).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/);

    await api().put(`/products/${created.body.id}`).set('Cookie', adminCookie).send({ ...product(), upcDescription: 'Editado e2e' }).expect(200);
    await api().delete(`/products/${created.body.id}`).set('Cookie', adminCookie).expect(204);
    // Crear, editar y borrar dejan rastro con el usuario y el producto (SEG-11).
    expect(securityEvents).toHaveBeenCalledWith('security.product.created', expect.anything(), expect.objectContaining({ username: 'admin@prueba.local', upcCode: TEST_UPC }));
    expect(securityEvents).toHaveBeenCalledWith('security.product.updated', expect.anything(), expect.objectContaining({ username: 'admin@prueba.local', productId: created.body.id }));
    expect(securityEvents).toHaveBeenCalledWith('security.product.deleted', expect.anything(), expect.objectContaining({ username: 'admin@prueba.local', productId: created.body.id }));
    const gone = await api().get(`/products/${created.body.id}`).set('Cookie', adminCookie).expect(404);
    expect(gone.body.message).toBe('El producto no existe');
  });

  it('lets the admin run the load again through POST /load (API-05)', async () => {
    const response = await api().post('/load').set('Cookie', adminCookie).expect(200);
    expect(response.body.products.skipped).toBeGreaterThanOrEqual(109);
    expect(securityEvents).toHaveBeenCalledWith('security.catalog.loaded', expect.anything(), expect.objectContaining({ username: 'admin@prueba.local', products: response.body.products }));
  });
});
