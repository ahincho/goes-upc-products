# Observaciones del alcance

Registro de contradicciones, riesgos, ambigüedades y problemas de datos encontrados al analizar la prueba técnica **Catálogo de Productos UPC** antes de empezar a desarrollar.

**Fuentes revisadas:** `PruebaTecnica_Productos_UPC.pdf` (v1.0), `data/productos.csv`, `docker-compose.yml`, `.env.example`, `README.md` del paquete, el correo de la prueba y `ADR.md`.

**Cómo se usa esta carpeta**
1. Cada observación tiene un ID (`SEC-01`, `CSV-04`…) y sigue la [plantilla](_plantilla.md).
2. Todas empiezan en **Pendiente de revisión**. Al decidir, se llena "Decisión final" y se cambia el estado aquí y en el archivo.
3. Las decisiones tomadas pasan al README del proyecto ("Supuestos y decisiones"), al `ADR.md` si son de arquitectura, y a `ia/` si salieron de una conversación con IA.

## Resumen

| Severidad | Cantidad |
|---|---|
| Crítica | 2 |
| Alta | 13 |
| Media | 27 |
| Baja | 12 |
| Info | 3 |
| **Total** | **57** |

**Estado:** todas las observaciones están decididas; cada ficha dice qué se eligió y dónde quedó reflejado. Las de mayor peso son SEC-01, SEC-04, CSV-01, DB-01, SEC-07, SEC-08, CSV-04, CSV-05 y ENV-03.

## Índice

### [01 · Seguridad y autenticación](01-seguridad.md)

| ID | Observación | Tipo | Severidad | Estado |
|---|---|---|---|---|
| SEC-01 | La API firma y valida el JWT con el secreto que envía el cliente | Seguridad | Crítica | Decidida |
| SEC-02 | Login por `GET` con usuario y contraseña en la URL | Seguridad | Alta | Decidida |
| SEC-03 | El token no expira (contradice `JWT_EXPIRES_IN=1h`) | Seguridad · Contradicción | Alta | Decidida |
| SEC-04 | Contraseñas legibles desde la base de datos | Seguridad | Crítica | Decidida |
| SEC-05 | Token guardado en `localStorage` | Seguridad | Media | Decidida |
| SEC-06 | Token en el body para crear, editar y eliminar | Seguridad · Contradicción | Media | Decidida |
| SEC-07 | Eliminación con `GET /products/:id/delete` | Seguridad · Contradicción | Alta | Decidida |
| SEC-08 | Mensaje técnico completo del error en la respuesta | Seguridad | Alta | Decidida |
| SEC-09 | Campos de auditoría enviados por el front | Seguridad | Media | Decidida |
| SEC-10 | El login distingue "usuario no existe" de "contraseña incorrecta" | Seguridad | Media | Decidida |
| SEC-11 | CORS abierto a cualquier origen | Seguridad | Media | Decidida |
| SEC-12 | El `.env` con secretos se sube al repositorio | Seguridad | Baja | Decidida |

### [02 · Contrato de la API y reglas de negocio](02-contrato-api.md)

| ID | Observación | Tipo | Severidad | Estado |
|---|---|---|---|---|
| API-01 | Validar el UPC duplicado en el front descargando todo el catálogo | Ambigüedad · Seguridad | Media | Decidida |
| API-02 | Formato de fecha exacto sin milisegundos | Ambigüedad | Media | Decidida |
| API-03 | Qué identifica a un producto en `/products/:id` | Ambigüedad | Media | Decidida |
| API-04 | `PUT` o `PATCH` para actualizar | Ambigüedad | Baja | Decidida |
| API-05 | Carga inicial expuesta como endpoint sin token | Seguridad · Ambigüedad | Media | Decidida |
| API-06 | Forma consistente de los errores de validación (400) | Ambigüedad | Baja | Decidida |
| API-07 | `GET /products` devuelve "todos los productos" | Ambigüedad | Baja | Decidida |
| API-08 | Los permisos por rol se aplican en la API, no solo en el front | Info | Info | Decidida |
| API-09 | ¿`/load` y `/health` exigen el header `X-Jwt-Secret`? | Ambigüedad | Baja | Decidida |

### [03 · Calidad del CSV y carga inicial](03-datos-csv.md)

| ID | Observación | Línea(s) | Severidad | Estado |
|---|---|---|---|---|
| CSV-01 | "Cargar todas las filas tal como vienen" contra las reglas de integridad | — | Alta | Decidida |
| CSV-02 | Fila duplicada exacta (`Id 2`) | 3, 17 | Alta | Decidida |
| CSV-03 | El mismo `Id` para dos productos distintos (`Id 50`) | 59, 96 | Alta | Decidida |
| CSV-04 | El mismo UPC con descripciones distintas (`Id 9` e `Id 101`) | 10, 11 | Alta | Decidida |
| CSV-05 | Cero a la izquierda y UPC de 11 dígitos (`Id 102` e `Id 103`) | 24, 32 | Alta | Decidida |
| CSV-06 | UPC en notación científica (`Id 104`) | 39 | Alta | Decidida |
| CSV-07 | Letra `O` en lugar de cero (`Id 105`) | 45 | Media | Decidida |
| CSV-08 | Dígito verificador UPC-A inválido (`Id 106`) | 49 | Media | Decidida |
| CSV-09 | Espacios alrededor del UPC (`Id 107`) | 54 | Baja | Decidida |
| CSV-10 | Códigos en minúsculas (`Id 108`) | 62 | Baja | Decidida |
| CSV-11 | Comas y comillas dentro de los campos (`Id 109` e `Id 110`) | 67, 72 | Media | Decidida |
| CSV-12 | Coma sin escapar: fila con 10 columnas (`Id 118`) | 116 | Media | Decidida |
| CSV-13 | Descripción vacía (`Id 111`) | 76 | Media | Decidida |
| CSV-14 | La subcategoría no pertenece a la categoría (`Id 112`) | 81 | Alta | Decidida |
| CSV-15 | Categoría vacía (`Id 113`) | 86 | Media | Decidida |
| CSV-16 | Subcategoría vacía (`Id 114`) | 91 | Media | Decidida |
| CSV-17 | Fecha inexistente `2026-02-30` (`Id 115`) | 101 | Media | Decidida |
| CSV-18 | Fecha en formato `dd/MM/yyyy HH:mm` (`Id 116`) | 106 | Media | Decidida |
| CSV-19 | Fecha de alta posterior a la de modificación (`Id 117`) | 111 | Baja | Decidida |
| CSV-20 | Filas fuera de orden | 121 | Info | Decidida |

### [04 · Modelo de datos](04-modelo-datos.md)

| ID | Observación | Tipo | Severidad | Estado |
|---|---|---|---|---|
| DB-01 | Guardar el UPC como "campo numérico" | Contradicción · Calidad de datos | Alta | Decidida |
| DB-02 | Las categorías no tienen nombre en el CSV | Ambigüedad | Media | Decidida |
| DB-03 | Garantizar que la subcategoría pertenece a la categoría | Ambigüedad | Media | Decidida |
| DB-04 | Los campos de auditoría son texto, no llaves foráneas | Ambigüedad | Media | Decidida |
| DB-05 | Idempotencia de la carga y reejecución después de editar | Ambigüedad | Media | Decidida |
| DB-06 | Tabla de usuarios y creación de los usuarios iniciales | Ambigüedad | Baja | Decidida |
| DB-07 | Fechas en UTC | Info | Baja | Decidida |
| DB-08 | Eliminación física o lógica | Ambigüedad | Baja | Decidida |

### [05 · Entorno, versiones y entrega](05-entorno-y-entrega.md)

| ID | Observación | Tipo | Severidad | Estado |
|---|---|---|---|---|
| ENV-01 | Node.js: el PDF pide 20 o 22, el ADR propone 24 o 26 | Entorno · Contradicción | Media | Decidida |
| ENV-02 | PostgreSQL: el compose entregado usa 16, el ADR propone 18 | Entorno · Contradicción | Media | Decidida |
| ENV-03 | Hora límite: 10:00 p. m. de El Salvador = 11:00 p. m. de Perú | Info | Alta | Decidida |
| ENV-04 | El evaluador debe poder levantar todo sin configurar nada | Entorno | Media | Decidida |
| ENV-05 | No publicar el PDF de la prueba en el repositorio público | Info | Baja | Decidida |
| ENV-06 | Contexto del correo: lo que se evalúa es el criterio | Info | Info | Decidida |
| ENV-07 | HU-E1 pide pruebas con Jest; el proyecto usa Vitest | Contradicción | Media | Decidida |
| ENV-08 | HU-E2 exige la API como servicio del `docker-compose.yml` | Entorno | Media | Decidida |
