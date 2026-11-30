# Santa Crawl 2026

The invite site for the Christmas Eve pub crawl: Thursday 24 December, from The Last Post in Southend to The Crooked Billet in Old Leigh.

It's one continuous scroll. You pull a Christmas cracker, the title pops out, and then a full-screen street map appears. Santa (pint in hand) flies the route over the map, and a card at the bottom shows each pub. On every card, a lad in a Santa suit gets handed a pint, drinks it between pubs, and gets steadily drunker and scruffier.

## What's here

```
reference/index.html   The working site as one self-contained HTML file. Open it in a browser.
data/roads.json        OpenStreetMap roads and paths (Overpass API export)
data/land.json         OpenStreetMap coastline, parks, woods, beach, mud flats and the pier
data/mapbase.svg       The street map drawn from the two files above (generated)
data/route.json        Santa's route along real streets, plus the pub positions (generated)
scripts/build_map.py   Turns the OSM data into mapbase.svg and route.json
scripts/guygen.py      Draws the drinker at each of the 12 pubs (drunk level 0 to 11)
```

To regenerate the map, run `pip install shapely networkx` and then `python scripts/build_map.py`.

## How the page works

- **Coordinates:** the map uses a flat projection. `x = (lon - 0.636) * 26176.5`, `y = (51.552 - lat) * 42071.4`, where 1 unit is about 2.6 m.
- **Scroll timeline:** the page is a tall stack of invisible spacers over a fixed stage.
  - **Intro:** `introspace` is 340vh, and its scroll progress `P` from 0 to 1 drives the cracker, the bang, the title and the fall.
  - **Pubs:** there are 12 `.slot` spacers, one per pub. Inside a slot, its own progress `u` from 0 to 1 drives everything:
    - card rises in: `u` 0 to 0.08
    - mini Santa pops up and hands over the pint: `u` 0.06 to 0.35
    - he drinks while the sleigh flies to the next pub: `u` 0.45 to 0.92
    - card drops away: `u` 0.93 to 1
  - **End:** `outro` progress `O` fades in the whole-route overview and the final card.
- **Performance:** the street map is a big SVG drawn once at a fixed pixel size and moved with `translate3d`. Don't animate its `viewBox`, because that repaints every street on every frame. The streets (`#basemap`) and the moving parts (`#map`: route, pins, Santa) are two separate SVGs stacked in the same container. Keep them apart, because changing anything inside the streets SVG makes the browser re-record every street.

## Moving it to Next.js

- **One client component:** put the stage in a single client component (`'use client'`). The scroll handler and `requestAnimationFrame` loop sit happily in a `useEffect`.
- **Map files:** keep `mapbase.svg` and `route.json` as static imports, or put them in `public/`. Inline the SVG, though, because the route, pins and Santa sit inside it.
- **Data:** the pubs, times and areas can become one array that renders both the cards and the map pins.
- **Deploying:** `npx create-next-app@latest`, push to GitHub, then import the repo on Vercel.

## Credits

Map data © OpenStreetMap contributors, available under the Open Database Licence (https://www.openstreetmap.org/copyright). The site has to keep showing that credit.

Opening hours were checked against Google listings in November 2026. Christmas Eve hours and last trains can differ, so check them nearer the day.
