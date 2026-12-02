import { ServiceUnavailableException } from '@nestjs/common';
import type { HealthCheckResult, HealthCheckService, HealthIndicatorFunction } from '@nestjs/terminus';

/**
 * Los tres estados que publican `/health/live` y `/health/ready` (ADR-08):
 * - `UP`: todo responde.
 * - `DEGRADED`: falla una dependencia no crítica (el collector de telemetría). La API sigue
 *   atendiendo y responde 200; lo que se pierde es la telemetría.
 * - `DOWN`: falla algo sin lo que la API no puede atender (la base de datos, o el propio proceso en
 *   el liveness). Responde 503.
 */
export type HealthState = 'UP' | 'DEGRADED' | 'DOWN';

export interface HealthReport {
  status: HealthState;
  /** Cada dependencia revisada, con su estado y cuánto tardó en responder (ms). */
  checks: Record<string, { status: HealthState; responseTime?: number }>;
}

const OVERALL: Record<HealthCheckResult['status'], HealthState> = {
  ok: 'UP',
  degraded: 'DEGRADED',
  error: 'DOWN',
  // Mientras la API se apaga deja de estar lista.
  shutting_down: 'DOWN',
};

const INDICATOR: Record<string, HealthState> = { up: 'UP', degraded: 'DEGRADED', down: 'DOWN' };

/**
 * El resultado de Terminus con los tres estados. Deja fuera el mensaje de error de cada dependencia:
 * `/health` es público y ese mensaje trae hosts y puertos internos (`ECONNREFUSED 172.18.0.3:4318`).
 * El detalle completo va al log.
 */
export function toHealthReport(result: HealthCheckResult): HealthReport {
  const checks: HealthReport['checks'] = {};
  for (const [key, value] of Object.entries(result.details)) {
    const responseTime = (value as { responseTime?: unknown }).responseTime;
    checks[key] = {
      status: INDICATOR[value.status] ?? 'DOWN',
      ...(typeof responseTime === 'number' ? { responseTime: Math.round(responseTime) } : {}),
    };
  }
  return { status: OVERALL[result.status] ?? 'DOWN', checks };
}

/**
 * Corre los indicadores con Terminus y devuelve el reporte con el resultado crudo, para el log.
 * Terminus lanza un 503 cuando algo está `down`; aquí se convierte en un reporte más.
 */
export async function evaluateHealth(
  health: HealthCheckService,
  indicators: HealthIndicatorFunction[],
): Promise<{ report: HealthReport; result: HealthCheckResult }> {
  let result: HealthCheckResult;
  try {
    result = await health.check(indicators);
  } catch (error) {
    if (!(error instanceof ServiceUnavailableException)) throw error;
    result = error.getResponse() as HealthCheckResult;
  }
  return { report: toHealthReport(result), result };
}

/** El código HTTP de cada estado: un balanceador o un monitor solo mira el código. */
export function httpStatusOf(state: HealthState): 200 | 503 {
  return state === 'DOWN' ? 503 : 200;
}
