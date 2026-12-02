# HU-04 · Consulta de productos (rol manager)

| Campo | Valor |
|---|---|
| Prioridad | Obligatoria (Must) |
| Valor de negocio | Permite a gerencia revisar el catálogo sin riesgo de modificarlo por error |
| Actores | Manager |
| Casos de uso | [CU-02 Iniciar sesión](../casos-de-uso/CU-02-iniciar-sesion.md) · [CU-04 Listar](../casos-de-uso/CU-04-listar-productos.md) · [CU-05 Detalle](../casos-de-uso/CU-05-ver-detalle-producto.md) · el 403 de [CU-06](../casos-de-uso/CU-06-registrar-producto.md), [CU-07](../casos-de-uso/CU-07-editar-producto.md) y [CU-08](../casos-de-uso/CU-08-eliminar-producto.md) |
| Diagramas | [D-11 Recorrido del manager](../diagramas/D-11-recorrido-manager.svg) · [D-04 Consulta](../diagramas/D-04-consulta.svg) · [D-10 Petición protegida](../diagramas/D-10-peticion-protegida.svg) |
| Endpoints | `GET /products` · `GET /products/:id` (los mismos que usa el admin) |
| Pantallas | `/products` · `/products/[id]` |
| Estado | Implementada |

## Historia
Como manager, quiero ver los productos del catálogo, para revisar la información sin riesgo de modificarla por error.

## Cómo se resuelve
- **Mismos endpoints y pantallas que el admin.** El front lee el rol del JWT y oculta las acciones de escritura ([ADR-12](../../ADR.md)).
- **La garantía está en la API:** `RolesGuard` con `@Roles('admin')` en `POST`, `PUT` y `DELETE` responde 403 al manager, aunque llame a la API directamente ([ADR-09](../../ADR.md), [API-08](../../observaciones/02-contrato-api.md)).
- **Rutas de escritura protegidas en el front:** si el manager escribe a mano `/products/new` o `/products/[id]/edit`, el front lo devuelve a `/products` con «No tienes permisos para esta acción», sin llamar a la API. El PDF no lo pide; se decidió agregarlo para no mostrar un formulario que de todas formas fallaría con 403.

## Permisos por rol

| Acción | Admin | Manager | Dónde se aplica |
|---|---|---|---|
| Ver listado (`GET /products`) | Sí | Sí | API |
| Ver detalle (`GET /products/:id`) | Sí | Sí | API |
| Consultar categorías y subcategorías | Sí | Sí | API |
| Ver los botones «Nuevo», «Editar» y «Eliminar» | Sí | No | Front |
| Abrir `/products/new` y `/products/[id]/edit` | Sí | No: redirige a `/products` | Front |
| Registrar, editar o eliminar (`POST`, `PUT`, `DELETE`) | Sí | No: 403 | API |

## Flujo

![D-11 Recorrido del manager](../diagramas/D-11-recorrido-manager.svg)

## Criterios de aceptación (versión adoptada)

```gherkin
# language: es
Característica: Consulta de productos con el rol manager

  Antecedentes:
    Dado que la carga inicial terminó
    Y que inicié sesión como manager@prueba.local

  Escenario: CA1 · Listado para el manager
    Cuando abro /products
    Entonces veo la misma tabla que el admin: Descripción, UPC, Categoría, Subcategoría, Fecha de alta y Fecha de modificación
    Y el front la obtuvo con el mismo GET /products que usa el admin

  Escenario: CA2 · Detalle para el manager
    Cuando abro el detalle de un producto
    Entonces veo toda su información

  Escenario: CA3 · Sin opciones de escritura en el front
    Cuando reviso /products y /products/[id]
    Entonces no existen los botones «Nuevo producto», «Editar» ni «Eliminar»

  Esquema del escenario: CA3 · Rutas de escritura escritas a mano
    Cuando escribo a mano <ruta> en la barra de direcciones
    Entonces vuelvo a /products con «No tienes permisos para esta acción»
    Y el front no envía ninguna petición de escritura a la API

    Ejemplos:
      | ruta               |
      | /products/new      |
      | /products/1/edit   |

  Esquema del escenario: CA4 · La API rechaza las escrituras del manager
    Cuando envío <petición> directamente a la API con el token de manager
    Entonces recibo 403
    Y el catálogo no cambia

    Ejemplos:
      | petición           |
      | POST /products     |
      | PUT /products/1    |
      | DELETE /products/1 |
```

## Desviaciones del PDF
Ninguna. La redirección de las rutas de escritura (CA3) es un agregado decidido el 2026-12-01: el PDF solo pide ocultar las opciones.

## Definition of Done

| Ítem | Cómo se verifica |
|---|---|
| Pantallas de listado y detalle accesibles con el rol manager | Escenarios de prueba 1 y 2 |
| Los permisos por rol se aplican en la API, no solo en el front | Pruebas e2e: token de manager en `POST`, `PUT` y `DELETE` → 403 (HU-E1) |

## Escenarios de prueba

| # | Escenario | Pasos | Resultado esperado |
|---|---|---|---|
| 1 | Listado | Ingresar como manager | Tabla completa, sin «Nuevo producto» ni acciones de escritura |
| 2 | Detalle | «Ver detalle» | Toda la información; solo el botón «Volver» |
| 3 | Ruta escrita a mano | Ir a `/products/new` y a `/products/1/edit` | Vuelve a `/products` con el aviso; ninguna escritura en la pestaña de red |
| 4 | API directa | `curl -b cookies-manager.txt -X DELETE http://localhost:3000/products/1` (con la cookie del login del manager) | 403; el producto sigue en la tabla |
| 5 | Comparación | Repetir 1 y 2 como admin | Las mismas pantallas, con las acciones visibles |

## Preguntas abiertas
Ninguna.

## Historial

| Fecha | Cambio |
|---|---|
| 2026-12-01 | Creación |
| 2026-12-01 | Se decide redirigir al manager que abre a mano una ruta de escritura |
