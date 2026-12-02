# 05 · Entorno, versiones y entrega (`ENV`)

---

### ENV-01 · Versión de Node.js: el PDF pide 20 o 22, el ADR propone 24 o 26

| Campo | Valor |
|---|---|
| Tipo | Entorno · Contradicción |
| Severidad | Media |
| Fuente | PDF §2 ("Node.js 20 LTS o 22 LTS"); `ADR.md` §1; máquina local con `v26.13.0` |
| Estado | Decidida |
| Relacionada con | ENV-04 |

**Qué pide o contiene la fuente**
El PDF pide que el equipo tenga Node 20 o 22 LTS. El `ADR.md` propone usar 24 o 26 porque 20 y 22 estarían deprecadas.

**Datos de soporte** (calendario oficial de Node.js)

| Versión | Fin de soporte | Estado al 1 de diciembre de 2026 |
|---|---|---|
| 20 | 30 de abril de 2026 | Sin soporte (EOL) |
| 22 | 30 de abril de 2027 | Maintenance LTS: **todavía con soporte** |
| 24 | 30 de abril de 2028 | LTS |
| 26 | 30 de abril de 2029 | LTS (desde octubre de 2026) |

Ajuste al ADR: la 20 sí está fuera de soporte, pero la 22 aún recibe parches de seguridad hasta abril de 2027.

**Problema o riesgo**
El evaluador preparó su equipo según el PDF (20 o 22). Si el proyecto usa APIs exclusivas de Node 24+ o declara `engines: ">=24"`, puede no levantar en su máquina.

**Opciones**
- **A.** Desarrollar en 24 o 26 sin restricciones (riesgo de incompatibilidad).
- **B.** Desarrollar en 24 o 26, pero declarar `engines: { "node": ">=22" }` y `.nvmrc`, y probar al menos una vez con Node 22 antes de entregar.
- **C.** Contenerizar la API y el front en el `docker-compose.yml`: la versión de Node del evaluador deja de importar.

**Propuesta**
B (y C si sobra tiempo). Actualizar el ADR con la justificación y la tabla de soporte.

**Decisión final**
Opción B (2026-12-01): desarrollo en Node 26, `engines: ">=22"` y `.nvmrc` con 22; prueba con un contenedor `node:22` antes de entregar. Reflejada en [ADR-01](../ADR.md#adr-01--versión-de-nodejs) y en el `package.json` raíz.

---

### ENV-02 · Versión de PostgreSQL: el compose entregado usa 16, el ADR propone 18

| Campo | Valor |
|---|---|
| Tipo | Entorno · Contradicción |
| Severidad | Media |
| Fuente | PDF §3 ("PostgreSQL usando el docker-compose.yml entregado"); README entregado ("puedes copiarlo y extenderlo"); `ADR.md` §3 |
| Estado | Decidida |
| Relacionada con | ENV-04 |

**Qué pide o contiene la fuente**
El stack obligatorio exige usar el `docker-compose.yml` entregado (`postgres:16-alpine`). El ADR recomienda la 18.

**Problema o riesgo**
- PostgreSQL 16 tiene soporte hasta noviembre de 2028: no hay un problema de soporte durante la vida de la prueba.
- Cambiar la imagen es desviarse de un punto marcado como "obligatorio y no negociable".
- La imagen oficial de Docker para PostgreSQL 18 cambió la ubicación de los datos (`PGDATA` pasa a `/var/lib/postgresql/18/docker` y el volumen se monta en `/var/lib/postgresql`). Con el volumen tal como está en el compose, hay que ajustarlo; un volumen `pgdata` creado con la 16 no sirve para la 18 sin `docker compose down -v`. Conviene confirmarlo en la documentación de la imagen antes de cambiar.

**Opciones**
- **A.** Mantener la 16 tal como se entregó y documentar en el ADR la ruta de actualización.
- **B.** Cambiar a la 18 ajustando el volumen, y justificarlo.

**Propuesta**
A. No aporta nada funcional a la prueba y agrega riesgo frente a un requisito explícito.

**Decisión final**
Opción A (2026-12-01): se mantiene `postgres:16-alpine` del compose entregado. Ruta de actualización a la 18 en [ADR-03](../ADR.md#adr-03--postgresql-16-del-compose-entregado).

---

### ENV-03 · Hora límite: 10:00 p. m. de El Salvador son las 11:00 p. m. de Perú

| Campo | Valor |
|---|---|
| Tipo | Info |
| Severidad | Alta |
| Fuente | Correo (enviado a las 8:56 a. m. hora de El Salvador, 9:56 a. m. hora de Perú); PDF portada |
| Estado | Decidida |
| Relacionada con | — |

**Qué pide o contiene la fuente**
- Límite: **martes 1 de diciembre de 2026, 10:00 p. m. hora de El Salvador (UTC−6) = 11:00 p. m. hora de Perú (UTC−5)**.
- Los commits posteriores no se consideran.
- La entrega se hace **respondiendo al correo** con el enlace al repositorio público.

**Propuesta**
- Objetivo interno: código congelado a las 9:30 p. m. hora de El Salvador (10:30 p. m. en Perú).
- Hacer push frecuente; el repositorio debe ser público desde el principio.
- Antes de responder, verificar el enlace desde una ventana de incógnito.
- Cuidado: la fecha de un commit la pone tu máquina, pero el evaluador puede comparar con la fecha del push. No conviene hacer push después de la hora límite.

**Decisión final**
Según la propuesta (2026-12-01): el límite es 04:00 UTC del 2 de diciembre (10:00 p. m. de El Salvador, 11:00 p. m. de Perú). El repositorio es público y se probó desde un clon limpio antes de enviarlo.

---

### ENV-04 · El evaluador debe poder levantar todo sin configurar nada

| Campo | Valor |
|---|---|
| Tipo | Entorno |
| Severidad | Media |
| Fuente | PDF §2 (puertos 5432, 3000, 3001, 8080); PDF §10 (README y `.env`) |
| Estado | Decidida |
| Relacionada con | ENV-01, ENV-02, SEC-12, API-05 |

**Qué pide o contiene la fuente**
README con los pasos para levantar la base de datos, la API y el front, ejecutar la carga, credenciales de prueba con un ejemplo de login, y la sección "Supuestos y decisiones". El `.env` incluido en el repositorio.

**Propuesta**
- Scripts en la raíz del monorepo: `pnpm install`, `pnpm db:up`, `pnpm db:migrate`, `pnpm load`, `pnpm dev`, `pnpm test`.
- Puertos por defecto (API 3000, front 3001), configurables por `.env`.
- Un ejemplo de login listo para copiar (curl).
- Probar el README desde cero (clonar en otra carpeta y seguir los pasos) antes de entregar.

**Decisión final**
Según la propuesta (2026-12-01): scripts en la raíz (`env:init`, `db:up`, `db:migrate`, `load`, `dev`, `test`), puertos por defecto configurables en `.env` y ejemplo de login con curl. Se probó el README desde un clon limpio, y así apareció que `corepack enable` no existe en Node 25 o superior; el README ya lo indica.

---

### ENV-05 · No publicar el PDF de la prueba en el repositorio público

| Campo | Valor |
|---|---|
| Tipo | Info |
| Severidad | Baja |
| Fuente | Paquete entregado (`PruebaTecnica_Productos_UPC.pdf`) |
| Estado | Decidida |
| Relacionada con | — |

**Problema o riesgo**
El PDF es material del proceso de selección; subirlo a un repositorio público lo expone a otros candidatos.

**Propuesta**
Excluirlo con `.gitignore` y, si hace falta, citar en el README solo las historias de usuario por su código (HU-01…HU-04).

**Decisión final**
Según la propuesta (2026-12-01): `take-home/` y `*.pdf` están en `.gitignore`. El README cita las historias solo por su código.

---

### ENV-06 · Contexto del correo: lo que se evalúa es el criterio

| Campo | Valor |
|---|---|
| Tipo | Info |
| Severidad | Info |
| Fuente | Correo ("las historias de usuario están redactadas por un Product Owner (perfil no técnico)"; "Lo que evaluamos es tu criterio") |
| Estado | Decidida |
| Relacionada con | Todas |

**Propuesta**
- Las decisiones de esta carpeta deben verse reflejadas en tres lugares: el código, la sección "Supuestos y decisiones" del README y la carpeta `ia/` (qué propuso la IA, qué se aceptó, qué se modificó y qué se descartó).
- Para cada desviación del PDF, dejar dicho qué decía el requisito, por qué se cambió y cómo se cubre la necesidad de negocio original.
- Preparar la defensa con las observaciones Críticas y Altas: son las preguntas más probables.

**Decisión final**
Según la propuesta (2026-12-01): cada desviación del PDF está en «Supuestos y decisiones» del README, las de arquitectura en el ADR, y el uso de IA en `ia/` (prompts, planes y qué se aceptó, modificó o descartó).

---

### ENV-07 · HU-E1 pide pruebas con Jest; el proyecto usa Vitest

| Campo | Valor |
|---|---|
| Tipo | Contradicción |
| Severidad | Media |
| Fuente | HU-E1 ("Pruebas con Jest ejecutables con un comando documentado"); ADR-13; ADR-14 |
| Estado | Decidida |
| Relacionada con | ADR-13, ADR-14 |

**Qué pide o contiene la fuente**
El criterio de aceptación de HU-E1 nombra Jest de forma literal. ADR-13 eligió Vitest porque NestJS 12 genera proyectos ESM con Vitest, y Jest sobre ESM exige `--experimental-vm-modules` y configuración extra.

**Problema o riesgo**
Es la única desviación del PDF que puede costar puntos sin una razón de seguridad o de integridad de datos detrás: un evaluador que revise HU-E1 al pie de la letra puede marcarla como no cumplida. Los extras valen el 10 % de la nota.

**Opciones**
- **A.** Cambiar a Jest (por ejemplo con `@swc/jest` y `--experimental-vm-modules`).
- **B.** Mantener Vitest y justificarlo en "Supuestos y decisiones": misma API (`describe`, `it`, `expect`), es el runner por defecto de NestJS 12 y las pruebas cubren lo que pide HU-E1.
- **C.** B, y nombrar los archivos y los `describe` igual que en Jest para que la equivalencia sea evidente en la defensa.

**Propuesta**
C. Cambiar de runner a pocas horas de la entrega arriesga romper lo que ya funciona; lo que el criterio busca (pruebas de obligatorios, UPC único, login y permisos por rol, con un comando documentado) se cumple igual. Conviene que el README lo diga en la primera línea de la sección de pruebas, no solo en el ADR.

**Impacto en la evaluación**
El evaluador corre `pnpm test` y ve las cuatro reglas cubiertas. La desviación queda explicada antes de que la pregunte.

**Decisión final**
2026-12-01: se usa Vitest, el runner que genera NestJS 12 (ADR-13). La API de pruebas es la misma de Jest; la desviación está en el README.

---

### ENV-08 · HU-E2 exige la API como servicio del `docker-compose.yml`

| Campo | Valor |
|---|---|
| Tipo | Entorno |
| Severidad | Media |
| Fuente | HU-E2 ("Usado como healthcheck en docker-compose"); README del paquete ("Puedes copiar este docker-compose.yml a tu repositorio y extenderlo"); `.env.example` (`DATABASE_URL` con `localhost`) |
| Estado | Decidida |
| Relacionada con | ENV-02, ENV-04, API-09; ADR-08; CU-10 |

**Qué pide o contiene la fuente**
El segundo criterio de HU-E2 pide usar `/health` como healthcheck en el compose. El compose entregado solo tiene `db` y `adminer`.

**Problema o riesgo**
Sin un servicio `api` en el compose, ese criterio no se puede cumplir: el healthcheck solo se ejecutaría a mano. Agregarlo implica un `Dockerfile` de la API y que, dentro de la red de Docker, la API se conecte a `db:5432` y no a `localhost:5432` como dice el `DATABASE_URL` del `.env.example`.

**Opciones**
- **A.** Agregar el servicio `api` con un `Dockerfile` multi-etapa, `depends_on: db: condition: service_healthy`, `DATABASE_URL` con el host `db` y `healthcheck` con `wget -qO- http://localhost:3000/health`. Ponerlo en un perfil (`--profile app`) para que `docker compose up -d` siga levantando solo la base, como dice el README entregado.
- **B.** No agregarlo y dejar `/health` para uso manual (HU-E2 queda incompleta).

**Propuesta**
A con perfil, si el tiempo alcanza después de HU-E1. El perfil mantiene intacto el flujo del README entregado y el de desarrollo (`pnpm dev` contra la base del compose).

**Impacto en la evaluación**
`docker compose --profile app up -d` y `docker compose ps` muestran la API como `healthy`.

**Decisión final**
2026-12-01: opción A. Servicio `api` en el `docker-compose.yml`, en el perfil `app`, con `/health` como healthcheck; verificado con `docker compose --profile app up -d --build` (la API queda `healthy`).

**Actualización (2026-12-02, después de la entrega):** desde que la salud se separó en liveness y readiness ([ADR-08](../ADR.md#adr-08--monitoreo)), el healthcheck del contenedor usa `/health/live` y no `/health`. `/health` sigue reportando la API y la base, como pide HU-E2. Se usa la sonda de liveness porque reiniciar la API no arregla una base caída.
