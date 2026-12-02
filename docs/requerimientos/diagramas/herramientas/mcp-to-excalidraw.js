#!/usr/bin/env node
// Convierte el formato abreviado del MCP de Excalidraw (labels dentro de figuras,
// cameraUpdate, delete) a un archivo .excalidraw estándar.
// Uso: node mcp-to-excalidraw.js entrada.mcp.json salida.excalidraw [fontFamily]
const fs = require("fs");

const [, , input, output, fontArg] = process.argv;
if (!input || !output) {
  console.error("Uso: node mcp-to-excalidraw.js entrada.mcp.json salida.excalidraw [fontFamily]");
  process.exit(1);
}
// 1 = Virgil (compatible con @excalidraw/utils 0.1.x), 5 = Excalifont (versiones nuevas)
const FONT = Number(fontArg || 1);
const LINE_HEIGHT = 1.25;
const CHAR_W = 0.6; // ancho aproximado de un carácter de Virgil respecto al tamaño de fuente

let seed = 1;
const nextSeed = () => (seed = (seed * 16807) % 2147483647);

const base = (el) => ({
  id: el.id,
  type: el.type,
  x: el.x,
  y: el.y,
  width: el.width ?? 0,
  height: el.height ?? 0,
  angle: 0,
  strokeColor: el.strokeColor ?? "#1e1e1e",
  backgroundColor: el.backgroundColor ?? "transparent",
  fillStyle: el.fillStyle ?? "solid",
  strokeWidth: el.strokeWidth ?? 2,
  strokeStyle: el.strokeStyle ?? "solid",
  roughness: el.roughness ?? 1,
  opacity: el.opacity ?? 100,
  groupIds: [],
  frameId: null,
  roundness: el.roundness ?? null,
  seed: nextSeed(),
  version: 1,
  versionNonce: nextSeed(),
  isDeleted: false,
  boundElements: null,
  updated: 1,
  link: null,
  locked: false,
});

const textSize = (text, fontSize) => {
  const lines = String(text).split("\n");
  const longest = Math.max(...lines.map((l) => l.length));
  return { width: Math.ceil(longest * fontSize * CHAR_W), height: Math.ceil(lines.length * fontSize * LINE_HEIGHT) };
};

const textElement = (props) => {
  const { id, x, y, text, fontSize = 20, strokeColor, containerId = null, align = "left", valign = "top" } = props;
  const size = textSize(text, fontSize);
  return {
    ...base({ id, type: "text", x, y, width: size.width, height: size.height, strokeColor }),
    text,
    originalText: text,
    fontSize,
    fontFamily: FONT,
    textAlign: align,
    verticalAlign: valign,
    containerId,
    lineHeight: LINE_HEIGHT,
    // En el formato de @excalidraw/utils 0.1.x, baseline se mide desde arriba hasta la línea base de la ÚLTIMA línea.
    baseline: Math.round(size.height - fontSize * LINE_HEIGHT + fontSize * 0.9),
    autoResize: true,
  };
};

const src = JSON.parse(fs.readFileSync(input, "utf8"));
const deleted = new Set();
const out = [];

for (const el of src) {
  if (el.type === "cameraUpdate" || el.type === "restoreCheckpoint") continue;
  if (el.type === "delete") {
    String(el.ids).split(",").forEach((id) => deleted.add(id.trim()));
    continue;
  }

  if (el.type === "text") {
    out.push(textElement({ id: el.id, x: el.x, y: el.y, text: el.text, fontSize: el.fontSize, strokeColor: el.strokeColor }));
    continue;
  }

  const shape = base(el);
  if (el.type === "arrow" || el.type === "line") {
    Object.assign(shape, {
      points: el.points ?? [[0, 0], [el.width ?? 0, el.height ?? 0]],
      lastCommittedPoint: null,
      startBinding: null,
      endBinding: null,
      startArrowhead: el.startArrowhead ?? null,
      endArrowhead: el.endArrowhead === undefined ? "arrow" : el.endArrowhead,
      elbowed: false,
    });
  }
  out.push(shape);

  if (el.label && el.label.text) {
    const fontSize = el.label.fontSize ?? 20;
    const size = textSize(el.label.text, fontSize);
    let cx, cy;
    if (el.type === "arrow" || el.type === "line") {
      const pts = shape.points;
      const [ex, ey] = pts[pts.length - 1];
      cx = el.x + ex / 2;
      cy = el.y + ey / 2;
    } else {
      // Se respeta el tamaño definido en el diagrama; solo se avisa si la etiqueta podría no entrar.
      const usable = el.type === "ellipse" ? 0.85 : el.type === "diamond" ? 0.6 : 0.95;
      if (size.width * 0.85 > shape.width * usable) {
        console.warn(`Aviso: la etiqueta de "${el.id}" podría no entrar (${el.label.text})`);
      }
      cx = el.x + shape.width / 2;
      cy = el.y + shape.height / 2;
    }
    const labelId = `${el.id}-label`;
    if (el.type === "arrow" || el.type === "line") {
      // @excalidraw/utils 0.1.x no soporta texto ligado a flechas: se dibuja como texto
      // libre sobre un rectángulo blanco para que no lo cruce la línea.
      const pad = 4;
      out.push({
        ...base({
          id: `${el.id}-label-bg`,
          type: "rectangle",
          x: cx - size.width / 2 - pad,
          y: cy - size.height / 2 - pad,
          width: size.width + pad * 2,
          height: size.height + pad * 2,
          strokeColor: "transparent",
          backgroundColor: "#ffffff",
          roughness: 0,
        }),
      });
      out.push(
        textElement({
          id: labelId,
          x: cx - size.width / 2,
          y: cy - size.height / 2,
          text: el.label.text,
          fontSize,
          strokeColor: el.label.strokeColor ?? shape.strokeColor,
          align: "center",
        })
      );
      continue;
    }
    const label = textElement({
      id: labelId,
      x: cx - size.width / 2,
      y: cy - size.height / 2,
      text: el.label.text,
      fontSize,
      strokeColor: el.label.strokeColor ?? (el.type === "arrow" ? shape.strokeColor : "#1e1e1e"),
      containerId: el.id,
      align: "center",
      valign: "middle",
    });
    shape.boundElements = [{ type: "text", id: labelId }];
    out.push(label);
  }
}

const elements = out.filter((e) => !deleted.has(e.id) && !(e.containerId && deleted.has(e.containerId)));
const file = {
  type: "excalidraw",
  version: 2,
  source: "https://excalidraw.com",
  elements,
  appState: { viewBackgroundColor: "#ffffff", gridSize: null },
  files: {},
};
fs.writeFileSync(output, JSON.stringify(file, null, 2));
console.log(`${elements.length} elementos -> ${output}`);
