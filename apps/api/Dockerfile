# Imagen de la API (HU-E2). Se construye desde la raíz del monorepo:
#   docker compose --profile app up -d --build
# Usa Node 22, la versión mínima que soporta el proyecto (.nvmrc).

FROM node:22-alpine AS base
WORKDIR /repo
# pnpm sale del campo packageManager del package.json raíz.
RUN corepack enable
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml ./
COPY apps/api/package.json apps/api/

FROM base AS build
RUN pnpm install --frozen-lockfile --filter api
COPY apps/api apps/api
RUN pnpm --filter api run build && test -f apps/api/dist/main.js

# Instalación aparte solo con las dependencias de producción: sin compilador, CLI ni test runner.
# Un `install --prod` sobre la instalación completa deja los paquetes de desarrollo en node_modules/.pnpm.
FROM base AS prod-deps
RUN pnpm install --frozen-lockfile --filter api --prod

# La imagen final lleva el código compilado y sus dependencias, nada del código fuente ni de las
# herramientas de build (OWASP A02: menos superficie si alguien llega a ejecutar algo en el contenedor).
FROM node:22-alpine
WORKDIR /repo
COPY --from=prod-deps /repo/package.json ./
COPY --from=prod-deps /repo/node_modules ./node_modules
COPY --from=prod-deps /repo/apps/api/package.json apps/api/
COPY --from=prod-deps /repo/apps/api/node_modules apps/api/node_modules
COPY --from=build /repo/apps/api/dist apps/api/dist
WORKDIR /repo/apps/api
# Sin root: el usuario `node` de la imagen base. Los archivos siguen siendo de root, así que el proceso
# no puede modificar su propio código.
USER node
EXPOSE 3000
# Aplica las migraciones pendientes (idempotente) y levanta la API. Con exec, Node reemplaza al shell
# y queda como PID 1: recibe el SIGTERM de docker stop y de un reinicio y cierra ordenadamente.
CMD ["sh", "-c", "node ./node_modules/typeorm/cli.js migration:run -d dist/database/data-source.js && exec node dist/main.js"]
