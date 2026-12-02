import type { CookieOptions } from 'express';

/**
 * El JWT viaja en una cookie httpOnly, no en el JavaScript del front (SEC-05): un XSS no puede leerlo.
 * `SameSite=Strict`: el navegador no la envía en peticiones que se originan en otro sitio, lo que
 * cierra la puerta al CSRF. El front (localhost:3001) y la API (localhost:3000) son el mismo sitio.
 */
export const SESSION_COOKIE = 'catalogo_session';

export function sessionCookieOptions(secure: boolean, maxAgeSeconds?: number): CookieOptions {
  return {
    httpOnly: true,
    sameSite: 'strict',
    // En producción solo por HTTPS. Los navegadores aceptan cookies Secure en http://localhost.
    secure,
    path: '/',
    ...(maxAgeSeconds !== undefined ? { maxAge: maxAgeSeconds * 1000 } : {}),
  };
}

/** Lee una cookie del header `Cookie` sin depender de cookie-parser. */
export function readCookie(header: string | undefined, name: string): string | undefined {
  if (!header) return undefined;
  for (const part of header.split(';')) {
    const index = part.indexOf('=');
    if (index > 0 && part.slice(0, index).trim() === name) {
      return decodeCookieValue(part.slice(index + 1).trim());
    }
  }
  return undefined;
}

/**
 * Un valor que no es percent-encoding válido (`%E0%A4%A`) haría lanzar `URIError` y la API respondería
 * 500 (OWASP A10). Se devuelve tal cual: un JWT nunca lleva `%`, así que la verificación lo rechaza
 * con 401 «El token no es válido», que es la respuesta correcta para una cookie manipulada.
 */
function decodeCookieValue(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}
