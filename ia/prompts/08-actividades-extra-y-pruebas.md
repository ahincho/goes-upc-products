# 08 · Actividades extra y pruebas unitarias de HU-E1

**Herramienta:** Claude Code · **Fecha:** 2026-12-01

## Prompts

> Revisa del documento, qué otras actividades extra se solicitaron y podría revisar, anotalo en markdowns en otra carpeta, igual como se hace en observaciones vale?

> Sí, agrégalas

## Qué hizo la IA

Leyó el PDF completo buscando lo que pide además de las historias base y lo dejó en [`docs/extras/`](../../docs/extras/README.md), con el mismo formato de `docs/observaciones/`: tipo, prioridad, peso en la evaluación, fuente, estado verificado contra el repositorio, qué falta, opciones y una propuesta.

| Grupo | Fichas |
|---|---|
| Historias extra | EXT-01 a EXT-03 (HU-E1 a HU-E3) |
| Entregables | ENT-01 a ENT-05 (repositorio, historial, `ia/`, README, hora límite) |
| Defensa técnica | DEF-01 a DEF-03 |

El hallazgo principal fue EXT-01: HU-E1 pide pruebas **unitarias** de campos obligatorios y UPC único, pero esas dos reglas solo estaban probadas en e2e, que necesitan la base levantada. Quien corriera solo `pnpm test` no las veía.

## Decisión de la persona

| Pregunta | Opciones | Decisión |
|---|---|---|
| EXT-01 | A: dejarlo en e2e · B: dos archivos de pruebas unitarias · C: B y documentar `pnpm test:cov` | **C**, la propuesta de la IA |

## Cómo se implementó

- `catalog/dto/product-input.dto.spec.ts` (10 pruebas): pasa el body por el mismo `ValidationPipe` global. Cubre los obligatorios, los campos en blanco, el UPC mal formado y la auditoría o el `token` enviados por el cliente.
- `common/all-exceptions.filter.spec.ts` (6 pruebas): el 23505 de `uq_products_upc_code` se traduce a 409 «El código UPC ya existe», y el 500 sale sin detalle técnico.
- Sin cambios de código de producción. PR #8.

## Verificación

- `pnpm test`: 62 de 62 (antes 46). `pnpm test:cov`: 91 % de líneas cubiertas.
- `oxlint --type-aware` y `tsc --noEmit` sin errores.
