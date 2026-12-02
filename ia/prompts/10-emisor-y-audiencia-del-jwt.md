# 10 · Emisor y audiencia del JWT, y revisión de un proyecto anterior

**Herramienta:** Claude Code · **Fecha:** 2026-12-01

## Prompt

> En backend veo valores quemados como: TOKEN_ISSUER y TOKEN_AUDIENCE además eso debería ir en un secreto vale? Además usa mi repositorio anterior para poder revisar el tema de buenas prácticas de programación, clónalo en el directorio temporal para poder revisarlo y trabajar vale?

## Emisor y audiencia

La IA coincidió en que no debían estar en el código, pero **no en que fueran un secreto**: el emisor (`iss`) y la audiencia (`aud`) viajan legibles en cada token, así que esconderlos no protege nada. Lo que los saca del código es que cambian por ambiente, y eso es configuración.

- Pasaron a `JWT_ISSUER` y `JWT_AUDIENCE`: obligatorias, sin valor por defecto y validadas al arrancar, como el resto de las variables.
- La validación exige que no tengan espacios y que la audiencia sea distinta del emisor.
- `JWT_SECRET` sigue siendo el único secreto. PR #10.

## Revisión del proyecto anterior

La IA clonó el repositorio en una carpeta temporal, solo para leerlo, y lo comparó con este.

| Lo que aporta | Lo que este proyecto ya resuelve mejor |
|---|---|
| Arquitectura hexagonal con un caso de uso por clase | Las variables de entorno se validan al arrancar |
| Excepciones de dominio con filtros por módulo | El UPC duplicado lo detiene la restricción única, sin carrera entre consultar e insertar |
| Configuración separada por tema | Ningún `.env` versionado |
| Swagger, colección de Postman y la cabecera `Location` en el 201 | — |

El repositorio anterior tiene un `.env.development` versionado con un secreto de JWT y una contraseña de base de datos. La IA lo señaló sin imprimir los valores.

## Decisión de la persona

De las mejoras baratas que propuso la IA (cabecera `Location`, un archivo `.http` o una colección de Postman, y Swagger), eligió la **colección de Postman** ([prompt 11](11-coleccion-de-postman.md)).

## Verificación

- `pnpm test`: 64 de 64. `pnpm test:e2e`: 14 de 14.
- Login real: el token trae `iss: catalogo-upc-api` y `aud: catalogo-upc-web`.
