import { Injectable } from '@nestjs/common';
import { HealthIndicatorService } from '@nestjs/terminus';
import { tcpPing } from './tcp-ping.js';

/** Conectividad con el collector de OpenTelemetry (ADR-07): un TCP al endpoint OTLP. */
@Injectable()
export class TelemetryCollectorHealthIndicator {
  constructor(private readonly indicator: HealthIndicatorService) {}

  pingCheck<const TKey extends string>(key: TKey, endpoint: string, timeoutMs: number) {
    return this.indicator
      .check(key)
      .attempt(({ signal }) => tcpPing(endpoint, signal))
      .withTimeout(timeoutMs);
  }
}
