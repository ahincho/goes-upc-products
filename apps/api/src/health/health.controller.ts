import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { Public } from '@nestjs/authentication';
import { HealthCheck, HealthCheckService, TypeOrmHealthIndicator, type HealthCheckResult } from '@nestjs/terminus';

/**
 * `GET /health` (HU-E2, CU-10): estado de la API y de la conexión a PostgreSQL. Sin sesión: lo
 * consulta el healthcheck del docker-compose y no expone datos.
 * 200 si todo responde; 503 si la base no responde.
 */
@Controller('health')
@Public()
export class HealthController {
  constructor(
    private readonly health: HealthCheckService,
    private readonly database: TypeOrmHealthIndicator,
  ) {}

  @Get()
  @HealthCheck()
  async check(): Promise<HealthCheckResult> {
    try {
      return await this.health.check([() => this.database.pingCheck('database', { timeout: 1500 })]);
    } catch (error) {
      if (error instanceof ServiceUnavailableException) {
        // Mismo formato de error que el resto de la API (ADR-06), con el mensaje en español.
        throw new ServiceUnavailableException('La base de datos no responde');
      }
      throw error;
    }
  }
}
