# 11 · Colección de Postman versionada en Git

**Herramienta:** Claude Code con el plugin de Postman y Postman CLI 1.76.0 · **Fecha:** 2026-12-01

## Prompt

> Ojo que yo tengo Postman vale? Entonces podemos empezar creando una carpeta donde versionaremos todas estas peticiones, ahora vi que Postman permite usar Git de manera nativa verdad?

## Qué respondió la IA

Sí. El formato de colecciones v3 guarda cada petición en su propio YAML dentro de `postman/`, así que una petición nueva o una prueba cambiada se revisa en el PR junto al código que prueba. Postman abre esa carpeta como workspace.

## Qué se descartó

- **`postman init`.** Es el comando que sugiere el plugin para crear la estructura, pero abre una sesión de agente en Postman, que equivale a crear una cuenta. La IA escribió la estructura v3 a mano y la validó con `postman collection lint`.
- **El campo `description` en las peticiones.** No está documentado para v3, y la CLI 1.76 descarta en silencio los campos que no reconoce. Las descripciones quedaron como comentarios del YAML.

## Qué quedó

- `postman/collections/Catalogo UPC API/`: 24 peticiones en el orden de ejecución, de la salud al cierre de sesión. Cada una prueba su contrato: código de respuesta, cookie `HttpOnly` y `SameSite=Strict`, formato de error, auditoría asignada por el servidor, 409, 400, 404 y 403 del manager.
- La sesión es la cookie: Postman la guarda tras el login y la reenvía sola. «Crear producto» usa un UPC aleatorio y el producto se elimina en la misma corrida.
- `postman/environments/Local.environment.yaml`, con las contraseñas marcadas como `secret`. PR #11.

## Verificación

- `postman collection lint` y `postman environment lint`: 0 errores y 0 advertencias.
- `postman collection run` contra la API local: 24 de 24 peticiones y 45 de 45 aserciones.
