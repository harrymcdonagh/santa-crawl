// The crawl: pubs, Santa's route and the map's fixed geometry. Pure data and maths, shared by server and client.
import RT from '@/data/route.json';

type Pt = [number, number];

/** viewBox of the street map, in map units (1 unit is about 2.6 m): wide enough that big screens never see its edge */
export const X0 = -900, Y0 = -400, WD = 4200, HD = 2000;
/** CSS px per map unit; phones get a slightly wider view */
export const S0_PHONE = 1.35, S0_DESK = 1.6;
export const PHONE_MAX = 700;

/** Raster street map (scripts/raster-map.mjs): tiles cut from the phone-scale map at 2x */
export const TILE = 512; // CSS px per tile edge at S0_PHONE
/** the tiles cover a smaller box than the vector map (phones never get near its edges) */
export const TILE_X0 = -400, TILE_Y0 = -300;
export const TILE_W = 3000 * S0_PHONE, TILE_H = 1700 * S0_PHONE; // 4050 x 2295
export const TILE_COLS = Math.ceil(TILE_W / TILE), TILE_ROWS = Math.ceil(TILE_H / TILE);
/** the overview picture covers all the street map's content (map units); plain land and sea rects fill beyond it */
export const OV = { x: -1660, y: -620, w: 5460, h: 2560, scale: 0.55 };

/** label nudges so neighbouring pins don't overlap (index -> dx, dy) */
const OFF: Record<number, Pt> = { 8: [12, 24], 9: [-12, 27], 10: [0, 25], 11: [-6, 23] };

export const wp = RT.wp as Pt[];
export const stopAt = RT.stopAt;
export const stops = (RT.stops as [string, number, number][]).map(([n, x, y], i) => {
  const o = OFF[i] || [0, 0];
  return { n, tx: x, ty: y, x: x + o[0], y: y + o[1] };
});

export const cum = [0];
for (let i = 1; i < wp.length; i++) cum.push(cum[i - 1] + Math.hypot(wp[i][0] - wp[i - 1][0], wp[i][1] - wp[i - 1][1]));
export const TOT = cum[cum.length - 1];

export const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const ss = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** point on the route at distance L */
export const atLen = (L: number): Pt => {
  let i = 1; while (i < wp.length - 1 && cum[i] < L) i++;
  const a = wp[i - 1], b = wp[i], seg = cum[i] - cum[i - 1] || 1, t = clamp((L - cum[i - 1]) / seg);
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
};

/** distance along the route for a fractional pub index f (0 = first pub, 11 = last) */
export const lenAt = (f: number) => {
  f = clamp(f, 0, 11);
  const i = Math.min(10, Math.floor(f)), fr = f - i;
  return cum[stopAt[i]] + (cum[stopAt[i + 1]] - cum[stopAt[i]]) * fr;
};

/** where a point sits along the route (distance from the start), by its nearest spot on the line */
const lenOf = (x: number, y: number) => {
  let best = Infinity, at = 0;
  for (let i = 1; i < wp.length; i++) {
    const [ax, ay] = wp[i - 1], [bx, by] = wp[i], vx = bx - ax, vy = by - ay, L2 = vx * vx + vy * vy || 1;
    const t = clamp(((x - ax) * vx + (y - ay) * vy) / L2), d = Math.hypot(ax + vx * t - x, ay + vy * t - y);
    if (d < best) { best = d; at = cum[i - 1] + Math.sqrt(L2) * t; }
  }
  return at;
};

/** the unofficial side quest: Aldi on London Road, between pub 5 and Chalkwell Avenue. Santa flies past without stopping. */
export const quest = { n: 'Aldi', x: 1180, y: 268.6, len: lenOf(1180, 268.6) };

export const pd = (arr: Pt[]) => arr.map((p, i) => (i ? 'L' : 'M') + p[0] + ' ' + p[1]).join('');
export const routeD = pd(wp);

/** the route cut into the 11 legs between pubs, so drawing the trail only repaints the leg Santa is on */
export const legs = stopAt.slice(0, -1).map((a, i) => ({
  d: pd(wp.slice(a, stopAt[i + 1] + 1)),
  start: cum[a],
  len: cum[stopAt[i + 1]] - cum[a],
}));

/** map labels drawn above the streets (in the moving layer, so they stay sharp) */
export const labels: { t: string; x: number; y: number; c: 'area' | 'sealbl'; a?: 'start' }[] = [
  { t: 'Southend', x: 2080, y: 400, c: 'area' }, { t: 'Westcliff', x: 1620, y: 470, c: 'area' },
  { t: 'Chalkwell', x: 1050, y: 560, c: 'area' }, { t: 'Leigh-on-Sea', x: 560, y: 250, c: 'area' },
  { t: 'Old Leigh', x: 370, y: 585, c: 'sealbl' }, { t: 'Thames Estuary', x: 1300, y: 1000, c: 'sealbl' },
  { t: 'Two Tree Island', x: 60, y: 640, c: 'sealbl' }, { t: 'The Pier', x: 2186, y: 940, c: 'sealbl', a: 'start' },
];

/** overview framing: the whole route, a little above centre */
export const overViewBox = (W: number, H: number) => {
  const bx0 = 180, by0 = 190, bx1 = 2170, by1 = 830, bw = bx1 - bx0, bh = by1 - by0;
  const ws = Math.min(W / bw, H * .62 / bh), vw = W / ws, vh = H / ws;
  return `${(bx0 + bw / 2 - vw / 2).toFixed(0)} ${(by0 + bh / 2 - vh * .34).toFixed(0)} ${vw.toFixed(0)} ${vh.toFixed(0)}`;
};
