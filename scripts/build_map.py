import json, math
from pathlib import Path
DATA = Path(__file__).resolve().parent.parent / 'data'
import networkx as nx
from shapely.geometry import LineString, Polygon, box, Point
from shapely.ops import linemerge, unary_union, polygonize

K, KY = 26176.5, 42071.4
def X(lon): return (lon - .636) * K
def Y(lat): return (51.552 - lat) * KY
def P(lon, lat): return (X(lon), Y(lat))

roads = json.load(open(DATA / 'roads.json'))['elements']
land = json.load(open(DATA / 'land.json'))['elements']

def fmt(coords):
    out = []
    px = py = None
    for i, (x, y) in enumerate(coords):
        xi, yi = round(x), round(y)
        if i == 0:
            out.append(f'M{xi} {yi}')
        else:
            dx, dy = xi - px, yi - py
            if dx == 0 and dy == 0: continue
            out.append(f'l{dx} {dy}')
        px, py = xi, yi
    return ''.join(out) if len(out) > 1 else ''

def simp(coords, tol=0.8):
    if len(coords) < 3: return coords
    return list(LineString(coords).simplify(tol).coords)

# ---------- sea ----------
WB = box(X(.600), Y(51.562), X(.760), Y(51.518))  # world box (projected)
coast_ll = [LineString([(g['lon'], g['lat']) for g in e['geometry']]) for e in land if e['tags'].get('natural') == 'coastline']
merged = linemerge(coast_ll)
lines_ll = list(merged.geoms) if merged.geom_type == 'MultiLineString' else [merged]
coast_p = [LineString([P(*c) for c in l.coords]) for l in lines_ll]
clipped = [l.intersection(WB) for l in coast_p]
parts = unary_union([WB.boundary] + clipped)
polys = list(polygonize(parts))
segs = []
for l in coast_p:
    c = list(l.coords)
    for a, b in zip(c, c[1:]): segs.append((a, b))
def side(pt):
    best, bd = None, 1e18
    for a, b in segs:
        ax, ay = a; bx, by = b
        vx, vy = bx - ax, by - ay
        L2 = vx * vx + vy * vy or 1
        t = max(0, min(1, ((pt[0] - ax) * vx + (pt[1] - ay) * vy) / L2))
        d = (ax + vx * t - pt[0]) ** 2 + (ay + vy * t - pt[1]) ** 2
        if d < bd: bd, best = d, (a, b)
    (ax, ay), (bx, by) = best
    # projected y is flipped, so OSM's "land on the left" becomes land on the right here
    cr = (bx - ax) * (pt[1] - ay) - (by - ay) * (pt[0] - ax)
    return 'sea' if cr > 0 else 'land'
sea = [p for p in polys if side(p.representative_point().coords[0]) == 'sea']
sea_d = ''
for p in sea:
    p = p.simplify(1.0)
    sea_d += fmt(list(p.exterior.coords)) + 'z'
    for r in p.interiors: sea_d += fmt(list(r.coords)) + 'z'
coast_d = ''.join(fmt(simp(list(l.coords), 1.0)) for l in coast_p)

# ---------- areas ----------
cls = {}
def addp(k, d): cls.setdefault(k, []).append(d)
for e in land:
    t = e['tags']; g = e.get('geometry')
    if not g: continue
    c = [P(q['lon'], q['lat']) for q in g]
    closed = len(c) > 3 and abs(c[0][0] - c[-1][0]) < .01 and abs(c[0][1] - c[-1][1]) < .01
    n, le, lu, mm = t.get('natural'), t.get('leisure'), t.get('landuse'), t.get('man_made')
    if mm in ('pier', 'breakwater'):
        if closed: addp('pierA', fmt(simp(c, .5)) + 'z')
        else: addp('pierL', fmt(simp(c, .5)))
        continue
    if not closed: continue
    k = None
    if n in ('wood', 'scrub') or lu == 'forest': k = 'wood'
    elif n == 'water': k = 'water'
    elif n in ('beach', 'sand'): k = 'beach'
    elif n in ('wetland', 'mud'): k = 'wet'
    elif le == 'pitch': k = 'pitch'
    elif le in ('park', 'garden', 'recreation_ground', 'golf_course', 'nature_reserve') or lu in ('grass', 'recreation_ground', 'village_green', 'meadow', 'cemetery', 'allotments'): k = 'park'
    if k: addp(k, fmt(simp(c, .8)) + 'z')

# ---------- roads ----------
RC = {'trunk': 'major', 'trunk_link': 'major', 'primary': 'major', 'primary_link': 'major',
      'secondary': 'mid', 'secondary_link': 'mid', 'tertiary': 'mid', 'tertiary_link': 'mid',
      'residential': 'minor', 'unclassified': 'minor', 'living_street': 'minor',
      'pedestrian': 'ped', 'service': 'svc',
      'footway': 'foot', 'path': 'foot', 'steps': 'foot', 'cycleway': 'foot', 'track': 'foot'}
rd = {}
named = {}
G = nx.Graph()
def nid(lon, lat): return (round(lon, 7), round(lat, 7))
for e in roads:
    t = e['tags']; c = RC.get(t.get('highway'))
    if not c or not e.get('geometry'): continue
    pts = [P(q['lon'], q['lat']) for q in e['geometry']]
    rd.setdefault(c, []).append(fmt(simp(pts, .6)))
    nm = t.get('name')
    if nm and c in ('major', 'mid', 'minor', 'ped'):
        L = LineString(pts).length
        if L > named.get(nm, (0,))[0]: named[nm] = (L, pts, c)
    if c in ('svc',) : continue
    g = e['geometry']
    for a, b in zip(g, g[1:]):
        na, nb = nid(a['lon'], a['lat']), nid(b['lon'], b['lat'])
        pa, pb = P(*na), P(*nb)
        w = math.dist(pa, pb)
        if c == 'foot': w *= 1.15
        G.add_edge(na, nb, w=w, cls=c)

# ---------- route ----------
stops = [('The Last Post', .71295, 51.53651), ('The Alex', .71095, 51.53498), ('The Hamlet Court', .69350, 51.53862),
         ('The Craftsman', .69482, 51.54047), ('The Trading Room', .68809, 51.54486), ('The Broker', .66201, 51.54302),
         ('Mariners Court', .66012, 51.54176), ('The Broadway', .65548, 51.54141), ('The Mayflower', .65161, 51.53982),
         ('Ye Olde Smack', .65127, 51.53981), ('The Peterboat', .64928, 51.54040), ('The Crooked Billet', .64819, 51.54079)]
nodes = list(G.nodes)
NP = {n: P(*n) for n in nodes}
def snap(lon, lat):
    p = P(lon, lat)
    return min(nodes, key=lambda n: (NP[n][0] - p[0]) ** 2 + (NP[n][1] - p[1]) ** 2)
def path(a, b, allowed=None):
    H = G if not allowed else G.edge_subgraph([(u, v) for u, v, d in G.edges(data=True) if d['cls'] in allowed])
    return nx.shortest_path(H, a, b, weight='w')
sn = [snap(lo, la) for _, lo, la in stops]
majorNodes = {n for u, v, d in G.edges(data=True) if d['cls'] == 'major' for n in (u, v)}
def snapM(lon, lat):
    p = P(lon, lat)
    return min(majorNodes, key=lambda n: (NP[n][0] - p[0]) ** 2 + (NP[n][1] - p[1]) ** 2)
busA = snapM(.6875, 51.5451)
busB = snapM(.6735, 51.5467)
wp = []          # projected waypoints
stopAt = []
busIdx = [0, 0]
def push(seq):
    for n in seq:
        p = NP[n]
        if wp and math.dist(wp[-1], p) < .01: continue
        wp.append(p)
for i, (nm, lo, la) in enumerate(stops):
    if i == 0:
        wp.append(P(lo, la)); push([sn[0]]); stopAt.append(0); continue
    if i == 5:
        push(path(sn[4], busA)); busIdx[0] = len(wp) - 1
        push(path(busA, busB, {'major'})); busIdx[1] = len(wp) - 1
        push(path(busB, sn[5]))
    else:
        push(path(sn[i - 1], sn[i]))
    wp.append(P(lo, la)); stopAt.append(len(wp) - 1)
    push([sn[i]])
# simplify the walk a touch but keep stop indices: simplify each leg separately
out, outStop = [], []
idx = sorted(set(stopAt + busIdx))
legs = list(zip(idx, idx[1:]))
newIndex = {idx[0]: 0}
out.append(wp[0])
for a, b in legs:
    seg = simp(wp[a:b + 1], .8)
    out.extend(seg[1:])
    newIndex[b] = len(out) - 1
stopAt2 = [newIndex[s] for s in stopAt]
bus2 = [newIndex[busIdx[0]], newIndex[busIdx[1]]]

# ---------- labels along roads ----------
want = ['London Road', 'Leigh Road', 'Broadway', 'Broadway West', 'Hamlet Court Road', 'High Street', 'Western Esplanade',
        'Chalkwell Esplanade', 'Elm Road', 'Leigh Hill', 'Church Hill', 'Clifftown Road', 'Alexandra Street', 'Victoria Avenue',
        'Southchurch Road', 'Station Road', 'Ridgeway', 'Pall Mall', 'Crowstone Road', 'The Ridgeway', 'Leigh Hall Road',
        'Rectory Grove', 'Cliff Parade', 'Marine Parade', 'Grand Parade', 'Westcliff Parade', 'Royal Terrace', 'Hamlet Road',
        'Chalkwell Avenue', 'Undercliff Gardens', 'Belton Way East', 'Station Avenue', 'Queens Road', 'Milton Road', 'Cliff Road']
labels = []
for i, nm in enumerate(want):
    if nm not in named: continue
    L, pts, c = named[nm]
    if L < 120: continue
    pts = simp(pts, 3)
    if pts[0][0] > pts[-1][0]: pts = pts[::-1]
    labels.append((f'rl{i}', fmt(pts), nm, c, L))

frag = []
frag.append(f'<rect x="-3000" y="-3000" width="9000" height="7000" fill="var(--land)"/>')
for k, col in [('park', '#d5e8c4'), ('pitch', '#c3dfae'), ('wood', '#a9cf98'), ('water', '#9cc6de')]:
    if k in cls: frag.append(f'<path d="{"".join(cls[k])}" fill="{col}"/>')
frag.append(f'<path d="{sea_d}" fill="var(--sea)" fill-rule="evenodd"/>')
# open water south of the world box, so zoomed-out views don't show land under the estuary
frag.append('<rect x="-3000" y="1425" width="9000" height="6000" fill="var(--sea)"/>')
for k, col in [('wet', '#4f7488'), ('beach', '#f3dfb0')]:
    if k in cls: frag.append(f'<path d="{"".join(cls[k])}" fill="{col}"/>')
frag.append(f'<path d="{coast_d}" fill="none" stroke="#f1d9a8" stroke-width="5" stroke-linejoin="round"/>')
if 'pierA' in cls: frag.append(f'<path d="{"".join(cls["pierA"])}" fill="#b08860"/>')
if 'pierL' in cls: frag.append(f'<path d="{"".join(cls["pierL"])}" fill="none" stroke="#b08860" stroke-width="5"/>')
widths = {'major': 10, 'mid': 7.5, 'minor': 4.6, 'ped': 4.6, 'svc': 2.4}
frag.append(f'<path class="foot" d="{"".join(rd.get("foot", []))}"/>')
for k in ['svc', 'minor', 'ped', 'mid', 'major']:
    frag.append(f'<path class="case" stroke-width="{widths[k] + 2.4}" d="{"".join(rd.get(k, []))}"/>')
for k in ['svc', 'minor', 'ped', 'mid', 'major']:
    col = '#fff' if k != 'major' else '#ffe9a8'
    if k == 'ped': col = '#f4e6d4'
    frag.append(f'<path class="road" stroke="{col}" stroke-width="{widths[k]}" d="{"".join(rd.get(k, []))}"/>')
defs = ''.join(f'<path id="{i}" d="{d}"/>' for i, d, *_ in labels)
frag.append(f'<defs>{defs}</defs>')
for i, d, nm, c, L in labels:
    fs = 9 if c == 'major' else 7.5
    frag.append(f'<text class="rlbl" style="font-size:{fs}px"><textPath href="#{i}" startOffset="50%" text-anchor="middle">{nm}</textPath></text>')
open(DATA / 'mapbase.svg', 'w').write(''.join(frag))
json.dump({'wp': [[round(x, 1), round(y, 1)] for x, y in out], 'stopAt': stopAt2, 'bus': bus2,
           'stops': [[n, round(X(lo), 1), round(Y(la), 1)] for n, lo, la in stops]}, open(DATA / 'route.json', 'w'))
print('base KB', round(len(''.join(frag)) / 1024), 'wp', len(out), 'stopAt', stopAt2, 'bus', bus2, 'labels', len(labels), 'sea polys', len(sea), 'of', len(polys))
