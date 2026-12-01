# 04 · Implementación de las historias de usuario

**Herramienta:** Claude Code · **Fecha:** 2026-12-01

## Prompt

> Hola, sigamos con tema de desarrollo vale? También dejando en la carpeta de IA todo el tema de implementación vale? Entonces, elaboremos todas las HU, analizando cada una por separado. El agente de diseño ya analizó las historias y quisiera que revises, además me comentó esto:
> En ADR-12 agrega: las rutas /products/new y /products/[id]/edit verifican el rol del token; si es manager, redirigen a /products con «No tienes permisos para esta acción» sin llamar a la API (HU-04 CA3, CU-06 A4, CU-07 A5). La API sigue respondiendo 403 de todas formas.

## Revisión del análisis del agente de diseño

`docs/requerimientos/historias/HU-01` a `HU-04` están completas y son coherentes con el ADR y con el modelo ya implementado. Se verificó:

- Los conteos de HU-01 coinciden con las observaciones del CSV: 11 filas rechazadas (CSV-02, 04, 05, 06, 07, 12, 14, 15, 16, 17 y 18), 3 advertencias (líneas 49, 76 y 111) y 109 productos.
- Las subcategorías de BEB (4) y de LAC (3) que citan los criterios coinciden con el CSV.
- Los diagramas que enlazan (D-08 a D-11) existen.

## Decisiones tomadas en esta conversación

| Tema | Opciones | Decisión | Quién |
|---|---|---|---|
| Integración | Rama por HU + merge directo / rama por HU + PR | **Rama por HU + PR**; el merge lo hace la persona | Persona (la IA recomendaba merge directo por el plazo) |
| SEC-10, mensajes del login | Genérico / distintos | **Distintos**, como pide el PDF, con límite de intentos (429) | Persona (la IA recomendaba el genérico) |
| SEC-07, borrar con GET | Solo `DELETE` / `DELETE` + alias `GET` | **Solo `DELETE`** | Persona |
| CU-07, UPC editable | Editable / solo lectura | **Editable**, con 409 si choca con otro producto | Revisión del PDF §6 ("obligatorio al crear y al editar") y de CU-07 (RN-04, E7) |
| SEC-03, expiración | — | `JWT_EXPIRES_IN=8h` en el `.env.example` | Valor por defecto propuesto por la IA, sin objeción |
| DB-02, nombres de categorías | — | Diccionario fijo en la carga, documentado como supuesto | Valor por defecto propuesto por la IA, sin objeción |
| `GET /products?subCategoryCode=` | — | No se implementa; HU-01 CA1 se cumple con el modelo y `/categories/:code/subcategories` | Valor por defecto propuesto por la IA, sin objeción |
| ADR-12 | — | Se agrega la protección por rol de `/products/new` y `/products/[id]/edit` | Pedido del agente de diseño |

## Plan

Ver [`planes/02-implementacion-hu.md`](../planes/02-implementacion-hu.md).
