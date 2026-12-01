import { InvalidTelemetryConfigError, readTelemetryConfig } from './telemetry-config.js';

describe('readTelemetryConfig', () => {
  const enabled = {
    OTEL_SDK_DISABLED: 'false',
    OTEL_EXPORTER_OTLP_ENDPOINT: 'http://localhost:4318/',
    OTEL_SERVICE_NAME: 'catalogo-api',
  };

  it('requires OTEL_SDK_DISABLED instead of assuming a default', () => {
    expect(() => readTelemetryConfig({})).toThrow(InvalidTelemetryConfigError);
    expect(() => readTelemetryConfig({ OTEL_SDK_DISABLED: 'yes' })).toThrow(/true o false/);
  });

  it('turns telemetry off without asking for the endpoint', () => {
    expect(readTelemetryConfig({ OTEL_SDK_DISABLED: 'true' })).toEqual({ enabled: false });
  });

  it('reads the endpoint without its trailing slash', () => {
    expect(readTelemetryConfig(enabled)).toEqual({
      enabled: true,
      endpoint: 'http://localhost:4318',
      serviceName: 'catalogo-api',
    });
  });

  it('reports every missing variable when telemetry is on', () => {
    try {
      readTelemetryConfig({ OTEL_SDK_DISABLED: 'false' });
      expect.unreachable();
    } catch (error) {
      expect((error as InvalidTelemetryConfigError).problems).toEqual([
        'OTEL_EXPORTER_OTLP_ENDPOINT es obligatoria con OTEL_SDK_DISABLED=false',
        'OTEL_SERVICE_NAME es obligatoria con OTEL_SDK_DISABLED=false',
      ]);
    }
  });

  it('rejects an endpoint that already includes the signal path', () => {
    expect(() =>
      readTelemetryConfig({ ...enabled, OTEL_EXPORTER_OTLP_ENDPOINT: 'http://localhost:4318/v1/traces' }),
    ).toThrow(/base del collector/);
  });
});
