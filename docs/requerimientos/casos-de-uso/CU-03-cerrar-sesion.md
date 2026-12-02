# CU-03 · Cerrar sesión

| Campo | Valor |
|---|---|
| Actor principal | Manager o Administrador |
| Otros participantes | Front (Next.js) · API (NestJS) |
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
| 3 | API | Responde `204 No Content` con un `Set-Cookie` que borra `catalogo_session`. La cookie es httpOnly: solo la API puede borrarla. |
| 4 | Front | Limpia el estado de sesión (usuario y rol) y avisa a las otras pestañas con `BroadcastChannel`. |
| 5 | Front | Redirige a `/login`. |

## Flujos alternos
- **A1 (cierre automático).** Cualquier petición a la API devuelve `401` (sesión expirada o inválida) → el front vuelve a `/login` con el motivo, por ejemplo «La sesión expiró; inicia sesión de nuevo».
- **A2 (otras pestañas).** Las demás pestañas reciben el aviso del paso 4 y también vuelven a `/login`.
- **A3 (botón «Atrás»).** Si el navegador restaura una pantalla protegida desde su caché, el front vuelve a consultar `GET /auth/me`; sin sesión, redirige a `/login`.

## Excepciones
- Si `POST /auth/logout` falla (por ejemplo, la API no responde), el front limpia igual su estado y vuelve a `/login`. La cookie expira sola según `JWT_EXPIRES_IN`.

## Reglas de negocio

| ID | Regla | Fuente |
|---|---|---|
| RN-01 | Cerrar sesión borra la cookie de sesión en la API | HU-03 CA6; [SEC-05](../../observaciones/01-seguridad.md) |
| RN-02 | El JWT no se revoca en el servidor: si alguien lo copió antes del cierre, sigue siendo válido hasta su expiración (`8h`). Es una limitación conocida del diseño con JWT sin lista de revocación; la cookie httpOnly impide que un script lo copie | [SEC-03](../../observaciones/01-seguridad.md) |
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
| HU-03 CA6 | Pasos 1–5 | e2e: `POST /auth/logout` borra la cookie; navegador: después de cerrar sesión, «Atrás» lleva a `/login` y la API responde 401 |
| HU-03 CA3 | A1 | Navegador: con un JWT alterado, la primera petición lleva a `/login` con «El token no es válido» |

## Trazabilidad
- **Observaciones:** [SEC-03, SEC-05](../../observaciones/01-seguridad.md).
- **ADR:** [ADR-09](../../ADR.md), ADR-12.

## Preguntas abiertas
- Si se quisiera revocar tokens (por ejemplo, al cambiar un rol), haría falta un `tokenVersion` en la tabla de usuarios (opción C de SEC-03). Fuera del alcance actual; el rol ya se vuelve a leer de la base en cada petición.

## Historial

| Fecha | Cambio |
|---|---|
| 2026-12-01 | Creación |
| 2026-12-01 | La sesión es una cookie httpOnly: el cierre pasa por `POST /auth/logout`; aviso entre pestañas con `BroadcastChannel` |
