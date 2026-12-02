import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['**/*.e2e-spec.ts'],
    // Todos los archivos usan la misma base y aplican las migraciones al empezar: en paralelo, sobre
    // una base vacía, dos crearían las mismas tablas a la vez. Se corren uno detrás de otro.
    fileParallelism: false,
  },
});
