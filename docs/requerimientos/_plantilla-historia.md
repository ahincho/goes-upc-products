# HU-XX · Título de la historia

| Campo | Valor |
|---|---|
| Prioridad | Obligatoria · Extra |
| Valor de negocio | Por qué importa |
| Actores | Quién la usa |
| Casos de uso | [CU-XX](../casos-de-uso/CU-XX-nombre.md) |
| Diagramas | [D-XX](../diagramas/D-XX-nombre.svg): qué muestra |
| Endpoints | `MÉTODO /ruta` |
| Pantallas | `/ruta` |
| Estado | Borrador · Revisada · Aprobada |

## Historia
Como <actor>, quiero <capacidad>, para <beneficio>.

## Cómo se resuelve
Resumen en tres a cinco viñetas de la solución, con enlaces a los casos de uso y al ADR.

## Flujo
Diagrama principal de la historia y, si hace falta, los diagramas de sus casos de uso.

![D-XX](../diagramas/D-XX-nombre.svg)

## Criterios de aceptación (versión adoptada)
Los criterios del PDF reescritos como escenarios verificables. Donde la versión adoptada se aparta del PDF, se explica en "Desviaciones del PDF".

```gherkin
# language: es
Característica: Título de la historia

  Escenario: CA1 · Resumen del criterio
    Dado <estado inicial>
    Cuando <acción>
    Entonces <resultado verificable>
```

## Desviaciones del PDF

| CA o nota | El PDF pide | Se implementa | Motivo |
|---|---|---|---|
| CAx | … | … | [OBS-XX](../../observaciones/…) |

## Definition of Done

| Ítem | Cómo se verifica |
|---|---|
| … | comando, prueba o revisión |

## Escenarios de prueba
Recorrido para probar la historia de punta a punta (sirve también como guion de la demostración).

| # | Escenario | Pasos | Resultado esperado |
|---|---|---|---|
| 1 | … | … | … |

## Preguntas abiertas
- …

## Historial

| Fecha | Cambio |
|---|---|
| AAAA-MM-DD | Creación |
