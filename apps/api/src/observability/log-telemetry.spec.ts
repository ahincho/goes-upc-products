import { SeverityNumber } from '@opentelemetry/api-logs';
import { telemetryLogDestination, toLogRecord, traceLogMixin } from './log-telemetry.js';

describe('toLogRecord', () => {
  it('maps a pino line to an OpenTelemetry log record', () => {
    const line = JSON.stringify({
      level: 50,
      time: 1_764_600_000_000,
      pid: 1,
      hostname: 'h',
      msg: 'request errored',
      trace_id: 't',
      span_id: 's',
      req: { id: 'abc', method: 'GET', url: '/products' },
      user: null,
    });

    expect(toLogRecord(line)).toEqual({
      timestamp: 1_764_600_000_000,
      severityNumber: SeverityNumber.ERROR,
      severityText: 'ERROR',
      body: 'request errored',
      attributes: { req: { id: 'abc', method: 'GET', url: '/products' } },
    });
  });

  it('does not export a line that is not a JSON object', () => {
    expect(toLogRecord('texto plano')).toBeUndefined();
    expect(toLogRecord('[1,2]')).toBeUndefined();
  });
});

describe('with telemetry off', () => {
  it('adds no trace fields and still writes every line to the output', () => {
    const lines: string[] = [];
    telemetryLogDestination({ write: (line) => lines.push(line) }).write('{"msg":"hola"}\n');

    expect(traceLogMixin()).toEqual({});
    expect(lines).toEqual(['{"msg":"hola"}\n']);
  });
});
