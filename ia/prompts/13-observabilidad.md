# 13 · Observabilidad: OpenTelemetry, salud, dashboard y alertas

> Registrado el 2026-12-02, después de la hora límite de la entrega; describe trabajo que ya estaba en main.

**Herramienta:** Claude Code (desktop) con Docker, GitHub CLI y el navegador integrado · **Fecha:** 2026-12-01 y 2026-12-02

## Prompt

> Como es una prueba técnica me gustaría empezar con OTEL y su despliegue estándar con un collector y grafana, loki, mimir y demás vale? Te parece?

> Podrías levantar el stack de observabilidad, crear el dashboard con principales métricas para la app en NestJs y Frontend? Por cierto en frontend recuerdo que habría que agregar algo como por ejemplo tema de envío seguro con TLS me parece, cuando lo implementé en otra ocasión había ese detalle, podemos empezar con estas actividades?

> Para backend usar Terminus, librería de NestJs para poder manejar los health checks de live y ready vale? En ready debemos manejar la conectividad a los servicios externos, si falla una conectividad debería marcar como degradado vale? Así mismo debemos revisar que hayan 3 estados UP, DEGRADED y DOWN y que docker sea capaz de poder reiniciar el servicio si es que pasa eso vale?

> Además el dashboard debería estar versionado en el repositorio creo, así podemos replicarlo y crearlo nuevamente cada vez que se levanta el docker compose o se borra vale?

> Sigamos con el panel de estado de salud, luego vamos con la parte de las alertas versionadas vale? Eso se puede dejar en el JSON de grafana que se carga al iniciar?

> Ojo el tema del event loop de NodeJs, debe estar diferenciado por front y back vale?

> Sigamos con las alertas que avisan, la 1 y 2, te recomiendo por correo y que eso sea una variable de entorno que se pueda configurar, actualizarlo y dejarlo claro en el readme

> Sigamos con las pruebas del front en local, lo más rápido posible, terminemos esos 5 puntos

## Qué respondió la IA

- **Despliegue estándar:** la API y el front exportan por OTLP a un collector, que reenvía a `grafana/otel-lgtm` (Grafana con Tempo, Loki y Prometheus). Todo es un perfil opcional del compose y viene apagado (`OTEL_SDK_DISABLED=true`). Mimir queda documentado para producción.
- **TLS en el front:** el navegador nunca habla con el collector. Envía sus eventos con `sendBeacon` a `/api/telemetry`, en su propio origen y su propio HTTPS, y el servidor de Next.js los exporta. Un `http://collector` desde un sitio `https://` se bloquea por contenido mixto.
- **Salud con Terminus:** `/health/live` y `/health/ready` con `UP`, `DEGRADED` y `DOWN`.
  - El collector caído da `DEGRADED` (200).
  - PostgreSQL caído da `DOWN` (503): sin la base, la API no puede atender.
- **Reinicio:** Docker Compose no reinicia un contenedor `unhealthy`, así que se sumó `autoheal`. El healthcheck usa el liveness: reiniciar la API no arregla una base caída.
- **Versionado:** el dashboard ya estaba versionado. Las alertas no van en el JSON del dashboard, sino en su propio archivo de provisioning, que también se carga al iniciar.

## Qué se descartó o modificó

- **Una dependencia caída siempre como degradado:** se modificó. Solo el collector da `DEGRADED`; PostgreSQL da `DOWN`.
- **Solo dos endpoints de salud:** la persona preguntó por qué existía `/health`. Es el endpoint que pide la historia HU-E2, así que eligió «Conservarlo como alias» de `/health/ready`.
- **`${VAR:?}` en el compose para las variables obligatorias:** se descartó porque rompe cualquier comando, también el que levanta solo la base. Las valida `infra/grafana/entrypoint.sh` al arrancar Grafana.
- **Reemplazar la configuración de Prometheus de la imagen para detectar el collector caído:** se descartó. El collector envía sus propias métricas directo a Grafana.
- **Errores encontrados al probar las alertas, y corregidos:**
  - la alerta de API caída se habría dado por resuelta al caer el collector; se corrigió con `KeepLast`;
  - cambiaba de instancia y mandaba un correo «resuelta + disparada»; se corrigió con `max(...)`.
- **SDK web de OpenTelemetry en el navegador:** se descartó por el mismo problema de TLS. La traza se une con `traceparent` y un span que arma el servidor de Next.js.
- **Retención de Loki:** no tiene flag, así que sus logs quedan sin límite y quedó documentado.

## Qué quedó

- **PR #6:**
  - pino y OpenTelemetry en la API (`apps/api/src/observability/`);
  - telemetría del front (`/api/telemetry`);
  - collector (`infra/otel/collector.yaml`) y dashboard (`infra/grafana/dashboards/catalogo.json`);
  - `/health/live` y `/health/ready` con autoheal.
- **PR #27:** `GRAFANA_ADMIN_PASSWORD` obligatoria, volumen `lgtm-data` y la extensión `health_check` del collector en `127.0.0.1:13133`. El #24, de otra sesión, dejó los puertos en `127.0.0.1` y el acceso anónimo como Viewer.
- **PR #33:**
  - métrica `health_status` y fila de salud en el dashboard;
  - runtime de Node.js separado entre la API y el servidor de Next.js;
  - 4 alertas en `infra/grafana/provisioning/alerts.yaml`.
- **PR #38:**
  - alertas por correo con `ALERT_EMAIL_TO` y `SMTP_*`, y Mailpit en local (`http://localhost:8025`);
  - alerta de collector caído;
  - traza navegador → API → SQL con `traceparent`;
  - Vitest y 69 pruebas en el front;
  - alertas de LCP, INP y errores de JavaScript;
  - retención de 7 días para métricas y trazas.
- **ADR-07 y ADR-08** en `docs/ADR.md`, y la sección de observabilidad del README.

## Verificación

- **Salud en Docker:** `UP` con todo arriba; `DEGRADED` (200) con el collector detenido; `DOWN` (503) con la API desconectada de la red, sin reiniciarse. Con el proceso congelado (`docker kill -s STOP`), autoheal lo marcó `unhealthy` y lo reinició.
- **Dashboard:** se borró y se recreó el contenedor de Grafana, y el dashboard volvió solo. Una métrica de prueba, la contraseña y el dashboard sobrevivieron a recrear el contenedor.
- **Correos en Mailpit:**
  - «API caída o sin reportar» disparada (03:03 UTC) y resuelta (03:13 UTC);
  - «Collector de telemetría caído» disparada (03:07 UTC) y resuelta (03:12 UTC).
- **Tempo:** `catalogo-web-browser GET /products` (349 ms) → `catalogo-api GET /products` (33 ms) → 3 `pg.query`.
- **CI:** cada PR pasó con sus checks en verde (lint, unitarias, e2e, imagen de la API, auditoría y CodeQL), y también el CI de `main` después de cada merge.
