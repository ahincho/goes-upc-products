#!/usr/bin/env node
// Ajusta propiedades de elementos de un diagrama fuente (.mcp.json) por id.
// Uso: node ajustar.js <archivo.mcp.json> '<json con {id: {prop: valor}}>'
// Para la etiqueta se usa la propiedad "labelText".
const fs = require("fs");
const [, , file, patchJson] = process.argv;
const patch = JSON.parse(patchJson);
const els = JSON.parse(fs.readFileSync(file, "utf8"));
const pending = new Set(Object.keys(patch));
for (const el of els) {
  const p = patch[el.id];
  if (!p) continue;
  for (const [k, v] of Object.entries(p)) {
    if (k === "labelText") el.label = { ...(el.label || {}), text: v };
    else el[k] = v;
  }
  pending.delete(el.id);
}
if (pending.size) {
  console.error(`No se encontraron: ${[...pending].join(", ")}`);
  process.exit(1);
}
fs.writeFileSync(file, "[\n" + els.map((e) => JSON.stringify(e)).join(",\n") + "\n]\n");
console.log(`Ajustados ${Object.keys(patch).length} elementos en ${file}`);
