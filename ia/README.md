# Uso de IA en la prueba

## Herramientas

| Herramienta | Uso |
|---|---|
| Claude Code (app de escritorio, modelo Claude Opus 5.5; el cierre del hilo de desarrollo, con Claude Fable 5.2) | Cinco hilos, uno por frente: diseño y alcance (prompt 00), desarrollo (prompts 01 a 11 y 15), DevSecOps (prompt 12), observabilidad (prompt 13) y el harness del asistente (prompt 14). Análisis del alcance, revisión del ADR, scaffolding del monorepo, implementación asistida |
| Skill de diseño Impeccable | Revisión y pulido del front ([prompt 09](prompts/09-pulido-del-diseno.md)) |
| Skills de diseño de Emil Kowalski, Taste y Web Design Guidelines, y las referencias de Awesome Design | Instaladas para el front en el hilo de diseño ([prompt 00](prompts/00-diseno-y-alcance.md), sección 8); Taste solo se activa a mano |
| [claude-harness](https://github.com/ahincho/claude-harness), mi harness para Claude Code | Reglas de trabajo, permisos, hooks (nombre de rama, fetch reciente, protección de secretos, sin atribución de IA) y skills. Cada push, PR y merge pide mi confirmación ([prompt 14](prompts/14-harness-y-flujo-del-asistente.md)) |
| Conector de Excalidraw | Diagramas de los requerimientos y del flujo DevSecOps (`docs/requerimientos/diagramas/` y `docs/diagramas/`) |
| Claude in Chrome | Envío del correo de entrega desde mi cuenta ([prompt 15](prompts/15-cierre-de-la-entrega.md)) |
| Plugin de Postman y Postman CLI 1.76.0 | Colección v3 versionada en `postman/`, su lint y su ejecución ([prompt 11](prompts/11-coleccion-de-postman.md)) |

## Cómo se usó

1. **Análisis antes de programar.** Revisión del PDF, el CSV, el `docker-compose.yml` y el `.env.example` para detectar contradicciones, riesgos y problemas de datos. El resultado está en [`docs/observaciones/`](../docs/observaciones/README.md).
2. **Decisiones de arquitectura.** La IA propone opciones con una recomendación; la decisión final la tomo yo y queda registrada en [`docs/ADR.md`](../docs/ADR.md) y en el README del proyecto.
3. **Implementación.** Scaffolding y código generados con la IA, revisados antes de cada commit.

Los prompts están en [`prompts/`](prompts/) y los planes generados en [`planes/`](planes/).

### Orden de lectura

Hay dos prompts con el número 01: el primero es el arranque del hilo de desarrollo y el segundo, su primera revisión.

| # | Prompt | Tema |
|---|---|---|
| 00 | [Diseño y alcance](prompts/00-diseno-y-alcance.md) | Hilo de diseño: lectura del PDF y observaciones |
| 01 | [Arranque del desarrollo](prompts/01-arranque-desarrollo.md) | Instrucciones iniciales del hilo de desarrollo |
| 01 | [Revisión del monorepo y del ADR](prompts/01-revision-monorepo-y-adr.md) | Monorepo con pnpm y versiones |
| 02 | [Corrección del ADR](prompts/02-correccion-adr.md) | TypeORM, Vitest y Nest 12 ESM |
| 03 | [Secretos e historial](prompts/03-secretos-e-historial.md) | Ningún `.env` versionado |
| 04 | [Implementación de las historias](prompts/04-implementacion-hu.md) | Historias base, analizadas una por una |
| 05 | [Autenticación con Nest 12](prompts/05-autenticacion-nest-12.md) | `@nestjs/authentication` y `@nestjs/authorization` |
| 06 | [Merge, salud y README](prompts/06-merge-salud-y-readme.md) | HU-E2 |
| 07 | [Eliminar las trampas del PDF](prompts/07-eliminar-trampas-del-pdf.md) | Cookie httpOnly y sin secreto en el cliente |
| 08 | [Actividades extra y pruebas](prompts/08-actividades-extra-y-pruebas.md) | `docs/extras/` y pruebas unitarias de HU-E1 |
| 09 | [Pulido del diseño](prompts/09-pulido-del-diseno.md) | Búsqueda, vista móvil y accesibilidad |
| 10 | [Emisor y audiencia del JWT](prompts/10-emisor-y-audiencia-del-jwt.md) | Configuración, no secreto; revisión de un proyecto anterior |
| 11 | [Colección de Postman](prompts/11-coleccion-de-postman.md) | Peticiones versionadas en Git |
| 12 | [DevSecOps y seguridad](prompts/12-devsecops-y-seguridad.md) | Revisión de seguridad, CI, CodeQL y los hallazgos SEG |
| 13 | [Observabilidad](prompts/13-observabilidad.md) | OpenTelemetry, Grafana y alertas |
| 14 | [Harness y flujo del asistente](prompts/14-harness-y-flujo-del-asistente.md) | Reglas, hooks y skills con los que trabajó la IA |
| 15 | [Cierre de la entrega](prompts/15-cierre-de-la-entrega.md) | Postman, README y validación contra el enunciado |

Los prompts 12 a 15 se registraron el 2026-12-02, después de la hora límite: describen trabajo que ya estaba en `main` al entregar, y sus commits llevan su fecha real.

## Qué acepté, modifiqué y descarté

Las filas marcadas como reemplazadas se conservan para mostrar cómo cambió la decisión; la vigente es la que las reemplaza.

| # | Propuesta | Resultado | Por qué |
|---|---|---|---|
| 1 | Monorepo con pnpm workspaces, sin Turborepo/Nx ni paquete compartido | Aceptada | Una sola entrega, un solo evaluador; la configuración extra no aporta a este tamaño |
| 2 | Fijar Node 22 (propuesta previa) frente a Node 24/26 (mi ADR) | Modificada | `.nvmrc` = 22 y `engines: >=22` para el evaluador; desarrollo en Node 26. La 22 aún tiene soporte hasta abril de 2027, así que el ADR se corrige |
| 3 | ORM: TypeORM | Aceptada | Integración oficial con Nest y migraciones con SQL explícito (`CHECK`, llaves foráneas, `timestamptz`) |
| 4 | Usar Nest 11 + Jest para cumplir HU-E1 al pie de la letra | **Descartada** | Elegí Nest 12 (última versión, ESM) con Vitest, que es el runner que trae por defecto. La API de tests es la misma de Jest (`describe`/`it`/`expect`); la desviación se justifica en el README |
| 5 | Dependencias que agrega Nest CLI 12 (`@nestjs/observe`, `@nestjs/mau`) | Descartadas | Envían telemetría o despliegan en servicios externos; no son parte de la prueba |
| 6 | `.gitattributes` con `eol=lf` | Aceptada | El git local tiene `autocrlf`, que convertía el CSV a CRLF en Windows |
| 7 | Correcciones al ADR | Modificada | La reescritura del ADR la hice yo; la IA solo lo alineó con TypeORM, Vitest y Nest 12 ESM ([prompt 02](prompts/02-correccion-adr.md)) |
| 8 | Versionar el `.env` con valores de prueba, como pide el PDF §10 (la IA lo había propuesto y aplicado) | **Descartada** | Decidí no publicar nunca un `.env`, aunque sea de prueba: solo `.env.example` con valores dummy y `pnpm env:init`. Se reescribió el historial y se recreó el repositorio ([prompt 03](prompts/03-secretos-e-historial.md)) |
| 9 | Mantener `@nestjs/jwt` y guards propios, y documentar `@nestjs/authentication` y `@nestjs/authorization` como evolución (recomendación de la IA por el plazo) | **Descartada** | Decidí adoptar los paquetes oficiales de NestJS 12. La IA resolvió los choques con el PDF: token en el body, bcrypt, secreto de 32 bytes y mensajes en español ([prompt 05](prompts/05-autenticacion-nest-12.md)) |
| 10 | Mensaje genérico en el login (SEC-10) | **Descartada** | Elegí mensajes distintos, como pide el PDF, con límite de intentos ([prompt 04](prompts/04-implementacion-hu.md)). *Reemplazada por la fila 12: hoy el mensaje es genérico.* |
| 11 | `/load` sin `X-Jwt-Secret` (implementación inicial de la IA) | **Modificada** | Se adoptó API-09 opción B del agente de diseño, que coincide con mi ADR-11: solo `/health` queda sin el header ([prompt 06](prompts/06-merge-salud-y-readme.md)). *Reemplazada por la fila 12: el header `X-Jwt-Secret` ya no existe.* |
| 12 | Cumplir las trampas del PDF "mitigadas" (login por GET con no-store, X-Jwt-Secret comparado, token en el body, localStorage, mensajes de login distintos) | **Descartada** | Una trampa mitigada sigue siendo una trampa. Se eliminaron todas: sesión en cookie httpOnly, sin secreto en el cliente y mensaje genérico ([prompt 07](prompts/07-eliminar-trampas-del-pdf.md)) |
| 13 | Pruebas unitarias de campos obligatorios y UPC único, que solo estaban en e2e (EXT-01, opción C) | Aceptada | HU-E1 pide pruebas unitarias; sin ellas, `pnpm test` no mostraba esas dos reglas ([prompt 08](prompts/08-actividades-extra-y-pruebas.md)) |
| 14 | Pulir el front conservando su identidad visual, en lugar de rediseñarlo | Aceptada | A pocas horas de la entrega, un rediseño cambia todo sin sumar a la evaluación ([prompt 09](prompts/09-pulido-del-diseno.md)) |
| 15 | Guardar el emisor y la audiencia del JWT en un secreto (mi pedido) | **Modificada** | La IA mostró que viajan legibles en cada token: son configuración, no secretos. Quedaron como variables de entorno obligatorias y validadas ([prompt 10](prompts/10-emisor-y-audiencia-del-jwt.md)) |
| 16 | Crear la estructura de Postman con `postman init` | **Descartada** | Abre una sesión de agente en Postman, que equivale a crear una cuenta. La estructura v3 se escribió a mano y se valida con `postman collection lint` ([prompt 11](prompts/11-coleccion-de-postman.md)) |
| 17 | Mejoras tomadas de un proyecto anterior: cabecera `Location`, archivo `.http` o colección de Postman, y Swagger | **Modificada** | Elegí solo la colección de Postman, que además prueba el contrato. El resto no se aplicó por el plazo ([prompt 10](prompts/10-emisor-y-audiencia-del-jwt.md)) |
| 18 | Instalar Impeccable con su motor y el hook (lo propone su lanzador) | **Modificada** | Decidí dejarla sin el motor ni el hook: el lanzador descarga un binario y cambia la configuración local ([prompt 00](prompts/00-diseno-y-alcance.md), sección 8) |
| 19 | Explicar cada desviación del PDF con la necesidad del negocio que hay detrás, y reunir en un documento las decisiones que le tocan al Product Owner | Aceptada | Las historias las escribió un PO no técnico: decir por qué no se hizo algo no basta, hay que mostrar cómo se cubre lo que necesitaba ([preguntas para el PO](../docs/requerimientos/preguntas-para-el-po.md)) |
| 20 | Restablecer la contraseña con `--password` en la línea de comandos (CU-11, primera versión) | **Descartada** | La contraseña quedaría en el historial del shell. Al hilo de desarrollo se le pidió que el comando genere una temporal y la muestre una sola vez |
| 21 | Alinear los casos de uso, las historias y los diagramas con el código después de la revocación del token, la salud con liveness y readiness, las contraseñas semilla y la métrica de salud | Aceptada | CU-03 decía que el token no se revocaba y CU-10 describía un `/health` que ya no existía: la especificación contradecía el sistema ([prompt 00](prompts/00-diseno-y-alcance.md), sección 11) |
| 22 | Agregar el filtro `GET /products?subCategoryCode=` antes de la entrega | **Descartada** | Sospeché que era una trampa de alcance. La IA confirmó que respeta REST, pero el enunciado no lo pide y HU-01 CA1 ya está cubierta ([prompt 15](prompts/15-cierre-de-la-entrega.md)) |
| 23 | Dejar el PR de las alertas por correo fuera de la entrega (recomendación de la IA) | **Modificada** | Fijé el corte 15 minutos antes de la hora límite y pedí cerrar lo pendiente; entró con su CI en verde ([prompt 15](prompts/15-cierre-de-la-entrega.md)) |
| 24 | Diagrama de arquitectura en Excalidraw dentro del README (mi pedido) | **Modificada** | El conector no genera el archivo; quedó el mismo contenido en Mermaid, que GitHub muestra directamente ([prompt 15](prompts/15-cierre-de-la-entrega.md)) |
| 25 | OpenTelemetry con collector, Grafana, Loki y Mimir (mi pedido) | **Modificada** | Quedó `grafana/otel-lgtm` (Tempo, Loki y Prometheus) en un perfil opcional del compose; en una sola máquina Mimir no aporta y queda documentado para producción ([prompt 13](prompts/13-observabilidad.md)) |
| 26 | Dejar solo `/health/live` y `/health/ready` | **Modificada** | Conservé `/health` como alias de `/health/ready`, porque HU-E2 pide ese endpoint ([prompt 13](prompts/13-observabilidad.md)) |
| 27 | Alertas dentro del JSON del dashboard (mi pedido) | **Modificada** | Grafana las carga desde su propio provisioning (`infra/grafana/provisioning/alerts.yaml`); el correo se configura con `ALERT_EMAIL_TO` y `SMTP_*`, con Mailpit en local ([prompt 13](prompts/13-observabilidad.md)) |
| 28 | Empaquetar mi configuración de Claude Code como plugin | **Modificada** | Pedí algo más ligero: un harness que se instala por proyecto con un comando y vive en su propio repositorio, `ahincho/claude-harness` ([prompt 14](prompts/14-harness-y-flujo-del-asistente.md)) |
| 29 | Instalar el harness con `gh` | **Descartada** | Obligaba a instalar y autenticar GitHub CLI primero. Elegí un repositorio público y la instalación con una línea de PowerShell o de curl, como los dotfiles ([prompt 14](prompts/14-harness-y-flujo-del-asistente.md)) |
| 30 | Publicar el harness con su historial original, que traía datos de este proyecto | **Descartada** | Es un estándar mío y no de esta prueba: se rehízo en commits atómicos, sin nombres de proyectos ni datos internos ([prompt 14](prompts/14-harness-y-flujo-del-asistente.md)) |
| 31 | Saltar los escaneos en los PR que solo cambian documentación, con un job `detect-changes` en lugar de `paths-ignore` | Aceptada | La documentación no es código. `paths-ignore` deja los checks obligatorios esperando y bloquea el merge; con jobs saltados, los checks aprueban (PR #37) ([prompt 14](prompts/14-harness-y-flujo-del-asistente.md)) |
| 32 | Orden del trabajo de seguridad: arreglos rápidos primero, o el pipeline de CI primero | Aceptada | Elegí los arreglos rápidos primero (PR #12), por ser de bajo riesgo y pocas líneas, y después el CI (PR #14), para que no volvieran ([prompt 12](prompts/12-devsecops-y-seguridad.md)) |
| 33 | Revocar el JWT al cerrar sesión con una lista de `jti` revocados (SEG-06) | Aceptada | El JWT es obligatorio y no se puede cambiar por sesiones del servidor; la lista invalida una copia del token hasta su expiración (PR #22) ([prompt 12](prompts/12-devsecops-y-seguridad.md)) |
| 34 | Rechazar las contraseñas públicas de los usuarios semilla solo al cargarlos, para que el compose siga arrancando (SEG-09, recomendación de la IA) | **Modificada** | Elegí rechazarlas al arrancar: con `NODE_ENV=production` la API no arranca con ellas. Una credencial por defecto no debe llegar a producción (PR #30) ([prompt 12](prompts/12-devsecops-y-seguridad.md)) |
