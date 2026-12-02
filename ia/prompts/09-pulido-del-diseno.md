# 09 · Pulido del diseño del front

**Herramienta:** Claude Code con la skill de diseño Impeccable · **Fecha:** 2026-12-01

## Prompt

> He instalado nuevas skills, sobre todo para lo que es revisión y creación de frontend, por favor, revisemos tema de diseño en la web y actualicemos ello de acuerdo a eso vale? Además dime qué tecnologías usamos en frontend para darle un ojo por favor

## Cómo lo planteó la IA

Con menos de cuatro horas para la entrega, propuso un **pulido** y no un rediseño: conservar la identidad visual (slate y azul de Tailwind, fuente del sistema) y corregir lo que fallaba al usar la aplicación. Un rediseño cambia todo el front a última hora y no suma a lo que se evalúa.

Lo que encontró al revisar en el navegador a 375 y 1366 px:

- En móvil el encabezado se partía y las acciones de la tabla quedaban fuera de la pantalla.
- No había forma de buscar entre los 109 productos.
- Los estilos de botón estaban copiados en cada archivo y algunos íconos eran caracteres de texto.
- Faltaban foco visible con teclado y la relación entre cada campo y su error para los lectores de pantalla.

## Qué se cambió

- Búsqueda local por descripción, UPC o categoría, sin distinguir tildes. Con 109 productos no hace falta buscar en el servidor.
- Lista apilada en móvil y tabla en escritorio; estados vacíos.
- Detalle con la descripción como título y los datos en dos grupos.
- Formulario con `aria-required`, `aria-describedby` y una nota sobre los campos obligatorios.
- Botones, íconos SVG y el enlace de regreso en `components/ui.tsx`.
- Sin cambios en la API, los permisos ni la sesión. PR #9.

## Verificación

- Revisión en el navegador a 375 y 1366 px de listado, búsqueda, detalle y formulario.
- Lint y `tsc --noEmit` del front sin errores; el detector de Impeccable, sin hallazgos.
- No se corrió `next build` ni se revisó la vista del manager en el navegador.
