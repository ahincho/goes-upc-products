# CU-06 · Registrar producto

| Campo | Valor |
|---|---|
| Actor principal | Administrador |
| Otros participantes | Front (Next.js) · API (NestJS) · BD (PostgreSQL) |
| Prioridad | Obligatorio |
| Historias | HU-02 CA4, CA5, CA6, CA7, CA9, CA10 · HU-03 CA3, CA5 · HU-04 CA3, CA4 · HU-E3 |
| Endpoints | `POST /products` · usa CU-09: `GET /categories`, `GET /categories/:categoryCode/subcategories` |
| Pantallas | `/products` (botón «Nuevo producto») · `/products/new` |
| Diagrama | [D-05 Registrar y editar producto](../diagramas/D-05-registrar-editar-producto.svg) |
| Estado | Implementado |

![D-05 Registrar y editar producto](../diagramas/D-05-registrar-editar-producto.svg)

## Objetivo
El administrador agrega un producto nuevo al catálogo, clasificado en una categoría y una subcategoría existentes, sin poder duplicar un UPC.

## Precondiciones
- El administrador inició sesión (CU-02): el navegador tiene la cookie de sesión y su rol es `admin`.
- La carga inicial (CU-01) ya creó las categorías y subcategorías.

## Disparador
El administrador pulsa «Nuevo producto» en la pantalla de productos.

## Flujo principal

| # | Quién | Acción |
|---|---|---|
| 1 | Administrador | Pulsa «Nuevo producto». |
| 2 | Front | Pide las categorías (CU-09, `GET /categories`) y muestra el formulario: UPC, descripción, categoría y subcategoría. La subcategoría queda deshabilitada hasta elegir una categoría. |
| 3 | Administrador | Elige una categoría. |
| 4 | Front | Limpia la subcategoría y carga las de esa categoría (`GET /categories/:categoryCode/subcategories`). |
| 5 | Administrador | Escribe el UPC y la descripción, elige la subcategoría y pulsa «Guardar». |
| 6 | Front | Valida que UPC, categoría y subcategoría estén completos y que el UPC tenga 12 dígitos. |
| 7 | Front | Envía `POST /products` con la cookie de sesión (`credentials: 'include'`) y el body `{ upcCode, upcDescription, categoryCode, subCategoryCode }`. |
| 8 | API | Verifica la sesión: el JWT de la cookie y el usuario, leído de la base. |
| 9 | API | Verifica que el rol del usuario sea `admin` (política `CatalogPolicy.manage`). |
| 10 | API | Valida el body (obligatorios, UPC de 12 dígitos, ningún campo extra) y normaliza los códigos a mayúsculas. |
| 11 | API | Verifica que la subcategoría exista y pertenezca a la categoría indicada. |
| 12 | API | Inserta el producto con `dateAdded = updatedDate = ahora (UTC)` y `addedBy = modifiedBy = username de la sesión`. |
| 13 | BD | Acepta el registro (el UPC no existía: restricción `UNIQUE`). |
| 14 | API | Responde `201 Created` con el producto, fechas en formato `YYYY-MM-DDTHH:mm:ssZ`. |
| 15 | Front | Muestra la confirmación y vuelve al listado, que ya incluye el producto nuevo. |

## Flujos alternos
- **A1 (después del paso 4).** El administrador cambia de categoría → el front limpia la subcategoría elegida y vuelve al paso 4 (HU-E3).
- **A2 (cualquier paso antes del 7).** El administrador pulsa «Cancelar» → vuelve al listado sin guardar.
- **A4 (paso 1).** Un manager escribe a mano `/products/new` → el front conoce su rol por `GET /auth/me`, no muestra el formulario y lo devuelve a `/products` con «No tienes permisos para esta acción». No llama a la API desde esa pantalla (HU-04 CA3).

## Excepciones

| ID | Paso | Condición | Respuesta de la API | Comportamiento del front |
|---|---|---|---|---|
| E1 | 6 | Falta UPC, categoría o subcategoría, o el UPC no tiene 12 dígitos | — (no se envía) | Marca cada campo con su mensaje; no envía |
| E2 | 8 | Sin cookie de sesión, o con un JWT inválido o expirado | `401 Unauthorized` | Redirige a `/login` con el motivo |
| E3 | 9 | El rol es `manager` | `403 Forbidden` | Muestra «No tienes permisos para esta acción». En uso normal no ocurre: el manager no ve el botón (HU-04 CA3) |
| E4 | 10 | Body inválido (obligatorio faltante, UPC con formato inválido, campo no permitido como los de auditoría) | `400 Bad Request` con `details` por campo | Muestra cada error junto a su campo |
| E5 | 11 | La subcategoría no existe o no pertenece a la categoría | `400 Bad Request` (`details[0].field = "subCategoryCode"`) | Muestra el error en el campo subcategoría |
| E6 | 13 | El UPC ya existe | `409 Conflict` | Muestra «El código UPC ya existe» junto al campo UPC, sin perder lo escrito |
| E7 | 8–14 | Error inesperado | `500` con `requestId` | Muestra un mensaje genérico con el `requestId` para soporte |

## Reglas de negocio

| ID | Regla | Fuente |
|---|---|---|
| RN-01 | UPC, categoría y subcategoría son obligatorios | PDF §6; HU-02 CA4 |
| RN-02 | El UPC tiene exactamente 12 dígitos y se guarda como texto, conservando los ceros a la izquierda. No se valida el dígito verificador | HU-01 notas; [DB-01](../../observaciones/04-modelo-datos.md); [CSV-08](../../observaciones/03-datos-csv.md) |
| RN-03 | El UPC es único en todo el catálogo. Lo garantiza la base de datos (409); el front no descarga el catálogo para revisarlo | PDF §6; HU-02 CA5; [API-01](../../observaciones/02-contrato-api.md) |
| RN-04 | La subcategoría debe pertenecer a la categoría indicada | PDF §6; HU-02 CA6; [DB-03](../../observaciones/04-modelo-datos.md) |
| RN-05 | La descripción es opcional (el PDF no la declara obligatoria) | [CSV-13](../../observaciones/03-datos-csv.md) |
| RN-06 | La fecha de alta, la de modificación y los usuarios los asigna el servidor; si el cliente los envía, 400 | HU-02 CA7; [SEC-09](../../observaciones/01-seguridad.md) |
| RN-07 | Los códigos de categoría y subcategoría se guardan en mayúsculas | [CSV-10](../../observaciones/03-datos-csv.md) |
| RN-08 | Las fechas se devuelven en UTC con el formato `YYYY-MM-DDTHH:mm:ssZ` | PDF §4; [API-02](../../observaciones/02-contrato-api.md) |
| RN-09 | Solo el rol `admin` puede registrar; la API lo hace cumplir | HU-04 CA4 y DoD; ADR-09 |

## Datos

**Request** (`POST /products`)

```http
POST /products
Cookie: catalogo_session=eyJhbGciOiJIUzI1NiIs...
Content-Type: application/json

{
  "upcCode": "012345678905",
  "upcDescription": "Agua Mineral 600ml",
  "categoryCode": "BEB",
  "subCategoryCode": "BEB-AGU"
}
```

**Respuesta exitosa** (`201 Created`)

```json
{
  "id": 121,
  "upcCode": "012345678905",
  "upcDescription": "Agua Mineral 600ml",
  "categoryCode": "BEB",
  "categoryName": "Bebidas",
  "subCategoryCode": "BEB-AGU",
  "dateAdded": "2026-12-01T20:15:00Z",
  "updatedDate": "2026-12-01T20:15:00Z",
  "addedBy": "admin@prueba.local",
  "modifiedBy": "admin@prueba.local"
}
```

**Error de validación** (`400`)

```json
{
  "statusCode": 400,
  "error": "Bad Request",
  "message": "Datos inválidos",
  "details": [{ "field": "upcCode", "message": "upcCode debe tener exactamente 12 dígitos" }],
  "requestId": "7f3c2a9e",
  "path": "/products",
  "timestamp": "2026-12-01T20:15:00Z"
}
```

**UPC duplicado** (`409`)

```json
{
  "statusCode": 409,
  "error": "Conflict",
  "message": "El código UPC ya existe",
  "requestId": "1b9d44c0",
  "path": "/products",
  "timestamp": "2026-12-01T20:15:00Z"
}
```

## Postcondiciones
- **Éxito:** el producto existe en la base de datos con su auditoría asignada por el servidor y aparece en el listado.
- **Fallo:** no se crea ni modifica ningún registro.

## Criterios de aceptación cubiertos

| HU · CA | Paso o excepción | Prueba sugerida |
|---|---|---|
| HU-02 CA4 | E1, E4 | API: `POST` sin `upcCode` → 400 con `details[].field = "upcCode"` (repetir con categoría y subcategoría) |
| HU-02 CA5 | E6 | e2e: `POST` con un UPC existente → 409; navegador: el formulario no hace `GET /products` |
| HU-02 CA6 | Pasos 2–4, E5 | API: subcategoría de otra categoría → 400 |
| HU-02 CA7 | Pasos 12–15, RN-06 | e2e: el alta trae el username de la sesión; enviar `addedBy` → 400 |
| HU-02 CA9 | Paso 7 | e2e: un `token` en el body sin cookie → 401 |
| HU-02 CA10 | E7 | API: forzar un error del repositorio → 500 con `requestId` y sin stack trace |
| HU-03 CA3 | E2 | e2e: sin cookie → 401; JWT alterado → 401 |
| HU-03 CA5 · HU-04 CA4 | E3 | e2e: sesión de manager → 403 |
| HU-04 CA3 | A4 | Front: con rol manager, `/products/new` redirige a `/products` con el aviso |
| HU-E3 | Paso 4, A1 | Front: cambiar de categoría limpia la subcategoría |
| RN-02 | Paso 10 | API: `"upcCode": "012345678905"` se devuelve con el cero inicial |

## Trazabilidad
- **Observaciones:** [SEC-01](../../observaciones/01-seguridad.md), SEC-06, SEC-09, [API-01](../../observaciones/02-contrato-api.md), API-02, API-06, [DB-01](../../observaciones/04-modelo-datos.md), DB-03, [CSV-08](../../observaciones/03-datos-csv.md), CSV-10, CSV-13.
- **ADR:** [ADR-06](../../ADR.md) (errores), ADR-09 (seguridad), ADR-10 (modelo), ADR-11 (contrato), ADR-12 (front).
- **Diferencia con el PDF:** HU-02 CA7 pide que el front envíe `DateAdded`, `AddedBy`, `UpdatedDate` y `ModifiedBy`. Aquí los asigna el servidor (RN-06) y el front solo los muestra.

## Preguntas abiertas
Ninguna. La descripción es opcional (RN-05), según la decisión de [CSV-13](../../observaciones/03-datos-csv.md) del 2026-12-01.

## Historial

| Fecha | Cambio |
|---|---|
| 2026-12-01 | Creación (piloto de la plantilla) |
| 2026-12-01 | Flujo alterno: el manager que abre a mano la ruta del formulario vuelve a `/products` (decisión de HU-04 CA3) |
