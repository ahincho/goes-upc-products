# CU-XX · <Nombre del caso de uso en infinitivo>

| Campo | Valor |
|---|---|
| Actor principal | Administrador · Manager · Operador |
| Otros participantes | Front (Next.js) · API (NestJS) · BD (PostgreSQL) |
| Prioridad | Obligatorio (HU-01 a HU-04) · Extra (HU-E1 a HU-E3) · Fuera de alcance |
| Historias | HU-XX CA<n>, … |
| Endpoints | `MÉTODO /ruta` |
| Pantallas | `/ruta-del-front` |
| Diagrama | [D-XX](../diagramas/D-XX-nombre.svg) |
| Estado | Borrador · Revisado · Aprobado |

![D-XX](../diagramas/D-XX-nombre.svg)

## Objetivo
Qué consigue el actor, en una o dos frases.

## Precondiciones
- …

## Disparador
Qué acción inicia el caso de uso.

## Flujo principal

| # | Quién | Acción |
|---|---|---|
| 1 | Actor | … |
| 2 | Front | … |
| 3 | API | … |

## Flujos alternos
- **A1 (paso n).** Condición → qué pasa → a qué paso vuelve.

## Excepciones

| ID | Paso | Condición | Respuesta de la API | Comportamiento del front |
|---|---|---|---|---|
| E1 | n | … | `4xx` … | … |

## Reglas de negocio

| ID | Regla | Fuente |
|---|---|---|
| RN-01 | … | PDF §n · OBS · ADR |

## Datos
Ejemplos de request y response (JSON).

## Postcondiciones
- **Éxito:** …
- **Fallo:** …

## Criterios de aceptación cubiertos

| HU · CA | Paso o excepción | Prueba sugerida |
|---|---|---|
| HU-XX CA<n> | … | … |

## Trazabilidad
- **Observaciones:** …
- **ADR:** …

## Preguntas abiertas
- …

## Historial

| Fecha | Cambio |
|---|---|
| AAAA-MM-DD | Creación |
