import { SeverityNumber, type AnyValue, type AnyValueMap } from '@opentelemetry/api-logs';
import { activeTrace, emitLog, isTelemetryEnabled, type TelemetryLogRecord } from './telemetry.js';

/**
 * Correlación de los logs de pino con las trazas, escrita en la configuración del logger.
 *
 * No se usa `@opentelemetry/instrumentation-pino`: parchea pino al cargarlo con `require`, y en
 * una app ESM no engancha, así que los logs perderían el `trace_id` sin ningún aviso.
 */

/** `mixin` de pino: agrega `trace_id` y `span_id` a cada línea escrita dentro de una petición. */
export function traceLogMixin(): Record<string, string> {
  const trace = activeTrace();
  return trace === undefined ? {} : { trace_id: trace.traceId, span_id: trace.spanId };
}

/**
 * Destino de pino: escribe cada línea en stdout, como siempre, y con la telemetría encendida
 * también la exporta por OTLP. pino llama a `write` en el mismo punto en que se escribió el log,
 * así que la línea sale con la traza de su petición. No sirve con un `transport` de pino, que
 * escribe desde otro hilo.
 */
export function telemetryLogDestination(output: { write(line: string): unknown } = process.stdout) {
  return {
    write(line: string): void {
      output.write(line);
      if (!isTelemetryEnabled()) return;
      const record = toLogRecord(line);
      if (record !== undefined) emitLog(record);
    },
  };
}

/** Lo que no va a los atributos: tiene campo propio en el log o ya está en el recurso. */
const RESERVED = new Set(['level', 'time', 'msg', 'pid', 'hostname', 'trace_id', 'span_id']);

/** Convierte una línea JSON de pino en un log de OpenTelemetry. Una línea que no es JSON no se exporta. */
export function toLogRecord(line: string): TelemetryLogRecord | undefined {
  let parsed: unknown;
  try {
    parsed = JSON.parse(line);
  } catch {
    return undefined;
  }
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return undefined;

  const fields = parsed as Record<string, AnyValue>;
  const attributes: AnyValueMap = {};
  for (const [key, value] of Object.entries(fields)) {
    if (!RESERVED.has(key) && value !== null) attributes[key] = value;
  }
  const severity = severityOf(typeof fields.level === 'number' ? fields.level : 30);
  return {
    timestamp: typeof fields.time === 'number' ? fields.time : Date.now(),
    severityNumber: severity.number,
    severityText: severity.text,
    body: typeof fields.msg === 'string' ? fields.msg : undefined,
    attributes,
  };
}

/** Niveles de pino (10 a 60) en la escala de OpenTelemetry. */
function severityOf(level: number): { number: SeverityNumber; text: string } {
  if (level >= 60) return { number: SeverityNumber.FATAL, text: 'FATAL' };
  if (level >= 50) return { number: SeverityNumber.ERROR, text: 'ERROR' };
  if (level >= 40) return { number: SeverityNumber.WARN, text: 'WARN' };
  if (level >= 30) return { number: SeverityNumber.INFO, text: 'INFO' };
  if (level >= 20) return { number: SeverityNumber.DEBUG, text: 'DEBUG' };
  return { number: SeverityNumber.TRACE, text: 'TRACE' };
}
