# 02 · Plan de implementación por historia

Una rama y un pull request por historia, en orden de dependencia. Como `main` solo avanza con el merge de la persona, cada rama sale de la anterior; si se hace merge en orden, no hay conflictos.

| Orden | Rama | Historia | Alcance |
|---|---|---|---|
| 1 | `feat/hu-01-catalog-load` | HU-01 | Modelo y migración (ya hecho), validador de filas del CSV, carga transaccional con staging, `pnpm load`, `POST /load` condicionado, usuarios con bcrypt |
| 2 | `feat/hu-03-authentication` | HU-03 | Formato único de errores con `requestId`, login `POST` y `GET`, JWT HS256 con el secreto de la API, `X-Jwt-Secret`, guards 401 y 403, CORS, límite de intentos; pantalla de login y logout |
| 3 | `feat/hu-02-products-crud` | HU-02 | Categorías, CRUD de productos, fechas sin milisegundos, auditoría del servidor; tabla, detalle, formulario con listas dependientes (HU-E3) y confirmación al eliminar |
| 4 | `feat/hu-04-manager-role` | HU-04 | Acciones ocultas y rutas de escritura protegidas para el manager; pruebas de los 403 |

## Cómo se verifica cada historia

Con los escenarios de prueba de `docs/requerimientos/historias/HU-0X-*.md`: pruebas unitarias o e2e donde aplica, `curl` contra la API y recorrido en el navegador para el front.

## HU-01 · Diseño de la carga

- **Validador puro** (`import/csv/`): recibe los campos de una fila y devuelve el producto normalizado o los motivos de rechazo, más las advertencias. Sin base de datos, para probar cada problema del CSV con una prueba unitaria.
- **Orden de las reglas por fila:** número de columnas → obligatorios → formato del UPC → prefijo de la subcategoría → fechas estrictas; después, contra lo ya visto en el archivo: fila idéntica a otra (duplicado exacto) y UPC repetido (gana la primera aparición).
- **Transacción única:** registra la ejecución, crea categorías y subcategorías con `ON CONFLICT DO NOTHING`, inserta productos con `ON CONFLICT (upc_code) DO NOTHING RETURNING` para distinguir `loaded` de `skipped`, guarda las 120 filas en `import_rows` y actualiza los usuarios. Ante cualquier error, rollback completo.
- **Usuarios:** se crean con hash bcrypt; si ya existen, se actualiza su rol y se conserva la contraseña.
