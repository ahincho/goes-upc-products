import type { ObservableResult } from '@opentelemetry/api';
import type { HealthCheckResult } from '@nestjs/terminus';
import { HEALTH_STATE_VALUE, HealthMetrics, healthObservations } from './health-metrics.js';
import { toHealthReport, type HealthReport } from './health-report.js';
import type { ReadinessProbe } from './readiness.probe.js';

describe('healthObservations', () => {
  it('ranks the states so that higher is better', () => {
    expect(HEALTH_STATE_VALUE).toEqual({ UP: 2, DEGRADED: 1, DOWN: 0 });
  });

  it('observes the overall readiness and each check', () => {
    const report: HealthReport = {
      status: 'DEGRADED',
      checks: { database: { status: 'UP' }, telemetryCollector: { status: 'DEGRADED' } },
    };
    expect(healthObservations(report)).toEqual([
      { check: 'readiness', value: 1 },
      { check: 'database', value: 2 },
      { check: 'telemetryCollector', value: 1 },
    ]);
  });
});

describe('HealthMetrics', () => {
  function metricsWith(...results: HealthCheckResult[]) {
    const queue = [...results];
    const probe = {
      evaluate: () => {
        const result = queue.shift()!;
        return Promise.resolve({ report: toHealthReport(result), result });
      },
    } as unknown as ReadinessProbe;
    return new HealthMetrics(probe);
  }

  function recorder() {
    const observed: { value: number; attributes: unknown }[] = [];
    const result = { observe: (value: number, attributes: unknown) => observed.push({ value, attributes }) };
    return { observed, result: result as unknown as ObservableResult };
  }

  it('observes one series per check with the health.check attribute', async () => {
    const metrics = metricsWith({ status: 'error', details: { database: { status: 'down' } } });
    const { observed, result } = recorder();
    await metrics.observe(result);
    expect(observed).toEqual([
      { value: 0, attributes: { 'health.check': 'readiness' } },
      { value: 0, attributes: { 'health.check': 'database' } },
    ]);
  });
});
