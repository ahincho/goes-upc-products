import { createServer, type Server } from 'node:net';
import { Test } from '@nestjs/testing';
import { HealthCheckService, HealthIndicatorService, TerminusModule } from '@nestjs/terminus';
import { evaluateHealth, httpStatusOf, toHealthReport } from './health-report.js';
import { TelemetryCollectorHealthIndicator } from './telemetry-collector.health.js';

describe('toHealthReport', () => {
  it('maps the Terminus statuses to UP, DEGRADED and DOWN', () => {
    expect(toHealthReport({ status: 'ok', details: { database: { status: 'up' } } }).status).toBe('UP');
    expect(toHealthReport({ status: 'degraded', details: {} }).status).toBe('DEGRADED');
    expect(toHealthReport({ status: 'error', details: {} }).status).toBe('DOWN');
    expect(toHealthReport({ status: 'shutting_down', details: {} }).status).toBe('DOWN');
  });

  it('keeps the status and the response time of each check, never the error message', () => {
    const report = toHealthReport({
      status: 'error',
      details: {
        database: { status: 'down', message: 'connect ECONNREFUSED 172.18.0.3:5432', code: 'ECONNREFUSED', responseTime: 3.6 },
        telemetryCollector: { status: 'degraded', message: 'timeout' },
      },
    });
    expect(report.checks).toEqual({
      database: { status: 'DOWN', responseTime: 4 },
      telemetryCollector: { status: 'DEGRADED' },
    });
    expect(JSON.stringify(report)).not.toContain('172.18');
  });

  it('answers 503 only when DOWN', () => {
    expect(httpStatusOf('UP')).toBe(200);
    expect(httpStatusOf('DEGRADED')).toBe(200);
    expect(httpStatusOf('DOWN')).toBe(503);
  });
});

describe('evaluateHealth', () => {
  let health: HealthCheckService;
  let indicator: HealthIndicatorService;
  let collector: TelemetryCollectorHealthIndicator;
  let server: Server;
  let openEndpoint: string;
  let closedEndpoint: string;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [TerminusModule.forRoot({ logger: false })],
      providers: [TelemetryCollectorHealthIndicator],
    }).compile();
    health = moduleRef.get(HealthCheckService);
    indicator = moduleRef.get(HealthIndicatorService);
    collector = moduleRef.get(TelemetryCollectorHealthIndicator);

    server = createServer((socket) => socket.end());
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
    const { port } = server.address() as { port: number };
    openEndpoint = `http://127.0.0.1:${port}`;
    // Un puerto que se abre y se cierra queda libre: nadie escucha ahí.
    const probe = createServer();
    await new Promise<void>((resolve) => probe.listen(0, '127.0.0.1', resolve));
    closedEndpoint = `http://127.0.0.1:${(probe.address() as { port: number }).port}`;
    await new Promise((resolve) => probe.close(resolve));
  });

  afterAll(async () => {
    await new Promise((resolve) => server.close(resolve));
  });

  const databaseUp = () => indicator.check('database').up();
  const databaseDown = () => indicator.check('database').down({ message: 'connect ECONNREFUSED' });

  it('is UP when the database and the collector answer', async () => {
    const { report } = await evaluateHealth(health, [
      databaseUp,
      () => collector.pingCheck('telemetryCollector', openEndpoint, 1000).degradedOnFailure(),
    ]);
    expect(report.status).toBe('UP');
    expect(report.checks.telemetryCollector?.status).toBe('UP');
  });

  it('is DEGRADED, not DOWN, when only the collector is unreachable', async () => {
    const { report, result } = await evaluateHealth(health, [
      databaseUp,
      () => collector.pingCheck('telemetryCollector', closedEndpoint, 1000).degradedOnFailure(),
    ]);
    expect(report).toMatchObject({ status: 'DEGRADED', checks: { database: { status: 'UP' }, telemetryCollector: { status: 'DEGRADED' } } });
    // El motivo queda en el resultado crudo, para el log.
    expect(result.details.telemetryCollector).toHaveProperty('message');
  });

  it('is DOWN when the database fails, whatever the collector says', async () => {
    const { report } = await evaluateHealth(health, [
      databaseDown,
      () => collector.pingCheck('telemetryCollector', closedEndpoint, 1000).degradedOnFailure(),
    ]);
    expect(report.status).toBe('DOWN');
    expect(report.checks.database?.status).toBe('DOWN');
  });
});
