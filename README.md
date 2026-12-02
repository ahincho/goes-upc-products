# Catálogo de Productos UPC

Aplicación full-stack para administrar un catálogo de productos identificados por código UPC: carga inicial desde CSV a PostgreSQL, API REST con NestJS y front con Next.js.

| Pieza | Tecnología | Puerto |
|---|---|---|
| API | NestJS 12 (ESM), TypeORM, `@nestjs/authentication` y `@nestjs/authorization` | 3000 |
| Front | Next.js 16 (App Router), React 19, Tailwind | 3001 |
| Base de datos | PostgreSQL 16 (el `docker-compose.yml` entregado, extendido) | 5432 |

## Requisitos

- Node.js 22 LTS o superior (ver `.nvmrc`)
- pnpm 12: `corepack enable` lo activa a partir del campo `packageManager` del `package.json`
- Docker con Compose v2
- Puertos libres: 5432 (PostgreSQL), 3000 (API), 3001 (front), 8080 (Adminer, opcional)

## Levantar el proyecto

```bash
corepack enable
pnpm install
pnpm env:init     # crea .env y apps/web/.env desde los .env.example (no pisa los existentes)
pnpm db:up        # PostgreSQL 16; espera a que esté healthy
pnpm db:migrate   # crea las tablas con las migraciones de TypeORM
pnpm load         # carga inicial desde data/productos.csv (se puede repetir sin duplicar)
pnpm dev          # API en http://localhost:3000 y front en http://localhost:3001
```

Abrir http://localhost:3001 e iniciar sesión con una de las cuentas de prueba.

Los archivos `.env` **no se versionan**: el repositorio solo incluye `.env.example` y `apps/web/.env.example`, con valores dummy que sirven tal cual en local. El PDF pide incluir el `.env`; se reemplazó por `pnpm env:init` para no publicar secretos (SEC-12).

## Credenciales de prueba

| Usuario | Contraseña | Rol | Permisos |
|---|---|---|---|
| `admin@prueba.local` | `Admin123!` | admin | Consultar, crear, editar y eliminar |
| `manager@prueba.local` | `Manager123!` | manager | Solo consultar |

Los crea `pnpm load`, con la contraseña guardada como hash bcrypt.

## Ejemplo de login

El header `X-Jwt-Secret` lleva el valor de `JWT_SECRET` del `.env` (el dummy de `.env.example` es el que aparece aquí).

```bash
# Contrato del PDF: GET con las credenciales en la query
curl "http://localhost:3000/auth/login?username=admin@prueba.local&password=Admin123!" \
  -H "X-Jwt-Secret: cambia-este-secreto-de-al-menos-32-bytes"

# El que usa el front: POST con las credenciales en el body
curl -X POST http://localhost:3000/auth/login \
  -H "X-Jwt-Secret: cambia-este-secreto-de-al-menos-32-bytes" \
  -H "Content-Type: application/json" \
  -d '{"username":"admin@prueba.local","password":"Admin123!"}'
# → {"accessToken":"eyJhbGciOiJIUzI1NiIs...","expiresIn":28800}

# Con el token
curl http://localhost:3000/products \
  -H "X-Jwt-Secret: cambia-este-secreto-de-al-menos-32-bytes" \
  -H "Authorization: Bearer <accessToken>"
```

## Endpoints

Todas las rutas exigen `X-Jwt-Secret`, salvo `/health`.

| Método | Ruta | Token | Rol | Respuesta |
|---|---|---|---|---|
| `GET` | `/auth/login?username=&password=` | No | — | `{ accessToken, expiresIn }` |
| `POST` | `/auth/login` | No | — | `{ accessToken, expiresIn }` |
| `GET` | `/auth/me` | Sí | admin, manager | El usuario del token |
| `GET` | `/products` | Sí | admin, manager | Todos los productos |
| `GET` | `/products/:id` | Sí | admin, manager | Un producto; 404 si no existe |
| `POST` | `/products` | Sí | admin | 201; 400 por campo; 409 si el UPC existe |
| `PUT` | `/products/:id` | Sí | admin | Reemplazo completo |
| `DELETE` | `/products/:id` | Sí | admin | 204 |
| `GET` | `/categories` | Sí | admin, manager | Categorías |
| `GET` | `/categories/:categoryCode/subcategories` | Sí | admin, manager | Subcategorías de una categoría |
| `POST` | `/load` | No | — | Resumen de la carga (solo con `LOAD_ENDPOINT_ENABLED=true`) |
| `GET` | `/health` | No | — | Estado de la API y de la base (200 o 503) |

- **Token:** en `Authorization: Bearer <token>`. En `POST`, `PUT` y `DELETE` también se acepta en el campo `token` del body, como pide el PDF.
- **Producto:** `{ id, upcCode, upcDescription, categoryCode, categoryName, subCategoryCode, dateAdded, updatedDate, addedBy, modifiedBy }`. El body de alta y edición es `{ upcCode, upcDescription?, categoryCode, subCategoryCode }`.
- **Fechas:** UTC, `YYYY-MM-DDTHH:mm:ssZ`, sin milisegundos.
- **Errores:** un formato único para toda la API.

  ```json
  {
    "statusCode": 400,
    "error": "Bad Request",
    "message": "Datos inválidos",
    "details": [{ "field": "upcCode", "message": "upcCode es obligatorio" }],
    "requestId": "c77232c6-0dfd-430c-a190-45bb8ce29886",
    "path": "/products",
    "timestamp": "2026-12-01T22:23:49Z"
  }
  ```

  Un error inesperado devuelve un mensaje genérico con el `requestId`; el detalle completo queda en el log de la API con ese mismo `requestId`.

## Carga inicial

`pnpm load` lee `data/productos.csv` en una sola transacción e imprime un resumen. También se puede ejecutar con `POST /load` (sin token, con `X-Jwt-Secret`), solo si `LOAD_ENDPOINT_ENABLED=true`; con `false` la ruta no existe.

```bash
curl -X POST http://localhost:3000/load -H "X-Jwt-Secret: cambia-este-secreto-de-al-menos-32-bytes"
```

Con el CSV entregado, la primera carga crea **5 categorías, 17 subcategorías y 109 productos**, y los dos usuarios. **11 filas se rechazan** y quedan en cuarentena con su motivo, y **3 se cargan con advertencia**. Ninguna fila se pierde: las 120 quedan en la tabla `import_rows` con su texto original y su estado (`loaded`, `skipped` o `rejected`).

| Línea | Id | Motivo del rechazo |
|---|---|---|
| 11 | 101 | UPC repetido: gana la primera aparición (línea 10) |
| 17 | 2 | Fila idéntica a la línea 3 |
| 32 | 103 | UPC de 11 dígitos (no se completa con ceros: sería el UPC de otro producto) |
| 39 | 104 | UPC en notación científica (`4.24E+11`): los dígitos se perdieron |
| 45 | 105 | UPC con la letra O en lugar de cero |
| 81 | 112 | La subcategoría `LAC-LEC` no pertenece a la categoría `BEB` |
| 86 | 113 | Categoría vacía |
| 91 | 114 | Subcategoría vacía |
| 101 | 115 | Fecha inexistente (`2026-02-30`) |
| 106 | 116 | Fecha en otro formato (`15/03/2026 10:00`) |
| 116 | 118 | 10 columnas: una coma sin comillas en la descripción |

Advertencias (se cargan): línea 49, dígito verificador UPC-A inválido; línea 76, descripción vacía; línea 111, fecha de alta posterior a la de modificación.

Volver a ejecutar la carga no duplica nada ni pisa las ediciones hechas desde el front: los productos existentes quedan como `skipped`. El detalle de cada caso está en [docs/observaciones/03-datos-csv.md](docs/observaciones/03-datos-csv.md).

## Pruebas

```bash
pnpm test        # 48 pruebas unitarias: validación del CSV, fechas, login, permisos, configuración
pnpm test:e2e    # 10 pruebas de punta a punta contra la API real (requiere pnpm db:up)
```

Las e2e aplican las migraciones y la carga (las dos son idempotentes) y limpian lo que crean. Cubren lo que pide HU-E1: obligatorios, UPC único, login y permisos por rol (401 y 403).

**Vitest y no Jest:** NestJS 12 genera proyectos ESM con Vitest como runner. La API de pruebas es la misma de Jest (`describe`, `it`, `expect`); Jest sobre ESM requiere configuración experimental (ADR-13).

## Salud y Docker (HU-E2)

`GET /health` informa el estado de la API y de la conexión a PostgreSQL. La API también corre como servicio del `docker-compose.yml`, con ese endpoint como healthcheck. Está en un perfil, así que `docker compose up -d` sigue levantando solo la base:

```bash
pnpm env:init
docker compose --profile app up -d --build   # base + API (aplica las migraciones al arrancar)
docker compose ps                            # prueba-upc-api debe aparecer como (healthy)
curl http://localhost:3000/health            # {"status":"ok","info":{"database":{"status":"up"}},...}
```

Ocupa el puerto 3000: no se corre a la vez que `pnpm dev`. Para el front, `pnpm --filter web dev`.

## Observabilidad (opcional)

La API escribe logs JSON con pino y exporta trazas, métricas y logs por OpenTelemetry a un collector, que los reenvía a Grafana con Tempo, Loki y Prometheus ([ADR-07](docs/ADR.md#adr-07--logging) y [ADR-08](docs/ADR.md#adr-08--monitoreo)). Viene apagada (`OTEL_SDK_DISABLED=true`) y no hace falta para evaluar el proyecto. Para verla:

```bash
docker compose --profile observability up -d   # collector (4318) y Grafana (3300)
# en el .env y en apps/web/.env: OTEL_SDK_DISABLED=false
pnpm dev
```

El dashboard **Catálogo de Productos UPC** (`http://localhost:3300/d/catalogo-upc`) reúne lo principal de la API y del front: tasa, errores y latencia por ruta, PostgreSQL, Web Vitals, errores vistos por el usuario, runtime de Node, logs y trazas. El front mide en el navegador y envía sus métricas a su propio servidor (`/api/telemetry`), nunca directo al collector: así usa el HTTPS del sitio y el collector no queda expuesto.

Para explorar en Grafana, _Explore_:

- **Tempo:** la traza de cada petición, como `GET /products/:id`, con sus consultas a PostgreSQL.
- **Loki:** los logs con `service_name="catalogo-api"`; cada línea trae su `trace_id`.
- **Prometheus:** `http_server_request_duration_seconds` por `http_route` y código de respuesta.

Si ya tenías un `.env` o un `apps/web/.env`, agrega las variables `OTEL_*` de su `.env.example`: `OTEL_SDK_DISABLED` es obligatoria y sin ella la API o el front no arrancan.

## Scripts

| Comando | Qué hace |
|---|---|
| `pnpm env:init` | Crea los `.env` locales desde los `.env.example` (no pisa los existentes) |
| `pnpm db:up` / `pnpm db:down` / `pnpm db:reset` | Levanta, detiene o borra la base de datos |
| `pnpm db:migrate` / `pnpm db:migrate:revert` | Aplica las migraciones pendientes o revierte la última |
| `pnpm load [ruta.csv]` | Carga inicial del CSV (por defecto `data/productos.csv`) |
| `pnpm dev` | API y front en modo desarrollo |
| `pnpm build` | Build de las dos apps |
| `pnpm test` / `pnpm test:e2e` | Pruebas unitarias / de punta a punta de la API |
| `pnpm lint` | Lint de las dos apps |

## Estructura

| Carpeta | Contenido |
|---|---|
| `apps/api` | API NestJS: `auth/`, `catalog/`, `import/` (carga del CSV), `health/`, `observability/` (pino y OpenTelemetry), `database/` (migraciones) |
| `infra/otel` | Configuración del collector de OpenTelemetry |
| `infra/grafana` | Dashboard de Grafana y su provisioning |
| `apps/web` | Front Next.js: login, tabla, detalle, formulario |
| `data/` | `productos.csv` entregado |
| `docs/` | [ADR](docs/ADR.md) y [observaciones del alcance](docs/observaciones/README.md) |
| `ia/` | [Uso de IA](ia/README.md): prompts, planes y qué se aceptó, modificó o descartó |

## Supuestos y decisiones

El correo de la prueba aclara que las historias las redactó un Product Owner no técnico y que se evalúa el criterio. Cada desviación del PDF cubre la necesidad de negocio original; el análisis completo está en [docs/observaciones](docs/observaciones/README.md) y las decisiones de arquitectura en el [ADR](docs/ADR.md).

| Tema | El PDF pide | Se implementa | Por qué |
|---|---|---|---|
| Secreto del JWT (SEC-01) | La API firma y valida con el secreto que envía el front | La API usa solo su `JWT_SECRET`; `X-Jwt-Secret` se exige y se compara en tiempo constante | Quien elige el secreto puede fabricar un token de admin |
| Contraseñas (SEC-04) | Que soporte pueda leerlas desde la base | Hash bcrypt | Un acceso a la base expondría todas las contraseñas |
| Expiración (SEC-03) | Token sin expiración | Expira según `JWT_EXPIRES_IN` (`8h`) | Un token robado serviría para siempre; además el rol se vuelve a leer de la base en cada petición |
| Login (SEC-02) | `GET` con la contraseña en la URL | Se mantiene, con `no-store`, y se agrega `POST`, que usa el front | La URL queda en logs e historial; la contraseña nunca se registra |
| Mensajes de login (SEC-10) | Distinguir usuario inexistente y contraseña incorrecta | Se cumple, con límite de 10 intentos por minuto por IP (429) | Mitiga la enumeración de usuarios |
| Eliminar (SEC-07) | `GET /products/:id/delete` | `DELETE /products/:id`; la ruta del PDF responde 404 | Un GET que borra se dispara con un enlace o un prefetch |
| Auditoría (SEC-09) | El front envía fechas y usuarios | La API pone la hora del servidor y el usuario del token | El cliente podría falsearla |
| Error 500 (SEC-08) | Devolver el mensaje técnico completo | Mensaje genérico con `requestId`; el detalle va al log | Un stack trace expone la estructura interna |
| CORS (SEC-11) | Cualquier origen | Solo `CORS_ORIGIN` | Ningún otro sitio puede llamar a la API desde el navegador |
| `.env` (SEC-12) | Subirlo al repositorio | Solo `.env.example` y `pnpm env:init` | No publicar secretos, ni siquiera de prueba |
| UPC (DB-01) | Guardarlo como número | `char(12)` con `CHECK` de 12 dígitos | Un número pierde los ceros a la izquierda |
| Carga (CSV-01) | Cargar todas las filas tal como vienen | Todas quedan en staging; al catálogo pasan las que cumplen las reglas | Las dos exigencias se contradicen con el CSV entregado |
| UPC repetido (API-01) | El front revisa el listado antes de enviar | Se mantiene como aviso; la garantía es el `UNIQUE` de la base (409) | La lista puede estar desactualizada |
| Pruebas (ADR-13) | Jest | Vitest, el runner de NestJS 12 | Misma API de pruebas; Jest sobre ESM es experimental |
| Node.js (ENV-01) | 20 o 22 LTS | Compatible desde 22 (`.nvmrc`); la 20 ya no tiene soporte | Se desarrolló en 26 sin usar APIs exclusivas |

Otros supuestos:

- **Nombres de categorías (DB-02):** el CSV solo trae códigos; la carga usa un diccionario fijo (Bebidas, Lácteos, Limpieza, Panadería, Snacks).
- **UPC editable (CU-07):** el PDF lo pide obligatorio también al editar; si choca con otro producto, 409.
- **Ids no correlativos:** cada carga repetida consume valores de la secuencia aunque no inserte (`ON CONFLICT DO NOTHING`); es normal en PostgreSQL.
- **Token en `localStorage` (SEC-05):** se cumple como pide el PDF. En producción convendría una cookie `httpOnly` emitida por un BFF.
