# 07 · Eliminar las trampas del PDF, no mitigarlas

**Herramienta:** Claude Code · **Fecha:** 2026-12-01

## Prompt

> Ojo, leíste todas las trampas que pusieron en la prueba técnica y el PDF? Eso habría que evitarlo porque veo que si creaste código que cumple con las trampas como por ejemplo esto: *(el endpoint `GET /auth/login` con `no-store`)*. Eso está mal y debería evitarse, tal vez lo más adecuado sería rescribir todo eso creo

## Qué reconoció la IA

Las trampas estaban identificadas en `docs/observaciones/`, pero la implementación de la IA las había **cumplido mitigadas** en lugar de evitarlas. El criterio de la persona: una trampa mitigada sigue siendo una trampa.

| Trampa | Lo que había | Lo que quedó |
|---|---|---|
| Login por `GET` con la contraseña en la URL (SEC-02) | `GET /auth/login` con `no-store` | Solo `POST`; el `GET` da 404 |
| Secreto del JWT en el cliente (SEC-01) | `X-Jwt-Secret` exigido y `NEXT_PUBLIC_JWT_SECRET` en el JavaScript del navegador | Sin header ni variable pública: el secreto solo existe en la API |
| Token en `localStorage` (SEC-05) | `localStorage` | Cookie httpOnly, `SameSite=Strict`, emitida y borrada por la API |
| Token en el body (SEC-06) | Middleware que lo copiaba al header | Solo la cookie; el campo no autentica |
| Auditoría del cliente (SEC-09) | Se aceptaba y se ignoraba; el front la enviaba | 400 si se envía; el front no la envía |
| Detalle del 500 (SEC-08) | Campo `debug` con `NODE_ENV=development` | Sin `debug`; el detalle solo va al log |
| Descargar el catálogo para validar el UPC (API-01) | El formulario bajaba todos los productos | No se descarga nada; el 409 se muestra en el campo |
| Carga sin token (API-05) | `POST /load` público con una bandera | `POST /load` solo para admin; sin bandera |
| Mensajes que distinguen usuario y contraseña (SEC-10) | Mensajes distintos | «Usuario o contraseña incorrectos», con el mismo tiempo de respuesta |

## Decisiones de la persona

| Pregunta | Opciones | Decisión |
|---|---|---|
| SEC-10 | Genérico / mantener distintos | **Genérico** (revierte su decisión anterior) |
| API-05 | Eliminar el endpoint / solo admin | **Solo admin** (la IA recomendaba eliminarlo) |
| SEC-05 | Cookie httpOnly / mantener `localStorage` | **Cookie httpOnly** |

## Cómo se implementó

- `CookieJwtAuth`: un `AuthenticationProvider` de `@nestjs/authentication` que lee el JWT de la cookie, lo verifica con `JwtVerifier` y vuelve a leer el usuario de la base.
- `POST /auth/login` responde `{ user, expiresIn }` y la cookie; `POST /auth/logout` la borra (el navegador no puede borrar una cookie httpOnly).
- El front usa `credentials: 'include'`, obtiene el usuario de `GET /auth/me` y avisa el cierre de sesión a las otras pestañas con `BroadcastChannel`.

## Verificación

- `pnpm test`: 46 pruebas. `pnpm test:e2e`: 14, que ahora prueban también que no quedan trampas: el `GET` de login da 404, un `token` en el body no autentica, la auditoría del cliente da 400, la cookie es `HttpOnly` y `SameSite=Strict`, el logout la borra y el manager recibe 403 en `POST /load`.
- Navegador: login fallido con el mensaje genérico; tras el login, la cookie no es visible desde JavaScript y `localStorage` está vacío; el formulario no descarga el catálogo y muestra el 409 en el campo; logout y «Atrás» vuelven a `/login`, y la API responde 401.
