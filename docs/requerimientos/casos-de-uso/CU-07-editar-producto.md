# CU-07 · Editar producto

| Campo | Valor |
|---|---|
| Actor principal | Administrador |
| Otros participantes | Front (Next.js) · API (NestJS) · BD (PostgreSQL) |
| Prioridad | Obligatorio |
| Historias | HU-02 CA3, CA4, CA5, CA6, CA7, CA9, CA10 · HU-03 CA3, CA5 · HU-04 CA3, CA4 · HU-E3 |
| Endpoints | `GET /products/:id` · `PUT /products/:id` · usa CU-09 |
| Pantallas | `/products/[id]/edit` (desde «Editar» en la tabla o en el detalle) |
| Diagrama | [D-05 Registrar y editar producto](../diagramas/D-05-registrar-editar-producto.svg) |
| Estado | Implementado |

![D-05 Registrar y editar producto](../diagramas/D-05-registrar-editar-producto.svg)

## Objetivo
El administrador corrige los datos de un producto existente sin romper las reglas del catálogo.

## Precondiciones
- El administrador inició sesión (CU-02) con rol `admin`.
- El producto existe.

## Disparador
El administrador pulsa «Editar» en la tabla (CU-04) o en el detalle (CU-05).

## Flujo principal

| # | Quién | Acción |
|---|---|---|
| 1 | Administrador | Pulsa «Editar». |
| 2 | Front | Pide el producto (`GET /products/:id`) y las categorías (CU-09); muestra el formulario con los valores actuales y carga las subcategorías de la categoría actual. |
| 3 | Administrador | Modifica UPC, descripción, categoría o subcategoría y pulsa «Guardar». |
| 4 | Front | Valida que UPC, categoría y subcategoría estén completos y que el UPC tenga 12 dígitos. |
| 5 | Front | Envía `PUT /products/:id` con la cookie de sesión (`credentials: 'include'`) y el body `{ upcCode, upcDescription, categoryCode, subCategoryCode }`. |
| 6 | API | Verifica la sesión: el JWT de la cookie y el usuario, leído de la base. |
| 7 | API | Verifica que el rol sea `admin`. |
| 8 | API | Valida el body (ningún campo extra) y normaliza los códigos a mayúsculas. |
| 9 | API | Verifica que el producto exista. |
| 10 | API | Verifica que la subcategoría exista y pertenezca a la categoría. |
| 11 | API | Actualiza el producto: `updatedDate = ahora (UTC)` y `modifiedBy = username de la sesión`. `dateAdded` y `addedBy` no cambian. |
| 12 | BD | Acepta el cambio (ningún otro producto tiene ese UPC). |
| 13 | API | Responde `200 OK` con el producto actualizado. |
| 14 | Front | Muestra la confirmación y vuelve al listado actualizado. |

## Flujos alternos
- **A1 (después del paso 2).** El administrador cambia la categoría → el front limpia la subcategoría y carga las de la nueva categoría (HU-E3).
- **A2 (antes del paso 5).** El administrador pulsa «Cancelar» → vuelve sin guardar.
- **A4 (paso 3).** Guarda sin cambiar nada → se envía igual; solo cambian `updatedDate` y `modifiedBy`.
- **A5 (paso 1).** Un manager escribe a mano `/products/[id]/edit` → el front conoce su rol por `GET /auth/me`, no muestra el formulario y lo devuelve a `/products` con «No tienes permisos para esta acción». No llama a la API (HU-04 CA3).

## Excepciones

| ID | Paso | Condición | Respuesta de la API | Comportamiento del front |
|---|---|---|---|---|
| E1 | 4 | Falta un obligatorio o el UPC no tiene 12 dígitos | — (no se envía) | Marca cada campo |
| E2 | 6 | Sin cookie de sesión, o con un JWT inválido o expirado | `401 Unauthorized` | Va a `/login` con el motivo |
| E3 | 7 | Rol `manager` | `403 Forbidden` | «No tienes permisos para esta acción» |
| E4 | 8 | Body inválido (incluidos campos de auditoría o `token`) | `400 Bad Request` con `details` por campo | Errores junto a cada campo |
| E5 | 2 o 9 | El producto no existe (por ejemplo, otro admin lo eliminó) | `404 Not Found` | «El producto ya no existe» y vuelve a la tabla |
| E6 | 10 | Subcategoría inexistente o de otra categoría | `400 Bad Request` (`field: "subCategoryCode"`) | Error en el campo subcategoría |
| E7 | 12 | El UPC ya lo usa otro producto | `409 Conflict` | «El código UPC ya existe» junto al campo UPC |
| E8 | 6–13 | Error inesperado | `500` con `requestId` | Mensaje con el `requestId` |

## Reglas de negocio

| ID | Regla | Fuente |
|---|---|---|
| RN-01 | Las mismas reglas de datos que CU-06: obligatorios, UPC de 12 dígitos como texto, UPC único, subcategoría de la categoría, códigos en mayúsculas | [CU-06](CU-06-registrar-producto.md) RN-01 a RN-07 |
| RN-02 | `PUT` reemplaza el producto completo y usa el mismo DTO que la creación | [API-04](../../observaciones/02-contrato-api.md) |
| RN-03 | La auditoría de modificación la asigna el servidor; la de alta no cambia | HU-02 CA7; [SEC-09](../../observaciones/01-seguridad.md) |
| RN-04 | La unicidad del UPC excluye al propio producto | PDF §6 |
| RN-05 | Solo el rol `admin` puede editar | HU-04 CA4 |

## Datos

**Request** (`PUT /products/24`)

```http
PUT /products/24
Cookie: catalogo_session=eyJhbGciOiJIUzI1NiIs...
Content-Type: application/json

{
  "upcCode": "010433218194",
  "upcDescription": "Agua Mineral 1.5L Sin Gas",
  "categoryCode": "BEB",
  "subCategoryCode": "BEB-AGU"
}
```

**Respuesta** (`200 OK`)

```json
{
  "id": 24,
  "upcCode": "010433218194",
  "upcDescription": "Agua Mineral 1.5L Sin Gas",
  "categoryCode": "BEB",
  "subCategoryCode": "BEB-AGU",
  "dateAdded": "2026-03-10T15:20:00Z",
  "updatedDate": "2026-12-01T20:30:00Z",
  "addedBy": "mrivera",
  "modifiedBy": "admin@prueba.local"
}
```

## Postcondiciones
- **Éxito:** el producto tiene los datos nuevos, `updatedDate` y `modifiedBy` actualizados, y la misma fecha y usuario de alta.
- **Fallo:** el producto queda como estaba.

## Criterios de aceptación cubiertos

| HU · CA | Paso o excepción | Prueba sugerida |
|---|---|---|
| HU-02 CA3 | E5 | API: `PUT /products/999999` → 404 |
| HU-02 CA4 | E1, E4 | API: `PUT` sin `categoryCode` → 400 |
| HU-02 CA5 | E7 | API: cambiar el UPC al de otro producto → 409; mantener el propio → 200 |
| HU-02 CA6 | Pasos 2, A1, E6 | API: subcategoría de otra categoría → 400 |
| HU-02 CA7 | Paso 11, RN-03 | API: después del `PUT`, `dateAdded` y `addedBy` no cambian y `modifiedBy` es el usuario de la sesión |
| HU-02 CA9 | Paso 5 | API: un `token` en el body sin cookie → 401 |
| HU-03 CA5 · HU-04 CA4 | E3 | e2e: sesión de manager → 403 |
| HU-04 CA3 | A5 | Front: con rol manager, `/products/1/edit` redirige a `/products` con el aviso |
| HU-E3 | A1 | Front: cambiar de categoría limpia la subcategoría |

## Trazabilidad
- **Observaciones:** [API-01, API-03, API-04](../../observaciones/02-contrato-api.md), [SEC-06, SEC-09](../../observaciones/01-seguridad.md), [DB-01, DB-03](../../observaciones/04-modelo-datos.md).
- **ADR:** [ADR-09](../../ADR.md), ADR-10, ADR-11, ADR-12.

## Preguntas abiertas
Ninguna. Decidido el 2026-12-01: el UPC se puede cambiar (el PDF lo pide obligatorio también al editar), respetando la unicidad (409).

## Historial

| Fecha | Cambio |
|---|---|
| 2026-12-01 | Creación |
| 2026-12-01 | Flujo alterno: el manager que abre a mano la ruta del formulario vuelve a `/products` (decisión de HU-04 CA3) |
| 2026-12-01 | Sesión por cookie (sin token en el body ni `X-Jwt-Secret`); sin aviso temprano con la lista descargada |
