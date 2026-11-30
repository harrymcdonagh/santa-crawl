# Santa Crawl 2026

The invite site for the Christmas Eve pub crawl: Thursday 24 December, from The Last Post in Southend to The Crooked Billet in Old Leigh.

It plays like a short film. Santa says he has a present for you; tap to see it, then tap the present again and again until it bursts open, the title pops out, and then a full-screen street map appears. Santa (pint in hand) flies the route over the map, and a card at the bottom shows each pub. On every card, a lad in a Santa suit gets handed a pint, drinks it between pubs, and gets steadily drunker and scruffier.

## What's here

```
app/                   Next.js App Router: layout (fonts, metadata), the page, global CSS
components/Stage.tsx   The whole show: one client component, one clock, one rAF loop
components/Drinker.tsx The drinker at each pub (drunk level 0 to 11); ElfHandoff.tsx is the shared pint hand-off
lib/crawl.ts           Pubs, Santa's route and map geometry
data/roads.json        OpenStreetMap roads and paths (Overpass API export)
data/land.json         OpenStreetMap coastline, parks, woods, beach, mud flats and the pier
data/mapbase.svg       The street map drawn from the two files above (generated)
data/route.json        Santa's route along real streets, plus the pub positions (generated)
public/map/            The street map as served: base.svg, phone raster tiles t/*.webp, overview.webp (generated)
reference/index.html   The original single-file site, kept as the visual reference
scripts/build_map.py   Turns the OSM data into mapbase.svg and route.json
scripts/raster-map.mjs Renders mapbase.svg into public/map/ with Chrome (npm run map:raster)
scripts/guygen.py      The original drinker generator (now ported to components/Drinker.tsx)
scripts/perf.mjs       Scroll profiler (4x CPU, phone viewport); scripts/compare.mjs diffs against the reference
PERFORMANCE.md         What the port changed for speed, with before and after numbers
```

Run it with `npm install` and then `npm run dev`. For production, run `npm run build` and then `npm start`.

To regenerate the map, run `pip install shapely networkx`, then `python scripts/build_map.py`, then `npm run map:raster`. The last step needs a local Chrome; set `CHROME_PATH` if it can't find one. Its output in `public/map/` is committed, so Vercel never has to run it.

On Windows, run `next build` from the folder's real casing (`D:\Projects\santa-crawl`). Opening it as `D:\projects\SANTA-CRAWL` makes the bundler load React twice, and the build fails with "Cannot read properties of null (reading 'useContext')".

## How the page works

- **Coordinates:** the map uses a flat projection. `x = (lon - 0.636) * 26176.5`, `y = (51.552 - lat) * 42071.4`, where 1 unit is about 2.6 m.
- **Timeline:** nothing scrolls. Santa's welcome ("I have a present for you!") waits for a tap, which is also what lets the browser start the music. Then the present waits for 8 quick taps, and a fixed stage plays a timed show; the timings are at the top of `components/Stage.tsx`.
  - **Intro (4 s):** progress `P` from 0 to 1 drives the present's straining lid (set by the taps), the bang, the title and the fall to the map.
  - **Pubs (3.5 s each):** for each of the 12 pubs, its own progress `u` from 0 to 1 drives everything:
    - card rises in (first pub only; after that the card stays up and its number, name and drinker change): `u` 0 to 0.08
    - mini Santa pops up and hands over the pint: `u` 0.06 to 0.35
    - he drinks while the sleigh flies to the next pub: `u` 0.45 to 0.92
    - card drops away (after the last pub): `u` 0.93 to 1
  - **End (2.5 s):** progress `O` fades in the whole-route overview, dims it, and shows Santa writing "You" onto the nice list (`components/NiceList.tsx`) under his naughty-list warning, above the "See you there" card with the group-chat and costume links. Paste the WhatsApp invite link into `WHATSAPP_INVITE` at the top of `components/Stage.tsx`.
  - **Controls:** the Pause button stops and restarts the show (and replays it at the end), and clicking a pin plays from that pub.
- **Performance:** the street map is a big SVG drawn once at a fixed pixel size and moved with `translate3d`. Don't animate its `viewBox`, because that repaints every street on every frame. The streets (`#basemap`) and the moving parts (`#map`: route, pins, Santa) are two separate SVGs stacked in the same container. Keep them apart, because changing anything inside the streets SVG makes the browser re-record every street.

## Performance rules (see PERFORMANCE.md)

- **One loop:** one rAF loop advances the show clock, renders the frame and steps the snow. Per-frame values go straight to the DOM through refs, never into React state.
- **No layout reads in the loop:** offsets and sizes are measured on resize only.
- **Map:** phones get pre-rendered WebP tiles of the streets, and wider screens get the vector SVG. The street layer is never modified after it's filled, the camera only translates `#world`, and Santa is a separate composited layer above it.
- **Paused when idle:** one pub card is shown at a time (double-buffered), the intro and fairy lights are removed once they're over, and the snow stops in hidden tabs.

## Deploying

The project deploys to Vercel as a standard Next.js app with no settings to change: run `vercel` from this folder, or import the Git repo in the Vercel dashboard.

## Credits

Map data © OpenStreetMap contributors, available under the Open Database Licence (https://www.openstreetmap.org/copyright). The site has to keep showing that credit.

Opening hours were checked against Google listings in November 2026. Christmas Eve hours and last trains can differ, so check them nearer the day.
