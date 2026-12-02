# 01 · Historias extra (`EXT`)

El PDF (§8) define tres historias extra, HU-E1 a HU-E3, en un orden sugerido. Dan puntos adicionales **solo si lo obligatorio está completo** y valen en conjunto el 10 % de la evaluación (§11). Ninguna tiene todavía una ficha en [`requerimientos/historias/`](../requerimientos/historias/); HU-E2 está cubierta por [CU-10](../requerimientos/casos-de-uso/CU-10-verificar-salud.md).

---

### EXT-01 · HU-E1 Pruebas automatizadas

| Campo | Valor |
|---|---|
| Tipo | Historia extra |
| Prioridad | Media |
| Peso en la evaluación | Extras (10 %), repartido entre HU-E1 a HU-E3 |
| Fuente | PDF §8, HU-E1 |
| Estado | Cumplida |
| Relacionada con | [ENV-07](../observaciones/05-entorno-y-entrega.md), [ADR-13](../ADR.md), ADR-14 |

**Qué pide el PDF**
«Como dueño del producto, quiero pruebas unitarias de las reglas de negocio de productos y de la autenticación». Criterios:
- Pruebas con **Jest**, ejecutables con un comando documentado.
- Cubren al menos **campos obligatorios, UPC único, login y permisos por rol**.

**Estado actual** (verificado el 2026-12-01)
- `pnpm test` corre **46 pruebas unitarias en 7 archivos, todas en verde** (Vitest 4.1.12, 1,6 s). `pnpm test:e2e` corre 14 pruebas de punta a punta contra la API real. Los dos comandos están en la sección «Pruebas» del README.
- Jest se reemplazó por Vitest: es el runner que genera NestJS 12 en ESM. La desviación está decidida en ENV-07, en ADR-13 y en la tabla «Supuestos y decisiones» del README.
- Cobertura de los cuatro temas que exige el criterio:

| Tema del PDF | Unitaria | e2e |
|---|---|---|
| Login | `auth/auth.service.spec.ts`: emite el token con usuario y rol; mismo mensaje para usuario inexistente y contraseña incorrecta | `catalog.e2e-spec.ts`: cookie httpOnly, mensaje único, sin login por `GET`, 401 sin sesión, logout |
| Permisos por rol | `catalog/catalog.policies.spec.ts`: los dos roles leen, solo el admin escribe, un invitado no hace nada | 403 en todas las escrituras del manager, sin cambios en el catálogo |
| Campos obligatorios | **No hay** | `requires upcCode, categoryCode and subCategoryCode (CA4)` |
| UPC único | **No hay** (solo la unicidad dentro del CSV, en `classify-rows.spec.ts`) | `rejects a UPC that already exists with 409 (CA5)` |

**Qué falta o conviene revisar**
- La historia dice «pruebas **unitarias**». Los campos obligatorios y el UPC único solo están cubiertos por pruebas e2e, que además necesitan la base levantada. Un evaluador que corra solo `pnpm test` no ve esas dos reglas probadas.
- El front no tiene pruebas. El PDF no las pide, así que no es una brecha.
- `pnpm test:cov` existe (`@vitest/coverage-v8` instalado), pero el README no lo menciona.

**Opciones**
- **A.** Dejarlo como está: las cuatro reglas están probadas, dos de ellas solo en e2e.
- **B.** Agregar dos archivos de pruebas unitarias, sin base de datos:
  - `catalog/dto/product-input.dto.spec.ts`: pasa `ProductInputDto` por `createValidationPipe()` y comprueba el 400 con un mensaje por campo cuando faltan `upcCode`, `categoryCode` o `subCategoryCode`, y cuando llega un campo de auditoría.
  - `common/all-exceptions.filter.spec.ts`: un `QueryFailedError` con código `23505` y la restricción `uq_products_upc_code` se traduce a 409 «El código UPC ya existe».
- **C.** B, y además nombrar `pnpm test:cov` en el README.

**Propuesta**
C. Son dos archivos pequeños sobre código que ya existe (el pipe y el filtro), sin cambios de producción, y cierran la lectura literal del criterio.

**Cómo se verifica**
`pnpm test`: 62 pruebas unitarias en 9 archivos, en verde. `pnpm test:cov`: 91 % de líneas cubiertas.

El 2026-12-02, con `main` en `cb8c74f`, desde un clon limpio: `pnpm test` da 87 pruebas en 14 archivos y `pnpm test:e2e`, 19, todas en verde.

**Decisión final**
Opción C (2026-12-01). Se agregaron, en la rama `test/unit-product-rules`:
- `catalog/dto/product-input.dto.spec.ts` (10 pruebas): obligatorios con un mensaje por campo, campos en blanco, UPC de 11 o 13 dígitos, con letras o en notación científica, y auditoría o `token` enviados por el cliente;
- `common/all-exceptions.filter.spec.ts` (6 pruebas): 409 «El código UPC ya existe», 409 genérico, 400 por llave foránea o `CHECK`, 403 traducido y 500 sin detalle técnico.

El README nombra las cuatro reglas de HU-E1 con su archivo de prueba, el nuevo conteo y `pnpm test:cov`, que ahora también existe en la raíz.

---

### EXT-02 · HU-E2 Monitoreo de salud

| Campo | Valor |
|---|---|
| Tipo | Historia extra |
| Prioridad | Baja |
| Peso en la evaluación | Extras (10 %) |
| Fuente | PDF §8, HU-E2 |
| Estado | Cumplida |
| Relacionada con | [ENV-08](../observaciones/05-entorno-y-entrega.md), [CU-10](../requerimientos/casos-de-uso/CU-10-verificar-salud.md), [ADR-08](../ADR.md) |

**Qué pide el PDF**
«Como operador del sistema, quiero un endpoint que indique el estado de la API y de la base de datos». Criterios:
- Endpoint `/health` que reporta el estado de la API y de la conexión a la base.
- Usado como healthcheck en el `docker-compose`.

**Estado actual** (verificado el 2026-12-01)
- `apps/api/src/health/`: dos sondas públicas con `@nestjs/terminus` (ADR-08). `GET /health/live` revisa el heap del proceso. `GET /health/ready`, y `GET /health`, que es lo que pide HU-E2, revisan PostgreSQL (1,5 s) y, con la telemetría encendida, el collector. Responden `{ status, checks }` con `UP` o `DEGRADED` (200) y `DOWN` (503). El detalle completo está en [CU-10](../requerimientos/casos-de-uso/CU-10-verificar-salud.md).
- `docker-compose.yml`: el servicio `api` (perfil `app`) usa `wget` contra `/health/live` como healthcheck (`interval` 10 s, `start_period` 20 s), y `autoheal` reinicia la API si queda `unhealthy`. La imagen sale de `apps/api/Dockerfile` (`node:22-alpine`).
- La prueba e2e `health (HU-E2)` comprueba la respuesta sin sesión. El README tiene la sección «Salud y Docker (HU-E2)».

**Qué falta o conviene revisar**
- El servicio está en un perfil: `docker compose up -d` (el comando del PDF) solo levanta la base. Quien no lea el README no verá el healthcheck de la API. El README ya lo explica.
- El front no está en el compose. HU-E2 no lo pide.
- La última verificación con `docker compose --profile app up -d --build` fue después del PR #7. Si cambia algo de la API antes de entregar, conviene repetirla.

**Opciones**
- **A.** Dejarlo como está.
- **B.** Sacar el servicio `api` del perfil para que `docker compose up -d` lo levante siempre. Choca con `pnpm dev`, que también usa el puerto 3000.

**Propuesta**
A. Cumple los dos criterios, y el perfil evita el choque de puertos en desarrollo, que es el flujo principal del README.

**Cómo se verifica**
```powershell
docker compose --profile app up -d --build
```
```powershell
docker compose ps
```
`prueba-upc-api` debe aparecer como `(healthy)`, y `curl.exe http://localhost:3000/health` debe responder `{"status":"ok","info":{"database":{"status":"up"}},...}`.

**Decisión final**
_Pendiente._

---

### EXT-03 · HU-E3 Selección dependiente Categoría → SubCategoría

| Campo | Valor |
|---|---|
| Tipo | Historia extra |
| Prioridad | Baja |
| Peso en la evaluación | Extras (10 %) |
| Fuente | PDF §8, HU-E3; relacionada con HU-02 CA6 |
| Estado | Cumplida (sin verificación visual registrada) |
| Relacionada con | HU-02 CA6, [CU-06](../requerimientos/casos-de-uso/CU-06-registrar-producto.md), [CU-07](../requerimientos/casos-de-uso/CU-07-editar-producto.md), [CU-09](../requerimientos/casos-de-uso/CU-09-consultar-categorias.md) |

**Qué pide el PDF**
«Como administrador del catálogo, quiero que al elegir una Categoría solo se muestren sus SubCategorías». Criterio: al cambiar la categoría **se recargan las subcategorías y se limpia la selección anterior**.

**Estado actual** (verificado en el código el 2026-12-01)
`apps/web/src/components/product-form.tsx`:
- Un efecto depende de `values.categoryCode` y llama a `GET /categories/:code/subcategories`. Una bandera `active` descarta la respuesta si la categoría cambió mientras tanto.
- `change('categoryCode', …)` vacía `subCategoryCode` y la lista de subcategorías en el mismo paso.
- Sin categoría, la lista de subcategorías está deshabilitada y dice «Primero elige una categoría».
- En la edición, el efecto carga las subcategorías de la categoría actual del producto.
- La API responde 400 en el campo si la subcategoría no pertenece a la categoría (`catalog.service.ts`, `resolveSubcategory`).

**Qué falta o conviene revisar**
- No hay prueba automatizada (el front no tiene pruebas) ni una verificación visual registrada en esta revisión.
- Caso a probar en el navegador: en la edición, cambiar la categoría y volver a la original. La subcategoría queda vacía y hay que elegirla de nuevo; es lo que pide el criterio, pero conviene confirmarlo antes de la defensa.

**Opciones**
- **A.** Verificarlo en el navegador antes de entregar y dejar constancia en `docs/revision-del-diseno.md`.
- **B.** A, más una prueba de componente en el front (Vitest y Testing Library). Exige montar la infraestructura de pruebas del front.

**Propuesta**
A. B cuesta más de lo que suma con el tiempo que queda.

**Cómo se verifica**
Con la sesión del admin, en `/products/new`:
1. Elegir una categoría y una subcategoría.
2. Cambiar la categoría: la subcategoría vuelve a «Elige una subcategoría» y la lista solo trae las de la categoría nueva.
3. Repetirlo en `/products/[id]/edit`.

**Decisión final**
_Pendiente._
