// Visual check: screenshots the reference and the port at the same scroll points and reports how far they differ.
//
//   node scripts/compare.mjs <portUrl> [--desktop] [--map=svg|raster]
//
// Writes perf/compare/<name>.png (reference left, port right) and prints the share of pixels that differ.
import puppeteer from 'puppeteer-core';
import { mkdirSync, existsSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

const args = process.argv.slice(2);
const port = args.find(a => !a.startsWith('--')) || 'http://localhost:3100/';
const DESKTOP = args.includes('--desktop');
const map = (args.find(a => a.startsWith('--map=')) || '').split('=')[1];
const ref = pathToFileURL(resolve('reference/index.html')).href;
const CHROME = process.env.CHROME_PATH || ['C:/Program Files/Google/Chrome/Application/chrome.exe', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome'].find(existsSync);
const VIEW = DESKTOP ? { width: 1366, height: 800, deviceScaleFactor: 1 } : { width: 412, height: 915, deviceScaleFactor: 2, isMobile: true, hasTouch: true };

// [name, where]: intro progress P, a pub slot (k, u), or outro progress O
const SHOTS = [
  ['01-cracker', { P: 0 }], ['02-pull', { P: .3 }], ['03-bang', { P: .4 }], ['04-title', { P: .6 }], ['05-fall', { P: .85 }],
  ['06-pub1-elf', { k: 0, u: .16 }], ['07-pub4-drink', { k: 3, u: .6 }], ['08-pub5-bus', { k: 4, u: .7 }],
  ['09-pub10-hat', { k: 9, u: .42 }], ['10-pub12', { k: 11, u: .5 }], ['11-outro', { O: 1 }], ['12-whole', { k: 6, u: .2, whole: true }],
];

// one page at a time: a second headless browser or a background tab stalls (no animation frames)
const shoot = async url => {
  const browser = await puppeteer.launch({ executablePath: CHROME, headless: true });
  const p = (await browser.pages())[0] || await browser.newPage();
  await p.emulate({ viewport: VIEW, userAgent: DESKTOP ? undefined : 'Mozilla/5.0 (Linux; Android 14) Mobile' });
  const errs = [];
  p.on('pageerror', e => errs.push(String(e))); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
  await p.goto(url, { waitUntil: 'networkidle0' });
  await p.evaluate(() => document.fonts.ready);
  await p.addStyleTag({ content: '#snow{visibility:hidden}*{animation-play-state:paused!important;animation-delay:0s!important}' });
  const shots = [];
  for (const [, w] of SHOTS) {
    await p.evaluate(async w => {
      const H = innerHeight, sy = scrollY, R = e => e.getBoundingClientRect();
      const intro = document.getElementById('introspace'), slots = [...document.querySelectorAll('.slot')], outro = document.getElementById('outro');
      let y;
      if ('P' in w) y = w.P * (intro.offsetHeight - H * .1);
      else if ('O' in w) y = R(outro).top + sy - H * .85 + w.O * H * .7;
      else y = R(slots[w.k]).top + sy + w.u * slots[w.k].offsetHeight - H * .5;
      scrollTo(0, Math.round(y));
      const tog = document.getElementById('toggle');
      if (!!w.whole !== (tog.textContent === 'Follow Santa')) tog.click();
      for (let i = 0; i < 4; i++) await new Promise(r => requestAnimationFrame(r));
      await new Promise(r => setTimeout(r, 900)); // tiles and the overview load lazily
    }, w);
    shots.push(await p.screenshot({ encoding: 'base64' }));
  }
  await browser.close();
  return { shots, errs };
};
const A = await shoot(ref), B = await shoot(port + (map ? `?map=${map}` : ''));

mkdirSync('perf/compare', { recursive: true });
const browser = await puppeteer.launch({ executablePath: CHROME, headless: true });
const cmp = (await browser.pages())[0];
for (let s = 0; s < SHOTS.length; s++) {
  const name = SHOTS[s][0], a = A.shots[s], b = B.shots[s];
  const diff = await cmp.evaluate(async (a, b) => {
    const load = s => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.src = 'data:image/png;base64,' + s; });
    const [ia, ib] = await Promise.all([load(a), load(b)]);
    const w = ia.width, h = ia.height, c = document.createElement('canvas'); c.width = w * 2 + 8; c.height = h;
    const x = c.getContext('2d'); x.fillStyle = '#f0f'; x.fillRect(0, 0, c.width, h); x.drawImage(ia, 0, 0); x.drawImage(ib, w + 8, 0);
    const da = x.getImageData(0, 0, w, h).data, db = x.getImageData(w + 8, 0, w, h).data;
    let n = 0; for (let i = 0; i < da.length; i += 4) if (Math.abs(da[i] - db[i]) + Math.abs(da[i + 1] - db[i + 1]) + Math.abs(da[i + 2] - db[i + 2]) > 48) n++;
    window.__png = c.toDataURL('image/png').split(',')[1];
    return n / (w * h);
  }, a, b);
  writeFileSync(`perf/compare/${name}.png`, Buffer.from(await cmp.evaluate(() => window.__png), 'base64'));
  console.log(name.padEnd(16), (diff * 100).toFixed(2) + '% of pixels differ');
}
await browser.close();
console.log('errors: reference', A.errs, 'port', B.errs);
