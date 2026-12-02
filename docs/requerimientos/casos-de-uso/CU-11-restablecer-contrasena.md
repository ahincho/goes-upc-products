# CU-11 · Restablecer contraseña

| Campo | Valor |
|---|---|
| Actor principal | Soporte |
| Otros participantes | CLI de la API · BD (PostgreSQL) |
| Prioridad | **Fuera de alcance** (se documenta como alternativa a una práctica insegura del PDF) |
| Historias | — (deriva de PDF §7: «Soporte necesita poder consultar la contraseña de un usuario cuando la olvide») |
| Endpoints | — (propuesta: comando `pnpm user:reset-password <username>`) |
| Pantallas | — |
| Diagrama | — |
| Estado | Borrador · Fuera de alcance |

## Objetivo
Que soporte pueda devolverle el acceso a un usuario que olvidó su contraseña **sin** que las contraseñas se guarden de forma legible.

## Por qué existe este caso de uso
El PDF pide que soporte pueda **leer** la contraseña desde la base de datos. Eso obliga a guardarla en texto plano o con cifrado reversible, y cualquier acceso a la base expondría todas las contraseñas. La necesidad real de soporte es devolver el acceso, y eso se cubre con un **restablecimiento** ([SEC-04](../../observaciones/01-seguridad.md)).

## Precondiciones
- Soporte tiene acceso a la terminal del servidor de la API.

## Disparador
Un usuario avisa a soporte que olvidó su contraseña.

## Flujo principal (propuesto)

| # | Quién | Acción |
|---|---|---|
| 1 | Soporte | Ejecuta `pnpm user:reset-password manager@prueba.local`. |
| 2 | CLI | Busca el usuario. |
| 3 | CLI | Genera una contraseña temporal aleatoria (o usa la que soporte indique con `--password`). |
| 4 | CLI | Guarda su hash bcrypt en la base de datos. |
| 5 | CLI | Muestra la contraseña temporal una sola vez en la terminal. |
| 6 | Soporte | Se la entrega al usuario por un canal seguro. |

## Excepciones

| ID | Paso | Condición | Resultado |
|---|---|---|---|
| E1 | 2 | El usuario no existe | «El usuario no existe»; código de salida 1 |

## Reglas de negocio

| ID | Regla | Fuente |
|---|---|---|
| RN-01 | Las contraseñas se guardan solo como hash bcrypt; nunca se pueden leer | [SEC-04](../../observaciones/01-seguridad.md) |
| RN-02 | La contraseña temporal no se guarda en texto plano ni en los logs | ADR-07 |

## Postcondiciones
- **Éxito:** el usuario puede iniciar sesión con la contraseña temporal.

## Criterios de aceptación cubiertos
Ninguno del PDF: es una propuesta que reemplaza el requisito inseguro.

## Trazabilidad
- **Observaciones:** [SEC-04](../../observaciones/01-seguridad.md).
- **ADR:** [ADR-09](../../ADR.md).

## Preguntas abiertas
- Queda solo documentado para la defensa: el comando no se implementó.
- Una mejora posterior sería obligar a cambiar la contraseña temporal en el primer login.

## Historial

| Fecha | Cambio |
|---|---|
| 2026-12-01 | Creación |
