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

**Resultado:** carpeta [`observaciones/`](../../observaciones/README.md) con plantilla e índice: 54 observaciones. En este paso la IA encontró además que la fila 106 del CSV es la única con dígito verificador UPC-A inválido.

### 3. ADR y prompt de desarrollo

> Si dale, actualiza ese ADR, el desarrollo lo llevaré en otro hilo, aquí solo quiero ver temas de diseño y especificación técnica del desarrollo vale? Así como arquitectura y demás, entonces, dame el prompt para que el agente de desarrollo pueda empezar a trabajarlo

**Resultado:** [`ADR.md`](../../ADR.md) reescrito con 13 decisiones y el prompt [01-arranque-desarrollo.md](01-arranque-desarrollo.md).

## Qué se aceptó, modificó o descartó (para `ia/README.md`)

- **Modificado por la IA sobre el ADR original:** el ADR decía que Node 20 y 22 estaban deprecadas; la IA corrigió que la 22 sigue con soporte hasta abril de 2027. Se decidió desarrollar en 26 manteniendo compatibilidad con 22.
- **Descartado:** cambiar a PostgreSQL 18, propuesto en el ADR original. El compose entregado es obligatorio y la imagen de la 18 cambia la ruta del volumen.
- **Acotado:** las secciones genéricas del ADR original (reintentos, logging centralizado, monitoreo en tiempo real) se ajustaron al alcance de la prueba y lo demás quedó como evolución.
- _Pendiente:_ revisión de Angel de cada observación y registro de la "Decisión final".
