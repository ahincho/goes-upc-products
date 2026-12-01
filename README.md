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
pnpm db:up        # PostgreSQL 16 (espera a que esté healthy)
pnpm dev          # API en http://localhost:3000 y front en http://localhost:3001
```

El archivo `.env` está incluido en el repositorio a propósito (lo pide la prueba) y solo contiene valores de prueba. En un entorno real no se versiona.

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
| `pnpm db:up` / `pnpm db:down` / `pnpm db:reset` | Levanta, detiene o borra la base de datos |
| `pnpm dev` | API y front en modo desarrollo |
| `pnpm build` | Build de las dos apps |
| `pnpm test` | Tests de la API (Vitest) |
| `pnpm lint` | Lint de las dos apps |

## Supuestos y decisiones

Pendiente. Ver por ahora [docs/observaciones](docs/observaciones/README.md).
