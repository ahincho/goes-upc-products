import { formatUtc, parseStrictUtc } from './utc-date.js';

describe('utc-date', () => {
  it('parses the contract format', () => {
    expect(parseStrictUtc('2026-01-15T14:30:00Z')?.toISOString()).toBe('2026-01-15T14:30:00.000Z');
  });

  it.each(['2026-02-30T10:00:00Z', '2026-13-01T00:00:00Z', '2026-01-01T24:00:00Z', '2026-01-15T14:30:00.000Z', '2026-01-15 14:30:00Z', ''])(
    'rejects %j',
    (value) => {
      expect(parseStrictUtc(value)).toBeNull();
    },
  );

  it('formats without milliseconds (API-02)', () => {
    expect(formatUtc(new Date('2026-01-15T14:30:00.123Z'))).toBe('2026-01-15T14:30:00Z');
  });
});
