import { Module } from '@nestjs/common';
import { TerminusModule } from '@nestjs/terminus';
import { HealthController } from './health.controller.js';
import { HealthMetrics } from './health-metrics.js';
import { ReadinessProbe } from './readiness.probe.js';
import { TelemetryCollectorHealthIndicator } from './telemetry-collector.health.js';

@Module({
  // Sin el logger de Terminus: el controlador y la métrica registran lo que no da UP, con pino.
  imports: [TerminusModule.forRoot({ logger: false })],
  controllers: [HealthController],
  providers: [TelemetryCollectorHealthIndicator, ReadinessProbe, HealthMetrics],
})
export class HealthModule {}
