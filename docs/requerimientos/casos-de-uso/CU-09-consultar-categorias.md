# CU-09 · Consultar categorías y subcategorías

| Campo | Valor |
|---|---|
| Actor principal | — (lo incluyen CU-06 y CU-07; puede llamarlo cualquier usuario autenticado) |
| Otros participantes | Front (Next.js) · API (NestJS) · BD (PostgreSQL) |
| Prioridad | Obligatorio (consulta de solo lectura) · Extra HU-E3 (selección dependiente) |
| Historias | HU-02 CA6 · HU-E3 · HU-01 CA1 (parcial) · HU-03 CA3 |
| Endpoints | `GET /categories` · `GET /categories/:categoryCode/subcategories` |
| Pantallas | Formulario de producto (`/products/new`, `/products/[id]/edit`) |
| Diagrama | [D-05 Registrar y editar producto](../diagramas/D-05-registrar-editar-producto.svg) (primera fila) |
| Estado | Implementado |

## Objetivo
Llenar los selects del formulario con las categorías existentes y, al elegir una, con sus subcategorías, para evitar errores de clasificación.

## Precondiciones
- El usuario inició sesión (CU-02).
- La carga inicial (CU-01) creó categorías y subcategorías.

## Disparador
Se abre el formulario de registro (CU-06) o de edición (CU-07).

## Flujo principal

| # | Quién | Acción |
|---|---|---|
| 1 | Front | Envía `GET /categories` con la cookie de sesión (`credentials: 'include'`). |
| 2 | API | Valida el secreto y el token (cualquier rol). |
| 3 | API | Consulta las categorías ordenadas por código y responde `200 OK`. |
| 4 | Front | Llena el select de categorías. El de subcategorías queda deshabilitado. |
| 5 | Usuario | Elige una categoría. |
| 6 | Front | Limpia la subcategoría elegida y envía `GET /categories/:categoryCode/subcategories`. |
| 7 | API | Normaliza el código a mayúsculas y verifica que la categoría exista. |
| 8 | API | Consulta sus subcategorías ordenadas por código y responde `200 OK`. |
| 9 | Front | Llena y habilita el select de subcategorías. |

## Flujos alternos
- **A1 (paso 5).** El usuario cambia de categoría → se repiten los pasos 6 a 9 y la subcategoría anterior se descarta (HU-E3).
- **A2 (edición, CU-07).** El front ejecuta los pasos 6 a 9 con la categoría actual del producto y preselecciona su subcategoría.

## Excepciones

| ID | Paso | Condición | Respuesta de la API | Comportamiento del front |
|---|---|---|---|---|
| E1 | 2 | Sin token, token inválido o secreto incorrecto | `401 Unauthorized` | Cierra la sesión y va a `/login` |
| E2 | 7 | La categoría no existe | `404 Not Found` con «La categoría XYZ no existe» | No debería ocurrir desde el formulario; muestra el error |
| E3 | 1–8 | Error inesperado o API caída | `500` con `requestId` | Deshabilita «Guardar» y muestra «No se pudieron cargar las categorías» con «Reintentar» |

## Reglas de negocio

| ID | Regla | Fuente |
|---|---|---|
| RN-01 | Categorías y subcategorías son de solo lectura: no hay endpoints para crearlas, editarlas ni eliminarlas | PDF §6 (fuera del alcance) |
| RN-02 | El formulario solo ofrece subcategorías de la categoría elegida | HU-02 CA6; HU-E3 |
| RN-03 | Los nombres son opcionales; si no hay nombre, se muestra el código | [DB-02](../../observaciones/04-modelo-datos.md) |
| RN-04 | Los códigos se comparan en mayúsculas | [CSV-10](../../observaciones/03-datos-csv.md) |
| RN-05 | El filtro del front es una ayuda: la API vuelve a validar la pertenencia al guardar (CU-06 E5, CU-07 E6) | [DB-03](../../observaciones/04-modelo-datos.md) |

## Datos

**`GET /categories`** (`200 OK`)

```json
[
  { "code": "BEB", "name": "Bebidas" },
  { "code": "LAC", "name": "Lácteos" },
  { "code": "LIM", "name": "Limpieza" },
  { "code": "PAN", "name": "Panadería" },
  { "code": "SNK", "name": "Snacks" }
]
```

Los nombres dependen de la decisión de DB-02; sin diccionario, `name` es `null`.

**`GET /categories/BEB/subcategories`** (`200 OK`)

```json
[
  { "code": "BEB-AGU", "name": null, "categoryCode": "BEB" },
  { "code": "BEB-ENE", "name": null, "categoryCode": "BEB" },
  { "code": "BEB-GAS", "name": null, "categoryCode": "BEB" },
  { "code": "BEB-JUG", "name": null, "categoryCode": "BEB" }
]
```

## Postcondiciones
- **Éxito:** el formulario tiene categorías y subcategorías válidas para elegir.
- **Fallo:** el formulario no permite guardar hasta que se carguen.

## Criterios de aceptación cubiertos

| HU · CA | Paso o excepción | Prueba sugerida |
|---|---|---|
| HU-02 CA6 | Pasos 1–9 | API: `GET /categories` devuelve 5 categorías; `GET /categories/BEB/subcategories` solo trae códigos `BEB-*` |
| HU-E3 | Paso 6, A1 | Front: al cambiar de categoría, la subcategoría queda vacía y la lista cambia |
| HU-01 CA1 | Pasos 6–8 | API: desde una categoría se obtienen sus subcategorías |
| HU-03 CA3 | E1 | API: sin sesión → 401 |
| E2 | E2 | API: `GET /categories/XYZ/subcategories` → 404 |

## Trazabilidad
- **Observaciones:** [DB-02, DB-03](../../observaciones/04-modelo-datos.md), [CSV-10](../../observaciones/03-datos-csv.md).
- **ADR:** [ADR-10](../../ADR.md), ADR-11, ADR-12.

## Preguntas abiertas
Ninguna. HU-01 CA1 también pide que desde una subcategoría se conozcan todos sus productos. La relación existe en la base y se cubre así: en la API, `GET /products` devuelve el `subCategoryCode` de cada producto; en el front, buscar el código de la subcategoría (por ejemplo `BEB-GAS`) en el listado muestra todos sus productos. Un filtro en la API (`GET /products?subCategoryCode=`) queda como mejora.

## Historial

| Fecha | Cambio |
|---|---|
| 2026-12-01 | Creación |
