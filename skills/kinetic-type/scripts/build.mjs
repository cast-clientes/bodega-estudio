// Arma composiciones HyperFrames autocontenidas a partir de plantillas de la skill o del repo.
// - Inserta el motor kinetic.js dentro del HTML: el lint de HyperFrames exige que el
//   registro de window.__timelines esté en el propio index.html (un <script src> no cuenta).
// - Copia GSAP local (vendor/), Montserrat local (fonts/) y hyperframes.json.
// Uso (desde la raíz del repo de la app):
//   node <skill>/scripts/build.mjs <hfDir> <plantilla.html>:<id> [<plantilla.html>:<id> ...]
//   p. ej. node .../build.mjs tools/video/hf tools/video/kinetic/reel-k15.html:reel-k15
// <hfDir> es la carpeta con node_modules de hyperframes y gsap (npm i -D hyperframes gsap).
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const SKILL = join(dirname(fileURLToPath(import.meta.url)), "..");
const [hfDir, ...pairs] = process.argv.slice(2);
if (!hfDir || !pairs.length) throw new Error("Uso: build.mjs <hfDir> <plantilla.html>:<id> ...");
const engine = readFileSync(join(SKILL, "assets", "kinetic.js"), "utf8");
const gsap = join(hfDir, "node_modules", "gsap", "dist", "gsap.min.js");
if (!existsSync(gsap)) throw new Error(`Falta ${gsap}: corre "npm i -D hyperframes gsap" en ${hfDir}`);

for (const pair of pairs) {
  const i = pair.lastIndexOf(":");
  const [tpl, id] = [pair.slice(0, i), pair.slice(i + 1)];
  const dir = join(hfDir, id);
  for (const d of ["vendor", "fonts", "assets"]) mkdirSync(join(dir, d), { recursive: true });
  copyFileSync(gsap, join(dir, "vendor", "gsap.min.js"));
  copyFileSync(join(SKILL, "assets", "montserrat-latin.woff2"), join(dir, "fonts", "montserrat-latin.woff2"));
  copyFileSync(join(SKILL, "assets", "hyperframes.json"), join(dir, "hyperframes.json"));
  let html = readFileSync(tpl, "utf8");
  html = html.replace('<script src="kinetic.js"></script>', `<script>\n${engine}\n    </script>`);
  html = html.replaceAll("__ID__", id);
  writeFileSync(join(dir, "index.html"), html);
  console.log("ok", id, "->", dir);
}
