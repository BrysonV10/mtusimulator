// US-41 leaving campus east and south (Townsend Dr to the Sandpiper Drive cutoff).
//
// Photo-backed (sources in data/raw/photos/us41-east/SOURCES.md):
//  - Gateway Apartments (225699171), 47831 US-41: a one-storey former motel, shingle roof, white iron porch posts, navy
//    two-storey gabled office block.
//  - Holiday Apartments (225752900), 47751 US-41: brown-brick motel wing plus a gabled two-storey block with a chimney.
//  - Sandpiper Townhomes (225699153/155/156/157/159), 7000 Sandpiper Dr: garages under a long shed roof, cream gable
//    ends, block entrance pylons. Six units per building is inferred from the length and the unit numbers.
//  - Peace Ev. Lutheran (772805848): massing from the church's construction photos; cladding colour and which way the
//    cross wall faces are inferred.
//  - Krist (707965994): only its red fascia with navy/white stripes shows in the Gateway photo. The price sign follows
//    another Krist store. Walls, canopy, pumps and forecourt are inferred.
// Inferred, no photo: UPS Customer Center, the crematory, and the other large untagged buildings (plain low gables in
// place of the default mid-rise blocks). Stop signs, hydrants, speed limits and the pole line's offset come from OSM; the
// guardrails, shields, snow stakes and mailboxes are generic Michigan highway furniture at inferred positions.
// The baked terrain has no graded lots here (the hillside runs through them), so lots are built up on snow-covered fill.
import { makeStreet } from './storefront.js';
import { pointIn, undm } from '../data.js';

const TOWN = ['225699153', '225699155', '225699156', '225699157', '225699159'];
// id: [facing x, facing z, eave, rise, wall, roof, garage doors, windows, wall sign]
const PLAIN = {
  '225699164': [-0.55, 0.83, 5.2, 1.7, '#b9b2a3', '#8b8d90', 4, 3, 'UPS Customer Center'],
  '1430553647': [-0.85, 0.53, 3.2, 1.6, '#c9c2b2', '#6b625a', 1, 2],
  '225699160': [-0.68, 0.73, 5.0, 2.4, '#a9b0b2', '#7d8388', 3, 2],
  '225699162': [0.3, -0.95, 4.6, 2.2, '#b7ab96', '#7a7670', 3, 2],
  '225752903': [-0.7, -0.7, 4.8, 2.8, '#c4bba6', '#5c5a58', 2, 5],
  '226433291': [0, 1, 4.4, 2.6, '#9b8f7c', '#5c5a58', 2, 4],
  '225699133': [0, -1, 5.4, 2.8, '#a79a85', '#55565a', 2, 6],
  '225699173': [0, 1, 5.4, 2.8, '#b8b4a8', '#55565a', 2, 6],
  '1355690158': [0, -1, 5.4, 2.8, '#8f9aa0', '#55565a', 2, 6],
  '1355690160': [1, 0, 5.4, 2.8, '#b3a78f', '#55565a', 2, 6],
  '225699168': [-0.85, 0.5, 5.4, 2.0, '#a9adad', '#7d8388', 4, 3],
  '225699166': [0.5, -0.85, 4.8, 2.0, '#b7ab96', '#7a7670', 3, 2],
};
export const meta = {
  id: 'us41-east', name: 'US-41 East',
  replaces: ['707965994', '225699171', '225752900', '772805848', ...TOWN, ...Object.keys(PLAIN)],
};

// Highway centreline, campus to the edge of the painted ground (OSM). d > 0 is the hill side, d < 0 the canal side.
const ROAD = [[558.2, 287.8], [607.6, 301.8], [631.6, 311.9], [665.3, 334.9], [740.5, 383.1], [796.8, 423.5], [825.2, 451], [887.4, 522.9],
  [974.3, 628.1], [1058.3, 730.7], [1233.1, 948.2], [1266.1, 983.6], [1291.4, 1008.7], [1319, 1033.8], [1330.6, 1043.3], [1415.3, 1110.5],
  [1622.9, 1271.3], [1661.4, 1299.7], [1696.4, 1324.1], [1739.5, 1351.1], [1790, 1378.5]];

const GLASS = '#3b4552', WHITE = '#eceae4', STEEL = '#a4a8ac', ASPHALT = '#5a5f66', SNOW = '#f4f7fc', WOOD = '#6b5340';
const lerp = (a, b, t) => a + (b - a) * t;

export function build(kit) {
  const S = makeStreet(kit), { b, Q } = S, H = kit.heightAt;
  const lots = [], gaps = [];

  // ------------------------------------------------------------------ shared pieces, in Front coordinates (u, y, out)
  const rectFront = (P, n, y0) => { const f = S.front(P, n); f.y0 = y0; return f; };
  const collide = (F, u0, u1, o0, o1, y0, y1) => S.colliders.push({ ring: [F.P(u0, o0), F.P(u1, o0), F.P(u1, o1), F.P(u0, o1)], bottom: F.y0 + y0, top: F.y0 + y1, tag: 'us41-east' });
  // sloped slab from its four top corners
  function slab(p, th, top, edge) {
    const c = [0, 1, 2].map(i => (p[0][i] + p[1][i] + p[2][i] + p[3][i]) / 4), dn = p.map(q => [q[0], q[1] - th, q[2]]);
    Q(...p, [0, 1, 0], { color: top }); Q(...dn, [0, -1, 0], { color: edge, noSnow: true });
    for (let i = 0; i < 4; i++) {
      const a = p[i], e = p[(i + 1) % 4], m = [e[2] - a[2], 0, a[0] - e[0]];
      const s = m[0] * ((a[0] + e[0]) / 2 - c[0]) + m[2] * ((a[2] + e[2]) / 2 - c[2]) < 0 ? -1 : 1;
      Q(a, e, dn[(i + 1) % 4], dn[i], [m[0] * s, 0, m[2] * s], { color: edge, noSnow: true });
    }
  }
  // Gabled volume u0..u1 wide, from out = o1 (street side) back to o0. ridge 'u' runs along the street, 'v' faces it.
  function gable(F, { u0, u1, o0, o1, eave, rise, ridge = 'u', over = 0.5, wall, side = wall, gableTop = side, roof, fascia = WHITE, base = -5 }) {
    const v = (u, y, o) => F._v(u, y, o), n = [F.n[0], 0, F.n[1]], t = [F.t[0], 0, F.t[1]], neg = (a) => a.map(x => -x);
    Q(v(u0, base, o1), v(u1, base, o1), v(u1, eave, o1), v(u0, eave, o1), n, { color: wall });
    Q(v(u0, base, o0), v(u1, base, o0), v(u1, eave, o0), v(u0, eave, o0), neg(n), { color: wall });
    Q(v(u0, base, o0), v(u0, base, o1), v(u0, eave, o1), v(u0, eave, o0), neg(t), { color: side });
    Q(v(u1, base, o0), v(u1, base, o1), v(u1, eave, o1), v(u1, eave, o0), t, { color: side });
    const T = 0.2;
    if (ridge === 'u') {
      const m = (o0 + o1) / 2, k = over * rise / ((o1 - o0) / 2), a = u0 - over, c = u1 + over;
      for (const [u, d] of [[u0, neg(t)], [u1, t]]) Q(v(u, eave, o0), v(u, eave, o1), v(u, eave + rise, m), v(u, eave + rise, m), d, { color: gableTop });
      slab([v(a, eave - k + T, o1 + over), v(c, eave - k + T, o1 + over), v(c, eave + rise + T, m), v(a, eave + rise + T, m)], T, roof, fascia);
      slab([v(a, eave - k + T, o0 - over), v(c, eave - k + T, o0 - over), v(c, eave + rise + T, m), v(a, eave + rise + T, m)], T, roof, fascia);
    } else {
      const m = (u0 + u1) / 2, k = over * rise / ((u1 - u0) / 2), a = o0 - over, c = o1 + over;
      for (const [o, d] of [[o0, neg(n)], [o1, n]]) Q(v(u0, eave, o), v(u1, eave, o), v(m, eave + rise, o), v(m, eave + rise, o), d, { color: gableTop });
      slab([v(u0 - over, eave - k + T, a), v(u0 - over, eave - k + T, c), v(m, eave + rise + T, c), v(m, eave + rise + T, a)], T, roof, fascia);
      slab([v(u1 + over, eave - k + T, a), v(u1 + over, eave - k + T, c), v(m, eave + rise + T, c), v(m, eave + rise + T, a)], T, roof, fascia);
    }
    collide(F, u0, u1, o0, o1, base, eave + rise * 0.5);
  }
  const shedRoof = (F, u0, u1, yHi, oHi, yLo, oLo, roof, edge = WHITE) => slab([F._v(u0, yLo, oLo), F._v(u1, yLo, oLo), F._v(u1, yHi, oHi), F._v(u0, yHi, oHi)], 0.2, roof, edge);
  function garage(F, u, w, h, out = 0, lights = 4) {
    F.panel(u - w / 2 - 0.1, u + w / 2 + 0.1, -0.1, h + 0.1, out + 0.03, { color: WHITE, noSnow: true });
    F.panel(u - w / 2, u + w / 2, -0.1, h, out + 0.05, { color: '#dedcd5', noSnow: true });
    for (let i = 1; i < 4; i++) F.panel(u - w / 2, u + w / 2, h * i / 4 - 0.02, h * i / 4 + 0.02, out + 0.06, { color: '#bdbbb4', noSnow: true });
    for (let i = 0; i < lights; i++) { const a = u - w / 2 + w * (i + 0.5) / lights; F.panel(a - w * 0.09, a + w * 0.09, h * 0.8, h * 0.93, out + 0.065, { color: GLASS, noSnow: true, emit: 0.1 }); }
  }

  // Plowed lot: a grid P(i/nu, j/nv) at height Y (or draped on the ground without one), never below the ground, on snow-covered fill with sloped sides.
  // Cells where the hillside stands above the lot are left as snow.
  function lot(P, nu, nv, Y) {
    const g = [];
    for (let i = 0; i <= nu; i++) { g.push([]); for (let j = 0; j <= nv; j++) { const p = P(i / nu, j / nv), h = H(p[0], p[1]), y = Y ? Y(i / nu, j / nv) : h; g[i].push({ p, h, y: Math.max(y, h + 0.1), cut: h - y }); } }
    const v = (c) => [c.p[0], c.y, c.p[1]];
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
      const c = [g[i][j], g[i + 1][j], g[i + 1][j + 1], g[i][j + 1]];
      if (c.some(q => q.cut > 0.9)) continue;
      Q(...c.map(v), [0, 1, 0], { color: ASPHALT, noSnow: true });
      if (!c.some(q => q.y - q.h > 0.2)) continue;
      // walkable top: strips across the slope, low enough to step up
      const ri = (c[1].y + c[2].y - c[0].y - c[3].y) / 2, rj = (c[2].y + c[3].y - c[0].y - c[1].y) / 2, along = Math.abs(ri) > Math.abs(rj);
      const m = Math.max(1, Math.ceil(Math.max(Math.abs(ri), Math.abs(rj)) / 0.2)), [A, B, C, D] = along ? c : [c[1], c[2], c[3], c[0]];
      const mix = (p, q, k) => [lerp(p.p[0], q.p[0], k), lerp(p.p[1], q.p[1], k)];
      for (let e = 0; e < m; e++) S.colliders.push({ ring: [mix(A, B, e / m), mix(A, B, (e + 1) / m), mix(D, C, (e + 1) / m), mix(D, C, e / m)], bottom: Math.min(...c.map(q => q.h)) - 1,
        top: (lerp(A.y, B.y, (e + 0.5) / m) + lerp(D.y, C.y, (e + 0.5) / m)) / 2, tag: 'us41-lot' });
    }
    const edge = [];
    for (let i = 0; i < nu; i++) edge.push([i, 0]); for (let j = 0; j < nv; j++) edge.push([nu, j]);
    for (let i = nu; i > 0; i--) edge.push([i, nv]); for (let j = nv; j > 0; j--) edge.push([0, j]);
    const foot = edge.map(([i, j]) => {
      const c = g[i][j], q = g[Math.min(nu - 1, Math.max(1, i))][Math.min(nv - 1, Math.max(1, j))];
      const L = Math.hypot(c.p[0] - q.p[0], c.p[1] - q.p[1]) || 1, w = 0.4 + (c.y - c.h) * 1.4, x = c.p[0] + (c.p[0] - q.p[0]) / L * w, z = c.p[1] + (c.p[1] - q.p[1]) / L * w;
      return { c, f: [x, Math.min(H(x, z) - 0.15, c.y - 0.05), z], up: c.y - c.h > 0.15 && c.cut < 0.5 };
    });
    foot.forEach((a, k) => { const e = foot[(k + 1) % foot.length]; if (a.up || e.up) Q(v(a.c), v(e.c), e.f, a.f, [0, 1, 0], { color: SNOW }); });
    lots.push([P(0, 0), P(1, 0), P(1, 1), P(0, 1)]);
  }

  function car(x, z, a, color, y = null) {   // simple snow-dusted parked car, nose along angle a
    const g = y ?? H(x, z), c = Math.cos(a), s = Math.sin(a), at = (l, w) => [x + c * l - s * w, z + s * l + c * w];
    const ring = (l0, l1, w) => [at(l0, -w), at(l1, -w), at(l1, w), at(l0, w)];
    b.prism(ring(-1.05, 1.05, 0.8), g + 0.2, g + 0.32, { color: '#1b1c1e', noSnow: true, cap: false }); b.prism(ring(-2.2, 2.2, 0.88), g + 0.3, g + 0.92, { color, roofColor: color });
    b.prism(ring(-1.7, 0.9, 0.76), g + 0.92, g + 1.42, { color: GLASS, noSnow: true, cap: false }); b.prism(ring(-1.6, 0.6, 0.74), g + 1.42, g + 1.5, { color }); b.prism(ring(0.95, 2.1, 0.7), g + 0.92, g + 0.97, { color: SNOW });
    for (const l of [-1.4, 1.4]) b.prism(ring(l - 0.32, l + 0.32, 0.9), g, g + 0.62, { color: '#1b1c1e', noSnow: true });
    S.colliders.push({ ring: ring(-2.2, 2.2, 0.9), bottom: g - 1, top: g + 1.4, tag: 'us41-car' });
  }

  // ------------------------------------------------------------------ signs on posts
  const cells = new Map();
  const cell = (key, w, h, o) => { if (!cells.has(key)) cells.set(key, S.textCell(w, h, o)); return cells.get(key); };
  const flat = (x, z, w, h = 0.1) => b.box({ x, y: H(x, z) - 1, z, w, d: w, h: h + 1, color: STEEL, noSnow: true });
  // a panel centred on (x, z), bottom edge at y, facing n (unit vector); back is bare aluminium
  function plate(key, x, y, z, n, w, h, o, both = false) {
    const front = cell(key, w, h, o); if (!front) return;
    const face = (m, r = front) => { const t = [m[1], -m[0]], p = (u, yy) => [x + t[0] * u + m[0] * 0.05, yy, z + t[1] * u + m[1] * 0.05]; S.signQuad([p(-w / 2, y), p(w / 2, y), p(w / 2, y + h), p(-w / 2, y + h)], r); return p; };
    face(n);
    if (both) face([-n[0], -n[1]]);
    else if (o.shape) face([-n[0], -n[1]], cell(key + 'back', w, h, { ...o, draw: o.back }));
    else { const m = [-n[0], -n[1]], t = [m[1], -m[0]], p = (u, yy) => [x + t[0] * u - m[0] * 0.03, yy, z + t[1] * u - m[1] * 0.03]; Q(p(-w / 2, y), p(w / 2, y), p(w / 2, y + h), p(-w / 2, y + h), [m[0], 0, m[1]], { color: STEEL, noSnow: true }); }
  }
  const SPEED = (v) => ({ bg: '#f6f6f2', border: '#17181a', draw: (c, W, Hh) => { c.strokeStyle = '#17181a'; c.lineWidth = W * 0.035; c.strokeRect(W * 0.05, W * 0.05, W * 0.9, Hh - W * 0.1); c.fillStyle = '#17181a'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `700 ${W * 0.22}px Archivo, Arial, sans-serif`; c.fillText('SPEED', W / 2, Hh * 0.17); c.fillText('LIMIT', W / 2, Hh * 0.35); c.font = `800 ${W * 0.56}px Archivo, Arial, sans-serif`; c.fillText(v, W / 2, Hh * 0.69); } });
  const octagon = (c, W, r, col) => { c.fillStyle = col; c.beginPath(); for (let i = 0; i < 8; i++) c.lineTo(W / 2 + r * Math.cos((i + 0.5) * Math.PI / 4), W / 2 + r * Math.sin((i + 0.5) * Math.PI / 4)); c.closePath(); c.fill(); };
  const STOP = { shape: true, bg: 'rgba(0,0,0,0)', res: 110, back: (c, W) => octagon(c, W, W * 0.53, STEEL), draw: (c, W) => {
    octagon(c, W, W * 0.53, '#f6f6f2'); octagon(c, W, W * 0.49, '#b3202a');
    c.fillStyle = '#f6f6f2'; c.font = `800 ${W * 0.34}px Archivo, Arial, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('STOP', W / 2, W * 0.52);
  } };
  const SHIELD = { bg: '#17181a', draw: (c, W, Hh) => {   // generic US route shield on a black square
    c.fillStyle = '#17181a'; c.fillRect(0, 0, W, Hh); c.fillStyle = '#f6f6f2'; c.beginPath(); c.moveTo(W * 0.5, Hh * 0.95);
    c.bezierCurveTo(W * 0.36, Hh * 0.84, W * 0.05, Hh * 0.82, W * 0.08, Hh * 0.52); c.bezierCurveTo(W * 0.09, Hh * 0.36, W * 0.16, Hh * 0.3, W * 0.07, Hh * 0.18);
    c.lineTo(W * 0.22, Hh * 0.05); c.quadraticCurveTo(W * 0.36, Hh * 0.13, W * 0.5, Hh * 0.05); c.quadraticCurveTo(W * 0.64, Hh * 0.13, W * 0.78, Hh * 0.05); c.lineTo(W * 0.93, Hh * 0.18);
    c.bezierCurveTo(W * 0.84, Hh * 0.3, W * 0.91, Hh * 0.36, W * 0.92, Hh * 0.52); c.bezierCurveTo(W * 0.95, Hh * 0.82, W * 0.64, Hh * 0.84, W * 0.5, Hh * 0.95); c.fill();
    c.fillStyle = '#17181a'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `800 ${Hh * 0.46}px Archivo, Arial, sans-serif`; c.fillText('41', W / 2, Hh * 0.5);
  } };
  function stop(x, z, n, streets = []) {
    flat(x, z, 0.07, streets.length ? 3.4 : 2.9); plate('stop', x, H(x, z) + 2.05, z, n, 0.8, 0.8, STOP);
    streets.forEach(([text, m], i) => plate('st' + text, x, H(x, z) + 3.0 + i * 0.27, z, m, 1.25, 0.25, { text, bg: '#14663e', fg: '#fff', weight: 700 }, true));
  }

  // ------------------------------------------------------------------ highway frame
  const cum = [0]; for (let i = 1; i < ROAD.length; i++) cum.push(cum[i - 1] + Math.hypot(ROAD[i][0] - ROAD[i - 1][0], ROAD[i][1] - ROAD[i - 1][1]));
  const at = (s, d = 0) => {
    let i = 1; while (i < ROAD.length - 1 && cum[i] < s) i++;
    const a = ROAD[i - 1], c = ROAD[i], L = cum[i] - cum[i - 1], t = [(c[0] - a[0]) / L, (c[1] - a[1]) / L], k = s - cum[i - 1];
    return { x: a[0] + t[0] * k - t[1] * d, z: a[1] + t[1] * k + t[0] * d, t };
  };
  const s0 = cum[14];                                   // (1330.6, 1043.3): the straight past Gateway, Krist and Holiday
  const sd = (s, d) => { const T = [0.7834, 0.6215]; return [ROAD[14][0] + T[0] * s - T[1] * d, ROAD[14][1] + T[1] * s + T[0] * d]; };
  const T = [0.7834, 0.6215], toRoad = [0.6215, -0.7834];
  const openBank = (a, c, d = 9) => { for (let s = a; s <= c; s += 2.5) { const p = at(s0 + s, d); gaps.push([p.x, p.z]); } };
  const rect = (sa, sb, da, db) => [sd(sa, da), sd(sb, da), sd(sb, db), sd(sa, db)];

  // ------------------------------------------------------------------ Gateway Apartments
  {
    const y0 = -6.2, wall = '#8d8175', roof = '#6d6864', navy = '#343c4b';
    const wing = (sa, sb, bays) => {
      const F = rectFront(rect(sa, sb, 28.4, 37), toRoad, y0), L = F.L;
      gable(F, { u0: 0, u1: L, o0: -8.6, o1: -1.5, eave: 2.75, rise: 1.7, over: 0.4, wall, roof });
      shedRoof(F, -0.4, L + 0.4, 2.83, -1.2, 2.45, 0.7, roof);
      F.box(0, L, -3, 0.02, -1.5, 0.3, { color: '#a3a5a6' });
      const w = L / bays;
      for (let i = 0; i < bays; i++) {
        const u = w * (i + 0.5), m = i % 2 ? 1 : -1;     // mirrored pairs: door, then a three-part window
        F.window(u - m * 1.05, 0.75, 1.9, 1.35, { mull: [3, 1], out: -1.5, frame: WHITE });
        F.door(u + m * 0.95, { w: 0.9, h: 2.05, color: WHITE, out: -1.5, glass: '#59636e', emit: 0.15 });
        const p = w * i + 0.15;                          // white wrought-iron post: two bars and scroll rungs
        for (const e of [0, 0.32]) F.box(p + e, p + e + 0.05, 0, 2.5, 0.05, 0.1, { color: WHITE, noSnow: true });
        for (let k = 0; k < 5; k++) F.box(p + 0.05, p + 0.32, 0.25 + k * 0.5, 0.3 + k * 0.5, 0.05, 0.1, { color: WHITE, noSnow: true });
      }
    };
    wing(-41, 11.3, 11); wing(-86, -50, 8);
    const F = rectFront(rect(-50, -41, 27.4, 38), toRoad, y0), L = F.L;
    gable(F, { u0: 0, u1: L, o0: -10.6, o1: -1.2, eave: 4.5, rise: 1.7, ridge: 'v', over: 0.7, wall: navy, roof });
    shedRoof(F, -1.2, L + 1.2, 3.7, -1.2, 2.6, 1.3, '#4a4d53');
    F.panel(0.4, L - 0.4, 0, 2.5, -1.15, { color: '#59564f', noSnow: true });
    F.windows({ us: [2, 4.4], y: 0.4, w: 2.1, h: 1.9, mull: [2, 1], out: -1.12, frame: '#4b4a45', emit: 0.3 }); F.door(6.9, { out: -1.12, color: WHITE });
    F.windows({ us: [L * 0.34, L * 0.68], y: 4.35, w: 1.2, h: 0.95, mull: [2, 1], out: -1.2, frame: '#23262c' });
    for (const u of [0.1, L / 2, L - 0.3]) F.box(u, u + 0.12, 0, 2.6, 0.6, 0.66, { color: WHITE, noSnow: true });
    lot((u, v) => sd(lerp(-86, 11, u), lerp(12.5, 28, v)), 32, 5, (u, v) => { const p = sd(lerp(-86, 11, u), 12.5); return lerp(H(...p), y0 - 0.12, Math.min(1, v * 1.15)); });
    for (const s of [-70, -4]) { lot((u, v) => sd(lerp(s - 5, s + 5, u), lerp(6.4, 13, v)), 3, 2); openBank(s - 4, s + 4.5); }
    [[-78, '#8d959c'], [-58, '#2c2f33'], [-54, '#23262b'], [-36, '#28407c'], [-32, '#c9ccce'], [-28, '#5c2a28']].forEach(([s, c]) => { const p = sd(s, 22.5); car(p[0], p[1], Math.atan2(-toRoad[1], -toRoad[0]) + 0.05, c, Math.max(H(...p) + 0.1, y0 - 1.25)); });
  }

  // ------------------------------------------------------------------ Krist gas station
  {
    const id = '707965994', brick = '#7d6150', red = '#b8242c', navy = '#23336e';
    const strip = (label) => (c, W, Hh) => {
      c.fillStyle = red; c.fillRect(0, 0, W, Hh); c.lineWidth = Hh * 0.2;
      [['#f4f4f0', 0.2], [navy, 0.5], ['#f4f4f0', 0.8], [navy, 1.1]].forEach(([col, k]) => { c.strokeStyle = col; c.beginPath(); c.moveTo(Hh * k, Hh * 1.1); c.lineTo(Hh * (k + 1.1), -Hh * 0.1); c.stroke(); });
      c.fillStyle = '#f4f4f0'; c.font = `800 ${Hh * 0.6}px Archivo, Arial, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(label, W * 0.56, Hh * 0.53);
    };
    const { y0 } = S.shell(id, { h: 4.3, front: [-T[0], -T[1]], wall: brick, parapet: 0.35, roof: '#9a9893' }), F = S.front(id, [-T[0], -T[1]]);
    F.storefront({ u0: 5.2, u1: 14.6, h: 2.7, bulk: 0.6, bulkColor: brick, frame: red, transom: 0, doors: [0.5], doorColor: red, pane: 1.9 });
    F.sign({ y: 3.0, w: F.L + 0.2, h: 1.6, out: 0.35, edge: red, res: 40, draw: strip('Krist Food Mart') });
    F.canopy({ u0: 0, u1: F.L, y: 2.92, h: 0.1, depth: 1.1, color: red, lit: true });
    F.box(1.2, 4.4, 0, 1.75, 0.05, 0.75, { color: '#c9ccce' });                                    // ice and propane lockers
    F.panel(1.35, 2.7, 0.2, 1.6, 0.77, { color: '#dfe6ea', noSnow: true }); F.panel(2.85, 4.25, 0.2, 1.6, 0.77, { color: '#8d9499', noSnow: true });
    const R = S.front(id, toRoad); R.y0 = y0; R.sign({ y: 3.0, w: R.L, h: 1.6, out: 0.3, edge: red, res: 36, draw: strip('Krist') });
    // forecourt on fill, reached by a drive that climbs along the slope
    lot((u, v) => sd(lerp(48, 90.8, u), lerp(20, 45, v)), 14, 9, () => y0 - 0.04);
    lot((u, v) => { const lo = sd(lerp(-0.5, 12, u), 6.3), hi = sd(48.4, lerp(34, 22, u)); return [lerp(lo[0], hi[0], v), lerp(lo[1], hi[1], v)]; }, 4, 16, (u, v) => lerp(H(...sd(6, 7)), y0 - 0.04, Math.max(0, v * 1.12 - 0.06) > 1 ? 1 : Math.max(0, v * 1.12 - 0.06)));
    openBank(0, 13);
    // canopy: two islands
    const C = rectFront(rect(61, 78, 26, 35.5), [-T[0], -T[1]], y0), D = C.L, B = 17;
    C.box(0, D, 4.5, 5.5, -B, 0, { color: red }); C.canopy({ u0: 0.3, u1: D - 0.3, y: 4.48, h: 0.05, depth: -0.3 });
    Q(C._v(0.3, 4.47, -0.3), C._v(D - 0.3, 4.47, -0.3), C._v(D - 0.3, 4.47, -B + 0.3), C._v(0.3, 4.47, -B + 0.3), [0, -1, 0], { color: '#f4f1e8', emit: 0.55, noSnow: true });
    for (const [n, sa, sb, da, db] of [[[-T[0], -T[1]], 61, 78, 26, 35.5], [toRoad, 61, 78, 26, 35.5], [T, 61, 78, 26, 35.5]]) { const f = rectFront(rect(sa, sb, da, db), n, y0); f.sign({ y: 4.5, w: f.L, h: 1.0, out: 0.05, edge: red, res: 34, draw: strip('Krist') }); }
    for (const o of [-4, -13]) {
      for (const u of [2.4, D - 2.4]) { C.box(u - 0.15, u + 0.15, -0.1, 4.5, o - 0.15, o + 0.15, { color: WHITE }); }
      C.box(1.2, D - 1.2, -0.1, 0.18, o - 0.55, o + 0.55, { color: '#a3a5a6' });
      for (const u of [3.6, D - 3.6]) {
        C.box(u - 0.45, u + 0.45, 0.18, 1.9, o - 0.28, o + 0.28, { color: '#e4e4e0' }); collide(C, u - 0.45, u + 0.45, o - 0.28, o + 0.28, -0.2, 1.9);
        C.panel(u - 0.3, u + 0.3, 1.2, 1.65, o + 0.3, { color: '#20262c', noSnow: true, emit: 0.2 }); C.panel(u - 0.45, u + 0.45, 1.68, 1.9, o + 0.3, { color: navy, noSnow: true });
      }
    }
    const kc = sd(69, 33.5); car(kc[0], kc[1], Math.atan2(T[1], T[0]), '#7a2f2b', y0);
    // two-post price sign by the drive, readable from both directions
    const p = at(s0 + 20, 12.5), g = H(p.x, p.z), n = [-T[0], -T[1]];
    for (const k of [-1.15, 1.15]) b.box({ x: p.x - T[1] * k, z: p.z + T[0] * k, y: g - 1, w: 0.16, d: 0.16, h: 8.6, color: '#c9ccce', noSnow: true });
    plate('kristpole', p.x, g + 3.1, p.z, n, 2.15, 4.5, { res: 60, draw: (c, W, Hh) => {
      const box = (y, h, bg) => { c.fillStyle = bg; c.fillRect(0, y * Hh, W, h * Hh); }, txt = (t, x, y, px, col, al = 'center') => { c.fillStyle = col; c.font = `800 ${px * W}px Archivo, Arial, sans-serif`; c.textAlign = al; c.textBaseline = 'middle'; c.fillText(t, x * W, y * Hh); };
      box(0, 1, '#c9ccce'); box(0.01, 0.4, '#f6f6f2'); txt('Krist', 0.5, 0.22, 0.36, '#24499a');
      box(0.42, 0.14, '#24499a'); txt('3.65', 0.36, 0.49, 0.25, '#ff5a3c'); txt('REG', 0.8, 0.49, 0.12, '#fff');
      box(0.57, 0.14, '#14663e'); txt('4.73', 0.36, 0.64, 0.25, '#7dff7a'); txt('DIESEL', 0.81, 0.64, 0.095, '#fff');
      box(0.73, 0.26, '#f6f6f2'); txt('GAS  BEER', 0.5, 0.8, 0.14, '#17181a'); txt('AND SNACKS', 0.5, 0.91, 0.13, '#17181a');
    } }, true);
  }

  // ------------------------------------------------------------------ Holiday Apartments
  {
    const y0 = -2.9, brick = '#6d4238', tan = '#b7a184', roof = '#55565a';
    const W = rectFront(rect(146, 177.2, 27.6, 36.6), toRoad, y0), L = W.L;
    gable(W, { u0: 0, u1: L, o0: -9, o1: -1.7, eave: 2.7, rise: 1.7, over: 0.4, wall: brick, roof });
    shedRoof(W, -0.4, L, 2.8, -1.4, 2.45, 0.5, roof);
    W.box(0, L, -3, 0.02, -1.7, 0.4, { color: '#dcdad4' });
    for (let i = 0; i < 7; i++) {
      const u = L * (i + 0.5) / 7;
      W.window(u - 1.1, 0.7, 1.9, 1.4, { mull: [3, 1], out: -1.7, frame: WHITE }); W.door(u + 0.75, { w: 0.9, h: 2.05, color: WHITE, out: -1.7, glass: '#59636e', emit: 0.15 });
      W.box(u + 1.75, u + 1.85, 0, 2.5, 0.15, 0.25, { color: WHITE, noSnow: true }); W.box(u - 1.9, u - 0.1, 0, 0.62, 0.05, 0.6, { color: '#8d6a44' });
    }
    const F = rectFront(rect(136, 146, 25.4, 37.4), toRoad, y0 - 0.75), B = F.L;
    gable(F, { u0: 0, u1: B, o0: -12, o1: -1.1, eave: 2.7, rise: 0.3, over: 0, wall: brick, roof });
    gable(F, { u0: 0, u1: B, o0: -12, o1: -0.95, eave: 5.7, rise: 1.75, ridge: 'v', over: 0.6, base: 2.75, wall: tan, roof });
    F.box(-1.1, B + 1.1, 2.65, 3.0, -1.1, 0.9, { color: WHITE });
    for (let k = 1; k < 7; k++) F.panel(0, B, 3 + k * 0.42, 3.03 + k * 0.42, -0.93, { color: '#94805f', noSnow: true });
    F.window(B * 0.47, 3.85, 4.4, 1.45, { mull: [4, 2], out: -0.92, frame: WHITE, fw: 0.14 });
    F.window(B * 0.54, 0.95, 3.4, 1.4, { mull: [3, 2], out: -1.1, frame: WHITE, fw: 0.14 }); F.panel(B * 0.54 - 1.75, B * 0.54 + 1.75, 0.25, 0.85, -1.05, { color: tan, noSnow: true });
    F.door(B * 0.24, { w: 1, h: 2.2, color: '#8d6a34', out: -1.1, glass: '#8d6a34', emit: 0 });
    F.box(B - 0.1, B + 1.3, -3, 7.9, -4.2, -2.0, { color: '#74443a' }); F.box(B - 0.2, B + 1.4, 7.9, 8.05, -4.3, -1.9, { color: '#5b3630' });
    F.sign({ u: B * 0.12, y: 1.9, w: 0.75, h: 0.24, out: -1.04, text: '47751', bg: '#14663e', fg: '#fff' });
    lot((u, v) => sd(lerp(133, 178, u), lerp(16.5, 27.6, v)), 15, 4, (u) => y0 - lerp(0.75, 0.5, u));
    lot((u, v) => { const hi = sd(177.6, lerp(17, 27, u)), lo = sd(lerp(211, 221, u), 6.4); return [lerp(lo[0], hi[0], v), lerp(lo[1], hi[1], v)]; }, 4, 14, (u, v) => lerp(H(...sd(216, 7)), y0 - 0.5, Math.min(1, v * 1.1)));
    openBank(211, 221);
    [[141, '#e4e6e6'], [156, '#5f1f26'], [163, '#4c5a66']].forEach(([s, c]) => { const p = sd(s, 21.8); car(p[0], p[1], Math.atan2(-toRoad[1], -toRoad[0]) - 0.1, c, y0 - 0.62); });
  }

  // ------------------------------------------------------------------ Sandpiper Townhomes
  {
    const drive = [0.848, 0.53], UNITS = 6;
    const siding = '#b7b4a6', cream = '#e9dfc2', brown = '#a8744f', roof = '#4b4b4e', fascia = '#4a342c';
    for (const id of TOWN) {
      const ne = id === '225699157' || id === '225699159';       // these two stand on the hill side and face the other row
      const F0 = S.front(id, ne ? [drive[1], -drive[0]] : [-drive[1], drive[0]]), L = F0.L, D = 11;
      const ga = F0.ground(0) + F0.y0, gb = F0.ground(L) + F0.y0, k = Math.abs(ga - gb) > 4.5 ? 3 : Math.abs(ga - gb) > 1.9 ? 2 : 1;
      for (let q = 0; q < k; q++) {
        const F = F0.part(L * q / k, L * (q + 1) / k), n = UNITS / k, w = F.L / n;
        F.y0 = lerp(ga, gb, (q + 0.5) / k) + 0.12;
        gable(F, { u0: 0, u1: F.L, o0: -D, o1: -2.8, eave: 5.4, rise: 1.9, over: 0.45, wall: siding, side: cream, gableTop: brown, roof, fascia });
        // ground floor in front of the upper wall: garage boxes with open entries between, under one long shed roof
        shedRoof(F, -0.45, F.L + 0.45, 3.75, -2.75, 2.75, 0.75, roof, fascia);
        for (let i = 0; i < n; i++) {
          const u = w * i, gw = 3.7;
          F.box(u, u + gw, -3, 3.0, -2.8, 0, { color: siding }); collide(F, u, u + gw, -2.8, 0, -3, 3);
          garage(F, u + gw / 2, 2.6, 2.2);
          F.box(u + gw, u + w, -3, 0.02, -2.8, 0, { color: '#a3a5a6' });
          F.door(u + w - 0.9, { w: 0.95, h: 2.05, color: '#6d3a30', out: -2.8, glass: '#59636e', emit: 0.3 });
          F.box(u + gw, u + w, 2.4, 2.75, -0.15, 0.02, { color: brown });
          for (const e of [0.12, gw - 0.12]) F.box(u + e - 0.09, u + e + 0.09, 1.6, 1.95, 0, 0.16, { color: '#1e1f22' });
          F.window(u + 1.0, 4.0, 0.6, 1.05, { mull: [1, 1], out: -2.8, frame: WHITE, fw: 0.12 }); F.window(u + w * 0.62, 4.0, 1.45, 1.05, { mull: [2, 1], out: -2.8, frame: WHITE, fw: 0.12 });
          if (i) F.box(u - 0.06, u + 0.06, 3.6, 5.4, -2.8, -2.75, { color: WHITE });
        }
        F.box(F.L - 0.14, F.L, -3, 2.9, -2.8, 0, { color: cream });
        const B = S.front([F.P(0, 0), F.P(F.L, 0), F.P(F.L, -D), F.P(0, -D)], [-F.n[0], -F.n[1]]); B.y0 = F.y0;
        for (let i = 0; i < n; i++) { const u = w * (i + 0.5); B.window(u - 1.2, 0.1, 1.8, 2.0, { mull: [2, 1], frame: WHITE }); B.window(u - 1.3, 3.7, 1.4, 1.2, { mull: [2, 1], frame: WHITE }); B.window(u + 1.4, 3.7, 1.4, 1.2, { mull: [2, 1], frame: WHITE }); }
        if (q === 0 || q === k - 1) for (let i = 0; i < n; i += 2) { const p = F.P(w * i + 1.9, 5.2); car(p[0], p[1], Math.atan2(F.n[1], F.n[0]), ['#2f7f93', '#b9bcbf', '#8f2a2a', '#3a3d42', '#dfe1e1'][(i + q + L | 0) % 5]); }
      }
      // parking from the garages to the drive, as in the photo
      const reach = (p) => Math.max(5, Math.abs((p[0] - 1459) * drive[1] - (p[1] - 1020) * drive[0]) - 1.0);
      const c0 = F0.P(0, 0.05), c1 = F0.P(L, 0.05), e1 = F0.P(L, reach(c1)), e0 = F0.P(0, reach(c0));
      for (let u = 0; u <= L; u += 2.5) for (const o of [2.2, 4.2, 6.2]) { const q = lerp(reach(c0), reach(c1), u / L) - o + 1; if (q > 2) gaps.push(F0.P(u, q)); }
      lot((u, v) => [lerp(lerp(c0[0], c1[0], u), lerp(e0[0], e1[0], u), v), lerp(lerp(c0[1], c1[1], u), lerp(e0[1], e1[1], u), v)], 18, 6);
    }
    // entrance: rock-faced block pylons, stop sign, 5 mph sign, spruces
    for (const [x, z, s] of [[1587.2, 1108.2, 1], [1594.4, 1097.2, -1]]) {
      const g = H(x, z); b.box({ x, z, y: g - 1, w: 1.6, d: 0.9, h: 3.1, rotY: -0.56, color: '#a07c62' }); b.box({ x: x - 1.6 * s * 0.53, z: z + 1.6 * s * 0.85, y: g - 1, w: 2.6, d: 1.6, h: 1.6, rotY: -0.56, color: '#8b6b55' });
      const tx = x - s * 0.53 * 7.5, tz = z + s * 0.85 * 7.5, tg = H(tx, tz) - 0.2;
      for (let k = 0; k < 5; k++) b.cylinder({ x: tx, z: tz, y: tg + 0.3 + k * 1.05, r: 2.0 - k * 0.38, rTop: 0, h: 1.9, seg: 9, color: '#5f7f7c' });
    }
    stop(1593.4, 1110.6, drive);
    flat(1596.8, 1099.6, 0.07, 2.8); plate('spd5', 1596.8, H(1596.8, 1099.6) + 1.95, 1099.6, drive, 0.6, 0.76, SPEED('5'));
  }

  // ------------------------------------------------------------------ Peace Evangelical Lutheran Church
  {
    const y0 = 15.5, siding = '#c8b89a', trim = '#5a3c2c', roof = '#5c5550', brick = '#c2a56c';
    // the old raised house, brown siding over tan brick, long side to the east
    const h = rectFront([[1127.2, 1128.6], [1134.3, 1128.6], [1134.3, 1149], [1127.2, 1149]], [1, 0], y0);
    gable(h, { u0: 0, u1: h.L, o0: -7.1, o1: 0, eave: 5.2, rise: 1.4, over: 0.6, wall: trim, roof });
    for (const [f, L] of [[h, h.L], [rectFront([[1127.2, 1128.6], [1134.3, 1128.6], [1134.3, 1149], [1127.2, 1149]], [-1, 0], y0), 20.4], [rectFront([[1127.2, 1128.6], [1134.3, 1128.6], [1134.3, 1149], [1127.2, 1149]], [0, -1], y0), 7.1], [rectFront([[1127.2, 1128.6], [1134.3, 1128.6], [1134.3, 1149], [1127.2, 1149]], [0, 1], y0), 7.1]]) {
      f.box(0, L, -2, 2.6, 0, 0.05, { color: brick });
      const n = Math.max(1, Math.round(L / 5)); f.windows({ n, y: 3.4, w: 1.9, h: 1.2, mull: [2, 1], frame: WHITE, fw: 0.16 }); f.windows({ n, y: 0.9, w: 1.6, h: 1.1, mull: [2, 1], out: 0.05, frame: WHITE });
    }
    b.box({ x: 1130.6, z: 1143, y: y0 + 5, w: 0.8, d: 1.1, h: 2.6, color: '#b9b2a3' });
    b.prism([[1134.2, 1134.3], [1140.5, 1134.3], [1140.5, 1149], [1134.2, 1149]], y0 - 2, y0 + 3.4, { color: siding, roofColor: roof });
    S.colliders.push({ ring: [[1134.2, 1134.3], [1140.5, 1134.3], [1140.5, 1149], [1134.2, 1149]], bottom: y0 - 2, top: y0 + 3.4 });
    // sanctuary: a wall rising to a tall glazed slot, then a separate slab with the cross, falling away
    const F = rectFront([[1140.4, 1132.4], [1156, 1132.4], [1156, 1149.1], [1140.4, 1149.1]], [1, 0], y0), L = F.L, a = 10.7, c = 13.2, D = 15.6;
    const prof = [[0, 5.2], [a, 8.0], [c, 8.7], [L, 7.4]];
    const wall = (u0, y0_, u1, y1_, o, n, col) => Q(F._v(u0, -2, o), F._v(u1, -2, o), F._v(u1, y1_, o), F._v(u0, y0_, o), n, { color: col });
    for (const [o, n] of [[0, [1, 0, 0]], [-D, [-1, 0, 0]]]) { wall(0, prof[0][1], a, prof[1][1], o, n, siding); wall(c, prof[2][1], L, prof[3][1], o, n, siding); if (o) wall(a, prof[1][1], c, prof[1][1], o, n, siding); }
    for (const [u, y, n] of [[0, prof[0][1], 1], [L, prof[3][1], -1]]) Q(F._v(u, -2, 0), F._v(u, -2, -D), F._v(u, y, -D), F._v(u, y, 0), [0, 0, n], { color: siding });
    Q(F._v(a, -2, 0), F._v(a, -2, -1.2), F._v(a, 8, -1.2), F._v(a, 8, 0), [0, 0, -1], { color: siding }); Q(F._v(c, -2, 0), F._v(c, -2, -1.2), F._v(c, 8.7, -1.2), F._v(c, 8.7, 0), [0, 0, 1], { color: siding });
    F.panel(a, c, -2, 8.0, -1.0, { color: trim, noSnow: true });
    for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) F.panel(a + 0.12 + j * 1.18, a + 1.2 + j * 1.18, 0.1 + i * 1.3, 1.25 + i * 1.3, -0.97, { color: '#5c7282', noSnow: true, emit: 0.35 });
    slab([F._v(-0.6, prof[0][1] + 0.05, 0.5), F._v(-0.6, prof[0][1] + 0.05, -D - 0.5), F._v(a + 0.1, 8.25, -D - 0.5), F._v(a + 0.1, 8.25, 0.5)], 0.22, roof, trim);
    slab([F._v(a, 8.05, -0.6), F._v(a, 8.05, -D - 0.5), F._v(c, 8.05, -D - 0.5), F._v(c, 8.05, -0.6)], 0.2, roof, trim);
    slab([F._v(c - 0.1, 8.95, 0.5), F._v(c - 0.1, 8.95, -D - 0.5), F._v(L + 0.6, 7.4, -D - 0.5), F._v(L + 0.6, 7.4, 0.5)], 0.22, roof, trim);
    Q(F._v(c - 0.02, 7.9, 0), F._v(c - 0.02, 7.9, -D), F._v(c - 0.02, 8.8, -D), F._v(c - 0.02, 8.8, 0), [0, 0, 1], { color: siding });
    F.box(c + 1.65, c + 1.83, 3.6, 7.0, 0, 0.12, { color: '#e8e4da' }); F.box(c + 0.9, c + 2.58, 5.8, 5.98, 0, 0.12, { color: '#e8e4da' });
    for (const n of [[0, 1], [0, -1]]) { const f = rectFront([[1140.4, 1132.4], [1156, 1132.4], [1156, 1149.1], [1140.4, 1149.1]], n, y0); f.windows({ n: 4, y: 2.4, w: 1.6, h: 1.3, mull: [2, 1], frame: trim }); }
    S.colliders.push({ ring: [F.P(0), F.P(L), F.P(L, -D), F.P(0, -D)], bottom: y0 - 2, top: y0 + 6.5 });
    const l0 = [[1158, 1148], [1177, 1148]], l1 = [[1158.5, 1119.3], [1173, 1125.6]];                  // parking off Woodmar Drive
    lot((u, v) => [lerp(lerp(l1[0][0], l1[1][0], u), lerp(l0[0][0], l0[1][0], u), v), lerp(lerp(l1[0][1], l1[1][1], u), lerp(l0[0][1], l0[1][1], u), v)], 8, 10);
    for (let k = 0; k <= 1; k += 0.15) gaps.push([lerp(1158, 1174, k), lerp(1121.3, 1127.8, k)]);
    car(1164, 1140, 0.05, '#4c5a66');
    const X = 1207, Z = 1149, g = H(X, Z);                        // timber-framed sign towards Mill Road
    for (const k of [-2.1, 2.1]) b.box({ x: X, z: Z + k, y: g - 1, w: 0.16, d: 0.16, h: 4.2, color: '#a98b58' }); b.box({ x: X, z: Z, y: g + 3.1, w: 0.16, d: 4.5, h: 0.16, color: '#a98b58' });
    plate('peace1', X, g + 2.2, Z, [1, 0], 4.0, 0.6, { text: 'PEACE EV. LUTHERAN CHURCH', bg: '#3a2418', fg: '#f4f1e8', res: 80 }, true);
    plate('peace2', X, g + 1.65, Z, [1, 0], 3.2, 0.42, { text: 'SUNDAY WORSHIP', bg: '#3a2418', fg: '#f4f1e8', res: 60 }, true);
  }

  // ------------------------------------------------------------------ plain low buildings (inferred)
  for (const [id, [nx, nz, eave, rise, wall, roof, doors, wins, text]] of Object.entries(PLAIN)) {
    const ring = kit.footprint(id); if (!ring) continue;
    const { c, u, v, hu, hv } = kit.obb(ring), corner = (a, e) => [c[0] + u[0] * hu * a + v[0] * hv * e, c[1] + u[1] * hu * a + v[1] * hv * e], box = [corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1)];
    const dirs = [u, [-u[0], -u[1]], v, [-v[0], -v[1]]].sort((p, q) => q[0] * nx + q[1] * nz - p[0] * nx - p[1] * nz), n = dirs[0];
    const F = S.front(box, n), long = Math.abs(n[0] * u[0] + n[1] * u[1]) < 0.5, D = (long ? hv : hu) * 2; F.y0 = Math.max(F.y0, kit.building(id).p);
    gable(F, { u0: 0, u1: F.L, o0: -D, o1: 0, eave, rise, ridge: long ? 'u' : 'v', over: 0.4, wall, roof, fascia: '#d5d3cc' });
    F.box(0, F.L, -1, 0.9, 0, 0.05, { color: '#7d7a75' });
    const span = F.L * 0.55, w = Math.min(3.4, span / doors - 0.7);
    for (let i = 0; i < doors; i++) garage(F, F.L - 0.8 - span * (i + 0.5) / doors, w, 3.0, 0.05);
    F.door(F.L * 0.07 + 0.6, { out: 0.05, color: WHITE });
    if (wins) F.windows({ n: Math.min(3, wins), u0: F.L * 0.07 + 1.4, u1: F.L * 0.43, y: 1.1, w: 1.2, h: 1.2, out: 0.05, frame: WHITE });
    if (wins > 3) F.windows({ n: wins, y: 3.55, w: 1.2, h: 1.1, frame: WHITE });
    const B = S.front(box, [-n[0], -n[1]]); B.y0 = F.y0; B.windows({ n: Math.max(2, wins), y: 1.2, w: 1.2, h: 1.2, frame: WHITE });
    if (text) F.sign({ u: F.L * 0.26, y: 3.4, w: 8, h: 1.0, text, bg: '#4a2f1c', fg: '#f2c230' });
  }

  // ------------------------------------------------------------------ roadside
  const side = kit.game.world.roads.filter(q => q.k === 'road' && q.hw !== 'trunk').map(q => ({ w: q.w / 2 + 1.6, p: undm(q.p) })).filter(q => q.p.some(([x, z]) => x > 500 && x < 1850 && z > 200 && z < 1450));
  const onSideRoad = (x, z) => side.some(q => q.p.some((c, i) => {
    if (!i) return false; const a = q.p[i - 1], dx = c[0] - a[0], dz = c[1] - a[1], k = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1)));
    return Math.hypot(x - a[0] - dx * k, z - a[1] - dz * k) < q.w;
  }));
  const inHouse = (x, z) => kit.game.buildings.near(x, z, []).some(q => pointIn(q.ring, x, z));
  const END = cum[cum.length - 1] - 45, blocked = (x, z, m = 0) => onSideRoad(x, z) || inHouse(x, z) || lots.some(r => pointIn(r, x, z) || (m && [[m, 0], [-m, 0], [0, m], [0, -m]].some(o => pointIn(r, x + o[0], z + o[1]))));
  // utility line on the hill side, in line with the poles OSM maps from (1700, 1343) on
  {
    const poles = [];
    for (let s = 95; s < END - 20; s += 43) for (const k of [0, 6, -6, 12, -12, 17]) { const p = at(s + k, 14); if (!blocked(p.x, p.z, 2)) { poles.push(p); break; } }
    for (const [x, z] of [[1700, 1343], [1730, 1360], [1758, 1376]]) poles.push({ x, z, t: [0.87, 0.5] });
    const tips = poles.map((p, i) => {
      const g = H(p.x, p.z), n = [-p.t[1], p.t[0]], a = Math.atan2(-n[1], n[0]);
      b.cylinder({ x: p.x, z: p.z, y: g - 1, r: 0.17, rTop: 0.11, h: 11.5, seg: 6, color: WOOD, noSnow: true }); b.box({ x: p.x, z: p.z, y: g + 9.6, w: 2.4, d: 0.12, h: 0.14, rotY: a, color: WOOD });
      if (i % 3 === 1) b.cylinder({ x: p.x + p.t[0] * 0.4, z: p.z + p.t[1] * 0.4, y: g + 8.0, r: 0.26, h: 0.9, seg: 8, color: '#9aa0a5' });
      S.colliders.push({ ring: [[-0.2, -0.2], [0.2, -0.2], [0.2, 0.2], [-0.2, 0.2]].map(q => [p.x + q[0], p.z + q[1]]), bottom: g - 1, top: g + 10.5, tag: 'us41-pole' });
      return [-1.1, 0, 1.1].map(k => [p.x + n[0] * k, g + 9.85, p.z + n[1] * k]).concat([[p.x + n[0] * 0.14, g + 7.4, p.z + n[1] * 0.14]]);
    });
    for (let i = 1; i < tips.length; i++) for (let w = 0; w < 4; w++) {
      const A = tips[i - 1][w], C = tips[i][w], th = w === 3 ? 0.045 : 0.022, pt = (k) => [lerp(A[0], C[0], k), lerp(A[1], C[1], k) - 4 * 0.75 * k * (1 - k), lerp(A[2], C[2], k)];
      const nx = C[2] - A[2], nz = A[0] - C[0];
      for (let k = 0; k < 6; k++) { const p = pt(k / 6), q = pt((k + 1) / 6), up = (v, e) => [v[0], v[1] + e, v[2]]; for (const s of [1, -1]) Q(up(p, -th), up(q, -th), up(q, th), up(p, th), [nx * s, 0, nz * s], { color: '#26282b', noSnow: true }); }
    }
  }
  // W-beam guardrail on the canal side, where the ground drops away
  for (const [a, e] of [[285, 560], [610, 905], [1500, END]]) for (let s = a; s < e; s += 4) {
    const p = at(s, -6.8), q = at(Math.min(e, s + 4), -6.8), y = H(p.x, p.z), y2 = H(q.x, q.z), v = (o, h, yy, k) => [o.x + o.t[1] * k, yy + h, o.z - o.t[0] * k];
    for (const [h0, h1, k0, k1] of [[0.5, 0.6, 0, -0.07], [0.6, 0.7, -0.07, 0], [0.7, 0.8, 0, -0.07], [0.8, 0.88, -0.07, 0]]) {
      Q(v(p, h0, y, k0), v(q, h0, y2, k0), v(q, h1, y2, k1), v(p, h1, y, k1), [-p.t[1], 0, p.t[0]], { color: '#b4b8bb', noSnow: true });
      Q(v(p, h0, y, k0), v(q, h0, y2, k0), v(q, h1, y2, k1), v(p, h1, y, k1), [p.t[1], 0, -p.t[0]], { color: '#8d9194', noSnow: true });
    }
    const m = at(s, -6.98); b.box({ x: m.x, z: m.z, y: y - 0.6, w: 0.15, d: 0.15, h: 1.45, color: '#7d6a55' });
    S.colliders.push({ ring: [[p.x, p.z], [q.x, q.z], [q.x + q.t[1] * 0.25, q.z - q.t[0] * 0.25], [p.x + p.t[1] * 0.25, p.z - p.t[0] * 0.25]], bottom: Math.min(y, y2) - 0.5, top: (y + y2) / 2 + 0.88, tag: 'us41-rail' });
  }
  // orange snow stakes with a reflective band, both shoulders
  for (let s = 60; s < END; s += 48) for (const d of [7.1, -7.1]) {
    const p = at(s + (d > 0 ? 0 : 24), d); if (blocked(p.x, p.z, 1)) continue;
    const g = H(p.x, p.z); b.cylinder({ x: p.x, z: p.z, y: g - 0.3, r: 0.035, h: 2.7, seg: 5, color: '#e8641e', noSnow: true }); b.cylinder({ x: p.x, z: p.z, y: g + 2.0, r: 0.045, h: 0.28, seg: 5, color: '#f7f7f2', emit: 0.25, noSnow: true });
  }
  // signs: d > 0 is the outbound (US-41 south) shoulder, d < 0 the inbound one
  const post = (s, out, draw) => { const p = at(s, out ? 8.6 : -8.6), n = out ? [-p.t[0], -p.t[1]] : p.t, g = H(p.x, p.z); flat(p.x, p.z, 0.09, 4.2); draw(p.x, g, p.z, n); };
  const route = (dir) => (x, g, z, n) => { plate('us41', x, g + 2.7, z, n, 0.9, 0.9, SHIELD); plate(dir, x, g + 3.65, z, n, 0.9, 0.42, { text: dir, bg: '#f6f6f2', fg: '#17181a', border: '#17181a' }); };
  const speed = (v) => (x, g, z, n) => plate('spd' + v, x, g + 2.75, z, n, 0.95, 1.2, SPEED(v));
  post(150, true, route('SOUTH')); post(1040, true, route('SOUTH')); post(1300, true, route('SOUTH')); post(1390, false, route('NORTH')); post(935, false, route('NORTH')); post(430, false, route('NORTH'));
  post(330, true, speed('45')); post(1000, true, speed('55')); post(1470, true, speed('55')); post(1010, false, speed('45')); post(600, false, speed('45')); post(1440, false, speed('55'));
  // stop and street-name signs at the OSM stop nodes, set to the right of the approach
  const along = [T[0], T[1]];
  stop(1421.5, 1099.6, [0.96, -0.28], [['Sandpiper Dr', [T[1], -T[0]]], ['US-41', along]]);
  stop(1609, 1241, [0.05, -1], [['Sandpiper Dr', [T[1], -T[0]]]]);
  stop(1222, 962, [-0.22, 0.97], [['Mill Rd', along]]);
  stop(1559.5, 1173, [0.66, 0.75]);
  // hydrants mapped in OSM, each with a tall flag for the plows
  for (const [x, z] of [[1331, 1077], [1442, 1037], [1574, 1128], [1238, 832]]) {
    const g = H(x, z); b.cylinder({ x, z, y: g - 0.3, r: 0.13, h: 1.0, seg: 8, color: '#b3202a' }); b.cylinder({ x, z, y: g + 0.7, r: 0.15, rTop: 0.04, h: 0.16, seg: 8, color: '#b3202a' });
    b.box({ x, z, y: g + 0.38, w: 0.42, d: 0.13, h: 0.13, color: '#b3202a' }); b.box({ x: x + 0.2, z, y: g, w: 0.03, d: 0.03, h: 2.1, color: '#e8641e', noSnow: true }); b.box({ x: x + 0.32, z, y: g + 1.85, w: 0.22, d: 0.02, h: 0.22, color: '#e8641e', noSnow: true });
  }
  // mailboxes on Sandpiper Drive and by the houses near the highway
  for (const [x, z, a] of [[1507, 1139.5, 0.5], [1508.2, 1140.2, 0.5], [1598, 1127, -0.84], [1641, 1078, -0.86], [1642, 1076.9, -0.86], [1657, 1059, -0.86]]) {
    const g = H(x, z); b.box({ x, z, y: g - 0.4, w: 0.1, d: 0.1, h: 1.5, color: WOOD }); b.box({ x, z, y: g + 1.1, w: 0.24, d: 0.5, h: 0.26, rotY: -a, color: x < 1600 ? '#22252a' : '#c9ccce' });
  }

  S.spots.downtownDoors.push(...gaps);        // main.js opens the plow banks at every *Doors point
  return S.finish('us41-east');
}
