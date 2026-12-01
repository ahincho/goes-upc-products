# 02 · Corrección del ADR

**Herramienta:** Claude Code · **Fecha:** 2026-12-01

## Prompt

> Corregir el ADR

## Contexto

Mientras se generaba el scaffolding, reescribí `ADR.md` por mi cuenta: estructura por decisión (Contexto, Decisión, Alternativas, Consecuencias), Node 22/26 corregido, PostgreSQL 16, carga con staging y cuarentena, errores con `requestId`, logging y monitoreo acotados (OpenTelemetry y OpenObserve como evolución) y seguridad según las observaciones `SEC-*`.

## Qué hizo la IA

No reescribió el documento: lo alineó con las decisiones tomadas después de mi reescritura.

| ADR | Cambio |
|---|---|
| 01 | Prueba con Node 22 en un contenedor `node:22`; versiones mínimas verificadas de pnpm, Next y Nest |
| 02 | Estructura real (`docs/`, `.gitattributes`, `.nvmrc`), `packageManager` + corepack, `allowBuilds`, `.env` propio de Next |
| 04 | Prisma (propuesta) → **TypeORM (aceptada)**, CLI con `tsx` por ESM |
| 06, 07 | Referencias a Prisma reemplazadas por TypeORM y `pg` |
| 09 | `bcryptjs` (sin compilación nativa) |
| 12 | Next 16 + Tailwind, `NEXT_PUBLIC_API_URL` |
| 13 | Jest → **Vitest**, con la desviación de HU-E1 justificada |
| 14 | Nuevo: NestJS 12 en ESM y por qué se quitaron `@nestjs/observe` y `@nestjs/mau` |

Además, ENV-01 y ENV-02 quedan como **Decididas** en `docs/observaciones/`.
