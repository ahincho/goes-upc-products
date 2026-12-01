/**
 * Configuración de la telemetría, leída de las variables estándar de OpenTelemetry.
 *
 * Se lee en `register.ts`, antes que Nest, así que no pasa por `validateEnv` ni por
 * `ConfigService`: valida lo suyo y detiene el arranque con un mensaje claro si algo falta.
 */
export type TelemetryConfig =
  | { readonly enabled: false }
  | {
      readonly enabled: true;
      /** Base del collector, sin la ruta de la señal: `http://localhost:4318`. */
      readonly endpoint: string;
      readonly serviceName: string;
    };

export class InvalidTelemetryConfigError extends Error {
  constructor(readonly problems: string[]) {
    super(
      'Configuración de telemetría inválida. Revisa las variables OTEL_* del .env de la raíz:\n' +
        problems.map((p) => `  - ${p}`).join('\n'),
    );
    this.name = 'InvalidTelemetryConfigError';
  }
}

/**
 * `OTEL_SDK_DISABLED` es obligatoria, como el resto de las variables del proyecto: un valor por
 * defecto escondería si alguien decidió encender o apagar la telemetría. Con `false` también son
 * obligatorios el endpoint y el nombre del servicio.
 */
export function readTelemetryConfig(env: Record<string, string | undefined>): TelemetryConfig {
  const problems: string[] = [];
  const disabled = env.OTEL_SDK_DISABLED?.trim();

  if (disabled !== 'true' && disabled !== 'false') {
    problems.push('OTEL_SDK_DISABLED es obligatoria y debe ser true o false');
    throw new InvalidTelemetryConfigError(problems);
  }
  if (disabled === 'true') return { enabled: false };

  const endpoint = env.OTEL_EXPORTER_OTLP_ENDPOINT?.trim().replace(/\/+$/, '');
  if (!endpoint) {
    problems.push('OTEL_EXPORTER_OTLP_ENDPOINT es obligatoria con OTEL_SDK_DISABLED=false');
  } else if (!/^https?:\/\/[^/\s]+$/.test(endpoint)) {
    problems.push('OTEL_EXPORTER_OTLP_ENDPOINT debe ser la base del collector, como http://localhost:4318');
  }

  const serviceName = env.OTEL_SERVICE_NAME?.trim();
  if (!serviceName) problems.push('OTEL_SERVICE_NAME es obligatoria con OTEL_SDK_DISABLED=false');

  if (problems.length > 0 || !endpoint || !serviceName) throw new InvalidTelemetryConfigError(problems);
  return { enabled: true, endpoint, serviceName };
}
