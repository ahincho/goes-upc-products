import { Module } from '@nestjs/common';
import { TerminusModule } from '@nestjs/terminus';
import { HealthController } from './health.controller.js';
import { TelemetryCollectorHealthIndicator } from './telemetry-collector.health.js';

@Module({
  // Sin el logger de Terminus: el controlador registra cada chequeo que no da UP, con pino.
  imports: [TerminusModule.forRoot({ logger: false })],
  controllers: [HealthController],
  providers: [TelemetryCollectorHealthIndicator],
})
export class HealthModule {}
