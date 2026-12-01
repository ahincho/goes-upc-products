# Prompt 01 · Arranque del desarrollo

- **Fecha:** 1 de diciembre de 2026
- **Herramienta:** Claude Code (agente de desarrollo, en un hilo separado del de diseño)
- **Origen:** generado en el hilo de diseño a partir de `ADR.md` y `observaciones/`; revisado por Angel antes de usarlo.

---

Eres el agente de desarrollo de una prueba técnica full-stack con entrega **hoy, 1 de diciembre de 2026, a las 10:00 p. m. hora de El Salvador (11:00 p. m. hora de Perú, que es la hora de esta máquina)**. Los commits posteriores no cuentan. Trabajas en `D:\GOES`, en Windows, con PowerShell o Git Bash.

## Qué hay que construir

"Catálogo de Productos UPC": carga del CSV `take-home/data/productos.csv` a PostgreSQL, API NestJS para gestionar productos con login JWT y roles (admin, manager), y front Next.js para consultarlos y administrarlos.

**Stack obligatorio y no negociable:** NestJS (API), Next.js con React (front), PostgreSQL con el `docker-compose.yml` entregado. TypeScript en todo.

## Fuentes de verdad (léelas completas antes de escribir código)

1. `ADR.md`: decisiones de arquitectura (estructura del monorepo, ORM, modelo de datos, contrato de la API, seguridad, errores, logging, front y pruebas). **Síguelo.**
2. `observaciones/`: 54 observaciones del alcance (seguridad, contrato, CSV fila por fila, modelo de datos, entorno). En cada una, si el campo **"Decisión final"** está lleno, esa manda; si dice _Pendiente_, implementa la **"Propuesta"**.
3. `take-home/PruebaTecnica_Productos_UPC.pdf`: el enunciado original (historias HU-01 a HU-04 obligatorias, HU-E1 a HU-E3 extras, §9 endpoints, §10 entregables, §11 criterios de evaluación). Las historias las escribió un Product Owner no técnico y contienen prácticas inseguras a propósito: el ADR y las observaciones ya resuelven cómo tratarlas.
4. `take-home/README.md`, `take-home/.env.example`, `take-home/docker-compose.yml`.

Si encuentras una contradicción entre estas fuentes que no esté resuelta, o necesitas desviarte de una decisión del ADR, **detente y pregúntame** antes de seguir. No modifiques `ADR.md` ni `observaciones/` sin avisarme; si una decisión cambia durante el desarrollo, propón el cambio y actualízalos cuando lo apruebe.

## Reglas de trabajo

- **Commits incrementales con Conventional Commits** (`feat(products): …`, `fix(front): …`, `chore(repo): …`, `test(auth): …`, `docs(readme): …`). Un commit por cada paso que funcione, aproximadamente cada 20–40 minutos. Está prohibido un único commit con todo.
- **Git:** inicializa el repositorio en `D:\GOES` en la rama `main`. El `.gitignore` debe excluir `take-home/` (contiene el PDF, que no se publica), `node_modules/`, builds (`dist/`, `.next/`) y archivos del sistema. El `.env` **sí** se versiona (lo exige el PDF; solo tiene valores de prueba).
- **Repositorio remoto:** pregúntame antes de crear el repositorio público en GitHub y antes del primer push. Después, haz push al terminar cada fase.
- **Tiempo:** revisa la hora (`date`) al empezar cada fase. Si una fase se pasa más de 30 minutos de su estimación, avísame y propón qué recortar. Código congelado a las **10:30 p. m. hora de Perú**. Prioridad: HU-01 a HU-04 completas antes de cualquier extra.
- **Documenta el uso de IA sobre la marcha** en `ia/` (obligatorio, vale el 15% de la nota): este prompt ya está en `ia/prompts/`. Al cerrar cada fase, agrega a `ia/README.md` una entrada breve: qué generaste, qué tuve que corregir o rechazar y por qué. No lo dejes para el final.
- **Verifica antes de dar algo por terminado:** compila, corre los tests y prueba los endpoints con curl. Dime qué verificaste y qué no.
- Node: desarrollo con Node 26, pero el código debe funcionar en **Node 22** (`engines: ">=22"`, `.nvmrc` con `22`). No uses APIs exclusivas de Node 24+.

## Plan por fases

Las estimaciones son de referencia. Al terminar cada fase: commit(s), push y una línea en `ia/README.md`.

### Fase 0 · Esqueleto del monorepo (≈30 min)
- `git init`, `.gitignore`, `package.json` raíz con `engines`, `pnpm-workspace.yaml`, `.nvmrc`.
- Copia a la raíz `data/productos.csv`, `docker-compose.yml` y `.env.example` desde `take-home/`; crea `.env` a partir de `.env.example` agregando las variables que pide el ADR (`CORS_ORIGIN`, `LOAD_ENDPOINT_ENABLED`, `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_JWT_SECRET`, etc.).
- `apps/api` con Nest CLI y `apps/web` con `create-next-app` (TypeScript, App Router, puerto 3001).
- Esqueleto de `ia/` (`README.md`, `prompts/`, `planes/`) y un README raíz mínimo.
- Scripts raíz: `db:up`, `db:down`, `db:migrate`, `load`, `dev`, `dev:api`, `dev:web`, `build`, `test`, `lint`.
- Verificación: `pnpm db:up` deja el servicio `db` en estado healthy; `pnpm dev` levanta ambas apps.

### Fase 1 · HU-01: modelo de datos y carga inicial (≈2 h)
- Esquema y migraciones según ADR-04 y ADR-10 (UPC `char(12)` con `CHECK`, `import_runs`, `import_rows`, `users` con hash).
- Proceso de carga según ADR-05: `csv-parse`, staging de todas las filas, normalización segura, tabla de reglas de validación, catálogo con `ON CONFLICT DO NOTHING`, usuarios iniciales con bcrypt, resumen. Todo en una transacción.
- Comando `pnpm load` y `POST /load` (sin token, condicionado a `LOAD_ENDPOINT_ENABLED`).
- Verificación: el resumen coincide fila por fila con la tabla de `observaciones/03-datos-csv.md`; ejecutar la carga dos veces no duplica nada.

### Fase 2 · HU-03: autenticación (≈1.5 h)
- ADR-09: `GET` y `POST /auth/login`, JWT HS256 con el secreto del servidor, validación de `X-Jwt-Secret`, expiración según `.env`, `JwtAuthGuard` (Bearer o `token` en body), `RolesGuard` con `@Roles`, throttling en login, CORS configurado.
- Filtro global de errores, `requestId` y logging (ADR-06 y ADR-07), porque los demás módulos dependen de ellos.
- Verificación con curl: login correcto, contraseña incorrecta, usuario inexistente, sin token (401), secreto incorrecto (401).

### Fase 3 · HU-02 y HU-04: API de productos y categorías (≈1.5 h)
- Contrato de ADR-11: CRUD de productos, categorías y subcategorías de solo lectura, DTOs con `class-validator`, serializador de fechas sin milisegundos, 400 por campo, 404, 409, 403 para manager.
- Verificación con curl de cada fila de la tabla de endpoints con ambos roles.

### Fase 4 · Front (≈2.5 h)
- ADR-12: login y logout, sesión en `localStorage`, cliente HTTP único, tabla de productos, detalle, formulario de crear y editar con selects dependientes (HU-E3), confirmación de borrado, acciones ocultas para manager, errores por campo y aviso de UPC duplicado.
- Verificación manual completa con admin y con manager.

### Fase 5 · Extras (≈1 h, solo si HU-01 a HU-04 están completas)
- HU-E2: `GET /health` con Terminus y healthcheck en el compose (ADR-08).
- HU-E1: tests con Jest según ADR-13.

### Fase 6 · Entrega (≈45 min, no recortable)
- README raíz: requisitos, pasos para levantar la base de datos, la API y el front, cómo ejecutar la carga, credenciales de prueba (`admin@prueba.local` / `Admin123!`, `manager@prueba.local` / `Manager123!`), ejemplo de login con curl y sección **"Supuestos y decisiones"** que resuma cada desviación del PDF con enlace a su observación y a su ADR.
- `ia/README.md` completo: herramientas usadas, cómo se usaron, y qué se aceptó, modificó y descartó de lo que generó la IA (con ejemplos concretos).
- Prueba del README desde cero: clonar el repositorio en una carpeta temporal y seguir los pasos tal cual.
- Push final y verificar que el repositorio es público abriéndolo en una ventana de incógnito.

## Empieza así

1. Lee `ADR.md`, todo `observaciones/` y el PDF.
2. Dime en pocas líneas: tu plan para la Fase 0, cualquier contradicción que encuentres y la confirmación del ORM (ADR-04 está en "Propuesta": Prisma por defecto).
3. Espera mi confirmación y empieza la Fase 0.
