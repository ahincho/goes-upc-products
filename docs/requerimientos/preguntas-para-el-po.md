# Preguntas para el Product Owner

Las historias de usuario las escribió el Product Owner, que no tiene un perfil técnico. Al construir el sistema aparecieron decisiones que le corresponden al negocio y que el pedido no resolvía. Para no detener el trabajo, cada una se resolvió con un supuesto razonable. Este documento reúne esas decisiones en lenguaje de negocio, para confirmarlas o corregirlas en la próxima reunión.

Cada pregunta dice qué hace hoy el sistema, qué hay que decidir y qué cambiaría si la respuesta es distinta. El detalle técnico de cada una está en la observación o el caso de uso que se cita al final.

## Qué hace hoy el sistema

- **Carga inicial:** el archivo de productos se carga con un solo comando. De las 120 filas, 109 entran al catálogo; las 11 que tienen errores quedan guardadas aparte, con el motivo, y no se pierde ninguna. Volver a cargar el archivo no duplica nada.
- **Gestión de productos:** el administrador ve la tabla de productos, abre el detalle, registra, edita y elimina. El sistema guarda quién hizo cada alta o modificación y cuándo, y no permite dos productos con el mismo UPC.
- **Acceso:** solo entra quien tiene usuario y contraseña. La sesión dura una jornada y se mantiene al recargar la página.
- **Gerencia:** el manager ve la misma tabla y el mismo detalle, pero no tiene botones para modificar. Si intenta modificar por otra vía, el sistema lo rechaza.

## Lo que cambiamos de lo pedido

Algunas indicaciones técnicas del pedido habrían dejado el sistema expuesto, por ejemplo a que cualquiera se hiciera pasar por administrador o a que se pudieran leer las contraseñas. No se implementaron tal cual, pero en cada caso se buscó cubrir la necesidad que había detrás. La tabla completa está en la sección «Supuestos y decisiones» del [README](../../README.md). Hay una necesidad que **hoy no está cubierta**: la de la pregunta 9.

## Preguntas

| # | Tema | Urgencia |
|---|---|---|
| 1 | ¿El archivo o el sistema? | Alta |
| 2 | Las filas con errores | Alta |
| 3 | Un UPC con dos descripciones | Media |
| 4 | Los nombres de las categorías | Media |
| 5 | La hora en pantalla | Media |
| 6 | Eliminar productos | Media |
| 7 | Cambiar el UPC de un producto | Media |
| 8 | UPC con el dígito verificador incorrecto | Baja |
| 9 | Olvido de contraseña | Alta |
| 10 | La duración de la sesión | Baja |

### 1. Después de la primera carga, ¿qué manda: el archivo o el sistema?

**Hoy:** el pedido dice que el archivo es la fuente oficial, y también que el catálogo se opere día a día desde el sistema. Se eligió que, después de la primera carga, mande el sistema. Si se vuelve a cargar el archivo, solo se agregan los productos nuevos. Un producto que ya existe no cambia aunque el archivo traiga otra descripción, para no borrar lo que el administrador corrigió a mano.

**Pregunta:** si mañana alguien corrige el archivo, ¿esas correcciones deben llegar al sistema? ¿O el archivo solo se usó para arrancar?

**Si la respuesta es distinta:** habría que definir qué gana cuando el archivo y el sistema no coinciden. Es una regla nueva, no un ajuste.

Detalle: [DB-05](../observaciones/04-modelo-datos.md).

### 2. ¿Qué se hace con las filas que no se pudieron cargar?

**Hoy:** 11 filas del archivo no entraron al catálogo. Por ejemplo, estas:

- Repiten un UPC que ya existe.
- Tienen el UPC mal escrito: con 11 dígitos, con una letra O en vez de un cero o en notación científica.
- Les falta la categoría o la subcategoría.
- Tienen una fecha que no existe.

Otras 3 filas entraron, pero con una advertencia: una no tiene descripción, otra tiene el dígito verificador del UPC incorrecto y otra tiene la fecha de alta posterior a la de modificación. Todo eso queda guardado, pero **solo lo ve quien ejecuta la carga**, en la pantalla de comandos. Nadie del negocio se entera.

**Pregunta:** ¿quién debe revisar esas filas y corregirlas? ¿Les sirve recibir una lista, o necesitan verlas dentro del sistema?

**Si la respuesta es distinta:** entregar la lista en un archivo es poco trabajo. Una pantalla de revisión es una historia nueva.

Detalle: [observaciones del CSV](../observaciones/03-datos-csv.md) y [CU-01](casos-de-uso/CU-01-carga-inicial.md).

### 3. Un mismo UPC aparece con dos descripciones. ¿Cuál es la correcta?

**Hoy:** el UPC `731135748917` aparece dos veces en el archivo: como «Jugo de Naranja 1L Pack 6» (modificado en febrero de 2026) y como «Jugo de Naranja Natural 1L» (modificado en abril de 2026). Como el UPC no se puede repetir, se quedó con la primera fila y se rechazó la segunda, aunque la segunda es más reciente.

**Pregunta:** ¿cuál es la descripción correcta? ¿Son dos productos distintos, uno de los cuales tiene mal el UPC?

**Si la respuesta es distinta:** se corrige a mano desde el sistema, en un minuto.

Detalle: [CSV-04](../observaciones/03-datos-csv.md).

### 4. ¿Cómo se llaman las categorías?

**Hoy:** el archivo solo trae códigos (BEB, LAC, LIM, PAN, SNK). Para que la pantalla fuera legible, se les puso un nombre: Bebidas, Lácteos, Limpieza, Panadería y Snacks. Las subcategorías se muestran solo con su código (por ejemplo, BEB-GAS).

**Pregunta:** ¿esos nombres son los que usa el negocio? ¿Las subcategorías también necesitan un nombre?

**Si la respuesta es distinta:** cambiar los nombres es poco trabajo. Ponerles nombre a las subcategorías requiere que el negocio entregue la lista.

Detalle: [DB-02](../observaciones/04-modelo-datos.md).

### 5. ¿En qué hora se muestran las fechas?

**Hoy:** todas las fechas se muestran en hora universal (UTC), con la sigla al lado. Un producto que alguien registra a las 4:00 p. m. en El Salvador aparece registrado a las 22:00 UTC.

**Pregunta:** ¿prefieren ver la hora local? ¿La de qué país?

**Si la respuesta es distinta:** es un cambio pequeño en la pantalla. Las fechas se siguen guardando en UTC.

Detalle: [DB-07](../observaciones/04-modelo-datos.md) y [API-02](../observaciones/02-contrato-api.md).

### 6. ¿Eliminar un producto es definitivo?

**Hoy:** el sistema pide confirmación y, una vez confirmado, el producto se borra para siempre. En el catálogo no queda rastro. Solo el registro técnico de la API anota quién hizo el borrado y cuándo, y ese registro no es algo que el negocio pueda consultar.

**Pregunta:** ¿necesitan recuperar un producto borrado por error, o saber quién lo borró?

**Si la respuesta es distinta:** en lugar de borrar, se marcaría el producto como inactivo y se guardaría quién lo hizo. Es un cambio mediano.

Detalle: [DB-08](../observaciones/04-modelo-datos.md).

### 7. ¿Se puede cambiar el UPC de un producto existente?

**Hoy:** sí. El pedido lo exige como dato obligatorio también al editar, y se interpretó que se puede modificar. Si el nuevo UPC ya lo tiene otro producto, el sistema lo rechaza.

**Pregunta:** para el negocio, un UPC distinto suele ser otro producto. ¿Debería quedar fijo y, si está mal, borrar el producto y volver a registrarlo?

**Si la respuesta es distinta:** bloquear el UPC al editar es un cambio pequeño.

Detalle: [CU-07](casos-de-uso/CU-07-editar-producto.md).

### 8. ¿Se acepta un UPC con el dígito verificador incorrecto?

**Hoy:** el último dígito de un UPC sirve para detectar errores de tipeo. El sistema solo exige que el UPC tenga 12 dígitos. En la carga, un UPC con el último dígito incorrecto entra con una advertencia; desde el formulario entra sin ningún aviso.

**Pregunta:** ¿hay que rechazar esos UPC, avisar y dejar guardar, o aceptarlos sin aviso? ¿Manejan códigos internos que no son UPC reales?

**Si la respuesta es distinta:** cualquiera de las tres opciones es un cambio pequeño.

Detalle: [CSV-08](../observaciones/03-datos-csv.md).

### 9. ¿Cómo recupera el acceso alguien que olvidó su contraseña?

**Hoy:** el pedido decía que soporte pudiera leer la contraseña en la base de datos. Eso no se hizo, porque cualquiera con acceso a la base vería las contraseñas de todos. La necesidad real es devolverle el acceso a la persona, y la solución es que soporte asigne una contraseña nueva. Esa solución está diseñada, pero **no se construyó**. Hoy, si alguien olvida su contraseña, no hay forma de devolverle el acceso. El diseño, además, requiere que la ejecute un técnico con acceso al servidor.

**Pregunta:** ¿soporte necesita hacerlo por su cuenta, sin depender de un técnico? El pedido deja fuera la administración de usuarios desde la pantalla. ¿Sigue siendo así?

**Si la respuesta es distinta:** el comando para un técnico es poco trabajo. Una pantalla para que soporte lo haga es una historia nueva.

Detalle: [SEC-04](../observaciones/01-seguridad.md) y [CU-11](casos-de-uso/CU-11-restablecer-contrasena.md).

### 10. ¿Cuánto dura la sesión?

**Hoy:** el pedido decía que la sesión no se cerrara nunca, para no tener que volver a entrar. Una sesión sin fin la puede usar para siempre cualquiera que se quede con ella, así que se fijó en 8 horas, una jornada de trabajo.

**Pregunta:** ¿una jornada está bien? ¿Algún rol necesita más o menos tiempo?

**Si la respuesta es distinta:** es un ajuste de configuración, sin cambios en el sistema.

Detalle: [SEC-03](../observaciones/01-seguridad.md).

## Historial

| Fecha | Cambio |
|---|---|
| 2026-12-01 | Creación, a partir de la revisión de las decisiones tomadas con un supuesto |
| 2026-12-01 | Pregunta 6: el registro técnico de la API sí anota quién borró |
