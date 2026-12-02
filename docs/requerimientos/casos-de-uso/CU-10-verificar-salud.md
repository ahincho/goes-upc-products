# CU-10 · Verificar la salud del sistema

| Campo | Valor |
|---|---|
| Actor principal | Operador / Evaluador |
| Otros participantes | Docker (healthcheck) · API (NestJS) · BD (PostgreSQL) |
| Prioridad | Extra (HU-E2) |
| Historias | HU-E2 |
| Endpoints | `GET /health` |
| Pantallas | — |
| Diagrama | [D-07 Salud](../diagramas/D-07-salud.svg) |
| Estado | Implementado |

![D-07 Salud](../diagramas/D-07-salud.svg)

## Objetivo
Saber rápidamente si la API está en pie y puede hablar con la base de datos, a mano o desde el healthcheck de Docker.

## Precondiciones
- La API está levantada.

## Disparador
El operador ejecuta `curl http://localhost:3000/health`, o Docker ejecuta el healthcheck del servicio de la API.

## Flujo principal

| # | Quién | Acción |
|---|---|---|
| 1 | Operador o Docker | Envía `GET /health` (sin sesión). |
| 2 | API | Ejecuta el indicador de base de datos de `@nestjs/terminus` (`SELECT 1` con tiempo límite). |
| 3 | BD | Responde. |
| 4 | API | Responde `200 OK` con `{ "status": "ok", "info": { "database": { "status": "up" } } }`. |
| 5 | Docker | Marca el servicio como `healthy`. |

## Flujos alternos
Ninguno.

## Excepciones

| ID | Paso | Condición | Respuesta de la API | Resultado |
|---|---|---|---|---|
| E1 | 2–3 | La base de datos no responde o supera el tiempo límite | `503 Service Unavailable` con `{ "status": "error", "error": { "database": { "status": "down" } } }` | Docker marca el servicio como `unhealthy` |
| E2 | 1 | La API no está levantada | Sin respuesta | El healthcheck falla por conexión rechazada |

## Reglas de negocio

| ID | Regla | Fuente |
|---|---|---|
| RN-01 | `/health` no pide sesión | HU-E2; ADR-08 |
| RN-02 | La respuesta no expone detalles internos (ni cadena de conexión, ni versiones, ni stack) | [SEC-08](../../observaciones/01-seguridad.md) |
| RN-03 | Se usa como `healthcheck` de la API en `docker-compose.yml` | HU-E2; [ADR-08](../../ADR.md) |
| RN-04 | La comprobación tiene un tiempo límite para no colgar el healthcheck | ADR-08 |

## Datos

```bash
curl -i http://localhost:3000/health
```

```json
{ "status": "ok", "info": { "database": { "status": "up" } }, "error": {}, "details": { "database": { "status": "up" } } }
```

## Postcondiciones
- **Éxito:** el operador (o Docker) sabe que la API y la base de datos funcionan.
- **Fallo:** queda claro que la base de datos no responde (503) o que la API no está levantada.

## Criterios de aceptación cubiertos

| HU · CA | Paso o excepción | Prueba sugerida |
|---|---|---|
| HU-E2 (estado de API y BD) | Pasos 1–4, E1 | API: con la BD arriba → 200; con el indicador de BD simulado caído → 503 |
| HU-E2 (healthcheck en compose) | Paso 5 | `docker compose ps` muestra la API como `healthy` |
| RN-01 | Paso 1 | API: `GET /health` sin headers → 200 |

## Trazabilidad
- **Observaciones:** [SEC-08](../../observaciones/01-seguridad.md), [ENV-04](../../observaciones/05-entorno-y-entrega.md).
- **ADR:** [ADR-08](../../ADR.md).

## Preguntas abiertas
Ninguna. La API es el servicio `api` del `docker-compose.yml`, en el perfil `app`, con `/health` como healthcheck ([ENV-08](../../observaciones/05-entorno-y-entrega.md), decidida el 2026-12-01).

## Historial

| Fecha | Cambio |
|---|---|
| 2026-12-01 | Creación |
