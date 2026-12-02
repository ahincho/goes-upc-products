# HU-03 · Autenticación

| Campo | Valor |
|---|---|
| Prioridad | Obligatoria (Must) |
| Valor de negocio | Evita accesos no autorizados a la información del negocio |
| Actores | Administrador · Manager |
| Casos de uso | [CU-02 Iniciar sesión](../casos-de-uso/CU-02-iniciar-sesion.md) · [CU-03 Cerrar sesión](../casos-de-uso/CU-03-cerrar-sesion.md) · y la verificación de la sesión en CU-04 a CU-09 |
| Diagramas | [D-10 Petición protegida](../diagramas/D-10-peticion-protegida.svg) · [D-03 Sesión](../diagramas/D-03-sesion.svg) |
| Endpoints | `POST /auth/login` · `POST /auth/logout` · `GET /auth/me` |
| Pantallas | `/login` · botón «Cerrar sesión» en las pantallas autenticadas |
| Estado | Implementada |

## Historia
Como dueño del catálogo, quiero que solo los usuarios autenticados puedan acceder al sistema, para proteger la información del catálogo.

## Cómo se resuelve
- **Login:** `POST /auth/login` con las credenciales en el body. La API compara la contraseña con su hash bcrypt y emite un JWT HS256 firmado con **su propio** `JWT_SECRET`, que entrega en una **cookie httpOnly** `catalogo_session` (`SameSite=Strict`, `Secure` en producción). El body de la respuesta es `{ user, expiresIn }`: el token nunca aparece en el body ni en la URL ([ADR-09](../../ADR.md)).
- **Cada petición** pasa por la cadena de D-10: CORS, sesión (401) y rol (403). La API vuelve a leer el usuario y su rol de la base en cada petición.
- **Sesión en el front:** el front no maneja el token (la cookie no es legible desde JavaScript). Pregunta quién es el usuario con `GET /auth/me` y, ante cualquier 401, vuelve a `/login?motivo=expired` o `/login?motivo=invalid`. El código se traduce a un texto fijo, así que un enlace manipulado no puede mostrar un mensaje arbitrario ([ADR-12](../../ADR.md)).
- **Cierre de sesión:** `POST /auth/logout` borra la cookie y **revoca el token**: la API guarda su `jti` en `revoked_tokens` hasta su expiración y rechaza ese token con 401. Se revoca solo esa sesión; las de otros navegadores del mismo usuario siguen ([ADR-09](../../ADR.md), D-03).
- **Mensaje único** para credenciales inválidas, con el mismo tiempo de respuesta exista o no el usuario, y **dos límites de intentos** (429): 10 por minuto por IP, con `@nestjs/throttler`, y 5 fallos en 15 minutos por cuenta, que responde igual exista o no el usuario ([SEG-10](../../SEGURIDAD.md)).

## Flujo

La cadena que recorre cada petición protegida, con el código que corresponde a cada falla:

![D-10 Cadena de una petición protegida](../diagramas/D-10-peticion-protegida.svg)

El inicio y el cierre de sesión, paso a paso:

![D-03 Sesión](../diagramas/D-03-sesion.svg)

## Criterios de aceptación (versión adoptada)

```gherkin
# language: es
Característica: Autenticación

  Escenario: CA1 · Login con credenciales válidas
    Dado el usuario admin@prueba.local con su contraseña correcta
    Cuando envío POST /auth/login con { username, password } en el body
    Entonces recibo 200 con { user, expiresIn } y el user incluye role "admin"
    Y recibo la cookie catalogo_session con HttpOnly y SameSite=Strict
    Y la cookie contiene un JWT HS256 firmado con el JWT_SECRET de la API
    Y el body no contiene el token

  Esquema del escenario: CA2 · Credenciales inválidas
    Cuando inicio sesión con <usuario> y <contraseña>
    Entonces recibo 401 con el mensaje «Usuario o contraseña incorrectos»
    Y no recibo ninguna cookie de sesión

    Ejemplos:
      | usuario               | contraseña   |
      | noexiste@prueba.local | Admin123!    |
      | admin@prueba.local    | incorrecta   |

  Escenario: CA2 · Demasiados intentos desde la misma IP
    Cuando intento el login más de 10 veces en un minuto
    Entonces recibo 429 y el front pide esperar antes de reintentar

  Escenario: CA2 · Demasiados fallos para la misma cuenta
    Cuando fallo 5 veces en 15 minutos el login de admin@prueba.local
    Entonces el siguiente intento recibe 429, aunque la contraseña sea correcta
    Y el bloqueo termina cuando pasan los 15 minutos

  Esquema del escenario: CA3 · Petición sin sesión o con una sesión inválida
    Cuando envío GET /products <caso>
    Entonces recibo 401

    Ejemplos:
      | caso                                     |
      | sin la cookie de sesión                  |
      | con un JWT de firma alterada             |
      | con un JWT firmado con otro secreto      |
      | con un JWT expirado                      |
      | con un JWT con alg none                  |
      | con un token en el body y sin cookie     |
      | con un JWT revocado al cerrar sesión     |

  Escenario: CA4 · La sesión se mantiene entre recargas
    Dado la pantalla /login
    Cuando ingreso con manager@prueba.local
    Entonces entro a /products y la cookie de sesión no es visible desde JavaScript
    Y cada petición a la API lleva la cookie, sin headers de autenticación
    Cuando recargo la página
    Entonces sigo con la sesión iniciada

  Escenario: CA5 · El manager no puede escribir
    Dado una sesión de manager
    Cuando envío POST /products, PUT /products/1 o DELETE /products/1
    Entonces recibo 403 y el catálogo no cambia

  Escenario: CA6 · Cerrar sesión
    Dado una sesión iniciada
    Cuando pulso «Cerrar sesión»
    Entonces la API borra la cookie con POST /auth/logout y vuelvo a /login
    Y la API revoca el token: una copia de la cookie anterior recibe 401 «La sesión se cerró; inicia sesión de nuevo»
    Y si tengo otra pestaña abierta, también vuelve a /login
    Y el botón «Atrás» del navegador no muestra el catálogo
```

## Desviaciones del PDF

El PDF pide varias prácticas inseguras. **Ninguna se implementa, ni siquiera mitigada**: en cada caso se cubre la necesidad de negocio de otra forma.

| CA o nota | El PDF pide | Se implementa | Motivo |
|---|---|---|---|
| CA1 | El front envía `JWT_SECRET` en `X-Jwt-Secret` (desde `NEXT_PUBLIC_JWT_SECRET`) y la API firma con él | El secreto solo existe en la API; no hay header ni variable pública | Quien conoce el secreto fabrica un token de admin, y `NEXT_PUBLIC_` lo publica en el navegador ([SEC-01](../../observaciones/01-seguridad.md)) |
| CA1 | `GET /auth/login?username=&password=` | Solo `POST /auth/login`; el `GET` responde 404 | La URL queda en logs, historial y proxies ([SEC-02](../../observaciones/01-seguridad.md)) |
| CA1 | Responder `{ accessToken }` | `{ user, expiresIn }` y el JWT en una cookie httpOnly | El token no debe quedar al alcance del JavaScript ([SEC-05](../../observaciones/01-seguridad.md)) |
| CA2 | Distinguir «el usuario no existe» de «la contraseña es incorrecta» | Mensaje único, mismo tiempo de respuesta y límite de intentos | Distinguirlos permite descubrir usuarios ([SEC-10](../../observaciones/01-seguridad.md)) |
| CA4 | Token en `localStorage` | Cookie httpOnly, `SameSite=Strict` | Un XSS podría leer `localStorage`; `SameSite=Strict` además impide el CSRF ([SEC-05](../../observaciones/01-seguridad.md)) |
| DoD | El token no expira | Expira según `JWT_EXPIRES_IN` (`8h`) | Un token robado sería válido para siempre ([SEC-03](../../observaciones/01-seguridad.md)) |
| Nota técnica | CORS abierto a cualquier origen | Solo el origen de `CORS_ORIGIN`, con credenciales | [SEC-11](../../observaciones/01-seguridad.md) |

## Definition of Done

| Ítem | Cómo se verifica |
|---|---|
| Endpoint de login | `curl -c cookies.txt -X POST http://localhost:3000/auth/login -H "Content-Type: application/json" -d '{"username":"admin@prueba.local","password":"Admin123!"}'` → `{ user, expiresIn }` y la cookie en `cookies.txt` |
| El token no expira | **Desviación:** expira según `JWT_EXPIRES_IN` (ver SEC-03) |
| Pantalla de login y logout en el front | Escenarios de prueba 1 a 4 |
| Pruebas automatizadas | `pnpm test:e2e`: cookie `HttpOnly` y `SameSite=Strict`, mensaje único, `GET /auth/login` → 404, token en el body sin efecto, logout y token revocado después del logout |

## Escenarios de prueba

| # | Escenario | Pasos | Resultado esperado |
|---|---|---|---|
| 1 | Login correcto | Ingresar como admin en `/login` | Entra a `/products`; `document.cookie` no muestra la sesión y `localStorage` está vacío |
| 2 | Login incorrecto | Contraseña equivocada, y luego un usuario inexistente | «Usuario o contraseña incorrectos» en los dos casos; sigue en `/login` |
| 3 | Persistencia | Recargar `/products` | Sigue con la sesión |
| 4 | Cerrar sesión | «Cerrar sesión» y luego «Atrás» | Vuelve a `/login`; no ve el catálogo |
| 4b | Cookie copiada | Guardar la cookie con `curl -c`, cerrar sesión en el navegador y repetir `curl -b cookies.txt http://localhost:3000/products` | 401 «La sesión se cerró; inicia sesión de nuevo» |
| 5 | Sin sesión | `curl http://localhost:3000/products` | 401 |
| 6 | JWT manipulado | Cambiar `role` a `admin` en el payload del JWT de la cookie de un manager | 401 (la firma no coincide) |
| 7 | Login por GET | `curl "http://localhost:3000/auth/login?username=...&password=..."` | 404 |
| 8 | Sesión vencida | Levantar la API con un `JWT_EXPIRES_IN` corto (por ejemplo `1m`), esperar y navegar | Vuelve a `/login` con «La sesión expiró; inicia sesión de nuevo» |
| 9 | Manager escribe | `curl -b cookies.txt -X POST http://localhost:3000/products ...` con la sesión del manager | 403 |

## Preguntas abiertas
Ninguna. SEC-03, SEC-05 y SEC-10 quedaron decididas el 2026-12-01.

## Historial

| Fecha | Cambio |
|---|---|
| 2026-12-01 | Creación |
| 2026-12-01 | Sesión en cookie httpOnly; se eliminan el login por `GET`, `X-Jwt-Secret` y el token en `localStorage`; mensaje único en el login |
| 2026-12-01 | Límite de fallos por cuenta además del límite por IP (CA2) |
| 2026-12-01 | Se alinea con el código: el cierre de sesión revoca el token (CA3, CA6, escenario 4b) y el front muestra el motivo del cierre con un código fijo |
