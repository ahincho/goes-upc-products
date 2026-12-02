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
| [08](#adr-08--monitoreo) | Liveness y readiness con Terminus (UP, DEGRADED, DOWN), autoheal y collector de OpenTelemetry con Grafana (Tempo, Loki, Prometheus) | Aceptada |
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
- **pnpm 12** fijado con `"packageManager": "pnpm@12.15.0"`; el evaluador lo activa con `corepack enable` (Node 22 todavía incluye corepack). Desde Node 25, corepack ya no viene con Node: el README indica instalar pnpm con `npm install -g pnpm@12.15.0`.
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
- **`POST /load`** para volver a ejecutar la carga, **solo con sesión de administrador** (API-05). La primera carga, que crea los usuarios, se hace con el comando.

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
- Errores inesperados (500): el cliente recibe un mensaje genérico con el `requestId`; el detalle completo (stack incluido) se registra en el log. El detalle nunca va en la respuesta, en ningún entorno (SEC-08).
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
- **Nunca** se registran contraseñas, tokens ni la cookie de sesión: los serializers escriben solo método, ruta sin query string y código de estado, sin headers ni body, y `authorization`, `cookie` y `set-cookie` se redactan por si un log los agrega.
- `/health` no se registra: el healthcheck lo consulta cada pocos segundos.
- **OpenTelemetry** como capa de instrumentación, independiente del proveedor, en `apps/api/src/observability/`:
  - `register.ts` es el **primer import de `main.ts`**: arranca el SDK antes de que se carguen `http` y `pg`. Si se carga después, las trazas no aparecen y nada avisa.
  - Instrumenta solo lo que usa la API: el servidor HTTP, PostgreSQL (`instrumentation-pg`, que engancha el `pg` que TypeORM carga con `require`) y el runtime de Node. Las consultas SQL quedan como spans hijos de la petición, con el texto parametrizado (sin valores).
  - **NestJS 12 no tiene instrumentación oficial**: es ESM, y `instrumentation-nestjs-core` e `instrumentation-express` no lo enganchan. `HttpRouteGuard` pone la ruta de Nest (`GET /products/:id`) en el span y en las métricas; sin él el span se llama solo `GET`. Es un guard, y no un interceptor, para que los 401 y 403 también queden agrupados por endpoint.
  - **Correlación con un `mixin` de pino**, que agrega `trace_id` y `span_id` a cada línea, y un destino que además exporta la línea por OTLP. No se usa `instrumentation-pino`, que parchea pino al cargarlo con `require` y en ESM no engancha.
  - **Redacción en las trazas:** la instrumentación HTTP guarda la URL en `url.query`; un `SpanProcessor` reemplaza `password`, `token` y `accessToken` por `[REDACTED]` antes de exportar, por si un cliente los envía ahí. No se capturan headers (la cookie de sesión) ni cuerpos (las credenciales del login).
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
- **Una traza desde el clic hasta el SQL, sin SDK en el navegador.**
  - **En el navegador:** el cliente HTTP genera para cada llamada un trace id y un span id aleatorios y los envía en el header W3C `traceparent`. La API lo acepta en el CORS y su span `SERVER` queda como hijo de ese span.
  - **El evento de la llamada:** lleva esos IDs, el inicio y la duración. El servidor de Next.js arma con ellos un span `CLIENT` y lo exporta al collector con el servicio `catalogo-web-browser` (`src/lib/browser-spans.ts`).
  - **En Tempo:** se ve `catalogo-web-browser GET /products` → `catalogo-api GET /products` → `pg.query`. La diferencia entre las dos duraciones es la red, el preflight de CORS y el navegador.
  - **Validación:** los IDs deben ser hex W3C, no nulos, y el inicio debe quedar a menos de un día del reloj del servidor. Si la traza es inválida, la métrica de la llamada se registra igual, sin span.
- Mismas variables que la API, en `apps/web/.env`, con `OTEL_SERVICE_NAME=catalogo-web`.
- **Pruebas del front:** Vitest cubre la validación de `/api/telemetry` (páginas, rutas, eventos, trazas) y el armado del span del navegador. `pnpm test` corre las de la API y las del front.

**Alternativas descartadas**
- SDK web de OpenTelemetry o Grafana Faro en el navegador, exportando directo al collector: daría además spans del render y de la carga de recursos, pero con el collector expuesto, CORS y el problema de TLS de arriba. Para seguir una llamada desde el navegador alcanza con `traceparent` y el span que arma el servidor de Next.js.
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
- **Salud con `@nestjs/terminus`, sin autenticación, en dos sondas** y con tres estados:

  | Endpoint | Pregunta | Revisa | Estados |
  |---|---|---|---|
  | `GET /health/live` | ¿El proceso está vivo? | Que responda y que su heap no pase de 512 MB | `UP` (200) o `DOWN` (503) |
  | `GET /health/ready` | ¿Puede atender? | PostgreSQL (crítico) y, con la telemetría encendida, el collector (no crítico, por TCP) | `UP` o `DEGRADED` (200), `DOWN` (503) |
  | `GET /health` | Lo que pide HU-E2 | Lo mismo que `/health/ready` | Ídem |

  - **DEGRADED** significa que cayó una dependencia sin la que la API sigue atendiendo. Con el collector caído se pierde la telemetría, no el catálogo. Responde 200 para que un balanceador no saque la API de servicio.
  - **DOWN** significa que algo impide atender. Sin PostgreSQL no hay ningún endpoint útil, así que la base cuenta como crítica aunque sea una conexión externa.
  - El cuerpo es `{ status, checks: { <dependencia>: { status, responseTime } } }`. El mensaje de error de cada dependencia trae hosts y puertos internos: va al log (WARN con el detalle de Terminus), no a la respuesta pública.
- **Reinicio automático en Docker.** El healthcheck del servicio `api` usa el **liveness**, no el readiness: con la base caída, reiniciar la API no arregla nada, y la API se reconecta sola cuando la base vuelve.
  - Docker Compose no reinicia un contenedor `unhealthy`. `restart` solo actúa cuando el proceso termina, y un proceso colgado no termina.
  - Por eso el perfil `app` suma **`autoheal`**, que reinicia los contenedores con la etiqueta `autoheal=true` cuando quedan `unhealthy` (3 fallos seguidos, uno cada 10 s).
  - En la imagen, Node corre como PID 1 (`exec`) para recibir el SIGTERM y cerrar ordenadamente.
  - autoheal monta el socket de Docker, que equivale a control total del host. Se acepta solo en el compose local. En producción reinicia el orquestador: la `livenessProbe` y la `readinessProbe` de Kubernetes apuntan a estas mismas rutas, y Swarm o ECS usan el healthcheck de la imagen.
- **Despliegue estándar de OpenTelemetry: la API solo conoce un collector.** El perfil `observability` del compose levanta:
  - `otel-collector` (`otel/opentelemetry-collector-contrib`), que recibe OTLP/HTTP en el puerto 4318, protege su memoria con `memory_limiter`, agrupa en lotes y reenvía. Su configuración está en `infra/otel/collector.yaml`.
  - `lgtm` (`grafana/otel-lgtm`): Grafana en `http://localhost:3300` con **Tempo** (trazas), **Loki** (logs) y **Prometheus** (métricas) ya conectados entre sí.
- No arranca por defecto: `docker compose up -d` sigue levantando solo la base. Para verlo: `docker compose --profile observability up -d` y `OTEL_SDK_DISABLED=false`.
- **Acceso y datos del stack local:**
  - **Red:** Grafana (3300), OTLP (4318) y el estado del collector (13133) se publican solo en `127.0.0.1`, como la base y la API.
  - **Acceso a Grafana:** la imagen trae el acceso anónimo con rol Admin. Aquí el anónimo es Viewer: ve los dashboards y no edita nada.
  - **Usuario admin:** su contraseña sale de `GRAFANA_ADMIN_PASSWORD` y es obligatoria. La valida el arranque del contenedor, porque un `${VAR:?}` del compose rompería todos los comandos, también el de la base sola.
  - **Persistencia:** las métricas, los logs, las trazas y la base de Grafana viven en el volumen `lgtm-data` y sobreviven a recrear el contenedor. El dashboard no depende del volumen: se carga del repositorio en cada arranque.
  - **Estado del collector:** su imagen no trae shell ni cliente HTTP, así que Docker no puede ejecutarle un healthcheck. La extensión `health_check` publica su estado en `127.0.0.1:13133`, y la API lo ve como `DEGRADED` en el readiness.
- Métricas disponibles: `http.server.request.duration` por ruta y código de respuesta (tasa, errores y latencia de cada endpoint), duración de las consultas a PostgreSQL, las del navegador (Web Vitals, llamadas a la API, errores de JavaScript) y las del runtime de Node de la API y del servidor de Next.js.
- **Métrica de salud `health.status`** (en Prometheus, `health_status`): el readiness exportado como número (2 `UP`, 1 `DEGRADED`, 0 `DOWN`), con una serie global (`health_check="readiness"`) y una por dependencia (`database`, `telemetryCollector`).
  - Se evalúa en cada lectura del exportador (cada 15 s), no cuando alguien llama a `/health/ready`, así que no depende de que un monitor lo consulte.
  - La API registra un log en cada cambio de estado, no uno cada 15 s.
  - Si la serie deja de llegar, la API está caída, tiene la telemetría apagada o no hay collector. Con el collector caído tampoco llegan métricas, así que su caída no se ve como `DEGRADED`. Para distinguirla, el collector envía sus propias métricas directo a Grafana, fuera de sus pipelines (`service.telemetry` en `infra/otel/collector.yaml`). Si dejan de llegar, el collector está caído.
- **Dashboard "Catálogo de Productos UPC"**, versionado en `infra/grafana/dashboards/catalogo.json` y cargado por provisioning al arrancar Grafana:
  - Salud: estado actual del readiness y de PostgreSQL según la API (`UP`, `DEGRADED`, `DOWN` o `SIN DATOS`), estado del collector según sus propias métricas (`UP` o `DOWN`) e historial del readiness.
  - API: peticiones por segundo, porcentaje de 5xx, rechazos 401 y 403, latencia p95 total y por ruta, y PostgreSQL (consultas por segundo, latencia p95 y pool de conexiones).
  - Front: Web Vitals p75 con los umbrales de Google (LCP < 2,5 s, INP < 200 ms, CLS < 0,1, FCP < 1,8 s, TTFB < 800 ms), páginas vistas, errores de la API vistos por el usuario, errores de JavaScript y latencia de la API desde el cliente.
  - Runtime de Node.js en dos filas, una por proceso: la API (`catalogo-api`) y el servidor de Next.js (`catalogo-web`). Cada una muestra el retraso y el uso del event loop y el heap. Cada proceso tiene su propio event loop, y mezclarlos en un panel escondía cuál se bloqueaba. El código del navegador no corre en ninguno de los dos.
  - Logs WARN y ERROR de la API (Loki) y trazas con 4xx, 5xx o más de 100 ms (Tempo). OpenTelemetry marca como error solo los 5xx de un servidor, así que los 4xx se filtran por código.
  - Se edita en el JSON: la interfaz no guarda los cambios (`allowUiUpdates: false`), para que el dashboard del repositorio sea la única versión.
- **Alertas versionadas** en `infra/grafana/provisioning/alerts.yaml`, cargadas por provisioning igual que el dashboard. Grafana no deja editarlas en la interfaz.

  | Alerta | Condición | Espera | Severidad |
  |---|---|---|---|
  | Collector de telemetría caído | Sin las métricas propias del collector por más de 1 minuto | 1 min | warning |
  | API caída o sin reportar | Readiness `DOWN`, o sin la métrica de salud con el collector en pie | 1 min | critical |
  | API degradada | Readiness `DEGRADED` | 5 min | warning |
  | Respuestas 5xx por encima del 5 % | Proporción de 5xx en los últimos 5 minutos | 5 min | critical |
  | Latencia p95 por encima de 1 s | p95 de todas las rutas en los últimos 5 minutos | 10 min | warning |

  - **Envío por correo.** El mismo archivo define el contact point "Correo del equipo" y la política de envío: un correo por alerta, otro cuando se resuelve, y una repetición cada 4 h si sigue activa.
    - El destinatario sale de `ALERT_EMAIL_TO` y el servidor, de `SMTP_HOST`, `SMTP_USER`, `SMTP_PASSWORD` y `SMTP_FROM`. Todas son obligatorias, menos el usuario y la contraseña, y las valida `infra/grafana/entrypoint.sh` antes de arrancar Grafana.
    - En local, el perfil levanta **Mailpit**, un SMTP de prueba que guarda los correos sin enviarlos y los muestra en `http://localhost:8025`. Con un proveedor real basta cambiar esas variables.
  - **Sin falsas alarmas cuando cae el collector.** Con el collector caído no llega nada de la API. Por eso "API caída" solo se evalúa cuando el collector sí reporta, y sin datos conserva su último estado (`KeepLast`): no se dispara en falso ni se da por resuelta una caída que no se puede ver.
  - **Por qué el collector envía sus métricas directo a Grafana.** Así no hace falta reemplazar la configuración de Prometheus de la imagen `otel-lgtm`, que no tiene scrapes.

**Para producción**
`grafana/otel-lgtm` está pensado para desarrollo y demos: guarda todo en un solo volumen local y no tiene alta disponibilidad.

- **Retención local:** 7 días para las métricas (Prometheus) y las trazas (Tempo), con argumentos que los scripts de la imagen pasan a cada proceso (`PROMETHEUS_EXTRA_ARGS` y `TEMPO_EXTRA_ARGS` en el compose).
  - Loki no tiene flag para el período de retención, solo su archivo de configuración. Los logs se guardan hasta borrar el volumen (`down -v`).
  - En producción, la retención de las tres señales se configura en el backend.
- **Muestreo:** hoy se guarda el 100 % de las trazas, porque con el tráfico de la prueba sobra. Con más tráfico, se muestrea en el collector y no en la API:
  - el procesador `tail_sampling` guarda siempre las trazas con error o lentas y un porcentaje del resto;
  - o `probabilistic_sampler` guarda un porcentaje fijo.

  Las métricas no dependen del muestreo: se calculan sobre todas las peticiones.

En producción la API no cambia; solo cambian los exportadores del collector:

| Escenario | Backend detrás del collector |
|---|---|
| Plataforma con equipo de operaciones | Tempo, Loki y **Mimir** separados, con almacenamiento en objetos (S3) y Grafana aparte. Mimir reemplaza a Prometheus cuando hace falta escalar horizontalmente o guardar métricas por meses |
| Un solo VPS pequeño | **OpenObserve** en un contenedor, que recibe OTLP y guarda las tres señales con poca memoria |
| Sin infraestructura propia | Grafana Cloud, con el exportador del collector apuntando a su endpoint OTLP |

En cualquier escenario se suma un chequeo **externo** a `/health/ready` con alertas (`DEGRADED` avisa, `DOWN` despierta a alguien) (si el servidor se cae, un monitor alojado en él no avisa), y las variables `SMTP_*` apuntan a un proveedor de correo real en vez de Mailpit.

**Alternativas descartadas**
- Enviar directo del SDK al backend, sin collector: más simple, pero cada cambio de backend, de muestreo o de filtrado toca la configuración de cada servicio. El collector deja eso fuera de la API.
- SigNoz, Uptrace y ELK: requieren ClickHouse o Elasticsearch y varios GB de RAM.
- Tempo, Loki y Mimir separados en el compose de la prueba: son varios contenedores sin beneficio en una sola máquina; se documentan como el despliegue de producción.

**Consecuencias**
Con un comando se ven en Grafana la traza de cada petición con sus consultas SQL, los logs correlacionados y las métricas por endpoint. El evaluador no necesita nada de esto para levantar el proyecto.

---

## ADR-09 · Seguridad: autenticación y autorización

**Estado:** Aceptada · **Observaciones:** [SEC-01 a SEC-12](observaciones/01-seguridad.md)

**Contexto**
El PDF pide JWT HS256 y roles admin y manager, pero incluye prácticas inseguras redactadas por un PO no técnico. Lo que se evalúa es el criterio. Una primera implementación cumplía varias de esas prácticas "mitigadas" (login por `GET` con `no-store`, `X-Jwt-Secret` comparado, token en el body copiado al header). Se descartó (2026-12-01): **una trampa mitigada sigue siendo una trampa**. Ninguna se implementa.

**Decisión**

| Tema | Lo que pide el PDF | Lo que se implementa |
|---|---|---|
| Secreto del JWT (SEC-01) | El front envía `JWT_SECRET` en `X-Jwt-Secret` desde `NEXT_PUBLIC_JWT_SECRET`, y la API firma con él | El secreto solo existe en la API. No hay header `X-Jwt-Secret` ni variable pública |
| Login (SEC-02) | `GET /auth/login?username=&password=` | Solo `POST /auth/login` con las credenciales en el body. El `GET` no existe (404) |
| Expiración (SEC-03) | Sin expiración | Expira según `JWT_EXPIRES_IN` (`8h`) |
| Contraseñas (SEC-04) | Legibles desde la base de datos | Hash con bcrypt (`bcryptjs`, sin compilación nativa) |
| Almacenamiento (SEC-05) | `localStorage` | Cookie `catalogo_session` httpOnly, `SameSite=Strict`, `Secure` en producción, emitida y borrada por la API |
| Token en escrituras (SEC-06) | En el body (`token`) | Solo la cookie. Un `token` en el body no autentica nada |
| Eliminar (SEC-07) | `GET /products/:id/delete` | `DELETE /products/:id` |
| Auditoría (SEC-09) | La envía el front | La asigna la API (usuario de la sesión, hora actual); si el cliente la envía, 400 |
| Mensajes de login (SEC-10) | Distinguir usuario inexistente y contraseña incorrecta | «Usuario o contraseña incorrectos» en los dos casos; con un usuario inexistente se compara contra un hash ficticio para que el tiempo de respuesta sea el mismo. Límite de 10 intentos por minuto por IP (429) |
| CORS (SEC-11) | Cualquier origen | Solo `CORS_ORIGIN`, con `credentials: true` para la cookie |

- **Paquetes oficiales de NestJS 12**: `@nestjs/authentication` y `@nestjs/authorization`.
  - `TokenService.issue()` firma el JWT con `accessToken`: HS256, el `JWT_SECRET` de la API (mínimo 32 bytes), `iss` y `aud` propios y `ttl` = `JWT_EXPIRES_IN`. `refreshToken: false`: sin refresh tokens no hace falta un almacén.
  - `CookieJwtAuth` (un `AuthenticationProvider`) lee el JWT de la cookie, lo verifica con `JwtVerifier` y **vuelve a leer el usuario y su rol de la base** en cada petición: el rol del token no se usa para autorizar.
  - `AuthenticationGuard` global: toda ruta exige sesión salvo `@Public()` (login, logout y `/health`).
  - Autorización con **políticas**: `@Can(CatalogPolicy, 'manage')`. Una ruta sin `@Can()` ni `@Public()` **se deniega por defecto**.
  - Los 401 y 403 de los paquetes traen mensajes en inglés; el filtro global los traduce y les agrega el `requestId` (ADR-06).
- **CSRF:** la cookie es `SameSite=Strict`, así que el navegador no la envía en peticiones que se originan en otro sitio. El front (`localhost:3001`) y la API (`localhost:3000`) son el mismo sitio, porque el puerto no cuenta. En producción, front y API deben compartir dominio.
- **Logout:** el navegador no puede borrar una cookie httpOnly; `POST /auth/logout` la borra y además **revoca el token** (OWASP A07). Un JWT sigue siendo válido hasta su `exp`, así que la API guarda su `jti` en `revoked_tokens` hasta entonces y `CookieJwtAuth` lo rechaza con 401 «La sesión se cerró; inicia sesión de nuevo»: una copia de la cookie deja de servir. Se revoca solo esa sesión; las de otros navegadores con el mismo usuario siguen. Se descartó una versión de sesión por usuario (`session_version`), que cierra todas sus sesiones a la vez: con los usuarios de prueba compartidos, un logout desconectaría a todos. Las revocaciones vencidas se purgan en cada logout. Un token sin `jti` no se acepta, porque no se podría revocar.

**Consecuencias**
El contrato visible se aparta del PDF en el login (`POST` y cookie en lugar de `GET` y `{ accessToken }`) y en la ausencia de `X-Jwt-Secret`; cada desviación está en "Supuestos y decisiones" del README. Los clientes HTTP (curl, Postman) usan la cookie: curl con `-c` y `-b`, Postman la reenvía solo.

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

**Estado:** Aceptada · **Observaciones:** [API-01 a API-09](observaciones/02-contrato-api.md)

| Método | Ruta | Sesión | Rol | Notas |
|---|---|---|---|---|
| POST | `/auth/login` | — | — | Body `{ username, password }`; responde `{ user, expiresIn }` y la cookie de sesión |
| POST | `/auth/logout` | — | — | 204; borra la cookie y revoca el token |
| GET | `/auth/me` | Sí | admin, manager | El usuario de la sesión |
| GET | `/products` | Sí | admin, manager | Lista completa |
| GET | `/products/:id` | Sí | admin, manager | `:id` = id interno; 404 si no existe |
| POST | `/products` | Sí | admin | 201; 400 por campo; 409 si el UPC existe |
| PUT | `/products/:id` | Sí | admin | Reemplazo completo con el mismo DTO de creación |
| DELETE | `/products/:id` | Sí | admin | 204 |
| GET | `/categories` | Sí | admin, manager | Solo lectura |
| GET | `/categories/:categoryCode/subcategories` | Sí | admin, manager | Solo lectura |
| POST | `/load` | Sí | admin | Vuelve a ejecutar la carga (API-05) |
| GET | `/health`, `/health/ready` | — | — | HU-E2. Readiness: `UP`, `DEGRADED` (200) o `DOWN` (503) |
| GET | `/health/live` | — | — | Liveness: healthcheck del contenedor |

- Producto en las respuestas (camelCase): `{ id, upcCode, upcDescription, categoryCode, categoryName, subCategoryCode, dateAdded, updatedDate, addedBy, modifiedBy }`.
- Body de creación y edición: `{ upcCode, upcDescription?, categoryCode, subCategoryCode }`. Cualquier otro campo, incluidos los de auditoría y `token`, responde 400 (`forbidNonWhitelisted`).
- Fechas: `YYYY-MM-DDTHH:mm:ssZ` en UTC, **sin milisegundos** (serializador propio; `toISOString()` no sirve tal cual).
- Códigos de categoría y subcategoría se normalizan a mayúsculas; el UPC debe tener exactamente 12 dígitos (sin validar el dígito verificador).
- El UPC único lo garantiza la restricción `UNIQUE` de la base: 409 al crear o editar (API-01). No hay un endpoint para validarlo antes.
- `ValidationPipe` global con `whitelist`, `forbidNonWhitelisted`, `transform` y un error por campo.

---

## ADR-12 · Arquitectura del frontend

**Estado:** Aceptada · **Observaciones:** SEC-01, SEC-05, SEC-06, API-01

**Decisión**
- **Next.js 16 (App Router) + TypeScript + Tailwind**, en el puerto 3001. Las pantallas autenticadas son componentes cliente.
- El navegador llama directamente a la API; la URL se lee de `NEXT_PUBLIC_API_URL` en `apps/web/.env`. **Ninguna otra variable pública**: el front no conoce ningún secreto.
- Pantallas: `/login`, `/products` (tabla con UpcDescription, UpcCode, Categoría, SubCategoría, fecha de alta y de modificación), `/products/[id]` (detalle), `/products/new` y `/products/[id]/edit` (formulario), confirmación antes de eliminar.
- **Cliente HTTP único** (`lib/api.ts`) con `credentials: 'include'`: la cookie de sesión viaja sola. No agrega headers de autenticación ni campos `token`. Ante un 401 de una ruta protegida vuelve a `/login` con el motivo.
- **Contexto de sesión**: el usuario y su rol salen de `GET /auth/me` (la cookie no es legible desde JavaScript). El manager no ve crear, editar ni eliminar. El cierre de sesión se avisa a las otras pestañas con `BroadcastChannel`.
- **Rutas de escritura protegidas por rol:** `/products/new` y `/products/[id]/edit` verifican el rol de la sesión; si es manager, redirigen a `/products` con «No tienes permisos para esta acción» sin llamar a la API (HU-04 CA3, CU-06 A4, CU-07 A5). La API sigue respondiendo 403 de todas formas.
- Formulario: categorías y subcategorías desde la API, con la subcategoría dependiente de la categoría (HU-E3: al cambiar la categoría se recargan las subcategorías y se limpia la selección). Validación de obligatorios en el cliente. **No se descarga el catálogo para validar el UPC** (API-01): el 409 de la API se muestra junto al campo. Los campos de auditoría se muestran de solo lectura y no se envían.
- UI simple y accesible (Tailwind); sin librerías de estado global.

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
