// Scroll-performance probe: the DevTools Performance panel's numbers, scripted.
// Mobile viewport, 4x CPU slowdown, a touch scroll from top to bottom, with a trace recorded throughout.
//
//   node scripts/perf.mjs <url> [label] [--desktop] [--runs=3] [--speed=1400]
//
// It prints a summary and writes the raw trace to perf/<label>.trace.json (you can load it in DevTools).
import puppeteer from 'puppeteer-core';
import { mkdirSync, writeFileSync, existsSync, createWriteStream, createReadStream } from 'node:fs';
import { createInterface } from 'node:readline';

const args = process.argv.slice(2);
const flag = (n, d) => { const a = args.find(x => x.startsWith(`--${n}`)); return a ? (a.includes('=') ? a.split('=')[1] : true) : d; };
const [url, label = 'run'] = args.filter(a => !a.startsWith('--'));
if (!url) { console.error('usage: node scripts/perf.mjs <url> [label]'); process.exit(1); }
const RUNS = +flag('runs', 3), SPEED = +flag('speed', 1400), DESKTOP = flag('desktop', false);

const CHROME = process.env.CHROME_PATH || [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
].find(existsSync);

const VIEW = DESKTOP
  ? { width: 1366, height: 800, deviceScaleFactor: 1, isMobile: false, hasTouch: false }
  : { width: 412, height: 915, deviceScaleFactor: 2.625, isMobile: true, hasTouch: true }; // mid-range Android

// what the DevTools Performance panel records, minus screenshots (cc/viz in full are far too chatty)
const CATS = ['devtools.timeline', 'disabled-by-default-devtools.timeline', 'disabled-by-default-devtools.timeline.frame',
  'toplevel', 'benchmark', 'cc', 'gpu', 'latencyInfo'];
const WANT = new Set(['RunTask', 'ThreadControllerImpl::RunTask', 'ProxyMain::BeginMainFrame', 'FireAnimationFrame', 'EventDispatch',
  'Paint', 'PaintImage', 'UpdateLayoutTree', 'Layout', 'RasterTask', 'ImageDecodeTask', 'Decode Image', 'Decode LazyPixelRef', 'PipelineReporter',
  'RasterDecoderImpl::DoRasterCHROMIUM', 'GpuImageDecodeCache::DecodeImage', 'SoftwareImageDecodeCache::DecodeImageInTask']);

// The trace runs to hundreds of MB, so stream it to disk and keep only the events we count.
async function recordTrace(cdp, file, during) {
  await cdp.send('Tracing.start', { transferMode: 'ReturnAsStream', traceConfig: { includedCategories: CATS, recordMode: 'recordAsMuchAsPossible' } });
  const result = await during();
  const done = new Promise(r => cdp.once('Tracing.tracingComplete', r));
  await cdp.send('Tracing.end');
  const { stream } = await done;
  const out = createWriteStream(file);
  for (;;) {
    const { data, eof, base64Encoded } = await cdp.send('IO.read', { handle: stream, size: 1 << 20 });
    out.write(base64Encoded ? Buffer.from(data, 'base64') : data);
    if (eof) break;
  }
  await cdp.send('IO.close', { handle: stream });
  await new Promise(r => out.end(r));
  const ev = [];
  for await (let line of createInterface({ input: createReadStream(file) })) {
    line = line.trim().replace(/^\{"traceEvents":\[/, '').replace(/^\[/, '').replace(/,$/, '').replace(/\]\s*\}?$/, '');
    if (!line.startsWith('{') || !(line.includes('"thread_name"') || [...WANT].some(n => line.includes(`"name":"${n}"`)))) continue;
    try { const e = JSON.parse(line); if (e.ph === 'M' || WANT.has(e.name)) ev.push(e); } catch {}
  }
  return { result, ev };
}

const pct = (a, p) => { if (!a.length) return 0; const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(p / 100 * s.length))]; };
const r1 = v => Math.round(v * 10) / 10;

async function once(browser, i) {
  const page = await browser.newPage();
  await page.emulate({ viewport: VIEW, userAgent: DESKTOP ? undefined : 'Mozilla/5.0 (Linux; Android 14; Pixel 7a) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Mobile Safari/537.36' });
  const cdp = await page.createCDPSession();
  // in-page counters: rAF cadence and long tasks while the scroll runs
  await page.evaluateOnNewDocument(() => {
    window.__perf = { lt: [], rafs: [], on: false };
    new PerformanceObserver(l => { for (const e of l.getEntries()) window.__perf.lt.push([e.startTime, e.duration]); }).observe({ type: 'longtask', buffered: true });
    const tick = t => { if (window.__perf.on) window.__perf.rafs.push(t); requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  });
  await page.goto(url, { waitUntil: 'networkidle0', timeout: 60000 });
  await page.evaluate(() => document.fonts.ready);
  await new Promise(r => setTimeout(r, 1500));
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  const total = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
  const loadLong = await page.evaluate(() => window.__perf.lt.filter(([, d]) => d > 50).map(([s, d]) => [Math.round(s), Math.round(d)]));

  mkdirSync('perf', { recursive: true });
  let secs = 0, inpage;
  const { ev } = await recordTrace(cdp, `perf/${label}${i ? '.' + i : ''}.trace.json`, async () => {
    await page.evaluate(() => { window.__perf.on = true; window.__perf.lt = []; });
    const t0 = Date.now();
    // wheel scroll in chunks at a steady speed (synthetic touch gestures don't scroll under emulation)
    const step = Math.round(VIEW.height * 0.7);
    for (let y = 0; y < total; y += step) {
      await cdp.send('Input.synthesizeScrollGesture', {
        x: Math.round(VIEW.width / 2), y: Math.round(VIEW.height * 0.85), yDistance: -Math.min(step, total - y),
        speed: SPEED, gestureSourceType: 'mouse', preventFling: true,
      });
    }
    secs = (Date.now() - t0) / 1000;
    inpage = await page.evaluate(() => { window.__perf.on = false; return window.__perf; });
  });
  const endY = await page.evaluate(() => scrollY);
  await page.close();

  // renderer main thread = the CrRendererMain belonging to the page's renderer (the one doing FireAnimationFrame)
  const names = new Map(ev.filter(e => e.ph === 'M' && e.name === 'thread_name').map(e => [`${e.pid}:${e.tid}`, e.args.name]));
  const busy = new Map();
  for (const e of ev) if (e.name === 'FireAnimationFrame' || e.name === 'EventDispatch') busy.set(`${e.pid}:${e.tid}`, (busy.get(`${e.pid}:${e.tid}`) || 0) + 1);
  const mainKey = [...busy.entries()].filter(([k]) => names.get(k) === 'CrRendererMain').sort((a, b) => b[1] - a[1])[0]?.[0];
  const [mpid, mtid] = (mainKey || '0:0').split(':').map(Number);
  const onMain = e => e.pid === mpid && e.tid === mtid && e.ph === 'X' && e.dur;

  const tasks = ev.filter(e => onMain(e) && (e.name === 'RunTask' || e.name === 'ThreadControllerImpl::RunTask')).map(e => e.dur / 1000);
  const mainFrames = ev.filter(e => onMain(e) && e.name === 'ProxyMain::BeginMainFrame').map(e => e.dur / 1000);
  const rafCb = ev.filter(e => onMain(e) && e.name === 'FireAnimationFrame').map(e => e.dur / 1000);
  const paint = ev.filter(e => onMain(e) && (e.name === 'Paint' || e.name === 'PaintImage')).reduce((s, e) => s + e.dur / 1000, 0);
  const style = ev.filter(e => onMain(e) && (e.name === 'UpdateLayoutTree' || e.name === 'Layout')).reduce((s, e) => s + e.dur / 1000, 0);
  const raster = ev.filter(e => e.ph === 'X' && (e.name === 'RasterTask' || e.name === 'RasterDecoderImpl::DoRasterCHROMIUM')).reduce((s, e) => s + (e.dur || 0) / 1000, 0);
  const decode = ev.filter(e => e.ph === 'X' && /Decode(Image|LazyPixel| Image)/.test(e.name) && (e.dur || 0) > 0).reduce((s, e) => s + e.dur / 1000, 0);

  // compositor frame outcomes, as the DevTools "Frames" track reports them
  const states = {}; let checker = 0, missing = 0;
  for (const e of ev) if (e.name === 'PipelineReporter' && e.ph === 'b' && e.args?.frame_reporter?.state) {
    const f = e.args.frame_reporter, s = f.state; states[s] = (states[s] || 0) + 1;
    if (f.checkerboarded_needs_raster || f.checkerboarded_needs_record) checker++;
    if (f.has_missing_content) missing++;
  }
  const presented = (states.STATE_PRESENTED_ALL || 0) + (states.STATE_PRESENTED_PARTIAL || 0);
  const dropped = states.STATE_DROPPED || 0;

  const iv = []; for (let k = 1; k < inpage.rafs.length; k++) iv.push(inpage.rafs[k] - inpage.rafs[k - 1]);
  return {
    secs: r1(secs), endY, total,
    rafFrames: inpage.rafs.length, fps: r1(inpage.rafs.length / secs),
    rafIntervalP50: r1(pct(iv, 50)), rafIntervalP95: r1(pct(iv, 95)), rafIntervalMax: r1(Math.max(0, ...iv)),
    over20: iv.filter(v => v > 20).length, over33: iv.filter(v => v > 33.4).length,
    mainFrameP50: r1(pct(mainFrames, 50)), mainFrameP95: r1(pct(mainFrames, 95)), mainFrameMax: r1(Math.max(0, ...mainFrames)),
    mainFramesOver16: mainFrames.filter(v => v > 16.7).length, mainFrames: mainFrames.length,
    rafCbP95: r1(pct(rafCb, 95)),
    longTasks: inpage.lt.filter(([, d]) => d > 50).length, longTaskMax: r1(Math.max(0, ...inpage.lt.map(([, d]) => d))),
    tasksOver50: tasks.filter(v => v > 50).length,
    paintMs: Math.round(paint), styleLayoutMs: Math.round(style), rasterMs: Math.round(raster), decodeMs: Math.round(decode),
    framesPresented: presented, framesDropped: dropped, dropPct: r1(100 * dropped / Math.max(1, presented + dropped)),
    checkerboarded: checker, missingContent: missing,
    loadLongTasks: loadLong,
  };
}

const browser = await puppeteer.launch({ executablePath: CHROME, // headed (parked off-screen) so frames follow real vsync and GPU raster, as in DevTools
  headless: false, args: ['--no-first-run', '--hide-scrollbars', '--window-position=-3000,0', '--window-size=520,1040'] });
const runs = [];
for (let i = 0; i < RUNS; i++) runs.push(await once(browser, i));
await browser.close();

const med = k => { const v = runs.map(r => r[k]).filter(x => typeof x === 'number').sort((a, b) => a - b); return v[Math.floor(v.length / 2)]; };
const keys = Object.keys(runs[0]).filter(k => typeof runs[0][k] === 'number');
const summary = Object.fromEntries(keys.map(k => [k, med(k)]));
summary.loadLongTasks = runs.map(r => r.loadLongTasks);
console.log(`\n== ${label} (${DESKTOP ? 'desktop' : 'mobile 412x915 @2.625'}, 4x CPU, median of ${RUNS}) ==`);
console.log(JSON.stringify(summary, null, 1));
mkdirSync('perf', { recursive: true });
writeFileSync(`perf/${label}.json`, JSON.stringify({ summary, runs }, null, 1));
