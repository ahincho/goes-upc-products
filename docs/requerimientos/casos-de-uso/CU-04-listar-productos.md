# CU-04 · Listar productos

| Campo | Valor |
|---|---|
| Actor principal | Manager o Administrador |
| Otros participantes | Front (Next.js) · API (NestJS) · BD (PostgreSQL) |
| Prioridad | Obligatorio |
| Historias | HU-02 CA1 · HU-04 CA1, CA3 · HU-03 CA3 |
| Endpoints | `GET /products` |
| Pantallas | `/products` |
| Diagrama | [D-04 Consulta](../diagramas/D-04-consulta.svg) |
| Estado | Implementado |

![D-04 Consulta](../diagramas/D-04-consulta.svg)

## Objetivo
El usuario ve todos los productos del catálogo en una tabla, con las acciones que le permite su rol.

## Precondiciones
- El usuario inició sesión (CU-02).

## Disparador
El usuario entra a `/products`: después del login o desde el menú.

## Flujo principal

| # | Quién | Acción |
|---|---|---|
| 1 | Usuario | Entra a `/products`. |
| 2 | Front | Verifica que haya sesión (`GET /auth/me` con la cookie); si no, redirige a `/login`. |
| 3 | Front | Envía `GET /products` con la cookie de sesión (`credentials: 'include'`). |
| 4 | API | Valida el secreto y el token. Cualquier rol (admin o manager) puede consultar. |
| 5 | API | Consulta los productos con su subcategoría y categoría, ordenados por `id`. |
| 6 | API | Responde `200 OK` con la lista; fechas en `YYYY-MM-DDTHH:mm:ssZ`. |
| 7 | Front | Muestra la tabla: UpcDescription, UpcCode, Categoría, SubCategoría, fecha de alta y fecha de modificación. |
| 8 | Front | Muestra las acciones según el rol: el manager solo ve «Ver detalle»; el admin además ve «Nuevo producto», «Editar» y «Eliminar». |

## Flujos alternos
- **A1 (paso 7).** El catálogo está vacío → «No hay productos. Ejecuta la carga inicial (`pnpm load`)».
- **A2 (paso 8).** El usuario pulsa «Ver detalle» → CU-05.
- **A3 (paso 8, solo admin).** «Nuevo producto» → CU-06; «Editar» → CU-07; «Eliminar» → CU-08.

## Excepciones

| ID | Paso | Condición | Respuesta de la API | Comportamiento del front |
|---|---|---|---|---|
| E1 | 4 | Sin token, token inválido o expirado, o secreto incorrecto | `401 Unauthorized` | Cierra la sesión y va a `/login` (CU-03 A1) |
| E2 | 3–6 | Error inesperado o API caída | `500` con `requestId` (o sin respuesta) | Mensaje con el `requestId` y botón «Reintentar» |

## Reglas de negocio

| ID | Regla | Fuente |
|---|---|---|
| RN-01 | Se devuelven todos los productos, sin paginación | HU-02 CA1; [API-07](../../observaciones/02-contrato-api.md) |
| RN-02 | Admin y manager usan el mismo endpoint | HU-04 notas |
| RN-03 | Ocultar botones es solo para la interfaz: la API rechaza las escrituras del manager con 403 | HU-04 DoD; [API-08](../../observaciones/02-contrato-api.md) |
| RN-04 | Las fechas se muestran tal como las devuelve la API: UTC en ISO 8601 | PDF §4; HU-02 DoD; [API-02](../../observaciones/02-contrato-api.md) |
| RN-05 | Un producto sin descripción se muestra como «(sin descripción)» | [CSV-13](../../observaciones/03-datos-csv.md) |
| RN-06 | La categoría y la subcategoría se muestran como «Código – Nombre» si hay nombre; si no, solo el código | [DB-02](../../observaciones/04-modelo-datos.md) |

## Datos

**Respuesta** (`200 OK`, resumida)

```json
[
  {
    "id": 1,
    "upcCode": "795106933306",
    "upcDescription": "Bebida Energizante Sin Azúcar 473ml Pack 6",
    "categoryCode": "BEB",
    "subCategoryCode": "BEB-ENE",
    "dateAdded": "2025-11-26T17:03:38Z",
    "updatedDate": "2025-11-30T17:03:38Z",
    "addedBy": "dhernandez",
    "modifiedBy": "kmartinez"
  }
]
```

## Postcondiciones
- **Éxito:** el usuario ve el catálogo completo con las acciones de su rol.
- **Fallo:** el usuario ve un mensaje de error o vuelve a `/login`.

## Criterios de aceptación cubiertos

| HU · CA | Paso o excepción | Prueba sugerida |
|---|---|---|
| HU-02 CA1 | Pasos 5–7 | API: `GET /products` devuelve tantos productos como cargó CU-01 (109 con el CSV entregado) |
| HU-04 CA1 | Pasos 4–7 | API: el mismo `GET /products` con token de manager → 200 |
| HU-04 CA3 | Paso 8 | Front: con rol manager no existen los botones de crear, editar ni eliminar |
| HU-03 CA3 | E1 | API: sin sesión → 401 |
| RN-04 | Paso 6 | API: las fechas cumplen `^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$` |

## Trazabilidad
- **Observaciones:** [API-02, API-07, API-08](../../observaciones/02-contrato-api.md), [CSV-13](../../observaciones/03-datos-csv.md), [DB-02](../../observaciones/04-modelo-datos.md).
- **ADR:** [ADR-11](../../ADR.md) (contrato), ADR-12 (front).

## Preguntas abiertas
Ninguna. Decidido el 2026-12-01 (API-07): `GET /products` devuelve todo el catálogo, sin paginación; el front busca en el navegador por descripción, UPC, categoría o subcategoría.

## Historial

| Fecha | Cambio |
|---|---|
| 2026-12-01 | Creación |
