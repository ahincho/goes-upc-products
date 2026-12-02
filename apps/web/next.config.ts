import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV === "development";

/** Origen de la API: el único destino, además del propio front, al que el navegador puede hacer fetch. */
const apiOrigin = process.env.NEXT_PUBLIC_API_URL ? new URL(process.env.NEXT_PUBLIC_API_URL).origin : "";

/**
 * CSP sin nonces (guía de Next.js 16, «Without Nonces»): Next.js inyecta scripts inline, así que
 * `script-src` necesita `'unsafe-inline'`. Aun así corta lo importante: scripts de otros orígenes,
 * exfiltración por fetch a cualquier host, `<base>` y `<form action>` hacia fuera, y el clickjacking.
 * `'unsafe-eval'` solo en desarrollo: React lo usa para los stacks de error y no en producción.
 * Sin `upgrade-insecure-requests`: el build de producción también se corre en local contra la API por
 * http://localhost, y la directiva convertiría esas llamadas a https. En un despliegue real lo cubre HSTS.
 */
const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' blob: data:",
  "font-src 'self'",
  `connect-src 'self' ${apiOrigin}`.trim(),
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: contentSecurityPolicy },
  // Navegadores que no entienden frame-ancestors.
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), browsing-topics=()" },
  // HSTS solo tiene efecto por HTTPS; en desarrollo se omite.
  ...(isDev ? [] : [{ key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" }]),
];

const nextConfig: NextConfig = {
  // Next.js anuncia `X-Powered-By: Next.js`: no se le da al atacante la pila exacta (OWASP A02).
  poweredByHeader: false,
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
