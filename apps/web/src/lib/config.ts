// Variables públicas del front: Next.js las incrusta en el JavaScript del navegador al compilar.
// Ningún secreto va aquí: la sesión es una cookie httpOnly que solo maneja la API.

function required(name: string, value: string | undefined): string {
  if (!value) throw new Error(`Falta ${name} en apps/web/.env (pnpm env:init lo crea desde .env.example)`);
  return value;
}

/** URL de la API NestJS. */
export const API_URL = required('NEXT_PUBLIC_API_URL', process.env.NEXT_PUBLIC_API_URL).replace(/\/$/, '');
