#!/usr/bin/env python3
"""Bake OSM + elevation into compact game data.

Inputs:  data/raw/map.osm, map-west.osm, map-se.osm (OSM API extracts: campus, downtown, US-41 east), data/raw/dem/15_X_Y.png (terrarium tiles)
Outputs: data/world.json.gz  (vectors in decimetre ints, local metres)
         data/height.bin.gz  (int16 centimetres, 4 m grid, relative to the statue)

Run with the project venv:  .venv/bin/python tools/bake.py
"""
import gzip, json, math, os, random, struct, sys
import xml.etree.ElementTree as ET
import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW = os.path.join(ROOT, 'data', 'raw')
OUT = os.path.join(ROOT, 'data')

LAT0, LON0 = 47.1190711, -88.5475539
KX = 111320 * math.cos(math.radians(LAT0))
KZ = 110574
CORE = (-1050, -650, 1150, 1150)          # x0, z0, x1, z1
# Painted, walkable regions. The campus core comes first; downtown Houghton and US-41 out to Sandpiper Drive adjoin it.
REGIONS = [CORE, (-2350, -560, -1050, 150), (1150, 780, 1790, 1340)]
OSM_FILES = ('map.osm', 'map-west.osm', 'map-se.osm')
# The commercial blocks: the city hauls the snow away, so banks stay low and never bury a storefront.
DOWNTOWN = (-1960, -350, -1130, -215)
LAKE_LEVEL = 183.6                          # metres above sea level, slightly above the DEM's lake surface


def proj(lat, lon):
    return ((lon - LON0) * KX, -(lat - LAT0) * KZ)


def unproj(x, z):
    return (LAT0 - z / KZ, LON0 + x / KX)


# ---------------------------------------------------------------- elevation
def tile_lonlat(x, y, z):
    n = 2 ** z
    lon = x / n * 360 - 180
    lat = math.degrees(math.atan(math.sinh(math.pi * (1 - 2 * y / n))))
    return lat, lon


def load_dem():
    files = [f for f in os.listdir(os.path.join(RAW, 'dem')) if f.endswith('.png')]
    xs = sorted({int(f.split('_')[1]) for f in files})
    ys = sorted({int(f.split('_')[2][:-4]) for f in files})
    z = 15
    mosaic = np.zeros((len(ys) * 256, len(xs) * 256), np.float64)
    for i, ty in enumerate(ys):
        for j, tx in enumerate(xs):
            im = np.asarray(Image.open(os.path.join(RAW, 'dem', f'{z}_{tx}_{ty}.png')).convert('RGB')).astype(np.float64)
            mosaic[i * 256:(i + 1) * 256, j * 256:(j + 1) * 256] = im[..., 0] * 256 + im[..., 1] + im[..., 2] / 256 - 32768
    n = 2 ** z
    x0, y0 = xs[0], ys[0]

    def sample(lat, lon):
        # fractional pixel in the mosaic (web mercator)
        px = ((lon + 180) / 360 * n - x0) * 256 - 0.5
        py = ((1 - np.arcsinh(np.tan(np.radians(lat))) / math.pi) / 2 * n - y0) * 256 - 0.5
        ix = np.clip(np.floor(px).astype(int), 0, mosaic.shape[1] - 2)
        iy = np.clip(np.floor(py).astype(int), 0, mosaic.shape[0] - 2)
        fx = np.clip(px - ix, 0, 1); fy = np.clip(py - iy, 0, 1)
        a = mosaic[iy, ix]; b = mosaic[iy, ix + 1]; c = mosaic[iy + 1, ix]; d = mosaic[iy + 1, ix + 1]
        return (a * (1 - fx) + b * fx) * (1 - fy) + (c * (1 - fx) + d * fx) * fy

    lat_n, lon_w = tile_lonlat(xs[0], ys[0], z)
    lat_s, lon_e = tile_lonlat(xs[-1] + 1, ys[-1] + 1, z)
    return sample, (lat_s, lon_w, lat_n, lon_e)


# ---------------------------------------------------------------- OSM
def load_osm():
    nodes, ntags, ways, rels = {}, {}, {}, {}
    # later extracts only add ids the earlier ones lack, so the campus bake stays put
    els = {}
    for fn in OSM_FILES:
        for el in ET.parse(os.path.join(RAW, fn)).getroot():
            els.setdefault((el.tag, el.get('id')), el)
    for el in els.values():
        t = {k.get('k'): k.get('v') for k in el.findall('tag')}
        if el.tag == 'node':
            nodes[el.get('id')] = proj(float(el.get('lat')), float(el.get('lon')))
            if t:
                ntags[el.get('id')] = t
        elif el.tag == 'way':
            ways[el.get('id')] = ([n.get('ref') for n in el.findall('nd')], t)
        elif el.tag == 'relation':
            rels[el.get('id')] = ([(m.get('type'), m.get('ref'), m.get('role')) for m in el.findall('member')], t)
    return nodes, ntags, ways, rels


def way_pts(ways, nodes, wid):
    refs = ways[wid][0]
    return [nodes[r] for r in refs if r in nodes]


def stitch(segments):
    """Join open member ways end to end into closed rings."""
    segs = [list(s) for s in segments if len(s) >= 2]
    rings = []
    while segs:
        ring = segs.pop(0)
        changed = True
        while changed and dist(ring[0], ring[-1]) > 0.01:
            changed = False
            for i, s in enumerate(segs):
                if dist(ring[-1], s[0]) < 0.01:
                    ring += s[1:]; segs.pop(i); changed = True; break
                if dist(ring[-1], s[-1]) < 0.01:
                    ring += s[::-1][1:]; segs.pop(i); changed = True; break
        if len(ring) >= 4 and dist(ring[0], ring[-1]) < 0.01:
            rings.append(ring)
    return rings


def dist(a, b):
    return math.hypot(a[0] - b[0], a[1] - b[1])


def dp(pts, eps):
    if len(pts) < 3:
        return pts
    a, b = np.array(pts[0]), np.array(pts[-1])
    ab = b - a
    L = np.hypot(*ab)
    best, idx = -1, 0
    for i in range(1, len(pts) - 1):
        p = np.array(pts[i])
        d = abs(ab[0] * (a[1] - p[1]) - ab[1] * (a[0] - p[0])) / L if L > 1e-9 else np.hypot(*(p - a))
        if d > best:
            best, idx = d, i
    if best > eps:
        return dp(pts[:idx + 1], eps)[:-1] + dp(pts[idx:], eps)
    return [pts[0], pts[-1]]


def simplify_ring(ring, eps):
    r = ring[:-1] if dist(ring[0], ring[-1]) < 0.01 else ring
    if len(r) < 4:
        return r
    # split at the farthest point from the first so DP has two open chains
    far = max(range(len(r)), key=lambda i: dist(r[0], r[i]))
    a = dp(r[:far + 1], eps)
    b = dp(r[far:] + [r[0]], eps)
    out = a[:-1] + b[:-1]
    return out


def area(ring):
    s = 0
    for i in range(len(ring)):
        x1, z1 = ring[i]; x2, z2 = ring[(i + 1) % len(ring)]
        s += x1 * z2 - x2 * z1
    return s / 2


def in_core(ring, pad=150):
    return any(x0 - pad < x < x1 + pad and z0 - pad < z < z1 + pad for x, z in ring for x0, z0, x1, z1 in REGIONS)


def in_box(b, x, z):
    return b[0] < x < b[2] and b[1] < z < b[3]


def dm(ring):
    return [v for p in ring for v in (round(p[0] * 10), round(p[1] * 10))]


def num(s):
    if not s:
        return None
    try:
        return float(s.split(';')[0].split()[0].replace('m', ''))
    except ValueError:
        return None


# ---------------------------------------------------------------- raster helpers (1 m grid over all regions)
RES = 1.0
GRID = (min(r[0] for r in REGIONS), min(r[1] for r in REGIONS), max(r[2] for r in REGIONS), max(r[3] for r in REGIONS))
GW = int((GRID[2] - GRID[0]) / RES)
GH = int((GRID[3] - GRID[1]) / RES)


def to_grid(x, z):
    return (x - GRID[0]) / RES, (z - GRID[1]) / RES


def fill_poly(mask, ring, val=1):
    pts = [to_grid(x, z) for x, z in ring]
    ys = [p[1] for p in pts]
    y0 = max(0, int(math.floor(min(ys)))); y1 = min(GH - 1, int(math.ceil(max(ys))))
    n = len(pts)
    for gy in range(y0, y1 + 1):
        yc = gy + 0.5
        xs = []
        for i in range(n):
            ax, ay = pts[i]; bx, by = pts[(i + 1) % n]
            if (ay <= yc < by) or (by <= yc < ay):
                xs.append(ax + (yc - ay) / (by - ay) * (bx - ax))
        xs.sort()
        for k in range(0, len(xs) - 1, 2):
            a = max(0, int(math.ceil(xs[k] - 0.5))); b = min(GW - 1, int(math.floor(xs[k + 1] - 0.5)))
            if b >= a:
                mask[gy, a:b + 1] = val


def stroke(mask, line, half, val=1):
    for (ax, az), (bx, bz) in zip(line, line[1:]):
        gx0, gz0 = to_grid(min(ax, bx) - half, min(az, bz) - half)
        gx1, gz1 = to_grid(max(ax, bx) + half, max(az, bz) + half)
        i0, i1 = max(0, int(gz0)), min(GH, int(gz1) + 1)
        j0, j1 = max(0, int(gx0)), min(GW, int(gx1) + 1)
        if i1 <= i0 or j1 <= j0:
            continue
        zz, xx = np.mgrid[i0:i1, j0:j1]
        px = GRID[0] + (xx + 0.5) * RES; pz = GRID[1] + (zz + 0.5) * RES
        dx, dz = bx - ax, bz - az
        L2 = dx * dx + dz * dz or 1e-9
        t = np.clip(((px - ax) * dx + (pz - az) * dz) / L2, 0, 1)
        d = np.hypot(px - (ax + t * dx), pz - (az + t * dz))
        sub = mask[i0:i1, j0:j1]
        sub[d <= half] = val


def mask_at(mask, x, z):
    gx, gz = to_grid(x, z)
    i, j = int(gz), int(gx)
    if 0 <= i < GH and 0 <= j < GW:
        return mask[i, j]
    return 1


# ---------------------------------------------------------------- main
ROAD_W = {'trunk': 13, 'primary': 12, 'secondary': 10, 'tertiary': 9, 'residential': 7.5, 'unclassified': 7,
          'service': 5, 'living_street': 6, 'pedestrian': 6, 'footway': 2.6, 'cycleway': 3, 'path': 2,
          'steps': 2.4, 'track': 3, 'trunk_link': 7, 'secondary_link': 6, 'primary_link': 6, 'tertiary_link': 6}
ROAD_KIND = {'trunk': 'road', 'primary': 'road', 'secondary': 'road', 'tertiary': 'road', 'residential': 'road',
             'unclassified': 'road', 'service': 'road', 'living_street': 'road', 'trunk_link': 'road',
             'secondary_link': 'road', 'primary_link': 'road', 'tertiary_link': 'road', 'pedestrian': 'walk',
             'footway': 'walk', 'cycleway': 'walk', 'path': 'trail', 'steps': 'steps', 'track': 'trail'}


def main():
    random.seed(7)
    sample, (lat_s, lon_w, lat_n, lon_e) = load_dem()
    nodes, ntags, ways, rels = load_osm()
    print('osm', len(nodes), 'nodes', len(ways), 'ways', len(rels), 'relations')

    # ---------------- height grid (4 m)
    gx0, gz0 = proj(lat_n, lon_w)
    gx1, gz1 = proj(lat_s, lon_e)
    STEP = 4.0
    hx0 = math.ceil(gx0 / STEP) * STEP + 40; hz0 = math.ceil(gz0 / STEP) * STEP + 40
    nx = int((gx1 - 40 - hx0) / STEP); nz = int((gz1 - 40 - hz0) / STEP)
    xs = hx0 + np.arange(nx) * STEP; zs = hz0 + np.arange(nz) * STEP
    XX, ZZ = np.meshgrid(xs, zs)
    lat = LAT0 - ZZ / KZ; lon = LON0 + XX / KX
    H = sample(lat, lon)
    h0 = float(sample(np.array([LAT0]), np.array([LON0]))[0])
    print('height grid', nx, nz, 'origin elev', round(h0, 2), 'range', round(H.min(), 1), round(H.max(), 1))
    lake = LAKE_LEVEL - h0

    def hgrid(x, z):
        fx = (x - hx0) / STEP; fz = (z - hz0) / STEP
        i = min(max(int(fz), 0), nz - 2); j = min(max(int(fx), 0), nx - 2)
        tx = min(max(fx - j, 0), 1); tz = min(max(fz - i, 0), 1)
        return ((H[i, j] * (1 - tx) + H[i, j + 1] * tx) * (1 - tz) + (H[i + 1, j] * (1 - tx) + H[i + 1, j + 1] * tx) * tz) - h0

    # ---------------- buildings
    buildings = []
    rel_outer = set()
    def add_building(rid, rings, t):
        name = t.get('name')
        for ring in rings:
            if not in_core(ring, 400):
                continue
            r = simplify_ring(ring, 0.45)
            a = area(r)
            if abs(a) < 12:
                continue
            if a < 0:  # make clockwise in x/z (z south) consistent: positive area
                r = r[::-1]
            lv = num(t.get('building:levels'))
            h = num(t.get('height'))
            kind = t.get('building')
            # untagged small buildings in the residential streets off campus are houses
            mx, mz = sum(p[0] for p in r) / len(r), sum(p[1] for p in r) / len(r)
            if kind == 'yes' and not name and lv is None and abs(a) < 60 and in_box(DOWNTOWN, mx, mz):
                kind = 'garage'
            if kind == 'yes' and not name and lv is None and abs(a) < 320 and (mx < -400 or mx > 650) and not in_box(DOWNTOWN, mx, mz):
                kind = 'house' if abs(a) > 55 else 'garage'
            if h is None:
                if lv is not None:
                    h = lv * 3.7 + 1.5
                elif kind in ('house', 'detached', 'residential', 'semidetached_house'):
                    h = 7.5
                elif kind in ('garage', 'garages', 'shed', 'roof', 'carport', 'kiosk', 'hut'):
                    h = 3.5
                else:
                    h = min(9 + math.sqrt(abs(a)) / 6, 19)
            perim = []
            for i in range(len(r)):
                ax, az = r[i]; bx, bz = r[(i + 1) % len(r)]
                L = dist(r[i], r[(i + 1) % len(r)])
                for k in range(max(1, int(L / 3))):
                    perim.append(hgrid(ax + (bx - ax) * k / max(1, int(L / 3)), az + (bz - az) * k / max(1, int(L / 3))))
            pad = float(np.median(perim))
            lo = float(np.min(perim))
            roof = t.get('roof:shape') or ('gabled' if kind in ('house', 'detached', 'church', 'garage', 'semidetached_house') else 'flat')
            buildings.append({'id': rid, 'n': name, 'k': kind, 'h': round(h, 1), 'p': round(pad, 2), 'lo': round(lo, 2),
                              'lv': lv, 'roof': roof, 'mat': t.get('building:material'), 'r': dm(r)})

    for rid, (members, t) in rels.items():
        if t.get('type') == 'multipolygon' and 'building' in t:
            segs = []
            for mt, ref, role in members:
                if mt == 'way' and ref in ways and role in ('outer', ''):
                    segs.append(way_pts(ways, nodes, ref)); rel_outer.add(ref)
            add_building('r' + rid, stitch(segs), t)
    for wid, (refs, t) in ways.items():
        if 'building' in t and wid not in rel_outer and t.get('building') not in ('construction',) and refs[0] == refs[-1]:
            if t.get('building') == 'roof' and not t.get('name'):
                continue
            add_building(wid, [way_pts(ways, nodes, wid)], t)
    print('buildings', len(buildings))

    # ---------------- roads and paths
    roads = []
    for wid, (refs, t) in ways.items():
        hw = t.get('highway')
        if hw not in ROAD_KIND:
            continue
        if t.get('area') == 'yes':
            continue
        pts = way_pts(ways, nodes, wid)
        if len(pts) < 2 or not in_core(pts, 200):
            continue
        # the lift-bridge landmark draws its own deck
        if hw in ('trunk', 'trunk_link') and t.get('bridge'):
            continue
        w = num(t.get('width')) or ROAD_W[hw]
        # one-way downtown pair (Shelden/College and Montezuma): lanes, plus parallel parking on Shelden
        if hw == 'trunk' and t.get('oneway') == 'yes':
            w = {'1': 6, '2': 9, '3': 11}.get(t.get('lanes'), 9)
            if t.get('name') == 'Shelden Avenue':
                w = 12
        if hw in ('footway', 'path') and t.get('footway') == 'sidewalk':
            w = 2.2
        if t.get('tunnel') == 'yes' or t.get('indoor') == 'yes' or t.get('level', '0') not in ('0', '', None) and t.get('level', '0').startswith('-'):
            continue
        if t.get('bridge') == 'yes' and hw in ('footway',):
            continue
        mid = pts[len(pts) // 2]
        apron = t.get('footway') == 'sidewalk' and in_box((-1960, -345, -1180, -290), *mid)   # Shelden: concrete to the shop doors
        roads.append({'a': apron, 'k': ROAD_KIND[hw], 'hw': hw, 'w': w, 'n': t.get('name'), 'pts': dp(pts, 0.3)})
    print('roads', len(roads))

    # ---------------- areas
    def area_kind(t):
        lu, le, na, am = t.get('landuse'), t.get('leisure'), t.get('natural'), t.get('amenity')
        if le == 'pitch' and t.get('sport') == 'broomball':
            return 'rink'
        if lu == 'construction':
            return 'construction'
        if am == 'parking':
            return 'parking'
        if le == 'pitch' or le == 'track':
            return 'pitch'
        if le == 'stadium':
            return 'stadium'
        if na in ('wood',) or lu == 'forest':
            return 'wood'
        if na == 'scrub':
            return 'scrub'
        if na == 'beach':
            return 'beach'
        if lu in ('grass', 'meadow', 'village_green', 'recreation_ground', 'cemetery') or le in ('park', 'garden'):
            return 'lawn'
        if t.get('highway') == 'pedestrian' and t.get('area') == 'yes' or t.get('place') == 'square' or am == 'university' and False:
            return 'plaza'
        if lu == 'winter_sports':
            return None
        if am == 'university':
            return 'campus'
        return None

    areas = []
    for wid, (refs, t) in ways.items():
        k = area_kind(t)
        if k and refs[0] == refs[-1]:
            pts = way_pts(ways, nodes, wid)
            if len(pts) >= 4 and in_core(pts, 100):
                r = simplify_ring(pts, 0.8 if k != 'rink' else 0.2)
                if len(r) >= 3 and abs(area(r)) > 8:
                    areas.append({'k': k, 'id': wid, 'n': t.get('name'), 'r': dm(r)})
    for rid, (members, t) in rels.items():
        if t.get('type') != 'multipolygon' or 'building' in t:
            continue
        k = area_kind(t)
        if not k:
            continue
        segs = [way_pts(ways, nodes, ref) for mt, ref, role in members if mt == 'way' and ref in ways and role in ('outer', '')]
        for ring in stitch(segs):
            if in_core(ring, 100):
                r = simplify_ring(ring, 0.8)
                areas.append({'k': k, 'id': 'r' + rid, 'n': t.get('name'), 'r': dm(r)})
    print('areas', len(areas), {k: sum(1 for a in areas if a['k'] == k) for k in set(a['k'] for a in areas)})

    def undm(f):
        return [(f[i] / 10, f[i + 1] / 10) for i in range(0, len(f), 2)]

    # ---------------- the Wellness Center hole: carve the height grid
    hole = next(a for a in areas if a['id'] == '1567163152')
    hring = undm(hole['r'])
    HOLE_DEPTH = 11.0
    hx = [p[0] for p in hring]; hz = [p[1] for p in hring]
    rim = float(np.median([hgrid(x, z) for x, z in hring]))
    for i in range(nz):
        z = zs[i]
        if z < min(hz) - 4 or z > max(hz) + 4:
            continue
        for j in range(nx):
            x = xs[j]
            if x < min(hx) - 4 or x > max(hx) + 4:
                continue
            inside = point_in(hring, x, z)
            d = edge_dist(hring, x, z)
            if inside:
                floor_y = rim - HOLE_DEPTH
                depth = min(HOLE_DEPTH, max(0, d - 2.0) * 1.35)   # steep sides, a 2 m lip
                H[i, j] = min(H[i, j], h0 + rim - depth)
            elif d < 4:
                H[i, j] = h0 + rim + (H[i, j] - h0 - rim) * (d / 4)   # level the lip
    print('hole rim', round(rim, 2), 'depth', HOLE_DEPTH)

    # ---------------- masks (1 m core grid): where banks and trees may not go
    blocked = np.zeros((GH, GW), np.uint8)
    for b in buildings:
        fill_poly(blocked, undm(b['r']), 1)
    for a in areas:
        if a['k'] in ('parking', 'rink', 'construction', 'stadium'):
            fill_poly(blocked, undm(a['r']), 2)
    for rd in roads:
        stroke(blocked, rd['pts'], (rd['w'] / 2 + 0.3) if not rd['a'] else 3.4, 3)
    # lake
    gz, gxx = np.mgrid[0:GH:4, 0:GW:4]
    print('masks done')

    # ---------------- snowbanks along roads, walks and parking lots
    BANK_H = {'trunk': 1.9, 'primary': 1.8, 'secondary': 1.7, 'tertiary': 1.6, 'residential': 1.5, 'unclassified': 1.4,
              'service': 1.3, 'pedestrian': 0.9, 'footway': 0.75, 'cycleway': 0.75, 'steps': 0.5}
    banks = []

    def bank_along(line, off, height, width):
        run = []
        def flush():
            if len(run) >= 3:
                banks.append({'h': round(height, 2), 'w': round(width, 2), 'pts': [round(v, 1) for p in run for v in p]})
            run.clear()
        for (ax, az), (bx, bz) in zip(line, line[1:]):
            L = dist((ax, az), (bx, bz))
            if L < 0.2:
                continue
            nxv, nzv = -(bz - az) / L, (bx - ax) / L
            n = max(1, int(L / 1.6))
            for k in range(n + 1):
                if k == n and (bx, bz) != line[-1][:2]:
                    continue
                t = k / n
                px = ax + (bx - ax) * t + nxv * off; pz = az + (bz - az) * t + nzv * off
                ok = mask_at(blocked, px, pz) == 0 and mask_at(blocked, px + nxv * width * 0.4, pz + nzv * width * 0.4) == 0
                if ok and hgrid(px, pz) > lake + 0.3:
                    if run and dist(run[-1], (px, pz)) > 3.5:
                        flush()
                    run.append((px, pz))
                else:
                    flush()
        flush()

    for rd in roads:
        bh = BANK_H.get(rd['hw'])
        if not bh:
            continue
        if not in_core(rd['pts'], 0):
            continue
        mid = rd['pts'][len(rd['pts']) // 2]
        if in_box(DOWNTOWN, *mid):
            if rd['k'] != 'road':
                continue
            bh = 0.45
        width = bh * 2.4 + 0.6
        for side in (1, -1):
            bank_along(rd['pts'], side * (rd['w'] / 2 + 0.35 + width / 2), bh, width)
    for a in areas:
        if a['k'] == 'parking':
            r = undm(a['r'])
            if abs(area(r)) < 150:
                continue
            ring = r + [r[0]]
            sgn = 1 if area(r) > 0 else -1
            if in_box(DOWNTOWN, *ring[0]):
                bank_along(ring, -sgn * 1.2, 0.8, 2.2)
            else:
                bank_along(ring, -sgn * 3.2, 2.2, 6.0)
    print('banks', len(banks), 'points', sum(len(b['pts']) // 2 for b in banks))

    # ---------------- piles: giant plow piles at parking lot corners
    piles = []
    for a in areas:
        if a['k'] == 'parking':
            r = undm(a['r'])
            A = abs(area(r))
            if A < 600:
                continue
            # the vertex farthest from the lot centroid, nudged inward
            cx = sum(p[0] for p in r) / len(r); cz = sum(p[1] for p in r) / len(r)
            p = max(r, key=lambda q: dist(q, (cx, cz)))
            dx, dz = cx - p[0], cz - p[1]; L = math.hypot(dx, dz) or 1
            rad = min(9, 3 + math.sqrt(A) / 12)
            px, pz = p[0] + dx / L * rad * 0.9, p[1] + dz / L * rad * 0.9
            piles.append([round(px, 1), round(pz, 1), round(rad, 1), round(min(5.5, 1.5 + rad * 0.45), 1)])
    print('piles', len(piles))

    # ---------------- trees
    trees = []   # x, z, kind(0 spruce, 1 pine, 2 bare maple, 3 birch), scale
    for nid, t in ntags.items():
        if t.get('natural') == 'tree':
            x, z = nodes[nid]
            if mask_at(blocked, x, z) == 0:
                trees.append([round(x, 1), round(z, 1), random.choice([0, 0, 2, 2, 3]), round(random.uniform(0.8, 1.2), 2)])
    osm_trees = len(trees)
    for a in areas:
        if a['k'] not in ('wood', 'scrub', 'lawn', 'campus'):
            continue
        r = undm(a['r'])
        A = abs(area(r))
        if a['k'] == 'wood':
            dens = 1 / 70
        elif a['k'] == 'scrub':
            dens = 1 / 160
        elif a['k'] == 'lawn':
            dens = 1 / 900
        else:
            continue
        n = int(A * dens)
        if n == 0:
            continue
        minx = min(p[0] for p in r); maxx = max(p[0] for p in r); minz = min(p[1] for p in r); maxz = max(p[1] for p in r)
        # clustered scatter: groves of 3-9 around random centres
        tries = 0; placed = 0
        while placed < n and tries < n * 30:
            tries += 1
            cx, cz = random.uniform(minx, maxx), random.uniform(minz, maxz)
            if not point_in(r, cx, cz):
                continue
            kind = random.choices([0, 1, 2, 3], weights=[5, 2, 4, 2] if a['k'] == 'wood' else [3, 1, 3, 2])[0]
            for _ in range(random.randint(2, 7)):
                x = cx + random.gauss(0, 6); z = cz + random.gauss(0, 6)
                if not point_in(r, x, z) or mask_at(blocked, x, z) != 0:
                    continue
                if in_core([(x, z)], 0) and hgrid(x, z) > lake + 0.5:
                    k = kind if random.random() < 0.75 else random.randint(0, 3)
                    trees.append([round(x, 1), round(z, 1), k, round(random.uniform(0.7, 1.3), 2)])
                    placed += 1
    # thin out exact overlaps
    seen = set(); uniq = []
    for t in trees:
        key = (round(t[0] / 2.5), round(t[1] / 2.5))
        if key in seen:
            continue
        seen.add(key); uniq.append(t)
    trees = uniq
    print('trees', len(trees), '(osm', osm_trees, ')')

    # ---------------- points of interest
    poi = {}
    for nid, t in ntags.items():
        x, z = nodes[nid]
        nm = t.get('name', '')
        if nid == '2317531121':
            poi['husky'] = [round(x, 2), round(z, 2)]
        elif "Prince's Point" in nm and t.get('leisure') == 'firepit':
            poi.setdefault('firepits', []).append([round(x, 2), round(z, 2)])
        elif t.get('man_made') == 'flagpole':
            poi.setdefault('flagpoles', []).append([round(x, 2), round(z, 2)])
        elif t.get('highway') == 'street_lamp':
            poi.setdefault('lamps', []).append([round(x, 1), round(z, 1)])
        elif t.get('amenity') == 'bench':
            poi.setdefault('benches', []).append([round(x, 1), round(z, 1)])

    # ---------------- place names (for banners): named buildings and named areas, smallest wins
    names = []
    for b in buildings:
        if b['n']:
            names.append({'n': b['n'], 'r': b['r'], 'k': 'b'})
    for a in areas:
        if a['n'] and a['k'] in ('lawn', 'rink', 'pitch', 'stadium', 'construction', 'plaza'):
            names.append({'n': a['n'], 'r': a['r'], 'k': a['k']})
    for rid, (members, t) in rels.items():
        if t.get('name') == 'Husky Plaza':
            segs = [way_pts(ways, nodes, ref) for mt, ref, role in members if mt == 'way' and ref in ways and role in ('outer', '')]
            for ring in stitch(segs):
                names.append({'n': 'Husky Plaza', 'r': dm(simplify_ring(ring, 0.5)), 'k': 'plaza'})
                areas.append({'k': 'plaza', 'id': 'r' + rid, 'n': 'Husky Plaza', 'r': dm(simplify_ring(ring, 0.3))})

    world = {
        'origin': [LAT0, LON0], 'core': CORE, 'regions': REGIONS, 'lake': round(lake, 2), 'elev0': round(h0, 2),
        'buildings': buildings,
        'roads': [{'k': r['k'], 'hw': r['hw'], 'w': r['w'], 'n': r['n'], 'p': dm(r['pts']), **({'a': 1} if r['a'] else {})} for r in roads],
        'areas': areas, 'banks': banks, 'piles': piles, 'trees': [v for t in trees for v in t], 'poi': poi,
        'names': names,
    }
    os.makedirs(OUT, exist_ok=True)
    js = json.dumps(world, separators=(',', ':'))
    with gzip.open(os.path.join(OUT, 'world.json.gz'), 'wb', 9) as f:
        f.write(js.encode())
    # height: header json + int16 cm
    Hc = np.round((H - h0) * 100).astype('<i2')
    hdr = json.dumps({'x0': hx0, 'z0': hz0, 'nx': nx, 'nz': nz, 'step': STEP}).encode()
    with gzip.open(os.path.join(OUT, 'height.bin.gz'), 'wb', 9) as f:
        f.write(struct.pack('<I', len(hdr))); f.write(hdr)
        f.write(b'\0' * ((8 - (4 + len(hdr)) % 8) % 8))
        f.write(Hc.tobytes())
    for fn in ('world.json.gz', 'height.bin.gz'):
        print(fn, os.path.getsize(os.path.join(OUT, fn)) // 1024, 'KB')
    # manifest
    man = {fn: os.path.getsize(os.path.join(OUT, fn)) for fn in ('world.json.gz', 'height.bin.gz')}
    json.dump(man, open(os.path.join(OUT, 'manifest.json'), 'w'))


def point_in(ring, x, z):
    c = False
    n = len(ring)
    for i in range(n):
        ax, az = ring[i]; bx, bz = ring[(i + 1) % n]
        if (az > z) != (bz > z) and x < (bx - ax) * (z - az) / (bz - az) + ax:
            c = not c
    return c


def edge_dist(ring, x, z):
    best = 1e9
    n = len(ring)
    for i in range(n):
        ax, az = ring[i]; bx, bz = ring[(i + 1) % n]
        dx, dz = bx - ax, bz - az
        L2 = dx * dx + dz * dz or 1e-9
        t = max(0, min(1, ((x - ax) * dx + (z - az) * dz) / L2))
        best = min(best, math.hypot(x - ax - t * dx, z - az - t * dz))
    return best


if __name__ == '__main__':
    main()
