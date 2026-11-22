// Genera una composición HyperFrames por sección del tutorial a partir de
// <out>/tutorial/spec.json + <out>/tutorial/vo/captions.json + <out>/rec/<clip>/taps.json.
// Uso (desde la raíz del repo): node <skill>/scripts/gen.mjs [id,...] [--config video.config.json]
// Salida: <out>/hf/tut-<id>/index.html (+ assets copiados). Luego: npx hyperframes render.
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const SKILL = join(dirname(fileURLToPath(import.meta.url)), "..");
const KIN = join(SKILL, "..", "kinetic-type", "assets");
const argv = process.argv.slice(2);
const cfgFile = argv.includes("--config") ? argv[argv.indexOf("--config") + 1] : "video.config.json";
const cfg = JSON.parse(readFileSync(cfgFile, "utf8"));
const OUT = cfg.out ?? "tools/video";
const T = `${OUT}/tutorial`;
const REC = `${OUT}/rec`;
const HF = `${OUT}/hf`;
const spec = JSON.parse(readFileSync(`${T}/spec.json`, "utf8"));
const captions = JSON.parse(readFileSync(`${T}/vo/captions.json`, "utf8"));
const only = argv.find((a, i) => !a.startsWith("--") && argv[i - 1] !== "--config")?.split(",");
const GSAP = `${HF}/node_modules/gsap/dist/gsap.min.js`;

const LEAD = 0.35; // la voz entra un poco después del corte
const TAIL = 0.45;

const dur = (f) =>
  +execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f]).toString().trim();

// Subtítulos en bloques de hasta 3 palabras, cortando en la puntuación.
function chunks(words) {
  const out = [];
  let cur = [];
  for (const w of words) {
    cur.push(w);
    if (cur.length >= 3 || /[.,:;?!…]$/.test(w.w)) {
      out.push(cur);
      cur = [];
    }
  }
  if (cur.length) out.push(cur);
  return out;
}

const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");

function build(sec) {
  const id = `tut-${sec.id}`;
  const dir = `${HF}/${id}`;
  mkdirSync(`${dir}/assets`, { recursive: true });
  mkdirSync(`${dir}/vendor`, { recursive: true });
  mkdirSync(`${dir}/fonts`, { recursive: true });
  copyFileSync(GSAP, `${dir}/vendor/gsap.min.js`);
  copyFileSync(join(KIN, "montserrat-latin.woff2"), `${dir}/fonts/montserrat-latin.woff2`);
  copyFileSync(join(KIN, "hyperframes.json"), `${dir}/hyperframes.json`);

  const voFile = `${T}/vo/${sec.vo}.wav`;
  copyFileSync(voFile, `${dir}/assets/vo.wav`);
  const voDur = dur(voFile);
  const D = +(LEAD + voDur + TAIL).toFixed(2);

  // Clips de pantalla (pueden repetir la misma grabación con otros rangos).
  const srcs = new Map();
  const segHtml = [];
  const tapEvents = [];
  let at = 0;
  (sec.segs ?? []).forEach((s, i) => {
    const file = s.file ?? `${REC}/${s.clip}/${s.clip}.mp4`;
    const name = s.clip ?? s.name;
    if (!srcs.has(name)) {
      copyFileSync(file, `${dir}/assets/${name}.mp4`);
      srcs.set(name, true);
    }
    const rate = s.rate ?? 1;
    const len = s.dur ?? +(D - at).toFixed(3);
    segHtml.push(
      `<video id="v${i}" class="screen-v" src="assets/${name}.mp4" muted playsinline data-start="${at.toFixed(3)}" data-duration="${len.toFixed(3)}" data-media-start="${s.from}"${rate !== 1 ? ` data-playback-rate="${rate}"` : ""}></video>`,
    );
    if (s.clip && existsSync(`${REC}/${s.clip}/taps.json`)) {
      for (const t of JSON.parse(readFileSync(`${REC}/${s.clip}/taps.json`, "utf8"))) {
        const local = (t.t - s.from) / rate;
        if (local >= 0 && local < len) tapEvents.push({ t: +(at + local).toFixed(3), x: t.x, y: t.y });
      }
    }
    at += len;
  });

  // Subtítulos.
  const words = sec.noCaps ? [] : captions[sec.cap];
  const cks = chunks(words);
  const capHtml = cks
    .map((c, ci) => {
      const ws = c
        .map((w, wi) => `<span class="w${w.k ? " key" : ""}" data-s="${(LEAD + w.s).toFixed(3)}">${esc(w.w)}</span>`)
        .join(" ");
      return `<div class="chunk" id="c${ci}">${ws}</div>`;
    })
    .join("\n        ");
  const chunkTimes = cks.map((c, ci) => ({
    s: +(LEAD + c[0].s).toFixed(3),
    e: +(LEAD + (cks[ci + 1] ? cks[ci + 1][0].s : c[c.length - 1].e + 0.35)).toFixed(3),
  }));

  const full = sec.layout === "full";
  const tpl = existsSync(`${T}/scene-template.html`) ? `${T}/scene-template.html` : join(SKILL, "assets", "scene-template.html");
  const html = readFileSync(tpl, "utf8")
    .replaceAll("__ID__", id)
    .replaceAll("__DUR__", String(D))
    .replace("__LAYOUT__", full ? "full" : "phone")
    .replace("__NUM__", esc(sec.num ?? ""))
    .replace("__TITLE__", esc(sec.title ?? ""))
    .replace("__TITLE_SIZE__", String(sec.titleSize ?? 120))
    .replace("__VIDEOS__", segHtml.join("\n          "))
    .replace("__CAPTIONS__", capHtml)
    .replace("__VO_DUR__", voDur.toFixed(3))
    .replace("__LEAD__", String(LEAD))
    .replace("__DATA__", JSON.stringify({ taps: tapEvents, chunks: chunkTimes, zooms: sec.zooms ?? [], stores: sec.stores ?? null, D }));
  writeFileSync(`${dir}/index.html`, html);
  console.log("ok", id, D, "s", segHtml.length, "clips", tapEvents.length, "toques");
}

for (const sec of spec) if (!only || only.includes(sec.id)) build(sec);
