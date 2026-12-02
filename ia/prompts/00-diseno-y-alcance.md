# Prompt 00 · Hilo de diseño y alcance

- **Fecha:** 1 de diciembre de 2026
- **Herramienta:** Claude Code (app de escritorio), con acceso al navegador para leer el correo de la prueba
- **Propósito del hilo:** diseño, especificación técnica y arquitectura. El desarrollo se hace en otro hilo (ver [01-arranque-desarrollo.md](01-arranque-desarrollo.md)).

## Prompts y resultados

### 1. Revisión inicial y monorepo

> Hola, por favor, revisemos el proyecto en el directorio "take-home" y así mismo usa mi navegador con Claude Chrome para revisar el correo de GOES, es una prueba técnica y me gustaría empezarla ahora mismo, los primeros pasos serían tal vez definir si haremos un monorepo o multirepo porque como ambos lados, backend y frontend son en TS pues yo creo que con un monorepo sería suficiente, podrías revisarlo y decirme algunas consideraciones que debería tener ahora al inicio y cómo podría dirigir la parte de desarrollo?

**Resultado:** lectura del PDF, del CSV y del correo. Recomendación de monorepo con pnpm workspaces. Primera lista de prácticas inseguras del PDF y de problemas del CSV (analizado con un script de Python), y un plan por fases.

### 2. Carpeta de observaciones

> He creado el documento OBS.md donde vamos a documentar estar observaciones, aunque yo creo que sería mejor poder crear una carpeta llamada observations o similar para poder documentar todo eso que ya viste como primer alcance en tomar en cuenta, luego yo voy a revisarlo nuevamente, estoy leyendo el documento con detalle, porfa, crea un la carpeta con un nombre adecuardo, un template en markdown y documenta todo lo que encontramos

**Resultado:** carpeta [`observaciones/`](../../docs/observaciones/README.md) (hoy en `docs/`) con plantilla e índice: 54 observaciones. En este paso la IA encontró además que la fila 106 del CSV es la única con dígito verificador UPC-A inválido.

### 3. ADR y prompt de desarrollo

> Si dale, actualiza ese ADR, el desarrollo lo llevaré en otro hilo, aquí solo quiero ver temas de diseño y especificación técnica del desarrollo vale? Así como arquitectura y demás, entonces, dame el prompt para que el agente de desarrollo pueda empezar a trabajarlo

**Resultado:** [`ADR.md`](../../docs/ADR.md) (hoy en `docs/`) reescrito con 13 decisiones y el prompt [01-arranque-desarrollo.md](01-arranque-desarrollo.md).

### 4. Casos de uso y diagramas

> Quiero que vayamos documentando temas de casos de uso, cómo podríamos hacerlo de manera estructurada? Yo creo que podemos crear una captura llamada requirements o tal vez poder crearlo como un markdown, pero el flujo me gustaría tenerlo mapeado visualmente, tengo Excalidraw MCP en este ambiente, entonces podemos revisar y me das unas 3 opciones con una recomendada

**Resultado:** borrador del diagrama de casos de uso en Excalidraw (11 casos, 4 actores) y tres opciones: solo Markdown + Mermaid, Markdown + Excalidraw para todo, o híbrida. La IA recomendó la híbrida.

> Me gustaría más el tema de markdown y excalidraw, la opción 2, qué opinas?

**Resultado:** se aceptó la opción 2 con tres ajustes de la IA: agrupar en 8 diagramas, el Markdown como fuente de verdad y versionar `.excalidraw` + `.svg`.

> Ojo, localmente tengo instalado en npm excalidraw cli, eso no sirve? Para poder exportar?
>
> Eso sí no lo recuerdo, pero existe alguna librería de excalidraw que nos apoye a hacer esa parte? Para poder verlo y agregarlo
>
> Sí, pruébalo
>
> Sí, con fuente a mano

**Resultado:** no había ningún CLI de Excalidraw instalado. La IA comparó librerías de npm y probó `excalidraw-to-svg`, que falló (incompatibilidad de versiones y dependencia nativa `canvas`). Construyó en su lugar un exportador propio con la librería oficial `@excalidraw/utils` 0.1.2 en Chrome sin ventana, con la fuente Virgil incrustada. Se creó [`docs/requerimientos/`](../../docs/requerimientos/README.md) con plantilla, matriz de trazabilidad, el piloto CU-06 y los diagramas D-00 y D-05.

### 5. Resto de los casos de uso

> Sí, sigue con el resto

**Resultado:** especificación de CU-01 a CU-11 con la misma plantilla que el piloto, y los diagramas D-01 (contexto), D-02 (carga), D-03 (sesión), D-04 (consulta), D-06 (eliminar) y D-07 (salud). La IA simuló las reglas de carga del ADR-05 sobre el CSV para fijar el resultado esperado (109 productos, 11 rechazadas, 3 advertencias, 5 categorías, 17 subcategorías). La matriz de trazabilidad quedó con los 29 criterios de aceptación cubiertos.

### 6. Historias de usuario principales

> Arma los diagramas de flujo y todo para las HUs principales que se solicitaron

**Resultado:** una ficha por historia obligatoria en [`docs/requerimientos/historias/`](../../docs/requerimientos/historias/) (HU-01 a HU-04), con plantilla propia: criterios de aceptación reescritos en Gherkin, tabla de desviaciones del PDF con su observación, Definition of Done con cómo se verifica y escenarios de prueba que sirven de guion para la demostración. Cuatro diagramas nuevos, uno por historia, con la vista de punta a punta que no daban los diagramas por caso de uso: D-08 (modelo de datos), D-09 (mapa de pantallas), D-10 (cadena de una petición protegida, con el código de cada falla) y D-11 (recorrido del manager). La IA propuso redirigir al manager que escribe a mano `/products/new` o `/products/[id]/edit`, aunque el PDF no lo pide.

> Sí, redirigir

**Resultado:** la redirección pasó de propuesta a decisión en HU-04 (CA3), en D-11 y como flujo alterno en CU-06 (A4) y CU-07 (A5).

### 7. Revisión completa del PDF y guía de revisión

> Ya terminaste de analizar todo el documento? Ten cuidado con las trampas que plantean por ahí vale? Además quiero que puedas decirme cómo revisar paso a paso todo esto vale?

**Resultado:** la IA releyó el PDF completo (secciones 1 a 11), el README, el `docker-compose.yml` y el `.env.example` del paquete, y repitió las comprobaciones mecánicas del CSV. Encontró tres puntos sin observación y los registró: [API-09](../../docs/observaciones/02-contrato-api.md) (¿`/load` y `/health` exigen `X-Jwt-Secret`?), [ENV-07](../../docs/observaciones/05-entorno-y-entrega.md) (HU-E1 pide Jest; se usa Vitest) y [ENV-08](../../docs/observaciones/05-entorno-y-entrega.md) (HU-E2 exige la API en el compose). Escribió la guía [`docs/revision-del-diseno.md`](../../docs/revision-del-diseno.md): un mapa de las trampas del PDF sección por sección, las observaciones agrupadas en tres lotes para decidirlas y los pasos para revisar el ADR, las historias, los casos de uso, el código, los entregables y la defensa.

### 8. Skills de diseño para el front

> Instalar estas skills: Emil Kowalski (animaciones de interfaz), Impeccable (limpieza de diseño, jerarquía visual y layout) y Taste skill (referencias reales de diseño). Quisiera poder aplicarlas y tenerlas para frontend

> Revisa estas skills: Taste skill / Web design guidelines / Awesome design / Podrías agregarlo también creo

**Resultado:**
- **Qué se instaló.** La IA revisó el contenido de cada paquete antes de instalarlo, en `.claude/skills/`, que no va al repositorio:
  - las 10 skills de animación de Emil Kowalski;
  - Impeccable;
  - Taste (`design-taste-frontend`);
  - Web Design Guidelines.

  Además, las 84 referencias `DESIGN.md` de Awesome Design (MIT) quedaron en `.claude/referencias-diseno/`, con una nota de uso: se adaptan, sin copiar logos ni colores de marca.
- **Riesgos que se señalaron:**
  - El lanzador de Impeccable descarga un binario desde GitHub y puede instalar hooks en la configuración local.
  - Taste se activaría sola en cualquier proyecto Next.js y aplicaría reglas pensadas para landing pages a una aplicación administrativa. Por eso quedó con `disable-model-invocation: true`: solo se usa cuando se invoca a mano.
- **Un problema de instalación.** El `autocrlf` de git convertía los archivos a CRLF, lo que rompía el hash de Web Design Guidelines y el lanzador de Impeccable. Se volvieron a clonar con `core.autocrlf=false`.

> De momento diría que estamos bien como estamos vale?

**Resultado:** Impeccable queda instalada sin el motor ni el hook. El hilo de desarrollo la usó en el [prompt 09](09-pulido-del-diseno.md).

### 9. Recorrido de revisión

> Dame un punto a punto de cómo revisar esto por favor

**Resultado:** un resumen de nueve pasos de la [guía de revisión](../../docs/revision-del-diseno.md), con tiempos y con el mínimo indispensable si falta tiempo: decidir las observaciones del lote 2, contrastar con el código y revisar los entregables.

### 10. Requerimientos vistos desde un Product Owner no técnico

> Revisa la documentación técnica, al inicio el reto decía que los requerimientos eran escritos por una persona / product owner no técnico y habría que apoyarle en todo caso a definir mejor qué es lo que se quiere vale?

**Resultado:** la IA precisó que esa aclaración viene del correo, no del PDF (ENV-06). ENV-06 se había comprometido a explicar, en cada desviación, cómo se cubre la necesidad de negocio original. La revisión encontró tres huecos:
- **Faltaba la necesidad del negocio.** La documentación explicaba el riesgo técnico de cada desviación, pero no qué necesitaba el PO ni cómo se cubría.
- **Había decisiones de negocio tomadas con un supuesto técnico.** Por ejemplo: qué manda después de la primera carga, el archivo o el sistema; quién revisa las filas rechazadas; la hora en pantalla; y si borrar es definitivo.
- **Los criterios adoptados estaban en lenguaje técnico.** El PO no podría aprobarlos.

> Sí, ambos

**Resultado:**
- La tabla «Supuestos y decisiones» del README tiene ahora la columna «Necesidad del negocio y cómo se cubre».
- Hay un documento nuevo, [`preguntas-para-el-po.md`](../../docs/requerimientos/preguntas-para-el-po.md), en lenguaje de negocio: qué hace hoy el sistema, qué se cambió del pedido y 10 preguntas. Cada pregunta dice qué hace hoy el sistema, qué hay que decidir y qué cambiaría según la respuesta.
- Al revisar los datos para escribirlo, la IA corrigió dos afirmaciones propias:
  - El UPC con dos descripciones era `731135748917`, no `778100434956`.
  - El restablecimiento de contraseña (CU-11) no estaba implementado: era solo un diseño. Era la única necesidad del PO sin cubrir, y la ficha HU-01 lo daba por hecho. Se corrigió.

> Dame el prompt para el agente de desarrollo

**Resultado:** un prompt en dos partes: subir la documentación del diseño en commits por tema e implementar `pnpm user:reset-password` según CU-11, con sus pruebas y la actualización de los documentos que citan el hueco. La IA quitó la opción `--password` que proponía el propio CU-11, porque la contraseña quedaría en el historial del shell. También pidió que el agente consulte antes de decidir qué pasa con las sesiones abiertas del usuario.

### 11. Subida de la documentación y sincronización con el código

> Dame el prompt para que el agente de desarrollo suba esto

**Resultado:** antes de escribir el prompt, la IA revisó el estado del repositorio y encontró dos cosas que el agente tenía que saber:
- La carpeta principal estaba en una rama de CI ya integrada, con los cambios del diseño sin commitear.
- Nada de `docs/requerimientos/` estaba en `main`.

El prompt pide crear la rama desde `origin/main`, revisar el diff de cada archivo, verificar qué no debe entrar y dividir el trabajo en commits por tema. Se integró como PR #28.

> Listo, ya se integró el PR de documentación

**Resultado:** la IA verificó en `origin/main` que todo lo del hilo de diseño había llegado completo. Al comparar con los commits de código posteriores, encontró que las especificaciones ya no describían el sistema:
- CU-03 decía que el token no se revocaba, pero el logout ya lo revocaba.
- CU-10 y D-07 describían un único `/health`, pero ya había liveness y readiness con UP, DEGRADED y DOWN.
- D-08 no tenía la tabla `revoked_tokens`.

> Sí, todo junto

**Resultado:** el trabajo se hizo en un worktree propio, para no tocar la carpeta que usaba el agente de desarrollo.
- Se actualizaron CU-01, CU-03, CU-10, HU-01, HU-03 y el índice.
- Se regeneraron D-01, D-03, D-07, D-08 y D-10, y los 12 diagramas pasaron a «Vigente».
- Cada afirmación se comparó con el código. Las vistas previas mostraron dos notas fuera de su caja y una etiqueta encimada, y se corrigieron.
- Durante el trabajo entraron a `main` los PR #30 (contraseñas semilla desde la configuración) y #33 (métrica `health.status` y alertas). La rama se rebasó y se reflejaron en CU-01 y CU-10.

> Sí, push y PR

**Resultado:** PR #35, con Auto-fix activado para vigilar el CI.

> Sí, mergéalo

**Resultado:** la IA mergeó el PR #35 tras confirmar en GitHub que seguía abierto. Como había entrado el PR #36 (límite de fallos por cuenta, SEG-10), actualizó CU-02, HU-03 (CA2) y D-03 con los dos límites de intentos: 10 por minuto por IP y 5 fallos en 15 minutos por cuenta.

> Revisa nuevamente por favor, para poder tener todo cerrado vale?

**Resultado:** revisión final sobre `main`: no hubo cambios de código posteriores, los enlaces funcionan y los estados del índice son coherentes. Se corrigieron tres textos: la fila de SEC-10 del README (faltaba el límite por cuenta), el estado de EXT-02 en `docs/extras` (describía un único `/health`) y la pregunta 6 para el PO, que decía que no quedaba registro de quién borra un producto, cuando el log de la API sí lo anota.

## Qué se aceptó, modificó o descartó (para `ia/README.md`)

- **Modificado por la IA sobre el ADR original:** el ADR decía que Node 20 y 22 estaban deprecadas; la IA corrigió que la 22 sigue con soporte hasta abril de 2027. Se decidió desarrollar en 26 manteniendo compatibilidad con 22.
- **Descartado:** cambiar a PostgreSQL 18, propuesto en el ADR original. El compose entregado es obligatorio y la imagen de la 18 cambia la ruta del volumen.
- **Acotado:** las secciones genéricas del ADR original (reintentos, logging centralizado, monitoreo en tiempo real) se ajustaron al alcance de la prueba y lo demás quedó como evolución.
- **Descartado:** la librería `excalidraw-to-svg`, tras probarla (ver `docs/requerimientos/diagramas/herramientas/README.md`).
- **Corregido durante la prueba:** el conversor de la IA agrandaba las figuras, centraba mal las etiquetas de varias líneas y dibujaba las etiquetas de flechas sin fondo; se detectó revisando las vistas previas PNG y se corrigió.
- **Revisado por la persona:** las 57 observaciones tienen su «Decisión final», registrada el 2026-12-01.
- **Modificado:** Impeccable se instaló sin su motor ni el hook, por decisión de la persona. Taste quedó solo para invocarse a mano.
- **Aceptado:** el documento de preguntas para el PO y la columna de necesidad del negocio en el README.
- **Corregido por la IA:** dos afirmaciones propias (el UPC duplicado y que el restablecimiento de contraseña existía), detectadas al verificar los datos antes de escribir.
- **Descartado:** la opción `--password` de CU-11.
- **Aceptado:** alinear la especificación con el código cada vez que el código cambia de comportamiento. Una especificación que contradice el sistema confunde más que una que falta.
