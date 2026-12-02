# 12 · DevSecOps y seguridad según OWASP Top 10

> Registrado el 2026-12-02, después de la hora límite de la entrega; describe trabajo que ya estaba en main.

**Herramienta:** Claude Code (app de escritorio) con GitHub CLI · **Fecha:** 2026-12-02, de 01:11 a 03:45 UTC

## Prompt

> Esta sesión será dedicada a revisar problemas de seguridad o ciberseguridad así como integraciones de CI/CD en el proyecto en general vale? Por favor, empieza con un escaneo rápido de frontend y backend y dame recomendaciones, seguir el estándar de OWASP 10 para apps web

Después de los arreglos rápidos y del CI:

> Sigamos con la revocación de sesión al cerrar sesión

> Revisa la corrida del CI y mergea si está en verde. Además dame el listado de problemas u observaciones de ciberseguridad que hemos encontrado, anotarlo en la docs en un markdown vale? Tener en cuenta las reglas de OWASP Top 10 y verificar si ya se subsanaron los hallazgos principales

> Vamos con los problemas de ciberseguridad abiertos por favor vale? Hay que solucionarlos, analiza cada uno y me indicas cuál sería una o dos formas de solucionarlo vale? Haz PR del documento vale?

El resto fueron aprobaciones paso a paso: abrir cada PR, activar Auto-fix y mergear solo con los checks en verde, como «Mergea el #36 si está en verde».

## Qué respondió la IA

- Un escaneo de la API, el front, Docker y las dependencias con OWASP Top 10:2025, y un orden de trabajo: arreglos rápidos, pipeline de CI y cambios de diseño. `pnpm audit` no encontró vulnerabilidades conocidas y el historial de git no tenía secretos.
- `docs/SEGURIDAD.md`, con 19 hallazgos verificados contra `main` (SEG-01 a SEG-19), cada uno con su categoría OWASP, severidad, estado y evidencia. Uno era nuevo y grave: Grafana publicado en la red con acceso anónimo como `Admin` (SEG-13).
- Para cada hallazgo abierto, una o dos opciones con su costo y una recomendación. La persona elegía y cada arreglo iba en su propio PR.

## Qué se descartó o modificó

- **La recomendación de la IA para SEG-09.** Proponía rechazar las contraseñas públicas de los usuarios semilla solo al cargarlos, para que el compose siguiera arrancando. La persona eligió «Rechazar al arrancar»: con `NODE_ENV=production` la API no arranca con ellas. El costo aceptado es que el servicio `api` del compose pide contraseñas propias en el `.env`.
- **El diseño de SEG-10 que traía el documento.** Proponía un segundo límite de `ThrottlerModule` por cuenta. Al implementarlo, la IA lo cambió por un contador de intentos fallidos, porque el throttler cuenta también los logins correctos y bloquearía a un usuario legítimo.
- **Un PR duplicado de SEG-13.** Otra sesión abrió el #25 con el mismo cambio de documento que el #26. La persona eligió «Deja el #26»; el #25 ya se había mergeado, así que el #26 se actualizó con `main` y entró encima.
- **Las opciones B descartadas:** quitar el acceso anónimo a Grafana (SEG-13), exigir PR y rama al día en el ruleset (SEG-19) y una tabla `audit_events` en la base (SEG-11).
- **SEG-12 y SEG-17 siguen abiertos.** SEG-12 se analizó (un tope con `X-Total-Count` o paginación), pero no se empezó por el cierre de las 03:45 UTC.

## Qué quedó

- PR #12: cabeceras de seguridad en la API y el front, sin `X-Powered-By`; puertos del compose en `127.0.0.1`; imagen de la API sin root; `?motivo=` del login traducido a un texto fijo; una cookie mal codificada responde 401.
- PR #14: CI (`.github/workflows/catalogo-upc-ci.yml`), CodeQL, Dependabot y `pnpm audit`. Ruleset `main-required-checks` con los checks obligatorios; el PR #32 registra el bloqueo de force-push y de borrado de `main` (SEG-19).
- PR #22: cerrar sesión revoca el `jti` del JWT hasta su expiración, con la tabla `revoked_tokens`.
- PR #23: la revisión en `docs/SEGURIDAD.md`. PR #24 y #26: Grafana y el collector solo en `127.0.0.1`, anónimo como `Viewer`, y `scripts/ci/check-compose-exposure.sh` en el CI.
- PR #30: `SEED_ADMIN_PASSWORD` y `SEED_MANAGER_PASSWORD`, rechazadas en producción si son las públicas.
- PR #36: 5 intentos fallidos en 15 minutos por cuenta, además del límite por IP, y `TRUST_PROXY` obligatoria.
- PR #44: eventos `security.*` (login, logout, sesión revocada, 403 y escrituras del catálogo) en Loki y en la fila «Seguridad» del dashboard.

## Verificación

- Cada PR entró con merge commit y `--match-head-commit`, después de ver los checks requeridos en verde y sin anotaciones.
- PR #22: 91 pruebas unitarias y 22 e2e. PR #44: 135 unitarias y 23 e2e, y los eventos revisados en Loki y en un Grafana de prueba.
- SEG-13: sin credenciales y con `Viewer`, `/api/admin/settings` responde 403.
- SEG-09: la prueba de humo del CI arranca la imagen en producción con la contraseña pública y exige que se niegue a arrancar.
- SEG-19: `GET /repos/ahincho/goes-upc-products/rules/branches/main` devuelve `required_status_checks`, `non_fast_forward` y `deletion`.
