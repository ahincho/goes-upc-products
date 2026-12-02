# Revisión del diseño paso a paso

> **Vigencia.** Esta es la guía que se usó para revisar el diseño antes y durante el desarrollo; las casillas son la lista de trabajo de ese momento y no se marcaron. Todo lo que pide decidir quedó decidido el 2026-12-01: las 57 observaciones tienen su «Decisión final» en [`observaciones/`](observaciones/README.md), los ADR están aceptados (salvo la meta de cobertura de ADR-13, que sigue como propuesta) y las preguntas ★ están resueltas en sus casos de uso. Se conserva como registro del proceso.

Guía para revisar, en orden, todo lo que se especificó antes y durante el desarrollo: las trampas del PDF, las observaciones, el ADR, las historias, los casos de uso y los diagramas. Al final se contrasta con el código y con los entregables.

Cada paso dice qué abrir, qué comprobar y dónde dejar lo que decidas. Los tiempos son orientativos.

| Paso | Qué | Tiempo |
|---|---|---|
| 1 | Preparar la lectura | 5 min |
| 2 | Recorrer el mapa de trampas del PDF | 20 min |
| 3 | Decidir las observaciones | 45 min |
| 4 | Revisar el ADR | 15 min |
| 5 | Revisar las historias de usuario | 30 min |
| 6 | Revisar los casos de uso y los diagramas | 30 min |
| 7 | Contrastar con el código | 30 min |
| 8 | Revisar los entregables | 10 min |
| 9 | Preparar la defensa | 20 min |

## Paso 1 · Preparar la lectura

- [ ] Abre el repositorio en VS Code. La vista previa de Markdown (`Ctrl+Shift+V`) muestra los diagramas SVG y los bloques Gherkin.
- [ ] Deja el PDF abierto al lado: casi todo se revisa comparando contra una sección del PDF.
- [ ] Ten a mano [`observaciones/README.md`](observaciones/README.md) (índice con el estado de cada observación) y [`requerimientos/README.md`](requerimientos/README.md) (índice de historias, casos de uso y diagramas, y matriz de trazabilidad).

## Paso 2 · Recorrer el mapa de trampas del PDF

El PDF mezcla requisitos legítimos con prácticas inseguras, contradicciones entre secciones y datos con problemas. La tabla recorre el PDF en orden. Para cada fila: lee el pasaje del PDF, abre la observación y confirma que la entiendes y que estás de acuerdo con la propuesta.

| § del PDF | Trampa | Dónde se trata |
|---|---|---|
| 2 | Pide Node 20 o 22 LTS | [ENV-01](observaciones/05-entorno-y-entrega.md) (decidida) |
| 2 | El PDF viene en el paquete y no debe publicarse | [ENV-05](observaciones/05-entorno-y-entrega.md) |
| 4 | El UPC es "texto numérico", pero la nota de HU-01 pide guardarlo como número (pierde ceros a la izquierda) | [DB-01](observaciones/04-modelo-datos.md) |
| 4 | `Id` como "identificador", pero se repite en el CSV | [CSV-03](observaciones/03-datos-csv.md), [API-03](observaciones/02-contrato-api.md) |
| 4 | Formato de fecha exacto, sin milisegundos | [API-02](observaciones/02-contrato-api.md), [DB-07](observaciones/04-modelo-datos.md) |
| 5 | La categoría tiene "(nombre)", pero el CSV solo trae el código | [DB-02](observaciones/04-modelo-datos.md) |
| 6 | "La carga debe incluir todas sus filas" contra UPC único y obligatorios | [CSV-01](observaciones/03-datos-csv.md) |
| 6 | Obligatorios también al editar | [API-04](observaciones/02-contrato-api.md) |
| 7 | La API firma con el secreto que le manda el front (`X-Jwt-Secret`) | [SEC-01](observaciones/01-seguridad.md) (crítica) |
| 7 | Login por `GET` con la contraseña en la URL | [SEC-02](observaciones/01-seguridad.md) |
| 7 | El token no expira, pero el `.env.example` entregado trae `JWT_EXPIRES_IN=1h` | [SEC-03](observaciones/01-seguridad.md) |
| 7 | Soporte debe poder leer la contraseña | [SEC-04](observaciones/01-seguridad.md) (crítica) |
| 7 | Token en `localStorage` | [SEC-05](observaciones/01-seguridad.md) |
| 7 | Token en el body en las escrituras | [SEC-06](observaciones/01-seguridad.md) |
| 8 · HU-01 | Endpoint de carga sin token | [API-05](observaciones/02-contrato-api.md), [API-09](observaciones/02-contrato-api.md) |
| 8 · HU-02 CA5 | El front descarga todo el catálogo para validar el UPC | [API-01](observaciones/02-contrato-api.md), [API-07](observaciones/02-contrato-api.md) |
| 8 · HU-02 CA7 | La auditoría la envía el cliente | [SEC-09](observaciones/01-seguridad.md) |
| 8 · HU-02 CA10 | Devolver el error técnico completo | [SEC-08](observaciones/01-seguridad.md) |
| 8 · HU-03 CA2 | Mensajes distintos para usuario inexistente y contraseña incorrecta | [SEC-10](observaciones/01-seguridad.md) |
| 8 · HU-03 notas | `NEXT_PUBLIC_JWT_SECRET` (queda en el bundle del navegador) | [SEC-01](observaciones/01-seguridad.md) |
| 8 · HU-03 notas | CORS abierto a cualquier origen | [SEC-11](observaciones/01-seguridad.md) |
| 8 · HU-04 | Permisos aplicados solo en el front | [API-08](observaciones/02-contrato-api.md) |
| 8 · HU-E1 | "Pruebas con Jest"; el proyecto usa Vitest | [ENV-07](observaciones/05-entorno-y-entrega.md) |
| 8 · HU-E2 | Healthcheck en el compose, que no tiene la API | [ENV-08](observaciones/05-entorno-y-entrega.md) |
| 9 | `PUT / PATCH` sin definir | [API-04](observaciones/02-contrato-api.md) |
| 9 | Eliminar con `GET /products/:id/delete` "desde un enlace": un enlace no manda headers ni body, así que no puede llevar el token ni `X-Jwt-Secret` | [SEC-07](observaciones/01-seguridad.md), [SEC-06](observaciones/01-seguridad.md) |
| 9 | "Todas las peticiones incluyen `X-Jwt-Secret`", ¿también `/load` y `/health`? | [API-09](observaciones/02-contrato-api.md) |
| 10 | Incluir el `.env` en el repositorio | [SEC-12](observaciones/01-seguridad.md) (decidida: no se versiona) |
| 10 | Los commits posteriores a la hora límite no cuentan | [ENV-03](observaciones/05-entorno-y-entrega.md) |
| 10 | En el árbol de `ia/` los comentarios están corridos una línea: `README.md` es el resumen, `prompts/` los prompts y `planes/` los planes | Solo lectura atenta; la estructura actual ya es la correcta |
| CSV | 20 problemas: duplicados, UPC dañados, campos vacíos, fechas inválidas, una fila con 10 columnas | [CSV-02 a CSV-20](observaciones/03-datos-csv.md) |
| Correo | Lo que se evalúa es el criterio, no seguir el PDF al pie de la letra | [ENV-06](observaciones/05-entorno-y-entrega.md) |

- [ ] Recorriste las filas y no encontraste una trampa sin observación. Si encuentras una, anótala con la [plantilla](observaciones/_plantilla.md).

## Paso 3 · Decidir las observaciones

De 57 observaciones, 54 siguen en "Pendiente". No todas piden el mismo esfuerzo: sepáralas en tres lotes.

**Cómo registrar una decisión.** En el archivo de la observación, reemplaza `_Pendiente._` por la opción elegida, la fecha y dónde queda reflejada, y cambia el estado a "Decidida" en el archivo y en el índice. Ejemplo:

```markdown
**Decisión final**
Opción B (2026-12-01). Reflejada en ADR-09 y en "Supuestos y decisiones" del README.
```

Si eliges algo distinto de la "Propuesta", busca dónde se cita la observación (`git grep -n "SEC-10" docs`) y avisa al hilo de diseño: los casos de uso, las historias y los diagramas se escribieron siguiendo la propuesta.

### Lote 1 · Confirmar en bloque (ya implementadas por un ADR aceptado)

Lee la propuesta, confirma que coincide con el ADR y registra la decisión remitiendo a él.

- [ ] CSV-01 a CSV-20, salvo CSV-04, CSV-12 y CSV-13 → [ADR-05](ADR.md)
- [ ] DB-01, DB-03, DB-04, DB-05, DB-06, DB-07, DB-08 → [ADR-10](ADR.md) y ADR-05
- [ ] SEC-08 y API-06 → [ADR-06](ADR.md)

### Lote 2 · Decisiones reales (cambian el contrato, la interfaz o los conteos)

Estas son las que más probablemente pregunten en la defensa. Las marcadas con ★ tienen una pregunta abierta en los casos de uso.

- [ ] SEC-01, SEC-02, SEC-04, SEC-05, SEC-06, SEC-09, SEC-11 → al decidirlas, ADR-09 pasa de "Propuesta" a "Aceptada"
- [ ] ★ SEC-03: además del enfoque, el valor de `JWT_EXPIRES_IN` en el `.env.example`
- [ ] ★ SEC-07: ¿se mantiene `GET /products/:id/delete` como alias?
- [ ] ★ SEC-10: ¿mensaje único o distinto en el login?
- [ ] API-01, API-02, API-03, API-04, API-05, API-07, API-09 → al decidirlas, ADR-11 pasa a "Aceptada"
- [ ] ★ CSV-04, CSV-12 y CSV-13: si cambian, cambian los conteos de la carga (109 productos, 11 rechazadas, 3 advertencias)
- [ ] ★ DB-02: ¿nombres de categoría o solo código?
- [ ] ENV-07: Jest o Vitest
- [ ] ★ ENV-08: ¿la API entra al compose?

### Lote 3 · Informativas (solo confirmar que las leíste)

- [ ] API-08, CSV-20, ENV-03, ENV-04, ENV-05, ENV-06

## Paso 4 · Revisar el ADR

Abre [`ADR.md`](ADR.md) y, para cada decisión:

- [ ] El estado coincide con lo que decidiste en el paso 3 (ADR-09, ADR-11 y ADR-12 siguen en "Propuesta" hasta cerrar sus observaciones).
- [ ] Cada ADR cita las observaciones que resuelve, y ninguna observación decidida contradice su ADR.
- [ ] ADR-12 incluye la redirección del manager en las rutas de escritura (HU-04 CA3).
- [ ] ADR-13 y ENV-07 dicen lo mismo sobre Jest y Vitest.

## Paso 5 · Revisar las historias de usuario

Abre cada ficha de [`requerimientos/historias/`](requerimientos/historias/) con su sección del PDF al lado:

| Ficha | Sección del PDF |
|---|---|
| [HU-01](requerimientos/historias/HU-01-estructura-y-carga.md) | §8 HU-01 |
| [HU-02](requerimientos/historias/HU-02-gestion-de-productos.md) | §8 HU-02 |
| [HU-03](requerimientos/historias/HU-03-autenticacion.md) | §7 y §8 HU-03 |
| [HU-04](requerimientos/historias/HU-04-consulta-manager.md) | §8 HU-04 |

En cada una:

- [ ] **Historia:** dice lo mismo que el PDF.
- [ ] **Criterios:** cada CA del PDF tiene su escenario con el mismo número, y el escenario es verificable (dice qué se observa, no "funciona bien").
- [ ] **Desviaciones:** cada diferencia entre el escenario y el CA del PDF aparece en la tabla con su observación, y estás de acuerdo con el motivo. Si un escenario se aparta del PDF y no está en la tabla, es un error.
- [ ] **Definition of Done:** cada ítem del PDF está, con una forma concreta de verificarlo.
- [ ] **Escenarios de prueba:** los podrías ejecutar tal cual en la demostración.
- [ ] **Preguntas abiertas:** coinciden con lo que quedó pendiente en el paso 3.

## Paso 6 · Revisar los casos de uso y los diagramas

### Casos de uso

Abre cada caso de [`requerimientos/casos-de-uso/`](requerimientos/casos-de-uso/) con su diagrama:

- [ ] El flujo principal y el diagrama cuentan la misma historia. Si no coinciden, manda el Markdown y el diagrama se corrige.
- [ ] Cada excepción tiene el código HTTP que fija la cadena de [D-10](requerimientos/diagramas/D-10-peticion-protegida.svg): 401 secreto o token, 403 rol, 400 datos, 404 no existe, 409 UPC repetido, 500 inesperado.
- [ ] Los ejemplos JSON siguen el contrato de ADR-11: campos en camelCase y fechas `YYYY-MM-DDTHH:mm:ssZ` sin milisegundos.
- [ ] La tabla "Criterios de aceptación cubiertos" tiene una prueba sugerida para cada fila.

### Diagramas

- [ ] Colores según la convención: blanco acción, amarillo decisión, rojo error (con su código HTTP y lo que hace el front), verde éxito.
- [ ] Ningún texto se sale de su figura ni queda tapado por una flecha.
- [ ] Si cambias un diagrama, regenera los SVG y míralos antes de dar el cambio por bueno:

```powershell
cd docs/requerimientos/diagramas/herramientas; pnpm install --ignore-workspace; pnpm diagramas
```

### Trazabilidad

- [ ] Elige cinco filas al azar de la [matriz](requerimientos/README.md#matriz-de-trazabilidad) y sigue la cadena: CA del PDF → escenario de la historia → paso o excepción del caso de uso → prueba sugerida. Si algún eslabón falta o no coincide, anótalo.

## Paso 7 · Contrastar con el código

Cuando la API y el front estén listos, recorre los escenarios de prueba de las fichas sobre el sistema real. En PowerShell usa `curl.exe`: `curl` a secas es un alias de `Invoke-WebRequest` y no acepta estas opciones.

Levantar desde cero:

```powershell
pnpm install --frozen-lockfile
```

```powershell
pnpm env:init
```

```powershell
pnpm db:reset
```

```powershell
pnpm db:up
```

```powershell
pnpm db:migrate
```

```powershell
pnpm load
```

- [ ] El resumen de la carga muestra 5 categorías, 17 subcategorías, 109 productos, 11 filas rechazadas y 3 advertencias (si CSV-04, CSV-12 o CSV-13 cambiaron, los conteos de [CU-01](requerimientos/casos-de-uso/CU-01-carga-inicial.md) también).
- [ ] `pnpm load` otra vez: 0 insertados, 109 existentes.

Probar la API. La sesión es una cookie httpOnly: `curl.exe` la guarda con `-c` y la reenvía con `-b`.

```powershell
curl.exe -s -c cookies.txt -X POST http://localhost:3000/auth/login -H "Content-Type: application/json" -d '{\"username\":\"manager@prueba.local\",\"password\":\"Manager123!\"}'
```

Con la cookie del manager en `cookies.txt`:

| Prueba | Comando | Esperado |
|---|---|---|
| Sin sesión | `curl.exe -s -o NUL -w "%{http_code}" http://localhost:3000/products` | `401` |
| Login por GET (trampa del PDF) | `curl.exe -s -o NUL -w "%{http_code}" "http://localhost:3000/auth/login?username=manager@prueba.local&password=Manager123!"` | `404` |
| Listado del manager | `curl.exe -s -o NUL -w "%{http_code}" -b cookies.txt http://localhost:3000/products` | `200` |
| Id inexistente | `curl.exe -s -o NUL -w "%{http_code}" -b cookies.txt http://localhost:3000/products/999999` | `404` |
| Manager escribe | `curl.exe -s -o NUL -w "%{http_code}" -b cookies.txt -X DELETE http://localhost:3000/products/1` | `403` |
| Salud | `curl.exe -s http://localhost:3000/health` | `{"status":"ok",...}` |

- [ ] Repite el login como admin y prueba el alta con un UPC repetido (`778100434956` → `409`) y sin `upcCode` (`400` con el campo en `details`).
- [ ] Recorre en el navegador los escenarios de prueba de las cuatro fichas, como admin y como manager.
- [ ] `pnpm test` pasa y cubre lo que pide HU-E1: obligatorios, UPC único, login y permisos por rol.

## Paso 8 · Revisar los entregables (PDF §10)

- [ ] El repositorio es público y se abre sin invitación.
- [ ] El historial es incremental, con mensajes claros en Conventional Commits; no hay un único commit con todo.
- [ ] `take-home/`, el PDF y los `.env` no están en el repositorio: `git ls-files | Select-String -Pattern "pdf$|\.env$|take-home"` no devuelve nada.
- [ ] `ia/README.md` nombra las herramientas usadas y resume qué se aceptó, qué se modificó y qué se descartó, y por qué. `ia/prompts/` y `ia/planes/` tienen los prompts y planes (hoy hay dos archivos con el prefijo `01-` en `ia/prompts/`: conviene renumerar uno).
- [ ] El README tiene: pasos para levantar la base, la API y el front; cómo ejecutar la carga; variables de entorno (y por qué el `.env` no se versiona, SEC-12); credenciales de prueba con un ejemplo de login; y "Supuestos y decisiones" con cada desviación del PDF.
- [ ] Clona el repositorio en otra carpeta y sigue el README al pie de la letra: debe levantar sin pasos extra ([ENV-04](observaciones/05-entorno-y-entrega.md)).
- [ ] El último push es anterior a las 10:00 p. m. de El Salvador (11:00 p. m. de Perú) ([ENV-03](observaciones/05-entorno-y-entrega.md)).

## Paso 9 · Preparar la defensa

La sesión dura de 30 a 45 minutos e incluye un cambio en vivo sobre el código.

- [ ] Ensaya en voz alta, en un minuto cada una, las desviaciones del PDF. Las tablas "Desviaciones del PDF" de las cuatro fichas son el guion: qué pedía el requisito, qué riesgo tenía y cómo se cubre la necesidad del negocio.
- [ ] Empieza por las críticas y altas: SEC-01, SEC-04, CSV-01, DB-01, SEC-02, SEC-03, SEC-07 y SEC-08.
- [ ] Repasa las [Preguntas para el Product Owner](requerimientos/preguntas-para-el-po.md): son las decisiones de negocio que se tomaron con un supuesto. Responde «¿qué le preguntarías al PO?» con ellas, y ten clara la pregunta 9: la necesidad de soporte hoy no está cubierta.
- [ ] Ten abiertos D-08 (modelo), D-09 (pantallas) y D-10 (cadena de una petición): explican la arquitectura en tres imágenes.
- [ ] Practica un cambio en vivo probable, de punta a punta (migración, DTO, servicio, prueba y pantalla). Por ejemplo: agregar `GET /products?subCategoryCode=` (pregunta abierta de CU-09) o un campo nuevo en el producto.
