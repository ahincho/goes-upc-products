import type { INestApplication } from '@nestjs/common';
import { Test, type TestingModule } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from './../src/app.module.js';
import { configureApp } from './../src/app.setup.js';

describe('health (HU-E2)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleFixture.createNestApplication();
    configureApp(app);
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('reports the API and the database as UP, without a session', async () => {
    const response = await request(app.getHttpServer()).get('/health').expect(200);
    expect(response.body).toEqual({ status: 'UP', checks: { database: { status: 'UP', responseTime: expect.any(Number) } } });
  });

  it('answers readiness with the same report as /health', async () => {
    const response = await request(app.getHttpServer()).get('/health/ready').expect(200);
    expect(response.body).toMatchObject({ status: 'UP', checks: { database: { status: 'UP' } } });
  });

  it('answers liveness without checking the database', async () => {
    const response = await request(app.getHttpServer()).get('/health/live').expect(200);
    expect(response.body).toMatchObject({ status: 'UP', checks: { memoryHeap: { status: 'UP' } } });
    expect(response.body.checks).not.toHaveProperty('database');
  });
});

describe('security headers (OWASP A02)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleFixture.createNestApplication();
    configureApp(app);
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('sends the hardening headers and does not reveal the framework', async () => {
    const response = await request(app.getHttpServer()).get('/health').expect(200);
    expect(response.headers['x-powered-by']).toBeUndefined();
    expect(response.headers['x-content-type-options']).toBe('nosniff');
    expect(response.headers['x-frame-options']).toBe('DENY');
    expect(response.headers['content-security-policy']).toBe("default-src 'none'; frame-ancestors 'none'");
    expect(response.headers['referrer-policy']).toBe('no-referrer');
  });

  it('also sends them on error responses', async () => {
    const response = await request(app.getHttpServer()).get('/products').expect(401);
    expect(response.headers['x-content-type-options']).toBe('nosniff');
    expect(response.headers['x-frame-options']).toBe('DENY');
  });

  it('answers 401, not 500, to a session cookie that is not valid percent-encoding', async () => {
    const response = await request(app.getHttpServer())
      .get('/auth/me')
      .set('Cookie', 'catalogo_session=%E0%A4%A')
      .expect(401);
    expect(response.body.message).toBe('El token no es válido');
  });
});
