# CU-03 · Cerrar sesión

| Campo | Valor |
|---|---|
| Actor principal | Manager o Administrador |
| Otros participantes | Front (Next.js) · API (NestJS) · BD (PostgreSQL) |
| Prioridad | Obligatorio |
| Historias | HU-03 CA6 |
| Endpoints | `POST /auth/logout` |
| Pantallas | Botón «Cerrar sesión» en el encabezado de las pantallas autenticadas · `/login` |
| Diagrama | [D-03 Sesión](../diagramas/D-03-sesion.svg) |
| Estado | Implementado |

## Objetivo
El usuario termina su sesión y vuelve a la pantalla de login.

## Precondiciones
- El usuario tiene una sesión iniciada (CU-02): el navegador tiene la cookie `catalogo_session`.

## Disparador
El usuario pulsa «Cerrar sesión».

## Flujo principal

| # | Quién | Acción |
|---|---|---|
| 1 | Usuario | Pulsa «Cerrar sesión». |
| 2 | Front | Envía `POST /auth/logout` con `credentials: 'include'`. |
| 3 | API | Borra la cookie con un `Set-Cookie` vacío: es httpOnly y solo la API puede borrarla. |
| 4 | API | Verifica el JWT de la cookie y guarda su `jti` en `revoked_tokens` hasta su expiración (`exp`). De paso purga las revocaciones vencidas. |
| 5 | API | Responde `204 No Content`. |
| 6 | Front | Limpia el estado de sesión (usuario y rol) y avisa a las otras pestañas con `BroadcastChannel`. |
| 7 | Front | Redirige a `/login`. |

## Flujos alternos
- **A1 (cierre automático).** Cualquier petición a la API devuelve `401` (sesión expirada, revocada o inválida) → el front vuelve a `/login?motivo=expired` o `/login?motivo=invalid` y muestra un texto fijo: «La sesión expiró; inicia sesión de nuevo» o «Tu sesión ya no es válida; inicia sesión de nuevo». El texto no sale de la URL: un enlace manipulado no puede mostrar un mensaje arbitrario.
- **A2 (otras pestañas).** Las demás pestañas reciben el aviso del paso 6 y también vuelven a `/login`.
- **A3 (botón «Atrás»).** Si el navegador restaura una pantalla protegida desde su caché, el front vuelve a consultar `GET /auth/me`; sin sesión, redirige a `/login`.
- **A4 (sin sesión válida).** Si la cookie no trae un JWT válido (ya expiró o es inválido), la API solo la borra y responde `204`: no hay nada que revocar.

## Excepciones
- Si `POST /auth/logout` falla (por ejemplo, la API no responde), el front limpia igual su estado y vuelve a `/login`. La cookie expira sola según `JWT_EXPIRES_IN`.
- Si la revocación falla después de borrar la cookie (por ejemplo, la base no responde), la API responde `500` con `requestId`; el navegador igual queda sin sesión, porque la cookie se borró primero.

## Reglas de negocio

| ID | Regla | Fuente |
|---|---|---|
| RN-01 | Cerrar sesión borra la cookie de sesión en la API | HU-03 CA6; [SEC-05](../../observaciones/01-seguridad.md) |
| RN-02 | Cerrar sesión revoca el token: una copia de la cookie deja de servir y recibe `401` «La sesión se cerró; inicia sesión de nuevo». Se revoca solo esa sesión; las de otros navegadores del mismo usuario siguen | ADR-09; OWASP A07 |
| RN-04 | Un token sin `jti` no se acepta, porque no se podría revocar | ADR-09 |
| RN-03 | Después de cerrar sesión, cualquier ruta protegida redirige a `/login` | ADR-12 |

## Datos

```http
POST /auth/logout
Cookie: catalogo_session=eyJhbGciOiJIUzI1NiIs...
```

```http
HTTP/1.1 204 No Content
Set-Cookie: catalogo_session=; Path=/; Expires=Thu, 01 Jan 1970 00:00:00 GMT; HttpOnly; SameSite=Strict
```

## Postcondiciones
- **Éxito:** el navegador no tiene la cookie de sesión y el usuario está en `/login`.

## Criterios de aceptación cubiertos

| HU · CA | Paso o excepción | Prueba |
|---|---|---|
| HU-03 CA6 | Pasos 1–7 | e2e: `POST /auth/logout` borra la cookie y el mismo token recibe después 401 «La sesión se cerró»; navegador: después de cerrar sesión, «Atrás» lleva a `/login` |
| HU-03 CA3 | A1 | Navegador: con un JWT alterado, la primera petición lleva a `/login` con «Tu sesión ya no es válida; inicia sesión de nuevo» |

## Trazabilidad
- **Observaciones:** [SEC-03, SEC-05](../../observaciones/01-seguridad.md).
- **ADR:** [ADR-09](../../ADR.md), ADR-12.

## Preguntas abiertas
Ninguna. Revocar todas las sesiones de un usuario a la vez (por ejemplo, al cambiar su contraseña) necesitaría una versión de sesión por usuario; ADR-09 explica por qué se descartó. El rol ya se vuelve a leer de la base en cada petición.

## Historial

| Fecha | Cambio |
|---|---|
| 2026-12-01 | Creación |
| 2026-12-01 | La sesión es una cookie httpOnly: el cierre pasa por `POST /auth/logout`; aviso entre pestañas con `BroadcastChannel` |
| 2026-12-01 | Se alinea con el código: el cierre revoca el token (`revoked_tokens`) y el front muestra el motivo con un código fijo |
