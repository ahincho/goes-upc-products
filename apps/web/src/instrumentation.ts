// Next.js llama a register() una vez al arrancar el servidor (ADR-07). El SDK de Node no funciona
// en el runtime edge, así que solo se carga en el de Node.
export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    await import('./instrumentation.node');
  }
}
