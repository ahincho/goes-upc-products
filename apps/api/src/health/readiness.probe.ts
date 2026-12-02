import { Injectable } from '@nestjs/common';
import { HealthCheckService, TypeOrmHealthIndicator, type HealthIndicatorFunction } from '@nestjs/terminus';
import { telemetryEndpoint } from '../observability/telemetry.js';
import { evaluateHealth } from './health-report.js';
import { TelemetryCollectorHealthIndicator } from './telemetry-collector.health.js';

/** Lo que espera el readiness a cada dependencia antes de darla por caída. */
const DATABASE_TIMEOUT_MS = 1500;
const COLLECTOR_TIMEOUT_MS = 1000;

/**
 * El readiness de la API (ADR-08): PostgreSQL es crítico (`DOWN`) y el collector de telemetría no
 * lo es (`DEGRADED`). Lo usan el endpoint `/health/ready` y la métrica `health.status`.
 */
@Injectable()
export class ReadinessProbe {
  constructor(
    private readonly health: HealthCheckService,
    private readonly database: TypeOrmHealthIndicator,
    private readonly collector: TelemetryCollectorHealthIndicator,
  ) {}

  evaluate(): ReturnType<typeof evaluateHealth> {
    return evaluateHealth(this.health, this.indicators());
  }

  private indicators(): HealthIndicatorFunction[] {
    const indicators: HealthIndicatorFunction[] = [
      () => this.database.pingCheck('database', { timeout: DATABASE_TIMEOUT_MS }),
    ];
    // El collector solo se revisa si la telemetría está encendida.
    const endpoint = telemetryEndpoint();
    if (endpoint !== undefined) {
      indicators.push(() =>
        this.collector.pingCheck('telemetryCollector', endpoint, COLLECTOR_TIMEOUT_MS).degradedOnFailure(),
      );
    }
    return indicators;
  }
}
