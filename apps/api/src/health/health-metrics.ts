import { Injectable, Logger, type OnModuleInit } from '@nestjs/common';
import { metrics, type ObservableResult } from '@opentelemetry/api';
import type { HealthReport, HealthState } from './health-report.js';
import { ReadinessProbe } from './readiness.probe.js';

/** Valor numérico de cada estado: más alto es mejor, así las alertas comparan con `< 2` y `< 1`. */
export const HEALTH_STATE_VALUE: Record<HealthState, number> = { UP: 2, DEGRADED: 1, DOWN: 0 };

/** El estado de cada chequeo como observaciones de la métrica: `readiness` es el global. */
export function healthObservations(report: HealthReport): { check: string; value: number }[] {
  return [
    { check: 'readiness', value: HEALTH_STATE_VALUE[report.status] },
    ...Object.entries(report.checks).map(([check, { status }]) => ({ check, value: HEALTH_STATE_VALUE[status] })),
  ];
}

/**
 * Exporta el readiness como la métrica `health.status` (2 UP, 1 DEGRADED, 0 DOWN), una serie por
 * chequeo (`health.check`). Se evalúa en cada lectura del exportador (cada 15 s), no cuando alguien
 * llama a `/health/ready`: así el dashboard y las alertas no dependen de que lo consulte un monitor.
 *
 * Con la telemetría apagada el medidor no hace nada y el chequeo no corre. Si la API se cae, la
 * serie deja de llegar: el dashboard y las alertas lo tratan como DOWN.
 */
@Injectable()
export class HealthMetrics implements OnModuleInit {
  private readonly logger = new Logger(HealthMetrics.name);
  private lastStatus: HealthState | undefined;

  constructor(private readonly readiness: ReadinessProbe) {}

  onModuleInit(): void {
    metrics
      .getMeter('catalogo-api.health')
      .createObservableGauge('health.status', {
        description: 'Estado del readiness de la API y de cada dependencia: 2 UP, 1 DEGRADED, 0 DOWN',
      })
      .addCallback((result) => this.observe(result));
  }

  async observe(result: ObservableResult): Promise<void> {
    const { report, result: details } = await this.readiness.evaluate();
    for (const { check, value } of healthObservations(report)) {
      result.observe(value, { 'health.check': check });
    }
    this.logTransition(report.status, details.details);
  }

  /** Un log por cambio de estado, no uno cada 15 s. */
  private logTransition(status: HealthState, details: unknown): void {
    if (status === this.lastStatus) return;
    const previous = this.lastStatus;
    this.lastStatus = status;
    if (status === 'UP') {
      if (previous !== undefined) this.logger.log({ previous, status }, `readiness volvió a UP desde ${previous}`);
      return;
    }
    this.logger.warn({ previous, status, details }, `readiness pasó a ${status}`);
  }
}
