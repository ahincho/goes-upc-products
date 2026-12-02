# CU-01 · Ejecutar la carga inicial

| Campo | Valor |
|---|---|
| Actor principal | Operador / Evaluador |
| Otros participantes | CLI de la API (`pnpm load`) o API (`POST /load`) · BD (PostgreSQL) |
| Prioridad | Obligatorio |
| Historias | HU-01 CA1 a CA6 |
| Endpoints | `pnpm load` (principal) · `POST /load` (solo con sesión de admin) |
| Pantallas | — |
| Diagrama | [D-02 Carga inicial](../diagramas/D-02-carga-inicial.svg) |
| Estado | Implementado |

![D-02 Carga inicial](../diagramas/D-02-carga-inicial.svg)

## Objetivo
Llevar `data/productos.csv` a PostgreSQL sin perder ninguna fila: las válidas forman el catálogo y las inválidas quedan registradas con su motivo. Además crea los usuarios de prueba.

## Precondiciones
- PostgreSQL está levantado (`pnpm db:up`, servicio `db` en estado healthy).
- Las migraciones están aplicadas (`pnpm db:migrate`).
- Existe `data/productos.csv`.

## Disparador
El operador ejecuta `pnpm load` (o llama a `POST /load`).

## Flujo principal

| # | Quién | Acción |
|---|---|---|
| 1 | Operador | Ejecuta `pnpm load`. |
| 2 | Sistema | Abre una transacción y registra una ejecución en `import_runs`. |
| 3 | Sistema | Lee el CSV con un parser RFC 4180 (`csv-parse`), en el orden físico del archivo y guardando el número de línea. |
| 4 | Sistema | Guarda cada fila tal como viene en `import_rows`. |
| 5 | Sistema | Normaliza: `trim()` en todos los campos y códigos de categoría y subcategoría en mayúsculas. |
| 6 | Sistema | Valida cada fila con las reglas de RN-06 y la marca como válida, rechazada (con motivos) o válida con advertencias. |
| 7 | Sistema | Crea las categorías y subcategorías que aparecen en las filas válidas (`ON CONFLICT DO NOTHING`). |
| 8 | Sistema | Inserta los productos válidos con `ON CONFLICT (upc_code) DO NOTHING`. Cada fila queda como `loaded` (insertada) o `skipped` (el UPC ya existía). |
| 9 | Sistema | Crea o actualiza `admin@prueba.local` (admin) y `manager@prueba.local` (manager) con la contraseña hasheada. Las contraseñas salen de `SEED_ADMIN_PASSWORD` y `SEED_MANAGER_PASSWORD`; el `.env.example` trae las del PDF. |
| 10 | Sistema | Confirma la transacción y guarda el resumen en `import_runs.summary`. |
| 11 | Sistema | Muestra el resumen: categorías, subcategorías y productos creados y existentes, filas rechazadas y advertencias, cada una con su línea, `Id` del CSV y motivo. |

## Flujos alternos
- **A1 (paso 1).** Un administrador con sesión vuelve a ejecutar la carga con `POST /load`. Mismos pasos 2 a 10; el resumen se devuelve como JSON con `200 OK`. La primera carga, que crea los usuarios, siempre es con el comando.
- **A2 (paso 8).** Segunda ejecución sobre la misma base: todos los productos quedan `skipped`, el resumen muestra 0 insertados y los usuarios se actualizan sin duplicarse (HU-01 CA5).

## Excepciones

| ID | Paso | Condición | Resultado | Qué ve el operador |
|---|---|---|---|---|
| E1 | 3 | El CSV no existe o no se puede leer | Se aborta; rollback | CLI: mensaje con la ruta esperada y código de salida 1. Endpoint: `500` con `requestId` |
| E2 | 2 | PostgreSQL no responde | Se aborta | «No se pudo conectar a PostgreSQL: ejecuta `pnpm db:up`» y código de salida 1 |
| E3 | 2 | Faltan las tablas (migraciones sin aplicar) | Se aborta | «Ejecuta `pnpm db:migrate` antes de la carga» y código de salida 1 |
| E4 | 1 | `POST /load` sin sesión, o con sesión de manager | `401` o `403` | — |
| E5 | 4–10 | Error inesperado | Rollback completo: no queda una carga a medias | Mensaje con `requestId`; se puede volver a ejecutar |

Las filas inválidas **no** son una excepción: son parte del flujo normal (paso 6) y quedan en cuarentena.

## Reglas de negocio

| ID | Regla | Fuente |
|---|---|---|
| RN-01 | Todas las filas se guardan en `import_rows`, sean válidas o no: no se pierde ningún registro | HU-01 CA3; [CSV-01](../../observaciones/03-datos-csv.md) |
| RN-02 | La idempotencia se basa en el UPC; el `Id` del CSV se guarda solo como referencia (`source_id`) | [CSV-03](../../observaciones/03-datos-csv.md); [DB-05](../../observaciones/04-modelo-datos.md) |
| RN-03 | Si un UPC aparece dos veces en el archivo, gana la primera aparición | [CSV-04](../../observaciones/03-datos-csv.md) |
| RN-04 | La carga no corrige ni deduce datos de negocio: solo `trim()` y mayúsculas | CSV-07, CSV-15 |
| RN-05 | Volver a ejecutar la carga no sobrescribe productos editados desde el front | [DB-05](../../observaciones/04-modelo-datos.md) |
| RN-06 | **Rechazo:** columnas distintas de 9, UPC que no tiene 12 dígitos, categoría o subcategoría vacía, subcategoría cuyo prefijo no coincide con la categoría, fecha inválida o fuera de formato, UPC repetido, fila idéntica a otra. **Advertencia (se carga):** descripción vacía, dígito verificador UPC-A inválido, fecha de alta posterior a la de modificación | [ADR-05](../../ADR.md) |
| RN-07 | Las contraseñas se guardan con hash bcrypt | [SEC-04](../../observaciones/01-seguridad.md) |
| RN-08 | Las contraseñas semilla son configuración obligatoria, de al menos 8 caracteres; con `NODE_ENV=production` la API no arranca si son las del PDF, que son públicas | [SEG-09](../../SEGURIDAD.md) |
| RN-08 | Todo ocurre en una sola transacción | ADR-05 |
| RN-09 | `POST /load` exige sesión de administrador: una escritura masiva no se expone sin autenticación | [API-05](../../observaciones/02-contrato-api.md) |

## Datos

**Resultado esperado con el CSV entregado** (aplicando las reglas de RN-06):

| Concepto | Cantidad |
|---|---|
| Filas leídas | 120 |
| Productos cargados | 109 |
| Filas rechazadas | 11: líneas 11, 17, 32, 39, 45, 81, 86, 91, 101, 106, 116 |
| Advertencias | 3: líneas 49 (dígito verificador), 76 (descripción vacía), 111 (fechas invertidas) |
| Categorías | 5: `BEB`, `LAC`, `LIM`, `PAN`, `SNK` |
| Subcategorías | 17 |

El detalle de cada fila está en [observaciones/03-datos-csv.md](../../observaciones/03-datos-csv.md).

**Respuesta de `POST /load`** (`200 OK`, resumida)

```json
{
  "runId": 1,
  "totalRows": 120,
  "categories": { "created": 5, "existing": 0 },
  "subcategories": { "created": 17, "existing": 0 },
  "products": { "inserted": 109, "skipped": 0 },
  "users": { "created": 2, "updated": 0 },
  "rejected": [
    { "line": 11, "sourceId": "101", "reasons": ["UPC 731135748917 repetido (ya cargado en la línea 10)"] },
    { "line": 116, "sourceId": "118", "reasons": ["La fila tiene 10 columnas; se esperaban 9"] }
  ],
  "warnings": [
    { "line": 49, "sourceId": "106", "warnings": ["Dígito verificador UPC-A inválido"] }
  ]
}
```

## Postcondiciones
- **Éxito:** el catálogo tiene las categorías, subcategorías y productos válidos; existen los usuarios admin y manager; cada fila del CSV está en `import_rows` con su estado.
- **Fallo:** la base queda igual que antes de ejecutar (rollback).

## Criterios de aceptación cubiertos

| HU · CA | Paso o excepción | Prueba sugerida |
|---|---|---|
| HU-01 CA1 | Pasos 7–8 | BD: cada producto tiene una subcategoría y cada subcategoría una categoría (llaves foráneas) |
| HU-01 CA2 | Paso 8 | BD: `products.subcategory_id` es `NOT NULL` y apunta a una sola subcategoría |
| HU-01 CA3 | Pasos 4, 6 | `import_rows` tiene 120 filas después de la carga |
| HU-01 CA4 | Paso 11 | El resumen coincide con la tabla de "Resultado esperado" |
| HU-01 CA5 | A2 | Ejecutar dos veces: los conteos de productos y usuarios no cambian |
| HU-01 CA6 | Paso 9 | Login con ambos usuarios después de la carga (CU-02) |
| RN-06 | Paso 6 | Pruebas unitarias del validador: una por cada motivo de rechazo y de advertencia |

## Trazabilidad
- **Observaciones:** [CSV-01 a CSV-20](../../observaciones/03-datos-csv.md), [API-05](../../observaciones/02-contrato-api.md), [DB-05](../../observaciones/04-modelo-datos.md), DB-06, [SEC-04](../../observaciones/01-seguridad.md).
- **ADR:** [ADR-05](../../ADR.md) (carga), ADR-10 (modelo).

## Preguntas abiertas
Ninguna. CSV-04 (gana la primera aparición), CSV-12 (fila con 10 columnas: se rechaza) y CSV-13 (descripción vacía: se carga con advertencia) quedaron decididas el 2026-12-01. Los conteos esperados se confirmaron con la carga real: 109 productos, 11 rechazadas y 3 advertencias.

## Historial

| Fecha | Cambio |
|---|---|
| 2026-12-01 | Creación |
| 2026-12-01 | Las contraseñas semilla salen de la configuración (`SEED_ADMIN_PASSWORD`, `SEED_MANAGER_PASSWORD`) |
