# 03 · Calidad de `data/productos.csv` y carga inicial (`CSV`)

Las líneas se cuentan sobre el archivo físico (línea 1 = encabezado). El archivo tiene 120 filas de datos, está en UTF-8 sin BOM y con saltos de línea LF.

Después de normalizar, el CSV contiene **5 categorías** (`BEB`, `LAC`, `SNK`, `LIM`, `PAN`) y **17 subcategorías**. Los códigos de subcategoría llevan como prefijo el código de su categoría (`LAC-LEC` → `LAC`).

## Resumen de filas con problemas

| ID | Línea(s) | Id CSV | Problema | ¿Recuperable? |
|---|---|---|---|---|
| CSV-02 | 3, 17 | 2 | Fila duplicada exacta | Sí: se ignora la repetida |
| CSV-03 | 59, 96 | 50 | Mismo `Id` para dos productos distintos | Sí: el `Id` no es la llave |
| CSV-04 | 10, 11 | 9, 101 | Mismo UPC `731135748917` con descripciones distintas | Decisión de negocio |
| CSV-05 | 24, 32 | 102, 103 | `010433218194` (cero inicial) y `10433218194` (11 dígitos) | 102 sí; 103 no |
| CSV-06 | 39 | 104 | UPC en notación científica `4.24E+11` | No |
| CSV-07 | 45 | 105 | Letra `O` en lugar de cero: `32871O122691` | Probable, pero no automático |
| CSV-08 | 49 | 106 | Dígito verificador UPC-A inválido | Decisión |
| CSV-09 | 54 | 107 | Espacios alrededor del UPC | Sí: trim |
| CSV-10 | 62 | 108 | Códigos en minúsculas (`lac`, `lac-yog`) | Sí: mayúsculas |
| CSV-11 | 67, 72 | 109, 110 | Comas y comillas dentro de campos entrecomillados | Sí: es CSV válido |
| CSV-12 | 116 | 118 | Coma sin escapar: 10 columnas | Decisión |
| CSV-13 | 76 | 111 | `UpcDescription` vacía | Decisión |
| CSV-14 | 81 | 112 | Subcategoría `LAC-LEC` bajo la categoría `BEB` | No |
| CSV-15 | 86 | 113 | `CategoryCode` vacío | Decisión (inferible) |
| CSV-16 | 91 | 114 | `SubCategoryCode` vacío | No |
| CSV-17 | 101 | 115 | Fecha inexistente `2026-02-30` | No |
| CSV-18 | 106 | 116 | Fecha en formato `15/03/2026 10:00` | Decisión |
| CSV-19 | 111 | 117 | `DateAdded` posterior a `UpdatedDate` | Decisión |
| CSV-20 | 121 | 100 | Filas fuera de orden | Info |

---

### CSV-01 · "Cargar todas las filas tal como vienen" contra las reglas de integridad

| Campo | Valor |
|---|---|
| Tipo | Contradicción |
| Severidad | Alta |
| Fuente | HU-01 CA3 y CA5; PDF §6 (reglas de negocio) |
| Estado | Decidida |
| Relacionada con | Todas las `CSV-*`; API-05; DB-05 |

**Qué pide o contiene la fuente**
- "Se cargan todas las filas del archivo tal como vienen… no queremos perder ningún registro."
- "El archivo CSV es la fuente oficial del negocio: la carga debe incluir todas sus filas."
- Al mismo tiempo: UPC único, campos obligatorios, la subcategoría pertenece a la categoría y la carga no duplica información.

**Problema o riesgo**
Es imposible cumplir todo a la vez: el CSV trae UPC repetidos, campos vacíos, relaciones inválidas y fechas imposibles (ver la tabla).

**Opciones**
- **A.** Forzar todo al catálogo (relajar restricciones). Rompe la integridad.
- **B.** Descartar en silencio las filas inválidas. Incumple "no perder ningún registro".
- **C.** **Staging + cuarentena**: cada fila se guarda tal como viene en una tabla `import_rows` (número de línea, contenido original, estado y motivos). Solo las válidas pasan al catálogo. Al final se muestra un resumen: categorías, subcategorías y productos cargados, filas rechazadas y advertencias, con el motivo de cada una.

**Propuesta**
C. No se pierde ningún registro (todos quedan en la base de datos y son trazables), el catálogo mantiene su integridad y el resumen cumple HU-01 CA4. Es el punto más defendible de la prueba.

**Impacto en la evaluación**
El evaluador verá menos de 120 productos en la tabla. El README y el resumen de la carga deben explicar por qué, fila por fila.

**Decisión final**
Opción C (2026-12-01): las 120 filas quedan en `import_rows` con su texto original y su estado (`loaded`, `skipped` o `rejected`); al catálogo pasan las que cumplen las reglas. Reflejada en el README («Carga inicial» y «Supuestos y decisiones»).

---

### CSV-02 · Fila duplicada exacta (`Id 2`)

| Campo | Valor |
|---|---|
| Tipo | Calidad de datos |
| Severidad | Alta |
| Fuente | CSV líneas 3 y 17 |
| Estado | Decidida |
| Relacionada con | CSV-01, API-03 |

**Qué pide o contiene la fuente**
Las líneas 3 y 17 son idénticas: `Leche Entera 1L`, UPC `778100434956`.

**Propuesta**
Cargar la primera y registrar la segunda como "duplicado exacto" en el resumen. Es el mismo comportamiento que se espera al ejecutar la carga dos veces (CA5).

**Decisión final**
Según la propuesta (2026-12-01): se carga la línea 3 y la línea 17 se rechaza como duplicado exacto, con su motivo en el resumen.

---

### CSV-03 · El mismo `Id` para dos productos distintos (`Id 50`)

| Campo | Valor |
|---|---|
| Tipo | Calidad de datos |
| Severidad | Alta |
| Fuente | CSV líneas 59 y 96 |
| Estado | Decidida |
| Relacionada con | API-03 |

**Qué pide o contiene la fuente**
Línea 59: `Bebida Energizante 250ml Pack 6` (UPC `779694383828`). Línea 96: `Té Helado Limón 500ml` (UPC `641395376723`). Ambas con `Id 50`.

**Problema o riesgo**
Si el `Id` del CSV se usa como llave primaria o como llave de idempotencia, uno de los dos productos se pierde o se sobrescribe.

**Propuesta**
Ambos productos son válidos y se cargan. El `Id` del CSV se guarda solo como referencia (`source_id`, no único). La idempotencia se basa en el UPC (DB-05).

**Decisión final**
Según la propuesta (2026-12-01): los dos productos con `Id 50` se cargan. El `Id` del CSV queda en `source_id`, sin unicidad; la idempotencia se basa en el UPC.

---

### CSV-04 · El mismo UPC con descripciones distintas (`Id 9` e `Id 101`)

| Campo | Valor |
|---|---|
| Tipo | Calidad de datos · Contradicción |
| Severidad | Alta |
| Fuente | CSV líneas 10 y 11 |
| Estado | Decidida |
| Relacionada con | CSV-01, DB-01 |

**Qué pide o contiene la fuente**
- Línea 10, `Id 9`: `Jugo de Naranja 1L Pack 6`, UPC `731135748917`, modificado el 2026-02-10.
- Línea 11, `Id 101`: `Jugo de Naranja Natural 1L`, el mismo UPC, modificado el 2026-04-02.

**Problema o riesgo**
El UPC es único en el catálogo: solo uno puede quedar. Cualquier elección es una decisión de negocio.

**Opciones**
- **A.** Gana la primera aparición; la segunda va a cuarentena con el motivo "UPC duplicado".
- **B.** Gana la de `UpdatedDate` más reciente (`Id 101`).
- **C.** Ambas a cuarentena hasta que el negocio decida.

**Propuesta**
A: es determinista, no sobrescribe en silencio y el rechazo queda visible en el resumen. Documentar B como alternativa.

**Decisión final**
Opción A (2026-12-01): gana la primera aparición (línea 10) y la línea 11 se rechaza por UPC repetido, visible en el resumen.

---

### CSV-05 · Cero a la izquierda y UPC de 11 dígitos (`Id 102` e `Id 103`)

| Campo | Valor |
|---|---|
| Tipo | Calidad de datos |
| Severidad | Alta |
| Fuente | CSV líneas 24 y 32 |
| Estado | Decidida |
| Relacionada con | DB-01 |

**Qué pide o contiene la fuente**
- Línea 24, `Id 102`: `Agua Mineral 1.5L`, UPC `010433218194` (12 dígitos, empieza con cero, dígito verificador válido).
- Línea 32, `Id 103`: `Agua Mineral 1.5L Pack 6`, UPC `10433218194` (11 dígitos).

**Problema o riesgo**
Parece el efecto de abrir el archivo en Excel: se pierde el cero inicial. Si el UPC se guarda como número (DB-01), `010433218194` y `10433218194` se vuelven el mismo valor y dos productos distintos (unidad y pack) chocan.

**Propuesta**
- `Id 102`: válido. Se conserva el cero (por eso el UPC no debe tratarse como número).
- `Id 103`: cuarentena por "UPC con longitud inválida". No completar con ceros: produciría el UPC del `Id 102`, que es otro producto.

**Decisión final**
Según la propuesta (2026-12-01): `Id 102` se carga y conserva el cero, porque el UPC es `char(12)`. `Id 103` (11 dígitos) se rechaza sin completar con ceros.

---

### CSV-06 · UPC en notación científica (`Id 104`)

| Campo | Valor |
|---|---|
| Tipo | Calidad de datos |
| Severidad | Alta |
| Fuente | CSV línea 39 |
| Estado | Decidida |
| Relacionada con | — |

**Qué pide o contiene la fuente**
`Queso Crema 200g`, UPC `4.24E+11`.

**Problema o riesgo**
Es el efecto típico de Excel con números largos: los dígitos se perdieron y no se pueden reconstruir.

**Propuesta**
Cuarentena por "UPC con formato inválido".

**Decisión final**
Según la propuesta (2026-12-01): `Id 104` (`4.24E+11`) se rechaza porque el UPC solo admite dígitos.

---

### CSV-07 · Letra `O` en lugar de cero (`Id 105`)

| Campo | Valor |
|---|---|
| Tipo | Calidad de datos |
| Severidad | Media |
| Fuente | CSV línea 45 |
| Estado | Decidida |
| Relacionada con | CSV-08 |

**Qué pide o contiene la fuente**
`Detergente Líquido 3L`, UPC `32871O122691` (letra O mayúscula).

**Problema o riesgo**
Al reemplazar la O por 0 se obtiene `328710122691`, cuyo dígito verificador **sí** es válido. Corregirlo automáticamente, sin embargo, es inventar un dato.

**Opciones**
- **A.** Cuarentena por "UPC con caracteres no numéricos".
- **B.** Corrección automática O → 0 solo si el dígito verificador resultante es válido, registrada como advertencia.

**Propuesta**
A (criterio: no modificar datos de negocio sin confirmación). Mencionar B en la defensa como mejora posible.

**Decisión final**
Opción A (2026-12-01): `Id 105` se rechaza porque el UPC solo admite dígitos. No se corrige la O por un cero.

---

### CSV-08 · Dígito verificador UPC-A inválido (`Id 106`)

| Campo | Valor |
|---|---|
| Tipo | Calidad de datos · Ambigüedad |
| Severidad | Media |
| Fuente | CSV línea 49 |
| Estado | Decidida |
| Relacionada con | CSV-07 |

**Qué pide o contiene la fuente**
`Yogur Griego Natural 150g`, UPC `600133890832`. Es el **único** UPC de 12 dígitos del archivo cuyo dígito verificador UPC-A no cuadra (los demás válidos sí cuadran), lo que sugiere un error intencional.

**Problema o riesgo**
El PDF solo exige "12 dígitos". Si la API valida el dígito verificador, un evaluador que cree productos con códigos inventados recibirá 400 inesperados.

**Opciones**
- **A.** Validar el dígito verificador en la carga y en la API.
- **B.** En la carga: cargar el producto y registrar una advertencia. En la API: exigir solo 12 dígitos.
- **C.** En la carga: cuarentena. En la API: exigir solo 12 dígitos.

**Propuesta**
B: se detecta y se reporta sin romper el contrato de la API.

**Decisión final**
Opción B (2026-12-01): `Id 106` se carga con la advertencia «Dígito verificador UPC-A inválido». La API valida 12 dígitos y no el dígito verificador.

---

### CSV-09 · Espacios alrededor del UPC (`Id 107`)

| Campo | Valor |
|---|---|
| Tipo | Calidad de datos |
| Severidad | Baja |
| Fuente | CSV línea 54 |
| Estado | Decidida |
| Relacionada con | CSV-10 |

**Qué pide o contiene la fuente**
`Pan Integral 600g`, UPC `" 863794026546 "`.

**Propuesta**
Aplicar `trim()` a todos los campos antes de validar. Se carga normalmente (si se quiere, con una advertencia "normalizado").

**Decisión final**
Según la propuesta (2026-12-01): la carga aplica `trim()` a todos los campos antes de validar, y `Id 107` se carga normalmente.

---

### CSV-10 · Códigos en minúsculas (`Id 108`)

| Campo | Valor |
|---|---|
| Tipo | Calidad de datos |
| Severidad | Baja |
| Fuente | CSV línea 62 |
| Estado | Decidida |
| Relacionada con | CSV-09 |

**Qué pide o contiene la fuente**
`Yogur Bebible Fresa 1L` con categoría `lac` y subcategoría `lac-yog`.

**Problema o riesgo**
Sin normalizar, se crearían una categoría `lac` y una subcategoría `lac-yog` duplicadas de `LAC` y `LAC-YOG`.

**Propuesta**
Convertir los códigos a mayúsculas en la carga y en la API. Se carga normalmente.

**Decisión final**
Según la propuesta (2026-12-01): los códigos se pasan a mayúsculas en la carga y en la API, y `Id 108` se carga normalmente.

---

### CSV-11 · Comas y comillas dentro de los campos (`Id 109` e `Id 110`)

| Campo | Valor |
|---|---|
| Tipo | Calidad de datos |
| Severidad | Media |
| Fuente | CSV líneas 67 y 72 |
| Estado | Decidida |
| Relacionada con | CSV-12 |

**Qué pide o contiene la fuente**
`"Galletas de Avena, Pasas y Miel 300g"` y `"Agua ""Premium"" Alcalina 600ml"`. Están bien entrecomillados según RFC 4180.

**Problema o riesgo**
Un parser hecho a mano con `split(',')` rompe estas filas.

**Propuesta**
Usar un parser CSV real (por ejemplo `csv-parse`). Las dos filas se cargan normalmente.

**Decisión final**
Según la propuesta (2026-12-01): el CSV se lee con `csv-parse`, y `Id 109` e `Id 110` se cargan con sus comas y comillas.

---

### CSV-12 · Coma sin escapar: fila con 10 columnas (`Id 118`)

| Campo | Valor |
|---|---|
| Tipo | Calidad de datos |
| Severidad | Media |
| Fuente | CSV línea 116 |
| Estado | Decidida |
| Relacionada con | CSV-11 |

**Qué pide o contiene la fuente**
`118,Cereal Maíz Azucarado 500g, Pack 2,930103105183,…` La descripción tiene una coma sin comillas, así que la fila queda con 10 columnas.

**Problema o riesgo**
Un parser estricto la rechaza; uno permisivo desplaza todas las columnas (el UPC quedaría como `" Pack 2"`).

**Opciones**
- **A.** Cuarentena por "número de columnas inválido".
- **B.** Reparación explícita: si hay exactamente 10 columnas y la cuarta es un UPC válido, unir la segunda y la tercera como descripción. Se registra como advertencia.

**Propuesta**
A por simplicidad y por no inventar datos. B es defendible porque la regla es determinista; decidir según el tiempo disponible.

**Decisión final**
Opción A (2026-12-01): `Id 118` se rechaza porque la fila tiene 10 columnas y se esperaban 9. No se reparan datos.

---

### CSV-13 · Descripción vacía (`Id 111`)

| Campo | Valor |
|---|---|
| Tipo | Calidad de datos · Ambigüedad |
| Severidad | Media |
| Fuente | CSV línea 76; PDF §6 (lista de obligatorios) |
| Estado | Decidida |
| Relacionada con | API-06 |

**Qué pide o contiene la fuente**
UPC `276483503059`, `SNK` / `SNK-NUE`, sin `UpcDescription`. El PDF solo declara obligatorios `UpcCode`, `CategoryCode` y `SubCategoryCode`.

**Problema o riesgo**
Un producto sin nombre no se puede identificar en la tabla. Pero exigir la descripción agrega una regla que el PDF no pide, y el evaluador podría probar a crear un producto sin descripción.

**Opciones**
- **A.** Descripción opcional: se carga y se muestra como "(sin descripción)", con advertencia.
- **B.** Descripción obligatoria en la carga y en la API: cuarentena.

**Propuesta**
A, para respetar la lista de obligatorios del PDF, dejando la advertencia visible en el resumen.

**Decisión final**
Opción A (2026-12-01): `Id 111` se carga con la advertencia «UpcDescription vacía», y el front muestra «(sin descripción)».

---

### CSV-14 · La subcategoría no pertenece a la categoría (`Id 112`)

| Campo | Valor |
|---|---|
| Tipo | Calidad de datos |
| Severidad | Alta |
| Fuente | CSV línea 81; PDF §6 |
| Estado | Decidida |
| Relacionada con | DB-03 |

**Qué pide o contiene la fuente**
`Leche Deslactosada 1L`, UPC `166978480180`, categoría `BEB` con subcategoría `LAC-LEC`. Además, la línea 38 (`Id 33`) ya tiene un `Leche Deslactosada 1L` en `LAC`/`LAC-LEC` con otro UPC: podría ser un duplicado lógico.

**Problema o riesgo**
Viola la regla "la subcategoría debe pertenecer a la categoría indicada".

**Propuesta**
Cuarentena por "subcategoría no pertenece a la categoría". No corregir la categoría automáticamente. Mencionar el posible duplicado con `Id 33` en el resumen.

**Decisión final**
Según la propuesta (2026-12-01): `Id 112` se rechaza porque la subcategoría `LAC-LEC` no pertenece a la categoría `BEB`. No se corrige la categoría.

---

### CSV-15 · Categoría vacía (`Id 113`)

| Campo | Valor |
|---|---|
| Tipo | Calidad de datos |
| Severidad | Media |
| Fuente | CSV línea 86 |
| Estado | Decidida |
| Relacionada con | DB-03 |

**Qué pide o contiene la fuente**
`Toallas de Cocina 2 Rollos`, UPC `451462704829`, sin categoría y con subcategoría `LIM-PAP`. La línea 87 (`Id 72`) tiene la misma descripción en `LIM`/`LIM-PAP` con otro UPC.

**Problema o riesgo**
La categoría es obligatoria. Se podría deducir (`LIM-PAP` solo pertenece a `LIM`), pero eso es completar un dato que el negocio no envió.

**Opciones**
- **A.** Cuarentena por "categoría obligatoria".
- **B.** Deducir la categoría a partir de la subcategoría, con advertencia.

**Propuesta**
A, coherente con CSV-07 (no inventar datos). Mencionar en la defensa que B es posible porque cada subcategoría tiene una sola categoría.

**Decisión final**
Opción A (2026-12-01): `Id 113` se rechaza porque la categoría es obligatoria. No se deduce desde la subcategoría.

---

### CSV-16 · Subcategoría vacía (`Id 114`)

| Campo | Valor |
|---|---|
| Tipo | Calidad de datos |
| Severidad | Media |
| Fuente | CSV línea 91 |
| Estado | Decidida |
| Relacionada con | — |

**Qué pide o contiene la fuente**
`Nachos Queso 200g`, UPC `814893252886`, categoría `SNK`, sin subcategoría.

**Propuesta**
Cuarentena por "subcategoría obligatoria". No se puede deducir: `SNK` tiene varias subcategorías.

**Decisión final**
Según la propuesta (2026-12-01): `Id 114` se rechaza porque la subcategoría es obligatoria.

---

### CSV-17 · Fecha inexistente (`Id 115`)

| Campo | Valor |
|---|---|
| Tipo | Calidad de datos |
| Severidad | Media |
| Fuente | CSV línea 101 |
| Estado | Decidida |
| Relacionada con | API-02 |

**Qué pide o contiene la fuente**
`Pan Dulce Concha 4u`, `DateAdded = 2026-02-30T10:00:00Z`.

**Problema o riesgo**
`new Date('2026-02-30T10:00:00Z')` en JavaScript no falla: devuelve el 2 de marzo. Sin una validación estricta, la fecha se guarda alterada sin aviso.

**Propuesta**
Validación estricta (por ejemplo con `date-fns` o `luxon` en modo estricto, o comparando el resultado contra los componentes originales). Cuarentena por "fecha inválida".

**Decisión final**
Según la propuesta (2026-12-01): `Id 115` (`2026-02-30`) se rechaza por fecha inválida; la validación comprueba que la fecha exista.

---

### CSV-18 · Fecha en formato distinto (`Id 116`)

| Campo | Valor |
|---|---|
| Tipo | Calidad de datos |
| Severidad | Media |
| Fuente | CSV línea 106; PDF §4 |
| Estado | Decidida |
| Relacionada con | API-02 |

**Qué pide o contiene la fuente**
`Croissant Mantequilla 2u`, `DateAdded = 15/03/2026 10:00` (sin segundos ni zona horaria).

**Problema o riesgo**
El formato oficial es ISO 8601 en UTC. Esta fecha es ambigua (¿día/mes o mes/día? ¿qué zona horaria?).

**Opciones**
- **A.** Cuarentena por "formato de fecha inválido".
- **B.** Interpretarla como `dd/MM/yyyy HH:mm` en UTC, con advertencia.

**Propuesta**
A.

**Decisión final**
Opción A (2026-12-01): `Id 116` (`15/03/2026 10:00`) se rechaza porque no tiene el formato `YYYY-MM-DDTHH:mm:ssZ`.

---

### CSV-19 · Fecha de alta posterior a la fecha de modificación (`Id 117`)

| Campo | Valor |
|---|---|
| Tipo | Calidad de datos |
| Severidad | Baja |
| Fuente | CSV línea 111 |
| Estado | Decidida |
| Relacionada con | DB-07 |

**Qué pide o contiene la fuente**
`Bebida Energizante Mango 250ml`: `DateAdded = 2026-06-20`, `UpdatedDate = 2026-01-05`.

**Problema o riesgo**
Es lógicamente imposible. Si se agrega un `CHECK (updated_at >= created_at)` en la base de datos, la fila falla.

**Opciones**
- **A.** Cargar con advertencia (sin `CHECK`).
- **B.** Cuarentena (con `CHECK`).

**Propuesta**
A: la fila tiene todos los campos obligatorios válidos; la inconsistencia se reporta.

**Decisión final**
Opción A (2026-12-01): `Id 117` se carga con la advertencia «DateAdded es posterior a UpdatedDate».

---

### CSV-20 · Filas fuera de orden

| Campo | Valor |
|---|---|
| Tipo | Info |
| Severidad | Info |
| Fuente | CSV (los `Id 101` a `118` están intercalados; el `Id 100` es la última línea, la 121) |
| Estado | Decidida |
| Relacionada con | CSV-04 |

**Problema o riesgo**
La regla "gana la primera aparición" (CSV-04) depende del orden físico del archivo, no del `Id`.

**Propuesta**
Procesar en el orden del archivo y documentarlo. No ordenar por `Id`.

**Decisión final**
Según la propuesta (2026-12-01): las filas se procesan en el orden del archivo; por eso, ante un UPC repetido, gana la primera línea. No se ordena por `Id`.
