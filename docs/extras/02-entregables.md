# 02 · Entregables (`ENT`)

El PDF (§10) pide, además del código, un repositorio público, un historial de commits incremental, la carpeta `ia/` y un README con contenido mínimo. Esos entregables suman el 35 % de la evaluación (§11): commits 15 %, uso de IA 15 % y README 5 %.

---

### ENT-01 · Repositorio público

| Campo | Valor |
|---|---|
| Tipo | Entregable |
| Prioridad | Alta |
| Peso en la evaluación | Requisito para que se evalúe la entrega |
| Fuente | PDF §10 «Repositorio de código público» |
| Estado | Cumplida |
| Relacionada con | [ENV-05](../observaciones/05-entorno-y-entrega.md), SEC-12 |

**Qué pide el PDF**
Un repositorio en GitHub, GitLab o Bitbucket con acceso público y sin invitación. Se envía el enlace antes de las 10:00 p. m. (hora de El Salvador).

**Estado actual** (verificado el 2026-12-01 con la API de GitHub)
`ahincho/goes-upc-products`: `visibility: public` y rama por defecto `main`. El último push fue a las 23:29 UTC. El PDF de la prueba y `take-home/` están fuera de git (ENV-05), y ningún `.env` está versionado (SEC-12).

**Qué falta o conviene revisar**
- Enviar el enlace por el canal del proceso de selección. Es un paso manual y no queda registrado en el repositorio.
- Abrir el enlace en una ventana privada antes de enviarlo, para confirmar que se ve sin sesión.

**Opciones**
- **A.** Enviar el enlace a la raíz del repositorio: `https://github.com/ahincho/goes-upc-products`.

**Propuesta**
A.

**Cómo se verifica**
El enlace abre en una ventana privada y muestra el README.

**Decisión final**
_Pendiente._

---

### ENT-02 · Historial de commits incremental

| Campo | Valor |
|---|---|
| Tipo | Entregable |
| Prioridad | Media |
| Peso en la evaluación | Historial de commits y claridad de los mensajes (15 %) |
| Fuente | PDF §10 «Historial de commits» |
| Estado | Cumplida |
| Relacionada con | ENT-05 |

**Qué pide el PDF**
Trabajo incremental, no un único commit con todo, y mensajes claros. Sugiere Conventional Commits.

**Estado actual** (verificado el 2026-12-01)
- `main` tiene 55 commits. Todos los asuntos siguen Conventional Commits o son merges de PR (`Merge pull request #n`).
- Cada historia entró por su propia rama y su PR (#1 a #5 y #7), con merge commit: el historial conserva los pasos intermedios.
- No hay atribución de IA en los commits.

**Qué falta o conviene revisar**
- Las ramas mergeadas siguen en el remoto (`delete_branch_on_merge` está en `false`). No afecta la evaluación; borrarlas es opcional.
- Los documentos sin commitear (ver ENT-05) conviene subirlos en varios commits por tema (requerimientos, observaciones, ADR, `ia/`, esta carpeta) y no en uno solo.

**Opciones**
- **A.** Subir los documentos pendientes en commits separados por tema.
- **B.** Un solo commit `docs:` con todo lo pendiente.

**Propuesta**
A. Es justo lo que mide el criterio.

**Cómo se verifica**
`git log --oneline origin/main` muestra commits pequeños con un tipo y una descripción clara.

**Decisión final**
_Pendiente._

---

### ENT-03 · Carpeta `ia/`

| Campo | Valor |
|---|---|
| Tipo | Entregable |
| Prioridad | Alta |
| Peso en la evaluación | Uso de IA documentado: planificación, revisión y criterio (15 %) |
| Fuente | PDF §10 «Carpeta ia/ (obligatoria)» |
| Estado | Cumplida |
| Relacionada con | [ENV-06](../observaciones/05-entorno-y-entrega.md) |

**Qué pide el PDF**
En la raíz, `ia/` con:
- los prompts usados, los planes generados y extractos relevantes de las conversaciones;
- las herramientas usadas;
- qué se aceptó, qué se modificó y qué se descartó de lo que generó la IA, y por qué.

La estructura sugerida es `ia/README.md`, `ia/prompts/` e `ia/planes/`.

**Estado actual** (verificado el 2026-12-01)
- `ia/README.md` tiene las herramientas, cómo se usó la IA y una tabla de 12 decisiones (aceptada, modificada o descartada, con su motivo).
- `ia/prompts/` tiene 9 archivos (`00` a `07`) e `ia/planes/` tiene 2.
- `ia/prompts/00-diseno-y-alcance.md` tiene cambios sin commitear.

**Qué falta o conviene revisar**
- **El trabajo más reciente no está registrado.** Falta la actualización de los requerimientos al contrato sin trampas (historias, casos de uso y diagramas) y esta revisión de actividades extra. Correspondería un prompt `08`.
- **Hay dos prompts con el número `01`** (`01-arranque-desarrollo.md` y `01-revision-monorepo-y-adr.md`). El orden de lectura queda ambiguo.
- **Las filas 10 y 11 de la tabla quedaron superadas por la 12.** La 10 dice que se eligieron mensajes distintos en el login y la 11 menciona `X-Jwt-Secret`. Leídas por separado, contradicen el código actual. Una columna «Vigente» o una nota «reemplazada por la fila 12» lo aclara sin borrar la historia.
- **Herramientas:** la tabla solo nombra Claude Code. Si el «agente de diseño» fue otra sesión, otro modelo u otra herramienta, conviene nombrarlo, porque el criterio evalúa planificación y revisión.
- El criterio premia el **criterio propio**. Las filas «Descartada» y «Modificada» son la mejor evidencia y conviene que se lean primero.

**Opciones**
- **A.** Agregar el prompt `08`, marcar las filas 10 y 11 como reemplazadas y completar las herramientas.
- **B.** A, y además renumerar los prompts de `01` en adelante sin repetir. Cambia nombres de archivo ya enlazados desde el README de `ia/`.

**Propuesta**
A. La renumeración (B) toca enlaces y no suma a la evaluación; basta con una nota en el README de `ia/` sobre el orden de los dos `01`.

**Cómo se verifica**
Leer `ia/README.md` de corrido: cada fila de la tabla coincide con el código actual o dice que fue reemplazada, y cada prompt tiene su enlace.

**Decisión final**
Opción A (2026-12-01), en el PR #13:
- prompts `08` a `11`, con el trabajo de los PR #8 a #11;
- en `ia/README.md`, una tabla de orden de lectura con los 12 prompts enlazados, que aclara los dos `01`;
- las filas 10 y 11 marcadas como reemplazadas por la 12;
- las filas 13 a 17, con dos «Modificada» y una «Descartada»;
- herramientas: los dos hilos de Claude Code, la skill Impeccable y el plugin y la CLI de Postman.

El trabajo posterior (estas fichas, la prueba desde un clon limpio y los PR de Dependabot y de observabilidad) no tiene prompt propio.

---

### ENT-04 · README del proyecto

| Campo | Valor |
|---|---|
| Tipo | Entregable |
| Prioridad | Media |
| Peso en la evaluación | README y facilidad para levantar el proyecto (5 %) |
| Fuente | PDF §10 «README.md del proyecto» |
| Estado | Cumplida (con la desviación del `.env`) |
| Relacionada con | SEC-12, [ENV-04](../observaciones/05-entorno-y-entrega.md) |

**Qué pide el PDF**, contra lo que tiene el README (verificado el 2026-12-01):

| Pide | Sección del README | Estado |
|---|---|---|
| Pasos para levantar la base, la API y el front | «Requisitos» y «Levantar el proyecto» | Cumplido |
| Cómo ejecutar la carga inicial | «Carga inicial» | Cumplido |
| Variables de entorno: incluir el `.env` en el repositorio | `pnpm env:init` crea el `.env` desde `.env.example` | **Desviación decidida** (SEC-12), explicada en «Supuestos y decisiones» |
| Credenciales de prueba y un ejemplo de login | «Credenciales de prueba» y «Ejemplo de login» (curl con cookie) | Cumplido |
| Sección breve de supuestos y decisiones | «Supuestos y decisiones» | Cumplido |

**Qué falta o conviene revisar**
- El PDF pide que se pueda levantar «sin configurar nada». Con `pnpm env:init` es un comando más, y el README ya lo pone en el primer bloque de pasos, antes de `pnpm db:up`, con la explicación de SEC-12 justo debajo.
- El ejemplo de login crea `cookies.txt` en la raíz, y ese archivo no está en `.gitignore`.
- Falta una prueba desde un clon limpio con el README final, siguiendo solo sus pasos. La última instalación limpia (Node 22 en Docker) fue antes de los cambios de documentación.

**Opciones**
- **A.** Agregar `cookies*.txt` al `.gitignore` y repetir la prueba desde un clon limpio antes de entregar.

**Propuesta**
A.

**Cómo se verifica**
En una carpeta nueva: `git clone`, luego `pnpm install --frozen-lockfile`, `pnpm env:init`, `pnpm db:up`, `pnpm db:migrate`, `pnpm load` y `pnpm dev`, y entrar con las dos cuentas.

**Decisión final**
Opción A (2026-12-02). Se probó el README desde un clon limpio de `main`, con Node 26.13.0:
- `pnpm install`, `env:init`, `db:up`, `db:migrate` y `load` funcionan, con los conteos del README;
- las pruebas, el lint, el build, el login, el alta desde el formulario y la colección de Postman pasan.

La prueba encontró que `corepack enable` no existe en Node 25 o superior. El README y el ADR ya indican `npm install -g pnpm@12.15.0` para ese caso (PR #21). `cookies*.txt` se agrega al `.gitignore` junto con estos documentos. Se repitió la prueba con el PR #6 (observabilidad) antes de mergearlo.

---

### ENT-05 · Hora límite y documentos sin commitear

| Campo | Valor |
|---|---|
| Tipo | Entregable |
| Prioridad | Alta |
| Peso en la evaluación | Afecta a todos los criterios: «los commits posteriores no se consideran» |
| Fuente | PDF portada, «Reglas del tiempo», y §10 |
| Estado | Cumplida |
| Relacionada con | [ENV-03](../observaciones/05-entorno-y-entrega.md), ENT-02 |

**Qué pide el PDF**
Enviar la entrega hasta las 10:00 p. m., hora de El Salvador. Los commits posteriores no se consideran.

**Estado actual** (verificado el 2026-12-02 a las 01:58 UTC)
- Hora límite: 04:00 UTC del 2 de diciembre, que son las 11:00 p. m. de Perú (ENV-03). A la hora de la verificación faltaban unas 2 h.
- El código está completo en `main` (`cb8c74f`) y no quedan PR abiertos.
- Sin commitear en `main`:
  - `docs/requerimientos/` (historias, casos de uso y diagramas);
  - `docs/revision-del-diseno.md`;
  - cambios en `docs/ADR.md`, en los seis archivos de `docs/observaciones/` (las 57 observaciones ya están decididas) y en `ia/prompts/00-diseno-y-alcance.md`;
  - `.gitignore`;
  - esta carpeta, `docs/extras/`.

**Qué falta o conviene revisar**
- Commitear y subir todo antes de la hora límite. Las historias, los casos de uso y los diagramas son la evidencia de planificación que mira el criterio de `ia/` (ENT-03), y hoy solo existen en local.
- Nada del repositorio público enlaza todavía a `docs/requerimientos/` ni a esta carpeta. Conviene agregar los enlaces en el README, junto a `docs/ADR.md` y `docs/observaciones/`, para que el evaluador los encuentre.
- Dejar margen ante un push rechazado o un hook que falle.

**Opciones**
- **A.** Subir los documentos ya, por temas (ENT-02), y dejar lo que falta de ENT-03 para un segundo bloque, si hay tiempo.

**Propuesta**
A, con un margen de al menos una hora antes de las 04:00 UTC.

**Cómo se verifica**
`git status` limpio y `git log origin/main -1` con una hora anterior a las 04:00 UTC.

**Decisión final**
Opción A (2026-12-02). Los documentos se subieron en el [PR #28](https://github.com/ahincho/goes-upc-products/pull/28), mergeado a las 02:37 UTC (`d79491e`), con el CI en verde y más de una hora de margen. El README enlaza a `docs/requerimientos/preguntas-para-el-po.md`.
