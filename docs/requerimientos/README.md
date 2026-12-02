# Requerimientos · Historias y casos de uso

Especificación funcional del **Catálogo de Productos UPC** en dos niveles: las **historias de usuario** del PDF (qué se pide y cómo se acepta) y los **casos de uso** (cómo se comporta el sistema, paso a paso). Complementa a [`observaciones/`](../observaciones/README.md) (qué problemas tiene el enunciado) y a [`ADR.md`](../ADR.md) (cómo se resuelven técnicamente).

## Cómo se usa esta carpeta

- Cada historia obligatoria tiene una ficha en [`historias/`](historias/) que sigue la [plantilla de historia](_plantilla-historia.md): criterios de aceptación en Gherkin, desviaciones del PDF, Definition of Done y escenarios de prueba.
- Cada caso de uso tiene un archivo en [`casos-de-uso/`](casos-de-uso/) que sigue la [plantilla de caso de uso](_plantilla-caso-de-uso.md).
- Los flujos se dibujan en Excalidraw y se guardan en [`diagramas/`](diagramas/): el `.excalidraw` (editable) y el `.svg` (el que se ve en GitHub).
- **El Markdown manda.** El diagrama ilustra el texto; si alguna vez no coinciden, vale el Markdown y el diagrama se corrige.
- Cómo regenerar los SVG: [`diagramas/herramientas/README.md`](diagramas/herramientas/README.md).

## Actores

| Actor | Descripción | Permisos |
|---|---|---|
| Manager | Usuario de gerencia que revisa el catálogo | Iniciar y cerrar sesión, listar y ver detalle (solo `GET`) |
| Administrador | Administra el catálogo. **Hereda** todo lo del Manager | Lo del Manager + registrar, editar y eliminar |
| Operador / Evaluador | Quien instala y levanta el sistema | Ejecutar la carga inicial y revisar la salud (`/health/live`, `/health/ready`) |
| Soporte | Atiende olvidos de contraseña | Fuera de alcance (ver [SEC-04](../observaciones/01-seguridad.md)) |

![D-00 Casos de uso](diagramas/D-00-casos-de-uso.svg)

## Historias de usuario

| HU | Historia | Prioridad | Diagrama principal | Casos de uso | Desviaciones del PDF |
|---|---|---|---|---|---|
| [HU-01](historias/HU-01-estructura-y-carga.md) | Estructura del catálogo y carga inicial | Obligatoria | [D-08 Modelo de datos](diagramas/D-08-modelo-de-datos.svg) | CU-01, CU-09 | Staging en vez de cargar todo al catálogo; UPC `char(12)`; contraseñas con hash |
| [HU-02](historias/HU-02-gestion-de-productos.md) | Gestión de productos (CRUD) | Obligatoria | [D-09 Mapa de pantallas](diagramas/D-09-mapa-de-pantallas.svg) | CU-04 a CU-09 | Auditoría del servidor (la del cliente se rechaza); `DELETE`; error 500 con `requestId`; sin descarga del catálogo para validar el UPC |
| [HU-03](historias/HU-03-autenticacion.md) | Autenticación | Obligatoria | [D-10 Petición protegida](diagramas/D-10-peticion-protegida.svg) | CU-02, CU-03 | Sesión en cookie httpOnly; solo `POST /auth/login`; sin `X-Jwt-Secret`; mensaje único; token con expiración; CORS restringido |
| [HU-04](historias/HU-04-consulta-manager.md) | Consulta de productos (rol manager) | Obligatoria | [D-11 Recorrido del manager](diagramas/D-11-recorrido-manager.svg) | CU-02, CU-04, CU-05 | Ninguna (agrega: el manager que abre a mano una ruta de escritura vuelve a `/products`) |

Los extras no tienen ficha propia: HU-E1 son las columnas "Prueba sugerida" de los casos de uso, HU-E2 es [CU-10](casos-de-uso/CU-10-verificar-salud.md) y HU-E3 está en [CU-09](casos-de-uso/CU-09-consultar-categorias.md).

## Preguntas para el Product Owner

Las historias las escribió un Product Owner sin perfil técnico. Las decisiones de negocio que el pedido no resolvía, y que se tomaron con un supuesto, están en [Preguntas para el Product Owner](preguntas-para-el-po.md), en lenguaje de negocio y con lo que cambiaría según la respuesta.

## Catálogo de casos de uso

| ID | Caso de uso | Actor | Prioridad | Endpoints | Diagrama | Estado |
|---|---|---|---|---|---|---|
| [CU-01](casos-de-uso/CU-01-carga-inicial.md) | Ejecutar la carga inicial | Operador | Obligatorio | `pnpm load` · `POST /load` | [D-02](diagramas/D-02-carga-inicial.svg) | Implementado |
| [CU-02](casos-de-uso/CU-02-iniciar-sesion.md) | Iniciar sesión | Manager, Admin | Obligatorio | `POST /auth/login` · `GET /auth/me` | [D-03](diagramas/D-03-sesion.svg) | Implementado |
| [CU-03](casos-de-uso/CU-03-cerrar-sesion.md) | Cerrar sesión | Manager, Admin | Obligatorio | `POST /auth/logout` | [D-03](diagramas/D-03-sesion.svg) | Implementado |
| [CU-04](casos-de-uso/CU-04-listar-productos.md) | Listar productos | Manager, Admin | Obligatorio | `GET /products` | [D-04](diagramas/D-04-consulta.svg) | Implementado |
| [CU-05](casos-de-uso/CU-05-ver-detalle-producto.md) | Ver detalle de un producto | Manager, Admin | Obligatorio | `GET /products/:id` | [D-04](diagramas/D-04-consulta.svg) | Implementado |
| [CU-06](casos-de-uso/CU-06-registrar-producto.md) | Registrar producto | Admin | Obligatorio | `POST /products` | [D-05](diagramas/D-05-registrar-editar-producto.svg) | Implementado |
| [CU-07](casos-de-uso/CU-07-editar-producto.md) | Editar producto | Admin | Obligatorio | `GET /products/:id` · `PUT /products/:id` | [D-05](diagramas/D-05-registrar-editar-producto.svg) | Implementado |
| [CU-08](casos-de-uso/CU-08-eliminar-producto.md) | Eliminar producto | Admin | Obligatorio | `DELETE /products/:id` | [D-06](diagramas/D-06-eliminar-producto.svg) | Implementado |
| [CU-09](casos-de-uso/CU-09-consultar-categorias.md) | Consultar categorías y subcategorías | (lo usan CU-06 y CU-07) | Obligatorio + HU-E3 | `GET /categories` · `GET /categories/:code/subcategories` | [D-05](diagramas/D-05-registrar-editar-producto.svg) | Implementado |
| [CU-10](casos-de-uso/CU-10-verificar-salud.md) | Verificar la salud del sistema | Operador | Extra (HU-E2) | `GET /health/live` · `GET /health/ready` · `GET /health` | [D-07](diagramas/D-07-salud.svg) | Implementado |
| [CU-11](casos-de-uso/CU-11-restablecer-contrasena.md) | Restablecer contraseña | Soporte | Fuera de alcance | (propuesto: comando CLI) | — | Borrador |

## Diagramas

| ID | Contenido | Casos de uso | Estado |
|---|---|---|---|
| [D-00](diagramas/D-00-casos-de-uso.svg) | Diagrama de casos de uso (UML) | Todos | Vigente |
| [D-01](diagramas/D-01-contexto.svg) | Contexto del sistema: Navegador, Next.js, NestJS, PostgreSQL, CLI de carga y observabilidad opcional | — | Vigente |
| [D-02](diagramas/D-02-carga-inicial.svg) | Carga inicial | CU-01 | Vigente |
| [D-03](diagramas/D-03-sesion.svg) | Sesión: inicio y cierre, con la revocación del token | CU-02, CU-03 | Vigente |
| [D-04](diagramas/D-04-consulta.svg) | Consulta | CU-04, CU-05 | Vigente |
| [D-05](diagramas/D-05-registrar-editar-producto.svg) | Registrar y editar producto | CU-06, CU-07, CU-09 | Vigente |
| [D-06](diagramas/D-06-eliminar-producto.svg) | Eliminar producto | CU-08 | Vigente |
| [D-07](diagramas/D-07-salud.svg) | Salud (extra): liveness y readiness, con UP, DEGRADED y DOWN | CU-10 | Vigente |
| [D-08](diagramas/D-08-modelo-de-datos.svg) | Modelo de datos: catálogo, staging de la carga, usuarios y tokens revocados | HU-01 · CU-01 | Vigente |
| [D-09](diagramas/D-09-mapa-de-pantallas.svg) | Mapa de pantallas y navegación, con las acciones solo de admin | HU-02 · CU-02 a CU-08 | Vigente |
| [D-10](diagramas/D-10-peticion-protegida.svg) | Cadena de una petición protegida: CORS, sesión (incluida la revocada), rol, datos y su código de error | HU-03, HU-04 · CU-04 a CU-09 | Vigente |
| [D-11](diagramas/D-11-recorrido-manager.svg) | Recorrido del manager: lo que ve, lo que el front evita y el 403 de la API | HU-04 · CU-04 a CU-08 | Vigente |

![D-01 Contexto del sistema](diagramas/D-01-contexto.svg)

D-02 a D-07, D-10 y D-11 son diagramas de **actividad con carriles** (Usuario · Front · API · BD); D-08 es un diagrama entidad-relación y D-09 un mapa de navegación. Convención de colores: blanco = acción, amarillo = decisión, rojo = error (con su código HTTP y lo que hace el front), verde = resultado exitoso.

## Matriz de trazabilidad

Cada criterio de aceptación del PDF y dónde queda especificado (paso, flujo alterno o excepción del caso de uso).

| HU | CA | Resumen | Especificado en |
|---|---|---|---|
| HU-01 | 1 | Desde una categoría se conocen sus subcategorías y productos | CU-01 pasos 7–8; CU-09 pasos 6–8 (productos por subcategoría: `subCategoryCode` en `GET /products` y búsqueda por subcategoría en el listado; ver CU-09) |
| HU-01 | 2 | Un producto pertenece a una sola subcategoría | CU-01 paso 8; CU-06 RN-04 |
| HU-01 | 3 | La carga incluye todas las filas del CSV | CU-01 pasos 4 y 6, RN-01 |
| HU-01 | 4 | Resumen de la carga | CU-01 paso 11 |
| HU-01 | 5 | Ejecutar la carga de nuevo no duplica | CU-01 A2, RN-02 |
| HU-01 | 6 | Existen los usuarios admin y manager | CU-01 paso 9; CU-02 precondición |
| HU-02 | 1 | Tabla con todos los productos | CU-04 pasos 5–7 |
| HU-02 | 2 | Detalle de un producto | CU-05 pasos 5–7 |
| HU-02 | 3 | Id inexistente → 404 | CU-05 E3; CU-07 E5; CU-08 E4 |
| HU-02 | 4 | Obligatorios → 400 (front y API) | CU-06 E1, E4; CU-07 E1, E4 |
| HU-02 | 5 | UPC repetido → 409 en el campo | CU-06 E6; CU-07 E7 |
| HU-02 | 6 | Selects de categoría y subcategoría | CU-09; CU-06 pasos 2–4; CU-07 paso 2 |
| HU-02 | 7 | Auditoría al guardar y confirmación | CU-06 pasos 12–15; CU-07 paso 11 |
| HU-02 | 8 | Confirmación antes de eliminar | CU-08 pasos 2–3, A1 |
| HU-02 | 9 | La sesión autentica las escrituras (sin token en el body, SEC-06) | CU-06 paso 7; CU-07 paso 5; CU-08 paso 4 |
| HU-02 | 10 | Error inesperado con detalle para soporte | Excepción de error inesperado en todos los casos (`requestId`, ADR-06) |
| HU-03 | 1 | Login entrega el JWT HS256 en una cookie httpOnly | CU-02 pasos 3–8 |
| HU-03 | 2 | Credenciales inválidas → 401 con mensaje único | CU-02 E3 |
| HU-03 | 3 | Sin sesión o con una sesión inválida → 401 | CU-04 E1; CU-05 E1; CU-06 E2; CU-07 E2; CU-08 E1; CU-09 E1; CU-03 A1 |
| HU-03 | 4 | Sesión que se mantiene entre recargas (cookie httpOnly en lugar de `localStorage`, SEC-05) | CU-02 pasos 8–9; pasos de envío de CU-04 a CU-09 |
| HU-03 | 5 | Manager intenta escribir → 403 | CU-06 E3; CU-07 E3; CU-08 E2 |
| HU-03 | 6 | Cerrar sesión | CU-03 |
| HU-04 | 1 | Listado para el manager | CU-04 pasos 4–7 |
| HU-04 | 2 | Detalle para el manager | CU-05 pasos 3–6 |
| HU-04 | 3 | El manager no ve crear, editar ni eliminar | CU-04 paso 8; CU-05 paso 8 |
| HU-04 | 4 | Manager → 403 en la API | CU-06 E3; CU-07 E3; CU-08 E2 |
| HU-E1 | — | Pruebas automatizadas | Columna "Prueba sugerida" de cada caso de uso |
| HU-E2 | — | Endpoint `/health` (más `/health/live` y `/health/ready`) | CU-10 |
| HU-E3 | — | Subcategoría dependiente de la categoría | CU-09 paso 6, A1; CU-06 paso 4; CU-07 A1 |

Los 29 criterios de aceptación tienen al menos un caso de uso que los especifica. Los 26 de HU-01 a HU-04 están además reescritos como escenarios Gherkin en la ficha de su historia.
