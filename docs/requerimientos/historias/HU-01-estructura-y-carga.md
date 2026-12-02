# HU-01 · Estructura del catálogo y carga inicial

| Campo | Valor |
|---|---|
| Prioridad | Obligatoria (Must) |
| Valor de negocio | Es la base del sistema: sin catálogo cargado no hay nada que consultar ni gestionar |
| Actores | Dueño del catálogo · Operador o evaluador (ejecuta la carga) |
| Casos de uso | [CU-01 Carga inicial](../casos-de-uso/CU-01-carga-inicial.md) · [CU-09 Consultar categorías](../casos-de-uso/CU-09-consultar-categorias.md) |
| Diagramas | [D-08 Modelo de datos](../diagramas/D-08-modelo-de-datos.svg) · [D-02 Carga inicial](../diagramas/D-02-carga-inicial.svg) |
| Endpoints | `pnpm load` (principal) · `POST /load` (solo con sesión de admin) · `GET /categories` · `GET /categories/:categoryCode/subcategories` |
| Pantallas | — |
| Estado | Implementada |

## Historia
Como dueño del catálogo, quiero que los productos estén organizados en categorías y subcategorías y que se carguen desde el CSV que ya tengo, para arrancar el sistema con la información actual, ordenada y sin capturarla a mano.

## Cómo se resuelve
- **Modelo:** `categories` 1:N `subcategories` 1:N `products`, creado con migraciones de TypeORM ([ADR-04](../../ADR.md), [ADR-10](../../ADR.md)). La categoría de un producto se deriva de su subcategoría.
- **Carga en dos niveles:** cada fila del CSV se guarda tal como viene en `import_rows` (staging); al catálogo pasan solo las filas que cumplen las reglas de negocio. Las rechazadas quedan en staging con su motivo ([ADR-05](../../ADR.md)).
- **Idempotencia:** `ON CONFLICT (upc_code) DO NOTHING` en productos y upsert en categorías, subcategorías y usuarios. Volver a cargar no duplica ni pisa las ediciones hechas desde el front ([DB-05](../../observaciones/04-modelo-datos.md)).
- **Usuarios:** la carga crea `admin@prueba.local` y `manager@prueba.local` con la contraseña en hash bcrypt.
- **Resumen:** el comando imprime (y `POST /load` devuelve) los conteos y el detalle de cada fila rechazada o con advertencia.

## Flujo

![D-08 Modelo de datos](../diagramas/D-08-modelo-de-datos.svg)

El paso a paso de la carga, con sus decisiones y errores, está en D-02:

![D-02 Carga inicial](../diagramas/D-02-carga-inicial.svg)

## Criterios de aceptación (versión adoptada)

Los conteos corresponden al `data/productos.csv` entregado (120 filas) y a las reglas de ADR-05; el detalle de cada fila está en [CU-01](../casos-de-uso/CU-01-carga-inicial.md).

```gherkin
# language: es
Característica: Estructura del catálogo y carga inicial

  Antecedentes:
    Dado una base de datos con las migraciones aplicadas
    Y el archivo data/productos.csv entregado

  Escenario: CA1 · Desde una categoría se llega a sus subcategorías y productos
    Dado que la carga inicial terminó
    Cuando consulto GET /categories/BEB/subcategories
    Entonces recibo BEB-AGU, BEB-ENE, BEB-GAS y BEB-JUG
    Y cada producto de BEB-GAS tiene categoryCode "BEB" y subCategoryCode "BEB-GAS"

  Escenario: CA2 · Un producto pertenece a una sola subcategoría
    Dado cualquier producto del catálogo
    Cuando reviso su clasificación
    Entonces tiene exactamente una subcategoría (subcategory_id NOT NULL con llave foránea)
    Y su categoría es la de esa subcategoría

  Escenario: CA3 · Ninguna fila del CSV se pierde
    Cuando ejecuto pnpm load
    Entonces la ejecución tiene 120 filas en import_rows, cada una con su texto original
    Y 109 filas quedan con estado loaded
    Y 11 filas quedan con estado rejected y su motivo

  Escenario: CA4 · Resumen de la carga
    Cuando la carga termina
    Entonces veo 5 categorías, 17 subcategorías y 109 productos cargados
    Y veo las 11 filas rechazadas con su línea, su Id del CSV y su motivo
    Y veo 3 advertencias (líneas 49, 76 y 111)

  Escenario: CA5 · Repetir la carga no duplica
    Dado que la carga ya se ejecutó
    Y que un administrador editó la descripción de un producto
    Cuando ejecuto pnpm load otra vez
    Entonces el catálogo sigue con 109 productos y 2 usuarios
    Y el resumen indica 0 productos insertados y 109 existentes
    Y el producto editado conserva la descripción nueva

  Escenario: CA6 · Usuarios listos para iniciar sesión
    Cuando la carga termina
    Entonces existen admin@prueba.local con rol admin y manager@prueba.local con rol manager
    Y sus contraseñas están guardadas como hash bcrypt
    Y ambos pueden iniciar sesión (HU-03)
```

## Desviaciones del PDF

| CA o nota | El PDF pide | Se implementa | Motivo |
|---|---|---|---|
| CA3 | Cargar todas las filas "tal como vienen" | Todas las filas quedan en staging; al catálogo pasan solo las que cumplen UPC único, obligatorios y subcategoría de la categoría | Las dos reglas no se pueden cumplir a la vez: hay UPC repetidos, vacíos y mal formados ([observaciones del CSV](../../observaciones/03-datos-csv.md), ADR-05) |
| Nota técnica | Guardar el UPC como número | `char(12)` con `CHECK` de 12 dígitos | Un número pierde los ceros a la izquierda ([DB-01](../../observaciones/04-modelo-datos.md)) |
| CA6 | Contraseña legible desde la base de datos | Hash bcrypt. El restablecimiento por comando ([CU-11](../casos-de-uso/CU-11-restablecer-contrasena.md)) está diseñado, pero no implementado | [SEC-04](../../observaciones/01-seguridad.md) |
| Nota técnica | Endpoint de carga sin token | El mecanismo principal es el comando `pnpm load`; `POST /load` existe, pero solo con sesión de administrador | Una escritura masiva no se expone sin autenticación ([API-05](../../observaciones/02-contrato-api.md)) |

## Definition of Done

| Ítem | Cómo se verifica |
|---|---|
| Modelo creado de forma reproducible | `pnpm db:up` y las migraciones de TypeORM sobre una base vacía crean las siete tablas de D-08 |
| Carga ejecutable con un comando documentado | `pnpm load` aparece en el README y termina con el resumen de CA4 |
| Relaciones Categoría → SubCategoría → Producto respetadas en la base | Llaves foráneas y `CHECK` en la migración; insertar un producto con una subcategoría inexistente falla |

## Escenarios de prueba

| # | Escenario | Pasos | Resultado esperado |
|---|---|---|---|
| 1 | Primera carga | `pnpm db:reset`, `pnpm db:up`, `pnpm load` | Resumen: 5 · 17 · 109, 11 rechazadas, 3 advertencias |
| 2 | Segunda carga | `pnpm load` otra vez | 0 insertados, 109 existentes, 2 usuarios |
| 3 | Nada se pierde | `select status, count(*) from import_rows where run_id = <último> group by status` | 109 `loaded` y 11 `rejected` (120 en total) |
| 4 | Jerarquía | `GET /categories` y `GET /categories/BEB/subcategories` con token | 5 categorías; 4 subcategorías de BEB |
| 5 | Usuarios | Iniciar sesión con los dos usuarios | Ambos reciben la cookie de sesión |

## Preguntas abiertas
Ninguna. Decididas el 2026-12-01:
- [CSV-04, CSV-12 y CSV-13](../../observaciones/03-datos-csv.md): los conteos de CA3 y CA4 se confirmaron con la carga real (109 productos, 11 rechazadas y 3 advertencias).
- [DB-02](../../observaciones/04-modelo-datos.md): las categorías llevan nombre, desde un diccionario fijo.
- CA1 pide llegar "desde una subcategoría a todos sus productos": en la API, `GET /products` devuelve el `subCategoryCode` de cada producto; en el front, buscar el código de la subcategoría (por ejemplo `BEB-GAS`) en el listado muestra todos sus productos. Un filtro en la API (`GET /products?subCategoryCode=`) queda como mejora. (ver [CU-09](../casos-de-uso/CU-09-consultar-categorias.md)).

## Historial

| Fecha | Cambio |
|---|---|
| 2026-12-01 | Creación |
