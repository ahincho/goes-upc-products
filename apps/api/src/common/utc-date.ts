// Fechas de la API: UTC, ISO 8601, formato exacto `YYYY-MM-DDTHH:mm:ssZ` (API-02).

const ISO_UTC_SECONDS = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})Z$/;

/**
 * Convierte `YYYY-MM-DDTHH:mm:ssZ` en una fecha, o devuelve `null` si el texto no tiene ese formato
 * exacto o la fecha no existe. `new Date('2026-02-30T10:00:00Z')` no falla: devuelve el 2 de marzo;
 * aquí se compara cada componente para no aceptar desbordes (CSV-17).
 */
export function parseStrictUtc(value: string): Date | null {
  const match = ISO_UTC_SECONDS.exec(value);
  if (!match) return null;
  const [year, month, day, hour, minute, second] = match.slice(1).map(Number);
  const date = new Date(Date.UTC(year, month - 1, day, hour, minute, second));
  const sameComponents =
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day &&
    date.getUTCHours() === hour &&
    date.getUTCMinutes() === minute &&
    date.getUTCSeconds() === second;
  return sameComponents ? date : null;
}

/** Indica si el texto tiene la forma `YYYY-MM-DDTHH:mm:ssZ`, sea o no una fecha real. */
export function hasUtcSecondsShape(value: string): boolean {
  return ISO_UTC_SECONDS.test(value);
}

/** `toISOString()` incluye milisegundos; el contrato los excluye. */
export function formatUtc(date: Date): string {
  return date.toISOString().replace(/\.\d{3}Z$/, 'Z');
}
