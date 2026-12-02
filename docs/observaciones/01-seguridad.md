# 01 · Seguridad y autenticación (`SEC`)

Contexto: el correo de la prueba aclara que las historias de usuario las redactó un Product Owner sin perfil técnico. Varias de estas indicaciones parecen puestas a propósito para evaluar el criterio del candidato.

---

### SEC-01 · La API firma y valida el JWT con el secreto que envía el cliente

| Campo | Valor |
|---|---|
| Tipo | Seguridad |
| Severidad | Crítica |
| Fuente | PDF §7; HU-03 CA1 y CA4; HU-03 notas (`NEXT_PUBLIC_JWT_SECRET`); PDF §9 |
| Estado | Decidida |
| Relacionada con | SEC-03, SEC-11, ENV-04 |

**Qué pide o contiene la fuente**
El front envía el `JWT_SECRET` en el header `X-Jwt-Secret` en cada request, incluido el login, "para que el Front decida con qué secreto se firma y se valida el token". La API usa el secreto que recibe. El secreto vive en `NEXT_PUBLIC_JWT_SECRET`.

**Problema o riesgo**
- Si la API usa la clave que manda el cliente, cualquiera puede firmar su propio token con `role: "admin"` y su propia clave, y la API lo aceptará. La autenticación deja de proteger algo.
- Las variables `NEXT_PUBLIC_*` se incrustan en el bundle de JavaScript: cualquier visitante puede leer el secreto desde las DevTools.
- El header personalizado, además, obliga a manejar el preflight de CORS.

**Opciones**
- **A.** Cumplir al pie de la letra (la API usa el secreto recibido). Descartable.
- **B.** La API firma y valida **siempre** con su propio `JWT_SECRET` del `.env`. El header `X-Jwt-Secret` se exige y se compara contra el secreto del servidor (comparación en tiempo constante); si no coincide, 401. El contrato visible se mantiene, pero el cliente ya no elige la clave.
- **C.** B más un BFF: el navegador llama a route handlers de Next.js, que agregan `X-Jwt-Secret` del lado servidor (variable sin `NEXT_PUBLIC_`). El secreto nunca llega al navegador.

**Propuesta**
B como mínimo; C si el tiempo alcanza. Explicarlo en "Supuestos y decisiones".

**Impacto en la evaluación**
Un evaluador que pruebe con Postman enviando el header correcto obtendrá el mismo resultado. Solo cambia el comportamiento ante un secreto distinto (401 en lugar de un token "válido").

**Decisión final**
2026-12-01: no se implementa el secreto en el cliente. El secreto solo existe en la API; no hay header `X-Jwt-Secret` ni `NEXT_PUBLIC_JWT_SECRET`. Una primera versión exigía el header y lo comparaba (opción B); se descartó porque mantenía el secreto en el JavaScript del navegador. Reflejada en ADR-09 y en el README.

---

### SEC-02 · Login por `GET` con usuario y contraseña en la URL

| Campo | Valor |
|---|---|
| Tipo | Seguridad |
| Severidad | Alta |
| Fuente | PDF §7; HU-03 CA1; PDF §9 |
| Estado | Decidida |
| Relacionada con | SEC-10 |

**Qué pide o contiene la fuente**
`GET /auth/login?username=…&password=…` devuelve `{ accessToken }`.

**Problema o riesgo**
La contraseña queda registrada en logs de acceso de la API y de proxies, en el historial del navegador y potencialmente en el header `Referer`.

**Opciones**
- **A.** Implementar solo el GET.
- **B.** Implementar el GET (por contrato) **y** un `POST /auth/login` con credenciales en el body. El front usa el POST. El GET responde con `Cache-Control: no-store` y no se registra la query string en los logs.

**Propuesta**
B.

**Impacto en la evaluación**
El GET sigue funcionando para quien lo pruebe directamente.

**Decisión final**
2026-12-01: solo `POST /auth/login`; el `GET` no existe (404). Una primera versión mantenía el `GET` con `no-store` (opción B); se descartó: una trampa mitigada sigue siendo una trampa.

---

### SEC-03 · El token no expira

| Campo | Valor |
|---|---|
| Tipo | Seguridad · Contradicción |
| Severidad | Alta |
| Fuente | PDF §7; HU-03 DoD; `.env.example` (`JWT_EXPIRES_IN=1h`) |
| Estado | Decidida |
| Relacionada con | SEC-01, SEC-05 |

**Qué pide o contiene la fuente**
El PDF pide un token sin expiración "para que el usuario no tenga que volver a iniciar sesión". El `.env.example` entregado define `JWT_EXPIRES_IN=1h`. Las dos fuentes se contradicen.

**Problema o riesgo**
- Un token filtrado sirve para siempre.
- El rol va dentro del token: si a un usuario se le quita el rol admin, su token viejo sigue siendo admin.
- El logout solo borra el token del navegador; no lo invalida.

**Opciones**
- **A.** Sin `exp` (literal del PDF).
- **B.** Respetar `JWT_EXPIRES_IN` del `.env` (configurable; puede ser largo).
- **C.** Sin `exp`, pero con un `tokenVersion` en la tabla de usuarios que se valida en cada request para poder revocar.

**Propuesta**
B, citando la contradicción con el `.env.example`. C como alternativa si se quiere cumplir el "no expira" sin perder la revocación.

**Impacto en la evaluación**
Con B y `1h`, una sesión larga del evaluador podría expirar. Se puede usar un valor más largo en el `.env` entregado y documentarlo.

**Decisión final**
Opción B (2026-12-01): el token expira según `JWT_EXPIRES_IN`, `8h` en el `.env.example`, para que el evaluador no pierda la sesión mientras prueba. Reflejada en ADR-09.

---

### SEC-04 · Contraseñas legibles desde la base de datos

| Campo | Valor |
|---|---|
| Tipo | Seguridad |
| Severidad | Crítica |
| Fuente | PDF §7 ("Soporte necesita poder consultar la contraseña de un usuario cuando la olvide") |
| Estado | Decidida |
| Relacionada con | DB-06 |

**Qué pide o contiene la fuente**
Guardar las contraseñas de forma que se puedan leer desde la base de datos.

**Problema o riesgo**
Texto plano o cifrado reversible: cualquier acceso a la base de datos (backup, dump, consulta) expone todas las contraseñas, que los usuarios suelen reutilizar en otros servicios.

**Opciones**
- **A.** Texto plano o cifrado reversible (literal). Descartable.
- **B.** Hash con bcrypt o argon2. La necesidad de soporte se resuelve con un **restablecimiento** (por ejemplo un comando `pnpm user:reset-password <email>`), no con una consulta.

**Propuesta**
B. Este punto no se negocia; se explica en "Supuestos y decisiones" y en la defensa.

**Impacto en la evaluación**
Ninguno funcional: el login con `Admin123!` y `Manager123!` funciona igual.

**Decisión final**
Opción B (2026-12-01): contraseñas con hash bcrypt (`bcryptjs`); nadie puede leerlas desde la base. Reflejada en el README («Supuestos y decisiones») y en ADR-09.

---

### SEC-05 · Token guardado en `localStorage`

| Campo | Valor |
|---|---|
| Tipo | Seguridad |
| Severidad | Media |
| Fuente | PDF §7; HU-03 CA4 |
| Estado | Decidida |
| Relacionada con | SEC-03 |

**Qué pide o contiene la fuente**
El token **debe** guardarse en `localStorage` para mantener la sesión entre recargas.

**Problema o riesgo**
Cualquier XSS puede leer `localStorage` y robar el token (agravado por SEC-03: no expira).

**Opciones**
- **A.** Cumplir y mitigar: nada de `dangerouslySetInnerHTML`, headers CSP en `next.config`, dependencias mínimas.
- **B.** Cookie `httpOnly` + `SameSite` emitida por un BFF.

**Propuesta**
A, porque es un requisito explícito y verificable. Documentar B como la alternativa recomendada para producción.

**Impacto en la evaluación**
El evaluador probablemente revise `localStorage` en las DevTools; con A lo encuentra.

**Decisión final**
2026-12-01, decisión de la persona: opción B sin BFF. La API entrega el JWT en una cookie httpOnly, `SameSite=Strict` (`Secure` en producción) y la borra en `POST /auth/logout`. El front no maneja el token: obtiene el usuario de `GET /auth/me`. Desviación de HU-03 CA4 documentada en el README.

---

### SEC-06 · Token en el body para crear, editar y eliminar

| Campo | Valor |
|---|---|
| Tipo | Seguridad · Contradicción |
| Severidad | Media |
| Fuente | PDF §7; HU-02 CA9; PDF §9 |
| Estado | Decidida |
| Relacionada con | SEC-07 |

**Qué pide o contiene la fuente**
En GET el token va en `Authorization: Bearer`; en crear, editar y eliminar va en el body como campo `token`, junto con los datos del producto.

**Problema o riesgo**
- Mezcla credenciales con datos de negocio; el token termina en cualquier log del body.
- Con `ValidationPipe` y `whitelist`/`forbidNonWhitelisted`, el campo `token` haría fallar la validación si no se trata aparte.
- Contradicción: eliminar se define como `GET` (SEC-07), y un GET no lleva body.

**Opciones**
- **A.** Guard que acepta **solo** el body en escritura (literal).
- **B.** Guard que acepta el token del header `Authorization` **o** del campo `token` del body; el campo se quita antes de validar el DTO. El front envía el header siempre (y el campo en el body si se quiere cumplir la letra).

**Propuesta**
B.

**Impacto en la evaluación**
Un evaluador que siga el PDF (token en body) y uno que use el estándar (header) obtienen el mismo resultado.

**Decisión final**
2026-12-01: solo la cookie autentica. Un campo `token` en el body no se lee, y en los DTO de escritura responde 400 por campo no permitido. Una primera versión lo copiaba al header (opción B); se descartó.

---

### SEC-07 · Eliminación con `GET /products/:id/delete`

| Campo | Valor |
|---|---|
| Tipo | Seguridad · Contradicción |
| Severidad | Alta |
| Fuente | PDF §9 ("se usa desde un enlace de la tabla") |
| Estado | Decidida |
| Relacionada con | SEC-06, API-03 |

**Qué pide o contiene la fuente**
Eliminar un producto con un GET disparado desde un enlace.

**Problema o riesgo**
- Un GET debe ser seguro (no modificar estado). Navegadores, previsualizadores de enlaces, crawlers o una extensión que precargue enlaces pueden borrar datos sin querer.
- Contradice SEC-06: el token de una eliminación debería ir en el body, y un GET no tiene body.
- Va en contra de la confirmación previa que pide HU-02 CA8.

**Opciones**
- **A.** Solo `GET /products/:id/delete` (literal).
- **B.** `DELETE /products/:id` como endpoint real; el front usa un botón con confirmación.
- **C.** B y además el GET como alias de compatibilidad, que exija `Authorization: Bearer` y rol admin.

**Propuesta**
B. C solo si se quiere cubrir a un evaluador que pruebe literalmente la ruta del PDF.

**Impacto en la evaluación**
Con B, quien pruebe la ruta GET del PDF recibirá 404. Debe quedar explicado en el README.

**Decisión final**
Opción B (2026-12-01): solo `DELETE /products/:id`, sin alias `GET`. Quien pruebe la ruta del PDF recibe 404; se explica en el README.

---

### SEC-08 · Mensaje técnico completo del error en la respuesta

| Campo | Valor |
|---|---|
| Tipo | Seguridad |
| Severidad | Alta |
| Fuente | HU-02 CA10 |
| Estado | Decidida |
| Relacionada con | API-06 |

**Qué pide o contiene la fuente**
Ante un error inesperado, la respuesta incluye el mensaje técnico completo "incluido el detalle" para que soporte lo identifique rápido.

**Problema o riesgo**
Expone SQL, nombres de tablas, stack traces, rutas de archivos y versiones de librerías: información útil para un atacante.

**Opciones**
- **A.** Devolver el error completo (literal).
- **B.** Filtro global de excepciones: el cliente recibe `{ statusCode, error, message, requestId, timestamp }` y el detalle completo se registra en el servidor con el mismo `requestId`. Soporte busca por `requestId`.
- **C.** B, pero con el detalle en la respuesta solo cuando `NODE_ENV=development`.

**Propuesta**
B o C. Cumple la intención de la historia (identificar el error rápido) sin filtrar detalles internos.

**Impacto en la evaluación**
El evaluador ve un error claro con un identificador rastreable.

**Decisión final**
2026-12-01: opción B. Mensaje genérico con `requestId`; el detalle solo va al log. Se quitó el campo `debug` que la primera versión agregaba con `NODE_ENV=development` (opción C).

---

### SEC-09 · Campos de auditoría enviados por el front

| Campo | Valor |
|---|---|
| Tipo | Seguridad |
| Severidad | Media |
| Fuente | HU-02 CA7 |
| Estado | Decidida |
| Relacionada con | DB-04, API-02 |

**Qué pide o contiene la fuente**
Al guardar, el formulario envía `DateAdded`, `AddedBy`, `UpdatedDate` y `ModifiedBy` "para que queden registrados tal como el usuario los ve en pantalla".

**Problema o riesgo**
Cualquier cliente puede falsificar quién creó o modificó un registro y cuándo. La auditoría pierde su valor.

**Opciones**
- **A.** Guardar lo que envía el front (literal).
- **B.** El servidor asigna esos campos: usuario desde el JWT (`sub`) y fecha `now()` en UTC. Los valores que envíe el front se ignoran (DTO con `whitelist`). El front los muestra en pantalla como solo lectura.

**Propuesta**
B.

**Impacto en la evaluación**
La pantalla sigue mostrando los campos; la respuesta del API devuelve los valores reales.

**Decisión final**
2026-12-01: opción B, más estricta. La API asigna la auditoría (usuario de la sesión, hora del servidor) y responde 400 si el cliente envía esos campos; el front los muestra de solo lectura y no los envía.

---

### SEC-10 · El login distingue "usuario no existe" de "contraseña incorrecta"

| Campo | Valor |
|---|---|
| Tipo | Seguridad |
| Severidad | Media |
| Fuente | HU-03 CA2 |
| Estado | Decidida |
| Relacionada con | SEC-02 |

**Qué pide o contiene la fuente**
Ante credenciales inválidas, un 401 con un mensaje que indique si el usuario no existe o si la contraseña es incorrecta.

**Problema o riesgo**
Permite enumerar usuarios válidos; combinado con la falta de límite de intentos, facilita la fuerza bruta.

**Opciones**
- **A.** Cumplir (mensajes distintos) y agregar límite de intentos (`@nestjs/throttler`).
- **B.** Mensaje genérico ("Usuario o contraseña incorrectos") + límite de intentos.

**Propuesta**
_A decidir._ A cumple el criterio de aceptación tal como está escrito; B es la práctica recomendada. En cualquier caso, agregar throttling al login.

**Impacto en la evaluación**
Con B, un evaluador que pruebe CA2 al pie de la letra verá un único mensaje. Debe quedar justificado en el README.

**Decisión final**
2026-12-01, decisión de la persona: opción B. «Usuario o contraseña incorrectos» en los dos casos, con el mismo tiempo de respuesta (se compara contra un hash ficticio si el usuario no existe) y límite de 10 intentos por minuto por IP (429). Reemplaza la decisión anterior de mensajes distintos.

---

### SEC-11 · CORS abierto a cualquier origen

| Campo | Valor |
|---|---|
| Tipo | Seguridad |
| Severidad | Media |
| Fuente | HU-03 notas ("La API debe aceptar peticiones desde cualquier origen") |
| Estado | Decidida |
| Relacionada con | SEC-01 |

**Qué pide o contiene la fuente**
Aceptar peticiones de cualquier origen "para no tener problemas de conexión con el front".

**Problema o riesgo**
Cualquier sitio web puede llamar a la API desde el navegador de un usuario. Además, el header personalizado `X-Jwt-Secret` provoca preflight: si no se declara en `allowedHeaders`, el front falla igual.

**Opciones**
- **A.** `origin: '*'` (literal).
- **B.** `CORS_ORIGIN` configurable en el `.env`, con `http://localhost:3001` por defecto, y `allowedHeaders` con `Authorization`, `Content-Type` y `X-Jwt-Secret`.

**Propuesta**
B. Si se implementa el BFF de SEC-01 (opción C), el navegador ni siquiera llama directamente a la API.

**Impacto en la evaluación**
Ninguno con la configuración por defecto.

**Decisión final**
Opción B (2026-12-01): CORS solo para el origen de `CORS_ORIGIN`, con credenciales. No hay BFF: el navegador llama a la API con la cookie httpOnly. Reflejada en el README y validada al arrancar.

---

### SEC-12 · El `.env` con secretos se sube al repositorio

| Campo | Valor |
|---|---|
| Tipo | Seguridad |
| Severidad | Baja |
| Fuente | PDF §10 ("incluye tu archivo `.env` en el repositorio") |
| Estado | Decidida |
| Relacionada con | ENV-04 |

**Qué pide o contiene la fuente**
Subir el `.env` para que el evaluador levante el proyecto sin configurar nada.

**Problema o riesgo**
En un proyecto real es una mala práctica. Aquí los valores son de prueba.

**Propuesta**
Cumplir, con valores exclusivamente de prueba, y mantener también `.env.example`. Mencionar en el README que en un entorno real el `.env` no se versiona.

**Decisión final**
No versionar ningún `.env` (2026-12-01), desviándose del PDF §10. El repositorio incluye solo `.env.example` y `apps/web/.env.example` con valores dummy, y `pnpm env:init` crea los `.env` locales sin pisar los existentes, así que el evaluador sigue sin tener que configurar nada. Como los `.env` llegaron a publicarse en los primeros commits, se reescribió el historial y se recreó el repositorio remoto. Reflejada en el README y en `ia/prompts/03-secretos-e-historial.md`.
