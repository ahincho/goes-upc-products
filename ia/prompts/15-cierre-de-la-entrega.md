# 15 · Cierre de la entrega: Postman, README y validación contra el enunciado

> Registrado el 2026-12-02, después de la hora límite de la entrega. Describe trabajo del hilo de desarrollo que ya estaba en `main` (PR #43 y #45) y la validación posterior, que no cambió código.

**Herramienta:** Claude Code (hilo de desarrollo) con el plugin de Postman, Postman CLI 1.76.0, el conector de Excalidraw y Claude in Chrome · **Fecha:** 2026-12-02 (UTC)

## Prompts

> Dame un resumen, además esos opcionales pueden ser trampa, por ejemplo ese filtro de get, además debemos respetar principios rest, validemos esto que comento primero vale?

> Por favor, apóyame con Postman, que esté listo para poder probarlo aquí en mi local y pusheado al remoto

> Notifica a los otros agentes o sesioens de GOES que el trabajo debe cerrarse a 15min antes de la entrega vale? Que prioricen terminar los cambios que tienen pendientes para cerrar vale?

> Notifica a todas las sesiones que revisen si tienen cosas pendientes por pushear y que den un informe de qué han actualizado para poder agregarlo al README así como indicar cómo levantar el desarrollo en local con Docker y demás vale? […] La idea es que con un solo comando el reclutador pueda levantar todo el aplicativo vale? […] Además hay que documentar todo el esfuerzo que hice, en frente de desarrollo, uso de IA (Harness), devsecops y observabilidad vale?

> Ejecuta una validación vale? Porque el documento PDF de la prueba técnica tenía muchas trampas, requiero que valides que no caímos en ninguna, que todas están documentadas en el repositorio y demás vale?

## Qué respondió la IA

- **Filtro `GET /products?subCategoryCode=`.** Filtrar una colección con parámetros de consulta sí respeta REST. Aun así recomendó no agregarlo antes de la entrega: el enunciado no lo pide, HU-01 CA1 ya está cubierta y abre preguntas nuevas (por qué no por categoría, por UPC o con paginación).
- **Postman.** Corrió la colección contra la API local y encontró que la petición de `GET /health` exigía `UP`, cuando la API responde `DEGRADED` con 200 si el collector de telemetría está caído. También encontró, al repetir la corrida, que el límite de logins (SEG-10) hace fallar la colección si se corre varias veces en un minuto.
- **Coordinación.** Avisó a las sesiones de los otros frentes la hora de corte y les pidió un informe de lo que cada una dejó en `main`.
- **README.** Propuso `pnpm start` como comando único, un diagrama de arquitectura en Mermaid, una tabla de variables de entorno y una tabla de frentes de trabajo.
- **Validación.** Leyó el enunciado completo, escaneó el CSV con un script propio, buscó cada trampa en el código, hizo 16 peticiones a la API (una por trampa) y corrió la colección de Postman.

## Qué se descartó o modificó

- **Agregar el filtro por subcategoría antes de la entrega: descartado.** Sospeché que era una trampa de alcance; la IA confirmó que no rompe REST, pero que no convenía.
- **Dejar el PR #38 (alertas por correo) fuera de la entrega: modificado.** La IA lo recomendó por el riesgo de mergear a pocos minutos del límite. Decidí que el corte fuera 15 minutos antes de la entrega y que las sesiones cerraran lo pendiente; el #38 entró con su CI en verde.
- **Diagrama de arquitectura en Excalidraw dentro del README: modificado.** El conector lo dibuja en la conversación, pero no genera el archivo. En el README quedó el mismo contenido en Mermaid, que GitHub muestra sin archivos adicionales.

## Qué quedó

- PR #43: la colección acepta `UP` o `DEGRADED` en la salud, y el README avisa del límite de logins al repetir la corrida.
- PR #45: `pnpm start`, la sección «Arquitectura», la tabla de variables de entorno y «Frentes de trabajo» en el README.
- El correo de entrega, con el enlace del repositorio, se envió desde mi cuenta con Claude in Chrome antes de la hora límite.
- La validación no encontró ninguna trampa implementada y sí encontró textos vencidos: `ia/` no registraba tres frentes, el README decía que un `token` en el body «se ignora» (responde 400) y la ficha ENV-08 decía que el healthcheck del contenedor usa `/health` (usa `/health/live`). Esas correcciones son las de este registro, hechas después de la hora límite y con su fecha real.

## Verificación

- `postman collection lint`: 26 archivos, 0 errores y 0 advertencias. `postman collection run`: 26 peticiones y 49 aserciones sin fallos, repetida sobre `main` en `27f3509`.
- El escaneo propio del CSV encontró los mismos 20 casos de `docs/observaciones/03-datos-csv.md` y ninguno más: 109 productos, 11 filas rechazadas y 3 advertencias.
- Sondas contra la API: login por `GET` 404, `GET /products/:id/delete` 404, `POST /load` sin sesión 401, `token` o campos de auditoría en el body 400, el mismo mensaje para usuario inexistente y contraseña incorrecta, JWT HS256 con rol y 8 h de vida, y contraseñas con hash bcrypt en la base.
- No se pudo comprobar desde la sesión que ningún `.env` esté en el historial: el hook de protección de secretos bloquea ese comando.
