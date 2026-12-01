# 01 · Plan de scaffolding del monorepo

## Estructura

```
/
├─ apps/api/            NestJS 12 (ESM, Vitest, oxlint) · puerto 3000
├─ apps/web/            Next.js 16 (App Router, Tailwind) · puerto 3001
├─ data/productos.csv   CSV entregado (LF)
├─ docs/                ADR.md + observaciones/
├─ ia/                  README.md · prompts/ · planes/
├─ docker-compose.yml   el entregado (PostgreSQL 16)
├─ .env.example         valores dummy; los .env no se versionan (ver prompt 03)
├─ .nvmrc               22
├─ package.json         scripts de la raíz, packageManager pnpm@12.15.0, engines >=22
└─ pnpm-workspace.yaml  apps/* + allowBuilds
```

## Pasos

1. `git init`, `.gitignore` (excluye `take-home/` y `*.pdf`), `.gitattributes` (LF).
2. Raíz: `package.json`, `pnpm-workspace.yaml`, `.nvmrc`.
3. `nest new api --directory apps/api --skip-git --skip-install --package-manager pnpm --strict`; quitar `@nestjs/observe` y `@nestjs/mau`; puerto desde `API_PORT`.
4. `create-next-app apps/web --ts --eslint --tailwind --app --src-dir --use-pnpm --disable-git --skip-install`; mover `allowBuilds` a la raíz; `next dev -p 3001`.
5. `pnpm install`, `pnpm build`, `pnpm test`, `pnpm lint`, `pnpm db:up`.

## Verificación

- Build de las dos apps, test de ejemplo y lint: OK.
- PostgreSQL 16.16 healthy; el CSV se ve en `/data` dentro del contenedor.
- `GET localhost:3000` → `Hello World!`; `GET localhost:3001` → 200.

## Siguiente

Modelo y migraciones con TypeORM → carga del CSV (staging + cuarentena) → autenticación → CRUD → front.
