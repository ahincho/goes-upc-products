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
pnpm load         # carga inicial desde data/productos.csv (se puede repetir sin duplicar)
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
| `pnpm load [ruta.csv]` | Carga inicial del CSV (por defecto `data/productos.csv`) e imprime el resumen |
| `pnpm dev` | API y front en modo desarrollo |
| `pnpm build` | Build de las dos apps |
| `pnpm test` | Tests de la API (Vitest) |
| `pnpm lint` | Lint de las dos apps |

## Carga inicial

`pnpm load` lee `data/productos.csv` en una sola transacción e imprime un resumen. También se puede ejecutar con `POST /load` (sin token), solo si `LOAD_ENDPOINT_ENABLED=true`; con `false` la ruta no existe.

Con el CSV entregado, la primera carga crea **5 categorías, 17 subcategorías y 109 productos**, y los usuarios `admin@prueba.local` y `manager@prueba.local`. **11 filas se rechazan** y quedan en cuarentena con su motivo, y **3 se cargan con advertencia**. Ninguna fila se pierde: las 120 quedan en la tabla `import_rows` con su texto original y su estado (`loaded`, `skipped` o `rejected`).

| Línea | Id | Motivo del rechazo |
|---|---|---|
| 11 | 101 | UPC repetido: gana la primera aparición (línea 10) |
| 17 | 2 | Fila idéntica a la línea 3 |
| 32 | 103 | UPC de 11 dígitos (no se completa con ceros: sería el UPC de otro producto) |
| 39 | 104 | UPC en notación científica (`4.24E+11`): los dígitos se perdieron |
| 45 | 105 | UPC con la letra O en lugar de cero |
| 81 | 112 | La subcategoría `LAC-LEC` no pertenece a la categoría `BEB` |
| 86 | 113 | Categoría vacía |
| 91 | 114 | Subcategoría vacía |
| 101 | 115 | Fecha inexistente (`2026-02-30`) |
| 106 | 116 | Fecha en otro formato (`15/03/2026 10:00`) |
| 116 | 118 | 10 columnas: una coma sin comillas en la descripción |

Advertencias (se cargan): línea 49, dígito verificador UPC-A inválido; línea 76, descripción vacía; línea 111, fecha de alta posterior a la de modificación.

Volver a ejecutar la carga no duplica nada ni pisa las ediciones hechas desde el front: los productos existentes quedan como `skipped`. El detalle de cada caso está en [docs/observaciones/03-datos-csv.md](docs/observaciones/03-datos-csv.md).

## Supuestos y decisiones

Pendiente. Ver por ahora [docs/observaciones](docs/observaciones/README.md).
