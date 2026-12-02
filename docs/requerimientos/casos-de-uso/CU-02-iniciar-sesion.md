# CU-02 · Iniciar sesión

| Campo | Valor |
|---|---|
| Actor principal | Manager o Administrador |
| Otros participantes | Front (Next.js) · API (NestJS) · BD (PostgreSQL) |
| Prioridad | Obligatorio |
| Historias | HU-03 CA1, CA2, CA4 · HU-01 CA6 |
| Endpoints | `POST /auth/login` · `GET /auth/me` |
| Pantallas | `/login` |
| Diagrama | [D-03 Sesión](../diagramas/D-03-sesion.svg) |
| Estado | Implementado |

![D-03 Sesión](../diagramas/D-03-sesion.svg)

## Objetivo
El usuario se identifica y obtiene una sesión que le da acceso al catálogo según su rol.

## Precondiciones
- La carga inicial (CU-01) creó los usuarios `admin@prueba.local` y `manager@prueba.local`.

## Disparador
El usuario abre el front sin sesión, o una petición devolvió 401 y el front lo envió a `/login`.

## Flujo principal

| # | Quién | Acción |
|---|---|---|
| 1 | Usuario | Abre `/login`, escribe usuario y contraseña y pulsa «Iniciar sesión». |
| 2 | Front | Valida que ambos campos estén completos. |
| 3 | Front | Envía `POST /auth/login` con el body `{ username, password }` y `credentials: 'include'`. |
| 4 | API | Revisa los dos límites de intentos: por IP (throttling) y por cuenta (fallos recientes de ese usuario). |
| 5 | API | Busca el usuario por `username`. |
| 6 | API | Compara la contraseña con el hash bcrypt (si el usuario no existe, compara contra un hash ficticio para tardar lo mismo). |
| 7 | API | Firma un JWT HS256 con su `JWT_SECRET`: `{ sub, username, role }`, emisor, audiencia y expiración `JWT_EXPIRES_IN`. |
| 8 | API | Responde `200 OK` con `{ user, expiresIn }` y la cookie `catalogo_session` (httpOnly, `SameSite=Strict`). |
| 9 | Front | Guarda el `user` en el contexto de sesión (no maneja el token: el navegador guarda la cookie). |
| 10 | Front | Redirige a `/products` (CU-04). |

## Flujos alternos
- **A1 (paso 1).** Al abrir el front, consulta `GET /auth/me`: si la cookie es válida, va directo a `/products`.

## Excepciones

| ID | Paso | Condición | Respuesta de la API | Comportamiento del front |
|---|---|---|---|---|
| E1 | 2 | Usuario o contraseña vacíos | — (no se envía) | «Ingresa tu usuario y tu contraseña.» |
| E2 | 4 | Más de 10 intentos en un minuto desde la misma IP | `429 Too Many Requests` | «Demasiados intentos de inicio de sesión. Espera un minuto antes de reintentar.» |
| E2b | 4 | La cuenta acumuló 5 fallos en 15 minutos (exista o no el usuario) | `429 Too Many Requests`, aunque la contraseña sea correcta | «Demasiados intentos fallidos para este usuario. Espera N minutos antes de reintentar.» |
| E3 | 5–6 | El usuario no existe o la contraseña es incorrecta | `401 Unauthorized` | «Usuario o contraseña incorrectos» (el mismo mensaje en los dos casos, RN-05) |
| E4 | 3–8 | Error inesperado | `500` con `requestId` | Mensaje genérico con el `requestId` |

## Reglas de negocio

| ID | Regla | Fuente |
|---|---|---|
| RN-01 | La API firma y valida con su propio `JWT_SECRET`; el cliente nunca conoce ni envía un secreto | [SEC-01](../../observaciones/01-seguridad.md); ADR-09 |
| RN-02 | El JWT es HS256 con `{ sub, username, role }`, emisor y audiencia propios; la API vuelve a leer el rol de la base en cada petición | PDF §7; HU-03 CA1; ADR-09 |
| RN-03 | La sesión expira según `JWT_EXPIRES_IN` (`8h`) | [SEC-03](../../observaciones/01-seguridad.md) |
| RN-04 | El JWT viaja solo en la cookie httpOnly `catalogo_session`, `SameSite=Strict`; nunca en el body, la URL ni `localStorage` | [SEC-02](../../observaciones/01-seguridad.md), [SEC-05](../../observaciones/01-seguridad.md) |
| RN-05 | Un único mensaje para usuario inexistente y contraseña incorrecta, con el mismo tiempo de respuesta | HU-03 CA2; [SEC-10](../../observaciones/01-seguridad.md) |
| RN-06 | Las contraseñas se comparan contra un hash bcrypt; nunca se guardan ni se devuelven en texto plano | [SEC-04](../../observaciones/01-seguridad.md) |
| RN-07 | Ni la contraseña ni el token se registran en los logs | ADR-07 |
| RN-08 | El login tiene dos límites: 10 intentos por minuto por IP y 5 fallos en 15 minutos por cuenta. El de cuenta solo cuenta los fallos, un login correcto lo reinicia y responde igual exista o no el usuario. La IP real detrás de un proxy sale de `TRUST_PROXY` | SEC-10; ADR-09; [SEG-10](../../SEGURIDAD.md) |

## Datos

**Request** (`POST /auth/login`)

```http
POST /auth/login
Content-Type: application/json

{ "username": "admin@prueba.local", "password": "Admin123!" }
```

**Respuesta exitosa** (`200 OK`)

```http
Set-Cookie: catalogo_session=eyJhbGciOiJIUzI1NiIs...; Max-Age=28800; Path=/; HttpOnly; SameSite=Strict
Cache-Control: no-store
```

```json
{ "user": { "id": 1, "username": "admin@prueba.local", "role": "admin" }, "expiresIn": 28800 }
```

**Con curl** (la cookie se guarda en un archivo y se reenvía)

```bash
curl -c cookies.txt -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"manager@prueba.local","password":"Manager123!"}'
curl -b cookies.txt http://localhost:3000/auth/me
```

**Credenciales inválidas** (`401`)

```json
{
  "statusCode": 401,
  "error": "Unauthorized",
  "message": "Usuario o contraseña incorrectos",
  "requestId": "c41e0d2a-0c6b-4b7e-9d0a-2f1e5a7b9c11",
  "path": "/auth/login",
  "timestamp": "2026-12-01T20:15:00Z"
}
```

## Postcondiciones
- **Éxito:** el navegador tiene la cookie de sesión; el usuario ve el catálogo con las opciones de su rol.
- **Fallo:** no hay cookie de sesión; el usuario sigue en `/login`.

## Criterios de aceptación cubiertos

| HU · CA | Paso o excepción | Prueba |
|---|---|---|
| HU-03 CA1 | Pasos 3–8 | e2e: login → 200, cookie `HttpOnly` y `SameSite=Strict`, sin token en el body |
| HU-03 CA2 | E3 | e2e: usuario inexistente y contraseña incorrecta → 401 con el mismo mensaje |
| HU-03 CA4 | Pasos 8–9 | Navegador: la cookie no es visible desde JavaScript y la sesión sobrevive a la recarga |
| HU-01 CA6 | Precondición | e2e: login exitoso con ambos usuarios después de la carga |
| RN-04 | — | e2e: `GET /auth/login?username=&password=` → 404 |
| RN-08 | E2 | API: superar el límite de intentos → 429 |

## Trazabilidad
- **Observaciones:** [SEC-01, SEC-02, SEC-03, SEC-04, SEC-05, SEC-10, SEC-11](../../observaciones/01-seguridad.md).
- **ADR:** [ADR-07](../../ADR.md) (logs), ADR-09 (seguridad), ADR-11 (contrato), ADR-12 (front).

## Preguntas abiertas
Ninguna.

## Historial

| Fecha | Cambio |
|---|---|
| 2026-12-01 | Creación |
| 2026-12-01 | Sesión en cookie httpOnly; sin login por `GET` ni `X-Jwt-Secret`; mensaje único (SEC-10) |
| 2026-12-01 | Límite de fallos por cuenta, además del límite por IP (E2b, RN-08) |
