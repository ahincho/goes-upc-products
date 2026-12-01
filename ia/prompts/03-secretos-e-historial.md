# 03 · Secretos fuera del repositorio y reescritura del historial

**Herramienta:** Claude Code · **Fecha:** 2026-12-01

## Prompt

> Ojo, a nivel de desarrollo, no debemos exponer secretos como .env, solo debemos dejar .env.example con valores dummy vale? Revisa el repo y corrige eso vale? Además revisa todo el historial de commits, hay que corregirlo vale? Ocupa force-push o similar para reescribir el historial o me recomiendas borrar el repo remoto y empezar uno nuevo?

## Qué encontró la revisión

- `.env` estaba en el primer commit y `apps/web/.env` en dos commits más. Los únicos valores eran los dummy del paquete entregado (`prueba123`, `cambia-este-secreto`), que también están en `.env.example` y en el `docker-compose.yml`: no se filtró ningún secreto real, pero el repositorio enseñaba la práctica equivocada.
- Ningún otro archivo del historial contenía tokens, llaves ni contraseñas reales.

## Decisiones

| Pregunta | Opciones | Decisión |
|---|---|---|
| Cómo publicar el historial corregido | Force-push / borrar y recrear el repositorio | **Borrar y recrear** (recomendación de la IA): con force-push GitHub sigue sirviendo los commits viejos a quien tenga su SHA; el repositorio tenía una hora y nada que perder (0 forks, estrellas o issues) |
| Correo de los commits | Noreply de GitHub / correo actual | Mantener el correo actual (la IA recomendaba el noreply) |
| Repositorio anidado del harness | `.gitignore` / nada | Ya estaba excluido en `.git/info/exclude` (local, sin publicar su nombre); no se agregó al `.gitignore` |

## Qué se hizo

1. Respaldo completo del repositorio (`git bundle --all`) antes de reescribir.
2. Reescritura en un clon aparte con `git filter-branch --tree-filter`, para no tocar los cambios sin commitear:
   - Se elimina `.env` de todos los commits.
   - `apps/web/.env` pasa a ser `apps/web/.env.example` en cada commit, así el commit `fix(web)` conserva su sentido.
   - Los `.gitignore` de cada commit ignoran todo `.env` salvo los `.env.example`.
   - El mensaje del primer commit pasa a decir `.env.example`.
   - Se conservan las fechas de autor y de commit originales.
3. Nuevos commits: script `pnpm env:init` (crea los `.env` desde los `.env.example` sin pisar los existentes), README, ADR y SEC-12.
4. Se borró el repositorio remoto y se volvió a crear con el mismo nombre, con el historial nuevo.
