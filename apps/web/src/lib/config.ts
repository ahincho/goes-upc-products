// Variables públicas del front: Next.js las incrusta en el JavaScript del navegador al compilar.

function required(name: string, value: string | undefined): string {
  if (!value) throw new Error(`Falta ${name} en apps/web/.env (pnpm env:init lo crea desde .env.example)`);
  return value;
}

/** URL de la API NestJS. */
export const API_URL = required('NEXT_PUBLIC_API_URL', process.env.NEXT_PUBLIC_API_URL).replace(/\/$/, '');

/**
 * El PDF pide que el front envíe el JWT_SECRET en `X-Jwt-Secret`. La API solo lo compara: nunca lo
 * usa para firmar ni verificar (SEC-01). Al ser `NEXT_PUBLIC_`, cualquiera puede leerlo en el navegador.
 */
export const JWT_SECRET_HEADER = required('NEXT_PUBLIC_JWT_SECRET', process.env.NEXT_PUBLIC_JWT_SECRET);
