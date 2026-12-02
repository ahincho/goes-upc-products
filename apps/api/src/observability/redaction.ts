/**
 * Lo que nunca sale de la API hacia los logs ni hacia las trazas (ADR-07, SEC-02).
 *
 * El login recibe las credenciales en el body y la sesión viaja en una cookie httpOnly: ni los logs
 * ni las trazas capturan headers ni cuerpos. Aun así, la instrumentación HTTP guarda la URL completa
 * en los atributos del span, así que se limpian los parámetros sensibles de cualquier URL por si un
 * cliente los envía en la query string.
 */

const SENSITIVE_QUERY_PARAMS = /(^|[?&])(password|token|accessToken)=[^&#]*/gi;

export const REDACTED = '[REDACTED]';

/** Reemplaza el valor de los parámetros sensibles de una URL o de una query string. */
export function redactQuery(value: string): string {
  return value.replace(SENSITIVE_QUERY_PARAMS, `$1$2=${REDACTED}`);
}

/** La ruta de una URL, sin la query string: lo único de la URL que se escribe en los logs. */
export function pathOf(url: string): string {
  return url.split('?', 1)[0] || '/';
}

/** Atributos de span que pueden traer la URL con su query string, según la versión de la convención. */
export const URL_SPAN_ATTRIBUTES = ['url.full', 'url.query', 'http.url', 'http.target'] as const;

/**
 * Headers que pino nunca escribe: la cookie de sesión lleva el JWT. Los serializers ya no escriben
 * headers; esto cubre un log que los agregue a mano.
 */
export const REDACTED_LOG_PATHS = [
  'req.headers.authorization',
  'req.headers.cookie',
  'res.headers["set-cookie"]',
];

/** Rutas que no se trazan ni se escriben en los logs: el healthcheck las consulta cada pocos segundos. */
export function isIgnoredPath(url: string | undefined): boolean {
  const path = pathOf(url ?? '/').replace(/\/+$/, '');
  return path === '/health' || path.startsWith('/health/');
}
