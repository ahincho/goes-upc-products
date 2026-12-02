# Catálogo de Productos UPC

Aplicación full-stack para administrar un catálogo de productos identificados por código UPC: carga inicial desde CSV a PostgreSQL, API REST con NestJS y front con Next.js.

| Pieza | Tecnología | Puerto |
|---|---|---|
| API | NestJS 12 (ESM), TypeORM, `@nestjs/authentication` y `@nestjs/authorization`; sesión en cookie httpOnly | 3000 |
| Front | Next.js 16 (App Router), React 19, Tailwind | 3001 |
| Base de datos | PostgreSQL 16 (el `docker-compose.yml` entregado, extendido) | 5432 |

## Arquitectura

```mermaid
flowchart LR
  subgraph local["Máquina local"]
    nav["Navegador"]
    web["Front Next.js 16<br/>:3001"]
    api["API NestJS 12<br/>:3000"]
    db[("PostgreSQL 16<br/>:5432")]
    csv["data/productos.csv"]
    nav -->|"páginas"| web
    nav -->|"REST con cookie httpOnly"| api
    api -->|"TypeORM y migraciones"| db
    csv -->|"pnpm load o POST /load"| api
    subgraph obs["Perfil observability (opcional)"]
      col["OTel Collector<br/>:4318"]
      lgtm["Grafana: Tempo, Loki y Prometheus<br/>:3300"]
      mail["Mailpit<br/>:8025"]
      col --> lgtm
      lgtm -->|"alertas por correo"| mail
    end
    nav -.->|"Web Vitals y trazas"| web
    web -.->|"OTLP"| col
    api -.->|"OTLP: trazas, métricas y logs"| col
  end
  subgraph gh["GitHub"]
    pr["Pull request"]
    ci["CI: lint, pruebas, e2e,<br/>imagen de la API y auditoría"]
    codeql["CodeQL"]
    dep["Dependabot"]
    main["main protegida<br/>por un ruleset"]
    dep --> pr
    pr --> ci --> main
    pr --> codeql --> main
  end
```

- **Aplicación:** el navegador carga el front y llama a la API directamente, con la sesión en una cookie httpOnly. La API es la única que habla con PostgreSQL.
- **Observabilidad:** la API y el servidor de Next.js exportan por OpenTelemetry a un collector. El navegador envía sus métricas al servidor del front, nunca al collector.
- **GitHub:** cada pull request pasa por el CI y por CodeQL antes de entrar a `main`. No hay despliegue: el proyecto se evalúa en local.

## Requisitos

- Node.js 22 LTS o superior (ver `.nvmrc`)
- pnpm 12.15.0, la versión fijada en el campo `packageManager` del `package.json`:
  - Node 22 a 24: `corepack enable` lo activa.
  - Node 25 o superior: corepack ya no viene con Node; se instala con `npm install -g pnpm@12.15.0`.
- Docker con Compose v2
- Puertos libres: 5432 (PostgreSQL), 3000 (API), 3001 (front), 8080 (Adminer, opcional)

## Levantar el proyecto

Con un solo comando, después de instalar las dependencias:

```bash
corepack enable   # Node 22 a 24; en Node 25 o superior: npm install -g pnpm@12.15.0
pnpm install
pnpm start        # crea los .env, levanta PostgreSQL, migra, carga el CSV y arranca la API y el front
```

`pnpm start` ejecuta en orden los pasos de abajo y se puede repetir: no pisa un `.env` existente ni duplica productos. Para correrlos uno por uno:

```bash
pnpm env:init     # crea .env y apps/web/.env desde los .env.example (no pisa los existentes)
pnpm db:up        # PostgreSQL 16; espera a que esté healthy
pnpm db:migrate   # crea las tablas con las migraciones de TypeORM
pnpm load         # carga inicial desde data/productos.csv (se puede repetir sin duplicar)
pnpm dev          # API en http://localhost:3000 y front en http://localhost:3001
```

Abrir http://localhost:3001 e iniciar sesión con una de las cuentas de prueba.

Los archivos `.env` **no se versionan**: el repositorio solo incluye `.env.example` y `apps/web/.env.example`, con valores dummy que sirven tal cual en local. El PDF pide incluir el `.env`; se reemplazó por `pnpm env:init` para no publicar secretos (SEC-12).

### Variables de entorno

`pnpm env:init` crea `.env` y `apps/web/.env` con valores que funcionan en local sin tocar nada. Todas las variables son obligatorias y la API las valida al arrancar: si falta una, no arranca y dice cuál. Solo hay que editarlas en estos casos:

| Para | Variables | Qué hacer |
|---|---|---|
| Desarrollo local (`pnpm start`) | Todas | Nada: sirven los valores del `.env.example` |
| Cambiar puertos | `API_PORT`, `POSTGRES_PORT`, `DATABASE_URL`, `CORS_ORIGIN` y `NEXT_PUBLIC_API_URL` | Mantenerlas coherentes entre sí |
| API en Docker (`--profile app`) | `SEED_ADMIN_PASSWORD` y `SEED_MANAGER_PASSWORD` | Poner valores propios: corre con `NODE_ENV=production` y rechaza las contraseñas del enunciado |
| Observabilidad | `OTEL_SDK_DISABLED` en los dos `.env` y `GRAFANA_ADMIN_PASSWORD` | `false` para exportar; una contraseña propia para Grafana |
| Alertas con un SMTP real | `ALERT_EMAIL_TO` y `SMTP_*` | Ver [Alertas por correo](#alertas-por-correo); en local van a Mailpit |

Si ya tenías un `.env` de una versión anterior, compáralo con `.env.example` y agrega las variables que falten, por ejemplo `TRUST_PROXY` y `SEED_*`.

## Credenciales de prueba

| Usuario | Contraseña | Rol | Permisos |
|---|---|---|---|
| `admin@prueba.local` | `Admin123!` | admin | Consultar, crear, editar y eliminar |
| `manager@prueba.local` | `Manager123!` | manager | Solo consultar |

Los crea `pnpm load`, con la contraseña guardada como hash bcrypt. Las contraseñas salen de `SEED_ADMIN_PASSWORD` y `SEED_MANAGER_PASSWORD` del `.env`, que en `.env.example` traen estos valores. Con `NODE_ENV=production` la API no arranca con ellas, porque serían credenciales por defecto conocidas ([SEG-09](docs/SEGURIDAD.md)).

Si ya tenías un `.env`, agrega esas dos variables y `TRUST_PROXY` desde `.env.example`: son obligatorias y sin ellas la API no arranca.

El login tiene dos límites, los dos con 429: 10 intentos por minuto por IP, y 5 intentos fallidos en 15 minutos por cuenta. El segundo bloquea la cuenta 15 minutos, aunque después llegue la contraseña correcta ([SEG-10](docs/SEGURIDAD.md)).

## Ejemplo de login

La sesión es una **cookie httpOnly** (`catalogo_session`) que entrega la API: el token nunca aparece en el body ni en la URL. Con curl se guarda en un archivo y se reenvía:

```bash
# Inicia sesión: guarda la cookie en cookies.txt
curl -c cookies.txt -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"admin@prueba.local","password":"Admin123!"}'
# → {"user":{"id":1,"username":"admin@prueba.local","role":"admin"},"expiresIn":28800}

# Usa la sesión
curl -b cookies.txt http://localhost:3000/products

# Cierra la sesión (la API borra la cookie)
curl -b cookies.txt -c cookies.txt -X POST http://localhost:3000/auth/logout
```

En Postman o Insomnia basta con hacer el `POST /auth/login`: la cookie se reenvía sola en las peticiones siguientes.

## Endpoints

| Método | Ruta | Sesión | Rol | Respuesta |
|---|---|---|---|---|
| `POST` | `/auth/login` | No | — | `{ user, expiresIn }` y la cookie de sesión |
| `POST` | `/auth/logout` | No | — | 204; borra la cookie |
| `GET` | `/auth/me` | Sí | admin, manager | El usuario de la sesión |
| `GET` | `/products` | Sí | admin, manager | Todos los productos |
| `GET` | `/products/:id` | Sí | admin, manager | Un producto; 404 si no existe |
| `POST` | `/products` | Sí | admin | 201; 400 por campo; 409 si el UPC existe |
| `PUT` | `/products/:id` | Sí | admin | Reemplazo completo |
| `DELETE` | `/products/:id` | Sí | admin | 204 |
| `GET` | `/categories` | Sí | admin, manager | Categorías |
| `GET` | `/categories/:categoryCode/subcategories` | Sí | admin, manager | Subcategorías de una categoría |
| `POST` | `/load` | Sí | admin | Vuelve a ejecutar la carga y devuelve el resumen |
| `GET` | `/health`, `/health/ready` | No | — | Readiness: base y collector. `UP`, `DEGRADED` (200) o `DOWN` (503) |
| `GET` | `/health/live` | No | — | Liveness del proceso: healthcheck del contenedor |

- **Sin sesión:** 401. **Rol insuficiente:** 403.
- **Producto:** `{ id, upcCode, upcDescription, categoryCode, categoryName, subCategoryCode, dateAdded, updatedDate, addedBy, modifiedBy }`. El body de alta y edición es `{ upcCode, upcDescription?, categoryCode, subCategoryCode }`; los campos de auditoría los asigna la API y, si el cliente los envía, responde 400.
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

  Un error inesperado devuelve un mensaje genérico con el `requestId`; el detalle técnico solo queda en el log de la API, con ese mismo `requestId`.

## Carga inicial

`pnpm load` lee `data/productos.csv` en una sola transacción e imprime un resumen. Es el mecanismo principal, y el que crea los usuarios: exige acceso al servidor. Un administrador con sesión también puede volver a ejecutarla con `POST /load`:

```bash
curl -b cookies.txt -X POST http://localhost:3000/load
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
pnpm test        # pruebas unitarias de la API (CSV, fechas, login, cookie, permisos, salud...) y del front (telemetría)
pnpm test:cov    # las mismas, con el reporte de cobertura
pnpm test:e2e    # pruebas de punta a punta contra la API real (requiere pnpm db:up)
```

HU-E1 queda cubierta sin base de datos: las unitarias prueban los campos obligatorios y el formato del UPC (`product-input.dto.spec.ts`, con el mismo `ValidationPipe` de la API), el 409 del UPC repetido (`all-exceptions.filter.spec.ts`), el login (`auth.service.spec.ts`) y los permisos por rol (`catalog.policies.spec.ts`).

Las e2e aplican las migraciones y la carga (las dos son idempotentes) y limpian lo que crean. Repiten esas reglas contra la API real y comprueban que no quedaron las trampas del PDF: no hay login por `GET`, el token del body se ignora y la auditoría del cliente se rechaza.

**Vitest y no Jest:** NestJS 12 genera proyectos ESM con Vitest como runner. La API de pruebas es la misma de Jest (`describe`, `it`, `expect`); Jest sobre ESM requiere configuración experimental (ADR-13).

### Colección de Postman

[`postman/`](postman/) tiene la colección **Catálogo UPC API** en el formato v3 de Postman: un archivo YAML por petición, versionado junto al código. Recorre la salud, el login del admin, las categorías, el CRUD de productos (crea un producto con un UPC aleatorio y lo elimina), la carga, el manager (403 en las escrituras) y el cierre de sesión, con pruebas en cada petición.

La sesión es la cookie httpOnly: Postman la guarda en su cookie jar tras el login y la reenvía sola. El ambiente [`Local`](postman/environments/Local.environment.yaml) trae la URL de la API y las credenciales de prueba.

En la app de Postman, conecta el workspace a esta carpeta del repositorio para editar los mismos archivos y commitear los cambios con git. Desde la terminal, con el [Postman CLI](https://learning.postman.com/docs/postman-cli/postman-cli-installation/) y la API en marcha:

```bash
postman collection run "postman/collections/Catalogo UPC API" -e postman/environments/Local.environment.yaml
postman collection lint "postman/collections/Catalogo UPC API"   # valida los YAML
```

Cada corrida hace tres `POST /auth/login`, y la API acepta diez por minuto desde la misma IP ([SEG-10](docs/SEGURIDAD.md)): si se corre varias veces seguidas, el login responde 429 y fallan las peticiones que dependen de la sesión. Basta con esperar un minuto entre corridas.

## Salud y Docker (HU-E2)

La salud tiene dos sondas con tres estados ([ADR-08](docs/ADR.md#adr-08--monitoreo)):

- **`/health/live`** dice si el proceso está vivo. Es el healthcheck del contenedor.
- **`/health/ready`** (y `/health`) dice si la API puede atender:
  - `UP` (200): todo responde.
  - `DEGRADED` (200): cayó el collector de telemetría, y la API sigue atendiendo.
  - `DOWN` (503): no responde PostgreSQL.

La API también corre como servicio del `docker-compose.yml`. Está en un perfil, así que `docker compose up -d` sigue levantando solo la base.

El servicio corre con `NODE_ENV=production`, así que antes de levantarlo hay que cambiar `SEED_ADMIN_PASSWORD` y `SEED_MANAGER_PASSWORD` en el `.env` por contraseñas propias, de al menos 8 caracteres: con las del enunciado, la API no arranca y explica por qué. `pnpm load` crea los usuarios con esas contraseñas. Si ya existían, conservan la suya.

```bash
pnpm env:init
docker compose --profile app up -d --build   # base + API (aplica las migraciones al arrancar) + autoheal
docker compose ps                            # prueba-upc-api debe aparecer como (healthy)
curl http://localhost:3000/health            # {"status":"UP","checks":{"database":{"status":"UP","responseTime":3}}}
```

Si la API deja de responder en `/health/live` tres veces seguidas, Docker la marca `unhealthy` y el servicio `autoheal` la reinicia. Docker Compose no lo hace solo. Con la base caída la API no se reinicia: responde `DOWN` en `/health/ready` y se reconecta cuando la base vuelve.

Ocupa el puerto 3000: no se corre a la vez que `pnpm dev`. Para el front, `pnpm --filter web dev`.

## Observabilidad (opcional)

La API escribe logs JSON con pino y exporta trazas, métricas y logs por OpenTelemetry a un collector, que los reenvía a Grafana con Tempo, Loki y Prometheus ([ADR-07](docs/ADR.md#adr-07--logging) y [ADR-08](docs/ADR.md#adr-08--monitoreo)). Viene apagada (`OTEL_SDK_DISABLED=true`) y no hace falta para evaluar el proyecto. Para verla:

```bash
docker compose --profile observability up -d   # collector (4318), Grafana (3300) y Mailpit (8025)
# en el .env y en apps/web/.env: OTEL_SDK_DISABLED=false
pnpm dev
```

Grafana y el collector se publican solo en `127.0.0.1`. Sin sesión, Grafana muestra los dashboards en modo lectura. Para _Explore_ o para editar, entra como `admin` con la contraseña de `GRAFANA_ADMIN_PASSWORD` del `.env`. Si esa variable falta, Grafana no arranca y su log dice por qué.

- **Persistencia:** las métricas, los logs, las trazas y la base de Grafana viven en el volumen `lgtm-data`, así que sobreviven a recrear el contenedor.
  - Las métricas y las trazas se guardan 7 días; los logs, hasta borrar el volumen.
  - `docker compose --profile observability down -v` borra el volumen.
- **Cambiar la contraseña:** solo se aplica al crear el volumen. Para cambiarla después, borra el volumen o ejecuta `docker exec -e GF_PATHS_DATA=/data/grafana/data prueba-upc-lgtm /otel-lgtm/grafana/bin/grafana cli --homepath /otel-lgtm/grafana admin reset-admin-password <nueva>`. Sin `GF_PATHS_DATA`, el comando dice que cambió la contraseña, pero la cambia en otra base.
- **Estado del collector:** `curl http://127.0.0.1:13133/` responde 200 si está listo.

El dashboard **Catálogo de Productos UPC** (`http://localhost:3300/d/catalogo-upc`) reúne lo principal de la API y del front: el estado de salud (`UP`, `DEGRADED`, `DOWN`), la tasa, los errores y la latencia por ruta, PostgreSQL, los Web Vitals, los errores vistos por el usuario, el runtime de Node.js por separado para la API y para el servidor de Next.js, los eventos de seguridad (logins, cierres de sesión, 403 y escrituras del catálogo, [SEG-11](docs/SEGURIDAD.md)), los logs y las trazas. Las alertas y su envío por correo se describen en [Alertas por correo](#alertas-por-correo). El front mide en el navegador y envía sus métricas a su propio servidor (`/api/telemetry`), nunca directo al collector: así usa el HTTPS del sitio y el collector no queda expuesto.

Para explorar en Grafana, _Explore_:

- **Tempo:** la traza de cada petición, desde el navegador (`catalogo-web-browser`) hasta la API (`catalogo-api`) y sus consultas a PostgreSQL. Por ejemplo, `GET /products/:id`.
- **Loki:** los logs con `service_name="catalogo-api"`; cada línea trae su `trace_id`.
- **Prometheus:** `http_server_request_duration_seconds` por `http_route` y código de respuesta.

### Alertas por correo

Las alertas y su envío por correo están versionados en `infra/grafana/provisioning/alerts.yaml`, y Grafana los carga cada vez que arranca. Se ven en _Alerting > Alert rules_.

| Alerta | Cuándo se dispara | Severidad |
|---|---|---|
| Collector de telemetría caído | El collector deja de enviar sus propias métricas durante 1 minuto | warning |
| API caída o sin reportar | Readiness `DOWN`, o la API no envía métricas con el collector en pie, durante 1 minuto | critical |
| API degradada | Readiness `DEGRADED` durante 5 minutos | warning |
| Respuestas 5xx por encima del 5 % | Durante 5 minutos | critical |
| Latencia p95 por encima de 1 s | Durante 10 minutos | warning |
| LCP p75 por encima de 2,5 s | En los últimos 30 minutos, durante 15 minutos | warning |
| INP p75 por encima de 200 ms | En los últimos 30 minutos, durante 15 minutos | warning |
| Errores de JavaScript en el navegador | Más de 5 en 10 minutos, durante 5 minutos | warning |

Cada alerta envía un correo cuando se dispara y otro cuando se resuelve. Si sigue activa, lo repite cada 4 horas. Si el collector se cae, la API no puede enviar nada: se dispara solo la alerta del collector y no una falsa de API caída.

El correo se configura con estas variables del `.env`. Todas, menos las de usuario y contraseña, son obligatorias: si falta alguna, Grafana no arranca y su log dice cuál.

| Variable | Qué es | Valor de ejemplo |
|---|---|---|
| `ALERT_EMAIL_TO` | Destinatarios, separados por punto y coma | `equipo@example.com;soporte@example.com` |
| `SMTP_HOST` | Servidor SMTP como `host:puerto` | `mailpit:1025` en local |
| `SMTP_USER` | Usuario del SMTP; vacío si no pide autenticación | vacío con Mailpit |
| `SMTP_PASSWORD` | Contraseña del SMTP; vacía si no pide autenticación | vacía con Mailpit |
| `SMTP_FROM` | Remitente | `alertas-catalogo@example.com` |

- **En local, con los valores del `.env.example`:** los correos van a **Mailpit**, un servidor de correo de prueba que levanta el mismo perfil. No sale nada de la máquina, y los correos se leen en `http://localhost:8025`.
- **Con un servidor real:** cambia `SMTP_HOST`, `SMTP_USER`, `SMTP_PASSWORD` y `SMTP_FROM` por los de tu proveedor. Por ejemplo, `smtp.gmail.com:587` con una contraseña de aplicación. Pon tus direcciones en `ALERT_EMAIL_TO` y recrea Grafana con `docker compose --profile observability up -d --force-recreate --no-deps lgtm`. Mailpit deja de hacer falta.
- **Las credenciales del SMTP** son secretos: van solo en el `.env`, que no se versiona.

Si ya tenías un `.env` o un `apps/web/.env`, agrega las variables `OTEL_*`, `GRAFANA_ADMIN_PASSWORD`, `ALERT_EMAIL_TO` y `SMTP_*` de su `.env.example`. `OTEL_SDK_DISABLED` es obligatoria: sin ella, la API o el front no arrancan.

## Frentes de trabajo

El proyecto se trabajó en cinco frentes, cada uno con su evidencia en el repositorio:

| Frente | Qué se hizo | Dónde verlo |
|---|---|---|
| Diseño y requerimientos | 4 historias de usuario, 11 casos de uso y 12 diagramas alineados con el código, las preguntas para el Product Owner y las 57 observaciones del alcance con su decisión | [requerimientos](docs/requerimientos/README.md), [preguntas para el PO](docs/requerimientos/preguntas-para-el-po.md) y [observaciones](docs/observaciones/README.md) |
| Desarrollo | Carga del CSV con reglas y resumen, API REST con sesión en cookie y roles, front con login, listado, detalle y formulario, pruebas unitarias y e2e, y la colección de Postman | `apps/`, [`postman/`](postman/) y [ADR](docs/ADR.md) |
| Uso de IA | Trabajo con Claude Code en sesiones paralelas por frente, sobre un harness propio y público ([claude-harness](https://github.com/ahincho/claude-harness)): reglas de trabajo, hooks (nombre de rama, fetch reciente, protección de secretos, sin atribución de IA) y skills. Cada push, PR y merge pide confirmación. Por eso los commits no llevan firma de IA: el uso queda registrado en `ia/` | [`ia/`](ia/README.md), con prompts, planes y qué se aceptó, modificó o descartó, y el [diagrama del flujo](docs/diagramas/flujo-devsecops-y-agente.png) |
| DevSecOps | Revisión con OWASP Top 10:2025 y un PR por hallazgo: cabeceras de seguridad, puertos del compose solo en `127.0.0.1`, imagen sin root, cierre de sesión que revoca el token, límite de intentos de login y eventos de seguridad. CI con lint, pruebas, e2e, imagen de la API y auditoría de dependencias; CodeQL; Dependabot; ruleset en `main` | [`docs/SEGURIDAD.md`](docs/SEGURIDAD.md), [`.github/workflows/`](.github/workflows) y `scripts/ci/` |
| Observabilidad | Logs JSON, trazas y métricas con OpenTelemetry, dashboard de Grafana con la API, el front y los eventos de seguridad, y alertas por correo | [Observabilidad](#observabilidad-opcional) e [`infra/`](infra) |

## Scripts

| Comando | Qué hace |
|---|---|
| `pnpm start` | Prepara todo y arranca: `env:init`, `db:up`, `db:migrate`, `load` y `dev` |
| `pnpm env:init` | Crea los `.env` locales desde los `.env.example` (no pisa los existentes) |
| `pnpm db:up` / `pnpm db:down` / `pnpm db:reset` | Levanta, detiene o borra la base de datos |
| `pnpm db:migrate` / `pnpm db:migrate:revert` | Aplica las migraciones pendientes o revierte la última |
| `pnpm load [ruta.csv]` | Carga inicial del CSV (por defecto `data/productos.csv`) |
| `pnpm dev` | API y front en modo desarrollo |
| `pnpm build` | Build de las dos apps |
| `pnpm test` / `pnpm test:e2e` | Pruebas unitarias de la API y del front / de punta a punta de la API |
| `pnpm test:cov` | Pruebas unitarias con el reporte de cobertura (en `apps/api/coverage/`, ignorado por git) |
| `pnpm lint` | Lint de las dos apps |

## Estructura

| Carpeta | Contenido |
|---|---|
| `apps/api` | API NestJS: `auth/`, `catalog/`, `import/` (carga del CSV), `health/`, `observability/` (pino y OpenTelemetry), `database/` (migraciones) |
| `infra/otel` | Configuración del collector de OpenTelemetry |
| `infra/grafana` | Dashboard de Grafana y su provisioning |
| `apps/web` | Front Next.js: login, tabla, detalle, formulario |
| `data/` | `productos.csv` entregado |
| `postman/` | Colección de Postman (v3, YAML) y el ambiente `Local` |
| `docs/` | [ADR](docs/ADR.md) y [observaciones del alcance](docs/observaciones/README.md) |
| `ia/` | [Uso de IA](ia/README.md): prompts, planes y qué se aceptó, modificó o descartó |

## Supuestos y decisiones

El correo de la prueba aclara que las historias las redactó un Product Owner no técnico y que se evalúa el criterio. Varias indicaciones del PDF son prácticas inseguras o incorrectas: **no se implementaron, ni siquiera mitigadas**. La última columna dice qué necesitaba el negocio detrás de cada indicación y cómo se cubre; la única que hoy queda sin cubrir es la de las contraseñas. Las decisiones que le corresponden al Product Owner y que se tomaron con un supuesto están en [Preguntas para el Product Owner](docs/requerimientos/preguntas-para-el-po.md). El análisis completo está en [docs/observaciones](docs/observaciones/README.md) y las decisiones de arquitectura en el [ADR](docs/ADR.md).

| Tema | El PDF pide | Se implementa | Por qué | Necesidad del negocio y cómo se cubre |
|---|---|---|---|---|
| Secreto del JWT (SEC-01) | El front envía `JWT_SECRET` en `X-Jwt-Secret` (desde `NEXT_PUBLIC_JWT_SECRET`) y la API firma con él | El secreto solo existe en la API; no hay header ni variable pública | Quien conoce el secreto fabrica un token de admin, y `NEXT_PUBLIC_` lo publica en el JavaScript del navegador | Ninguna de negocio: es una indicación técnica. Si se busca poder cambiar el secreto, se cambia en el `.env` de la API sin tocar el front |
| Login (SEC-02) | `GET /auth/login?username=&password=` | Solo `POST /auth/login`, con las credenciales en el body | La URL queda en logs, historial y proxies | Entrar con usuario y contraseña: la pantalla de login funciona igual |
| Token en `localStorage` (SEC-05) | Guardarlo en `localStorage` | Cookie httpOnly, `SameSite=Strict`, emitida y borrada por la API | Un XSS no puede leerla; `SameSite=Strict` impide el CSRF | No perder la sesión al recargar: la cookie se mantiene entre recargas |
| Token en el body (SEC-06) | Enviarlo en el campo `token` en crear, editar y eliminar | Solo la cookie; un `token` en el body responde 400 por campo no permitido | Mezcla credenciales con datos y las deja en los logs | Que solo un usuario autenticado modifique el catálogo: la cookie autentica cada escritura |
| Contraseñas (SEC-04) | Que soporte pueda leerlas desde la base | Hash bcrypt | Un acceso a la base expondría todas las contraseñas | Devolverle el acceso a quien olvidó su contraseña. **Hoy no está cubierta**: el restablecimiento ([CU-11](docs/requerimientos/casos-de-uso/CU-11-restablecer-contrasena.md)) está diseñado, pero no implementado |
| Expiración (SEC-03) | Token sin expiración | Expira según `JWT_EXPIRES_IN` (`8h`); el rol se vuelve a leer de la base en cada petición | Un token robado serviría para siempre | No iniciar sesión a cada rato: 8 h cubren una jornada de trabajo |
| Mensajes de login (SEC-10) | Distinguir usuario inexistente y contraseña incorrecta | «Usuario o contraseña incorrectos» en los dos casos, con el mismo tiempo de respuesta, y dos límites de intentos (429): 10 por minuto por IP y 5 fallos en 15 minutos por cuenta | No se puede averiguar qué usuarios existen | Que el usuario sepa que no pudo entrar: el mensaje le pide revisar los dos datos |
| Eliminar (SEC-07) | `GET /products/:id/delete` | `DELETE /products/:id` | Un GET que borra se dispara con un enlace o un prefetch | Borrar con un clic desde la tabla: botón «Eliminar» con confirmación |
| Auditoría (SEC-09) | El front envía fechas y usuarios | La API pone la hora del servidor y el usuario de la sesión; si el cliente los envía, 400 | El cliente podría falsearla | Saber quién y cuándo dio de alta o modificó un producto: queda registrado y nadie lo puede falsear |
| Error 500 (SEC-08) | Devolver el mensaje técnico completo | Mensaje genérico con `requestId`; el detalle solo va al log | Un stack trace expone la estructura interna | Diagnosticar un fallo: el aviso muestra un `requestId` que soporte busca en el log |
| CORS (SEC-11) | Cualquier origen | Solo `CORS_ORIGIN`, con credenciales | Ningún otro sitio puede llamar a la API desde el navegador | Que el front use la API: el front configurado funciona igual |
| `.env` (SEC-12) | Subirlo al repositorio | Solo `.env.example` y `pnpm env:init` | No publicar secretos, ni siquiera de prueba | Levantar el proyecto sin configurar nada: `pnpm env:init` crea el `.env` con un comando |
| UPC repetido (API-01) | El front descarga todo el catálogo y revisa antes de enviar | El front no descarga nada: la base garantiza la unicidad y el 409 se muestra en el campo | La lista puede estar desactualizada y no escala | Enterarse del duplicado sin perder lo escrito: el aviso aparece junto al campo y el formulario conserva los datos |
| Carga por endpoint (API-05) | `POST /load` sin token | `pnpm load` como mecanismo principal; `POST /load` solo para admin | Una escritura masiva no se expone sin autenticación | Instalar fácil: la carga es un solo comando |
| UPC (DB-01) | Guardarlo como número | `char(12)` con `CHECK` de 12 dígitos | Un número pierde los ceros a la izquierda | Que ocupe poco y se busque rápido: el índice único busca igual de rápido y la diferencia es de unos bytes por producto |
| Carga (CSV-01) | Cargar todas las filas tal como vienen | Todas quedan en staging; al catálogo pasan las que cumplen las reglas | Las dos exigencias se contradicen con el CSV entregado | No perder ningún registro: las 120 filas quedan guardadas, y las 11 que no cumplen las reglas quedan apartadas con su motivo |
| Pruebas (ADR-13) | Jest | Vitest, el runner de NestJS 12 | Misma API de pruebas; Jest sobre ESM es experimental | Pruebas ejecutables con un comando: `pnpm test` |
| Node.js (ENV-01) | 20 o 22 LTS | Compatible desde 22 (`.nvmrc`), verificado con una instalación limpia; la 20 ya no tiene soporte | Se desarrolló en 26 sin usar APIs exclusivas | Que el evaluador lo levante con su Node: funciona desde la 22 LTS |

Otros supuestos:

- **Nombres de categorías (DB-02):** el CSV solo trae códigos; la carga usa un diccionario fijo (Bebidas, Lácteos, Limpieza, Panadería, Snacks).
- **UPC editable (CU-07):** el PDF lo pide obligatorio también al editar; si choca con otro producto, 409.
- **Ids no correlativos:** cada carga repetida consume valores de la secuencia aunque no inserte (`ON CONFLICT DO NOTHING`); es normal en PostgreSQL.
- **Front y API en el mismo sitio:** la cookie `SameSite=Strict` funciona porque `localhost:3001` y `localhost:3000` son el mismo sitio (el puerto no cuenta). En producción, front y API deben compartir dominio.
