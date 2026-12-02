import { Controller, Get, Logger, Res } from '@nestjs/common';
import { Public } from '@nestjs/authentication';
import { HealthCheck, HealthCheckService, MemoryHealthIndicator } from '@nestjs/terminus';
import type { Response } from 'express';
import { evaluateHealth, httpStatusOf, type HealthReport } from './health-report.js';
import { ReadinessProbe } from './readiness.probe.js';

/**
 * Heap a partir del cual el proceso se da por enfermo: una fuga de memoria no se arregla sola y el
 * reinicio sí la corrige. El contenedor completo de la API ocupa unos 60 MB en reposo.
 */
const LIVENESS_HEAP_LIMIT_BYTES = 512 * 1024 * 1024;

/**
 * Salud de la API (HU-E2, CU-10, ADR-08). Sin sesión y sin datos internos: el mensaje de error de
 * cada dependencia va al log, no a la respuesta.
 *
 * - `GET /health/live`: si el proceso está vivo. No revisa dependencias: una base caída no se
 *   arregla reiniciando la API. Es el healthcheck del contenedor; si da `DOWN` o no responde,
 *   Docker reinicia la API.
 * - `GET /health/ready`: si la API puede atender. PostgreSQL es crítico (`DOWN`, 503); el collector
 *   de telemetría no lo es (`DEGRADED`, 200).
 * - `GET /health`: lo mismo que `/health/ready`; es el endpoint que pide HU-E2.
 */
@Controller('health')
@Public()
export class HealthController {
  private readonly logger = new Logger(HealthController.name);

  constructor(
    private readonly health: HealthCheckService,
    private readonly memory: MemoryHealthIndicator,
    private readonly readiness: ReadinessProbe,
  ) {}

  @Get('live')
  @HealthCheck()
  live(@Res({ passthrough: true }) res: Response): Promise<HealthReport> {
    return this.respond(
      'liveness',
      evaluateHealth(this.health, [() => this.memory.checkHeap('memoryHeap', LIVENESS_HEAP_LIMIT_BYTES)]),
      res,
    );
  }

  @Get('ready')
  @HealthCheck()
  ready(@Res({ passthrough: true }) res: Response): Promise<HealthReport> {
    return this.respond('readiness', this.readiness.evaluate(), res);
  }

  @Get()
  @HealthCheck()
  check(@Res({ passthrough: true }) res: Response): Promise<HealthReport> {
    return this.respond('readiness', this.readiness.evaluate(), res);
  }

  private async respond(
    probe: string,
    evaluation: ReturnType<typeof evaluateHealth>,
    res: Response,
  ): Promise<HealthReport> {
    const { report, result } = await evaluation;
    if (report.status !== 'UP') {
      this.logger.warn({ probe, status: report.status, details: result.details }, `${probe} ${report.status}`);
    }
    // Un balanceador o un monitor solo mira el código; el cuerpo es el mismo en los dos casos.
    res.status(httpStatusOf(report.status));
    return report;
  }
}
