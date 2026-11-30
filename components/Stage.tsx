'use client';
// The whole invite: a fixed stage (cracker intro, street map, snow, top bar, pub card) played as a timed show.
//
// Tapping the cracker starts a clock; one requestAnimationFrame loop advances it, renders the frame and steps the snow.
// Every per-frame value is written straight to the DOM through refs, and only when it changes. React renders
// the markup once; the only re-render after that is the pub card swapping its contents when Santa reaches a new pub.
import { useEffect, useLayoutEffect, useRef, useState, type MutableRefObject } from 'react';
import { flushSync } from 'react-dom';
import Drinker from './Drinker';
import NiceList from './NiceList';
import Peekers from './Peekers';
import NorthPole from './NorthPole';
import { GiftBox, GiftLid } from './Gift';
import {
  X0, Y0, WD, HD, S0_PHONE, S0_DESK, PHONE_MAX, TILE, TILE_X0, TILE_Y0, TILE_W, TILE_H, TILE_COLS, TILE_ROWS, OV,
  stops, stopAt, cum, legs, labels, routeD, TOT, atLen, lenAt, clamp, ss, lerp, overViewBox, quest,
} from '@/lib/crawl';

const N = stops.length;

/** the group chat for the crawl: paste the WhatsApp invite link here (WhatsApp > group > Invite via link) */
const WHATSAPP_INVITE = 'https://chat.whatsapp.com/PASTE-INVITE-CODE-HERE';

/* the show's timing, in seconds: the cracker, then each pub, then the whole-route ending */
const INTRO_S = 4, PUB_S = 3.5, OUTRO_S = 8;
/** each pub's slot; pub 5's is longer so the flight past the Aldi side quest to pub 6 is slower (the drinking isn't) */
const PUB_DUR = Array.from({ length: 12 }, (_, i) => (i === 4 ? 8 : PUB_S));
const PUB_AT = PUB_DUR.map((_, i) => INTRO_S + PUB_DUR.slice(0, i).reduce((a, b) => a + b, 0));
/* the flight from pub 5 to pub 6: to Aldi, a one-second hover there, then on (seconds after the flight starts) */
const ALDI_TO = 1.1, ALDI_HOLD = 2, ALDI_ON = 2.1;
/** money left after a fractional pub f: £200 at the start, spent faster and faster, nothing left at pub 12 */
const cashAt = (f: number) => 200 * (1 - (2 ** (clamp(f, 0, 11) / 2.2) - 1) / 31);
const RING = 2 * Math.PI * 15; // the wallet's ring
/* the ending, in seconds after the last pub: the overview and Santa's scene come in, the scene holds, fades, then the letter */
const END_SCENE_IN = [.75, 2.25], END_SCENE_OUT = [6.2, 7], END_LETTER_IN = [7, 7.8];
const ROUTE_END = PUB_AT[N - 1] + PUB_DUR[N - 1], SHOW_END = ROUTE_END + OUTRO_S;
/* the present takes a burst of taps to open; each one strains the lid a little further (intro progress .12 to .35),
   and it slowly settles back if you stop. The last tap blows the lid off and the show plays on by itself. */
const TAPS = 8, PULL_FROM = .12, PULL_TO = .35;

/* confetti and fairy lights are fixed patterns (seeded), so server and client render the same markup */
let seed = 7;
const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
const CONF_COLS = ['#f5c542', '#ffffff', '#7fe0a0', '#9fd4ff', '#ffd1dc'];
const BITS = Array.from({ length: 60 }, (_, i) => ({ c: CONF_COLS[i % 5], a: rnd() * Math.PI * 2, v: .35 + rnd() * .75, s: (rnd() - .5) * 1440 }));
const LIGHT_COLS = ['#f5c542', '#7fe0a0', '#ffffff', '#9fd4ff'];

/* the cartoon BANG: a jagged starburst, wider than it is tall */
const burst = (n: number, rx: number, ry: number, inner: number, wobble: number) =>
  Array.from({ length: n * 2 }, (_, i) => {
    const a = (i / (n * 2)) * Math.PI * 2 - Math.PI / 2, out = i % 2 === 0;
    const k = out ? 1 + Math.sin(i * 2.3) * wobble : inner + Math.cos(i * 1.7) * wobble * .6;
    return `${(200 + Math.cos(a) * rx * k).toFixed(1)},${(130 + Math.sin(a) * ry * k).toFixed(1)}`;
  }).join(' ');
const BURST_OUT = burst(14, 196, 126, .62, .08), BURST_IN = burst(14, 160, 100, .66, .06);
/* light escaping from under the present's lid: beams fanning out from the seam (200x200 gift space, seam at y 86) */
const BEAMS = Array.from({ length: 11 }, (_, i) => {
  const a = (-190 + i * 20) * Math.PI / 180, w = 5.5 * Math.PI / 180, L = 170;
  const p = (t: number) => `${(100 + Math.cos(t) * L).toFixed(1)} ${(86 + Math.sin(t) * L).toFixed(1)}`;
  return `M100 86 L${p(a - w)} L${p(a + w)} Z`;
}).join(' ');

/* write-if-changed: most frames leave most properties alone, and an unchanged write can still cost a style recalc */
type El = HTMLElement | SVGElement;
const last = new WeakMap<Element, Record<string, string>>();
const was = (el: Element, k: string, v: string) => {
  let c = last.get(el);
  if (!c) last.set(el, c = {});
  if (c[k] === v) return true;
  c[k] = v; return false;
};
const css = (el: El, prop: 'opacity' | 'transform' | 'pointerEvents', v: string) => { if (!was(el, prop, v)) el.style[prop] = v; };
const att = (el: Element, name: string, v: string) => { if (!was(el, '@' + name, v)) el.setAttribute(name, v); };
const cls = (el: Element, name: string, on: boolean) => { if (!was(el, '.' + name, on ? '1' : '')) el.classList.toggle(name, on); };

type Guy = Record<'san' | 'pgl' | 'liq' | 'lq' | 'fm' | 'arm' | 'hand' | 'eo' | 'ec' | 'ms' | 'md', SVGElement> & { hat: SVGElement | null };
const guyParts = (card: HTMLElement): Guy => {
  const q = (c: string) => card.querySelector<SVGElement>(c);
  return {
    san: q('.san')!, pgl: q('.pgl')!, liq: q('.liq')!, lq: q('.lq')!, fm: q('.fm')!, arm: q('.arm')!, hand: q('.hand')!,
    eo: q('.eo')!, ec: q('.ec')!, ms: q('.ms')!, md: q('.md')!, hat: q('.hatfall'),
  };
};
/** what changes from pub to pub inside the card: the number, the name and the lad himself */
const cardContent = (card: HTMLElement) => [card.querySelector('time')!, card.querySelector<HTMLElement>('.txt')!, card.querySelector<SVGElement>('.guy')!];

/** the elf hands over the pint, then he drinks it; u is progress through this pub's slot */
const drawGuy = (g: Guy, u: number) => {
  const up = ss(.05, .12, u) * (1 - ss(.22, .29, u));
  att(g.san, 'transform', `translate(0 ${((1 - up) * 95).toFixed(1)})`);
  // he takes the pint at .2 and has it drained by .62 (Santa's flight to the next pub carries on until .9)
  const xfer = ss(.12, .2, u), t = ss(.33, .62, u), lvl = 1 - t;
  const sx = 70, sy = 136 + (1 - ss(.05, .12, u)) * 95;
  const raise = ss(0, .18, t);
  const px = lerp(lerp(sx, 86, xfer), 88.5, raise), py = lerp(lerp(sy, 148, xfer), 93, raise);
  const a = xfer < 1 ? 0 : ss(0, .2, t) * 35 + t * 45, r = a * Math.PI / 180;
  att(g.pgl, 'transform', `translate(${px.toFixed(1)} ${py.toFixed(1)}) rotate(${a.toFixed(1)})`);
  att(g.liq, 'transform', `rotate(${(-a).toFixed(1)} 0 -15)`);
  const surf = -35 + 40 * t;
  att(g.lq, 'y', surf.toFixed(1)); att(g.fm, 'y', (surf - 5).toFixed(1)); css(g.fm, 'opacity', lvl > .04 ? '1' : '0');
  const hx = px - 9 * Math.cos(r) + 12 * Math.sin(r), hy = py - 9 * Math.sin(r) - 12 * Math.cos(r);
  const grab = ss(.5, 1, xfer), ax = lerp(94, hx, grab), ay = lerp(156, hy, grab);
  att(g.arm, 'd', `M100 124 Q${((100 + ax) / 2 - 12).toFixed(1)} ${((124 + ay) / 2 + 14).toFixed(1)} ${ax.toFixed(1)} ${ay.toFixed(1)}`);
  att(g.hand, 'cx', ax.toFixed(1)); att(g.hand, 'cy', ay.toFixed(1));
  const drinking = t > .1 && t < .995;
  css(g.eo, 'opacity', drinking ? '0' : '1'); css(g.ec, 'opacity', drinking ? '1' : '0');
  css(g.ms, 'opacity', drinking ? '0' : '1'); css(g.md, 'opacity', drinking ? '1' : '0');
  if (g.hat) { const h = ss(.3, .5, u); att(g.hat, 'transform', `translate(${(-40 * h).toFixed(1)} ${(190 * h * h).toFixed(1)}) rotate(${(-80 * h).toFixed(1)} 124 60)`); }
};

/* ---------- the pub card: one card on show, its contents swapped as Santa reaches each pub ----------
   Two buffers: the visible card, and a hidden one holding the next pub's card, rendered while the page is idle.
   Reaching the next pub is then a display flip rather than a React render in the middle of a frame. */
type DeckApi = {
  els: [HTMLElement, HTMLElement];
  has: [number, number];
  fill: (b: number, k: number, now?: boolean) => void;
};
function Deck({ api }: { api: MutableRefObject<DeckApi | null> }) {
  const [has, setHas] = useState<[number, number]>([0, 1]);
  const a = useRef<HTMLElement>(null), b = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const fill = (i: number, k: number) => setHas(h => (h[i] === k ? h : (i ? [h[0], k] : [k, h[1]])));
    api.current = { els: [a.current!, b.current!], has, fill: (i, k, now) => (now ? flushSync(() => fill(i, k)) : fill(i, k)) };
  }, [api, has]);
  return (
    <div className="deck" id="deck" aria-live="polite">
      {has.map((k, i) => (
        // the Stage shows one buffer at a time (style.display), so the other costs no style, layout or animation
        <article key={i} ref={i ? b : a} className="card" data-at={k} style={i ? { display: 'none' } : undefined}>
          <time>{k + 1}</time>
          <div className="txt"><h3>{stops[k].n}</h3></div>
          <Drinker key={k} level={k} />
        </article>
      ))}
    </div>
  );
}

function Pins({ done, onPick }: { done?: boolean; onPick: (i: number) => void }) {
  return stops.map((s, i) => (
    <g key={i} className={done ? 'pin done' : 'pin'} data-i={i} tabIndex={0} role="button" aria-label={`${i + 1}: ${s.n}`}
      transform={`translate(${s.x} ${s.y})`} onClick={() => onPick(i)}
      onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onPick(i); } }}>
      <circle className="ring" r="12" /><circle className="dot" r="10.5" /><text y="4.2">{i + 1}</text>
    </g>
  ));
}

/** labels, the dotted route and pin leader lines: drawn above the streets in both the live map and the overview */
const Overlay = () => <>
  {labels.map(l => <text key={l.t} className={l.c} textAnchor={l.a || 'middle'} x={l.x} y={l.y}>{l.t}</text>)}
  <path d={routeD} fill="none" stroke="var(--ink)" strokeOpacity=".55" strokeWidth="3.2" strokeDasharray="0.1 7" strokeLinecap="round" />
  {stops.map((s, i) => s.x !== s.tx && <g key={i}>
    <path d={`M${s.tx} ${s.ty}L${s.x} ${s.y}`} stroke="var(--ink)" strokeWidth="1.4" />
    <circle cx={s.tx} cy={s.ty} r="2.6" fill="var(--ink)" />
  </g>)}
  {/* the side quest: an unofficial, un-numbered stop (a shopping basket in a dashed ring) */}
  <g className="quest-mark" transform={`translate(${quest.x} ${quest.y})`}>
    <circle r="9.5" fill="var(--snow)" stroke="var(--gold)" strokeWidth="2.2" strokeDasharray="3 2.4" />
    <path d="M-5.5 -1.5 H5.5 L4 5 H-4 Z" fill="var(--ink)" />
    <path d="M-3 -1.5 L-1 -5.5 M3 -1.5 L1 -5.5" stroke="var(--ink)" strokeWidth="1.4" strokeLinecap="round" />
  </g>
</>;

export default function Stage() {
  const R = {
    maps: useRef<HTMLDivElement>(null), world: useRef<HTMLDivElement>(null), basemap: useRef<SVGGElement>(null),
    tiles: useRef<HTMLDivElement>(null), map: useRef<SVGSVGElement>(null), santa: useRef<HTMLDivElement>(null),
    flip: useRef<HTMLDivElement>(null), plabel: useRef<SVGTextElement>(null), trail: useRef<SVGGElement>(null),
    over: useRef<SVGSVGElement>(null), overUse: useRef<SVGUseElement>(null), overImg: useRef<SVGImageElement>(null),
    lights: useRef<HTMLDivElement>(null), intro: useRef<HTMLDivElement>(null), gift: useRef<HTMLDivElement>(null),
    lid: useRef<SVGSVGElement>(null), box: useRef<SVGSVGElement>(null), conf: useRef<HTMLDivElement>(null),
    glow: useRef<HTMLDivElement>(null), rays: useRef<SVGSVGElement>(null),
    welcome: useRef<HTMLButtonElement>(null),
    bang: useRef<HTMLDivElement>(null), bangText: useRef<HTMLSpanElement>(null), fly: useRef<HTMLDivElement>(null), ttl: useRef<HTMLDivElement>(null),
    hint: useRef<HTMLDivElement>(null), hintLine: useRef<HTMLSpanElement>(null), snow: useRef<HTMLCanvasElement>(null), hud: useRef<HTMLDivElement>(null),
    now: useRef<HTMLSpanElement>(null), toggle: useRef<HTMLButtonElement>(null), pause: useRef<HTMLButtonElement>(null),
    mute: useRef<HTMLButtonElement>(null),
    pull: useRef<HTMLButtonElement>(null), final: useRef<HTMLElement>(null), quest: useRef<HTMLDivElement>(null),
    crime: useRef<HTMLDivElement>(null), cash: useRef<HTMLSpanElement>(null), cashRing: useRef<SVGCircleElement>(null), badges: useRef<HTMLDivElement>(null),
    wanted: useRef<HTMLDivElement>(null), ending: useRef<HTMLDivElement>(null), osm: useRef<HTMLAnchorElement>(null), peeks: useRef<HTMLDivElement>(null),
  };
  const deck = useRef<DeckApi | null>(null);
  const jumpRef = useRef<(i: number) => void>(() => {});
  const pick = (i: number) => jumpRef.current(i);

  useEffect(() => {
    const $ = Object.fromEntries(Object.entries(R).map(([k, r]) => [k, r.current])) as { [K in keyof typeof R]: NonNullable<(typeof R)[K]['current']> };
    const rmq = matchMedia('(prefers-reduced-motion: reduce)');
    let RM = rmq.matches;
    const query = new URLSearchParams(location.search);
    const forcedMap = query.get('map'); // ?map=svg or ?map=raster, for comparing the two

    /* ---------- viewport size, read on resize only: nothing in the frame loop reads layout ---------- */
    let W = innerWidth, H = innerHeight, S0 = S0_DESK, phone = false;
    const measure = () => { W = innerWidth; H = innerHeight; };

    /* ---------- street map: raster tiles on phones, vector on bigger screens; either way drawn once ---------- */
    const loaded = { svg: false, raster: false };
    let mode: 'svg' | 'raster' = 'svg';
    const loadSvg = () => {
      if (loaded.svg) return; loaded.svg = true;
      fetch('/map/base.svg').then(r => r.text()).then(t => { $.basemap.innerHTML = t; idle(prepOver); });
    };
    const loadRaster = () => {
      if (loaded.raster) return; loaded.raster = true;
      // nearest the first pub first, since that's where the camera starts
      const c0 = Math.floor((stops[0].x - TILE_X0) * S0_PHONE / TILE), r0 = Math.floor((stops[0].y - TILE_Y0) * S0_PHONE / TILE);
      const order: [number, number][] = [];
      for (let r = 0; r < TILE_ROWS; r++) for (let c = 0; c < TILE_COLS; c++) order.push([r, c]);
      order.sort((a, b) => Math.hypot(a[0] - r0, a[1] - c0) - Math.hypot(b[0] - r0, b[1] - c0));
      const frag = document.createDocumentFragment();
      $.tiles.replaceChildren();
      for (const [r, c] of order) {
        const img = document.createElement('img');
        img.alt = ''; img.decoding = 'async';
        img.width = Math.min(TILE, TILE_W - c * TILE); img.height = Math.min(TILE, TILE_H - r * TILE);
        img.style.left = `${c * TILE}px`; img.style.top = `${r * TILE}px`;
        img.src = `/map/t/${r}-${c}.webp`;
        frag.appendChild(img);
      }
      $.tiles.appendChild(frag);
    };
    const pickMap = () => {
      const want = forcedMap === 'svg' || forcedMap === 'raster' ? forcedMap : phone ? 'raster' : 'svg';
      mode = want;
      if (want === 'svg') loadSvg(); else loadRaster();
      $.basemap.parentElement!.style.display = want === 'svg' ? '' : 'none';
      $.tiles.style.display = want === 'raster' ? '' : 'none';
      // tiles are cut at phone scale; stretch them if a forced raster runs at desktop scale
      $.tiles.style.transform = S0 === S0_PHONE ? '' : `scale(${S0 / S0_PHONE})`;
      $.tiles.style.left = `${(TILE_X0 - X0) * S0}px`; $.tiles.style.top = `${(TILE_Y0 - Y0) * S0}px`; // their box sits inside the map's
    };

    /* the map is a big picture at a fixed pixel size; the camera only translates its wrapper */
    const sizeWorld = () => {
      phone = W <= PHONE_MAX;
      S0 = phone ? S0_PHONE : S0_DESK;
      for (const el of [$.map, $.basemap.parentElement!]) { el.setAttribute('width', String(WD * S0)); el.setAttribute('height', String(HD * S0)); }
      $.santa.style.setProperty('--s0', String(S0));
      $.over.setAttribute('viewBox', overViewBox(W, H));
      pickMap();
    };

    /* overview: laid out early while idle (still invisible), so showing it later is only a fade;
       its picture is fetched only once it's about to be needed */
    const idle = (fn: () => void) => ('requestIdleCallback' in window ? requestIdleCallback(() => fn(), { timeout: 3000 }) : setTimeout(fn, 1500));
    const prepOver = () => {
      const streets = mode === 'svg' && !!$.basemap.firstChild;
      if ($.over.classList.contains('ready') && (!streets || $.overUse.hasAttribute('href'))) return;
      cls($.over, 'ready', true);
      if (streets) att($.overUse, 'href', '#base');
      $.over.getBoundingClientRect(); // do its layout now, in idle time, rather than in the next (possibly busy) frame
    };
    let overImg = false;
    const loadOver = () => {
      prepOver();
      if (mode === 'svg' || overImg) return;
      overImg = true;
      const img = new Image();
      img.onload = () => $.overImg.setAttribute('href', img.src);
      img.src = '/map/overview.webp';
    };

    /* ---------- snow ---------- */
    const cx = $.snow.getContext('2d')!;
    let flakes: { x: number; y: number; r: number; s: number; d: number }[] = [], sw = 0, sh = 0;
    const sizeSnow = () => {
      const dpr = Math.min(devicePixelRatio || 1, 2), wide = innerWidth !== sw;
      sw = innerWidth; sh = innerHeight;
      $.snow.width = sw * dpr; $.snow.height = sh * dpr; cx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (wide) flakes = Array.from({ length: Math.round(sw / (sw <= PHONE_MAX ? 22 : 14)) }, () => ({
        x: Math.random() * sw, y: Math.random() * sh, r: .8 + Math.random() * 2.2, s: .3 + Math.random() * .8, d: Math.random() * 6,
      }));
    };
    const drawSnow = () => {
      cx.clearRect(0, 0, sw, sh); cx.fillStyle = 'rgba(255,255,255,.8)'; cx.beginPath();
      for (const f of flakes) { cx.moveTo(f.x + f.r, f.y); cx.arc(f.x, f.y, f.r, 0, 6.283); }
      cx.fill();
    };
    let lastT = 0;
    const stepSnow = (t: number) => {
      const k = lastT ? Math.min(3, (t - lastT) / (1000 / 60)) : 1; // per 60 Hz frame, so 120 Hz phones don't double the speed
      lastT = t;
      for (const f of flakes) {
        f.y += f.s * k; f.x += Math.sin(t / 1400 + f.d) * .35 * k;
        if (f.y > sh + 4) { f.y = -4; f.x = Math.random() * sw; }
      }
      drawSnow();
    };

    /* ---------- music: Christmas music with the cracker, then Santa Claus Is Comin' to Town from the title on ----------
       Browsers usually block sound until the first tap; if so it starts on that tap.
       Mute only silences it, so it carries on underneath and picks up where it is. */
    const xmas = new Audio('/audio/xmas.mp3'), song = new Audio('/audio/santa-claus-is-comin-to-town.mp3');
    for (const a of [xmas, song]) { a.loop = true; a.preload = 'auto'; }
    const SONG_AT = INTRO_S * .44; // when the "Santa Crawl 2026" title starts to appear
    let userPaused = false, muted = false, track: HTMLAudioElement | null = null;
    const syncMusic = () => {
      const want = userPaused || document.hidden ? null : T >= SONG_AT ? song : xmas;
      if (want === track) return;
      track?.pause();
      track = want;
      want?.play().catch(() => { if (track === want) track = null; }); // blocked until a tap: tried again then
    };
    // on the first tap anywhere: start the music, and let the song start later on its own (iPhones need a tap per sound)
    let unlocked = false;
    const unlock = () => {
      syncMusic();
      if (unlocked || track === song) return;
      unlocked = true;
      song.muted = true;
      song.play().then(() => { if (track !== song) song.pause(); song.muted = muted; }, () => { song.muted = muted; });
    };

    /* ---------- the show clock -> progress: intro P, pub k and progress u through it, outro O ---------- */
    let T = 0, playing = false;
    let tugs = 0, lastTug = 0, jolt = 0, opened = false, clock = 0;
    const state = () => {
      const P = clamp(T / INTRO_S), O = clamp((T - ROUTE_END) / OUTRO_S);
      let k = 0;
      while (k < N - 1 && T >= PUB_AT[k + 1]) k++;
      const sec = Math.max(0, T - PUB_AT[k]), u = T >= ROUTE_END ? 1 : clamp(sec / PUB_DUR[k]);
      return { P, O, k, u, sec };
    };

    /* ---------- intro: open the present, bang, title, fall away to the map ---------- */
    const bits = [...$.conf.children] as HTMLElement[];
    let confT = -1, introDone = false;
    const intro = (p: number) => {
      cls($.intro, 'off', p >= 1);
      if (p >= 1 && introDone) return; // over: hidden, so leave it alone
      introDone = p >= 1;
      css($.hint, 'opacity', (1 - ss(.3, .36, p)).toFixed(3));
      const pull = ss(.12, .36, p), pop = ss(.36, .62, p), fall = ss(.74, 1, p);
      // the steady tremble of the pull, plus a jolt from each tap
      const shake = RM ? 0 : Math.sin(p * 260) * pull * (1 - pop) * 5 + Math.sin(clock / 22) * jolt * 7;
      // the lid strains up with each tap, then blows off and fades; the box squashes on every tap, then drops and fades
      const lift = pull * 12 + (pop ** 1.2) * H * .75, drop = fall * fall * H * 1.2;
      css($.lid, 'transform', `translate(${(pop * W * .1).toFixed(1)}px, ${(-lift).toFixed(1)}px) rotate(${(shake * 1.4 + pop * 40).toFixed(2)}deg)`);
      css($.lid, 'opacity', (1 - ss(.42, .58, p)).toFixed(3));
      css($.box, 'transform', `translate(0px, ${((pop ** 1.4) * H * .5 + drop).toFixed(1)}px) rotate(${(-shake * .5 - pop * 6).toFixed(2)}deg) scale(${(1 + jolt * .05).toFixed(3)}, ${(1 - jolt * .05).toFixed(3)})`);
      css($.box, 'opacity', (1 - ss(.38, .56, p)).toFixed(3));
      // light leaks out from under the lid, brighter with every tap, flaring white at the bang
      const flash = ss(.34, .37, p) * (1 - ss(.4, .52, p)), seep = clamp(pull * 1.05 + jolt * .18) * (1 - ss(.37, .46, p));
      css($.glow, 'opacity', clamp(seep * .9 + flash).toFixed(3));
      css($.glow, 'transform', `translate(-50%,-50%) scale(${(.45 + pull * .75 + jolt * .08 + flash * 1.4).toFixed(3)})`);
      css($.rays, 'opacity', clamp(seep * 1.1 - .08).toFixed(3));
      css($.rays, 'transform', `rotate(${RM ? 0 : (clock / 90 % 360).toFixed(1)}deg) scale(${(.55 + pull * .6 + jolt * .06).toFixed(3)})`);
      css($.gift, 'transform', `translate(-50%,-50%) rotate(${(shake * .4).toFixed(2)}deg) scale(${(1 + pull * .04).toFixed(4)})`);
      // confetti: only while it's flying; once it has landed (or before the bang) it isn't touched
      const on = p > .36 && p < .8, t = on ? clamp((p - .36) / .3, 0, 1.3) : -1;
      if (t !== confT) {
        confT = t;
        for (let i = 0; i < bits.length; i++) {
          const b = BITS[i], el = bits[i];
          if (!on) { css(el, 'opacity', '0'); continue; }
          const x = Math.cos(b.a) * b.v * t * W * .55, yy = Math.sin(b.a) * b.v * t * H * .45 + t * t * H * .35;
          css(el, 'opacity', clamp(1.4 - t).toFixed(3));
          css(el, 'transform', `translate(${x.toFixed(1)}px,${yy.toFixed(1)}px) rotate(${(b.s * t).toFixed(1)}deg)`);
        }
      }
      // the BANG starburst bursts out in the centre and stays there; its word gives way to the title, which lands on it,
      // and the two fall away together
      css($.bang, 'opacity', (ss(.35, .39, p) * (1 - ss(.9, 1, p))).toFixed(3));
      css($.bang, 'transform', `translate(-50%,-50%) translateY(${drop.toFixed(1)}px) rotate(${(-6 - fall * 10).toFixed(2)}deg) scale(${(.3 + ss(.35, .44, p) * .8 + ss(.46, .6, p) * (W < 560 ? .66 : .48)).toFixed(4)})`); // bigger on phones, so the title's lines fit on the yellow
      css($.bangText, 'opacity', (1 - ss(.44, .5, p)).toFixed(3));
      const tIn = ss(.44, .6, p);
      css($.ttl, 'opacity', (tIn * (1 - ss(.9, 1, p))).toFixed(3));
      css($.ttl, 'transform', `translate(-50%,-50%) translateY(${drop.toFixed(1)}px) rotate(${(-4 - fall * 10).toFixed(2)}deg) scale(${(.35 + tIn * .65).toFixed(4)})`);
      const ft = ss(.4, .8, p);
      css($.fly, 'opacity', ft > 0 && ft < 1 ? '1' : '0');
      css($.fly, 'transform', `translate(-50%,-50%) translate(${(-ft * W * .75).toFixed(1)}px,${(-ft * H * .55).toFixed(1)}px) scale(${(.4 + ft * .8).toFixed(4)})`);
    };

    /* ---------- the frame ---------- */
    const pinEls = [...$.map.querySelectorAll<SVGGElement>('.pin')]; // the overview's pins always show as done
    const legEls = [...$.trail.children] as SVGPathElement[];
    let face = 1, lastLabel = -2, whole = false, lastNow = '', crimeAt = -1, lastCash = -1;
    const starEls = [...$.wanted.children] as HTMLElement[];
    let guy: Guy | null = null, content: El[] = [], shownK = -1, live = 0;
    const scene = $.ending.querySelector('.scene')!, shotEl = $.ending.querySelector<HTMLElement>('.shot')!;

    const render = () => {
      const { P, O, k, u, sec } = state();
      intro(P);
      syncMusic();
      // the browser tab: "Pull the cracker" until the title is revealed
      const tab = T >= SONG_AT ? 'Santa Crawl 2026' : 'A present for you';
      if (document.title !== tab) document.title = tab;
      const mo = ss(.78, .98, P), mapOn = P >= .78;
      css($.maps, 'opacity', mo.toFixed(3)); css($.maps, 'pointerEvents', mo > .5 ? 'auto' : 'none');
      css($.osm, 'opacity', mo.toFixed(3)); css($.osm, 'pointerEvents', mo > .5 ? 'auto' : 'none');
      cls($.maps, 'idle', mo === 0);
      css($.hud, 'opacity', ss(.9, 1, P).toFixed(3));
      css($.lights, 'opacity', (1 - mo).toFixed(3)); cls($.lights, 'off', mo >= 1);
      if (k >= N - 3 || O > 0) loadOver();

      /* santa sits at the pub, then flies on while the pint goes down */
      let f = k < N - 1 ? k + ss(.33, .9, u) : k, atAldi = false;
      if (k === 4) {
        // pub 5 to pub 6 stops for a second at the Aldi side quest on the way
        const q = (quest.len - cum[stopAt[4]]) / (cum[stopAt[5]] - cum[stopAt[4]]), x = sec - PUB_DUR[4] * .33;
        f = k + (x < ALDI_TO ? q * ss(0, ALDI_TO, x) : x < ALDI_TO + ALDI_HOLD ? q : q + (1 - q) * ss(ALDI_TO + ALDI_HOLD, ALDI_TO + ALDI_HOLD + ALDI_ON, x));
        atAldi = x >= ALDI_TO && x < ALDI_TO + ALDI_HOLD;
      }
      if (P < 1) f = 0;

      /* the card: one at a time */
      const d = deck.current!;
      if (shownK !== k) {
        let b = d.has.indexOf(k);
        if (b < 0) { b = 1 - live; d.fill(b, k, true); } // jumped past the prepared card: render now
        if (b !== live) { d.els[live].style.display = 'none'; d.els[b].style.display = ''; live = b; }
        guy = guyParts(d.els[live]); content = cardContent(d.els[live]);
        // get the next card ready in the hidden buffer
        const next = k + (k >= shownK ? 1 : -1), spare = 1 - live;
        if (next >= 0 && next < N) idle(() => { if (live !== spare && shownK === k) d.fill(spare, next); });
        shownK = k;
      }
      const card = d.els[live];
      // the box rises at the first pub and drops after the last; in between it stays put and only its contents change
      let op = 0, ty = 40;
      if (P >= 1 && O < .05) {
        const a = k === 0 ? ss(0, .08, u) : 1, b = k === N - 1 ? 1 - ss(.93, 1, u) : 1;
        op = Math.min(a, b); ty = (1 - a) * 60 + (1 - b) * 60;
      }
      cls(card, 'live', op > 0);
      css(card, 'opacity', op.toFixed(3));
      css(card, 'transform', `translateX(-50%) translateY(${ty.toFixed(1)}px)`);
      const swap = ((k > 0 ? ss(0, .05, u) : 1) * (k < N - 1 ? 1 - ss(.95, 1, u) : 1)).toFixed(3);
      for (const el of content) css(el, 'opacity', swap);
      if (op > 0) drawGuy(guy!, Math.min(u, sec / PUB_S));

      /* santa and the trail */
      const Ln = lenAt(f), p = atLen(Ln), ahead = atLen(Math.min(TOT, Ln + 6)), back = atLen(Math.max(0, Ln - 6));
      const dx = ahead[0] - back[0];
      if (dx > 1) face = -1; else if (dx < -1) face = 1;
      const dpr = devicePixelRatio || 1, snap = (v: number) => Math.round(v * dpr) / dpr;
      css($.santa, 'transform', `translate3d(${snap((p[0] - X0) * S0)}px,${snap((p[1] - Y0) * S0)}px,0)`);
      css($.flip, 'transform', `scaleX(${face})`);
      for (let i = 0; i < legEls.length; i++) {
        const lg = legs[i], el = legEls[i], done = Ln - legs[i].start;
        // legs ahead stay hidden (a zero-length dash would still draw a round cap); only the current leg changes per frame
        att(el, 'visibility', done >= 0 ? 'visible' : 'hidden');
        if (done >= 0) att(el, 'stroke-dasharray', done >= lg.len ? 'none' : `${done.toFixed(1)} ${(lg.len + 10).toFixed(0)}`);
      }
      // the side quest popup appears once Santa has gone past Aldi and stays a few seconds; he doesn't stop
      // Lucia's side quest is up while Santa is parked at Aldi (it fades as he leaves); a crime gets reported at The Broker
      if (f < 4.99) crimeAt = -1;
      else if (crimeAt < 0 && f < 5.6) crimeAt = T;
      const crimeOn = crimeAt >= 0 && T - crimeAt < 4;
      cls($.quest, 'on', atAldi);
      cls($.crime, 'on', crimeOn);
      // wanted level: a star for every two pubs, five by the end
      const level = f >= 9.98 ? 5 : f >= 4.99 ? 4 : Math.floor((f + .02) / 2); // the crime at The Broker jumps it to 4
      cls($.badges, 'on', f >= 4.99); // the status icons only show once the crime's been reported
      const cash = Math.round(cashAt(f));
      if (cash !== lastCash) {
        lastCash = cash;
        $.cash.textContent = `£${cash}`;
        $.cashRing.setAttribute('stroke-dasharray', `${(RING * cash / 200).toFixed(1)} ${RING.toFixed(1)}`);
      }
      for (let i = 0; i < 5; i++) cls(starEls[i], 'on', i < level);
      const near = Math.round(f), isOn = Math.abs(f - near) < .05;
      for (let i = 0; i < N; i++) { cls(pinEls[i], 'done', i < f - .05); cls(pinEls[i], 'on', isOn && i === near); }
      const lab = isOn ? near : -1;
      if (lab !== lastLabel) {
        lastLabel = lab;
        const pl = $.plabel;
        if (lab >= 0) { const s = stops[lab]; pl.textContent = s.n; pl.setAttribute('x', s.x.toFixed(0)); pl.setAttribute('y', (s.y + 27).toFixed(0)); }
        else pl.textContent = '';
      }
      const nowText = O > .5 ? 'Christmas Eve' : isOn ? `${near + 1} · ${stops[near].n}` : (f > 4 && f < 5 ? 'On the bus' : 'Flying to the next pub');
      if (nowText !== lastNow) { lastNow = nowText; $.now.textContent = nowText; }

      /* camera: whole pixels, translate only */
      const ax = .5, ay = phone ? .32 : .34;
      const tx = Math.round(W * ax - (p[0] - X0) * S0), ty2 = Math.round(H * ay - (p[1] - Y0) * S0);
      css($.world, 'transform', `translate3d(${tx}px,${ty2}px,0)`);
      /* the ending: the overview fades in and dims, Santa's scene plays and then fades, and the letter arrives */
      const tEnd = T - ROUTE_END;
      css($.over, 'opacity', Math.max(whole && mapOn ? 1 : 0, ss(1, 2.1, tEnd)).toFixed(3));
      const dim = ss(END_SCENE_IN[0], END_SCENE_IN[1], tEnd), shot = dim * (1 - ss(END_SCENE_OUT[0], END_SCENE_OUT[1], tEnd));
      css($.ending, 'opacity', dim.toFixed(3));
      css(shotEl, 'opacity', shot.toFixed(3));
      cls(scene, 'play', shot > 0); // Santa writes you in as the scene arrives (and again on a replay)
      const fo = ss(END_LETTER_IN[0], END_LETTER_IN[1], tEnd);
      css($.final, 'opacity', fo.toFixed(3));
      css($.final, 'transform', `translate(-50%,-50%) translateY(${((1 - fo) * 36).toFixed(1)}px) scale(${(.94 + fo * .06).toFixed(4)})`);
      css($.final, 'pointerEvents', fo > .5 ? 'auto' : 'none');
    };

    /* ---------- peekers: while the cracker waits, Santa and the elves pop in from the edges now and then ---------- */
    const peekers = [...$.peeks.children] as HTMLElement[];
    let peekTimer = 0;
    const onPeekEnd = (e: AnimationEvent) => { if (e.animationName.startsWith('peek')) (e.currentTarget as HTMLElement).classList.remove('on'); };
    for (const el of peekers) el.addEventListener('animationend', onPeekEnd);
    const nextPeek = (wait = 1000 + Math.random() * 2200) => { clearTimeout(peekTimer); peekTimer = window.setTimeout(peek, wait); };
    function peek() {
      if (opened) return;
      const out = peekers.filter(el => el.classList.contains('on')), free = peekers.filter(el => !out.includes(el));
      const edgeOf = (el: HTMLElement) => (el.classList.contains('r') ? 'r' : el.classList.contains('b') ? 'b' : 'l');
      const edges = ['l', 'r', 'b'].filter(e => !out.some(el => edgeOf(el) === e)); // at most one head per edge
      if (!RM && !document.hidden && edges.length && free.length) {
        const el = free[Math.floor(Math.random() * free.length)];
        const edge = edges[Math.floor(Math.random() * edges.length)];
        el.classList.toggle('r', edge === 'r');
        el.classList.toggle('b', edge === 'b');
        el.classList.toggle('beer', Math.random() < .5);
        if (edge === 'b') {
          // up from the bottom, near a corner so the hint stays clear
          const x = Math.random() < .5 ? 8 + Math.random() * 10 : 82 + Math.random() * 10;
          el.style.setProperty('--x', `${x.toFixed(1)}%`);
        } else {
          // in from a side, above the cracker or below it, clear of the lights and the hint
          const y = Math.random() < .55 ? 16 + Math.random() * 18 : 58 + Math.random() * 10;
          el.style.setProperty('--y', `${y.toFixed(1)}%`);
        }
        el.classList.add('on');
      }
      nextPeek();
    }

    /* ---------- one loop: advance the show while it plays, render when something changed, step the snow ---------- */
    let raf = 0, dirty = true, lastFrame = 0;
    const snowing = () => !RM && !document.hidden;
    const tugging = () => !opened && (tugs > 0 || T > 0);
    const loop = (t: number) => {
      raf = 0;
      // a dropped or backgrounded frame moves the show on by at most 0.1 s, so nothing jumps
      const dt = lastFrame ? Math.min(.1, (t - lastFrame) / 1000) : 0;
      lastFrame = t; clock = t;
      if (playing) { T = Math.min(SHOW_END, T + dt); dirty = true; if (T >= SHOW_END) setPlaying(false); }
      else if (tugging()) {
        if (t - lastTug > 600) tugs = Math.max(0, tugs - dt * 1.2); // stop tapping and it springs back
        const goal = tugs ? (PULL_FROM + (PULL_TO - PULL_FROM) * tugs / TAPS) * INTRO_S : 0;
        T += (goal - T) * Math.min(1, dt * 10);
        if (Math.abs(goal - T) < 1e-3) T = goal;
        dirty = true;
      }
      if (jolt > 0) { jolt = Math.max(0, jolt - dt * 4); dirty = true; }
      if (dirty) { dirty = false; render(); }
      if (snowing()) stepSnow(t); else lastT = 0;
      if (playing || snowing() || tugging() || jolt > 0) raf = requestAnimationFrame(loop); else lastFrame = 0;
    };
    const kick = () => { dirty = true; if (!raf) raf = requestAnimationFrame(loop); };
    const onResize = () => { measure(); sizeSnow(); sizeWorld(); if (RM) drawSnow(); kick(); };
    const onVis = () => { syncMusic(); if (document.hidden) { cancelAnimationFrame(raf); raf = 0; lastT = 0; lastFrame = 0; } else kick(); };
    const onRM = () => { RM = rmq.matches; if (RM) drawSnow(); kick(); };

    const toggle = () => {
      whole = !whole;
      $.toggle.textContent = whole ? 'Follow Santa' : 'Whole route';
      css($.over, 'pointerEvents', whole ? 'auto' : 'none');
      if (whole) loadOver();
      kick();
    };
    /* pause and play: the show moves on its own for over a minute, so it can always be stopped */
    function setPlaying(on: boolean) {
      playing = on;
      $.pause.textContent = on ? 'Pause' : T >= SHOW_END ? 'Play again' : 'Play';
      $.pause.setAttribute('aria-pressed', String(!on));
      kick();
    }
    const pause = () => {
      if (!playing && T >= SHOW_END) T = INTRO_S; // from the top of the route
      userPaused = playing && T < SHOW_END;
      setPlaying(!playing);
      syncMusic(); // inside the tap, so the browser allows the sound
    };
    const mute = () => {
      muted = !muted;
      xmas.muted = song.muted = muted;
      $.mute.textContent = muted ? 'Sound on' : 'Mute';
      $.mute.setAttribute('aria-pressed', String(muted));
    };
    const pull = () => {
      unlock();
      if (opened) return;
      tugs = Math.min(TAPS, Math.floor(tugs) + 1); lastTug = performance.now(); jolt = 1;
      $.hintLine.textContent = 'Keep tapping!';
      if (tugs < TAPS) { kick(); return; }
      opened = true; // bang: from here the show runs itself
      clearTimeout(peekTimer); $.peeks.classList.add('off');
      $.pull.classList.add('off');
      $.pause.focus({ preventScroll: true }); // the present's button is gone; keep keyboard focus nearby
      setPlaying(true);
    };
    /* the welcome: Santa at the North Pole has a present for you. Tapping is the first tap the browser needs before it
       allows sound, so the music starts here; then the scene fades to the red stage, the present appears, and the
       peekers start turning up. */
    const welcome = () => {
      unlock();
      $.welcome.classList.add('off');
      $.intro.classList.remove('wait');
      $.pull.classList.remove('off');
      $.pull.focus({ preventScroll: true });
      nextPeek(1500);
      kick();
    };
    const welcomeGone = (e: TransitionEvent) => { if (e.target === $.welcome) $.welcome.classList.add('gone'); };
    // a pin plays from that pub: the card rises, the elf hands over the pint, and so on
    jumpRef.current = i => {
      if (whole) toggle();
      T = PUB_AT[i];
      userPaused = false;
      setPlaying(true);
      syncMusic();
    };

    addEventListener('resize', onResize);
    document.addEventListener('visibilitychange', onVis);
    rmq.addEventListener('change', onRM);
    $.toggle.addEventListener('click', toggle);
    $.pause.addEventListener('click', pause);
    $.mute.addEventListener('click', mute);
    $.pull.addEventListener('click', pull);
    $.welcome.addEventListener('click', welcome);
    $.welcome.addEventListener('transitionend', welcomeGone);
    addEventListener('pointerdown', unlock, { once: true });
    addEventListener('keydown', unlock, { once: true });
    syncMusic(); // plays straight away if the browser allows it
    css($.over, 'pointerEvents', 'none');
    measure(); sizeSnow(); sizeWorld();
    if (RM) drawSnow();
    idle(prepOver);
    render(); dirty = false;
    kick();
    return () => {
      cancelAnimationFrame(raf);
      removeEventListener('resize', onResize);
      document.removeEventListener('visibilitychange', onVis);
      rmq.removeEventListener('change', onRM);
      $.toggle.removeEventListener('click', toggle);
      $.pause.removeEventListener('click', pause);
      $.mute.removeEventListener('click', mute);
      removeEventListener('pointerdown', unlock);
      removeEventListener('keydown', unlock);
      xmas.pause(); song.pause();
      clearTimeout(peekTimer);
      for (const el of peekers) el.removeEventListener('animationend', onPeekEnd);
      $.pull.removeEventListener('click', pull);
      $.welcome.removeEventListener('click', welcome);
      $.welcome.removeEventListener('transitionend', welcomeGone);
    };
    // R holds refs only; this runs once
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fin = stops[N - 1];
  return (
    <>
      <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
        <defs>
          <symbol id="sleigh" viewBox="0 -24 250 134">
            <g fill="none" stroke="#f5c542" strokeWidth="3"><path d="M62 52 L122 66" /><path d="M58 60 L120 72" /></g>
            <g stroke="#5a341c" strokeWidth="5" strokeLinecap="round"><path d="M40 58 L30 82" /><path d="M48 60 L54 84" /><path d="M70 58 L62 84" /><path d="M78 56 L92 78" /></g>
            <ellipse cx="60" cy="50" rx="28" ry="13" fill="#8a5530" />
            <path d="M36 44 L26 30" stroke="#8a5530" strokeWidth="10" strokeLinecap="round" />
            <circle cx="24" cy="28" r="10" fill="#8a5530" />
            <ellipse cx="14" cy="31" rx="7" ry="5" fill="#a0683e" />
            <circle cx="8" cy="31" r="3" fill="#3a1f10" />
            <circle cx="22" cy="25" r="1.8" fill="#1a0a05" />
            <g fill="none" stroke="#e8c79a" strokeWidth="3" strokeLinecap="round"><path d="M28 19 L34 4 M31 12 L40 9 M24 19 L20 5 M21 11 L13 8" /></g>
            <path d="M86 46 l8 -4" stroke="#fff" strokeWidth="5" strokeLinecap="round" />
            <path d="M118 56 Q120 86 152 88 L224 88 Q238 88 236 70 L232 40 Q218 50 204 50 L152 50 Q132 50 128 56 Z" fill="#c8102e" stroke="#f5c542" strokeWidth="3" />
            <path d="M112 100 L220 100 Q242 100 240 82" fill="none" stroke="#f5c542" strokeWidth="5" strokeLinecap="round" />
            <path d="M140 88 L140 100 M206 88 L206 100" stroke="#f5c542" strokeWidth="4" />
            <circle cx="222" cy="38" r="17" fill="#8a5530" /><path d="M212 26 q10 -8 20 0" stroke="#f5c542" strokeWidth="3" fill="none" />
            <circle cx="186" cy="40" r="18" fill="#c8102e" />
            <rect x="170" y="44" width="32" height="6" fill="#2a0a0e" />
            <circle cx="180" cy="18" r="10" fill="#f6c9a8" />
            <path d="M170 20 Q172 40 182 42 Q192 38 190 22 Q180 28 170 20 Z" fill="#fff" />
            <path d="M170 14 Q180 0 200 6 L206 14 Q190 10 190 16 Z" fill="#c8102e" />
            <circle cx="208" cy="14" r="5" fill="#fff" />
            <rect x="168" y="12" width="24" height="5" rx="2.5" fill="#fff" />
            <path d="M182 34 Q166 32 160 14" stroke="#c8102e" strokeWidth="9" strokeLinecap="round" fill="none" />
            <path d="M145 -14 L163 -14 L160 16 L148 16 Z" fill="#f2a900" stroke="#fff" strokeWidth="2.5" strokeLinejoin="round" />
            <path d="M150 -8 L151 10" stroke="#fff" strokeWidth="2" opacity=".6" />
            <ellipse cx="154" cy="-16" rx="11" ry="6" fill="#fff" /><circle cx="147" cy="-19" r="4" fill="#fff" /><circle cx="160" cy="-20" r="4" fill="#fff" />
            <circle cx="161" cy="12" r="5.5" fill="#f6c9a8" />
            <rect x="157" y="16" width="10" height="5" rx="2.5" fill="#fff" />
          </symbol>
          <clipPath id="pintClip"><path d="M-10 -30 L10 -30 L8 0 L-8 0 Z" /></clipPath>
        </defs>
      </svg>

      <div className="stage">
        <div className="maps idle" id="maps" ref={R.maps}>
          <div id="world" ref={R.world}>
            {/* static streets: filled once (vector or raster) and never touched again */}
            <svg id="basemap" aria-hidden="true" viewBox={`${X0} ${Y0} ${WD} ${HD}`}><g id="base" ref={R.basemap} /></svg>
            <div id="tiles" ref={R.tiles} aria-hidden="true" />
            {/* moving parts: trail, pins, pub label */}
            <svg id="map" ref={R.map} role="img" aria-label="Street map of the crawl from Southend to Old Leigh" viewBox={`${X0} ${Y0} ${WD} ${HD}`}>
              <Overlay />
              <g id="trail" ref={R.trail}>
                {legs.map((l, i) => <path key={i} d={l.d} fill="none" stroke="var(--red)" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" visibility="hidden" />)}
              </g>
              <Pins onPick={pick} />
              <text id="plabel" className="plabel" ref={R.plabel} />
            </svg>
            <div id="santa" ref={R.santa}>
              <div className="u">
                <svg viewBox="-17 -3.5 34 7" style={{ left: -17, top: -3.5, width: 34, height: 7 }}><ellipse rx="17" ry="3.5" fill="rgba(0,0,0,.25)" /></svg>
                <div className="mbob">
                  <div id="flip" ref={R.flip}>
                    <svg className="spark" viewBox="40 -34 24 20" style={{ left: 40, top: -34, width: 24, height: 20 }} fill="#f5c542">
                      <circle cx="44" cy="-26" r="2.4" /><circle cx="52" cy="-18" r="1.9" /><circle cx="60" cy="-30" r="1.5" />
                    </svg>
                    <svg viewBox="0 -24 250 134" style={{ left: -42, top: -60, width: 84, height: 45 }}><use href="#sleigh" /></svg>
                  </div>
                </div>
              </div>
            </div>
          </div>
          <svg id="over" ref={R.over} aria-hidden="true" preserveAspectRatio="xMidYMid slice">
            <rect x="-3000" y="-3000" width="9000" height="7000" fill="var(--land)" />
            <rect x="-3000" y="1425" width="9000" height="6000" fill="var(--sea)" />
            <image ref={R.overImg} x={OV.x} y={OV.y} width={OV.w} height={OV.h} preserveAspectRatio="none" />
            <use ref={R.overUse} />
            <Overlay />
            <path d={routeD} fill="none" stroke="var(--red)" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
            <Pins done onPick={pick} />
            <g transform={`translate(${fin.tx} ${fin.ty})`}><use href="#sleigh" x="-50" y="-70" width="100" height="54" /></g>
          </svg>
        </div>
        <div className="lights" id="lightsWrap" ref={R.lights} aria-hidden="true">
          <svg id="lights" viewBox="0 0 1000 50" preserveAspectRatio="none">
            <path d="M0 6 Q50 26 100 6 T200 6 T300 6 T400 6 T500 6 T600 6 T700 6 T800 6 T900 6 T1000 6" stroke="#2a0a0e" strokeWidth="2" fill="none" vectorEffect="non-scaling-stroke" />
            {Array.from({ length: 20 }, (_, i) => <ellipse key={i} className="bulb" style={{ animationDelay: `${(i % 4) * -.4}s` }} cx={25 + i * 50} cy={(i % 2 ? 9 : 19) + 8} rx="5" ry="8" fill={LIGHT_COLS[i % 4]} />)}
          </svg>
        </div>
        <div className="intro wait" id="intro" ref={R.intro}>
          <div className="gift" id="gift" ref={R.gift}>
            <div className="glow" ref={R.glow} />
            <svg className="rays" ref={R.rays} viewBox="0 0 200 200" aria-hidden="true">
              <defs>
                <radialGradient id="beam" cx="100" cy="86" r="170" gradientUnits="userSpaceOnUse">
                  <stop offset="0" stopColor="#fffbe6" /><stop offset=".35" stopColor="#ffe27a" stopOpacity=".8" /><stop offset="1" stopColor="#ffd34d" stopOpacity="0" />
                </radialGradient>
              </defs>
              <path d={BEAMS} fill="url(#beam)" />
            </svg>
            <GiftBox ref={R.box} />
            <GiftLid ref={R.lid} />
          </div>
          <div className="conf" id="conf" ref={R.conf} aria-hidden="true">{BITS.map((b, i) => <i key={i} style={{ background: b.c }} />)}</div>
          <div className="flyout" id="flyout" ref={R.fly} aria-hidden="true"><svg viewBox="0 -24 250 134"><use href="#sleigh" /></svg></div>
          <div className="bang" id="bang" ref={R.bang} aria-hidden="true">
            <svg viewBox="0 0 400 260">
              <polygon points={BURST_OUT} fill="#ff7a1a" stroke="#2a0a0e" strokeWidth="7" strokeLinejoin="round" />
              <polygon points={BURST_IN} fill="#f5c542" />
              <g fill="#fff" opacity=".7"><circle cx="118" cy="76" r="7" /><circle cx="100" cy="96" r="3.5" /></g>
            </svg>
            <span ref={R.bangText}>BANG!</span>
          </div>
          <div className="ttl" id="ttl" ref={R.ttl}><h1>Santa Crawl 2026</h1><p className="date">Christmas Eve</p><p>12 pubs, Southend to Old Leigh</p></div>
          <div className="hint" id="hint" ref={R.hint}><b>You&apos;ve got a present</b><span ref={R.hintLine}>Tap fast to open it</span></div>
        </div>
        <div className="peeks" ref={R.peeks} aria-hidden="true"><Peekers /></div>
        {/* the side quest notice: drops in as Santa nears the Aldi marker, like a game's "quest discovered" */}
        <div className="mission" ref={R.quest} role="status">
          <span className="m-face" aria-hidden="true"><Drinker level={4} className="m-lad" viewBox="94 42 60 64" /></span>
          <span className="m-title">Side quest: {quest.n}</span>
          <span className="m-line"><b aria-hidden="true">+&#9829;</b> Lucia will appreciate this</span>
          <span className="m-line">Grab beers for the journey.</span>
        </div>
        <div className="mission police" ref={R.crime} role="status">
          <span className="m-face" aria-hidden="true">
            {/* a British bobby: custodian helmet, moustache, unimpressed */}
            <svg viewBox="0 0 60 60">
              <rect width="60" height="60" fill="#9cc2ff" />
              <path d="M10 60 Q12 46 30 44 Q48 46 50 60 Z" fill="#1b2a4a" />
              <path d="M26 44 L30 52 L34 44 Z" fill="#fff" />
              <circle cx="30" cy="34" r="13" fill="#f6c9a8" />
              <circle cx="17" cy="35" r="3" fill="#f0b894" /><circle cx="43" cy="35" r="3" fill="#f0b894" />
              <path d="M23 31 h4 M33 31 h4" stroke="#2a0a0e" strokeWidth="1.6" strokeLinecap="round" />
              <circle cx="25" cy="34" r="1.6" fill="#2a0a0e" /><circle cx="35" cy="34" r="1.6" fill="#2a0a0e" />
              <path d="M23 40 Q30 36 37 40 Q34 42 30 40.5 Q26 42 23 40 Z" fill="#6b3f1e" />
              <path d="M27 44 h6" stroke="#2a0a0e" strokeWidth="1.4" strokeLinecap="round" />
              <path d="M16 28 Q16 6 30 4 Q44 6 44 28 Z" fill="#1b2a4a" />
              <rect x="13" y="25" width="34" height="5" rx="2" fill="#13203a" />
              <circle cx="30" cy="5" r="2.2" fill="#c9d2e3" />
              <path d="M30 12 l1.6 3.4 3.7.4 -2.8 2.5 .8 3.6 -3.3 -1.9 -3.3 1.9 .8 -3.6 -2.8 -2.5 3.7 -.4 Z" fill="#c9d2e3" />
              <path d="M17 30 Q18 44 30 46 Q42 44 43 30" fill="none" stroke="#13203a" strokeWidth="1.4" />
            </svg>
          </span>
          <span className="m-title">Crime reported!</span>
          <span className="m-line"><b aria-hidden="true">&#9733;&#9733;&#9733;&#9733;</b> Wanted level raised</span>
          <span className="m-line">The police have been called.</span>
        </div>
        {/* the ending: dims the route, with the nice-list picture in the middle */}
        <div className="ending" ref={R.ending}>
          {/* the picture sits in the middle of the screen; Santa's warning floats just above it, pointing down at him */}
          <div className="pic">
            <div className="shot">
              <section className="rules" aria-label="Santa says">
                <p className="lead">Ho ho ho! You&apos;ll land on my naughty list for&hellip;</p>
                <ul>
                  <li>No costume</li>
                  <li>Pissing on pubs <em className="cough">*cough cough, Louie*</em></li>
                </ul>
              </section>
              <NiceList />
            </div>
          </div>
        </div>
        {/* the map's licence credit sits above the ending's dimming, so it always stays readable */}
        <a className="osm" ref={R.osm} href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors</a>
        <canvas id="snow" ref={R.snow} aria-hidden="true" />
        <div className="hud" id="hud" ref={R.hud}>
          <span className="chip brand">Santa Crawl 2026</span>
          {/* game-style status, top right: wanted level, status icons, and money left */}
          <div className="gta">
            <div className="wanted" ref={R.wanted} role="img" aria-label="Wanted level">
              {[0, 1, 2, 3, 4].map(i => <svg key={i} viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5l2.9 6.2 6.8.8-5 4.6 1.4 6.7L12 17.4l-6.1 3.4 1.4-6.7-5-4.6 6.8-.8Z" /></svg>)}
            </div>
            <div className="badges" ref={R.badges} aria-hidden="true">
              <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="11" /><g fill="#fff"><circle cx="9.5" cy="9" r="2.8" /><path d="M4.5 18c0-3 2.2-5 5-5s5 2 5 5Z" /><circle cx="15" cy="8" r="2.5" opacity=".85" /><path d="M15.5 12.2c2.4.1 4.3 2 4.3 4.6h-4.2c0-1.8-.7-3.4-2-4.3.6-.2 1.2-.3 1.9-.3Z" opacity=".85" /></g></svg>
              <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="11" /><path d="M10.2 8.6a1.9 1.9 0 1 1 2.6 1.8c-.5.2-.8.6-.8 1.1v.6M12 12.1 5 16.4c-.6.4-.3 1.3.4 1.3h13.2c.7 0 1-.9.4-1.3L12 12.1" fill="none" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
              <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="11" /><g fill="#fff"><circle cx="12" cy="8.6" r="3.4" /><path d="M5.8 18.4c0-3.6 2.8-6.2 6.2-6.2s6.2 2.6 6.2 6.2Z" /></g></svg>
            </div>
            <div className="cash">
              <span ref={R.cash}>£200</span>
              <svg viewBox="0 0 40 40" aria-hidden="true">
                <circle cx="20" cy="20" r="18" fill="#1a1a1a" />
                <circle cx="20" cy="20" r="15" fill="none" stroke="#333" strokeWidth="3.4" />
                <circle ref={R.cashRing} cx="20" cy="20" r="15" fill="none" stroke="#5fd068" strokeWidth="3.4" strokeLinecap="round" transform="rotate(-90 20 20)" strokeDasharray="94.2 94.2" />
                <rect x="12" y="14" width="16" height="12" rx="2.5" fill="#5fd068" /><rect x="22" y="18" width="7" height="5" rx="1.5" fill="#1a1a1a" /><circle cx="24.5" cy="20.5" r="1" fill="#5fd068" />
              </svg>
            </div>
          </div>
          <span className="chip" id="now" ref={R.now} hidden />
          <button className="chip" type="button" id="mute" ref={R.mute} aria-pressed="false">Mute</button>
          <button className="chip" type="button" id="pause" ref={R.pause} aria-pressed="false">Pause</button>
          <button className="chip" type="button" id="toggle" ref={R.toggle}>Whole route</button>
        </div>
        <button className="pull off" type="button" ref={R.pull} aria-label="Open the present (tap it again and again)" />
        <button className="welcome" type="button" ref={R.welcome} aria-label="Santa says: I have a present for you! Tap here to see it">
          <NorthPole />
          <span className="bubble" aria-hidden="true">
            <span className="say">I have a present for you!</span>
            <span className="see">Tap here to see</span>
          </span>
        </button>
      </div>

      <Deck api={deck} />

      {/* the letter: a postcard from Santa, once his scene has faded */}
      <section className="final" ref={R.final} aria-label="A postcard from Santa">
        <div className="postcard">
          <span className="airmail" aria-hidden="true">Air Mail · Par Avion</span>
          <div className="paper">
            <div className="msg">
              <p className="dear">Dear you,</p>
              <h2>See you there</h2>
              <p className="when">Christmas Eve, Thursday 24 December</p>
              <p className="route">12 pubs, Southend to Old Leigh</p>
              <p className="sign">Love, Santa x</p>
            </div>
            <div className="addr">
              <div className="stamp" aria-hidden="true">
                <svg viewBox="0 0 40 48"><path d="M20 5 L31 22 L26 22 L34 34 L6 34 L14 22 L9 22 Z" fill="#17643a" /><path d="M20 5 L24 11 Q20 13 16 11 Z" fill="#fff" /><rect x="17" y="34" width="6" height="6" fill="#7a3b1e" /><circle cx="20" cy="4" r="2.6" fill="#f5c542" /><circle cx="16" cy="25" r="1.6" fill="#f5c542" /><circle cx="24" cy="29" r="1.6" fill="#fff" /></svg>
                <span>1st</span>
              </div>
              <div className="postmark" aria-hidden="true"><span>NORTH POLE</span><span>24 DEC 2026</span></div>
              <p className="pc" aria-hidden="true">POST CARD</p>
              <ul className="to">
                <li><b>To:</b> You</li>
                <li>c/o {stops[0].n}</li>
                <li>Southend-on-Sea</li>
                <li>Essex</li>
              </ul>
            </div>
            <svg className="holly" viewBox="0 0 70 50" aria-hidden="true">
              <path d="M34 30 C24 18 10 22 6 14 C14 16 18 10 22 6 C24 16 34 16 34 30 Z" fill="#17643a" />
              <path d="M36 30 C46 18 60 22 64 14 C56 16 52 10 48 6 C46 16 36 16 36 30 Z" fill="#1f8a50" />
              <path d="M34 28 C26 22 18 22 14 16 M36 28 C44 22 52 22 56 16" stroke="#0e4a29" strokeWidth="1.2" fill="none" />
              <circle cx="31" cy="33" r="5" fill="#c8102e" /><circle cx="39" cy="33" r="5" fill="#c8102e" /><circle cx="35" cy="40" r="5" fill="#c8102e" />
              <circle cx="29.5" cy="31.5" r="1.4" fill="#fff" opacity=".7" /><circle cx="37.5" cy="31.5" r="1.4" fill="#fff" opacity=".7" />
            </svg>
            <div className="links">
              <a className="chat" href={WHATSAPP_INVITE} target="_blank" rel="noopener noreferrer">
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3C7 3 3 6.6 3 11c0 2.2 1 4.2 2.7 5.6L5 21l4.2-2.2c.9.2 1.8.3 2.8.3 5 0 9-3.6 9-8s-4-8-9-8Z" fill="currentColor" /><circle cx="8.5" cy="11" r="1.2" fill="#25d366" /><circle cx="12" cy="11" r="1.2" fill="#25d366" /><circle cx="15.5" cy="11" r="1.2" fill="#25d366" /></svg>
                Join the chat
              </a>
              <a className="buy" href="https://www.amazon.co.uk/dp/B07KMDRGMY" target="_blank" rel="noopener noreferrer" aria-label="Buy a Santa costume">
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.5 3 3 6l2.2 4.4L7 9.6V21h10V9.6l1.8.8L21 6l-5.5-3c-.6 1.6-1.9 2.6-3.5 2.6S9.1 4.6 8.5 3Z" fill="currentColor" /></svg>
                Santa costume
              </a>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
