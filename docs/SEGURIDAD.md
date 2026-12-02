# Revisión de seguridad (OWASP Top 10:2025)

Revisión de ciberseguridad de la aplicación ya construida: API NestJS, front Next.js, imagen Docker, `docker-compose.yml`, dependencias y pipeline. No es la misma lista que [`observaciones/`](observaciones/README.md). Aquella analizó el enunciado antes de desarrollar (IDs `SEC-xx`); esta revisa el código (IDs `SEG-xx`).

- **Referencia:** [OWASP Top 10:2025](https://owasp.org/Top10/).
- **Primera revisión y verificación del estado:** 2026-12-01, sobre `main` en `3e90151`. Cada estado se comprobó leyendo el código de ese commit y, cuando se indica, con una prueba o una corrida del CI; no se dio por resuelto nada solo porque un PR lo decía.
- **Actualización:** 2026-12-02, sobre `main` en `868a86d`: SEG-13 resuelto en el [PR #24](https://github.com/ahincho/goes-upc-products/pull/24).
- **Actualización:** 2026-12-02: SEG-09 resuelto en el [PR #30](https://github.com/ahincho/goes-upc-products/pull/30), con las contraseñas semilla tomadas de la configuración.
- **Actualización:** 2026-12-02: SEG-19 resuelto en la configuración del repositorio. El ruleset de `main` bloquea el force-push y el borrado.
- **Actualización:** 2026-12-02: SEG-10 resuelto en el [PR #36](https://github.com/ahincho/goes-upc-products/pull/36), con un límite de intentos fallidos por cuenta y `TRUST_PROXY`.
- **Actualización:** 2026-12-02: SEG-11 resuelto en el [PR #44](https://github.com/ahincho/goes-upc-products/pull/44), con eventos de seguridad `security.*` en los logs y en el dashboard.

## Resumen

| Estado | Cantidad | Hallazgos |
|---|---|---|
| Resuelto | 13 | SEG-01 a SEG-11, SEG-13, SEG-19 |
| Abierto | 2 | SEG-12, SEG-17 |
| Aceptado | 4 | SEG-14, SEG-15, SEG-16, SEG-18 |

**Para resolver primero:** SEG-12 (listado sin paginación) y SEG-17 (imágenes sin digest).

## Hallazgos

| ID | OWASP | Hallazgo | Severidad | Estado | Dónde se resolvió o cómo se verifica |
|---|---|---|---|---|---|
| SEG-01 | A02 | Sin cabeceras de seguridad en la API ni en el front; los dos anunciaban `X-Powered-By` | Alta | Resuelto | [PR #12](https://github.com/ahincho/goes-upc-products/pull/12). e2e `security headers` y prueba de humo de la imagen en el CI |
| SEG-02 | A02 | Postgres, Adminer y la API publicados en todas las interfaces, con la contraseña de ejemplo | Alta | Resuelto | [PR #12](https://github.com/ahincho/goes-upc-products/pull/12): `127.0.0.1` en el compose. Los servicios de observabilidad agregados después se cubrieron en SEG-13 |
| SEG-03 | A02 | La imagen de la API corría como root y con las herramientas de desarrollo | Media | Resuelto | [PR #12](https://github.com/ahincho/goes-upc-products/pull/12). La prueba de humo del CI falla si corre como root o puede escribir su código |
| SEG-04 | A03 | Sin CI: nada corría pruebas, auditoría ni análisis en un PR | Alta | Resuelto | [PR #14](https://github.com/ahincho/goes-upc-products/pull/14): CI, CodeQL, Dependabot y `pnpm audit`. Ruleset `main-required-checks` con 6 checks requeridos |
| SEG-05 | A05 | `/login?motivo=` mostraba cualquier texto de la URL (inyección de contenido) | Baja | Resuelto | [PR #12](https://github.com/ahincho/goes-upc-products/pull/12): la URL lleva un código que se traduce a un texto fijo |
| SEG-06 | A07 | Cerrar sesión no invalidaba el JWT: una copia servía hasta 8 h | Media | Resuelto | [PR #22](https://github.com/ahincho/goes-upc-products/pull/22): el `jti` se revoca hasta su `exp`. e2e de revocación |
| SEG-07 | A10 | Una cookie de sesión mal codificada hacía responder 500 | Baja | Resuelto | [PR #12](https://github.com/ahincho/goes-upc-products/pull/12): 401. e2e y prueba unitaria |
| SEG-08 | — | Comentarios describían un `GET /auth/login` con la contraseña en la URL, que no existe | Info | Resuelto | [PR #12](https://github.com/ahincho/goes-upc-products/pull/12) |
| SEG-09 | A07 | Usuarios semilla con la contraseña pública del enunciado en cualquier entorno | Alta si se despliega | Resuelto | [PR #30](https://github.com/ahincho/goes-upc-products/pull/30): contraseñas desde `SEED_ADMIN_PASSWORD` y `SEED_MANAGER_PASSWORD`; con `NODE_ENV=production` la API no arranca con las públicas. Prueba unitaria de `validateEnv` y prueba de humo de la imagen |
| SEG-10 | A07 | Límite de intentos de login solo por IP, sin `trust proxy` ni bloqueo por cuenta | Media | Resuelto | [PR #36](https://github.com/ahincho/goes-upc-products/pull/36): `LoginAttemptsService`, 5 fallos en 15 minutos por cuenta, además de 10 intentos por minuto por IP. `TRUST_PROXY` obligatoria. Pruebas unitarias y e2e |
| SEG-11 | A09 | Sin eventos de seguridad: quién inició o cerró sesión, desde qué IP, quién borró un producto | Media | Resuelto | [PR #44](https://github.com/ahincho/goes-upc-products/pull/44): `SecurityEvents`: eventos `security.*` con usuario, IP, `requestId` y resultado, en Loki y en la fila «Seguridad» del dashboard. Pruebas unitarias y e2e |
| SEG-12 | A06 | `GET /products` devuelve todo el catálogo, sin paginación ni límite | Media | Abierto | `catalog/catalog.service.ts`, `listProducts()`. Relacionado con API-07 |
| SEG-13 | A01 · A02 | Grafana aceptaba acceso anónimo **con rol Admin** y estaba publicado en `0.0.0.0:3300`; el collector, en `0.0.0.0:4318` | Alta | Resuelto | [PR #24](https://github.com/ahincho/goes-upc-products/pull/24): puertos en `127.0.0.1` y rol anónimo `Viewer`. El paso `check-compose-exposure` del CI falla si vuelve |
| SEG-14 | A02 | `autoheal` monta el socket de Docker, que equivale a control total del host | Media | Aceptado | Documentado en el compose: solo local, perfil `app`. En producción lo hace el orquestador (ADR-08) |
| SEG-15 | A05 | La CSP del front permite scripts inline (`'unsafe-inline'`, sin nonces) | Baja | Aceptado | `apps/web/next.config.ts`. Una CSP con nonces exige render dinámico |
| SEG-16 | A02 | El compose conserva valores por defecto (`prueba123`) para la base | Baja | Aceptado | Es el compose entregado con la prueba; mitigado por SEG-02 |
| SEG-17 | A03 | Imágenes base fijadas por etiqueta, no por digest | Baja | Abierto | `node`, `postgres`, `adminer`, `autoheal`, `otel-collector` y `otel-lgtm`. Dependabot actualiza las etiquetas |
| SEG-18 | A03 | `@nestjs/authentication` y `@nestjs/authorization` son versiones 0.1.x | Baja | Aceptado | Son el núcleo de la autenticación: revisar las notas de cada versión antes de subirlas |
| SEG-19 | A08 | El ruleset de `main` no bloqueaba force-push ni borrado | Baja | Resuelto | Ruleset `main-required-checks`: reglas `non_fast_forward` y `deletion`, además de los 6 checks |

## Detalle de los abiertos y cómo resolverlos

Cada hallazgo abierto trae una o dos formas de resolverlo. La **recomendada** va primero. El orden es el de prioridad.

| Prioridad | Hallazgo | Recomendada | Esfuerzo |
|---|---|---|---|
| 1 | SEG-12 Paginación | Tope en el servidor sin cambiar el contrato | API, horas |
| 2 | SEG-17 Digest de imágenes | Digest en el `Dockerfile` de la API | Docker, minutos |

### SEG-12 · Listado sin paginación

`GET /products` devuelve todos los productos en una respuesta. Con 109 filas no se nota; con un catálogo grande, cada petición consume memoria y CPU sin límite. El front filtra en el navegador sobre la lista completa, así que paginar cambia también la búsqueda.

- **Opción A (recomendada):**
  - Mantener la respuesta como lista, para no romper el contrato, la colección de Postman ni el front.
  - Aceptar `limit` y `offset` opcionales.
  - Imponer un tope fijo en el servidor, por ejemplo 1000 filas, aunque no se pidan.
  - El total va en la cabecera `X-Total-Count`, expuesta por CORS.
- **Opción B:**
  - Paginación completa en el servidor: `?q=&page=&pageSize=`, con la respuesta `{ items, total }` y la búsqueda en SQL.
  - Es lo correcto para un catálogo grande, pero rompe el contrato y obliga a cambiar el front, la colección y el ADR.

### SEG-17 · Imágenes fijadas por etiqueta

Una etiqueta como `node:22-alpine` puede apuntar mañana a otra imagen, y quien controle el registro puede cambiarla sin que cambie el repositorio.

- **Opción A (recomendada):**
  - Fijar por digest las imágenes del `Dockerfile` de la API (`node:22-alpine@sha256:…`), que es lo único que se entrega como artefacto.
  - Dependabot ya vigila el ecosistema `docker`, y actualiza digest y etiqueta juntos.
- **Opción B:**
  - Fijar también por digest las imágenes del compose (`postgres`, `adminer`, `autoheal`, `otel-collector` y `otel-lgtm`).
  - Es más completo, pero los PR de Dependabot se multiplican por imágenes que solo se usan en local.

## Resueltos después de la revisión

### SEG-13 · Grafana administrable sin credenciales desde la red

La imagen `grafana/otel-lgtm` activa por defecto el acceso anónimo con rol `Admin` (lo hace el `run-grafana.sh` de la imagen), y el compose publicaba Grafana (`3300`) y el collector (`4318`) en todas las interfaces. Con el perfil `observability` levantado, cualquiera en la misma red podía administrar Grafana, leer los logs y trazas de la API e inyectar telemetría falsa.

- **Cómo se resolvió** ([PR #24](https://github.com/ahincho/goes-upc-products/pull/24), opción A):
  - Los dos puertos se publican en `127.0.0.1`. El del collector se mantiene porque `pnpm dev` exporta a `localhost:4318`.
  - `GF_AUTH_ANONYMOUS_ORG_ROLE=Viewer`: el dashboard abre sin login, pero Grafana no se puede administrar.
- **Cómo se verificó:** con la imagen `grafana/otel-lgtm:0.35.0` y `Viewer`, sin credenciales:
  - `/api/admin/settings` responde 403;
  - crear una fuente de datos responde 403;
  - los dashboards siguen abriendo.
- **Qué impide que vuelva:** `scripts/ci/check-compose-exposure.sh`, en el job `api-image`. Falla si un puerto del compose sale de `127.0.0.1` o si Grafana vuelve a dar acceso anónimo `Admin`. Sobre el compose anterior detecta los tres problemas.
- **Descartada, la opción B:** quitar el acceso anónimo y pedir una contraseña de administrador. Es más estricta, pero obliga a iniciar sesión para ver el dashboard de la demo; con los puertos solo en local, `Viewer` basta.
- **Contenedores ya creados:** no cambian solos. Se recrean con `docker compose --profile observability up -d`, lo que borra la telemetría guardada.

### SEG-09 · Usuarios semilla con contraseña pública

El enunciado exige `admin@prueba.local` y `manager@prueba.local` con contraseñas conocidas, y la carga los creaba con ellas en cualquier `NODE_ENV`: en un entorno desplegado eran credenciales por defecto.

- **Cómo se resolvió** ([PR #30](https://github.com/ahincho/goes-upc-products/pull/30), opción A, en su variante estricta):
  - Las contraseñas salen de `SEED_ADMIN_PASSWORD` y `SEED_MANAGER_PASSWORD`, obligatorias como toda variable, de al menos 8 caracteres. `.env.example` trae las del enunciado, que sirven en desarrollo y en las pruebas.
  - Con `NODE_ENV=production`, `validateEnv` rechaza las contraseñas del enunciado y la API no arranca. El mensaje dice qué variable falla, sin repetir el valor.
  - La carga (`pnpm load` y `POST /load`) recibe las contraseñas por inyección: ya no hay contraseñas en el código de la carga.
- **Costo aceptado:** el servicio `api` del compose corre con `NODE_ENV=production`. Para levantarlo hay que poner contraseñas propias en el `.env`, y el README lo explica.
- **Qué impide que vuelva:**
  - pruebas unitarias de `validateEnv`: las contraseñas públicas se aceptan en desarrollo y en las pruebas, y se rechazan en producción sin aparecer en el mensaje;
  - la prueba de humo del CI arranca la imagen en producción con la contraseña pública y exige que se niegue a arrancar;
  - las pruebas e2e leen las contraseñas de la configuración, y el CI usa otras distintas de las del enunciado.
- **Descartada, la opción B:** no crear los usuarios en producción y agregar un comando para el primer administrador. Es más limpia para un despliegue real, pero agrega un comando y un paso que el enunciado no pide.

### SEG-19 · Protección de `main`

El ruleset `main-required-checks` exigía los 6 checks, pero no impedía un force-push ni el borrado de `main`: un push forzado podía reescribir el historial ya revisado.

- **Cómo se resolvió** (opción A, en la configuración del repositorio): se agregaron al mismo ruleset las reglas `non_fast_forward` y `deletion`. El ruleset sigue sin actores que puedan saltárselo.
- **Cómo se verificó:** `GET /repos/ahincho/goes-upc-products/rules/branches/main` devuelve `required_status_checks`, `non_fast_forward` y `deletion`, las tres del ruleset `28530482`. No se probó un force-push real contra `main`: si la regla fallara, reescribiría el historial.
- **Lo que se dejó fuera a propósito:**
  - la regla `pull_request` (opción B): hoy todo entra por PR y los checks requeridos ya frenan un push directo sin CI;
  - exigir la rama al día (`strict`): obligaría a actualizar cada PR cada vez que entra otro.
- **Qué impide que vuelva:** nada en el repositorio; es configuración de GitHub. Si el ruleset cambia, se revisa con el mismo `GET`.

### SEG-10 · Límite de intentos de login

El login solo tenía un límite de 10 intentos por minuto por IP. Un atacante con muchas IP podía probar contraseñas de una cuenta sin tope, y detrás de un proxy, sin `trust proxy`, todos los clientes compartirían la IP del proxy.

- **Cómo se resolvió** ([PR #36](https://github.com/ahincho/goes-upc-products/pull/36), opción A, con un ajuste):
  - `LoginAttemptsService` cuenta los intentos **fallidos** por cuenta: con 5 fallos en 15 minutos, la cuenta responde 429 hasta que termina la ventana, aunque llegue la contraseña correcta. Un login correcto reinicia la cuenta.
  - El ajuste: el documento proponía un segundo límite de `ThrottlerModule`, pero ese cuenta todos los intentos, no solo los fallidos, y bloquearía a un usuario legítimo que entra seguido.
  - El bloqueo se aplica a cualquier nombre de usuario, exista o no, con el mismo mensaje: el 429 no revela qué cuentas existen. Mayúsculas y espacios no cuentan como otra cuenta.
  - `TRUST_PROXY`, obligatoria y validada entre 0 y 10, fija cuántos proxies se creen al leer la IP. Con `0`, que es lo que trae `.env.example`, se ignora `X-Forwarded-For`.
- **Costo aceptado:**
  - quien conoce un usuario puede bloquearlo 15 minutos fallando a propósito. Por eso el bloqueo es temporal;
  - los contadores viven en memoria, como el límite por IP: con varias réplicas, cada una cuenta lo suyo (la opción B, en la base, lo cubriría).
- **Qué impide que vuelva:**
  - pruebas unitarias de `LoginAttemptsService` (ventana, reinicio, mayúsculas, cuentas separadas) y de `AuthService` (429 con la contraseña correcta y sin consultar la base, el mismo 429 para un usuario inexistente);
  - una prueba e2e que bloquea al manager tras 5 fallos;
  - pruebas de `validateEnv` para `TRUST_PROXY`.

### SEG-11 · Eventos de seguridad

La observabilidad del [PR #6](https://github.com/ahincho/goes-upc-products/pull/6) registraba cada petición con su `requestId`, pero no los eventos que importan para investigar un incidente: quién inició o cerró sesión, desde qué IP, quién usó una sesión cerrada o quién borró un producto.

- **Cómo se resolvió** ([PR #44](https://github.com/ahincho/goes-upc-products/pull/44), opción A): `SecurityEvents` escribe con el logger de la API un evento estructurado por cada hecho de seguridad. Cada uno lleva `event`, `outcome`, el usuario, la IP y el `requestId`.

  | Evento | Cuándo | Nivel |
  |---|---|---|
  | `security.login.succeeded` | Login correcto | info |
  | `security.login.failed` | Contraseña incorrecta (`reason: wrong_password`, con el usuario) o usuario inexistente (`reason: unknown_user`, sin el nombre) | warn |
  | `security.login.blocked` | Cuenta bloqueada por el límite de SEG-10 | warn |
  | `security.logout` | Cierre de sesión con el token revocado | info |
  | `security.session.revoked_used` | Alguien usa la cookie de una sesión ya cerrada | warn |
  | `security.access.denied` | Un 403, con el usuario, el método y la ruta | warn |
  | `security.product.created`, `security.product.updated`, `security.product.deleted` | Escrituras del catálogo, con el producto | info |
  | `security.catalog.loaded` | `POST /load`, con lo insertado y lo omitido | info |

- **Lo que nunca llevan:** la contraseña, el token ni la cookie. Un login con un usuario inexistente no registra el nombre escrito, porque suele ser una contraseña tecleada en el campo equivocado. Un nombre largo se corta a 64 caracteres.
- **Dónde se ven:** en la salida JSON de la API y, con la telemetría encendida, en Loki. El dashboard tiene una fila «Seguridad» con los eventos por tipo y la lista de eventos, filtrados con `event=~"security[.].+"`.
- **Cómo se verificó:** con la API compilada y la telemetría encendida, se generaron los 7 tipos de evento del flujo normal. Se revisó la salida JSON (sin contraseñas en ninguna línea), la consulta en Loki y los dos paneles en un Grafana de prueba con este dashboard.
- **Qué impide que vuelva:**
  - pruebas unitarias de `SecurityEvents`, de cada evento del login y del logout (incluido que la contraseña no aparezca) y del 403 en el filtro de errores;
  - pruebas e2e que comprueban los eventos de logout, sesión revocada, 403, creación, edición, borrado y carga.
- **Descartada, la opción B:** una tabla `audit_events` en la base. Se puede consultar sin depender de la retención de los logs, pero exige una migración y no hace falta mientras Loki guarde los logs.

## Controles verificados

Lo que se revisó y está bien, para no volver a revisarlo sin motivo:

| OWASP | Control | Dónde |
|---|---|---|
| A01 | Toda ruta exige sesión salvo `@Public()`, y sin `@Can()` se deniega; el rol se lee de la base en cada petición | `app.module.ts`, `catalog.policies.ts`, `cookie-jwt.provider.ts` |
| A01 | CORS solo para `CORS_ORIGIN`, con credenciales | `app.setup.ts` |
| A02 | Toda variable de entorno es obligatoria y se valida al arrancar | `config/env.validation.ts` |
| A02 | El compose solo publica puertos en `127.0.0.1` y Grafana no es administrable sin login; el CI lo comprueba | `scripts/ci/check-compose-exposure.sh` |
| A04 | Contraseñas con bcrypt (costo 10); JWT HS256 con secreto del servidor de al menos 32 bytes, emisor, audiencia y expiración | `auth/`, `config/env.validation.ts` |
| A05 | SQL siempre parametrizado; validación que rechaza campos no declarados; React escapa todo lo que muestra | `catalog-import.service.ts`, `common/validation.pipe.ts` |
| A07 | Cookie `HttpOnly`, `SameSite=Strict` y `Secure` en producción; mismo mensaje y mismo tiempo para usuario inexistente y contraseña incorrecta | `auth/session-cookie.ts`, `auth/auth.service.ts` |
| A09 | Logs sin cookies, `Authorization` ni credenciales en la URL | `observability/redaction.ts` |
| A10 | Un error inesperado responde un mensaje genérico con `requestId`, sin SQL ni stack | `common/all-exceptions.filter.ts` |
| A03 | Escaneo de secretos con protección al hacer push activo en el repositorio | Configuración de GitHub |

## Flujo DevSecOps

![Flujo DevSecOps y agente](diagramas/flujo-devsecops-y-agente.png)

Arriba, cómo entra un cambio a `main`: el escaneo de secretos al hacer push, los 6 checks obligatorios del ruleset `main-required-checks` y las corridas semanales. Abajo, cómo trabaja el asistente de IA dentro de esos controles: qué permisos y hooks lo frenan, qué revisa antes de proponer un push o un PR y qué decide la persona. La configuración del asistente (`CLAUDE.md` y `.claude/`) es local y no se versiona; el uso de IA en la prueba se documenta en [`ia/`](../ia/).

El editable está en [`diagramas/flujo-devsecops-y-agente.excalidraw`](diagramas/flujo-devsecops-y-agente.excalidraw).

## Cómo se mantiene

- Al resolver un hallazgo, cambiar su estado y anotar el PR. Si el arreglo agrega una prueba, mencionarla: es lo que impide que vuelva.
- Un hallazgo **aceptado** lleva el motivo. Si el motivo deja de valer (por ejemplo, el proyecto se despliega), vuelve a **abierto**.
- `pnpm audit` corre en cada PR y cada lunes, y CodeQL cada miércoles. Una alerta nueva de cualquiera de los dos se agrega aquí si no se resuelve en el mismo PR.
- Si cambian los workflows, el ruleset o un control, se actualiza el diagrama del flujo DevSecOps.
- Un PR que solo cambia `docs/`, `ia/` o archivos `.md` salta los controles de código: el job `detect-changes` lo decide con `scripts/ci/detect-code-changes.sh` y los 6 checks obligatorios salen aprobados sin correr. Cualquier otro archivo, o una falla de la detección, corre todos ([PR #37](https://github.com/ahincho/goes-upc-products/pull/37)).
