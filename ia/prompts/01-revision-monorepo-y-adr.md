# 01 · Revisión de la decisión de monorepo y del ADR

**Herramienta:** Claude Code · **Fecha:** 2026-12-01

## Prompt

> Revisa la prueba técnica, se está tomando como decisión que el proyecto sea un monorepo con pnpm de la siguiente manera: *(propuesta previa, abajo)*
>
> Además tener en cuenta que tengo el documento ADR.md donde tengo algunos acuerdos de arquitectura y técnicos en general, revisa y me comentas cómo podemos empezar

### Propuesta previa incluida en el prompt (resumen)

- Monorepo: `apps/api` (NestJS, 3000), `apps/web` (Next.js, 3001), `data/`, `docker-compose.yml` extendido, `.env` + `.env.example`, `ia/`.
- Solo pnpm workspaces, sin Turborepo ni Nx. Sin paquete compartido al inicio.
- Fijar Node 22 con `.nvmrc` y `engines`.
- Repo público desde el primer commit.

## Respuesta (extracto)

- Mantener el monorepo, con ajustes: política de Node (`.nvmrc` 22 + `engines >=22`, desarrollo en 26), `packageManager` + `corepack enable`, `allowBuilds` de pnpm 10+, `bcryptjs` en lugar de `bcrypt` (sin compilación nativa), `.env` propio para Next, puerto 3001 explícito, generadores con `--skip-git`/`--disable-git`, PDF fuera del repo público.
- ADR: corregir que Node 22 no está deprecado, mantener PostgreSQL 16 del compose obligatorio, reducir "reintentos", "alertas" y "monitorización" a lo que se va a construir (staging + cuarentena, filtro de errores con `requestId`, `/health`), y agregar decisiones faltantes (ORM, BFF, tests).
- Recomendación de ORM: TypeORM.

## Seguimiento

- Respuesta: "Sí, con TypeORM".
- Al generar la API, Nest CLI 12 creó un proyecto ESM con Vitest. Ante la pregunta Nest 11 + Jest / Nest 12 + Vitest / Nest 12 + Jest ESM, elegí **Nest 12 + Vitest** (la IA recomendaba Nest 11 + Jest).
