# Catálogo de Productos UPC

Aplicación full-stack para administrar un catálogo de productos identificados por código UPC: carga inicial desde CSV a PostgreSQL, API REST con NestJS y front con Next.js.

> En construcción. Este README se completa a medida que avanzan las historias HU-01 a HU-04.

## Requisitos

- Node.js 22 LTS o superior (ver `.nvmrc`)
- pnpm 12 (`corepack enable` lo activa a partir del campo `packageManager`)
- Docker con Compose v2
- Puertos libres: 5432 (PostgreSQL), 3000 (API), 3001 (front), 8080 (Adminer, opcional)

## Levantar el proyecto

```bash
corepack enable
pnpm install
pnpm env:init     # crea .env y apps/web/.env a partir de los .env.example (no pisa los existentes)
pnpm db:up        # PostgreSQL 16 (espera a que esté healthy)
pnpm db:migrate   # crea las tablas con las migraciones de TypeORM
pnpm dev          # API en http://localhost:3000 y front en http://localhost:3001
```

Los archivos `.env` **no se versionan**: el repositorio solo incluye `.env.example` y `apps/web/.env.example`, con valores dummy que sirven tal cual para levantar el proyecto en local. El PDF pide incluir el `.env`; se reemplazó por este paso para no dejar el hábito de publicar secretos (ver SEC-12 en [docs/observaciones](docs/observaciones/01-seguridad.md)).

## Estructura

| Carpeta | Contenido |
|---|---|
| `apps/api` | API NestJS |
| `apps/web` | Front Next.js |
| `data/` | `productos.csv` entregado |
| `docs/` | [ADR](docs/ADR.md) y [observaciones del alcance](docs/observaciones/README.md) |
| `ia/` | [Uso de IA](ia/README.md): prompts, planes y criterio |

## Scripts

| Comando | Qué hace |
|---|---|
| `pnpm env:init` | Crea los `.env` locales desde los `.env.example` (no pisa los existentes) |
| `pnpm db:up` / `pnpm db:down` / `pnpm db:reset` | Levanta, detiene o borra la base de datos |
| `pnpm db:migrate` / `pnpm db:migrate:revert` | Aplica las migraciones pendientes o revierte la última |
| `pnpm dev` | API y front en modo desarrollo |
| `pnpm build` | Build de las dos apps |
| `pnpm test` | Tests de la API (Vitest) |
| `pnpm lint` | Lint de las dos apps |

## Supuestos y decisiones

Pendiente. Ver por ahora [docs/observaciones](docs/observaciones/README.md).
