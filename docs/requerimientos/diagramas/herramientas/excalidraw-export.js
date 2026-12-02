#!/usr/bin/env node
// Exporta archivos .excalidraw a SVG con la librería oficial @excalidraw/utils (0.1.2, UMD),
// ejecutada en Chrome/Edge sin ventana mediante puppeteer-core. Incrusta la fuente Virgil
// en base64 para que el SVG conserve la letra "a mano" también en GitHub.
//
// Uso:
//   node excalidraw-export.js [--out <dir>] [--utils <excalidraw-utils.min.js>] [--font <Virgil.woff2>] <archivo.excalidraw>...
//
// Variables de entorno opcionales:
//   CHROME_PATH          ruta del ejecutable de Chrome o Edge
//   EXCALIDRAW_UTILS     ruta de excalidraw-utils.min.js (si no se pasa --utils)
//   PUPPETEER_CORE_PATH  ruta de puppeteer-core (si no está instalado en el proyecto)
const fs = require("fs");
const os = require("os");
const path = require("path");

const args = process.argv.slice(2);
const opt = (name) => {
  const i = args.indexOf(name);
  if (i === -1) return undefined;
  const value = args[i + 1];
  args.splice(i, 2);
  return value;
};
const outDir = opt("--out");
const utilsArg = opt("--utils");
const fontPath = opt("--font") || path.join(__dirname, "fonts", "Virgil.woff2");
const inputs = args;

if (inputs.length === 0) {
  console.error("Uso: node excalidraw-export.js [--out <dir>] [--utils <min.js>] [--font <woff2>] <archivo.excalidraw>...");
  process.exit(1);
}

const tryResolve = (id) => {
  try {
    return require.resolve(id, { paths: [process.cwd(), __dirname] });
  } catch {
    return undefined;
  }
};

const utilsPath =
  utilsArg || process.env.EXCALIDRAW_UTILS || tryResolve("@excalidraw/utils/dist/excalidraw-utils.min.js");
if (!utilsPath || !fs.existsSync(utilsPath)) {
  console.error("No se encontró excalidraw-utils.min.js. Instala @excalidraw/utils@0.1.2 o usa --utils.");
  process.exit(1);
}

const puppeteer = require(process.env.PUPPETEER_CORE_PATH || tryResolve("puppeteer-core") || "puppeteer-core");

const chromeCandidates = [
  process.env.CHROME_PATH,
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
  "/usr/bin/chromium-browser",
].filter(Boolean);
const chrome = chromeCandidates.find((p) => fs.existsSync(p));
if (!chrome) {
  console.error("No se encontró Chrome/Edge. Define CHROME_PATH.");
  process.exit(1);
}

const embedFont = (svg) => {
  if (!fs.existsSync(fontPath)) {
    console.warn(`Aviso: no se encontró la fuente ${fontPath}; el SVG usará la fuente del sistema.`);
    return svg;
  }
  const b64 = fs.readFileSync(fontPath).toString("base64");
  let out = svg.replace(
    /src: url\("https:\/\/excalidraw\.com\/Virgil\.woff2"\);/,
    `src: url("data:font/woff2;base64,${b64}") format("woff2");`
  );
  if (!/font-family="Cascadia/.test(out)) {
    out = out.replace(/@font-face\s*{\s*font-family: "Cascadia";[^}]*}/, "");
  }
  return out;
};

(async () => {
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), "exc-export-"));
  const browser = await puppeteer.launch({
    executablePath: chrome,
    headless: true,
    userDataDir: profile,
    args: ["--no-first-run", "--disable-extensions"],
  });
  try {
    const page = await browser.newPage();
    await page.setContent("<!doctype html><html><body></body></html>");
    await page.addScriptTag({ path: utilsPath });
    for (const input of inputs) {
      const scene = JSON.parse(fs.readFileSync(input, "utf8"));
      const svg = await page.evaluate(async (scene) => {
        const el = await window.ExcalidrawUtils.exportToSvg({
          elements: scene.elements,
          appState: { ...scene.appState, exportBackground: true, exportWithDarkMode: false },
          files: scene.files || {},
        });
        return el.outerHTML;
      }, scene);
      const target = path.join(outDir || path.dirname(input), path.basename(input).replace(/\.excalidraw$/, ".svg"));
      const final = embedFont(svg);
      fs.writeFileSync(target, final);
      console.log(`OK ${path.basename(input)} -> ${target} (${Math.round(final.length / 1024)} KB)`);
    }
  } finally {
    await browser.close();
    fs.rmSync(profile, { recursive: true, force: true });
  }
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
