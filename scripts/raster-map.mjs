// Pre-renders the street map (data/mapbase.svg) for phones, using Chrome so it matches the live SVG exactly.
//
//   npm run map:raster
//
// Writes:
//   public/map/base.svg             the vector streets, fetched by the page on wider screens
//   public/map/t/<row>-<col>.webp   the phone map (S0 = 1.35 px per unit) at 2x, in 512 px tiles
//   public/map/overview.webp        the whole-route overview, at 0.55 px per unit
//
// Run it again after scripts/build_map.py changes mapbase.svg. The output is committed, so Vercel never needs Chrome.
import puppeteer from 'puppeteer-core';
import { readFileSync, writeFileSync, mkdirSync, rmSync, existsSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const X0 = -400, Y0 = -300, WD = 3000, HD = 1700, S0 = 1.35, // the tile box: TILE_X0/TILE_Y0 in lib/crawl.ts
  TILE = 512, DPR = 2, QUALITY = 88;
const OV = { x: -1660, y: -620, w: 5460, h: 2560, scale: 0.55 }; // keep in step with lib/crawl.ts

const CHROME = process.env.CHROME_PATH || [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
].find(existsSync);

const base = readFileSync('data/mapbase.svg', 'utf8');
const out = 'public/map';
rmSync(join(out, 't'), { recursive: true, force: true });
mkdirSync(join(out, 't'), { recursive: true });
writeFileSync(join(out, 'base.svg'), base);

// the same street styles and font as app/globals.css
const page = (svg) => `<!doctype html><html><head>
<link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;700&display=block" rel="stylesheet">
<style>
:root{--land:#fbefdc;--sea:#1d4a66}
html,body{margin:0;background:var(--land);overflow:hidden}
svg{display:block;position:absolute;left:0;top:0}
.road{fill:none;stroke-linecap:round;stroke-linejoin:round}
.case{fill:none;stroke:#e2cfb4;stroke-linecap:round;stroke-linejoin:round}
.foot{fill:none;stroke:#e3cfb3;stroke-width:1;stroke-dasharray:2 2}
.rlbl{font-family:"DM Sans",system-ui,sans-serif;font-weight:700;fill:#6b4a3e;paint-order:stroke;stroke:var(--land);stroke-width:2.6px;stroke-linejoin:round}
</style></head><body>${svg}<span style="font:700 10px 'DM Sans'">.</span></body></html>`;

const browser = await puppeteer.launch({ executablePath: CHROME, headless: true });
const tab = await browser.newPage();

// phone map tiles: the svg laid out exactly as on the page, shifted under a tile-sized viewport
const W = WD * S0, H = HD * S0;
await tab.setViewport({ width: TILE, height: TILE, deviceScaleFactor: DPR });
await tab.setContent(page(`<svg id="m" width="${W}" height="${H}" viewBox="${X0} ${Y0} ${WD} ${HD}">${base}</svg>`), { waitUntil: 'load', timeout: 120000 });
await tab.evaluate(() => document.fonts.ready);
let n = 0, bytes = 0;
for (let r = 0; r * TILE < H; r++) for (let c = 0; c * TILE < W; c++) {
  const w = Math.min(TILE, W - c * TILE), h = Math.min(TILE, H - r * TILE);
  await tab.setViewport({ width: Math.ceil(w), height: Math.ceil(h), deviceScaleFactor: DPR });
  await tab.evaluate((x, y) => { document.getElementById('m').style.transform = `translate(${-x}px,${-y}px)`; }, c * TILE, r * TILE);
  const file = join(out, 't', `${r}-${c}.webp`);
  await tab.screenshot({ path: file, type: 'webp', quality: QUALITY });
  n++; bytes += statSync(file).size;
}
console.log(`tiles: ${n} (${Math.ceil(W / TILE)} x ${Math.ceil(H / TILE)}), ${Math.round(bytes / 1024)} KB`);

// overview: the whole map, small
const ow = Math.round(OV.w * OV.scale), oh = Math.round(OV.h * OV.scale);
await tab.setViewport({ width: ow, height: oh, deviceScaleFactor: 1 });
await tab.setContent(page(`<svg width="${ow}" height="${oh}" viewBox="${OV.x} ${OV.y} ${OV.w} ${OV.h}">${base}</svg>`), { waitUntil: 'load', timeout: 120000 });
await tab.evaluate(() => document.fonts.ready);
await tab.screenshot({ path: join(out, 'overview.webp'), type: 'webp', quality: QUALITY });
console.log(`overview: ${ow} x ${oh}, ${Math.round(statSync(join(out, 'overview.webp')).size / 1024)} KB`);

await browser.close();
console.log('files:', readdirSync(join(out, 't')).length + 2);
