# 04 · Modelo de datos en PostgreSQL (`DB`)

El PDF entrega solo un modelo conceptual (Categoría 1—N SubCategoría 1—N Producto) y deja el diseño físico al candidato.

---

### DB-01 · Guardar el UPC como "campo numérico"

| Campo | Valor |
|---|---|
| Tipo | Contradicción · Calidad de datos |
| Severidad | Alta |
| Fuente | HU-01 notas ("guárdalo como campo numérico para que ocupe menos espacio y las búsquedas sean más rápidas") |
| Estado | Decidida |
| Relacionada con | CSV-05, API-01 |

**Qué pide o contiene la fuente**
Guardar el UPC (12 dígitos) como número.

**Problema o riesgo**
- Un UPC es un **identificador**, no una cantidad: no se suma ni se promedia.
- Como número se pierden los ceros a la izquierda: `010433218194` se convierte en `10433218194` (ver CSV-05).
- 12 dígitos no caben en un `integer` (máximo 2,147,483,647); haría falta `bigint`.
- La mejora de espacio y velocidad es despreciable: `bigint` ocupa 8 bytes y `char(12)` unos 13; una búsqueda por igualdad con índice B-tree es igual de rápida en ambos con este volumen.

**Opciones**
- **A.** `bigint` literal. Pierde los ceros: descartable.
- **B.** `char(12)` (o `varchar(12)`) + `CHECK (upc_code ~ '^[0-9]{12}$')` + `UNIQUE`.
- **C.** `bigint` + `CHECK` de rango, formateando siempre a 12 dígitos al leer (`lpad(upc::text, 12, '0')`). Cumple la letra del PDF y conserva los ceros, porque todos los UPC válidos tienen exactamente 12 dígitos.

**Propuesta**
B, por claridad semántica y por no depender de que todo el código recuerde formatear. Mencionar C en la defensa como la forma de cumplir la nota del PO sin perder datos.

**Impacto en la evaluación**
Ninguno funcional: la API devuelve el UPC como string de 12 dígitos.

**Decisión final**
Opción B (2026-12-01): `upc_code char(12)` con `CHECK (upc_code ~ '^[0-9]{12}

---
)` y `UNIQUE`. Reflejada en el README («Supuestos y decisiones») y en la migración.

---

### DB-02 · Las categorías no tienen nombre en el CSV

| Campo | Valor |
|---|---|
| Tipo | Ambigüedad |
| Severidad | Media |
| Fuente | PDF §5 (Categoría: "code (nombre)"); CSV (solo trae códigos) |
| Estado | Decidida |
| Relacionada con | — |

**Qué pide o contiene la fuente**
El modelo conceptual menciona un nombre de categoría; el CSV solo trae `BEB`, `LAC`, `SNK`, `LIM`, `PAN` y subcategorías como `BEB-AGU`.

**Opciones**
- **A.** Columna `name` opcional (`NULL`) y mostrar el código en el front.
- **B.** Un diccionario fijo en la carga (por ejemplo `BEB` = Bebidas, `LAC` = Lácteos, `SNK` = Snacks, `LIM` = Limpieza, `PAN` = Panadería), marcado claramente como un supuesto.
- **C.** `name = code`.

**Propuesta**
A + B: la columna existe, la carga la completa con el diccionario documentado como supuesto y el front muestra "Código – Nombre". Si no hay tiempo, A.

**Decisión final**
Opción A + B (2026-12-01): `categories.name` existe y la carga la completa con un diccionario fijo (Bebidas, Lácteos, Limpieza, Panadería, Snacks). El front muestra «Código – Nombre». Reflejada en el README.

---

### DB-03 · Garantizar en la base de datos que la subcategoría pertenece a la categoría

| Campo | Valor |
|---|---|
| Tipo | Ambigüedad |
| Severidad | Media |
| Fuente | PDF §6; HU-01 CA2; HU-02 CA6 |
| Estado | Decidida |
| Relacionada con | CSV-14, CSV-15 |

**Qué pide o contiene la fuente**
Un producto pertenece a una sola subcategoría, y la subcategoría debe pertenecer a la categoría indicada. La API recibe `categoryCode` y `subCategoryCode` por separado.

**Opciones**
- **A.** Normalizado: `products.subcategory_id` → `subcategories.category_id`. La categoría del producto se deriva de la subcategoría y la API valida que el `categoryCode` recibido coincida.
- **B.** Guardar ambos en `products` con una llave foránea compuesta `(subcategory_code, category_code)` → `subcategories(code, category_code)`, para que la base de datos haga cumplir la regla.

**Propuesta**
A (sin datos redundantes), con la validación en el servicio y un mensaje 400 claro. B es una alternativa válida si se quiere que la regla la imponga la base de datos.

**Decisión final**
Opción A (2026-12-01): `products.subcategory_id` → `subcategories.category_id`, sin datos redundantes. La API y la carga validan que la subcategoría pertenezca a la categoría y responden 400 si no.

---

### DB-04 · Los campos de auditoría son texto, no llaves foráneas a usuarios

| Campo | Valor |
|---|---|
| Tipo | Ambigüedad |
| Severidad | Media |
| Fuente | CSV (`AddedBy`/`ModifiedBy`: `jlopez`, `mrivera`, `kmartinez`, `dhernandez`, `acastro`); PDF §7 (usuarios `admin@prueba.local`, `manager@prueba.local`) |
| Estado | Decidida |
| Relacionada con | SEC-09 |

**Problema o riesgo**
Los usuarios del CSV no existen como usuarios del sistema. Una llave foránea a `users` haría fallar la carga.

**Propuesta**
`created_by` y `updated_by` como `varchar`. En las operaciones desde la API se guarda el username del JWT (por ejemplo `admin@prueba.local`).

**Decisión final**
Según la propuesta (2026-12-01): `created_by` y `updated_by` son `varchar(100)` con el usuario de la sesión. La carga usa el usuario del CSV.

---

### DB-05 · Idempotencia de la carga y qué pasa al reejecutarla después de editar

| Campo | Valor |
|---|---|
| Tipo | Ambigüedad |
| Severidad | Media |
| Fuente | HU-01 CA5; PDF §6 |
| Estado | Decidida |
| Relacionada con | CSV-01, CSV-03, API-05 |

**Qué pide o contiene la fuente**
La carga puede ejecutarse más de una vez sin duplicar información.

**Problema o riesgo**
- El `Id` del CSV no sirve como llave de idempotencia (CSV-03).
- Si un admin edita un producto desde el front y luego alguien vuelve a ejecutar la carga, ¿el CSV sobrescribe la edición?

**Opciones**
- **A.** `ON CONFLICT (upc_code) DO NOTHING`: la carga solo agrega lo que falta y respeta las ediciones.
- **B.** `ON CONFLICT (upc_code) DO UPDATE`: el CSV siempre manda (es "la fuente oficial").
- **C.** Recrear el catálogo desde cero en cada carga.

**Propuesta**
A para el catálogo, `ON CONFLICT DO NOTHING` para categorías y subcategorías, y una tabla `import_runs` que registre cada ejecución con su resumen. Todo dentro de una transacción.

**Decisión final**
Según la propuesta (2026-12-01): `ON CONFLICT DO NOTHING` para productos (por UPC), categorías y subcategorías, de modo que la carga respeta las ediciones. Cada ejecución queda en `import_runs`, con sus filas en `import_rows`, y todo corre en una transacción. Reflejada en el README.

---

### DB-06 · Tabla de usuarios y creación de los usuarios iniciales

| Campo | Valor |
|---|---|
| Tipo | Ambigüedad |
| Severidad | Baja |
| Fuente | HU-01 CA6; PDF §7 |
| Estado | Decidida |
| Relacionada con | SEC-04 |

**Propuesta**
Tabla `users (id, username UNIQUE, password_hash, role)` con `role` como enum (`admin`, `manager`). La carga inicial crea (o actualiza, de forma idempotente) `admin@prueba.local` y `manager@prueba.local` con la contraseña hasheada.

**Decisión final**
Según la propuesta (2026-12-01): tabla `users` con `username` único, `password_hash` bcrypt y `role` del enum `user_role` (`admin`, `manager`). `pnpm load` crea o actualiza los dos usuarios de prueba de forma idempotente.

---

### DB-07 · Fechas en UTC

| Campo | Valor |
|---|---|
| Tipo | Info |
| Severidad | Baja |
| Fuente | PDF §4; `docker-compose.yml` (`TZ: UTC`, `PGTZ: UTC`) |
| Estado | Decidida |
| Relacionada con | API-02, CSV-17, CSV-18, CSV-19 |

**Propuesta**
Columnas `timestamptz`. El contenedor ya fija la zona horaria en UTC. La serialización a `YYYY-MM-DDTHH:mm:ssZ` se hace en la API (API-02).

**Decisión final**
Según la propuesta (2026-12-01): todas las columnas de fecha son `timestamptz`, el contenedor corre en UTC y la API serializa sin milisegundos (API-02).

---

### DB-08 · Eliminación física o lógica

| Campo | Valor |
|---|---|
| Tipo | Ambigüedad |
| Severidad | Baja |
| Fuente | HU-02 CA8 ("desaparece del listado") |
| Estado | Decidida |
| Relacionada con | SEC-07, DB-01 |

**Opciones**
- **A.** Borrado físico (`DELETE`).
- **B.** Borrado lógico (`deleted_at`). Conserva la historia, pero obliga a usar un índice único parcial (`UNIQUE (upc_code) WHERE deleted_at IS NULL`) para poder reutilizar un UPC eliminado, y a filtrar en todas las consultas.

**Propuesta**
A, por el alcance de la prueba. Mencionar B como mejora.

**Decisión final**
Opción A (2026-12-01): borrado físico con `DELETE /products/:id`, que responde 204. El borrado lógico queda como mejora.
