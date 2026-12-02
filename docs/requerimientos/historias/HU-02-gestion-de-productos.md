# HU-02 · Gestión de productos (CRUD)

| Campo | Valor |
|---|---|
| Prioridad | Obligatoria (Must) |
| Valor de negocio | Permite operar el catálogo día a día sin depender del equipo técnico |
| Actores | Administrador (el manager solo consulta: ver [HU-04](HU-04-consulta-manager.md)) |
| Casos de uso | [CU-04 Listar](../casos-de-uso/CU-04-listar-productos.md) · [CU-05 Detalle](../casos-de-uso/CU-05-ver-detalle-producto.md) · [CU-06 Registrar](../casos-de-uso/CU-06-registrar-producto.md) · [CU-07 Editar](../casos-de-uso/CU-07-editar-producto.md) · [CU-08 Eliminar](../casos-de-uso/CU-08-eliminar-producto.md) · [CU-09 Categorías](../casos-de-uso/CU-09-consultar-categorias.md) |
| Diagramas | [D-09 Mapa de pantallas](../diagramas/D-09-mapa-de-pantallas.svg) · [D-04 Consulta](../diagramas/D-04-consulta.svg) · [D-05 Registrar y editar](../diagramas/D-05-registrar-editar-producto.svg) · [D-06 Eliminar](../diagramas/D-06-eliminar-producto.svg) · [D-10 Petición protegida](../diagramas/D-10-peticion-protegida.svg) |
| Endpoints | `GET /products` · `GET /products/:id` · `POST /products` · `PUT /products/:id` · `DELETE /products/:id` · `GET /categories` · `GET /categories/:categoryCode/subcategories` |
| Pantallas | `/products` · `/products/[id]` · `/products/new` · `/products/[id]/edit` · diálogo de confirmación |
| Estado | Implementada |

## Historia
Como administrador del catálogo, quiero consultar, registrar, editar y eliminar productos desde una pantalla, para mantener el catálogo actualizado y confiable.

## Cómo se resuelve
- **Cuatro pantallas y un diálogo** (D-09). Todas usan el mismo cliente HTTP, que envía la cookie de sesión con `credentials: 'include'`; el front no maneja tokens ni secretos ([ADR-12](../../ADR.md)).
- **Validación en dos capas:** el front marca los obligatorios y el formato del UPC antes de enviar; la API garantiza las reglas (400 y 409). El UPC repetido lo detecta la base y el 409 se muestra junto al campo; el front no descarga el catálogo para revisarlo ([ADR-11](../../ADR.md), [API-01](../../observaciones/02-contrato-api.md)).
- **Clasificación con listas dependientes:** al elegir la categoría se cargan sus subcategorías y se limpia la selección anterior (HU-E3).
- **Auditoría del servidor:** la API pone la fecha y el usuario de la sesión; si el cliente envía esos campos, responde 400 ([SEC-09](../../observaciones/01-seguridad.md)).
- **Errores con formato único y `requestId`** ([ADR-06](../../ADR.md)). Cada petición pasa por la cadena de D-10.

## Flujo

![D-09 Mapa de pantallas](../diagramas/D-09-mapa-de-pantallas.svg)

Cada acción tiene su diagrama de actividad: [D-04](../diagramas/D-04-consulta.svg) (listar y ver detalle), [D-05](../diagramas/D-05-registrar-editar-producto.svg) (registrar y editar) y [D-06](../diagramas/D-06-eliminar-producto.svg) (eliminar). Los códigos de error de todas ellas salen de la cadena de [D-10](../diagramas/D-10-peticion-protegida.svg).

## Criterios de aceptación (versión adoptada)

```gherkin
# language: es
Característica: Gestión de productos

  Antecedentes:
    Dado que la carga inicial terminó (109 productos)
    Y que inicié sesión como admin@prueba.local

  Escenario: CA1 · Tabla con todos los productos
    Cuando abro /products
    Entonces veo una fila por cada producto del catálogo
    Y las columnas Descripción, UPC, Categoría, Subcategoría, Fecha de alta y Fecha de modificación
    Y la API devuelve las fechas como YYYY-MM-DDTHH:mm:ssZ, en UTC y sin milisegundos

  Escenario: CA2 · Detalle de un producto
    Cuando abro el detalle de un producto de la tabla
    Entonces veo su id, UPC, descripción, categoría, subcategoría, fechas y usuarios de alta y modificación

  Esquema del escenario: CA3 · Un id que no existe
    Cuando envío <petición> para el id 999999
    Entonces la API responde 404 con el mensaje "El producto no existe"
    Y el front muestra ese mensaje y vuelve a la tabla

    Ejemplos:
      | petición                 |
      | GET /products/999999     |
      | PUT /products/999999     |
      | DELETE /products/999999  |

  Esquema del escenario: CA4 · Campos obligatorios
    Dado el formulario de producto con <campo> vacío
    Cuando pulso «Guardar»
    Entonces el front no envía nada y marca <campo> como obligatorio
    Y si la petición llega igual a la API, responde 400 con el detalle del campo <campo>

    Ejemplos:
      | campo           |
      | upcCode         |
      | categoryCode    |
      | subCategoryCode |

  Escenario: CA5 · UPC que ya existe
    Dado que el UPC 778100434956 ya está en el catálogo
    Cuando intento registrar otro producto con ese UPC
    Entonces la API responde 409 «El código UPC ya existe»
    Y el front muestra ese mensaje junto al campo UPC, sin perder lo escrito
    Y el front no descargó el catálogo para revisarlo antes

  Escenario: CA6 · Categoría y subcategoría desde listas
    Cuando abro el formulario
    Entonces la categoría se elige de la lista de GET /categories
    Y la subcategoría queda deshabilitada hasta elegir una categoría
    Cuando cambio de BEB a LAC
    Entonces la lista de subcategorías muestra solo LAC-LEC, LAC-QUE y LAC-YOG y la selección anterior se limpia
    Y si se envía una subcategoría de otra categoría, la API responde 400

  Escenario: CA7 · Auditoría y confirmación al guardar
    Cuando guardo un producto nuevo o editado
    Entonces la API registra la fecha actual y el usuario de la sesión como alta o modificación
    Y en una edición conserva la fecha y el usuario de alta
    Y el front muestra la auditoría de solo lectura y no la envía
    Y si un cliente envía campos de auditoría, la API responde 400
    Y veo una confirmación y el listado actualizado

  Escenario: CA8 · Confirmación antes de eliminar
    Cuando pulso «Eliminar» en un producto
    Entonces se me pide confirmación
    Cuando cancelo
    Entonces el producto sigue en el listado
    Cuando confirmo
    Entonces la API responde 204 y el producto desaparece del listado

  Escenario: CA9 · La sesión autentica las escrituras
    Cuando el front envía POST, PUT o DELETE
    Entonces la petición lleva solo la cookie de sesión, sin token en el body ni en headers
    Y un campo token en el body no autentica nada: sin cookie, la API responde 401

  Escenario: CA10 · Error inesperado
    Dado que la API falla por una causa no controlada
    Cuando envío una petición
    Entonces recibo 500 con un mensaje genérico y un requestId
    Y el log de la API tiene el detalle completo con ese mismo requestId
    Y el front muestra el aviso con el requestId para soporte
```

## Desviaciones del PDF

| CA | El PDF pide | Se implementa | Motivo |
|---|---|---|---|
| CA5 | El front obtiene el listado completo y revisa el UPC antes de enviar | El front no descarga nada: la restricción `UNIQUE` garantiza la regla y el 409 se muestra en el campo | La lista puede estar desactualizada, dos administradores pueden registrar el mismo UPC a la vez y descargar todo no escala ([API-01](../../observaciones/02-contrato-api.md)) |
| CA7 | El front envía `DateAdded`, `AddedBy`, `UpdatedDate` y `ModifiedBy` | El front no los envía; la API los asigna con la hora del servidor y el usuario de la sesión, y rechaza (400) los que envíe un cliente | Un cliente podría falsear la auditoría ([SEC-09](../../observaciones/01-seguridad.md)) |
| CA8 | Eliminar con `GET /products/:id/delete` | `DELETE /products/:id` | Un GET que borra se dispara con un enlace o un prefetch ([SEC-07](../../observaciones/01-seguridad.md)) |
| CA9 | Token en el body | Solo la cookie httpOnly de sesión | Mezclar credenciales con datos las deja en los logs, y el token no debe estar al alcance del JavaScript ([SEC-06](../../observaciones/01-seguridad.md), [SEC-05](../../observaciones/01-seguridad.md)) |
| CA10 | Devolver el mensaje técnico completo | Mensaje genérico con `requestId`; el detalle solo va al log, en cualquier entorno | Un stack trace expone la estructura interna ([SEC-08](../../observaciones/01-seguridad.md)) |

## Definition of Done

| Ítem | Cómo se verifica |
|---|---|
| Endpoints REST de productos protegidos por autenticación (HU-03) y roles (HU-04) | Pruebas e2e de la API (`pnpm test:e2e`): sin sesión → 401; manager en escrituras → 403 |
| Pantallas de listado, formulario y eliminación funcionando | Recorrido de los escenarios de prueba en el navegador |
| Fechas en UTC ISO 8601 | Prueba del serializador: `2026-01-15T14:30:00Z`, sin milisegundos ([API-02](../../observaciones/02-contrato-api.md)) |

## Escenarios de prueba

| # | Escenario | Pasos | Resultado esperado |
|---|---|---|---|
| 1 | Listado | Entrar como admin | Tabla con 109 filas y las seis columnas |
| 2 | Detalle | «Ver detalle» en cualquier fila | Toda la información del producto |
| 3 | Alta válida | «Nuevo», UPC de 12 dígitos libre, BEB, BEB-GAS, «Guardar» | Confirmación; aparece en la tabla con tu usuario y la hora actual |
| 4 | Obligatorios | «Nuevo» y «Guardar» sin datos | Tres campos marcados; ninguna petición en la pestaña de red |
| 5 | UPC repetido | «Nuevo» con 778100434956 | 409 «El código UPC ya existe» junto al campo; en la pestaña de red no hay ningún `GET /products` del formulario |
| 6 | Listas dependientes | Elegir BEB, luego LAC | Subcategorías de LAC; selección anterior limpia |
| 7 | Edición | «Editar», cambiar la descripción, «Guardar» | Confirmación; fecha de alta intacta, fecha de modificación nueva |
| 8 | Eliminar y cancelar | «Eliminar», «Cancelar» | El producto sigue |
| 9 | Eliminar y confirmar | «Eliminar», «Confirmar» | Desaparece del listado |
| 10 | Id inexistente | Abrir `/products/999999` | «El producto no existe» |
| 11 | Error inesperado | Detener la base de datos y recargar la tabla | Aviso con `requestId`, sin detalles internos |

## Preguntas abiertas
Ninguna. Decididas el 2026-12-01: solo `DELETE /products/:id`, sin alias `GET` (SEC-07), y el UPC se puede editar, con 409 si choca con otro producto (CU-07; el PDF lo pide obligatorio también al editar).

## Historial

| Fecha | Cambio |
|---|---|
| 2026-12-01 | Creación |
| 2026-12-01 | Sesión por cookie (sin token en el body); sin descarga del catálogo para validar el UPC; auditoría del cliente rechazada |
