#!/usr/bin/env node
// Convierte todos los diagramas de ../fuente/*.mcp.json a ../<nombre>.excalidraw
// y, con --exportar, genera además los .svg (con la fuente Virgil incrustada).
// Con --png genera también una vista previa .png en la carpeta temporal del sistema.
const { execFileSync } = require("child_process");
const fs = require("fs");
const os = require("os");
const path = require("path");

const dir = path.resolve(__dirname, "..");
const fuente = path.join(dir, "fuente");
const exportar = process.argv.includes("--exportar");
const png = process.argv.includes("--png");

const generados = [];
for (const f of fs.readdirSync(fuente).filter((n) => n.endsWith(".mcp.json")).sort()) {
  const destino = path.join(dir, f.replace(/\.mcp\.json$/, ".excalidraw"));
  execFileSync(process.execPath, [path.join(__dirname, "mcp-to-excalidraw.js"), path.join(fuente, f), destino], { stdio: "inherit" });
  generados.push(destino);
}

if (exportar && generados.length) {
  execFileSync(process.execPath, [path.join(__dirname, "excalidraw-export.js"), ...generados], { stdio: "inherit" });
}

if (png && exportar) {
  const out = fs.mkdtempSync(path.join(os.tmpdir(), "diagramas-png-"));
  for (const g of generados) {
    const svg = g.replace(/\.excalidraw$/, ".svg");
    execFileSync(process.execPath, [path.join(__dirname, "svg-a-png.js"), svg, path.join(out, path.basename(svg, ".svg") + ".png")], { stdio: "inherit" });
  }
  console.log(`Vistas previas en ${out}`);
}
