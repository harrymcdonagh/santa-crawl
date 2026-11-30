# Port and performance notes

The site is now a Next.js (App Router) app. It looks and behaves the same as `reference/index.html`: `scripts/compare.mjs` screenshots both at 12 scroll points, and they match to within about 1% of pixels. The remaining difference is CSS animations (the fairy lights, Santa's bob) paused at different moments.

## How it's built

| File | What it is |
|---|---|
| `components/Stage.tsx` | The single `'use client'` component: the fixed stage, the spacers and the frame loop. |
| `components/Drinker.tsx` | The drinker as one component, `<Drinker level={0..11} />`. It's a port of `scripts/guygen.py` and is checked node-for-node against all 12 cards in the reference. |
| `components/ElfHandoff.tsx` | The elf, arm, pint and hand shared by every card. |
| `lib/crawl.ts` | Route geometry, the pub list, map constants and the overview framing. |
| `data/` | The OSM sources plus `mapbase.svg` and `route.json`. `route.json` is imported at build time. |
| `public/map/` | `base.svg` (the vector streets), `t/*.webp` (40 raster tiles) and `overview.webp`. All are made by `npm run map:raster`. |
| `scripts/perf.mjs` | The profiler used for the numbers below. |
| `scripts/compare.mjs` | The visual diff against the reference. |

## What changed for speed

**Frame loop**
- One passive scroll listener only marks the frame as dirty.
- One `requestAnimationFrame` loop renders the frame and also steps the snow, which used to run its own second loop.
- Every DOM write goes through a write-if-changed cache. Most properties don't change on most frames, and an unchanged write can still cost a style recalc.
- React renders the markup once. The pub card is the only thing it re-renders, and that happens at most once per pub, at idle time (see below).

**No layout reads in the loop**
- The reference read `offsetHeight` and `getBoundingClientRect()` on every frame. Slot offsets, heights, intro height, outro top and the viewport size are now measured on `resize` only.
- The top-bar text used to be rewritten every frame, which forced a layout. It's now written only when it changes.

**Map layers**
- `#basemap` (or the raster tiles) is filled once and never touched again.
- The camera moves only by `translate3d` on `#world`, with no `viewBox` changes.

**Santa is his own composited layer**
- He used to be inside `#map`, so every move and every bob repainted that part of the map and re-rasterised the streets underneath.
- He's now an HTML layer moved with a transform. The bob and sparkle are CSS animations that run on the compositor.

**The red trail is split into the 11 legs between pubs**
- Changing `stroke-dasharray` invalidates a path's whole bounding box. One path for the whole route meant a repaint the size of the whole route every frame.
- Now only the leg Santa is on changes. Legs ahead are hidden, so a zero-length dash doesn't draw a round cap at each pub.

**One card on screen, double-buffered**
- There are two `<article>`s; one is shown and the other is `display:none`.
- The next pub's card is rendered into the hidden one at idle time. Reaching a pub just flips which one is shown.
- The first version swapped content with a synchronous React render inside the frame, which cost about 14 ms at 4x.

**Paused when idle**
- The cards that aren't on screen don't exist (or are `display:none`), so their animations don't run.
- Confetti is only written while it's flying.
- The intro and the fairy lights get `display:none` once they're scrolled past.
- Map animations are paused while the map is invisible.
- The snow stops while the tab is hidden and runs fewer flakes on phones (width/22 rather than width/14). It's also now time-based, so 120 Hz phones don't get double-speed snow.

**Overview**
- It's laid out once at idle time while still invisible. Showing it mid-scroll used to cost a 27 ms layout (vector) or a 15 ms forced layout (raster).
- On phones its street picture, `overview.webp` (181 KB), is fetched only from pub 10 onwards, or when "Whole route" is pressed.

**Smaller fixes**
- The `background-attachment: fixed` gradient on `<body>` (which repaints on scroll in many browsers) moved to the fixed stage. It looks the same.
- `will-change` is only on things that move: the cracker halves, bang, title, flyout, confetti pieces, card, `#world`, Santa and the overview fade.

**Loading**
- `next/font` loads Shrikhand and DM Sans with `display: swap`.
- The HTML is 42 KB (8 KB gzipped), down from 259 KB (84 KB gzipped). The street map and the 12 drinkers are no longer inlined.
- The map is fetched after hydration, because it's invisible until the end of the intro anyway.

### Raster vs. SVG street map

On a throttled phone the raster tiles win clearly, so phones (screens 700 px wide or less) get the tiles and wider screens keep the vector SVG. The tiles are 512 CSS px squares at 2x the phone map scale: 40 WebP files, about 1.3 MB in total, loaded nearest-first from the first pub. The moving layer (trail, pins, labels, Santa) is still vector on top, so it stays sharp. Add `?map=svg` or `?map=raster` to the URL to force either mode.

## Numbers

Measured in Chrome 158 with a 412×915 viewport at DPR 2.625 (mobile emulation) and 4x CPU slowdown, the same throttle as the DevTools Performance panel. Each run is a steady wheel scroll from top to bottom (13,085 px in about 10 s) with a full trace recorded. Figures are the median of 3 runs.

The test monitor refreshes at about 155 Hz, so rAF cadence is measured against that. The figure to watch is main-thread time per frame against a 16.7 ms budget.

| | Before (reference) | After, vector map | After, raster map (shipped on phones) |
|---|---|---|---|
| Main-thread frame time, p50 / p95 | 7.9 / 10.7 ms | 5.0 / 9.0 ms | **5.0 / 8.3 ms** |
| Worst main-thread frame | 16.7 ms | 15.7 ms | **14.6 ms** |
| Frames over 16 ms | 1 | 0 | **0** |
| Long tasks (over 50 ms) during scroll | 0 | 0 | **0** |
| rAF interval, p50 / p95 | 12.9 / 38.7 ms | 6.5 / 19.3 ms | **6.5 / 13.0 ms** |
| Gaps between frames over 20 ms | 127 | 15 | **4** |
| Frames rendered during the scroll | 659 | 1009 | **1134** |
| GPU raster time | 1844 ms | 769 ms | **159 ms** |
| Checkerboarded frames | 0 | 0 | 0 |

The main win is frame cadence: the reference managed half the frames with three times the p95 gap. Its frames weren't individually huge on the main thread, but each one re-rasterised streets on the GPU, behind the trail, pins and Santa.

**Still there (both before and after):** a few one-off GPU stalls the first time a layer is drawn.
- The big Shrikhand title at the bang: 110–120 ms. Glyphs that large are drawn as paths.
- A card's first draw: about 35 ms.
- The overview's first draw at the end: about 65 ms.

These happen in the GPU process, which DevTools' CPU throttle doesn't slow down, so a real phone will vary. They aren't main-thread work. Avoiding them would mean pre-drawing invisible layers, which costs GPU time on every frame instead.

## Running it again

```
npm run build && npm start             # on Windows, run from the folder's real path casing (see README)
npm run perf -- http://localhost:3000/ after-raster
npm run perf -- "file:///<full path>/reference/index.html" before
node scripts/compare.mjs http://localhost:3000/          # add --desktop for 1366x800
```
