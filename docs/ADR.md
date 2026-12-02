# Architecture Decision Record

Registro de decisiones de arquitectura de la prueba técnica **Catálogo de Productos UPC** (NestJS · Next.js · PostgreSQL).

- **Fecha de inicio:** 1 de diciembre de 2026.
- **Entrega:** 1 de diciembre de 2026, 10:00 p. m. hora de El Salvador (11:00 p. m. hora de Perú).
- **Observaciones de alcance:** [`observaciones/`](observaciones/README.md). Cada decisión cita los IDs de observación que la motivan.

## Estados

| Estado | Significado |
|---|---|
| Aceptada | Decidida; el desarrollo la sigue |
| Propuesta | Recomendación por defecto; el desarrollo la sigue salvo que se cambie aquí |
| Reemplazada | Sustituida por otra decisión (se indica cuál) |

## Índice

| ADR | Decisión | Estado |
|---|---|---|
| [01](#adr-01--versión-de-nodejs) | Node.js 26 para desarrollo, compatible desde Node 22 | Aceptada |
| [02](#adr-02--monorepo-con-pnpm-workspaces) | Monorepo con pnpm workspaces | Aceptada |
| [03](#adr-03--postgresql-16-del-compose-entregado) | PostgreSQL 16 del compose entregado | Aceptada |
| [04](#adr-04--orm-y-migraciones) | TypeORM como ORM, con migraciones explícitas | Aceptada |
| [05](#adr-05--carga-inicial-proceso-batch-con-staging-y-cuarentena) | Carga inicial: proceso batch con staging y cuarentena | Aceptada |
| [06](#adr-06--manejo-de-errores) | Manejo de errores con filtro global y `requestId` | Aceptada |
| [07](#adr-07--logging) | Logs con pino e instrumentación con OpenTelemetry, apagada por defecto | Aceptada |
| [08](#adr-08--monitoreo) | `/health` y collector de OpenTelemetry con Grafana (Tempo, Loki, Prometheus) | Aceptada |
| [09](#adr-09--seguridad-autenticación-y-autorización) | Seguridad: JWT HS256 con secreto del servidor, bcrypt y roles | Propuesta |
| [10](#adr-10--modelo-de-datos-físico) | Modelo de datos físico | Propuesta |
| [11](#adr-11--contrato-de-la-api) | Contrato de la API | Propuesta |
| [12](#adr-12--arquitectura-del-frontend) | Arquitectura del frontend | Propuesta |
| [13](#adr-13--estrategia-de-pruebas) | Pruebas con Vitest (runner de Nest 12) | Aceptada (runner) · Propuesta (cobertura) |
| [14](#adr-14--nestjs-12-en-esm) | NestJS 12 en ESM, sin telemetría ni deploy de terceros | Aceptada |

---

## ADR-01 · Versión de Node.js

**Estado:** Aceptada · **Observaciones:** [ENV-01](observaciones/05-entorno-y-entrega.md)

**Contexto**
El PDF pide Node.js 20 LTS o 22 LTS. Calendario oficial:

| Versión | Fin de soporte | Estado al 1 de diciembre de 2026 |
|---|---|---|
| 20 | 30 de abril de 2026 | Sin soporte (EOL) |
| 22 | 30 de abril de 2027 | Maintenance LTS: con parches de seguridad |
| 24 | 30 de abril de 2028 | LTS |
| 26 | 30 de abril de 2029 | LTS (desde octubre de 2026) |

La 20 está fuera de soporte; la 22 no está deprecada, pero ya está en mantenimiento. El evaluador preparó su equipo con 20 o 22, según el PDF.

**Decisión**
- Desarrollar con **Node 26** (la última LTS, instalada localmente).
- Mantener el código **compatible con Node 22**: declarar `"engines": { "node": ">=22" }` en el `package.json` raíz y no usar APIs exclusivas de 24 o 26.
- `.nvmrc` con `22` para indicar la versión mínima que funciona.
- Antes de entregar, instalar dependencias y compilar el proyecto una vez con Node 22, dentro de un contenedor `node:22` para no tener que instalar otra versión localmente.
- Versiones mínimas verificadas de las dependencias: pnpm 12 pide Node ≥18, Next.js 16.4 ≥20.9 y NestJS 12 ≥20. Todas funcionan con 22.

**Alternativas descartadas**
- Exigir 24 o 26: el evaluador podría no poder levantar el proyecto.
- Desarrollar en 20: está fuera de soporte.

**Consecuencias**
Se aprovecha una LTS vigente sin romper el requisito del PDF. Queda documentado en la sección "Supuestos y decisiones" del README.

---

## ADR-02 · Monorepo con pnpm workspaces

**Estado:** Aceptada · **Observaciones:** [ENV-04](observaciones/05-entorno-y-entrega.md), [ENV-05](observaciones/05-entorno-y-entrega.md)

**Contexto**
API y front están en TypeScript, se entregan juntos en **un** repositorio público, se levantan con un solo README y la defensa incluye un cambio en vivo que probablemente toque ambos lados.

**Decisión**
Un solo repositorio con **pnpm workspaces** (pnpm es el gestor de paquetes), sin Turborepo ni Nx.

```
/                          raíz del repositorio (D:\GOES)
├─ apps/
│  ├─ api/                 NestJS (puerto 3000)
│  └─ web/                 Next.js (puerto 3001)
├─ data/productos.csv      copiado del paquete original
├─ docker-compose.yml      el entregado, extendido (healthcheck de la API si aplica)
├─ .env.example            valores dummy; los .env no se versionan (pnpm env:init)
├─ scripts/env-init.mjs   crea los .env locales (pnpm env:init)
├─ ia/                     uso de IA (obligatorio): README.md, prompts/, planes/
├─ docs/
│  ├─ ADR.md               este documento
│  └─ observaciones/       observaciones del alcance
├─ .gitattributes          LF en todo el repo
├─ .nvmrc                  22
├─ package.json            scripts raíz, "engines" y "packageManager"
├─ pnpm-workspace.yaml     apps/* y allowBuilds
└─ README.md
```

- `take-home/` se conserva como el paquete original sin modificar y **se excluye con `.gitignore`** (contiene el PDF de la prueba, que no debe publicarse).
- **pnpm 12** fijado con `"packageManager": "pnpm@12.15.0"`; el evaluador lo activa con `corepack enable` (Node 22 todavía incluye corepack).
- pnpm 10+ bloquea los scripts de instalación de las dependencias: los permitidos o ignorados se declaran en `allowBuilds` del `pnpm-workspace.yaml` raíz (pnpm solo lee ese archivo en la raíz). Se prefieren dependencias sin compilación nativa (por ejemplo `bcryptjs` en lugar de `bcrypt`).
- `.gitattributes` con `eol=lf`: evita que `core.autocrlf` convierta el CSV y el código a CRLF en Windows.
- Next.js solo lee el `.env` de su propia carpeta, así que `apps/web/.env` contiene las variables del front y el `.env` de la raíz las de la base de datos y la API. Ninguno se versiona: se crean con `pnpm env:init` desde sus `.env.example` (valores dummy); ver SEC-12.
- No hay paquete compartido (`packages/`) al inicio: los tipos del contrato se definen en cada app. Se agrega `packages/contracts` solo si la duplicación se vuelve un problema.
- Scripts raíz: `db:up`, `db:down`, `db:migrate`, `load`, `dev`, `dev:api`, `dev:web`, `build`, `test`, `lint`.

**Alternativas descartadas**
- Multirepo: dos enlaces, dos READMEs y cambios coordinados más lentos, sin beneficio a este tamaño.
- Turborepo o Nx: configuración adicional que no aporta con dos apps.

**Consecuencias**
Un `pnpm install` en la raíz instala todo. El historial de commits muestra la evolución de API y front juntos.

---

## ADR-03 · PostgreSQL 16 del compose entregado

**Estado:** Aceptada · **Observaciones:** [ENV-02](observaciones/05-entorno-y-entrega.md)

**Contexto**
El stack obligatorio exige "PostgreSQL usando el docker-compose.yml entregado" (`postgres:16-alpine`). Soporte: la 16 hasta el 9 de noviembre de 2028; la 18 (publicada el 25 de septiembre de 2025) hasta noviembre de 2030; la 19 se publicó el 19 de noviembre de 2026 y es demasiado reciente para recomendarla en producción.

**Decisión**
Usar **PostgreSQL 16** tal como viene en el compose. No se usan características exclusivas de 17 o 18.

**Alternativas descartadas**
PostgreSQL 18: es la recomendación para un proyecto nuevo de larga vida, pero aquí implica desviarse de un requisito "no negociable", y la imagen oficial de la 18 cambió la ubicación de los datos (`PGDATA` en `/var/lib/postgresql/18/docker`, volumen montado en `/var/lib/postgresql`), lo que obliga a modificar el compose entregado.

**Consecuencias**
Ruta de actualización documentada: cambiar la imagen a `postgres:18-alpine`, ajustar el volumen a `/var/lib/postgresql` y migrar los datos con `pg_dump`/`pg_restore` (o recrear con `docker compose down -v` y volver a ejecutar migraciones y carga).

---

## ADR-04 · ORM y migraciones

**Estado:** Aceptada

**Contexto**
El PDF deja el ORM libre y pide que el modelo sea reproducible (migraciones o equivalente). Algunas reglas requieren SQL que los ORM no generan solos: `CHECK` del UPC y, si aplica, índices parciales. En la defensa habrá un cambio en vivo.

**Decisión**
**TypeORM** con `@nestjs/typeorm` y el driver `pg`:
- `synchronize: false`. El esquema se crea **solo** con migraciones versionadas en `apps/api/src/database/migrations/`, escritas con SQL explícito (`CHECK`, llaves foráneas, `timestamptz`, `ON CONFLICT`).
- Un `DataSource` compartido entre la app y el CLI de TypeORM. Como el proyecto es ESM (ADR-14), el CLI se ejecuta con `tsx`.
- Scripts: `pnpm db:migrate` (aplica), `pnpm db:migrate:revert` (revierte la última).

**Alternativa descartada**
**Prisma**: esquema declarativo y tipos generados, pero agrega un paso de generación (`prisma generate`) para el evaluador, y las restricciones `CHECK` hay que agregarlas a mano en el SQL de cada migración generada.

**Consecuencias**
El modelo físico (ADR-10) queda en SQL legible y defendible. Las consultas de la carga (ADR-05) se pueden escribir con el query builder o con SQL dentro de la misma transacción.

---

## ADR-05 · Carga inicial: proceso batch con staging y cuarentena

**Estado:** Aceptada · **Observaciones:** [CSV-01 a CSV-20](observaciones/03-datos-csv.md), [API-05](observaciones/02-contrato-api.md), [DB-05](observaciones/04-modelo-datos.md)

**Contexto**
El PDF exige cargar "todas las filas tal como vienen" sin perder ningún registro, pero también UPC único, campos obligatorios y la subcategoría dentro de la categoría correcta. El CSV tiene 120 filas, de las cuales unas 20 tienen problemas (duplicados, UPC dañados, campos vacíos, fechas inválidas, una fila con 10 columnas). No se pueden cumplir todas las reglas a la vez.

**Decisión**
Un proceso batch en una sola transacción, idempotente, con dos puntos de entrada:
- **Comando CLI** `pnpm load` (mecanismo principal).
- **`POST /load`** sin token, habilitado solo si `LOAD_ENDPOINT_ENABLED=true` (activado en el `.env.example`).

Pasos:
1. **Lectura:** parser CSV real (`csv-parse`), en el orden físico del archivo, guardando el número de línea.
2. **Staging:** cada fila se guarda tal como viene en `import_rows` (asociada a un `import_runs`), haya o no errores.
3. **Normalización segura:** `trim()` en todos los campos y códigos en mayúsculas. Nada más se corrige automáticamente.
4. **Validación**, de cada fila:

   | Regla | Resultado si falla |
   |---|---|
   | Exactamente 9 columnas | Rechazada |
   | UPC con exactamente 12 dígitos (`^[0-9]{12}$`) | Rechazada |
   | `CategoryCode` y `SubCategoryCode` presentes | Rechazada |
   | La subcategoría pertenece a la categoría (el prefijo de `SubCategoryCode` antes del `-` coincide con `CategoryCode`) | Rechazada |
   | Fechas con formato `YYYY-MM-DDTHH:mm:ssZ` y fecha real (sin desbordes como el 30 de febrero) | Rechazada |
   | UPC ya visto antes en el mismo archivo | Rechazada (gana la primera aparición) |
   | Fila idéntica a otra ya procesada | Rechazada como duplicado exacto |
   | `UpcDescription` vacía | Advertencia (se carga) |
   | Dígito verificador UPC-A inválido | Advertencia (se carga) |
   | `DateAdded` posterior a `UpdatedDate` | Advertencia (se carga) |

5. **Catálogo:** se crean categorías y subcategorías a partir de las filas válidas y se insertan los productos con `ON CONFLICT (upc_code) DO NOTHING`. Volver a ejecutar la carga no duplica nada ni sobrescribe ediciones hechas desde el front.
6. **Usuarios:** se crean o actualizan (de forma idempotente) `admin@prueba.local` y `manager@prueba.local` con la contraseña hasheada.
7. **Resumen:** se devuelve (y se imprime en el CLI) un resumen con categorías, subcategorías y productos creados y existentes, filas rechazadas y advertencias, cada una con su línea, `Id` del CSV y motivos.

La supuesta regla de "la subcategoría pertenece a la categoría por su prefijo" es una convención observada en el CSV (todas las subcategorías siguen el patrón `CAT-XXX`) y se documenta como supuesto.

**Alternativas descartadas**
- Forzar todas las filas al catálogo: rompe la integridad.
- Descartar en silencio las filas inválidas: incumple "no perder ningún registro".
- Reintentos automáticos: la carga es idempotente y transaccional; ante un fallo se hace rollback completo y basta con volver a ejecutarla. Esto reemplaza la idea inicial de "mecanismos de reintento".
- Corregir datos automáticamente (letra O por cero, deducir la categoría vacía): sería inventar datos de negocio. Se menciona como mejora posible.

**Consecuencias**
El catálogo tendrá menos de 120 productos y el resumen explica cada rechazo. Ninguna fila se pierde: todas quedan en `import_rows`.

---

## ADR-06 · Manejo de errores

**Estado:** Aceptada · **Observaciones:** [SEC-08](observaciones/01-seguridad.md), [API-06](observaciones/02-contrato-api.md)

**Contexto**
HU-02 CA10 pide devolver el mensaje técnico completo de los errores inesperados. Eso expone detalles internos (SQL, rutas, stack trace).

**Decisión**
- **Filtro global de excepciones** en la API con un formato único de respuesta:

  ```json
  {
    "statusCode": 400,
    "error": "Bad Request",
    "message": "Datos inválidos",
    "details": [{ "field": "upcCode", "message": "upcCode es obligatorio" }],
    "requestId": "a1b2c3…",
    "path": "/products",
    "timestamp": "2026-12-01T18:30:00Z"
  }
  ```

- Cada request recibe un `requestId` (header `X-Request-Id`, generado si no viene) que se devuelve en la respuesta y en los logs.
- Errores inesperados (500): el cliente recibe un mensaje genérico con el `requestId`; el detalle completo (stack incluido) se registra en el log. Con `NODE_ENV=development` el detalle también se incluye en la respuesta.
- Errores conocidos de la base de datos se traducen: `QueryFailedError` con código `23505` (violación de `UNIQUE`) → 409, `23503` (llave foránea) → 400, `EntityNotFoundError` → 404.
- Códigos: 400 validación, 401 sin token o token inválido, 403 rol insuficiente, 404 no existe, 409 UPC duplicado, 500 inesperado.
- En el front, los errores se muestran junto al campo correspondiente (400) o como aviso con el `requestId` (500).

**Alternativas descartadas**
Notificaciones de fallos críticos y estrategias de reintento generales: fuera del alcance de la prueba. Se mencionan como evolución (por ejemplo, alertas sobre los logs).

**Consecuencias**
Soporte identifica un error con el `requestId` sin que la respuesta exponga detalles internos.

---

## ADR-07 · Logging

**Estado:** Aceptada

**Contexto**
Se necesita poder diagnosticar errores y auditar operaciones. El PDF describe "una empresa" sin indicar su tamaño ni dónde se despliega; **se asume** (supuesto propio) una empresa pequeña, sin un equipo de operaciones dedicado. La API es ESM con NestJS 12, y eso condiciona cómo se instrumenta.

**Decisión**
- **Logs estructurados en JSON a stdout con `nestjs-pino`**, con el `requestId` del [ADR-06](#adr-06--manejo-de-errores) como id de la petición, método, ruta, código de estado, duración y el usuario del JWT.
- **Nunca** se registran contraseñas, tokens, el header `X-Jwt-Secret` ni la query string: el serializer escribe solo la ruta (`/auth/login`, sin `?password=`), y `authorization`, `x-jwt-secret` y las cookies se redactan.
- `/health` no se registra: el healthcheck lo consulta cada pocos segundos.
- **OpenTelemetry** como capa de instrumentación, independiente del proveedor, en `apps/api/src/observability/`:
  - `register.ts` es el **primer import de `main.ts`**: arranca el SDK antes de que se carguen `http` y `pg`. Si se carga después, las trazas no aparecen y nada avisa.
  - Instrumenta solo lo que usa la API: el servidor HTTP, PostgreSQL (`instrumentation-pg`, que engancha el `pg` que TypeORM carga con `require`) y el runtime de Node. Las consultas SQL quedan como spans hijos de la petición, con el texto parametrizado (sin valores).
  - **NestJS 12 no tiene instrumentación oficial**: es ESM, y `instrumentation-nestjs-core` e `instrumentation-express` no lo enganchan. `HttpRouteGuard` pone la ruta de Nest (`GET /products/:id`) en el span y en las métricas; sin él el span se llama solo `GET`. Es un guard, y no un interceptor, para que los 401 y 403 también queden agrupados por endpoint.
  - **Correlación con un `mixin` de pino**, que agrega `trace_id` y `span_id` a cada línea, y un destino que además exporta la línea por OTLP. No se usa `instrumentation-pino`, que parchea pino al cargarlo con `require` y en ESM no engancha.
  - **Redacción en las trazas:** la instrumentación HTTP guarda la URL en `url.query`; un `SpanProcessor` reemplaza `password`, `token` y `accessToken` por `[REDACTED]` antes de exportar. No se capturan headers ni cuerpos.
  - `/health` no se traza.
- **Configuración con las variables estándar** `OTEL_*`. `OTEL_SDK_DISABLED` es obligatoria, como el resto de las variables del proyecto, y en el `.env.example` vale `true`: sin el stack de observabilidad no instrumenta ni abre conexiones. Con `false` son obligatorias `OTEL_EXPORTER_OTLP_ENDPOINT` y `OTEL_SERVICE_NAME`; si falta alguna, la API no arranca y lo dice.
- **Rotación de logs en el compose:** los servicios declaran `logging: { driver: json-file, options: { max-size: "10m", max-file: "3" } }`, para que stdout no llene el disco del servidor.

**Decisión: el front (Next.js)**
- **El navegador nunca habla con el collector.** Envía sus eventos con `sendBeacon` a `POST /api/telemetry`, un route handler del propio front, que los registra como métricas de OpenTelemetry; el servidor de Next.js las exporta al collector junto con sus trazas (`src/instrumentation.ts`, el mecanismo oficial de Next.js). Así:
  - **TLS:** el envío usa el mismo origen y el mismo HTTPS que la página. Un navegador bloquea las peticiones a `http://collector:4318` desde un sitio `https://` (contenido mixto), y exponer el collector con su propio certificado obligaría a publicarlo en internet.
  - **Sin CORS ni credenciales en el navegador:** el collector no acepta orígenes externos ni tokens visibles en el JavaScript.
  - **El tramo servidor → collector** va por la red interna. En producción, si el collector está en otra máquina, `OTEL_EXPORTER_OTLP_ENDPOINT` usa `https://` (el exportador OTLP soporta TLS; una CA privada se agrega con `NODE_EXTRA_CA_CERTS`), o se pone un collector local en la misma máquina.
- **Qué se mide en el navegador:** Web Vitals (TTFB, FCP, LCP, INP y CLS, con `useReportWebVitals` de Next.js), páginas vistas, latencia y estado de cada llamada a la API vista desde el cliente (incluye la red, que la métrica del servidor no ve; estado 0 = sin conexión) y errores de JavaScript no capturados.
- **`/api/telemetry` es público** (el login también mide), así que valida todo contra listas cerradas: páginas y rutas conocidas (`/products/42` → `/products/[id]`), métricas y calificaciones de Web Vitals, métodos y rangos numéricos. Un valor libre en una etiqueta crearía una serie nueva en Prometheus por cada valor distinto. Cuerpo máximo de 16 KB y 50 eventos; responde siempre 204.
- El servidor de Next.js no traza `/api/telemetry` (un sampler lo descarta) y exporta las métricas de su runtime de Node.
- Mismas variables que la API, en `apps/web/.env`, con `OTEL_SERVICE_NAME=catalogo-web`.

**Alternativas descartadas**
- SDK web de OpenTelemetry o Grafana Faro en el navegador, exportando directo al collector: trazas del navegador y propagación de `traceparent` hasta la API, pero con el collector expuesto, CORS y el problema de TLS de arriba. La propagación además obliga a aceptar `traceparent` en el CORS de la API. Queda como evolución si hace falta seguir una petición desde el clic.
- `@opentelemetry/auto-instrumentations-node`: trae unas 40 instrumentaciones y detectores de nubes que no se usan, y las de Nest y Express no funcionan con NestJS 12 en ESM.
- Cargar el SDK con `node --import` y el hook de ESM: obliga a cambiar los scripts de `nest start`, y con `register` como primer import ya se trazan HTTP y PostgreSQL. Se retoma si upstream publica la instrumentación de NestJS 12 basada en ese hook.
- Agentes propietarios (Datadog, New Relic): atan el código a un proveedor.
- Escribir logs a archivo desde la aplicación: duplica lo que Docker ya hace y complica la rotación.

**Consecuencias**
Cada línea de log lleva su `trace_id`: con el `requestId` que reporta soporte se encuentra el log y, desde él, la traza completa (HTTP → consultas SQL). Cambiar de backend es configuración del collector ([ADR-08](#adr-08--monitoreo)), no código. Quien ya tenía un `.env` o un `apps/web/.env` tiene que agregar las variables `OTEL_*` de su `.env.example`.

---

## ADR-08 · Monitoreo

**Estado:** Aceptada · **Historia:** HU-E2 (extra)

**Contexto**
El extra HU-E2 pide un endpoint `/health` con el estado de la API y de la base de datos, usado como healthcheck en el compose. Además, la API exporta trazas, métricas y logs por OpenTelemetry ([ADR-07](#adr-07--logging)), y hace falta dónde verlos.

**Decisión**
- `GET /health` sin autenticación con `@nestjs/terminus`: verifica la conexión a PostgreSQL y devuelve 200 o 503. Es el `healthcheck` del servicio `api` del compose.
- **Despliegue estándar de OpenTelemetry: la API solo conoce un collector.** El perfil `observability` del compose levanta:
  - `otel-collector` (`otel/opentelemetry-collector-contrib`), que recibe OTLP/HTTP en el puerto 4318, protege su memoria con `memory_limiter`, agrupa en lotes y reenvía. Su configuración está en `infra/otel/collector.yaml`.
  - `lgtm` (`grafana/otel-lgtm`): Grafana en `http://localhost:3300` con **Tempo** (trazas), **Loki** (logs) y **Prometheus** (métricas) ya conectados entre sí.
- No arranca por defecto: `docker compose up -d` sigue levantando solo la base. Para verlo: `docker compose --profile observability up -d` y `OTEL_SDK_DISABLED=false`.
- Métricas disponibles: `http.server.request.duration` por ruta y código de respuesta (tasa, errores y latencia de cada endpoint), duración de las consultas a PostgreSQL, las del navegador (Web Vitals, llamadas a la API, errores de JavaScript) y las del runtime de Node de la API y del servidor de Next.js.
- **Dashboard "Catálogo de Productos UPC"**, versionado en `infra/grafana/dashboards/catalogo.json` y cargado por provisioning al arrancar Grafana:
  - API: peticiones por segundo, porcentaje de 5xx, rechazos 401 y 403, latencia p95 total y por ruta, y PostgreSQL (consultas por segundo, latencia p95 y pool de conexiones).
  - Front: Web Vitals p75 con los umbrales de Google (LCP < 2,5 s, INP < 200 ms, CLS < 0,1, FCP < 1,8 s, TTFB < 800 ms), páginas vistas, errores de la API vistos por el usuario, errores de JavaScript y latencia de la API desde el cliente.
  - Runtime de los dos procesos: retraso y uso del event loop, y heap.
  - Logs WARN y ERROR de la API (Loki) y trazas con 4xx, 5xx o más de 100 ms (Tempo). OpenTelemetry marca como error solo los 5xx de un servidor, así que los 4xx se filtran por código.
  - Se edita en el JSON: la interfaz no guarda los cambios (`allowUiUpdates: false`), para que el dashboard del repositorio sea la única versión.

**Para producción**
`grafana/otel-lgtm` está pensado para desarrollo y demos: guarda los datos dentro del contenedor y no tiene alta disponibilidad. En producción la API no cambia; solo cambian los exportadores del collector:

| Escenario | Backend detrás del collector |
|---|---|
| Plataforma con equipo de operaciones | Tempo, Loki y **Mimir** separados, con almacenamiento en objetos (S3) y Grafana aparte. Mimir reemplaza a Prometheus cuando hace falta escalar horizontalmente o guardar métricas por meses |
| Un solo VPS pequeño | **OpenObserve** en un contenedor, que recibe OTLP y guarda las tres señales con poca memoria |
| Sin infraestructura propia | Grafana Cloud, con el exportador del collector apuntando a su endpoint OTLP |

En cualquier escenario se suma un chequeo **externo** a `/health` con alertas (si el servidor se cae, un monitor alojado en él no avisa) y alertas mínimas por API caída y por aumento de respuestas 5xx.

**Alternativas descartadas**
- Enviar directo del SDK al backend, sin collector: más simple, pero cada cambio de backend, de muestreo o de filtrado toca la configuración de cada servicio. El collector deja eso fuera de la API.
- SigNoz, Uptrace y ELK: requieren ClickHouse o Elasticsearch y varios GB de RAM.
- Tempo, Loki y Mimir separados en el compose de la prueba: son varios contenedores sin beneficio en una sola máquina; se documentan como el despliegue de producción.

**Consecuencias**
Con un comando se ven en Grafana la traza de cada petición con sus consultas SQL, los logs correlacionados y las métricas por endpoint. El evaluador no necesita nada de esto para levantar el proyecto.

---

## ADR-09 · Seguridad: autenticación y autorización

**Estado:** Propuesta (sigue las propuestas de las observaciones `SEC-*` hasta que se registre su decisión final) · **Observaciones:** [SEC-01 a SEC-12](observaciones/01-seguridad.md)

**Contexto**
El PDF pide JWT HS256 y roles admin y manager, pero incluye prácticas inseguras redactadas por un PO no técnico. Lo que se evalúa es el criterio.

**Decisión**

| Tema | Lo que pide el PDF | Lo que se implementa |
|---|---|---|
| Secreto del JWT (SEC-01) | La API usa el secreto que envía el front en `X-Jwt-Secret` | La API firma y valida **solo** con su `JWT_SECRET`. `X-Jwt-Secret` se exige y se compara en tiempo constante; si no coincide, 401 |
| Login (SEC-02) | `GET /auth/login?username=&password=` | Se mantiene el GET (con `Cache-Control: no-store`) y se agrega `POST /auth/login`, que es el que usa el front |
| Expiración (SEC-03) | Sin expiración | Expira según `JWT_EXPIRES_IN` del `.env` (contradicción con el PDF documentada) |
| Contraseñas (SEC-04) | Legibles desde la base de datos | Hash con bcrypt (librería `bcryptjs`, sin compilación nativa) |
| Almacenamiento del token (SEC-05) | `localStorage` | `localStorage` (requisito), con CSP y sin `dangerouslySetInnerHTML` |
| Token en escrituras (SEC-06) | En el body (`token`) | El guard acepta `Authorization: Bearer` **o** el campo `token` del body; el campo se elimina antes de validar el DTO |
| Eliminar (SEC-07) | `GET /products/:id/delete` | `DELETE /products/:id` |
| Auditoría (SEC-09) | La envía el front | La asigna el servidor (usuario del JWT, hora actual) |
| Mensajes de login (SEC-10) | Distinguir usuario inexistente y contraseña incorrecta | Se cumple (decisión del 2026-12-01), con límite de intentos por IP con `@nestjs/throttler` (429) |
| CORS (SEC-11) | Cualquier origen | `CORS_ORIGIN` del `.env` (por defecto `http://localhost:3001`), con `X-Jwt-Secret` en `allowedHeaders` |

- **Implementación con los paquetes oficiales de NestJS 12** (decisión del 2026-12-01): `@nestjs/authentication` y `@nestjs/authorization`, en lugar de `@nestjs/jwt` y guards propios.
  - `TokenService.issue()` firma el token con `accessToken`: HS256, el `JWT_SECRET` de la API (mínimo 32 bytes, que exige el paquete), `iss` y `aud` propios y `ttl` = `JWT_EXPIRES_IN`. `refreshToken: false`: el PDF solo pide `{ accessToken }`, y sin refresh tokens no hace falta un almacén.
  - Payload: `{ sub, username, role, amr, iss, aud, jti, iat, exp }`. El rol va en el token porque el PDF lo pide y el front lo usa para ocultar acciones, pero **la API no confía en él**: `JwtAuth` (un `JwtBearerProvider`) vuelve a leer el usuario y su rol de la base en cada petición. Si a un usuario se le quita el rol admin, su token deja de servir para escribir aunque no haya expirado.
  - Las contraseñas siguen en bcrypt (`bcryptjs`): la carga ya las guarda así (HU-01 CA6). El `PasswordHasher` del paquete usa scrypt; cambiarlo implicaría volver a hashear.
  - El paquete solo lee `Authorization: Bearer`. Para el campo `token` del body (SEC-06), un middleware de Nest (corre después del parser JSON y antes de los guards) lo copia al header y lo quita del body.
  - Orden de los guards globales (D-10): `JwtSecretGuard` (401), `AuthenticationGuard` (401) y `AuthorizationGuard` (403). El de autenticación se registra con `globalGuard: false` y `APP_GUARD` para que corra después del de `X-Jwt-Secret`.
  - Autorización con **políticas** en lugar de `@Roles`: `@Can(ProductPolicy, 'create')`. Una ruta sin `@Can()` ni `@Public()` **se deniega por defecto**; olvidar declarar una ruta nueva no la deja abierta.
  - Los 401 y 403 de los paquetes traen mensajes en inglés; el filtro global los traduce y les agrega el `requestId` (ADR-06).

**Consecuencias**
Cada desviación del PDF queda explicada en "Supuestos y decisiones" y se defiende con la observación correspondiente. El contrato visible (rutas, header, formato de respuesta) se mantiene donde no implica un riesgo.

---

## ADR-10 · Modelo de datos físico

**Estado:** Aceptada (implementada en la migración `CreateCatalogSchema1796157000000`) · **Observaciones:** [DB-01 a DB-08](observaciones/04-modelo-datos.md)

**Decisión**

| Tabla | Columnas principales | Restricciones |
|---|---|---|
| `categories` | `id`, `code`, `name` (nullable) | `code` único |
| `subcategories` | `id`, `code`, `name` (nullable), `category_id` | `code` único; FK a `categories` |
| `products` | `id`, `source_id` (Id del CSV, nullable), `upc_code char(12)`, `upc_description` (nullable), `subcategory_id`, `created_at`, `updated_at` (`timestamptz`), `created_by`, `updated_by` (`varchar`) | `upc_code` único con `CHECK (upc_code ~ '^[0-9]{12}$')`; FK a `subcategories` |
| `users` | `id`, `username`, `password_hash`, `role` (enum `admin`/`manager`) | `username` único |
| `import_runs` | `id`, `started_at`, `finished_at`, `summary` (`jsonb`) | — |
| `import_rows` | `id`, `run_id`, `line_number`, `raw` (texto original), `status` (`loaded`/`skipped`/`rejected`), `reasons` (`jsonb`), `warnings` (`jsonb`) | FK a `import_runs` |

- **UPC como `char(12)`**, no como número: se conservan los ceros a la izquierda (DB-01). Alternativa documentada para la defensa: `bigint` formateado siempre a 12 dígitos.
- La categoría del producto se deriva de su subcategoría (sin dato redundante); la API valida que el `categoryCode` recibido coincida (DB-03).
- `created_by` y `updated_by` son texto porque los usuarios del CSV no existen en el sistema (DB-04).
- Nombres de categorías y subcategorías: columna opcional; si hay tiempo, se completa con un diccionario documentado como supuesto (DB-02).
- Borrado físico (DB-08).

**Detalles de la implementación**
- Llaves primarias `integer GENERATED ALWAYS AS IDENTITY`: la base genera el id y rechaza uno manual.
- Restricciones con nombre explícito (`pk_`, `uq_`, `fk_`, `ck_`, `ix_`), para que un error de la base se traduzca a un mensaje claro (ADR-06).
- Códigos en mayúsculas impuestos por la base: `CHECK (code ~ '^[A-Z0-9]+$')` en categorías y `'^[A-Z0-9]+-[A-Z0-9]+$'` en subcategorías. La pertenencia de la subcategoría a la categoría se valida en el servicio (DB-03, opción A).
- `created_at`, `updated_at`, `created_by` y `updated_by` son obligatorios en `products`; las fechas tienen `DEFAULT now()`. No hay `CHECK (updated_at >= created_at)`: CSV-19 se carga con advertencia.
- `users` agrega `created_at` y `updated_at`; `import_runs` guarda el archivo de origen (`source_file`); `import_rows` es única por `(run_id, line_number)` y se borra en cascada con su ejecución.
- Enums de PostgreSQL: `user_role` (`admin`, `manager`) e `import_row_status` (`loaded`, `skipped`, `rejected`).
- Las migraciones aplicadas se registran en `typeorm_migrations`. `pnpm db:migrate:revert` deshace la última.

---

## ADR-11 · Contrato de la API

**Estado:** Propuesta · **Observaciones:** [API-01 a API-08](observaciones/02-contrato-api.md)

| Método | Ruta | Auth | Rol | Notas |
|---|---|---|---|---|
| GET | `/auth/login?username=&password=` | — | — | Contrato del PDF; responde `{ accessToken }` |
| POST | `/auth/login` | — | — | Body `{ username, password }`; lo usa el front |
| GET | `/products` | Bearer | admin, manager | Lista completa |
| GET | `/products/:id` | Bearer | admin, manager | `:id` = id interno; 404 si no existe |
| POST | `/products` | Bearer o `token` en body | admin | 201; 400 por campo; 409 si el UPC existe |
| PUT | `/products/:id` | Bearer o `token` en body | admin | Reemplazo completo con el mismo DTO de creación |
| DELETE | `/products/:id` | Bearer o `token` en body | admin | 204 |
| GET | `/categories` | Bearer | admin, manager | Solo lectura |
| GET | `/categories/:categoryCode/subcategories` | Bearer | admin, manager | Solo lectura |
| POST | `/load` | — | — | Solo si `LOAD_ENDPOINT_ENABLED=true` |
| GET | `/health` | — | — | HU-E2 |

- Todas las rutas, salvo `/health`, exigen el header `X-Jwt-Secret` (ADR-09).
- Producto en las respuestas (camelCase): `{ id, upcCode, upcDescription, categoryCode, subCategoryCode, dateAdded, updatedDate, addedBy, modifiedBy }`.
- Body de creación y edición: `{ upcCode, upcDescription?, categoryCode, subCategoryCode, token? }`. Los campos de auditoría que envíe el cliente se ignoran.
- Fechas: `YYYY-MM-DDTHH:mm:ssZ` en UTC, **sin milisegundos** (serializador propio; `toISOString()` no sirve tal cual).
- Códigos de categoría y subcategoría se normalizan a mayúsculas; el UPC debe tener exactamente 12 dígitos (sin validar el dígito verificador).
- `ValidationPipe` global con `whitelist: true` y `transform: true`.

---

## ADR-12 · Arquitectura del frontend

**Estado:** Propuesta · **Observaciones:** SEC-01, SEC-05, API-01

**Decisión**
- **Next.js 16 (App Router) + TypeScript + Tailwind**, en el puerto 3001. Las pantallas autenticadas son componentes cliente: el token vive en `localStorage`, que solo existe en el navegador.
- Como el navegador llama directamente a la API, la URL se lee de `NEXT_PUBLIC_API_URL` en `apps/web/.env`.
- Pantallas: `/login`, `/products` (tabla con UpcDescription, UpcCode, Categoría, SubCategoría, fecha de alta y de modificación), `/products/[id]` (detalle), `/products/new` y `/products/[id]/edit` (formulario), confirmación antes de eliminar.
- **Cliente HTTP único** (`lib/api.ts`) que agrega `Authorization`, `X-Jwt-Secret` y, en escrituras, el campo `token`; ante un 401 limpia la sesión y redirige a `/login`.
- **Contexto de sesión** que decodifica el JWT para conocer el rol: el manager no ve crear, editar ni eliminar.
- **Rutas de escritura protegidas por rol:** `/products/new` y `/products/[id]/edit` verifican el rol del token; si es manager, redirigen a `/products` con «No tienes permisos para esta acción» sin llamar a la API (HU-04 CA3, CU-06 A4, CU-07 A5). La API sigue respondiendo 403 de todas formas.
- Formulario: categorías y subcategorías desde la API, con la subcategoría dependiente de la categoría (HU-E3: al cambiar la categoría se recargan las subcategorías y se limpia la selección). Validación de obligatorios en el cliente y aviso temprano de UPC duplicado usando la lista ya cargada; la API sigue siendo la que garantiza la regla (409).
- El secreto se lee de `NEXT_PUBLIC_JWT_SECRET` como pide el PDF (riesgo documentado en SEC-01). **Evolución, si hay tiempo:** route handlers de Next.js como BFF que agreguen `X-Jwt-Secret` del lado servidor para que el secreto no llegue al navegador.
- UI simple y accesible (por ejemplo Tailwind); sin librerías de estado global.

---

## ADR-13 · Estrategia de pruebas

**Estado:** Aceptada (runner) · Propuesta (cobertura) · **Historia:** HU-E1 (extra)

**Contexto**
HU-E1 pide "pruebas con Jest". NestJS 12 genera proyectos ESM con **Vitest** como runner por defecto; Jest sobre ESM requiere `--experimental-vm-modules` y configuración adicional de `ts-jest`, con riesgo de consumir tiempo de la prueba.

**Decisión**
- **Vitest**, ejecutable con `pnpm test` desde la raíz. La API de pruebas es la misma de Jest (`describe`, `it`, `expect`, mocks con `vi.fn()` en lugar de `jest.fn()`), así que las pruebas se leen igual. Desviación de HU-E1 justificada en "Supuestos y decisiones".
- Alternativas descartadas: NestJS 11 en CommonJS con Jest (cumple la letra, pero con una versión anterior del framework) y Jest en modo ESM (frágil).
- Mínimo requerido por HU-E1: campos obligatorios, UPC único, login y permisos por rol.
- Además, por su valor en la defensa: el validador de filas del CSV (una prueba por cada tipo de problema de `observaciones/03-datos-csv.md`) y el serializador de fechas.
- Pruebas unitarias de servicios y guards con el repositorio simulado; e2e con Supertest contra la base de datos del compose solo si sobra tiempo.

---

## ADR-14 · NestJS 12 en ESM

**Estado:** Aceptada

**Contexto**
`nest new` (CLI 12) genera un proyecto ESM (`"type": "module"`, imports relativos con extensión `.js`, `import.meta.dirname` en lugar de `__dirname`), con Vitest y oxlint. Además agrega por defecto `@nestjs/observe` (envía trazas, logs y errores a un servicio externo) y `@nestjs/mau` (despliegue en la nube de Nest).

**Decisión**
- Usar **NestJS 12** tal como lo genera el CLI: ESM, Vitest (ADR-13) y oxlint.
- **Quitar `@nestjs/observe` y `@nestjs/mau`**: la telemetría no debe salir hacia un tercero sin una decisión explícita (la observabilidad se resuelve con OpenTelemetry en el ADR-07, independiente del proveedor) y el despliegue está fuera del alcance.
- La API escucha en `API_PORT` (3000 por defecto).

**Alternativa descartada**
NestJS 11 en CommonJS: más documentación disponible y Jest por defecto, pero es la versión anterior del framework.

**Consecuencias**
Las librerías se eligen verificando su compatibilidad con ESM. El CLI de TypeORM se ejecuta con `tsx` (ADR-04).
