# Herramientas de diagramas

Convierten los diagramas dibujados con el MCP de Excalidraw en archivos `.excalidraw` (editables) y `.svg` (los que muestra GitHub), con la fuente "a mano" de Excalidraw incrustada.

Es un paquete independiente del monorepo (no está en `pnpm-workspace.yaml`): sus dependencias no afectan a la API ni al front.

## Flujo

```
fuente/D-XX.mcp.json ──► mcp-to-excalidraw.js ──► D-XX.excalidraw ──► excalidraw-export.js ──► D-XX.svg
```

| Archivo | Qué hace |
|---|---|
| `mcp-to-excalidraw.js` | Pasa del formato abreviado del MCP (etiquetas dentro de las figuras, `cameraUpdate`) al formato estándar `.excalidraw`. Avisa si una etiqueta podría no entrar en su figura |
| `excalidraw-export.js` | Exporta `.excalidraw` a `.svg` con la librería oficial `@excalidraw/utils` 0.1.2, ejecutada en Chrome o Edge sin ventana (`puppeteer-core`). Incrusta `fonts/Virgil.woff2` en base64 |
| `svg-a-png.js` | Vista previa PNG de un SVG tal como lo vería GitHub (como imagen y sin red) |
| `convertir-todos.js` | Ejecuta todo lo anterior para cada archivo de `../fuente/` |
| `fonts/Virgil.woff2` | Fuente Virgil de Excalidraw (licencia SIL Open Font License 1.1), descargada de `https://excalidraw.com/Virgil.woff2` |

## Uso

Requisitos: Node 22 o superior y Chrome o Edge instalados (o la variable `CHROME_PATH`). No se descarga ningún navegador.

```powershell
cd docs/requerimientos/diagramas/herramientas
pnpm install --ignore-workspace
pnpm diagramas                       # regenera todos los .excalidraw y .svg
node convertir-todos.js --exportar --png   # además, vistas previas PNG en la carpeta temporal
node excalidraw-export.js ../D-05-registrar-editar-producto.excalidraw   # exportar uno solo
```

## Dos formas de editar un diagrama

1. **Desde el chat (Claude):** se edita `fuente/D-XX.mcp.json` (es lo mismo que se dibuja con el MCP) y se ejecuta `pnpm diagramas`.
2. **A mano:** se abre `D-XX.excalidraw` en [excalidraw.com](https://excalidraw.com) o en la extensión de Excalidraw para VS Code, se guarda y se exporta con `node excalidraw-export.js ../D-XX.excalidraw`.
   **Importante:** después de editar a mano, borra `fuente/D-XX.mcp.json`; si no, `pnpm diagramas` sobrescribirá tus cambios.

## Por qué así

- `excalidraw-to-svg` (npm) se probó y se descartó: depende de `@excalidraw/utils ^0.1.2`, pero npm instala la 0.1.9 (que cambió de formato y la rompe), y aun fijando la 0.1.2 necesita el paquete nativo `canvas`.
- `@excalidraw/utils` 0.1.2 es la última versión publicada como script de navegador (UMD); desde la 0.1.5 es un módulo ES.
- GitHub muestra los SVG como imagen y bloquea fuentes externas; por eso la fuente va incrustada (cada SVG pesa unos 130 KB).

## Limitaciones conocidas

- Esa versión de la librería no soporta texto ligado a flechas: el conversor dibuja las etiquetas de flechas como texto libre sobre un fondo blanco.
- En el formato antiguo, `baseline` se mide hasta la línea base de la última línea del texto; el conversor ya lo calcula así para que las etiquetas de varias líneas queden centradas.
