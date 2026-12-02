# Imagen de la API (HU-E2). Se construye desde la raíz del monorepo:
#   docker compose --profile app up -d --build
# Usa Node 22, la versión mínima que soporta el proyecto (.nvmrc).

FROM node:22-alpine AS build
WORKDIR /repo
# pnpm sale del campo packageManager del package.json raíz.
RUN corepack enable
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml ./
COPY apps/api/package.json apps/api/
RUN pnpm install --frozen-lockfile --filter api
COPY apps/api apps/api
RUN pnpm --filter api run build && test -f apps/api/dist/main.js

FROM node:22-alpine
WORKDIR /repo
COPY --from=build /repo /repo
WORKDIR /repo/apps/api
EXPOSE 3000
# Aplica las migraciones pendientes (idempotente) y levanta la API. Con exec, Node reemplaza al shell
# y queda como PID 1: recibe el SIGTERM de docker stop y de un reinicio y cierra ordenadamente.
CMD ["sh", "-c", "node ./node_modules/typeorm/cli.js migration:run -d dist/database/data-source.js && exec node dist/main.js"]
