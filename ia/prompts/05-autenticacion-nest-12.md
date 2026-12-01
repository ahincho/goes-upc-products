# 05 · Autenticación y autorización con los paquetes de NestJS 12

**Herramienta:** Claude Code (con un subagente que leyó la documentación) · **Fecha:** 2026-12-01

## Prompt

> Para authn y authz usar esta nueva implementación que me parece interesante vale? https://docs.nestjs.com/security/authentication
> https://docs.nestjs.com/security/authorization

## Contexto

HU-03 ya estaba implementada y verificada con `@nestjs/jwt` y guards propios (`JwtAuthGuard`, `RolesGuard` con `@Roles`). La IA leyó las dos páginas con un subagente y después revisó los tipos del paquete instalado, porque la documentación es larga y parte llegó resumida.

## Lo que la IA advirtió antes de cambiar

| Tema | Paquete | Prueba |
|---|---|---|
| Versión | `0.1.x`, publicado en septiembre de 2026 | — |
| Token en el body | Solo lee `Authorization: Bearer` | El PDF lo pide en las escrituras |
| Contraseñas | `PasswordHasher` con scrypt | La carga ya guarda bcrypt |
| Secreto | Mínimo 32 bytes; `issuer` y `audience` | El secreto dummy tenía 19 caracteres |
| Errores | Mensajes en inglés y `errorCode` | Formato único en español con `requestId` |

La IA recomendaba mantener la implementación existente y documentar los paquetes como evolución, por el plazo. **La persona decidió adoptar los dos paquetes.**

## Cómo se resolvió cada choque

- **Token en el body:** middleware de Nest que lo copia a `Authorization` y lo quita del body. El primer intento lo registró con `app.use()` y no funcionó: corre antes del parser JSON. Se movió al `MiddlewareConsumer`.
- **bcrypt:** se mantiene; el login valida con bcrypt y emite con `TokenService.issue()`.
- **Secreto:** `.env.example` con un valor dummy de 40 caracteres; `validateEnv` exige 32 bytes.
- **Errores:** los 401 del paquete no siempre traen `errorCode`; el filtro los reconoce por la causa (`AuthenticationError`) y los traduce.
- **Orden de guards:** `AuthenticationModule` con `globalGuard: false` y su guard registrado después de `JwtSecretGuard`.
- **Rol:** el token lo lleva (lo pide el PDF), pero la API lo vuelve a leer de la base en cada petición.

## Verificación

Se repitieron las pruebas de HU-03 contra la API: login por `POST` y `GET`, mensajes distintos de SEC-10, `X-Jwt-Secret`, los 401 de CA3 (sin token, firma alterada, otro secreto, expirado, `alg none`, rol manipulado), `WWW-Authenticate`, el campo `token` en el body y el 429. 46 pruebas unitarias en verde.
