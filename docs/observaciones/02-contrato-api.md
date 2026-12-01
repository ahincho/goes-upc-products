# 02 · Contrato de la API y reglas de negocio (`API`)

---

### API-01 · Validar el UPC duplicado en el front descargando todo el catálogo

| Campo | Valor |
|---|---|
| Tipo | Ambigüedad · Seguridad |
| Severidad | Media |
| Fuente | HU-02 CA5 |
| Estado | Decidida |
| Relacionada con | DB-01 |

**Qué pide o contiene la fuente**
"Para avisar rápido", el front obtiene el listado completo y revisa si el código ya existe antes de enviar.

**Problema o riesgo**
- Condición de carrera: dos usuarios pueden registrar el mismo UPC entre la consulta y el envío.
- No escala: hoy son 120 filas; con miles, descargar todo en cada formulario es costoso.
- Si solo se valida en el front, la API acepta duplicados desde Postman.

**Opciones**
- **A.** Solo validación en el front (literal).
- **B.** La garantía real es una restricción `UNIQUE` en la base de datos: la API responde **409 Conflict** con un mensaje claro. El chequeo del front queda como ayuda visual (con la lista que ya está cargada en la tabla, o con un `GET /products?upcCode=`).

**Propuesta**
B.

**Impacto en la evaluación**
El aviso temprano en el front existe; además, la API rechaza duplicados aunque se salte el front.

**Decisión final**
2026-12-01: la garantía es la restricción `UNIQUE` (409). El front **no** descarga el catálogo: muestra el 409 junto al campo UPC. La primera versión hacía el aviso temprano con la lista completa; se descartó.

---

### API-02 · Formato de fecha exacto: `YYYY-MM-DDTHH:mm:ssZ` sin milisegundos

| Campo | Valor |
|---|---|
| Tipo | Ambigüedad |
| Severidad | Media |
| Fuente | PDF §4; HU-02 DoD |
| Estado | Pendiente de revisión |
| Relacionada con | CSV-17, CSV-18, DB-07 |

**Qué pide o contiene la fuente**
La API recibe y devuelve fechas en UTC, ISO 8601, con el formato `YYYY-MM-DDTHH:mm:ssZ` (ejemplo `2026-01-15T14:30:00Z`).

**Problema o riesgo**
`Date.prototype.toISOString()` devuelve milisegundos (`2026-01-15T14:30:00.000Z`), que no coinciden con el formato pedido. Además, `new Date('2026-02-30')` no falla: JavaScript lo convierte silenciosamente en el 2 de marzo.

**Propuesta**
- Serializar las fechas con una función propia (o un interceptor global) que quite los milisegundos.
- Validar la entrada con un regex estricto + verificación de fecha real (no aceptar desbordes).
- Guardar como `timestamptz`.

**Decisión final**
_Pendiente._

---

### API-03 · Qué identifica a un producto en `/products/:id`

| Campo | Valor |
|---|---|
| Tipo | Ambigüedad |
| Severidad | Media |
| Fuente | PDF §9; HU-02 CA3; CSV (columna `Id`) |
| Estado | Pendiente de revisión |
| Relacionada con | CSV-02, CSV-03 |

**Qué pide o contiene la fuente**
Rutas `/products/:id` y respuesta 404 "si el Id no existe". El CSV trae una columna `Id`.

**Problema o riesgo**
El `Id` del CSV no es único (el `Id 50` aparece en dos productos distintos y el `Id 2` está duplicado). No puede ser la llave primaria.

**Opciones**
- **A.** `:id` = identificador propio de la base de datos (serial o UUID). El `Id` del CSV se guarda como `source_id`, sin restricción de unicidad.
- **B.** `:id` = UPC (es único por regla de negocio). Complica la edición del propio UPC.

**Propuesta**
A.

**Decisión final**
_Pendiente._

---

### API-04 · `PUT` o `PATCH` para actualizar

| Campo | Valor |
|---|---|
| Tipo | Ambigüedad |
| Severidad | Baja |
| Fuente | PDF §9 ("PUT / PATCH"); PDF §6 (campos obligatorios al editar) |
| Estado | Pendiente de revisión |
| Relacionada con | — |

**Qué pide o contiene la fuente**
Actualizar con PUT o PATCH, a elección. `UpcCode`, `CategoryCode` y `SubCategoryCode` son obligatorios también al editar.

**Propuesta**
`PUT` con reemplazo completo y el mismo DTO de creación: es coherente con "obligatorios al editar" y simplifica las validaciones. `PATCH` queda fuera.

**Decisión final**
_Pendiente._

---

### API-05 · Carga inicial expuesta como endpoint sin token

| Campo | Valor |
|---|---|
| Tipo | Seguridad · Ambigüedad |
| Severidad | Media |
| Fuente | HU-01 notas; PDF §9 (`POST /load`, sin token) |
| Estado | Decidida |
| Relacionada con | CSV-01, DB-05 |

**Qué pide o contiene la fuente**
El mecanismo de carga es libre (script, comando o endpoint). Si es endpoint, debe funcionar sin token.

**Problema o riesgo**
Un endpoint público que reescribe el catálogo es una puerta abierta para alterar datos o saturar la base de datos.

**Opciones**
- **A.** Solo comando CLI (`pnpm load`), sin endpoint.
- **B.** Comando CLI como mecanismo principal + `POST /load` habilitado solo con una variable (`LOAD_ENDPOINT_ENABLED=true`, activa en el `.env` de la prueba).

**Propuesta**
B: cumple el contrato para el evaluador y deja claro que en producción estaría apagado. En ambos casos la carga es idempotente (DB-05).

**Decisión final**
2026-12-01, decisión de la persona: `pnpm load` es el mecanismo principal y `POST /load` exige sesión de administrador. Se eliminó `LOAD_ENDPOINT_ENABLED`. La primera carga, que crea los usuarios, se hace con el comando.

---

### API-06 · Forma consistente de los errores de validación (400)

| Campo | Valor |
|---|---|
| Tipo | Ambigüedad |
| Severidad | Baja |
| Fuente | HU-02 CA4; HU-01 regla de obligatorios |
| Estado | Pendiente de revisión |
| Relacionada con | SEC-08 |

**Qué pide o contiene la fuente**
Si falta `upcCode`, `categoryCode` o `subCategoryCode`, no se guarda y se indica **qué campo** es obligatorio (en el front y en la API con 400).

**Propuesta**
`ValidationPipe` global con `whitelist`, mensajes por campo en español y un formato de error único para toda la API (el mismo del filtro de SEC-08), por ejemplo `{ statusCode, error, message, fields: [{ field, message }] }`. El front muestra cada error junto a su campo.

**Decisión final**
_Pendiente._

---

### API-07 · `GET /products` devuelve "todos los productos"

| Campo | Valor |
|---|---|
| Tipo | Ambigüedad |
| Severidad | Baja |
| Fuente | HU-02 CA1; PDF §9 |
| Estado | Pendiente de revisión |
| Relacionada con | API-01 |

**Qué pide o contiene la fuente**
La tabla muestra todos los productos del catálogo.

**Problema o riesgo**
Con 120 filas no hay problema; con un catálogo real, sin paginación la respuesta crece sin límite.

**Propuesta**
Devolver todo por defecto (cumple el criterio) y dejar documentada la paginación (`?page=&limit=`) como mejora futura, o implementarla opcional si sobra tiempo.

**Decisión final**
_Pendiente._

---

### API-08 · Los permisos por rol se aplican en la API, no solo en el front

| Campo | Valor |
|---|---|
| Tipo | Info |
| Severidad | Info |
| Fuente | HU-04 CA3, CA4 y DoD; HU-03 CA3 y CA5 |
| Estado | Pendiente de revisión |
| Relacionada con | SEC-06 |

**Qué pide o contiene la fuente**
El manager no ve las opciones de crear, editar ni eliminar, y si las intenta directamente en la API recibe 403. Sin token o con token inválido: 401.

**Propuesta**
Orden de guards: primero autenticación (401) y después roles (403), con un decorador `@Roles('admin')` en las rutas de escritura. El front oculta los botones según el rol del token, pero la API es la que hace cumplir la regla. Son buenos candidatos para tests (HU-E1).

**Decisión final**
_Pendiente._
