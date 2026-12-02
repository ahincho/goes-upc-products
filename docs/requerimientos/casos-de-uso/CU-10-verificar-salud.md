# CU-10 · Verificar la salud del sistema

| Campo | Valor |
|---|---|
| Actor principal | Operador / Evaluador |
| Otros participantes | Docker (healthcheck y autoheal) · API (NestJS, Terminus) · BD (PostgreSQL) · OTel Collector (opcional) |
| Prioridad | Extra (HU-E2) |
| Historias | HU-E2 |
| Endpoints | `GET /health/live` · `GET /health/ready` · `GET /health` (igual que `/health/ready`) |
| Pantallas | — |
| Diagrama | [D-07 Salud](../diagramas/D-07-salud.svg) |
| Estado | Implementado |

![D-07 Salud](../diagramas/D-07-salud.svg)

## Objetivo
Saber rápidamente si la API está viva y si puede atender, a mano o desde el healthcheck de Docker. Son dos preguntas distintas y cada una tiene su sonda ([ADR-08](../../ADR.md)):
- **Liveness** (`/health/live`): ¿el proceso está vivo? Si no lo está, reiniciarlo lo arregla.
- **Readiness** (`/health/ready` y `/health`): ¿puede atender? Si la base no responde, reiniciar la API no arregla nada.

## Precondiciones
- La API está levantada (`pnpm dev`, o el servicio `api` del perfil `app` del compose).

## Disparador
- Docker ejecuta el healthcheck del servicio `api` cada 10 s: `GET /health/live`.
- El operador o un monitor ejecuta `curl http://localhost:3000/health/ready` o `curl http://localhost:3000/health`.

## Flujo principal

**Liveness (healthcheck de Docker)**

| # | Quién | Acción |
|---|---|---|
| 1 | Docker | Envía `GET /health/live` (sin sesión). |
| 2 | API | Revisa que el heap del proceso no pase de 512 MB. No revisa dependencias. |
| 3 | API | Responde `200` con `{ "status": "UP", "checks": { "memoryHeap": { "status": "UP" } } }`. |
| 4 | Docker | Marca el servicio como `healthy`. |

**Readiness (operador o monitor)**

| # | Quién | Acción |
|---|---|---|
| 5 | Operador | Envía `GET /health/ready` o `GET /health` (sin sesión). |
| 6 | API | Hace ping a PostgreSQL, con un límite de 1,5 s. |
| 7 | API | Si la telemetría está encendida (`OTEL_SDK_DISABLED=false`), revisa el collector por TCP, con un límite de 1 s. |
| 8 | API | Responde `200` con `status: "UP"` y el estado y el tiempo de respuesta de cada dependencia. |

## Flujos alternos
- **A1 (collector caído).** En el paso 7 el collector no responde → `200` con `status: "DEGRADED"` y `checks.telemetryCollector.status: "DOWN"`. La API sigue atendiendo; solo se pierde la telemetría. Responde 200 para que un balanceador no la saque de servicio.
- **A2 (telemetría apagada).** El paso 7 no se ejecuta: el reporte solo trae `database`.

## Excepciones

| ID | Paso | Condición | Respuesta de la API | Resultado |
|---|---|---|---|---|
| E1 | 2 | El heap pasa de 512 MB | `503` con `status: "DOWN"` | Tras 3 fallos seguidos, Docker marca el servicio `unhealthy` y `autoheal` reinicia la API |
| E2 | 6 | La base de datos no responde o supera el límite | `503` con `status: "DOWN"` y `checks.database.status: "DOWN"` | El operador sabe que la base está caída. Docker no reinicia la API: no serviría |
| E3 | 1, 5 | La API no está levantada | Sin respuesta | El healthcheck falla por conexión rechazada |

## Reglas de negocio

| ID | Regla | Fuente |
|---|---|---|
| RN-01 | Ningún endpoint de salud pide sesión | HU-E2; ADR-08 |
| RN-02 | La respuesta no expone detalles internos: solo `status` y `checks`. El mensaje de error de cada dependencia, que trae hosts y puertos internos, va al log | [SEC-08](../../observaciones/01-seguridad.md); ADR-08 |
| RN-03 | El healthcheck del compose usa el liveness, no el readiness: con la base caída, reiniciar la API no arregla nada | HU-E2; [ADR-08](../../ADR.md) |
| RN-04 | Cada comprobación tiene un tiempo límite para no colgar la sonda | ADR-08 |
| RN-05 | PostgreSQL es crítico (`DOWN`, 503); el collector no lo es (`DEGRADED`, 200) | ADR-08 |
| RN-06 | Con la telemetría encendida, el readiness también se exporta cada 15 s como la métrica `health.status` (2 `UP`, 1 `DEGRADED`, 0 `DOWN`), y Grafana alerta si queda `DOWN` o deja de llegar por más de 1 minuto | ADR-08 |

## Datos

```bash
curl -i http://localhost:3000/health/live
curl -i http://localhost:3000/health/ready
```

```json
{ "status": "UP", "checks": { "database": { "status": "UP", "responseTime": 3 } } }
```

Con la telemetría encendida y el collector caído:

```json
{ "status": "DEGRADED", "checks": { "database": { "status": "UP", "responseTime": 2 }, "telemetryCollector": { "status": "DOWN" } } }
```

## Postcondiciones
- **Éxito:** el operador (o Docker) sabe que la API está viva y puede atender.
- **Fallo:** queda claro qué falla: el proceso (liveness `DOWN`, y Docker lo reinicia), la base (readiness `DOWN`) o solo la telemetría (`DEGRADED`).

## Criterios de aceptación cubiertos

| HU · CA | Paso o excepción | Prueba |
|---|---|---|
| HU-E2 (estado de API y BD) | Pasos 5–8, E2 | e2e: `GET /health`, `GET /health/ready` y `GET /health/live` → 200 `UP`; unitarias del reporte: base caída → `DOWN` (503), collector caído → `DEGRADED` (200) |
| HU-E2 (healthcheck en compose) | Pasos 1–4 | `docker compose --profile app up -d --build` y `docker compose ps` muestra la API como `healthy` |
| RN-01 | Pasos 1 y 5 | e2e: los endpoints de salud responden sin cookie de sesión |

## Trazabilidad
- **Observaciones:** [SEC-08](../../observaciones/01-seguridad.md), [ENV-04](../../observaciones/05-entorno-y-entrega.md), [ENV-08](../../observaciones/05-entorno-y-entrega.md).
- **ADR:** [ADR-08](../../ADR.md).

## Preguntas abiertas
Ninguna. La API es el servicio `api` del `docker-compose.yml`, en el perfil `app`, con `/health/live` como healthcheck y `autoheal` para reiniciarla ([ENV-08](../../observaciones/05-entorno-y-entrega.md), ADR-08).

## Historial

| Fecha | Cambio |
|---|---|
| 2026-12-01 | Creación |
| 2026-12-01 | Se alinea con el código: liveness y readiness por separado, estados UP, DEGRADED y DOWN, y reinicio con autoheal |
| 2026-12-01 | La métrica `health.status` y sus alertas (RN-06) |
