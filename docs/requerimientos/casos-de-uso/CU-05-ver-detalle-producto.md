# CU-05 · Ver detalle de un producto

| Campo | Valor |
|---|---|
| Actor principal | Manager o Administrador |
| Otros participantes | Front (Next.js) · API (NestJS) · BD (PostgreSQL) |
| Prioridad | Obligatorio |
| Historias | HU-02 CA2, CA3 · HU-04 CA2, CA3 · HU-03 CA3 |
| Endpoints | `GET /products/:id` |
| Pantallas | `/products/[id]` |
| Diagrama | [D-04 Consulta](../diagramas/D-04-consulta.svg) |
| Estado | Implementado |

## Objetivo
El usuario ve toda la información de un producto, incluida su auditoría.

## Precondiciones
- El usuario inició sesión (CU-02).

## Disparador
El usuario pulsa «Ver detalle» en la tabla (CU-04) o abre directamente `/products/:id`.

## Flujo principal

| # | Quién | Acción |
|---|---|---|
| 1 | Usuario | Pulsa «Ver detalle» en una fila. |
| 2 | Front | Navega a `/products/:id` y envía `GET /products/:id` con la cookie de sesión (`credentials: 'include'`). |
| 3 | API | Valida el secreto y el token (cualquier rol). |
| 4 | API | Valida que `:id` sea un entero positivo. |
| 5 | API | Busca el producto por `id`, con su subcategoría y categoría. |
| 6 | API | Responde `200 OK` con el producto. |
| 7 | Front | Muestra todos los campos: UPC, descripción, categoría, subcategoría, fecha de alta, usuario que lo creó, fecha de modificación y usuario que lo modificó. |
| 8 | Front | Si el rol es admin, muestra «Editar» (CU-07) y «Eliminar» (CU-08); al manager solo «Volver». |

## Flujos alternos
- **A1 (paso 8).** El usuario pulsa «Volver» → regresa a la tabla (CU-04).

## Excepciones

| ID | Paso | Condición | Respuesta de la API | Comportamiento del front |
|---|---|---|---|---|
| E1 | 3 | Sin token, token inválido o secreto incorrecto | `401 Unauthorized` | Cierra la sesión y va a `/login` |
| E2 | 4 | `:id` no es un número (por ejemplo `/products/abc`) | `400 Bad Request` | «El identificador del producto no es válido» y enlace a la tabla |
| E3 | 5 | El producto no existe | `404 Not Found` con «El producto 999 no existe» | «Producto no encontrado» y enlace a la tabla |
| E4 | 2–6 | Error inesperado | `500` con `requestId` | Mensaje con el `requestId` |

## Reglas de negocio

| ID | Regla | Fuente |
|---|---|---|
| RN-01 | `:id` es el identificador interno de la base de datos, no el `Id` del CSV | [API-03](../../observaciones/02-contrato-api.md) |
| RN-02 | Un id inexistente responde 404 con un mensaje claro | HU-02 CA3 |
| RN-03 | El detalle muestra la auditoría completa (quién y cuándo creó y modificó) | HU-02 CA2 |
| RN-04 | Las opciones de edición y borrado se ocultan al manager; la API las rechaza igualmente | HU-04 CA3; [API-08](../../observaciones/02-contrato-api.md) |

## Datos

**Respuesta** (`200 OK`)

```json
{
  "id": 24,
  "upcCode": "010433218194",
  "upcDescription": "Agua Mineral 1.5L",
  "categoryCode": "BEB",
  "subCategoryCode": "BEB-AGU",
  "dateAdded": "2026-03-10T15:20:00Z",
  "updatedDate": "2026-04-02T18:45:00Z",
  "addedBy": "mrivera",
  "modifiedBy": "mrivera"
}
```

**No existe** (`404`)

```json
{
  "statusCode": 404,
  "error": "Not Found",
  "message": "El producto 999 no existe",
  "requestId": "5d0a7b11",
  "path": "/products/999",
  "timestamp": "2026-12-01T20:15:00Z"
}
```

## Postcondiciones
- **Éxito:** el usuario ve el producto completo.
- **Fallo:** el usuario ve un mensaje claro y puede volver a la tabla.

## Criterios de aceptación cubiertos

| HU · CA | Paso o excepción | Prueba sugerida |
|---|---|---|
| HU-02 CA2 | Pasos 5–7 | API: `GET /products/:id` de un producto cargado → 200 con los 9 campos |
| HU-02 CA3 | E3 | API: `GET /products/999999` → 404 |
| HU-04 CA2 | Pasos 3–6 | API: el mismo endpoint con token de manager → 200 |
| HU-04 CA3 | Paso 8 | Front: con rol manager no aparecen «Editar» ni «Eliminar» |
| HU-03 CA3 | E1 | API: sin sesión → 401 |
| RN-01 | E2 | API: `GET /products/abc` → 400 |

## Trazabilidad
- **Observaciones:** [API-03, API-08](../../observaciones/02-contrato-api.md).
- **ADR:** [ADR-11](../../ADR.md), ADR-12.

## Preguntas abiertas
- Ninguna.

## Historial

| Fecha | Cambio |
|---|---|
| 2026-12-01 | Creación |
