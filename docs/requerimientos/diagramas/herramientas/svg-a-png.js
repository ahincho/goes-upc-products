#!/usr/bin/env node
// Genera una vista previa PNG de un SVG tal como lo mostraría GitHub:
// como <img>, sin acceso a red (las fuentes externas no cargan).
// Uso: node svg-a-png.js <entrada.svg> <salida.png>
const fs = require("fs");
const os = require("os");
const path = require("path");

const [, , svgPath, pngPath] = process.argv;
if (!svgPath || !pngPath) {
  console.error("Uso: node svg-a-png.js <entrada.svg> <salida.png>");
  process.exit(1);
}

const tryResolve = (id) => {
  try {
    return require.resolve(id, { paths: [process.cwd(), __dirname] });
  } catch {
    return undefined;
  }
};
const puppeteer = require(process.env.PUPPETEER_CORE_PATH || tryResolve("puppeteer-core") || "puppeteer-core");
const chrome = [
  process.env.CHROME_PATH,
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
].find((p) => p && fs.existsSync(p));

(async () => {
  const svg = fs.readFileSync(svgPath, "utf8");
  const [, w, h] = svg.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/) || [0, 1200, 900];
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), "svg-png-"));
  const browser = await puppeteer.launch({ executablePath: chrome, headless: true, userDataDir: profile });
  try {
    const page = await browser.newPage();
    await page.setOfflineMode(true);
    await page.setViewport({ width: Math.ceil(Number(w)), height: Math.ceil(Number(h)) });
    const b64 = Buffer.from(svg).toString("base64");
    await page.setContent(`<html><body style="margin:0"><img src="data:image/svg+xml;base64,${b64}"></body></html>`);
    await new Promise((r) => setTimeout(r, 1000));
    await page.screenshot({ path: pngPath });
    console.log(`PNG ${pngPath}`);
  } finally {
    await browser.close();
    fs.rmSync(profile, { recursive: true, force: true });
  }
})();
