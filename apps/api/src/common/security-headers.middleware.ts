import type { NextFunction, Request, Response } from 'express';

/** Un año: lo que piden las listas de precarga de HSTS. */
const HSTS_MAX_AGE_SECONDS = 31_536_000;

/**
 * Cabeceras de endurecimiento para una API que solo responde JSON (OWASP A02). Se escriben a mano en
 * vez de usar helmet: son pocas, fijas y se prueban en el e2e, sin sumar una dependencia.
 * - `default-src 'none'`: si el navegador llegara a renderizar una respuesta, no carga ni ejecuta nada.
 * - `frame-ancestors 'none'` y `X-Frame-Options`: ninguna página puede incrustar la API en un iframe.
 * - `nosniff`: el navegador no reinterpreta un JSON como HTML o script.
 * - HSTS solo en producción: en desarrollo la API corre por http://localhost.
 */
export function securityHeaders({ hsts }: { hsts: boolean }) {
  return (_req: Request, res: Response, next: NextFunction): void => {
    res.setHeader('Content-Security-Policy', "default-src 'none'; frame-ancestors 'none'");
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'no-referrer');
    if (hsts) res.setHeader('Strict-Transport-Security', `max-age=${HSTS_MAX_AGE_SECONDS}; includeSubDomains`);
    next();
  };
}
