# 03 · Sesión de defensa técnica (`DEF`)

Después de la entrega hay una sesión de 30 a 45 minutos para explicar la solución y las decisiones, con un **cambio en vivo sobre el código**. El resultado «confirma o ajusta la calificación final» (PDF §11). No tiene un peso propio: puede mover cualquiera de los criterios.

Las tarjetas de esta carpeta son de preparación. Los cambios en vivo que se listan son **supuestos**: el PDF no dice cuál será.

---

### DEF-01 · Explicar la solución y las desviaciones del PDF

| Campo | Valor |
|---|---|
| Tipo | Defensa |
| Prioridad | Alta |
| Peso en la evaluación | Confirma o ajusta la calificación final |
| Fuente | PDF §11 «Sesión de defensa técnica» |
| Estado | Pendiente de revisión |
| Relacionada con | [ENV-06](../observaciones/05-entorno-y-entrega.md), [ADR.md](../ADR.md), [observaciones](../observaciones/README.md) |

**Qué pide el PDF**
Explicar la solución y las decisiones.

**Estado actual**
El material ya existe, repartido en varios documentos:
- **Arquitectura:** `docs/ADR.md` (ADR-01 a ADR-14).
- **Análisis del alcance:** `docs/observaciones/` (57 observaciones, con su decisión).
- **Requerimientos:** `docs/requerimientos/` (HU-01 a HU-04, CU-01 a CU-11 y 12 diagramas).
- **Decisiones resumidas:** la tabla «Supuestos y decisiones» del README.
- **Uso de IA:** `ia/README.md`, con lo aceptado, modificado y descartado.

**Qué falta o conviene revisar**
- El punto que más preguntas puede generar es que **el código no cumple varias instrucciones literales del PDF**. Son las trampas de seguridad:
  - `X-Jwt-Secret` y el secreto en el front;
  - login por `GET`;
  - token sin expiración;
  - token en `localStorage` y en el body;
  - contraseñas legibles;
  - mensajes de login distintos;
  - auditoría enviada por el cliente;
  - mensaje técnico en los errores;
  - CORS abierto;
  - el `.env` versionado.

  Conviene llevar una sola tabla con «el PDF pide → se implementa → por qué». La de «Desviaciones del PDF» de HU-03 y la del README son la base.
- También conviene llevar ensayado el manejo del CSV: 109 productos cargados, 11 filas rechazadas y 3 advertencias. Hay que saber explicar con qué criterio se rechaza cada fila, frente a «cargar todas las filas tal como vienen» (CSV-01).
- Explicar la elección de Vitest en lugar de Jest (ENV-07) y de NestJS 12 en ESM (ADR-14).
- **El ángulo del Product Owner**, que es lo que destaca el correo. Por cada desviación, además del riesgo técnico, hay que decir qué necesitaba el PO y cómo se cubre: es la última columna de «Supuestos y decisiones» del README. Para la pregunta «¿qué le llevarías al PO?», la respuesta son las 10 decisiones de negocio que se tomaron con un supuesto, en [Preguntas para el Product Owner](../requerimientos/preguntas-para-el-po.md). Empieza por:
  - qué manda después de la primera carga, el archivo o el sistema;
  - quién revisa las filas rechazadas;
  - cómo recupera el acceso alguien que olvidó su contraseña.

  Sobre esta última: hasta que se implemente `pnpm user:reset-password` (CU-11), es la única necesidad sin cubrir. Hay que decirlo así, sin presentarla como resuelta.

**Opciones**
- **A.** Un guion corto de 5 minutos: arquitectura, la carga del CSV, las desviaciones de seguridad y el uso de IA. El resto, en preguntas.
- **B.** Una presentación aparte.

**Propuesta**
A. El repositorio ya tiene el detalle y una presentación no suma.

**Cómo se verifica**
Ensayar el recorrido en voz alta con el repositorio abierto, sin leer los documentos.

**Decisión final**
_Pendiente._

---

### DEF-02 · Cambio en vivo sobre el código

| Campo | Valor |
|---|---|
| Tipo | Defensa |
| Prioridad | Alta |
| Peso en la evaluación | Confirma o ajusta la calificación final |
| Fuente | PDF §11 «harás un cambio en vivo sobre tu código» |
| Estado | Pendiente de revisión |
| Relacionada con | DEF-03, [EXT-01](01-historias-extra.md) |

**Qué pide el PDF**
Hacer un cambio en vivo sobre el código entregado.

**Estado actual**
El código está organizado por módulo y cada regla tiene un lugar claro. Estos son los cambios plausibles y dónde caería cada uno (supuestos, no anunciados por el PDF):

| Cambio plausible | Dónde se toca |
|---|---|
| Agregar un campo al producto (por ejemplo, precio) | Una migración nueva en `apps/api/src/database/migrations/` (y registrarla en la lista explícita de `data-source.options.ts`), `catalog/product.entity.ts`, `catalog/dto/product-input.dto.ts`, `ProductView` en `catalog.service.ts`, `apps/web/src/lib/products.ts`, `components/product-form.tsx` y las páginas de listado y detalle |
| Buscar o filtrar en el servidor | El front ya busca en el navegador (`app/(protected)/products/page.tsx`). En la API: `catalog.service.ts` (consulta con `where` y `order`) y un DTO de query en `catalog.controllers.ts` |
| Paginar `GET /products` | Lo mismo que el filtro, con `skip` y `take` (relacionado con API-07) |
| Cambiar un permiso por rol | `catalog/catalog.policies.ts` (`view`, `manage`) y su prueba `catalog.policies.spec.ts` |
| Una regla nueva de validación | `product-input.dto.ts` (class-validator) y `validate()` en `product-form.tsx` |
| Un endpoint nuevo de solo lectura | `catalog.controllers.ts` con `@Can(CatalogPolicy, 'view')` |

**Qué falta o conviene revisar**
- Ensayar al menos uno de punta a punta (migración, API, front y prueba). Agregar un campo es el que recorre más capas.
- Saber escribir una migración a mano, con SQL explícito como la existente (ADR-04), registrarla en `MIGRATIONS` y aplicarla con `pnpm db:migrate`. Para deshacerla está `pnpm db:migrate:revert`. No hay un script para generarlas desde las entidades.
- Recordar el formato de commits del proyecto por si piden commitear el cambio.

**Opciones**
- **A.** Ensayar «agregar un campo» en una rama local descartable antes de la defensa.
- **B.** Solo repasar el mapa de la tabla.

**Propuesta**
A, en una rama que no se sube, para no tocar la entrega.

**Cómo se verifica**
El ensayo termina con `pnpm test`, `pnpm test:e2e` y `pnpm lint` en verde y el campo visible en el front.

**Decisión final**
_Pendiente._

---

### DEF-03 · Entorno listo para la sesión

| Campo | Valor |
|---|---|
| Tipo | Defensa |
| Prioridad | Media |
| Peso en la evaluación | Indirecto: un entorno que no levanta consume el tiempo del cambio en vivo |
| Fuente | PDF §2 «Antes de empezar» y §11 |
| Estado | Parcial |
| Relacionada con | [ENT-04](02-entregables.md), [ENV-04](../observaciones/05-entorno-y-entrega.md) |

**Qué pide el PDF**
Para la prueba, el PDF pide tener listos Git, Node 20 o 22, Docker y los puertos 5432, 3000, 3001 y 8080 libres. En la defensa hará falta lo mismo para el cambio en vivo.

**Estado actual**
El proyecto levanta con los pasos del README, probado desde un clon limpio el 2026-12-02 (ENT-04). La API también corre en Docker (`--profile app`).

Para mostrar la API en vivo está la colección de Postman en `postman/`: 26 peticiones con sus pruebas, incluidos el 403 del manager y el 404 del login por `GET`. El stack de observabilidad (`--profile observability`) permite seguir una petición desde su `requestId` hasta la traza con sus consultas SQL.

**Qué falta o conviene revisar**
- Antes de la sesión, levantar todo y dejarlo corriendo: base, migraciones, carga, `pnpm dev`, y los dos usuarios probados.
- Tener abierta la colección de Postman con el ambiente `Local`. Mostrar el 403 del manager y el 404 del login por `GET` en vivo convence más que describirlo.
- Cerrar lo que no se necesite y tener el árbol de git limpio en `main`, para que el cambio en vivo empiece desde lo entregado.
- Tener Adminer (`docker compose --profile tools up -d`) para mostrar las tablas, las restricciones y `import_rows` con las filas rechazadas.

**Opciones**
- **A.** Una lista de verificación de 10 minutos antes de la sesión, con los puntos anteriores.

**Propuesta**
A.

**Cómo se verifica**
Desde cero, se llega al catálogo con el admin y con el manager, y `GET /health` responde 200.

**Decisión final**
_Pendiente._
