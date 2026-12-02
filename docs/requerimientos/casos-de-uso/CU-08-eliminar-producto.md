# CU-08 · Eliminar producto

| Campo | Valor |
|---|---|
| Actor principal | Administrador |
| Otros participantes | Front (Next.js) · API (NestJS) · BD (PostgreSQL) |
| Prioridad | Obligatorio |
| Historias | HU-02 CA3, CA8, CA9 · HU-03 CA3, CA5 · HU-04 CA4 |
| Endpoints | `DELETE /products/:id` (el PDF propone `GET /products/:id/delete`; ver RN-02) |
| Pantallas | `/products` (acción «Eliminar» de cada fila) · `/products/[id]` |
| Diagrama | [D-06 Eliminar producto](../diagramas/D-06-eliminar-producto.svg) |
| Estado | Implementado |

![D-06 Eliminar producto](../diagramas/D-06-eliminar-producto.svg)

## Objetivo
El administrador quita un producto del catálogo después de confirmarlo.

## Precondiciones
- El administrador inició sesión (CU-02) con rol `admin`.

## Disparador
El administrador pulsa «Eliminar» en una fila de la tabla o en el detalle.

## Flujo principal

| # | Quién | Acción |
|---|---|---|
| 1 | Administrador | Pulsa «Eliminar». |
| 2 | Front | Muestra un diálogo: «¿Eliminar el producto <UPC> – <descripción>? Esta acción no se puede deshacer». |
| 3 | Administrador | Confirma. |
| 4 | Front | Envía `DELETE /products/:id` con la cookie de sesión (`credentials: 'include'`), sin body. |
| 5 | API | Verifica la sesión: el JWT de la cookie y el usuario, leído de la base. |
| 6 | API | Verifica que el rol sea `admin`. |
| 7 | API | Valida que `:id` sea un entero positivo. |
| 8 | API | Elimina el producto por `id`. |
| 9 | BD | Confirma que se eliminó una fila. |
| 10 | API | Responde `204 No Content`. |
| 11 | Front | Quita la fila de la tabla y muestra «Producto eliminado». Si estaba en el detalle, vuelve a la tabla. |

## Flujos alternos
- **A1 (paso 3).** El administrador cancela → se cierra el diálogo y nada cambia.

## Excepciones

| ID | Paso | Condición | Respuesta de la API | Comportamiento del front |
|---|---|---|---|---|
| E1 | 5 | Sin token, token inválido o secreto incorrecto | `401 Unauthorized` | Cierra la sesión y va a `/login` |
| E2 | 6 | Rol `manager` | `403 Forbidden` | «No tienes permisos para esta acción» |
| E3 | 7 | `:id` no es un número | `400 Bad Request` | «El identificador del producto no es válido» |
| E4 | 9 | El producto no existe (por ejemplo, otro admin lo eliminó antes) | `404 Not Found` | «El producto ya no existe»; refresca la tabla |
| E5 | 5–10 | Error inesperado | `500` con `requestId` | Mensaje con el `requestId`; la fila sigue en la tabla |

## Reglas de negocio

| ID | Regla | Fuente |
|---|---|---|
| RN-01 | Siempre se pide confirmación antes de eliminar | HU-02 CA8 |
| RN-02 | Se usa `DELETE /products/:id` en lugar de `GET /products/:id/delete`: un GET no debe modificar datos (precarga de enlaces, crawlers, CSRF) | [SEC-07](../../observaciones/01-seguridad.md); ADR-11 |
| RN-03 | El borrado es físico (`DELETE`); no hay papelera | [DB-08](../../observaciones/04-modelo-datos.md) |
| RN-04 | La sesión viaja solo en la cookie httpOnly; no hay token en headers ni en el body | HU-02 CA9; [SEC-05, SEC-06](../../observaciones/01-seguridad.md) |
| RN-05 | Solo el rol `admin` puede eliminar | HU-04 CA4 |

## Datos

**Request**

```http
DELETE /products/24
Cookie: catalogo_session=eyJhbGciOiJIUzI1NiIs...
```

**Respuesta exitosa:** `204 No Content` (sin body).

**No existe** (`404`)

```json
{
  "statusCode": 404,
  "error": "Not Found",
  "message": "El producto 24 no existe",
  "requestId": "e2c94f07",
  "path": "/products/24",
  "timestamp": "2026-12-01T20:40:00Z"
}
```

## Postcondiciones
- **Éxito:** el producto ya no existe en la base de datos ni en la tabla; su UPC queda libre.
- **Fallo:** el producto sigue igual.

## Criterios de aceptación cubiertos

| HU · CA | Paso o excepción | Prueba sugerida |
|---|---|---|
| HU-02 CA8 | Pasos 2–3, A1 | Front: al pulsar «Eliminar» aparece el diálogo; al cancelar, la fila sigue |
| HU-02 CA3 | E4 | API: `DELETE /products/999999` → 404 |
| HU-02 CA9 | Paso 4, RN-04 | API: token solo en el body → 204 |
| HU-03 CA5 · HU-04 CA4 | E2 | API: token de manager → 403 |
| HU-03 CA3 | E1 | API: sin sesión → 401 |
| RN-03 | Paso 8 | API: después de eliminar, `GET /products/:id` → 404 y el mismo UPC se puede volver a registrar |

## Trazabilidad
- **Observaciones:** [SEC-06, SEC-07](../../observaciones/01-seguridad.md), [DB-08](../../observaciones/04-modelo-datos.md), [API-03](../../observaciones/02-contrato-api.md).
- **ADR:** [ADR-09](../../ADR.md), ADR-11, ADR-12.

## Preguntas abiertas
Ninguna. Decidido el 2026-12-01: solo `DELETE /products/:id`, sin alias `GET` (SEC-07); `GET /products/:id/delete` responde 404.

## Historial

| Fecha | Cambio |
|---|---|
| 2026-12-01 | Creación |
