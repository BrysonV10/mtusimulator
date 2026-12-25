// College Avenue (US-41) and the last blocks of Shelden, x -1380 .. -400.
//
// PHOTO-BACKED (reference photos listed in data/raw/photos/college-ave/SOURCES.md; "CK" = Carnegie Museum of the Keweenaw
// "explore" pages, "OCH" = Michigan Tech off-campus housing listings):
//   909 / 911 / 913   CK winter photo: slate gable house with a small entry porch, brown gambrel boarding house, white gable
//                     house with a screened porch. Which footprint carries which number is inferred from the house count.
//   916 Alpha Sigma Tau (CK), 918 Lambda Chi Alpha "Big Pink" (CK; rebuilt after the 2022 fire), 1001 (OCH), 1009 Delta Zeta (CK),
//   1015 Alpha Gamma Delta (CK), 1017 Dickens house (CK), 1019 Delta Phi Epsilon (CK), 1020 Sigma Tau Gamma (CK),
//   1101 Delta Upsilon (CK), 1114 Kataluma (OCH), 1202 townhomes (OCH), 1206 Sigma Pi (CK), 1210 Beta Sigma Theta (CK),
//   1300-1302 (CK), 1304 Tau Kappa Epsilon (CK), 1308 The Neighbors (OCH), Isle Royale NP visitor center (nps.gov).
//   Dee Stadium (Commons + Visit Keweenaw drone photo) and Hampton Inn (the same drone photo for the canal side and west end; the
//   street side follows the 2020 rendering in the Mining Gazette, not a photo).
//   Distant views only: 901 (background of a Miner statue photo), Subway (background of waterfront photos).
// INFERRED, no photo found: the remaining College Avenue houses, 1014, Good Shepherd church, 1104, 1108-1112, Flagstar, and on
//   Shelden the post office, 709, Copper Poppy, 708-710, Biggby / Jimmy John's, Keweenaw Gem & Gift, Krist. Kept plain.
//
// house(id, dir) gives a frame seen from the street: u = metres from the left, v = metres back from the frontmost line,
// y = metres above the ground in front. Masses, roofs, dormers, turrets, bays and porches are all placed in that frame.
import { makeStreet } from './storefront.js';

const ID = {
  h901: '1355690209', h905: '1355690208', h907: '1355690207', h909: '1355690206', h911: '1355690204', h913: '1355690203',
  ast: '225600605', lca: '224160224', h1001: '1355690202', h1007: '1355690201', dz: '838290520', h1010: '1355690303', unite: '508512812',
  agd: '1355690153', h1017: '227890205', dphie: '224057939', stg: '224057936', church: '224057934', du: '227890207', h1103: '227890208',
  h1105: '227890209', a1104: '224057937', h1106: '224057942', a1110: '224057938', h1107: '224160986', h1111: '224160984', h1115: '224160982',
  kat: '224057941', tkp: '224057722', t1202: '224057711', t1202b: '224057712', a1203: '224057710', h1205: '224057720', h1207: '224057721',
  h1213: '224057719', spi: '224057713', bst: '224057714', h1300: '224057715', tke: '224057718', h1306: '224057717', nei: '224057716', bank: '211215560',
  post: '224057647', s709: '224057648', biggby: '224057643', gem: '224057642', subway: '235892679', poppy: '235892660', s710: '225263508',
  hampton: '224160217', krist: '224160218', kristCan: '830430098', irnp: '225605074', dee: '211221184',
};
export const meta = { id: 'college-ave', name: 'College Avenue', replaces: Object.values(ID) };

const RF = { grey: '#5d6166', dark: '#3f4247', brown: '#6d5146', red: '#7d2a20', green: '#4c6650' };
const BRICK = '#7b4334', STONE = '#7b4c40', LATTICE = '#dcdad2';

// Greek capitals as strokes in a 0.8 x 1 box
const arc = (cx, cy, rx, ry, a0, a1, n = 8) => Array.from({ length: n + 1 }, (_, i) => { const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180; return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)]; });
const GLYPH = {
  A: [[[0, 0], [0.4, 1], [0.8, 0]], [[0.17, 0.34], [0.63, 0.34]]], S: [[[0.78, 1], [0.02, 1], [0.44, 0.5], [0.02, 0], [0.78, 0]]],
  T: [[[0, 0.95], [0.8, 0.95]], [[0.4, 0.95], [0.4, 0]]], L: [[[0, 0], [0.4, 1], [0.8, 0]]], X: [[[0.05, 0], [0.75, 1]], [[0.05, 1], [0.75, 0]]],
  D: [[[0, 0.04], [0.4, 1], [0.8, 0.04], [0, 0.04]]], Z: [[[0.05, 0.95], [0.75, 0.95], [0.05, 0.05], [0.75, 0.05]]], G: [[[0.12, 0], [0.12, 0.95], [0.72, 0.95]]],
  F: [arc(0.4, 0.5, 0.36, 0.27, 0, 360, 12), [[0.4, 0], [0.4, 1]]], E: [[[0.7, 0.95], [0.12, 0.95], [0.12, 0.05], [0.7, 0.05]], [[0.12, 0.5], [0.6, 0.5]]],
  U: [[[0.05, 1], [0.4, 0.5], [0.75, 1]], [[0.4, 0.5], [0.4, 0]]], P: [[[0.12, 0], [0.12, 1]], [[0.68, 0], [0.68, 1]], [[0, 0.95], [0.8, 0.95]]],
  B: [[[0.12, 0], [0.12, 1]], [[0.12, 0.95], [0.45, 0.95], [0.6, 0.78], [0.45, 0.54], [0.12, 0.54]], [[0.45, 0.54], [0.68, 0.3], [0.48, 0.05], [0.12, 0.05]]],
  // plain letters for the Dee: d stands for a capital D
  d: [[[0.12, 0.03], [0.12, 0.97]], [[0.12, 0.95], [0.36, 0.95], [0.62, 0.78], [0.7, 0.5], [0.62, 0.22], [0.36, 0.05], [0.12, 0.05]]], t: [[[0.35, 1], [0.35, 0.05], [0.6, 0.05]], [[0.12, 0.7], [0.62, 0.7]]],
  h: [[[0.14, 0], [0.14, 1]], [[0.14, 0.6], [0.45, 0.68], [0.62, 0.52], [0.62, 0]]], e: [[[0.14, 0.36], [0.66, 0.36], [0.6, 0.6], [0.4, 0.68], [0.2, 0.58], [0.13, 0.34], [0.22, 0.1], [0.42, 0.03], [0.64, 0.12]]],
  O: [arc(0.4, 0.5, 0.36, 0.45, 0, 360, 12), [[0.2, 0.5], [0.6, 0.5]]], K: [[[0.12, 0], [0.12, 1]], [[0.7, 1], [0.12, 0.45]], [[0.3, 0.6], [0.72, 0]]],
};

export function build(kit) {
  const S = makeStreet(kit, { atlas: 1536 }), { b, Q } = S;
  const Front = S.front(ID.ast, 'S').constructor;
  // the kit's sign resolution would overfill the atlas with this many boards: draw them a little coarser
  const kitSign = Front.prototype.sign;
  Front.prototype.sign = function (o) { kitSign.call(this, { res: Math.min(80, 300 / o.w, 150 / o.h), ...o }); };   // Front is private to this makeStreet() call
  const add = (p, q, k = 1) => [p[0] + q[0] * k, p[1] + q[1] * k], neg = (p) => [-p[0], -p[1]];

  function letters(f, text, { u, y, h = 1, color, gap = 1.05, drop = 0, sw = 0.19, out = 0.07 }) {
    const c = { color, noSnow: true };
    [...text].forEach((ch, i) => {
      const x = u + i * h * gap, yy = y - drop * i;
      for (const s of GLYPH[ch]) for (let k = 0; k < s.length - 1; k++) {
        const [p, q] = [s[k], s[k + 1]], L = Math.hypot(q[0] - p[0], q[1] - p[1]), e = sw * 0.4 / L, dx = q[0] - p[0], dy = q[1] - p[1], nx = -dy / L * sw / 2, ny = dx / L * sw / 2;
        const at = (a, s2) => f._v(x + (p[0] + dx * a + nx * s2) * h, yy + (p[1] + dy * a + ny * s2) * h, out);
        Q(at(-e, -1), at(1 + e, -1), at(1 + e, 1), at(-e, 1), [f.n[0], 0, f.n[1]], c);
      }
    });
  }

  // ---------------------------------------------------------------------------------------------- the house builder
  function house(id, dir, { fd = 0.8, wall = '#cfc8b8', trim = '#ece8de', roof = RF.grey, found = '#8b8780', win = {}, lift = 0 } = {}) {
    const ring = Array.isArray(id) ? id : kit.footprint(id); if (!ring) throw new Error('no footprint ' + id);
    const n = S.front(ring, dir).n, t = [n[1], -n[0]];
    const us = ring.map(p => p[0] * t[0] + p[1] * t[1]), vs = ring.map(p => p[0] * n[0] + p[1] * n[1]);
    const a = Math.min(...us), c = Math.max(...vs), L = Math.max(...us) - a, D = c - Math.min(...vs);
    const O = [t[0] * a + n[0] * c, t[1] * a + n[1] * c];
    const h = frame(O, t, n, L, D);
    h.y0 = kit.heightAt(...add(h.P(L / 2, 0), n, 0.6)) + lift;       // lift: houses that stand level with the sidewalk above a falling yard
    h.lo = Math.min(...ring.map(p => kit.heightAt(p[0], p[1]))) - h.y0 - 1.2; h.tag = Array.isArray(id) ? undefined : id;
    return Object.assign(h, { fd, wall, trim, roof, found, win: { frame: trim, fw: 0.13, ...win } });
  }
  function frame(O, t, n, L, D) {
    const h = { O, t, n, L, D, P: (u, v) => [O[0] + t[0] * u - n[0] * v, O[1] + t[1] * u - n[1] * v] };
    h.at = (v) => { const f = new Front(h.P(0, v), h.P(L, v), n, h.y0); return f; };                       // plane facing the street, f.u = house u
    h.right = (u) => new Front(h.P(u, 0), h.P(u, D), t, h.y0);                                            // right side, f.u = v
    h.left = (u) => new Front(h.P(u, D), h.P(u, 0), neg(t), h.y0);                                        // left side, f.u = D - v
    h.back = (v) => new Front(h.P(L, v), h.P(0, v), neg(n), h.y0);
    h.V = (u, v, y) => { const p = h.P(u, v); return [p[0], h.y0 + y, p[1]]; };
    return h;
  }
  const rect = (h, u0, u1, v0, v1) => [h.P(u0, v0), h.P(u1, v0), h.P(u1, v1), h.P(u0, v1)];
  const collide = (h, ring, bottom, top) => S.colliders.push({ ring, bottom: h.y0 + bottom, top: h.y0 + top, tag: h.tag });

  // A block with four walls and a roof. roof: gableF (gable to the street), gableS (gables at the sides), gambrelF, gambrelS, hip, mansard, shed, flat, none
  function mass(h, { u0 = 0, u1 = h.L, v0 = 0, v1 = h.D, y0, y1, roof = 'gableF', pitch = 0.9, over = 0.45, wall = h.wall, upper, split, gw, belt, corner = false, solid = true, rise, bare = 0.8, color = h.roof, trim = h.trim, cap = true }) {
    const base = y0 ?? h.lo, V = h.V, n3 = [h.n[0], 0, h.n[1]], t3 = [h.t[0], 0, h.t[1]], m3 = n3.map(x => -x), l3 = t3.map(x => -x);
    const sides = [[u0, v0, u1, v0, n3], [u1, v0, u1, v1, t3], [u1, v1, u0, v1, m3], [u0, v1, u0, v0, l3]];
    const cuts = [[base, y0 == null ? h.fd : base, h.found], [y0 == null ? h.fd : base, split ?? y1, wall], [split ?? y1, y1, upper ?? wall]];
    for (const [a, c, d, e, n] of sides) for (const [p, q, col] of cuts) if (q - p > 0.01) Q(V(a, c, p), V(d, e, p), V(d, e, q), V(a, c, q), n, { color: col });
    const f = h.at(v0), r = h.right(u1), l = h.left(u0), T = { color: trim };
    if (belt) for (const y of [belt].flat()) { f.box(u0 - 0.04, u1 + 0.04, y, y + 0.24, 0, 0.07, T); r.box(v0, v1, y, y + 0.24, 0, 0.07, T); l.box(h.D - v1, h.D - v0, y, y + 0.24, 0, 0.07, T); }
    if (corner) { const lo = y0 ?? h.fd; for (const [a, c] of [[u0, u0 + 0.22], [u1 - 0.22, u1]]) f.panel(a, c, lo, y1, 0.02, T); r.panel(v0, v0 + 0.22, lo, y1, 0.02, T); l.panel(h.D - v0 - 0.22, h.D - v0, lo, y1, 0.02, T); }
    if (solid) collide(h, rect(h, u0, u1, v0, v1), base, y1 + 0.3);
    const o = { u0, u1, v0, v1, y1, pitch, over, color, trim, gw: gw ?? upper ?? wall, bare, rise, h };
    if (roof === 'hip') return hip(o);
    if (roof === 'mansard') return mansard(o);
    if (roof === 'shed') return shed(o);
    if (roof === 'flat') { b.cap(rect(h, u0 - over, u1 + over, v0 - over, v1 + over), h.y0 + y1 + 0.25, { color }); slabEdge(o, y1, 0.25); return { top: y1 + 0.25 }; }
    if (roof === 'none') { if (cap) b.cap(rect(h, u0, u1, v0, v1), h.y0 + y1, { color }); return { top: y1 }; }
    return ridge(o, roof.endsWith('F') ? 'v' : 'u', roof.startsWith('gambrel') ? 'gambrel' : roof.startsWith('arch') ? 'arch' : 'gable');
  }
  // fascia and soffit round an eave
  function slabEdge({ u0, u1, v0, v1, over, trim, h }, y, t) {
    const R = [[u0 - over, v0 - over], [u1 + over, v0 - over], [u1 + over, v1 + over], [u0 - over, v1 + over]], N = [h.n, h.t, neg(h.n), neg(h.t)];
    R.forEach((p, i) => { const q = R[(i + 1) % 4]; Q(h.V(...p, y), h.V(...q, y), h.V(...q, y + t), h.V(...p, y + t), [N[i][0], 0, N[i][1]], { color: trim, noSnow: true }); });
    Q(h.V(...R[0], y), h.V(...R[1], y), h.V(...R[2], y), h.V(...R[3], y), [0, -1, 0], { color: trim, noSnow: true });
  }
  function ridge({ u0, u1, v0, v1, y1, pitch, over, color, trim, gw, bare, rise, h }, axis, kind) {
    const W = axis === 'v' ? u1 - u0 : v1 - v0, mid = axis === 'v' ? (u0 + u1) / 2 : (v0 + v1) / 2, a0 = (axis === 'v' ? v0 : u0), a1 = (axis === 'v' ? v1 : u1);
    const X = axis === 'v' ? (c, a, y) => h.V(mid + c, a, y) : (c, a, y) => h.V(a, mid + c, y);
    const cd = axis === 'v' ? h.t : neg(h.n), ad = axis === 'v' ? neg(h.n) : h.t, w = W / 2;
    let half;                                                       // wall profile from the eave to the ridge, c from -w to 0
    if (kind === 'gambrel') half = [[-w, y1], [-w * 0.66, y1 + w * 0.62], [0, y1 + w * 0.92]];
    else if (kind === 'arch') half = Array.from({ length: 5 }, (_, i) => [-w * Math.cos(i * Math.PI / 8), y1 + w * Math.sin(i * Math.PI / 8) * (rise ?? 1)]);
    else half = [[-w, y1], [0, y1 + (rise ?? w * pitch)]];
    const wallPts = [...half, ...half.slice(0, -1).reverse().map(([c, y]) => [-c, y])];
    // roof surface: 0.18 above the wall line, extended over the eave
    const s0 = (half[1][1] - half[0][1]) / (half[1][0] - half[0][0]), ex = kind === 'arch' ? 0.12 : over, th = 0.18;
    const eave = [-w - ex, y1 - (kind === 'arch' ? 0 : ex * s0) + th];
    const hr = [eave, ...half.slice(1).map(([c, y]) => [c, y + th])];
    if (bare && kind !== 'arch') { const L = Math.hypot(hr[1][0] - hr[0][0], hr[1][1] - hr[0][1]), k = Math.min(0.5, bare / L); hr.splice(1, 0, [hr[0][0] + (hr[1][0] - hr[0][0]) * k, hr[0][1] + (hr[1][1] - hr[0][1]) * k]); }
    const A = a0 - (kind === 'arch' ? 0.2 : over), B = a1 + (kind === 'arch' ? 0 : over), T = { color: trim, noSnow: true };
    for (const s of [1, -1]) {
      for (let i = 0; i < hr.length - 1; i++) {
        const [c, y] = hr[i], [d, z] = hr[i + 1], up = [cd[0] * -s * Math.abs(z - y), Math.abs(d - c) + 0.01, cd[1] * -s * Math.abs(z - y)];
        Q(X(c * s, A, y), X(c * s, B, y), X(d * s, B, z), X(d * s, A, z), up, { color, noSnow: i === 0 && bare > 0 });
        Q(X(c * s, A, y - th), X(c * s, B, y - th), X(d * s, B, z - th), X(d * s, A, z - th), up.map(k => -k), T);
        for (const [a, k] of [[A, -1], [B, 1]]) Q(X(c * s, a, y - th - 0.14), X(d * s, a, z - th - 0.14), X(d * s, a, z), X(c * s, a, y), [ad[0] * k, 0, ad[1] * k], T);
      }
      const [c, y] = hr[0]; Q(X(c * s, A, y - th), X(c * s, B, y - th), X(c * s, B, y), X(c * s, A, y), [-cd[0] * s, 0, -cd[1] * s], T);
    }
    const g = { color: gw };
    for (const [a, k] of [[a0, -1], [a1, 1]]) for (let i = 1; i < wallPts.length - 1; i++) Q(X(...ins(wallPts[0], a)), X(...ins(wallPts[i], a)), X(...ins(wallPts[i + 1], a)), X(...ins(wallPts[i + 1], a)), [ad[0] * k, 0, ad[1] * k], g);
    function ins([c, y], a) { return [c, a, y]; }
    return { top: half.at(-1)[1] + th };
  }
  function hip({ u0, u1, v0, v1, y1, pitch, over, color, trim, bare, h }) {
    slabEdge({ u0, u1, v0, v1, over, trim, h }, y1, 0.26);
    const U0 = u0 - over, U1 = u1 + over, V0 = v0 - over, V1 = v1 + over, s = Math.min(U1 - U0, V1 - V0) / 2, y = y1 + 0.26, k = Math.min(0.5, bare / Math.hypot(s, s * pitch));
    const lvl = (f) => [[U0 + s * f, V0 + s * f], [U1 - s * f, V0 + s * f], [U1 - s * f, V1 - s * f], [U0 + s * f, V1 - s * f]].map(p => h.V(...p, y + s * pitch * f));
    const N = [h.n, h.t, neg(h.n), neg(h.t)], R = [lvl(0), lvl(k), lvl(1)];
    for (let j = 0; j < 2; j++) for (let i = 0; i < 4; i++) { const e = (i + 1) % 4; Q(R[j][i], R[j][e], R[j + 1][e], R[j + 1][i], [N[i][0] * pitch, 1, N[i][1] * pitch], { color, noSnow: j === 0 }); }
    return { top: y + s * pitch };
  }
  function mansard({ u0, u1, v0, v1, y1, color, trim, rise = 2.4, h }) {
    slabEdge({ u0, u1, v0, v1, over: 0.4, trim, h }, y1, 0.28);
    const y = y1 + 0.28, prof = [[0.4, y], [0.12, y + rise * 0.3], [-0.5, y + rise]], N = [h.n, h.t, neg(h.n), neg(h.t)];
    const lvl = ([o, yy]) => [[u0 - o, v0 - o], [u1 + o, v0 - o], [u1 + o, v1 + o], [u0 - o, v1 + o]].map(p => h.V(...p, yy)), R = prof.map(lvl);
    for (let j = 0; j < 2; j++) for (let i = 0; i < 4; i++) { const e = (i + 1) % 4; Q(R[j][i], R[j][e], R[j + 1][e], R[j + 1][i], [N[i][0], 0.3, N[i][1]], { color, noSnow: true }); }
    slabEdge({ u0: u0 + 0.5, u1: u1 - 0.5, v0: v0 + 0.5, v1: v1 - 0.5, over: 0.14, trim, h }, y + rise, 0.22);
    b.cap(rect(h, u0 + 0.36, u1 - 0.36, v0 + 0.36, v1 - 0.36), h.y0 + y + rise + 0.22, { color });
    return { top: y + rise + 0.22 };
  }
  function shed({ u0, u1, v0, v1, y1, over, color, trim, rise = 1, gw, h }) {
    const U0 = u0 - over, U1 = u1 + over, V0 = v0 - over, y = y1 + 0.2, V = h.V;
    Q(V(U0, V0, y), V(U1, V0, y), V(U1, v1, y + rise), V(U0, v1, y + rise), [h.n[0] * rise, v1 - V0, h.n[1] * rise], { color });
    Q(V(U0, V0, y1), V(U1, V0, y1), V(U1, v1, y1 + rise), V(U0, v1, y1 + rise), [0, -1, 0], { color: trim, noSnow: true });
    Q(V(U0, V0, y1), V(U1, V0, y1), V(U1, V0, y), V(U0, V0, y), [h.n[0], 0, h.n[1]], { color: trim, noSnow: true });
    for (const [U, u, s] of [[U0, u0, -1], [U1, u1, 1]]) {
      Q(V(U, V0, y1), V(U, v1, y1 + rise), V(U, v1, y + rise), V(U, V0, y), [h.t[0] * s, 0, h.t[1] * s], { color: trim, noSnow: true });
      Q(V(u, v0, y1), V(u, v1, y1), V(u, v1, y1 + rise), V(u, v1, y1 + rise), [h.t[0] * s, 0, h.t[1] * s], { color: gw });
    }
    return { top: y + rise };
  }
  // Dormer on a slope facing the street: face at depth v, its sill line at y. pp: pitch of the roof behind it
  function dormer(h, { u, w = 1.8, y, ht = 1.5, v, roof = 'gableF', pitch = 0.9, pp = 0.9, wall = h.wall, win: wi = {}, glass = true, ...o }) {
    const rs = roof === 'hip' ? 0.6 : roof === 'shed' ? 0.4 : w / 2 * (roof === 'archF' ? 1 : pitch);
    mass(h, { u0: u - w / 2, u1: u + w / 2, v0: v, v1: v + (ht + rs) / pp + 0.2, y0: y - 0.5, y1: y + ht, roof, pitch, wall, solid: false, over: 0.25, bare: 0, rise: roof === 'shed' ? 0.4 : undefined, ...o });
    if (glass) h.at(v).window(u, y + 0.2, w * 0.5, ht - 0.45, { ...h.win, mull: [1, 2], ...wi });
  }
  const sideFrame = (h, side) => {           // the same house seen from its left or right: for dormers and porches there
    const s = side === 'R' ? frame(h.P(h.L, 0), neg(h.n), h.t, h.D, h.L) : frame(h.P(0, h.D), h.n, neg(h.t), h.D, h.L);
    return Object.assign(s, { y0: h.y0, lo: h.lo, tag: h.tag, fd: h.fd, wall: h.wall, trim: h.trim, roof: h.roof, found: h.found, win: h.win });
  };
  // Round or polygonal tower with a cone. wins: [{ y, h, w, arch }] on facets that face within reach of the street
  function turret(h, { u, v, r, y0, y1, cone = 4, seg = 8, wall = h.wall, color = h.roof, wins = [], reach = 0.3, belts = [], over = 0.35, finial = 1.4, rot = 0.5, every = 1 }) {
    const c = h.P(u, v), a0 = Math.atan2(h.n[1], h.n[0]), base = y0 ?? h.lo;
    const pt = (i, R) => { const a = a0 + (i + rot) / seg * Math.PI * 2; return [c[0] + Math.cos(a) * R, c[1] + Math.sin(a) * R]; };
    const Y = (p, y) => [p[0], h.y0 + y, p[1]], ring = Array.from({ length: seg }, (_, i) => pt(i, r));
    for (let i = 0; i < seg; i++) {
      const p = pt(i, r), q = pt(i + 1, r), m = [(p[0] + q[0]) / 2 - c[0], (p[1] + q[1]) / 2 - c[1]], ml = Math.hypot(...m), n = [m[0] / ml, m[1] / ml], n3 = [n[0], 0, n[1]];
      if (y0 == null) Q(Y(p, base), Y(q, base), Y(q, h.fd), Y(p, h.fd), n3, { color: h.found });
      Q(Y(p, y0 ?? h.fd), Y(q, y0 ?? h.fd), Y(q, y1), Y(p, y1), n3, { color: wall });
      const P = pt(i, r + over), P2 = pt(i + 1, r + over), T = { color: h.trim, noSnow: true };
      Q(Y(p, y1), Y(q, y1), Y(P2, y1), Y(P, y1), [0, -1, 0], T); Q(Y(P, y1), Y(P2, y1), Y(P2, y1 + 0.28), Y(P, y1 + 0.28), n3, T);
      const K = pt(i, (r + over) * 0.5), K2 = pt(i + 1, (r + over) * 0.5), ky = y1 + 0.28 + cone * 0.46;
      Q(Y(P, y1 + 0.28), Y(P2, y1 + 0.28), Y(K2, ky), Y(K, ky), [n[0], 0.5, n[1]], { color, noSnow: true });
      Q(Y(K, ky), Y(K2, ky), Y(c, y1 + 0.28 + cone), Y(c, y1 + 0.28 + cone), [n[0], 0.5, n[1]], { color, noSnow: true });
      const right = [n[1], -n[0]], sw = (q[0] - p[0]) * right[0] + (q[1] - p[1]) * right[1] > 0, f = new Front(sw ? p : q, sw ? q : p, n, h.y0);
      for (const y of belts) f.box(0, f.L, y, y + 0.25, 0, 0.06, { color: h.trim });
      if (n[0] * h.n[0] + n[1] * h.n[1] > reach && i % every === 0) for (const w of wins) f.window(f.L / 2, w.y, Math.min(w.w ?? 0.9, f.L - 0.34), w.h ?? 1.7, { ...h.win, arch: w.arch ?? 0, mull: w.mull ?? [1, 2] });
    }
    collide(h, ring, base, y1);
    if (finial) { b.cylinder({ x: c[0], z: c[1], y: h.y0 + y1 + cone, r: 0.09, rTop: 0.02, h: finial + 0.28, seg: 5, color: '#3b3f44', noSnow: true }); }
  }
  // Three-sided bay on a front plane (a Front f), projecting d
  function bay(h, f, { u0, u1, d = 0.8, y0, y1, wall = h.wall, wins = [], cant = 0.75, capH = 0.5, color = h.roof, mid = 1 }) {
    const pts = [[u0, 0], [u0 + d * cant, d], [u1 - d * cant, d], [u1, 0]], W = pts.map(p => f.P(...p)), lo = y0 ?? h.lo;
    for (let i = 0; i < 3; i++) {
      const A = W[i], B = W[i + 1], L = Math.hypot(B[0] - A[0], B[1] - A[1]), n = [-(B[1] - A[1]) / L, (B[0] - A[0]) / L], s = n[0] * f.n[0] + n[1] * f.n[1] >= 0 ? 1 : -1, g = new Front(A, B, [n[0] * s, n[1] * s], h.y0);
      if (y0 == null) g.panel(0, L, lo, h.fd, 0, { color: h.found });
      g.panel(0, L, y0 ?? h.fd, y1, 0, { color: wall }); g.box(-0.05, L + 0.05, y1 - 0.02, y1 + 0.2, -0.1, 0.14, { color: h.trim });
      for (const w of wins) { const k = i === 1 ? mid : 1; for (let j = 0; j < k; j++) g.window(L * (j + 0.5) / k, w.y, Math.min(w.w ?? 0.95, L / k - 0.32), w.h ?? 1.7, { ...h.win, ...w.o }); }
      const R = [f.P(u0 + 0.3, 0), f.P(u1 - 0.3, 0)], Y = (p, y) => [p[0], h.y0 + y, p[1]];
      Q(Y(A, y1 + 0.2), Y(B, y1 + 0.2), Y(i === 0 ? R[0] : R[1], y1 + 0.2 + capH), Y(i === 2 ? R[1] : R[0], y1 + 0.2 + capH), [g.n[0], 1, g.n[1]], { color });
    }
    if (y0 != null) b.cap(W, h.y0 + y0, { color: h.trim, down: true, noSnow: true });
    else collide(h, W, lo, y1);
  }
  const rail = (f, u0, u1, y, out, color, gap = 0.3, ht = 0.9) => {
    if (u1 - u0 < 0.3) return; const c = { color, noSnow: true }; f.box(u0, u1, y + ht - 0.09, y + ht, out - 0.09, out, { color }); f.panel(u0, u1, y + 0.1, y + 0.19, out - 0.03, c);
    const n = Math.max(2, Math.round((u1 - u0) / gap)); for (let i = 0; i < n; i++) { const u = u0 + (u1 - u0) * (i + 0.5) / n; f.panel(u - 0.04, u + 0.04, y + 0.19, y + ht - 0.09, out - 0.05, c); }
  };
  function steps(h, { u, w = 1.8, v, y, color = '#9a9a98', side }) {
    const f = h.at(v), g = Math.min(y - 0.2, f.ground(u, 1.2)), n = Math.max(1, Math.round((y - g) / 0.19)), r = (y - g) / n;
    for (let i = 0; i < n; i++) { const d = 0.3 * (n - i); f.box(u - w / 2, u + w / 2, g - 0.4, y - r * (n - 1 - i) - 0.0 - r, 0, d, { color }); collide(h, [f.P(u - w / 2, 0), f.P(u + w / 2, 0), f.P(u + w / 2, d), f.P(u - w / 2, d)], g - 0.5, y - r * (n - i)); }
    if (side) for (const s of [-1, 1]) { const e = 0.3 * n; f._slab([[0, 0]], 0, 0, {}); for (const [o, yy] of [[0.1, y], [e, g + r]]) f.box(u + s * w / 2 - 0.06, u + s * w / 2 + 0.06, yy - 0.4, yy + 0.95, o - 0.06, o + 0.06, { color: side });
      const U = u + s * w / 2; for (const x of [-0.04, 0.04]) Q(f._v(U + x, y + 0.82, 0.1), f._v(U + x, g + r + 0.82, e), f._v(U + x, g + r + 0.93, e), f._v(U + x, y + 0.93, 0.1), [h.t[0] * x, 0, h.t[1] * x], { color: side, noSnow: true }); }
    S.spots.downtownDoors.push(f.P(u, 0.3 * n + 1));
  }
  function entry(f, u, { y, w = 1.0, h: ht = 2.1, color = '#4a3b32', trim = '#ece8de', side = 0, transom = 0, fan = false, glass = true }) {
    const W = w / 2 + side; f.panel(u - W - 0.14, u + W + 0.14, y, y + ht + transom + 0.14, 0.03, { color: trim, noSnow: true });
    f.panel(u - w / 2, u + w / 2, y, y + ht, 0.05, { color, noSnow: true });
    const g = { color: '#4a545f', noSnow: true, emit: 0.3 };
    if (glass) f.panel(u - w * 0.3, u + w * 0.3, y + 1.1, y + ht - 0.2, 0.06, g);
    if (side) for (const s of [-1, 1]) f.panel(...[u + s * (w / 2 + 0.1), u + s * (W - 0.04)].sort((a, c) => a - c), y + 0.7, y + ht, 0.05, g);
    if (transom) f.panel(u - W, u + W, y + ht + 0.1, y + ht + transom, 0.05, g);
    if (fan) f.window(u, y + ht + 0.12, w, 0.5, { arch: 0.44, frame: trim, mull: [1, 1], out: 0.02 });
  }
  // Porch: floor, posts, beam, roof and rail between depth v0 (street edge) and v1 (house wall)
  function porch(h, { u0, u1, v0 = 0, v1, floor = h.fd, y, beam = 0.35, cols = [], cw = 0.2, round = false, paired = 0, color = h.trim, colColor, rails = [], gap, roof = 'shed', rise = 0.8, rc = h.roof, skirt = h.found, deck, over = 0.3, peds = [], ends = true, glazed, st, colY0 }) {
    const f = h.at(v1), d = v1 - v0, T = { color, noSnow: true }, floorC = { color: '#8a8580' };
    f.box(u0, u1, h.lo, floor - 0.12, 0, d - 0.06, { color: skirt }); f.box(u0 - 0.04, u1 + 0.04, floor - 0.12, floor, 0, d + 0.03, floorC);
    collide(h, rect(h, u0, u1, v0, v1), h.lo, floor); if (glazed) collide(h, rect(h, u0, u1, v0, v1), floor, y);
    for (const u of cols) for (const k of paired ? [-paired, paired] : [0]) {
      const p = f.P(u + k, d - cw / 2 - 0.05), s = colY0 ?? floor;
      if (s > floor) f.box(u + k - cw * 0.8, u + k + cw * 0.8, floor, s, d - cw * 1.6 - 0.04, d - 0.02, { color: skirt });
      if (round) { b.cylinder({ x: p[0], z: p[1], y: h.y0 + s, r: cw / 2, rTop: cw * 0.42, h: y - s, seg: 8, capTop: false, color: colColor ?? color, noSnow: true }); f.box(u + k - cw * 0.65, u + k + cw * 0.65, y - 0.16, y, d - cw * 1.2 - 0.05, d - 0.02, T); }
      else f.box(u + k - cw / 2, u + k + cw / 2, s, y, d - cw - 0.05, d - 0.05, { color: colColor ?? color });
    }
    // beam and ceiling
    f.box(u0, u1, y, y + beam, 0, d, T); f.box(u0 - 0.12, u1 + 0.12, y + beam - 0.12, y + beam, d, d + 0.14, T);
    for (const [a, c] of rails) rail(f, a, c, floor, d - 0.06, color, gap);
    if (ends) for (const [s, u] of [[h.left(u0), h.D], [h.right(u1), 0]]) { const a = u ? u - v1 : v0, c = u ? u - v0 : v1; if (!glazed) rail(s, a + 0.1, c - 0.1, floor, -0.04, color, gap); }
    const yt = y + beam, V = f._v.bind(f), R = { color: rc };
    if (roof === 'shed') {                                            // hipped ends when the porch is free-standing
      const e = ends ? Math.min(d * 0.8, (u1 - u0) / 3) : 0, o = over;
      Q(V(u0 - o, yt, d + o), V(u1 + o, yt, d + o), V(u1 + o - e, yt + rise, 0), V(u0 - o + e, yt + rise, 0), [h.n[0] * rise, d, h.n[1] * rise], R);
      if (e) { Q(V(u0 - o, yt, 0), V(u0 - o, yt, d + o), V(u0 - o + e, yt + rise, 0), V(u0 - o + e, yt + rise, 0), [-h.t[0], 1, -h.t[1]], R); Q(V(u1 + o, yt, 0), V(u1 + o, yt, d + o), V(u1 + o - e, yt + rise, 0), V(u1 + o - e, yt + rise, 0), [h.t[0], 1, h.t[1]], R); }
      else for (const [u, s] of [[u0 - o, -1], [u1 + o, 1]]) Q(V(u, yt, 0), V(u, yt, d + o), V(u, yt + rise, 0), V(u, yt + rise, 0), [h.t[0] * s, 0, h.t[1] * s], T);
    } else f.box(u0 - over, u1 + over, yt, yt + 0.16, 0, d + over, { color });
    for (const p of peds) { const w = p.w / 2, o = d + over + 0.03, r = p.r ?? w * 0.45, c = p.color ?? h.wall;
      f._slab([[p.u - w, yt - 0.02], [p.u + w, yt - 0.02], [p.u, yt + r]], o - 0.12, o, { color: c });
      for (const s of [-1, 1]) { Q(V(p.u - s * w * 1.08, yt, o + 0.1), V(p.u, yt + r + 0.14, o + 0.1), V(p.u, yt + r + 0.14, 0), V(p.u - s * w * 1.08, yt, 0), [-h.t[0] * s * r, w, -h.t[1] * s * r], { color: rc });
        Q(V(p.u - s * w * 1.08, yt - 0.04, o + 0.1), V(p.u, yt + r - 0.05, o + 0.1), V(p.u, yt + r + 0.14, o + 0.1), V(p.u - s * w * 1.08, yt + 0.12, o + 0.1), [h.n[0], 0, h.n[1]], T); } }
    if (deck) { const y2 = yt + (roof === 'shed' ? rise : 0.16); rail(f, u0, u1, y2, d, color, gap); rail(h.left(u0), h.D - v1, h.D - v0, y2, 0, color, gap); rail(h.right(u1), v0, v1, y2, 0, color, gap); for (const u of [u0, ...(deck === true ? [] : deck), u1]) f.box(u - 0.12, u + 0.12, y2, y2 + 1.05, d - 0.2, d + 0.03, { color }); }
    if (glazed) {                                                     // enclosed porch: solid below the sill, then a band of sash
      const g = { sill: 0.8, n: 6, wall: h.wall, ...glazed }, sy = floor + g.sill, go = { ...h.win, mull: [1, 2], ...g.win };
      const side = (F, a, c, n, skip = []) => { F.panel(a, c, floor - 0.1, y + 0.02, 0, { color: g.wall }); if (!g.n) return; for (let i = 0; i < n; i++) { const x = a + (c - a) * (i + 0.5) / n; if (skip.some(([p, q]) => x > p && x < q)) continue; F.window(x, sy, (c - a) / n - 0.3, y - sy - 0.2, go); } };
      side(h.at(v0), u0, u1, g.n, g.skip); const ns = Math.max(1, Math.round(d / 1.5)); side(h.left(u0), h.D - v1, h.D - v0, ns); side(h.right(u1), v0, v1, ns);
    }
    if (st) steps(h, { v: v0, y: floor, color: '#8f8b86', side: color, ...st });
  }
  function chimney(h, { u, v, y1, w = 0.8, d = w, y0 = 4, color = '#8a4a38', pot = '#3f3a38' }) {
    const [x, z] = h.P(u, v), rotY = Math.atan2(-h.t[1], h.t[0]);
    b.box({ x, z, y: h.y0 + y0, w, d, h: y1 - y0, rotY, color }); b.box({ x, z, y: h.y0 + y1 - 0.45, w: w + 0.18, d: d + 0.18, h: 0.25, rotY, color }); b.box({ x, z, y: h.y0 + y1, w: w * 0.7, d: d * 0.7, h: 0.18, rotY, color: pot });
  }
  // rows of sash on a mass's flat sides, for walls nobody photographed
  function sides(h, { u0 = 0, u1 = h.L, v0 = 0, v1 = h.D, rows, nR, nB, w = 0.95, ht = 1.6 }) {
    const k = nR ?? Math.max(2, Math.round((v1 - v0) / 3.6)), m = nB ?? Math.max(2, Math.round((u1 - u0) / 3.2)), o = { ...h.win, w, h: ht, mull: [1, 2] };
    for (const y of rows) { h.right(u1).windows({ n: k, u0: v0, u1: v1, y, ...o }); h.left(u0).windows({ n: k, u0: h.D - v1, u1: h.D - v0, y, ...o }); h.back(v1).windows({ n: m, u0: h.L - u1, u1: h.L - u0, y, ...o }); }
  }
  // notice board on two posts in the front yard, out metres in front of the house
  function yardSign(h, u, out, text, o = {}) {
    const p = h.at(-out).P(u), g = kit.heightAt(...p) - h.y0, f = h.at(-out), w = o.w ?? 1.5, ht = o.h ?? 1.1, y = g + (o.y ?? 0.9);
    for (const s of [-1, 1]) f.box(u + s * (w / 2 + 0.08) - 0.06, u + s * (w / 2 + 0.08) + 0.06, g - 0.4, y + ht + 0.2, 0, 0.12, { color: o.post ?? '#6b5a48' });
    f.sign({ u, y, w, h: ht, text, bg: '#d9ceb4', fg: '#3a332b', out: 0.09, ...o });
    if (o.roof !== false) f.box(u - w / 2 - 0.25, u + w / 2 + 0.25, y + ht + 0.12, y + ht + 0.26, -0.2, 0.32, { color: '#5a534b' });
  }
  const W = (h, v, us, y, w, ht, o) => h.at(v).windows({ us, y, w, h: ht, ...h.win, ...o });

  const todo = {};
  Object.assign(todo, bigHouses(), smallHouses(), blocks(), shelden());
  for (const [k, fn] of Object.entries(todo)) { try { fn(ID[k]); } catch (e) { console.error('college-ave ' + k, e); } }
  return S.finish('college-ave');

  // =============================================================================== the photographed houses
  function bigHouses() { return {
    ast(id) {                                                         // 916: cream clapboard, green trim, the big round tower on the right
      const G = '#2c6450', C = '#eadfb4', h = house(id, 'S', { lift: 0.8, fd: 0.6, wall: C, trim: G, roof: '#686c6e', found: '#2f5848', win: { frame: G, fw: 0.16 } });
      mass(h, { u0: 0, u1: 6, v0: 1.8, v1: 10.5, y1: 7, roof: 'gableS', pitch: 0.75, belt: 3.9 });
      W(h, 1.8, [0.7, 1.8, 2.9, 4.0, 5.1], 5.0, 0.85, 1.5); W(h, 1.8, [2.9], 1.5, 0.85, 1.9); entry(h.at(1.8), 5.1, { y: 0.6, color: '#e9e6dc', trim: G });
      mass(h, { u0: 5.9, u1: 26, v0: 2.2, v1: 12, y1: 7.8, roof: 'hip', pitch: 0.82, over: 0.5 });
      W(h, 2.2, [8.5, 11.4], 5.2, 0.95, 2.1); W(h, 2.2, [8.6], 1.2, 1.0, 2.3); W(h, 2.2, [11.7], 1.4, 2.1, 2.0, { mull: [1, 1] });
      mass(h, { u0: 13.4, u1: 21, v0: 1, v1: 7, y1: 8.4, roof: 'gableF', pitch: 1.05, over: 0.6, belt: 4.1, split: 8.4 });
      { const f = h.at(1); f.box(13, 21.4, 8.3, 8.6, 0, 0.5, { color: G }); f.box(15.8, 18.6, 10.55, 10.75, 0, 0.1, { color: G }); W(h, 1, [17.2], 8.95, 1.3, 1.1, { mull: [1, 1] });
        W(h, 1, [15.5], 6.2, 1.2, 1.2, { mull: [4, 4], fw: 0.18 }); W(h, 1, [18.8], 5.1, 1.0, 2.5); W(h, 1, [15.5], 1.9, 1.2, 1.4, { mull: [3, 3], fw: 0.18 }); W(h, 1, [18.8], 1.2, 1.05, 2.6);
        letters(f, 'AST', { u: 14.5, y: 5.05, h: 0.85, drop: 0.3, color: G, gap: 1.15 }); }
      mass(h, { u0: 16.5, u1: 23.5, v0: 5, v1: 11.5, y0: 7.8, y1: 9.6, roof: 'hip', pitch: 1.15, solid: false });
      dormer(h, { u: 11.4, w: 3.2, y: 9.6, ht: 1.1, v: 3.6, roof: 'shed', pp: 0.82, win: { mull: [4, 1] } });
      // recessed upper balcony with cut corners, between the gable and the tower
      { const f = h.at(2.2), d = { color: '#4d4a43', noSnow: true }; f._slab([[21.7, 5.0], [25.1, 5.0], [25.1, 6.4], [24.3, 7.2], [22.4, 7.2], [21.7, 6.4]], 0, 0.04, d); rail(f, 21.7, 25.1, 5.0, 0.12, C, 0.22, 0.6); }
      const pc = { color: '#ecebe4', skirt: '#2f5848', cw: 0.16, y: 3.6, floor: 0.7, rise: 1.0, ends: false };
      porch(h, { ...pc, u0: 5.9, u1: 13.4, v0: 0, v1: 2.2, cols: [6, 8.5, 11, 13.3], rails: [[6.1, 13.2]], peds: [{ u: 8.1, w: 4, r: 1.0, color: C }] });
      porch(h, { ...pc, u0: 21, u1: 25.6, v0: 0, v1: 2.2, cols: [21.1, 24], rails: [[21.2, 24]], st: { u: 24.9, w: 1.2 } });
      entry(h.at(2.2), 22, { y: 0.7, color: '#e9e6dc', trim: G }); W(h, 2.2, [23.6], 1.4, 1.5, 1.9);
      turret(h, { u: 26, v: 3.2, r: 2.35, y1: 12.2, cone: 5, seg: 14, every: 2, wins: [{ y: 1.3, h: 2.3, w: 0.85 }, { y: 5.1, h: 2.2, w: 0.85 }], belts: [4.2, 8.2], finial: 1.6, color: '#5f6a66' });
      { const f = h.at(0.8); f.panel(26.0, 27.3, 8.9, 11.4, 0.09, { color: G, noSnow: true }); f.panel(26.15, 27.15, 9.05, 11.25, 0.11, { color: '#3d4346', noSnow: true }); f.panel(26.15, 27.15, 9.05, 9.8, 0.13, { color: C, noSnow: true }); }
      turret(h, { u: 24.4, v: 10, r: 1.4, y0: 7.8, y1: 10.8, cone: 3.6, seg: 8, finial: 1, color: '#5f6a66' });
      sides(h, { v0: 3, u1: 26, rows: [1.4, 5.1] }); yardSign(h, 17, 2.2, 'ALPHA\nSIGMA TAU', { bg: '#c9bfa2', fg: G });
    },
    lca(id) {                                                         // 918 "Big Pink": two-deck portico with giant Ionic columns under a hipped roof
      const h = house(id, 'S', { lift: 0.7, fd: 1.3, wall: '#dfb3a6', trim: '#efece6', roof: '#6b463c', found: STONE });
      const L = h.L, v = 3; mass(h, { v0: v, y1: 8.2, roof: 'none', cap: false });
      { const f = h.at(v); bay(h, f, { u0: 0, u1: 4.7, d: 2.6, cant: 0.55, y1: 8.0, wins: [{ y: 2.2, h: 1.9 }, { y: 5.7, h: 1.8 }], capH: 0.1 }); W(h, v, [6, 8.6, 11.8, 15], 5.6, 1.2, 1.9); W(h, v, [9.8, 14.8], 2.1, 1.7, 2.0); entry(f, 7, { y: 1.3, w: 1.3, side: 0.35, transom: 0.4, color: '#3c2f2a' }); }
      hip({ u0: 0, u1: L, v0: 0.2, v1: h.D, y1: 8.7, pitch: 0.72, over: 0.55, color: h.roof, trim: h.trim, bare: 0.9, h });
      h.at(0.2).box(0, L, 8.1, 8.72, -2.6, 0, { color: h.trim }); h.right(L - 0.1).box(0.2, h.D, 8.1, 8.7, 0, 0.12, { color: h.trim }); h.left(0.1).box(0, h.D - 0.2, 8.1, 8.7, 0, 0.12, { color: h.trim });
      porch(h, { u0: 4.6, u1: L - 0.1, v0: 0.2, v1: v, floor: 1.3, y: 8.0, beam: 0.1, cols: [4.9, 8.5, 12.1, L - 1.0], cw: 0.62, round: true, roof: 'flat', over: 0, skirt: LATTICE, rails: [[7.2, L - 0.5]], ends: false, st: { u: 5.9, w: 2.0, color: '#b9b2a8' } });
      { const f = h.at(v); f.box(4.7, L - 0.3, 4.6, 4.95, 0, 2.6, { color: h.trim }); rail(f, 4.7, L - 0.3, 4.95, 2.55, h.trim, 0.26, 0.95); for (const x of [3.4]) f.box(L - 0.9, L - 0.05, 1.3, 8.1, 0, 2.7, { color: h.trim }); letters(h.at(0.34), 'LXA', { u: 7.6, y: 4.95, h: 0.95, color: '#5b3a2a', out: 0.1 }); }
      for (const u of [6.1, 9.6]) { dormer(h, { u, w: 1.9, y: 10.6, ht: 1.35, v: 1.9, roof: 'archF', pp: 0.72, wall: h.trim, win: { mull: [2, 2] } }); }
      const r = sideFrame(h, 'R'); dormer(r, { u: h.D / 2, w: 2.6, y: 10, ht: 1.4, v: 2, roof: 'hip', pp: 0.72, wall: h.trim, win: { w: 1.6 } });
      chimney(h, { u: 7.6, v: 7.5, y1: 14.6 }); chimney(h, { u: 12, v: 6, y1: 14.8 }); sides(h, { v0: 3.4, rows: [2.2, 5.6], nR: 3 });
      { const f = h.at(-3), g = f.ground(-1.5, 0); f.box(-0.56, -0.44, g - 0.3, g + 3.2, 0, 0.12, { color: '#e8e8e4' }); f.sign({ u: -1.5, y: g + 1.7, w: 1.8, h: 1.05, text: 'Home Of:\nLambda Chi Alpha', bg: '#f3f3ee', fg: '#1f6b50' }); }
    },
    h1001(id) {                                                       // green T-plan farmhouse on the corner, enclosed entry in the angle
      const h = house(id, 'N', { fd: 0.7, wall: '#7a9c66', roof: '#85837d', found: '#b3aea4', win: { fw: 0.12 } }), L = h.L;
      mass(h, { u0: 0, u1: L * 0.48, v0: 0, y1: 6.1, roof: 'gableF', pitch: 0.95, corner: true }); mass(h, { u0: L * 0.45, u1: L, v0: 3.2, v1: 10.4, y1: 5.2, roof: 'gableS', pitch: 1.0, corner: true });
      W(h, 0, [1.3, L * 0.48 - 1.3], 1.4, 0.85, 1.9); W(h, 0, [1.3, L * 0.48 - 1.3], 4.1, 0.85, 1.7); W(h, 0, [L * 0.24], 7.1, 0.6, 1.0);
      porch(h, { u0: L * 0.48, u1: L * 0.48 + 3.6, v0: 1.2, v1: 3.2, y: 3.0, floor: 0.8, beam: 0.2, glazed: { n: 3, skip: [[L * 0.48 + 1.3, L * 0.48 + 2.4]] }, rise: 1.6, ends: false, st: { u: L * 0.48 + 1.8, w: 1.3 }, skirt: '#a89a86' });
      entry(h.at(1.2), L * 0.48 + 1.8, { y: 0.8, color: '#eeeae0' }); W(h, 3.2, [L - 1.2], 1.4, 0.8, 1.6); sides(h, { u1: L, v0: 3.4, v1: 10.2, rows: [1.4, 3.9], nR: 2, nB: 2 }); chimney(h, { u: L * 0.55, v: 6.8, y1: 9.9, w: 0.7 });
    },
    dz(id) {                                                          // 1009: dark green-slate Queen Anne, pink door, bell-roofed dormer
      const w = '#3a4a4c', pk = '#d2447c', h = house(id, 'N', { fd: 1.4, wall: w, trim: '#d9d8d2', roof: '#3c3d44', found: '#39474a' }), L = h.L;
      mass(h, { u0: 0.2, u1: L - 0.1, v0: 2.4, y1: 7.2, roof: 'gableS', pitch: 0.62, belt: 4.55 }); mass(h, { u0: 4.2, u1: L, v0: 2, v1: 11, y1: 7.3, roof: 'gableF', pitch: 1.15, over: 0.5, gw: '#33454a' });
      h.at(2).box(3.8, L + 0.4, 7.2, 7.42, 0, 0.3, { color: h.trim }); W(h, 2, [5.4, L - 1.4], 5.0, 1.0, 1.9); W(h, 2.4, [2.2], 5.0, 1.1, 1.8); W(h, 2, [(4.2 + L) / 2 - 0.5, (4.2 + L) / 2 + 0.5], 8.6, 0.8, 1.4);
      letters(h.at(2), 'DZ', { u: 6.5, y: 5.1, h: 1.5, color: pk, drop: 0.3 });
      turret(h, { u: 2.2, v: 5.1, r: 1.35, y0: 8.2, y1: 9.9, cone: 0.75, seg: 10, over: 0.2, wins: [{ y: 8.75, h: 0.95, w: 0.6, mull: [1, 1] }], finial: 0.4, color: '#565a60', wall: h.trim });
      porch(h, { u0: 0, u1: L, v0: 0, v1: 2, y: 3.75, floor: 1.4, beam: 0.25, rise: 0.75, skirt: h.found, glazed: { n: 9, sill: 0.95, skip: [[L * 4 / 9, L * 5 / 9]] }, peds: [{ u: L / 2, w: 2.6, r: 1.0 }], st: { u: L / 2, w: 1.7, color: '#6b5a50' } });
      entry(h.at(0), L / 2, { y: 1.4, color: pk }); chimney(h, { u: L - 2.6, v: 8, y1: 12.6, w: 0.6 }); sides(h, { u0: 0.2, u1: L - 0.1, v0: 3, rows: [1.8, 5.0] });
      yardSign(h, L - 2.6, 1.6, 'delta zeta', { bg: '#5a3a28', fg: '#f0e6d8', w: 1.4, h: 0.9 });
    },
    agd(id) {                                                         // 1015: tan brick foursquare, white Palladian dormer, broad sandstone-based porch
      const h = house(id, 'N', { fd: 1.3, wall: '#bfa274', trim: '#f0eee8', roof: '#6a5148', found: STONE, win: { frame: '#e9e4d6' } }), L = h.L, c = L / 2, v = 3;
      mass(h, { u0: 1.4, u1: L - 1.4, v0: v, y1: 7.4, roof: 'hip', pitch: 0.68, over: 0.95 }); h.at(v).box(1.4, L - 1.4, 6.95, 7.4, 0, 0.15, { color: h.trim });
      h.at(v).panel(c - 2, c + 2, 4.9, 7.0, 0.03, { color: h.trim, noSnow: true }); W(h, v, [c - 1.35, c, c + 1.35], 5.05, 0.8, 1.75, { arch: 0.38, out: 0.03 });
      { const f = h.at(3.4), d = 3.4; mass(h, { u0: c - 2.2, u1: c + 2.2, v0: d, v1: d + 5, y0: 7.9, y1: 10.4, roof: 'gableF', pitch: 0.95, over: 0.4, wall: h.trim, gw: '#e4dfcf', solid: false, bare: 0 });
        f.window(c, 8.85, 1.25, 2.35, { arch: 0.62, frame: h.trim, fw: 0.22, mull: [1, 2] }); for (const s of [-1, 1]) f.window(c + s * 1.35, 8.9, 0.5, 1.2, { frame: '#d8d4c8', mull: [1, 2] }); }
      for (const k of ['L', 'R']) { const s = sideFrame(h, k); dormer(s, { u: h.D / 2 + 1, w: 4, y: 8.8, ht: 1.3, v: 2.6, roof: 'hip', pp: 0.68, wall: '#ddd6c6', win: { w: 1.6 } }); }
      porch(h, { u0: 0, u1: L, v0: 0, v1: v, floor: 1.3, y: 4.1, beam: 0.55, roof: 'flat', over: 0.35, cols: [0.5, 3.1, L - 3.6, L - 0.7], cw: 0.4, skirt: STONE, rails: [[3.3, L - 0.6]], peds: [{ u: 1.8, w: 3.4, r: 0.75, color: h.trim }, { u: L - 2.1, w: 3.4, r: 0.75, color: h.trim }], st: { u: 1.8, w: 2.4, color: STONE, side: '#4a4a4c' } });
      W(h, v, [c - 1.4, c + 0.9, c + 3.3], 1.8, 1.5, 2.1, { mull: [1, 1] }); entry(h.at(v), 2.4, { y: 1.3, color: '#4a2e22' });
      letters(h.at(v), 'A', { u: 2.1, y: 6.0, h: 0.75, color: '#a52a3a' }); letters(h.at(v), 'G', { u: 3.1, y: 6.0, h: 0.75, color: '#e7b43a' }); letters(h.at(v), 'D', { u: 4.0, y: 6.0, h: 0.75, color: '#2f7a4c' });
      h.at(0).sign({ u: c, y: 4.18, w: 2.9, h: 0.4, text: 'Alpha Gamma Delta', bg: '#f4f2ea', fg: '#20201e', weight: 600, font: 'Georgia, serif' }); sides(h, { u0: 1.4, u1: L - 1.4, v0: v + 1, rows: [1.9, 5.0] });
      yardSign(h, c + 0.2, 1.6, 'A Γ Δ', { bg: '#f4f2ea', fg: '#a52a3a', w: 1.5, h: 1.2 });
    },
    h1017(id) {                                                       // Liebert's 1902 foursquare in maroon, green and gold
      const G = '#2c5a40', h = house(id, 'N', { fd: 0.9, wall: '#6b2c2f', trim: G, roof: '#5f3034', found: '#5b3a35', win: { frame: '#d8dad6', fw: 0.09 } }), L = h.L, c = L / 2, v = 2.4, A = '#c9973c';
      mass(h, { u0: 0.2, u1: L - 0.2, v0: v, y1: 7.3, roof: 'hip', pitch: 1.0, over: 0.6, corner: true }); { const f = h.at(v); f.box(0.2, L - 0.2, 6.75, 7.05, 0, 0.12, { color: G }); f.box(0.2, L - 0.2, 7.05, 7.3, 0, 0.3, { color: A }); for (const u of [c - 2.2, c - 0.75, c + 0.75, c + 2.2]) f.box(u - 0.13, u + 0.13, 4.6, 6.75, 0, 0.1, { color: G }); }
      W(h, v, [c - 1.45, c + 1.45], 4.7, 1.05, 1.95); entry(h.at(v), c, { y: 4.4, w: 0.85, color: '#6b2c2f', trim: G }); 
      // ogee-topped dormer
      mass(h, { u0: c - 1.5, u1: c + 1.5, v0: 3.1, v1: 6.5, y0: 7.6, y1: 9.8, roof: 'archF', wall: G, gw: '#6b2c2f', solid: false }); h.at(3.1).window(c, 8.1, 1.2, 2.4, { arch: 0.6, frame: A, fw: 0.12, mull: [3, 4] });
      { const f = h.at(3.1); for (const s of [-1, 1]) for (const k of [0.95, 1.3]) f.box(c + s * k - 0.07, c + s * k + 0.07, 8.0, 9.7, 0, 0.09, { color: k > 1 ? A : '#6b2c2f' }); f.box(c - 0.18, c + 0.18, 11.1, 11.75, 0, 0.18, { color: G }); }
      porch(h, { u0: 0, u1: L, v0: 0, v1: v, floor: 0.9, y: 3.55, beam: 0.5, roof: 'flat', over: 0.25, deck: [c - 1.5, c + 1.5], skirt: '#5b3a35', cols: [], glazed: { n: 7, sill: 0.45, wall: G, skip: [[c - 0.8, c + 0.8]], win: { frame: '#6b2c2f', mull: [3, 4] } }, st: { u: c, w: 1.6, color: '#6d5a52' } });
      { const f = h.at(0); for (const u of [0.15, c - 1.45, c + 1.45, L - 0.15]) b.cylinder({ x: f.P(u, 0.06)[0], z: f.P(u, 0.06)[1], y: h.y0 + 0.9, r: 0.19, h: 2.65, seg: 8, color: G, noSnow: true }); f.box(0, L, 3.55, 3.75, 0, 0.06, { color: '#6b2c2f' }); entry(f, c, { y: 0.9, color: '#6b2c2f', trim: A, side: 0.3, transom: 0.35 }); f.sign({ u: c, y: 3.78, w: 0.7, h: 0.24, out: 0.05, text: '1017', bg: '#6b2c2f', fg: A }); }
      chimney(h, { u: c - 1.6, v: 7.5, y1: 12.9 }); sides(h, { u0: 0.2, u1: L - 0.2, v0: 3, rows: [1.4, 4.7] });
    },
    dphie(id) {                                                       // 1019: dark brown shingles, cream trim, long open porch
      const h = house(id, 'N', { fd: 1.0, wall: '#4a3d38', trim: '#cfc4b0', roof: '#7a5f5c', found: '#3d3532', win: { frame: '#cfc4b0', fw: 0.16 } }), L = h.L, v = 2.7;
      mass(h, { u0: 1.4, u1: L - 0.6, v0: v, v1: 11.5, y1: 7.0, roof: 'gableS', pitch: 0.75, over: 0.7 }); mass(h, { u0: 1.4, u1: 8.2, v0: v - 0.25, v1: 9, y1: 7.0, roof: 'gableF', pitch: 1.0, over: 0.7 }); h.at(v - 0.25).box(0.9, 8.7, 6.85, 7.08, 0, 0.4, { color: h.trim });
      { const f = h.at(v - 0.25), g = 4.8; f.window(g, 8.0, 0.75, 1.9, { arch: 0.37, ...h.win }); for (const s of [-1, 1]) f.window(g + s * 0.95, 8.0, 0.75, 1.25, h.win); W(h, v - 0.25, [2.6], 4.95, 0.85, 1.7); W(h, v - 0.25, [5.8], 6.0, 0.7, 0.55, { mull: [1, 1] }); letters(f, 'DFE', { u: 3.35, y: 5.3, h: 0.85, color: '#a5958a', drop: 0.12, gap: 0.95 }); }
      bay(h, h.at(v - 0.25), { u0: 6.4, u1: 10.5, d: 0.8, y0: 4.7, y1: 6.75, wins: [{ y: 5.0, h: 1.55, w: 0.95 }], mid: 2, capH: 0.1 }); W(h, v, [11.4], 6.0, 0.75, 0.55, { mull: [1, 1] }); W(h, v, [L - 2.6], 4.95, 0.9, 1.7);
      bay(h, h.at(v - 0.25), { u0: 6.4, u1: 10.2, d: 0.7, y1: 3.6, wins: [{ y: 1.5, h: 1.9, w: 1.5 }], capH: 0.05 }); W(h, v - 0.25, [3.1, 4.3], 1.5, 0.95, 1.95); W(h, v, [L - 2.4], 1.5, 1.0, 1.95); entry(h.at(v), 11.4, { y: 1.0, color: '#8a8278', trim: h.trim, transom: 0.45 });
      porch(h, { u0: 0, u1: L, v0: 0, v1: v, y: 3.75, beam: 0.35, cols: [0.2, 3.1, 6.2, 9.4, 12.7, L - 0.2], cw: 0.24, roof: 'shed', rise: 0.7, skirt: '#3d3532', rails: [[0.4, 9.2], [12.9, L - 0.4]], peds: [{ u: 11, w: 4, r: 0.75 }], st: { u: 11, w: 3.1, color: '#4b413d' } });
      h.at(0).sign({ u: 11, y: 3.79, w: 0.7, h: 0.26, out: 0.17, text: '1019', bg: '#cfc4b0', fg: '#3a332b' }); chimney(h, { u: 9, v: 7.2, y1: 11.6, color: '#5d4a45' }); sides(h, { u0: 1.4, u1: L - 0.6, v0: 3.2, v1: 11.5, rows: [1.6, 4.9] });
      yardSign(h, 3.6, 1.7, 'DELTA PHI\nEPSILON', { bg: '#a98a60', fg: '#3a2a1c', w: 1.2, h: 1.2 });
    },
    stg(id) {                                                         // 1020: the big blue house, oxblood roof, wraparound porch
      const B = '#527189', T = '#d3dadb', h = house(id, 'S', { fd: 1.0, wall: B, trim: T, roof: '#7b2b22', found: STONE, win: { frame: T, fw: 0.14 } }), v = 2.9;
      mass(h, { u0: 0, u1: 10, v0: 6, v1: h.D, y1: 7.2, roof: 'hip', pitch: 0.95, over: 0.5 }); mass(h, { u0: 4, u1: 15.6, v0: v, v1: 11.5, y1: 7.2, roof: 'gableS', pitch: 0.95, over: 0.6, upper: '#4a6880', split: 4.6 });
      mass(h, { u0: 0, u1: 4.6, v0: 1.3, v1: 9, y1: 7.2, roof: 'gableF', pitch: 1.2, over: 0.6, upper: '#4a6880', split: 4.2, belt: 4.1 });
      W(h, 1.3, [1.35, 3.3], 5.0, 0.95, 1.8); W(h, 1.3, [2.3], 7.8, 0.85, 1.4); W(h, 1.3, [1.2], 1.6, 1.1, 2.0); W(h, v, [5.5], 5.8, 0.6, 0.95); W(h, v, [6.95, 7.95], 5.0, 0.85, 1.85, { mull: [2, 2] });
      for (const [f, a, c] of [[h.at(v), 4.7, 15.7]]) for (let u = a + 0.3; u < c; u += 0.62) f.box(u - 0.12, u + 0.12, 6.75, 7.1, 0, 0.42, { color: T });
      bay(h, h.at(v), { u0: 10.2, u1: 14, d: 0.6, y0: 4.7, y1: 6.7, wall: '#4a6880', wins: [{ y: 5.0, h: 1.6, w: 0.9 }], capH: 0.05 });
      dormer(h, { u: 7.4, w: 1.9, y: 8.0, ht: 1.2, v: 3.4, pitch: 1.1, pp: 0.95, wall: '#4a6880', win: { mull: [3, 2] } }); mass(h, { u0: 9.9, u1: 14.3, v0: 2.5, v1: 7, y0: 6.9, y1: 7.3, roof: 'gableF', pitch: 1.1, over: 0.4, solid: false, wall: '#4a6880' });
      { const f = h.at(2.5), pts = arc(12.1, 8.4, 0.62, 0.8, 0, 360, 12), q = arc(12.1, 8.4, 0.42, 0.58, 0, 360, 12); for (const [P, o, c] of [[pts, 0.05, T], [q, 0.07, '#4b545c']]) for (let i = 0; i < 12; i++) Q(f._v(12.1, 8.4, o), f._v(...P[i], o), f._v(...P[i + 1], o), f._v(...P[i + 1], o), [f.n[0], 0, f.n[1]], { color: c, noSnow: true }); }
      letters(h.at(v), 'STG', { u: 8.55, y: 5.9, h: 0.68, drop: 0.36, color: '#7cbcf0', gap: 0.8 });
      h.right(15.6).windows({ us: [5.5, 8.8], y: 5.0, w: 0.9, h: 1.7, ...h.win }); h.right(15.6).window(7.2, 8.4, 0.8, 1.3, h.win);
      porch(h, { u0: 2.6, u1: h.L, v0: 0, v1: v, floor: 1.0, y: 3.8, beam: 0.5, roof: 'shed', rise: 0.75, cols: [2.9, 6.9, 11.2, 16.9, h.L - 0.4], paired: 0.2, cw: 0.26, round: true, skirt: '#6f8494', rails: [[7.3, h.L - 0.6]], gap: 0.24, peds: [{ u: 4.9, w: 3.4, r: 0.95 }], st: { u: 4.9, w: 2.7, color: '#8c2f2c' } });
      { const r = sideFrame(h, 'R'); porch(r, { u0: v, u1: 9.5, v0: 0, v1: h.L - 15.6, floor: 1.0, y: 3.8, beam: 0.5, roof: 'shed', rise: 0.75, cols: [6, 9.3], cw: 0.26, round: true, skirt: '#6f8494', rails: [[v, 9.3]], ends: false }); }
      entry(h.at(v), 7.9, { y: 1.0, color: '#e6e6e0', trim: T }); entry(h.at(v), 5.4, { y: 1.0, w: 1.1, color: '#39444c', trim: T, side: 0.25 }); W(h, v, [10.8, 13.6], 1.6, 1.4, 1.9); f1020();
      function f1020() { h.at(-0.35).sign({ u: 4.9, y: 3.92, w: 0.75, h: 0.26, out: -0.19, text: '1020', bg: '#8397a3', fg: '#fff' }); }
      chimney(h, { u: 5.2, v: 6.2, y1: 14, w: 0.85, color: '#6b4538' }); chimney(h, { u: 9.2, v: 9, y1: 12.8, w: 0.7 }); chimney(h, { u: 15, v: 7.2, y1: 13.4, w: 1.1 });
      h.left(0).windows({ n: 4, u0: 1, u1: h.D - 2, y: 5, w: 0.95, h: 1.7, ...h.win }); h.left(0).windows({ n: 4, u0: 1, u1: h.D - 2, y: 1.6, w: 0.95, h: 1.7, ...h.win }); h.back(h.D).windows({ n: 3, u0: h.L - 10, u1: h.L, y: 5, w: 0.95, h: 1.7, ...h.win });
      yardSign(h, 12.6, 1.1, 'Sigma Tau\nGamma', { bg: '#c0a983', fg: '#4e4030' });
      { const p = h.at(-1.4).P(17.2), g = kit.heightAt(...p); b.cylinder({ x: p[0], z: p[1], y: g, r: 0.05, h: 6.6, seg: 5, color: '#e3e3df', noSnow: true }); h.at(-1.4).sign({ u: 17.95, y: g - h.y0 + 5.2, w: 1.4, h: 0.85, out: 0.02, res: 60, draw: flag }); }
    },
    du(id) {                                                          // 1101: yellow clapboard box with a flared mansard, blue door
      const h = house(id, 'N', { fd: 0.35, wall: '#eadfba', trim: '#f2f0ea', roof: '#7d5f48', found: '#d8cb98', win: { fw: 0.2 } }), w = 8.9;
      mass(h, { u0: 0, u1: w, v0: 0, v1: 10.5, y1: 6.7, roof: 'mansard', rise: 2.5 }); mass(h, { u0: w - 0.4, u1: h.L, v0: 5, y1: 5.9, roof: 'mansard', rise: 2.0 });
      W(h, 0, [1.95, 4.45, 6.95], 4.0, 1.15, 2.1, { mull: [1, 1] }); W(h, 0, [1.95, 4.45], 0.95, 1.15, 2.1, { mull: [1, 2] });
      dormer(h, { u: 4.5, w: 1.3, y: 7.9, ht: 0.85, v: -0.35, pitch: 0.95, pp: 2.5, wall: '#f2f0ea', win: { w: 0.7 } }); letters(h.at(0), 'DU', { u: 2.95, y: 5.0, h: 0.95, gap: 2.65, color: '#26303c' });
      { const f = h.at(0); entry(f, 7.05, { y: 0.35, color: '#2447a6', side: 0.42, trim: '#f2f0ea' }); for (const s of [-1, 1]) f.box(7.05 + s * 1.15 - 0.12, 7.05 + s * 1.15 + 0.12, 0.3, 2.7, 0, 0.45, { color: '#f2f0ea' });
        const P = arc(7.05, 2.95, 1.05, 0.62, 180, 0, 8); for (let i = 0; i < 8; i++) { Q(f._v(...P[i], 0), f._v(...P[i + 1], 0), f._v(...P[i + 1], 0.7), f._v(...P[i], 0.7), [0, 1, 0], { color: '#f2f0ea' }); Q(f._v(7.05, 2.95, 0.7), f._v(...P[i], 0.7), f._v(...P[i + 1], 0.7), f._v(...P[i + 1], 0.7), [f.n[0], 0, f.n[1]], { color: '#eadfba', noSnow: true }); }
        f.box(5.65, 8.45, 2.72, 2.95, 0, 0.72, { color: '#f2f0ea' }); f.panel(6.5, 7.6, 2.98, 3.3, 0.73, { color: '#59636c', noSnow: true }); }
      bay(h, h.right(h.L), { u0: 5.6, u1: 8.4, d: 0.6, y1: 5.2, wins: [{ y: 1.1, h: 1.7 }, { y: 3.5, h: 1.4 }] }); W(h, 5, [h.L - 1.3], 1.2, 0.95, 1.9); steps(h, { u: 7.05, w: 1.8, v: 0, y: 0.35, color: '#a8a49c' }); sides(h, { u0: 0, u1: w, v0: 0.8, v1: 10, rows: [1, 4.0], nR: 1 });
      yardSign(h, 3.6, 1.6, 'DELTA\nUPSILON', { bg: '#f1f1ec', fg: '#2c4f8a', roof: false });
    },
    spi(id) {                                                         // 1206: brown brick, two-tier porch between sandstone piers
      const h = house(id, 'S', { fd: 1.4, wall: '#5a3d33', trim: '#efeeea', roof: '#7a7069', found: '#5a3d33' }), L = h.L, c = L / 2, v = 3, SS = '#99604c';
      mass(h, { u0: 1, u1: L - 1, v0: v, y1: 8.7, roof: 'hip', pitch: 0.62, over: 1.4 }); h.at(v).box(1, L - 1, 8.3, 8.7, 0, 0.2, { color: h.trim });
      porch(h, { u0: 0.2, u1: L - 0.2, v0: 0, v1: v, floor: 1.4, y: 4.4, beam: 0.6, roof: 'flat', over: 0.3, deck: [c - 4.4, c, c + 4.4], cols: [c - 2.5, c + 2.5], cw: 0.55, round: true, skirt: LATTICE, rails: [[1.9, c - 2.8], [c + 2.8, L - 1.9]], st: { u: c, w: 3.4, color: '#c9c5bd' } });
      { const f = h.at(v); for (const u of [1, L - 1]) { f.box(u - 0.85, u + 0.85, h.lo, 4.4, v - 1.15, v + 0.04, { color: SS }); f.box(u - 0.98, u + 0.98, 3.95, 4.4, v - 1.25, v + 0.14, { color: SS }); f.box(u - 0.6, u + 0.6, 5.2, 8.5, 0, 0.35, { color: SS }); } }
      W(h, v, [4, L - 4], 2.0, 1.8, 2.0, { mull: [1, 1] }); W(h, v, [c + 1.6], 2.0, 1.9, 2.0, { mull: [1, 1] }); entry(h.at(v), c - 1.4, { y: 1.4, w: 1.1, color: '#e8e6e0' }); W(h, v, [c], 6.0, 1.3, 1.6, { mull: [2, 2] }); for (const u of [4.6, L - 4.6]) { entry(h.at(v), u - 0.45, { y: 5.2, w: 0.85, color: '#eceae4' }); entry(h.at(v), u + 0.55, { y: 5.2, w: 0.85, color: '#eceae4' }); }
      mass(h, { u0: c - 3, u1: c + 3, v0: 4, v1: 11, y0: 9.6, y1: 12.3, roof: 'hip', pitch: 0.7, over: 0.9, solid: false, bare: 0 }); h.at(4).box(c - 3, c + 3, 12.0, 12.3, 0, 0.14, { color: h.trim }); W(h, 4, [c - 0.85, c + 0.85], 10.55, 1.5, 1.3, { mull: [2, 2] });
      letters(h.at(0), 'SP', { u: c - 0.9, y: 5.35, h: 0.95, color: '#a884b8', out: 0.12 }); h.at(0).sign({ u: c, y: 4.5, w: 0.7, h: 0.28, out: 0.17, text: '1206', bg: '#efeeea', fg: '#444' });
      for (const k of ['L', 'R']) dormer(sideFrame(h, k), { u: h.D / 2, w: 3.6, y: 10, ht: 1.4, v: 3.4, roof: 'hip', pp: 0.62, win: { w: 2, mull: [2, 2] } });
      sides(h, { u0: 1, u1: L - 1, v0: v + 0.5, rows: [2, 5.8], w: 1.2 }); chimney(h, { u: L - 1.4, v: 12, y1: 13.6, w: 1 }); yardSign(h, L - 4, 1.4, 'Sigma Pi', { bg: '#6d6786', fg: '#e5dcc0' });
    },
    bst(id) {                                                         // 1210: white with everything picked out in red, pedimented centre
      const R = '#b3202c', h = house(id, 'S', { fd: 0.9, wall: '#eeedea', trim: R, roof: '#46494b', found: STONE, win: { frame: R, fw: 0.2 } }), v = 1.6;
      mass(h, { u0: 0, u1: 18.2, v0: v + 0.6, y1: 6.9, roof: 'hip', pitch: 0.75, over: 0.5, belt: [0.9, 3.95, 6.5] }); mass(h, { u0: 0, u1: 5.4, v0: v, v1: 5, y1: 6.9, roof: 'none', cap: false, belt: [0.9, 3.95, 4.55, 6.5], corner: true });
      hip({ u0: 0, u1: 5.4, v0: v, v1: 8, y1: 6.9, pitch: 0.75, over: 0.5, color: h.roof, trim: R, bare: 0.8, h }); mass(h, { u0: 9.4, u1: 15.6, v0: 0.9, v1: 7, y1: 6.7, roof: 'gableF', pitch: 0.8, over: 0.55, belt: [0.9, 6.3] }); h.at(0.9).box(9, 16, 6.55, 6.85, 0, 0.6, { color: R });
      { const f = h.at(0.9), c = 12.5; for (const u of [9.75, 15.25]) { f.box(u - 0.35, u + 0.35, 0.9, 6.3, 0, 0.16, { color: R }); f.box(u - 0.45, u + 0.45, 5.6, 6.3, 0, 0.26, { color: R }); }
        const O = (r, o, col) => { const P = arc(c, 7.85, r, r * 1.12, 0, 360, 14); for (let i = 0; i < 14; i++) Q(f._v(c, 7.85, o), f._v(...P[i], o), f._v(...P[i + 1], o), f._v(...P[i + 1], o), [f.n[0], 0, f.n[1]], { color: col, noSnow: true }); }; O(0.62, 0.05, R); O(0.4, 0.07, '#4b545c');
        letters(f, 'B', { u: c - 1.55, y: 7.6, h: 0.5, color: '#20201e' }); letters(f, 'S', { u: c - 0.2, y: 8.62, h: 0.5, color: R }); letters(f, 'O', { u: c + 1.05, y: 7.6, h: 0.5, color: '#20201e' });
        W(h, 0.9, [c - 1.9, c + 1.9], 5.45, 1.3, 0.55, { mull: [2, 1] }); f.window(c, 4.55, 1.6, 1.75, { ...h.win, mull: [2, 1] }); W(h, 0.9, [c - 2, c + 2], 1.8, 0.6, 1.3); entry(f, c, { y: 0.9, color: R, trim: R, side: 0.45, transom: 0.4 });
        porch(h, { u0: c - 1.75, u1: c + 1.75, v0: -0.6, v1: 0.9, floor: 0.9, y: 3.7, beam: 0.3, roof: 'flat', over: 0.25, deck: true, cols: [c - 1.5, c + 1.5], cw: 0.28, round: true, skirt: '#8a5044', st: { u: c, w: 3.2, color: '#8a5548', side: null } }); f.sign({ u: c, y: 3.74, w: 0.6, h: 0.22, out: 1.53, text: '1210', bg: R, fg: '#fff' }); }
      for (const y of [1.6, 4.75]) W(h, v, [2.15, 3.3], y, 0.95, 1.75); W(h, v + 0.6, [7.1, 8.2], 5.1, 0.85, 1.0); W(h, v + 0.6, [7, 7.95, 8.9], 1.7, 0.85, 1.9); entry(h.at(v + 0.6), 6, { y: 0.9, color: R, trim: R });
      porch(h, { u0: 5.4, u1: 9.4, v0: 0.6, v1: v + 0.6, floor: 0.9, y: 3.5, beam: 0.25, rise: 0.5, ends: false, skirt: R, cols: [5.55, 9.2], cw: 0.2, rails: [[6.7, 9.2]], st: { u: 6, w: 1.1, color: R } });
      W(h, v + 0.6, [16.4, 17.4], 1.5, 0.75, 1.9); W(h, v + 0.6, [16.4], 4.7, 0.95, 1.8);
      porch(h, { u0: 18.2, u1: h.L, v0: 2.8, v1: 8.5, floor: 0.9, y: 3.4, beam: 0.3, roof: 'flat', over: 0.15, deck: true, skirt: R, glazed: { n: 2, sill: 0.5, wall: R, win: { mull: [4, 4], frame: R } }, st: { u: 19.3, w: 1.3, color: R } });
      for (const k of ['L', 'R']) dormer(sideFrame(h, k), { u: h.D / 2 + 0.5, w: 2.2, y: 8.5, ht: 1.1, v: k === 'R' ? h.L - 17 : 1.2, roof: 'hip', pp: 0.75 });
      chimney(h, { u: 5.6, v: 5.6, y1: 13, w: 0.75 }); chimney(h, { u: 9.6, v: 7, y1: 12, w: 0.9 }); chimney(h, { u: 15.2, v: 4.6, y1: 12.8, w: 0.85, color: '#9d4f38' }); h.left(0).windows({ n: 3, u0: 0.5, u1: 8.6, y: 1.6, w: 0.95, h: 1.75, ...h.win }); h.left(0).windows({ n: 3, u0: 0.5, u1: 8.6, y: 4.75, w: 0.95, h: 1.75, ...h.win });
      h.back(h.D).windows({ n: 6, u0: 3.2, y: 4.75, w: 0.95, h: 1.7, ...h.win }); yardSign(h, 18.6, 3, 'ΒΣΘ', { bg: '#7b5b3f', fg: '#f0e2c8' }); yardSign(h, 2.4, 2.2, 'ΒΣΘ\nRUSH', { bg: '#f1efe8', fg: '#7a2024', w: 0.95, h: 1.3, y: 0.2, roof: false });
    },
    h1300(id) {                                                       // 1300-1302: mirror-image double house, tan clapboard
      const h = house(id, 'S', { fd: 0.35, wall: '#a98f73', trim: '#f0ede6', roof: '#4b4e54', found: '#8a7f74' }), L = h.L, m = (u) => [u, L - u];
      mass(h, { y1: 6.3, roof: 'gableS', pitch: 0.72, over: 0.35, bare: 0.7 }); W(h, 0, [...m(2.7), ...m(6.5), ...m(10.3)], 4.3, 1.15, 1.45, { mull: [2, 2] }); W(h, 0, [...m(2.6), ...m(10.3)], 1.1, 1.15, 1.55, { mull: [2, 2] });
      for (const u of m(6.5)) { const f = h.at(0); entry(f, u, { y: 0.4, color: '#efece6', side: 0.38, glass: false }); for (const s of [-1, 1]) f.box(u + s * 1.0 - 0.12, u + s * 1.0 + 0.12, 0.4, 2.75, 0, 0.16, { color: h.trim }); f.box(u - 1.2, u + 1.2, 2.7, 2.98, 0, 0.3, { color: h.trim }); f.pediment({ u0: u - 1.25, u1: u + 1.25, y0: 2.98, y1: 3.75, color: h.trim, th: 0.3, out: 0.3 }); steps(h, { u, w: 2.6, v: 0, y: 0.4, color: '#8c7468' }); }
      for (const u of m(6.8)) dormer(h, { u, w: 1.4, y: 6.9, ht: 1.35, v: 0.75, pitch: 0.75, pp: 0.72, win: { w: 0.8, mull: [2, 2], h: 1.2 } });
      for (const u of m(-0.45)) chimney(h, { u, v: h.D / 2, y0: h.lo, y1: 11, w: 0.9, d: 1.5, color: '#7a5a44' }); sides(h, { rows: [1.1, 4.3], nR: 2, nB: 6 });
    },
    tke(id) {                                                         // 1304: Ransom B. Shelden house, octagon tower over a glazed sandstone porch
      const C = '#e9e3d2', h = house(id, 'S', { fd: 1.2, wall: C, trim: '#f1ede2', roof: '#4a4d50', found: '#95553f', win: { frame: '#f4f0e6', glass: '#6d2f34', fw: 0.13 } }), L = h.L, v = 3.2, SS = '#9c5b47';
      mass(h, { u0: 2.2, u1: 12.6, v0: v + 1, v1: 11.6, y1: 7.5, roof: 'hip', pitch: 1.05, over: 0.4 }); mass(h, { u0: 2.2, u1: 9.5, v0: 11, y1: 7, roof: 'gableF', pitch: 0.9 });
      mass(h, { u0: 2.6, u1: 7.8, v0: v, v1: 9, y1: 7.0, roof: 'gableF', pitch: 1.12, over: 0.55 }); { const f = h.at(v), c = 5.2; f.box(2.3, 8.1, 6.8, 7.05, 0, 0.35, { color: h.trim }); W(h, v, [c - 0.5, c + 0.5], 8.0, 0.75, 1.05, { glass: '#46505a' }); const P = arc(c, 8.6, 1.35, 1.05, 180, 0, 8); for (let i = 0; i < 8; i++) f._slab([P[i], P[i + 1], [P[i + 1][0], P[i + 1][1] + 0.14], [P[i][0], P[i][1] + 0.14]], 0, 0.5, { color: h.trim }); letters(f, 'TKE', { u: 3.95, y: 7.15, h: 0.62, gap: 1.35, color: '#a23a36' });
        bay(h, f, { u0: 3.2, u1: 7.2, d: 0.55, y0: 4.6, y1: 6.7, wins: [{ y: 4.9, h: 1.55, w: 0.95, o: { glass: '#46505a' } }], mid: 2, capH: 0.05 }); }
      turret(h, { u: 10.6, v: v + 1.2, r: 1.95, y1: 10.1, cone: 4.2, seg: 8, wall: C, wins: [{ y: 4.85, h: 1.7, w: 0.85 }, { y: 7.85, h: 1.75, w: 0.95, arch: 0.45, mull: [2, 2] }], belts: [7.2, 9.6], finial: 1.8, reach: -0.1, over: 0.3 });
      W(h, v + 1, [8.6], 5.3, 0.6, 0.8, { frame: '#b89b52', glass: '#7a4a3a' });
      porch(h, { u0: 0, u1: L, v0: 0, v1: v, floor: 1.2, y: 4.0, beam: 0.35, roof: 'shed', rise: 0.45, skirt: SS, cols: [], glazed: { n: 0, wall: SS } }); mass(h, { u0: 0.05, u1: L - 0.05, v0: v, v1: 9, y1: 4.0, wall: SS, roof: 'none' });
      { const f = h.at(0); f.box(0, L, 3.75, 4.35, 0, 0.12, { color: h.trim }); for (const u of [0.45, 5.1, L - 4.9, L - 0.45]) f.box(u - 0.45, u + 0.45, h.lo, 3.75, 0, 0.16, { color: SS }); const sp = [[2.7, 4], [L / 2 + 0.1, 5], [L - 2.75, 5]]; sp.forEach(([c, n], k) => { const w = k === 0 ? 3.5 : 4.0, u0 = c - w / 2; f.panel(u0 - 0.1, u0 + w + 0.1, k ? 1.7 : 1.2, 3.72, 0.03, { color: h.trim, noSnow: true }); for (let i = k ? 0 : 0; i < n; i++) { const uu = u0 + w * (i + 0.5) / n; if (!k && i < 1) { f.window(uu - 0.12, 1.9, 0.45, 1.6, { ...h.win, out: 0.02 }); continue; } if (!k && i === 1) { entry(f, uu - 0.15, { y: 1.2, w: 0.85, h: 1.75, color: '#efe9da', trim: h.trim }); f.window(uu - 0.15, 3.1, 0.8, 0.5, { frame: h.trim, out: 0.04, mull: [2, 1] }); continue; } f.window(uu, 1.85, w / n - 0.18, 1.7, { ...h.win, arch: 0.2, out: 0.03 }); } }); steps(h, { u: 2.2, w: 2.4, v: 0, y: 1.2, color: '#9c5a48' }); }
      h.left(0).windows({ n: 4, u0: h.D - 8, u1: h.D - 0.4, y: 1.9, w: 1.1, h: 1.6, ...h.win }); h.right(L).windows({ n: 4, u0: 0.4, u1: 8, y: 1.9, w: 1.1, h: 1.6, ...h.win });
      chimney(h, { u: 8.4, v: v + 1.4, y1: 13.2, w: 0.85, color: '#8d5a3c' }); chimney(h, { u: 9, v: 9, y1: 12.9, w: 0.7 }); sides(h, { u0: 2.2, u1: 12.6, v0: 6, v1: 11, rows: [5], nR: 2 }); yardSign(h, 3.7, 1.8, 'TAU KAPPA\nEPSILON', { bg: '#dcdcd4', fg: '#a23a36', w: 1.7, h: 1.3 });
    },
    // ------- 909, 911, 913: modest neighbours of the mansions
    h909(id) {
      const h = house(id, 'N', { fd: 0.8, wall: '#4c5664', trim: '#dfe5ea', roof: RF.grey, found: '#5b6470' }), L = h.L, c = L / 2; mass(h, { v0: 1.2, y1: 6.3, roof: 'gableF', pitch: 1.05, over: 0.55 }); const f = h.at(1.2);
      W(h, 1.2, [1.7, L - 1.7], 4.2, 1.1, 1.8, { fw: 0.18 }); f.window(c, 7.5, 1.0, 0.55, { arch: 0.5, frame: h.trim, glass: '#c9d0d6', emit: 0, mull: [1, 1], fw: 0.14 }); f.window(L - 1.8, 1.3, 2.2, 1.6, { ...h.win, mull: [2, 1] });
      mass(h, { u0: 0.3, u1: 3.5, v0: -0.4, v1: 1.4, y1: 3.1, roof: 'gableF', pitch: 0.55, over: 0.3, trim: h.trim, wall: h.trim, gw: h.wall, bare: 0 }); entry(h.at(-0.4), 1.2, { y: 0.8, color: '#dfe5ea', trim: '#8b97a3' }); W(h, -0.4, [2.5], 1.4, 1.2, 1.4, { frame: '#8b97a3' }); steps(h, { u: 1.2, w: 1.3, v: -0.4, y: 0.8 }); sides(h, { v0: 1.8, rows: [1.4, 4.2] });
    },
    h911(id) {
      const h = house(id, 'N', { fd: 0.9, wall: '#5a3a2f', trim: '#6b3a2d', roof: '#54423a', found: '#4a332b', win: { frame: '#d9cfc4', fw: 0.08 } }), L = h.L, c = L / 2; mass(h, { v0: 1.4, y1: 6.2, roof: 'gambrelF', over: 0.4, belt: 6.1 });
      W(h, 1.4, [1.4, L - 1.4], 3.9, 0.9, 1.6); W(h, 1.4, [c - 1.4, c + 1.4], 6.7, 0.75, 1.35); W(h, 1.4, [L - 1.4], 1.4, 1.5, 1.6, { mull: [2, 2] });
      porch(h, { u0: 0.2, u1: 3.6, v0: 0, v1: 1.4, floor: 0.9, y: 3.0, beam: 0.25, rise: 0.5, glazed: { n: 3, skip: [[0.3, 1.2]] }, st: { u: 0.85, w: 1.2 } }); entry(h.at(0), 0.85, { y: 0.9, w: 0.8, color: '#8a5a44', trim: '#6b3a2d' }); sides(h, { v0: 2, rows: [1.4, 4] });
    },
    h913(id) {
      const h = house(id, 'N', { fd: 1.6, wall: '#e9e8e4', trim: '#7d7a76', roof: '#6b6862', found: '#6b6660', win: { frame: '#f3f2ee', fw: 0.1 } }), L = h.L, c = L / 2; mass(h, { v0: 2.4, y1: 7.0, roof: 'gableF', pitch: 1.1, over: 0.5 });
      W(h, 2.4, [1.9, c, L - 1.9], 5.0, 0.85, 1.6); W(h, 2.4, [c], 8.4, 0.7, 1.2); W(h, 2.4, [c], 10.4, 0.5, 0.7); porch(h, { u0: 0, u1: L, v0: 0, v1: 2.4, floor: 1.6, y: 4.0, beam: 0.3, rise: 0.7, cols: [0.15, L / 3, 2 * L / 3, L - 0.15], cw: 0.16, color: '#77736e', skirt: '#6b6660', glazed: { n: 6, sill: 0.8, wall: '#e9e8e4', win: { glass: '#5a5a58', mull: [1, 1], frame: '#8d8984' } }, st: { u: c, w: 1.4 } }); entry(h.at(0), c, { y: 1.6, color: '#77736e' }); sides(h, { v0: 3, rows: [2.2, 5] });
    },
  }; }
  function flag(c, W2, H) { for (let i = 0; i < 13; i++) { c.fillStyle = i % 2 ? '#f2f2ee' : '#b22234'; c.fillRect(0, H * i / 13, W2, H / 13 + 1); } c.fillStyle = '#3c3b6e'; c.fillRect(0, 0, W2 * 0.4, H * 7 / 13); }

  // =============================================================================== houses without a photo: period types, individual colours
  function smallHouses() {
    // type: front (gable to street), four (foursquare), side (side gable), queen (cross gable with a corner turret), dutch (gambrel)
    const H = (dir, type, wall, trim, roof, o = {}) => (id) => {
      const h = house(id, dir, { wall, trim, roof, fd: o.fd ?? 0.9, found: o.found ?? '#857b70' }), L = h.L, D = h.D, pd = o.pd ?? Math.min(2.2, D * 0.18), c = L / 2, y1 = o.y1 ?? 6.7, v = pd, n = o.n ?? Math.max(2, Math.round(L / 3.2));
      const two = Array.from({ length: n }, (_, i) => L * (i + 0.5) / n), v1 = o.depth ?? D;
      if (o.wing) { const [a, e] = o.wing; mass(h, { u0: a, u1: e, v0: v1 - 1, y1: 5.4, roof: 'gableF', pitch: 0.8 }); sides(h, { u0: a, u1: e, v0: v1 + 0.5, rows: [1.4, 3.6], nR: 2, nB: 2, ht: 1.4 }); }
      if (type === 'front' || type === 'dutch') { mass(h, { v0: v, y1, roof: type === 'dutch' ? 'gambrelF' : 'gableF', pitch: o.pitch ?? 0.95, upper: o.upper, split: o.upper && 3.9, belt: o.belt, corner: !o.belt }); W(h, v, two, 4.4, 0.95, 1.65); W(h, v, L > 9 ? [c - 0.7, c + 0.7] : [c], y1 + 0.6, 0.75, 1.2); }
      if (type === 'side') { mass(h, { v0: v, v1, y1, roof: 'gableS', pitch: o.pitch ?? 0.75, belt: o.belt, corner: !o.belt }); W(h, v, two, 4.4, 0.95, 1.65); for (const u of o.dorm ?? [c]) dormer(h, { u, w: 1.7, y: y1 + 0.6, ht: 1.3, v: v + 0.6, pp: o.pitch ?? 0.75 }); }
      if (type === 'four') { mass(h, { v0: v, y1, roof: 'hip', pitch: o.pitch ?? 0.68, over: 0.75, belt: o.belt, upper: o.upper, split: o.upper && 3.9 }); W(h, v, two, 4.4, 1.0, 1.65); dormer(h, { u: c, w: 2.4, y: y1 + 1.35, ht: 1.2, v: v + 0.7, roof: 'hip', pp: o.pitch ?? 0.68, win: { w: 1.4, mull: [2, 2] } }); }
      if (type === 'queen') { const f = L * 0.58; mass(h, { v0: v + 1, y1, roof: 'hip', pitch: 0.9, upper: o.upper, split: o.upper && 3.9 }); mass(h, { u0: 0, u1: f, v0: v, v1: v + 7, y1, roof: 'gableF', pitch: 1.1, upper: o.upper, split: o.upper && 3.9, belt: 3.9 }); W(h, v, [f * 0.28, f * 0.72], 4.4, 0.9, 1.65); W(h, v, [f / 2], y1 + 0.5, 0.8, 1.3); turret(h, { u: L - 1.9, v: v + 1.9, r: 1.8, y1: y1 + 1.4, cone: 3.6, wins: [{ y: 1.5, h: 1.8, w: 0.85 }, { y: 4.4, h: 1.7, w: 0.85 }], belts: [3.9] }); }
      const p = { u0: 0.2, u1: L - 0.2, v0: 0, v1: v, y: 3.4, beam: 0.3, floor: h.fd, rise: 0.7, skirt: o.skirt ?? LATTICE, cw: 0.22 }, d = o.door ?? L * 0.25;
      if (o.porch === 'none') { steps(h, { u: d, w: 1.5, v, y: h.fd }); h.at(v).canopy({ u0: d - 0.9, u1: d + 0.9, y: 3.35, h: 0.18, depth: 1.0, color: trim }); entry(h.at(v), d, { y: h.fd, color: o.dc ?? '#5b3a30', trim }); }
      else if (o.porch === 'glazed') { porch(h, { ...p, glazed: { n: Math.round(L / 1.4), skip: [[d - 0.75, d + 0.75]] }, st: { u: d, w: 1.5 } }); entry(h.at(0), d, { y: h.fd, color: o.dc ?? '#5b3a30', trim }); }
      else if (o.porch === 'entry') { porch(h, { ...p, u0: d - 1.4, u1: d + 1.4, roof: 'flat', cols: [d - 1.2, d + 1.2], round: true, peds: [{ u: d, w: 3, r: 0.8 }], st: { u: d, w: 1.7 } }); entry(h.at(v), d, { y: h.fd, color: o.dc ?? '#5b3a30', trim, side: 0.25 }); }
      else { const k = Math.max(2, Math.round(L / 3)); porch(h, { ...p, round: o.round ?? false, cols: Array.from({ length: k + 1 }, (_, i) => 0.4 + (L - 0.8) * i / k), rails: d < c ? [[d + 1, L - 0.4]] : [[0.4, d - 1]], st: { u: d, w: 1.7 }, peds: o.ped ? [{ u: d, w: 2.8, r: 0.75 }] : [] }); entry(h.at(v), d, { y: h.fd, color: o.dc ?? '#5b3a30', trim }); }
      W(h, v, two.filter(u => Math.abs(u - d) > 1.4), 1.5, 1.05, 1.7); sides(h, { v0: v + 1, v1, rows: [1.5, 4.4] }); if (o.chim !== false) chimney(h, { u: L * 0.66, v: v + (v1 - v) * 0.5, y1: y1 + (type === 'side' || type === 'four' ? Math.min(L, v1 - v) * 0.36 : L * 0.45) + 1.2, w: 0.65 });
      if (o.sign) yardSign(h, o.su ?? c + 1, 1.7, o.sign, o.so); if (o.num) h.at(o.porch === 'none' || o.porch === 'entry' ? v : 0).sign({ u: d + 0.95, y: 2.2, w: 0.45, h: 0.18, out: 0.05, text: o.num, bg: wall, fg: trim });
    };
    return {
      h901: H('N', 'front', '#c4d0bd', '#8d9c8c', RF.grey, { porch: 'none', pitch: 0.75, y1: 5.8, chim: false }),
      h905: H('N', 'front', '#b9a88a', '#efeae0', RF.brown, { porch: 'glazed' }), h907: H('N', 'side', '#8794a0', '#f0eee8', RF.dark, { dorm: [] }),
      h1007: H('N', 'front', '#d8cfae', '#5f4a3a', RF.brown, { upper: '#a98d62', door: 1.8 }), h1010: H('S', 'side', '#cdd2d0', '#f4f3ef', RF.grey, { porch: 'entry', door: 6.4, dorm: [3, 9.8] }),
      h1103: H('N', 'queen', '#7f9b8c', '#efece2', RF.grey, { upper: '#9db3a4' }), h1105: H('N', 'four', '#e3dfd3', '#4d6272', RF.dark, { belt: 3.9 }), h1106: H('S', 'front', '#a7b4bd', '#f2f0ea', RF.dark, { door: 5 }),
      h1107: H('N', 'side', '#85574f', '#efe9dc', RF.grey, { ped: true, dorm: [4, 11], door: 7.4, depth: 11, wing: [0.3, 6.6] }), h1111: H('N', 'dutch', '#d9d3c4', '#5c6b57', RF.green, { porch: 'entry' }), h1115: H('N', 'four', '#8a5f45', '#efe8da', RF.brown, { upper: '#b99b70', round: true, ped: true, door: 7.1 }),
      tkp: H('N', 'queen', '#5e6f86', '#ece9e1', RF.dark, { upper: '#73859b', sign: 'THETA\nKAPPA PSI', so: { bg: '#24345c', fg: '#e8c65a' }, su: 9 }), h1205: H('N', 'side', '#d2c39c', '#f1eee6', RF.brown, { porch: 'glazed', dorm: [6.3] }), h1207: H('N', 'side', '#7c8f78', '#eeeadd', RF.grey, { belt: 3.9, dorm: [4.2, 12], depth: 9.5, wing: [8.8, 15.4] }),
      h1213: H('N', 'front', '#c9cfd3', '#53606b', RF.dark, { porch: 'glazed' }), h1306: H('S', 'front', '#cfc6b2', '#efece4', RF.dark, { porch: 'none', chim: false, y1: 5.8 }),
      a1203: H('N', 'four', '#7f4b3a', '#e6dfd0', RF.dark, { y1: 9.4, porch: 'entry', door: 6.6, num: '1203' }),
    };
  }

  // =============================================================================== apartments, church, bank
  function blocks() { return {
    kat(id) {                                                         // 1114 Kataluma: charcoal panels, cedar strips, grey stone tower with a round emblem
      const h = house(id, 'S', { fd: 0.3, wall: '#333d4c', trim: '#2b2f36', roof: '#54575c', found: '#5a5d62', win: { frame: '#1f242b', fw: 0.07 } }), L = h.L, CD = '#a9622f';
      mass(h, { y1: 8.7, roof: 'gableF', pitch: 0.3, over: 0.5, bare: 0 }); const f = h.at(0); for (const u of [0.5, L - 0.5]) f.box(u - 0.5, u + 0.5, 0.3, 8.6, 0, 0.1, { color: CD }); f.box(L / 2 - 2.1, L / 2 + 2.1, h.lo, 12.6, 0, 1.1, { color: '#8b8a88' }); f.box(L / 2 - 2.2, L / 2 + 2.2, 12.6, 13.0, -1, 1.2, { color: '#2b2f36' });
      for (const y of [3.2, 6]) for (const u of [2.4, L - 2.4]) f.panel(u - 1.2, u + 1.2, y, y + 0.05, 0.03, { color: '#222a35', noSnow: true });
      const O = (r, o, c) => { const P = arc(L / 2, 10.2, r, r, 0, 360, 18); for (let i = 0; i < 18; i++) Q(f._v(L / 2, 10.2, o), f._v(...P[i], o), f._v(...P[i + 1], o), f._v(...P[i + 1], o), [f.n[0], 0, f.n[1]], { color: c, noSnow: true }); }; O(1.35, 1.14, '#3a3330'); O(1.22, 1.17, '#a87f68');
      for (const [s, n] of [[h.left(0), -1], [h.right(L), 1]]) { for (const y of [0.9, 3.7, 6.5]) s.windows({ n: 11, u0: 1, u1: h.D - 1, y, w: 1.0, h: 1.5, ...h.win }); for (let i = 0; i < 5; i++) { const u = 5 + i * 7.4; s.box(u - 0.5, u + 0.5, 0.3, 8.5, 0, 0.09, { color: CD }); } void n; }
      { const s = h.left(0); mass(h, { u0: -3, u1: 0.1, v0: 22, v1: 28, y1: 8.4, roof: 'flat', wall: CD, over: 0.3 }); const g = h.at(22); g.panel(-2.7, -0.3, 0.3, 3, 0.05, { color: '#46525f', noSnow: true, emit: 0.5 }); g.sign({ u: -1.5, y: 4.6, w: 2.4, h: 1.2, text: 'KATALUMA\nAPARTMENTS', bg: '#2b2f36', fg: '#e8e2d6' }); void s; }
      const c = h.at(-6), g = c.ground(-3, 0); c.box(-3.7, -2.5, g - 0.3, g + 1.2, -0.3, 0.3, { color: '#8b8a88' }); c.sign({ u: -3.1, y: g + 1.2, w: 1.3, h: 1.6, text: 'KATALUMA\nAPARTMENTS\n1114', bg: '#23272e', fg: '#d9a45c' });
    },
    t1202(id) {                                                       // 1202 townhomes: taupe clapboard, sage centre bays under broad gables, brick base
      const h = house(id, 'S', { fd: 1.3, wall: '#8f8577', trim: '#efece4', roof: '#8a857e', found: '#74483e' }), L = h.L, k = 5, w = L / k;
      mass(h, { v0: 0.4, y1: 6.2, roof: 'gableS', pitch: 0.5, belt: 3.3, over: 0.5 });
      for (let i = 0; i < k; i++) { const c = w * (i + 0.5); mass(h, { u0: c - 2.5, u1: c + 2.5, v0: 0, v1: 6, y1: 6.2, roof: 'gableF', pitch: 0.62, over: 0.5, wall: '#8c9a80', gw: '#8f8577', solid: false, belt: 6.0 });
        const f = h.at(0); W(h, 0, [c - 1.3, c + 1.3], 4.2, 1.0, 1.25, { mull: [2, 2] }); for (const s of [-1, 1]) entry(f, c + s * 1.0, { y: 0.35, w: 0.95, color: '#3a302c', side: 0.2, fan: false }); f.box(c - 2.6, c + 2.6, 2.95, 3.12, 0, 1.1, { color: h.trim }); Q(f._v(c - 2.6, 3.12, 1.1), f._v(c + 2.6, 3.12, 1.1), f._v(c + 2.6, 3.6, 0), f._v(c - 2.6, 3.6, 0), [f.n[0], 2, f.n[1]], { color: h.roof }); steps(h, { u: c, w: 3.4, v: 0, y: 0.35, color: '#a8a8a6' });
        const us = [c - w / 2 + 1.1, c + w / 2 - 1.1]; W(h, 0.4, us, 4.2, 1.0, 1.25, { mull: [2, 2] }); W(h, 0.4, us, 1.55, 1.1, 1.15, { mull: [2, 2] }); }
      const g = h.back(h.D); g.box(0, L, 3.0, 3.35, 0, 1.0, { color: h.trim }); for (let i = 0; i < 10; i++) { const u = L * (i + 0.5) / 10; g.panel(u - 1.4, u + 1.4, g.ground(u) - 0.2, 2.5, 0.04, { color: h.trim, noSnow: true }); g.panel(u - 1.25, u + 1.25, g.ground(u) - 0.2, 2.35, 0.06, { color: '#4a413c', noSnow: true }); g.window(u, 4.1, 0.95, 1.3, h.win); }
    },
    t1202b(id) { const h = house(id, 'E', { fd: 1.0, wall: '#8f8577', trim: '#efece4', roof: '#8a857e', found: '#74483e' }); mass(h, { y1: 6, roof: 'gableS', pitch: 0.5, belt: 3.1 }); W(h, 0, [2.5, 7.5, 12.5, 17.5, 22.5].filter(u => u < h.L - 1), 4, 1, 1.3); for (const u of [2.8, 9, 15.2, 21.4]) if (u < h.L - 1) entry(h.at(0), u, { y: 0.3, color: '#3a302c' }); sides(h, { rows: [1.4, 4], nR: 3, nB: 6 }); },
    nei(id) {                                                         // 1308 The Neighbors: three storeys over a rear basement, stone ends, green hipped roof
      const h = house(id, 'S', { fd: 0.3, wall: '#c4bba4', trim: '#f1eee6', roof: '#4f7a55', found: '#a39c8c', win: { fw: 0.09 } }), L = h.L, c = L / 2, SN = '#9c8270', y1 = 8.9;
      mass(h, { v0: 2.4, v1: h.D, y1, roof: 'hip', pitch: 0.36, over: 0.7, belt: [3.05, 5.95] }); mass(h, { u0: c - 11.5, u1: c + 11.5, v0: 1.2, v1: h.D - 1, y1: y1 + 0.5, roof: 'hip', pitch: 0.36, over: 0.7, belt: [3.05, 5.95] });
      const f = h.at(1.2), g = h.at(2.4), ys = [1.0, 3.9, 6.8]; for (const u of [6.2, L - 6.2]) g.box(u - 2.6, u + 2.6, h.lo, y1 - 0.1, 0, 0.14, { color: SN });
      for (const y of ys) { for (const u of [6.2, L - 6.2]) g.windows({ us: [u - 1.4, u + 1.4], y, w: 0.9, h: 1.2, out: 0.15, ...h.win }); g.windows({ us: [1.8, L - 1.8], y, w: 1.3, h: 1.4, ...h.win, mull: [2, 1] }); f.windows({ us: [c - 9.6, c - 1.3, c + 1.3, c + 9.6], y, w: 1.3, h: 1.4, ...h.win, mull: [2, 1] }); }
      for (const s of [-1, 1]) for (const [i, y] of [0.1, 3.05, 5.95].entries()) { const u = c + s * 5.6; f.panel(u - 2.3, u + 2.3, y + 0.15, y + 2.6, 0.03, { color: '#8b8472', noSnow: true }); f.panel(u - 1.5, u + 0.4, y + 0.2, y + 2.3, 0.05, { color: '#46525f', noSnow: true, emit: 0.3 }); if (i) { f.box(u - 2.4, u + 2.4, y - 0.08, y + 0.12, 0, 1.3, { color: h.trim }); rail(f, u - 2.4, u + 2.4, y + 0.12, 1.28, '#efece4', 0.34); } for (const k of [-2.35, 2.35]) f.box(u + k - 0.09, u + k + 0.09, 0, y1, 1.12, 1.3, { color: h.trim }); }
      porch(h, { u0: c - 3, u1: c + 3, v0: -1.4, v1: 1.2, floor: 0.12, y: 2.7, beam: 0.3, cols: [c - 2.7, c - 0.95, c + 0.95, c + 2.7], cw: 0.3, colColor: '#a8763f', color: '#a8763f', roof: 'shed', rise: 0.8, peds: [{ u: c, w: 3.4, r: 1.2, color: '#d8c8a0' }], ends: false }); entry(f, c, { y: 0.12, w: 1.7, color: '#46525f', side: 0.4 }); f.sign({ u: c, y: y1 - 0.35, w: 4.2, h: 0.5, text: 'THE NEIGHBORS', bg: '#c4bba4', fg: '#3b4a3c', out: 0.06, edge: '#c4bba4' });
      for (const y of ys) { h.right(L).windows({ n: 4, u0: 3, y, w: 1.2, h: 1.4, ...h.win }); h.left(0).windows({ n: 4, u1: h.D - 3, y, w: 1.2, h: 1.4, ...h.win }); h.back(h.D).windows({ n: 12, y, w: 1.2, h: 1.4, ...h.win }); }
    },
    church(id) {                                                      // Good Shepherd Lutheran, inferred: low brick hall with one broad gable to the street
      const h = house(id, 'S', { fd: 0.4, wall: '#8d6350', trim: '#e9e4d8', roof: '#5a4d47', found: '#8a7a6c' }), L = h.L, c = L / 2; mass(h, { v0: 1.5, y1: 3.6, roof: 'gableF', pitch: 0.55, over: 1.0, gw: '#ded6c4' }); const f = h.at(1.5);
      for (const k of [-3, -2, -1, 1, 2, 3]) f.panel(c + k * 1.5 - 0.55, c + k * 1.5 + 0.55, 3.8, 3.8 + (11.5 - Math.abs(k * 1.5) - 0.9) * 0.55 - 1, 0.05, { color: ['#4a5f7c', '#7c5a4a', '#4f6d5a'][Math.abs(k) - 1], noSnow: true, emit: 0.35 });
      f.box(c - 0.16, c + 0.16, 4.2, 9.2, 0, 0.2, { color: '#4a3527' }); f.box(c - 1.2, c + 1.2, 7.4, 7.7, 0, 0.2, { color: '#4a3527' }); f.canopy({ u0: c - 3, u1: c + 3, y: 2.9, h: 0.3, depth: 2, color: '#e9e4d8' }); entry(f, c, { y: 0.2, w: 1.7, side: 0.8, color: '#5b3a2a' }); steps(h, { u: c, w: 5, v: 1.5, y: 0.2 }); f.sign({ u: c - 7, y: 1.5, w: 5, h: 0.9, text: 'GOOD SHEPHERD\nLUTHERAN CHURCH', bg: '#6e4a3a', fg: '#f3eee0', edge: '#6e4a3a', out: 0.05 });
      h.right(L).windows({ n: 7, u0: 3, y: 1.1, w: 1.2, h: 1.8, ...h.win }); h.left(0).windows({ n: 7, u1: h.D - 3, y: 1.1, w: 1.2, h: 1.8, ...h.win });
    },
    unite(id) { const h = house(id, 'S', { fd: 0.4, wall: '#b8a68c', trim: '#ece8de', roof: '#5b5a58', found: '#7f4b3a' }), L = h.L; mass(h, { v0: 0.6, y1: 6.2, roof: 'hip', pitch: 0.45, over: 0.7, split: 3.2, wall: '#8a5644', upper: '#c3b59c', belt: 3.1 }); W(h, 0.6, [2.5, 6, 9.5, 20.7, 24.2, 27.7], 1.1, 1.6, 1.5, { mull: [2, 1] }); W(h, 0.6, [2.5, 6, 9.5, 13, 17.2, 20.7, 24.2, 27.7], 4.1, 1.2, 1.4); entry(h.at(0.6), 15.1, { y: 0.3, w: 1.6, side: 0.4, color: '#46525f' }); porch(h, { u0: 12.6, u1: 17.6, v0: -1, v1: 0.6, floor: 0.3, y: 2.8, cols: [12.8, 17.4], cw: 0.3, roof: 'flat', ends: false, peds: [{ u: 15.1, w: 5, r: 1.1 }], st: { u: 15.1, w: 3, side: null } }); sides(h, { v0: 1, rows: [1.1, 4.1] }); yardSign(h, 21, 3, 'unitē\nMENTAL HEALTH\n& WELLNESS', { bg: '#f1efe9', fg: '#2f5f63', w: 2.2, h: 1.2, scale: [1.4, 0.7, 0.7] }); },
    a1104(id) { const h = house(id, 'S', { fd: 0.8, wall: '#b7ab97', trim: '#efebe2', roof: RF.dark, found: '#7f4b3a' }), L = h.L; mass(h, { y1: 9.2, roof: 'gableF', pitch: 0.55, belt: [3.6, 6.4], corner: true }); for (const y of [1.4, 4.2, 7.0]) W(h, 0, y < 2 ? [2, L - 2] : [2, L / 2, L - 2], y, 1.2, 1.5, { mull: [2, 1] }); entry(h.at(0), L / 2, { y: 0.8, color: '#5b3a30', side: 0.3 }); h.at(0).canopy({ u0: L / 2 - 1.3, u1: L / 2 + 1.3, y: 3.2, h: 0.2, depth: 1.2, color: h.trim }); steps(h, { u: L / 2, w: 2, v: 0, y: 0.8 }); sides(h, { rows: [1.4, 4.2, 7.0] }); },
    a1110(id) { const h = house(id, 'S', { fd: 0.6, wall: '#7e8b8f', trim: '#efece4', roof: RF.dark, found: '#8b8780' }), L = h.L; mass(h, { v0: 0.8, y1: 6.2, roof: 'gableS', pitch: 0.55, belt: 3.3 }); for (const c of [L * 0.25, L * 0.75]) { mass(h, { u0: c - 3.4, u1: c + 3.4, v0: 0, v1: 7, y1: 6.2, roof: 'gableF', pitch: 0.7, wall: '#b9b29f', solid: false, belt: 3.3 }); W(h, 0, [c - 1.8, c + 1.8], 4.1, 1.1, 1.4); W(h, 0, [c - 2.1, c + 2.1], 1.2, 1.2, 1.4); entry(h.at(0), c, { y: 0.6, color: '#51302a' }); h.at(0).canopy({ u0: c - 1, u1: c + 1, y: 3.0, h: 0.2, depth: 1.1, color: h.trim }); steps(h, { u: c, w: 1.8, v: 0, y: 0.6 }); } W(h, 0.8, [1.9, L / 2 - 1.8, L / 2 + 1.8, L - 1.9], 4.1, 1.1, 1.4); W(h, 0.8, [1.9, L / 2 - 1.8, L / 2 + 1.8, L - 1.9], 1.2, 1.1, 1.4); sides(h, { v0: 1.4, rows: [1.2, 4.1] }); },
    bank(id) {                                                        // Flagstar, inferred: low brick bank with a hipped roof, aligned to its footprint
      const h = house(id, [0.36, -0.93], { fd: 0.3, wall: '#84604f', trim: '#e9e5da', roof: '#5b5f62', found: '#77716a' }), L = h.L, c = L / 2; mass(h, { u0: 2, u1: L - 2, v0: 3, y1: 4, roof: 'hip', pitch: 0.5, over: 1 }); mass(h, { u0: c - 4, u1: c + 4, v0: 1.4, v1: 9, y1: 4.4, roof: 'gableF', pitch: 0.6, over: 0.6, gw: '#e9e5da' });
      h.at(1.4).storefront({ u0: c - 2.6, u1: c + 2.6, y: 0.1, h: 3, doors: [0.5], frame: '#33373c' }); h.at(1.4).sign({ u: c, y: 3.45, w: 4.6, h: 0.75, text: 'FLAGSTAR BANK', bg: '#f1efea', fg: '#8b1f36' }); W(h, 3, [4.2, 6.6, L - 6.6, L - 4.2], 1.1, 1.4, 1.8, { mull: [2, 2] }); sides(h, { u0: 2, u1: L - 2, v0: 3.4, rows: [1.1], w: 1.4, ht: 1.8 });
    },
  }; }

  // =============================================================================== the 700 and 800 blocks of Shelden
  function shelden() {
    const plain = { win: null };
    return {
      post(id) { S.shell(id, { h: 5.4, front: 'N', wall: '#a77a55', side: '#a77a55', parapet: 0.7 }); const F = S.front(id, 'N'), L = F.L; F.band(5.1, 1.0, '#d9d3c6', 0.12); F.sign({ u: L / 2, y: 5.25, w: 12, h: 0.68, text: 'UNITED STATES POST OFFICE', bg: '#d9d3c6', fg: '#27365c', edge: '#d9d3c6' }); F.storefront({ u0: L / 2 - 5, u1: L / 2 + 5, h: 3.4, doors: [0.35, 0.65], bulk: 0.4, frame: '#6f7378' }); F.canopy({ u0: L / 2 - 5.6, u1: L / 2 + 5.6, y: 3.6, h: 0.35, depth: 1.8, color: '#d9d3c6', lit: true });
        F.windows({ us: [3, 6.5, 10, L - 10, L - 6.5, L - 3], y: 1.0, w: 1.3, h: 2.8, mull: [1, 2], frame: '#6f7378' }); F.sign({ u: 3.2, y: 4.35, w: 3.8, h: 0.42, text: 'HOUGHTON, MI 49931', bg: '#a77a55', fg: '#f0ece0', edge: '#a77a55', out: 0.04 }); const p = F.P(L - 2.2, 3), g = kit.heightAt(...p); b.cylinder({ x: p[0], z: p[1], y: g, r: 0.07, rTop: 0.04, h: 9, seg: 6, color: '#d5d7d8', noSnow: true }); const f = F.part(0, L); f.y0 = g; f.sign({ u: L - 1.3, y: 7.4, w: 1.8, h: 1.1, out: 3.0 - 2.97, res: 60, draw: flag }); },
      s709(id) { S.shell(id, { h: 7.2, front: 'N', wall: '#9d9484', side: '#8f8676', win: { floorH: 3.4, w: 1.2, spacing: 3.4, h: 0.42 } }); const F = S.front(id, 'N'); F.storefront({ u0: 0.5, u1: F.L - 0.5, h: 3.2, doors: [0.25, 0.75], bulkColor: '#6a4e3e' }); F.windows({ n: 5, y: 4.3, w: 1.2, h: 1.7 }); F.cornice({ y: 7.2, h: 0.6, depth: 0.35, color: '#d8d0bf' }); F.awning({ y: 3.7, drop: 0.5, depth: 0.9, color: '#3b4f5e' }); },
      biggby(id) { S.shell(id, { h: 4.9, front: 'N', wall: '#b9a88c', side: '#a99a80', win: { floorH: 4.4, w: 1.6, spacing: 4.4, h: 0.4 } }); const F = S.front(id, 'N'), L = F.L; F.storefront({ h: 3.1, doors: [0.25, 0.75], frame: '#2b2e33', bulkColor: '#7f4b3a' }); F.pilaster(L / 2, 0.5, 0, 4.9, '#7f4b3a', 0.12); F.sign({ u: L * 0.74, y: 3.65, w: 4.4, h: 1.0, text: 'BIGGBY COFFEE', bg: '#e27a24', fg: '#ffffff' }); F.sign({ u: L * 0.26, y: 3.65, w: 4.4, h: 1.0, text: "JIMMY JOHN'S", bg: '#17171a', fg: '#ffffff' });
        const W2 = S.front(id, 'W'); W2.sign({ u: W2.L - 3.2, y: 3.3, w: 4.2, h: 0.9, text: 'BIGGBY COFFEE', bg: '#e27a24', fg: '#fff' }); const E2 = S.front(id, 'E'); E2.sign({ u: 3.2, y: 3.3, w: 4.2, h: 0.9, text: "JIMMY JOHN'S", bg: '#17171a', fg: '#fff' }); },
      gem(id) { S.shell(id, { h: 5.6, front: 'E', wall: '#a8342c', side: '#a8342c', parapet: 0.5, win: { floorH: 5, w: 1.3, spacing: 4, h: 0.3 } }); const F = S.front(id, [0.84, -0.54]), L = F.L; F.y0 = Math.max(F.y0, S.front(id, 'E').y0 - 0.3); F.panel(0, L, -0.5, 6.1, 0.02, { color: '#a8342c' }); F.storefront({ h: 3, doors: [0.7], frame: '#efe9dc', bulkColor: '#6f6a62' }); F.awning({ u0: 0, u1: L, y: 3.75, drop: 0.6, depth: 0.9, color: '#2f4a3c' }); F.sign({ y: 4.15, w: Math.min(9, L - 1), h: 1.15, text: 'KEWEENAW GEM & GIFT', bg: '#f1ead8', fg: '#7a241c' });
        const E2 = S.front(id, 'E'); E2.windows({ n: 2, y: 1, w: 1.8, h: 1.7, mull: [2, 1] }); E2.band(5.3, 0.7, '#efe9dc', 0.1); const N = S.front(id, 'N'); N.band(5.3, 0.7, '#efe9dc', 0.1); },
      subway(id) { const RD = '#8e3527'; S.shell(id, { h: 4.2, front: 'S', wall: '#a2805f', side: '#97775a', parapet: 0.05, roof: '#8d8a84', win: null }); const ring = kit.footprint(id), y = S.front(id, 'S').y0; const o = kit.offsetRing(ring, 0.9); b.walls(o, y + 3.6, y + 4.6, { color: RD }); b.cap(o, y + 4.6, { color: '#7b7672' }); b.cap(o, y + 3.6, { color: '#c9c2b4', down: true, noSnow: true });   // red fascia: seen from the canal side in the waterfront photos
        const F = S.front(id, 'S'); F.storefront({ u0: 0.6, u1: F.L - 0.6, h: 3.1, doors: [0.5] }); F.sign({ y: 3.7, w: 6, h: 0.8, out: 0.98, text: 'SUBWAY', bg: '#1d6b3a', fg: '#f6d33c' }); const E2 = S.front(id, [0.55, 0.83]); void E2; const G = S.front([[-1326, -331.2], [-1344.8, -331.3], [-1344.8, -350.3], [-1326, -350.3]], 'S'); G.y0 = y; G.windows({ n: 5, u0: 0.6, u1: G.L - 0.6, y: 0.8, w: 2.2, h: 2.1, mull: [2, 1] }); const B = S.front(id, 'N'); B.windows({ n: 5, y: 0.2 + y - B.y0, w: 2, h: 1.6, mull: [2, 1] }); },
      poppy(id) { S.shell(id, { h: 4.6, front: 'S', wall: '#8b8f86', side: '#7d7a72', win: { floorH: 3.6, w: 1.4, spacing: 4, h: 0.4 } }); const F = S.front(id, 'S'); F.band(3.4, 1.8, '#3e4a48', 0.1); F.storefront({ h: 3.2, doors: [0.5], bulkColor: '#5d4636' }); F.sign({ y: 3.75, w: 7.5, h: 1.05, text: 'THE COPPER POPPY', bg: '#3e4a48', fg: '#dd8a52', edge: '#3e4a48', font: 'Georgia, serif', weight: 700 }); F.box(0, F.L, 5.2, 5.38, 0, 0.2, { color: '#b87346' }); },
      s710(id) { S.shell(id, { h: 6.6, front: 'S', wall: '#8a5240', side: '#7f4b3a', win: { floorH: 3.3, w: 1.1, spacing: 3.4, h: 0.45 } }); const F = S.front(id, 'S'); F.storefront({ u0: 0.6, u1: F.L - 0.6, h: 3.1, doors: [0.2, 0.8] }); F.windows({ n: 6, y: 4.1, w: 1.1, h: 1.6, sill: '#cfc6b4', lintel: '#cfc6b4' }); F.cornice({ y: 6.5, h: 0.7, depth: 0.35, color: '#cfc6b4', dentils: 0.6 }); },
      // Canal side and west end from a drone photo: glazed top floor, grey and cream blocks split by a blue fin, balconies on the
      // chamfered corner, blue two-storey box overhanging the west end. Heights are metres below the parapet top (T).
      hampton(id) {
        const BG = '#a99a88', GR = '#6c6862', CR = '#c9ad7c', BL = '#183260', BK = '#6f4a38', DK = '#33302f', GL = '#51646c', WF = { frame: '#d9d6cf', fw: 0.06, glass: GL };
        const A = [[-1209.5, -350.5], [-1246, -350.7], [-1246, -328], [-1209.5, -328]], B = [[-1246, -350.7], [-1265.9, -351], [-1269.3, -346.4], [-1270, -342.3], [-1264.4, -339.6], [-1261, -339.6], [-1261, -328], [-1246, -328]];
        const T = kit.heightAt(-1264, -353) + 19.3, ys = S.front(A, 'S').y0, wall = (ring, top, par, o) => S.shell(ring, { h: top - par - S.front(ring, 'S').y0, parapet: par, front: 'S', tag: id, wall: BG, side: BG, ...o });
        wall(A, T - 0.9, 0.5); wall(B, T, 0.5);
        const at = (P, Q2, n) => new Front(P, Q2, n, T), solid = (r, y0, y1, color, o = {}) => { b.walls(r, y0, y1, { color }); b.cap(r, y1, { color: o.top ?? '#8d8a84' }); b.cap(r, y0, { color: o.under ?? '#8b8378', down: true, noSnow: true }); S.colliders.push({ ring: r, bottom: y0, top: y1, tag: id }); };
        const box = (x0, x1, z0, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], room = (f, us, k, o) => { for (const u of us) { const y = -7.7 - 2.85 * k; f.window(u, y, 1.15, 1.4, { ...WF, mull: [1, 1], ...o }); f.panel(u - 0.55, u + 0.55, y - 0.52, y - 0.1, 0.05, { color: '#3b3836', noSnow: true }); } };
        // the block on columns at the street end, open below
        solid(box(-1209.5, -1203.2, -350.5, -338.7), T - 12.4, T - 0.9, BG);
        for (const z of [-349.9, -339.3]) { const g = kit.heightAt(-1203.8, z); b.box({ x: -1203.9, z, y: g - 0.5, w: 1.1, d: 1.1, h: T - 12.4 - g + 0.5, color: BG }); S.colliders.push({ ring: box(-1204.5, -1203.3, z - 0.6, z + 0.6), bottom: g - 0.5, top: T - 12.4, tag: id }); }
        // ---- canal side, u = metres west of the east end
        const N = at([-1203.2, -350.72], [-1265.9, -351.02], [-0.005, -1]), U = (x) => -1203.2 - x, big = { mull: [3, 2], frame: '#262b30', fw: 0.07, glass: '#5d757c' };
        const lo = Math.min(...[-1212, -1228, -1246, -1265].map(x => kit.heightAt(x, -352))) - T - 1;
        N.panel(U(-1211.5), U(-1244.6), lo, -5.5, 0.03, { color: GR }); N.panel(U(-1246.6), U(-1260), lo, -5.4, 0.03, { color: CR }); N.box(U(-1244.6), U(-1246.8), lo, 1.0, -1.2, 0.75, { color: BL });
        for (const x of [-1211.5, -1226, -1244.6]) if (x !== -1211.5) N.panel(U(x) - 0.03, U(x) + 0.03, lo, -5.5, 0.04, { color: '#5a5751', noSnow: true });
        for (const [u0, u1, y] of [[0, U(-1244.6), -5.5], [U(-1246.8), 62.7, -5.4]]) N.box(u0, u1, y, y + 0.22, 0, 0.12, { color: '#b9ab98' });
        for (const k of [1, 2, 3, 4]) N.panel(U(-1211.5), 62.7, -5.75 - 2.85 * k, -5.7 - 2.85 * k, 0.045, { color: '#8a8071', noSnow: true });
        for (let i = 0; i < 10; i++) N.window(2.4 + i * 4.12, -4.75, 3.1, 2.7, { ...big, out: 0.02 }); for (const x of [-1248.7, -1252.2, -1255.7, -1259.2, -1262.8]) N.window(U(x), -4.75, 2.7, 2.95, { ...big, out: 0.02 });
        for (const k of [0, 1, 2, 3, 4]) { for (const x of [-1216, -1224.2, -1232.4, -1240.6]) if (x < -1220 || k < 2) room(N, [U(x) - 0.8, U(x) + 0.8], k, { out: 0.03 }); if (k < 2) room(N, [U(-1207.6) - 0.8, U(-1207.6) + 0.8], k); if (k < 4) { room(N, [U(-1249.4), U(-1251.1), U(-1255.9), U(-1257.6)], k, { out: 0.03 }); N.panel(U(-1263) - 0.85, U(-1263) + 0.85, -8.4 - 2.85 * k, -6 - 2.85 * k, 0.03, { color: '#cbb791', noSnow: true }); room(N, [U(-1263)], k, { out: 0.03 }); } }
        { const g = N.ground(U(-1254), 0.6); for (const x of [-1248.4, -1251.6, -1254.9, -1258.2]) N.panel(U(x) - 1.35, U(x) + 1.35, g + 0.15, g + 3.05, 0.06, { color: '#2b3238', noSnow: true, emit: 0.3 }); const d = N.ground(U(-1262)); N.door(U(-1261.6), { y: d, color: '#3a2c28', glass: '#3a2c28', emit: 0 }); }
        { const g = N.ground(U(-1230)); N.panel(U(-1211.5), U(-1244.6), lo, g + 0.9, 0.05, { color: BK }); }
        N.sign({ u: U(-1258), y: -1.5, w: 10.4, h: 1.15, text: 'Hampton Inn & Suites', bg: BG, fg: '#8c1c2b', edge: BG, out: 0.05, font: 'Georgia, serif', weight: 700 });
        // terrace with its blue portal
        { const u0 = U(-1209.5), u1 = U(-1220.5), y = -16.2; N.panel(u0 + 0.5, u1 - 0.5, y, y + 4.6, 0.06, { color: BK }); for (const u of [u0 + 2.6, u0 + 5.6, u0 + 8.6]) N.panel(u - 1.3, u + 1.3, y + 0.1, y + 3.4, 0.09, { color: '#2b3238', noSnow: true, emit: 0.35 }); N.box(u0, u1, y + 4.5, y + 5.3, 0, 2.2, { color: BL }); for (const u of [u0, u1 - 0.7]) N.box(u, u + 0.7, y, y + 4.5, 0, 2.2, { color: BL });
          N.box(u0 - 3, u1, y - 0.8, y, 0, 4, { color: '#8f8a82' }); rail(N, u0 - 3, u1, y, 3.95, DK, 0.5); const gd = Math.min(N.ground(u0, 3.6), N.ground(u1, 3.6)); if (gd < y - 1.2) for (const u of [u0 - 2.6, u1 - 0.6]) N.box(u - 0.3, u + 0.3, gd - 0.5, y - 0.8, 3.1, 3.7, { color: '#8f8a82' }); S.colliders.push({ ring: [N.P(u0 - 3), N.P(u1), N.P(u1, 4), N.P(u0 - 3, 4)], bottom: T + y - 0.8, top: T + y, tag: id }); }
        // ---- chamfered corner: five balconies, then the tan end wall
        const C = S.front(B, [-0.8, -0.6]); C.y0 = T; C.panel(0, 0.9, lo, 0, 0.02, { color: BG });
        for (let k = 0; k < 5; k++) { const y = -5.7 - 2.85 * k; C.panel(1, 4.9, y, y + 2.35, 0.04, { color: k ? '#33383a' : '#8d8172', noSnow: true }); for (const u of k ? [1.7, 2.95, 4.2] : [2, 4.2]) C.panel(u - 0.52, u + 0.52, y + 0.1, y + 2.15, 0.06, { color: '#4b5a5f', noSnow: true, emit: k % 2 ? 0.5 : 0.1 }); C.box(0.7, 5.2, y - 0.28, y, 0, 1.5, { color: '#5b4436' }); rail(C, 0.7, 5.2, y, 1.48, '#4a382e', 0.3, 1.0); C.panel(1.3, 2.2, y + 0.1, y + 0.8, 0.9, { color: '#7f8f3a', noSnow: true }); }
        const E = at(B[2], B[3], [-0.986, -0.168]); E.panel(0, E.L, lo, 0, 0.03, { color: CR }); const Sw = S.front(B, [-0.43, 0.9]); Sw.y0 = T; Sw.panel(0, Sw.L, lo, 0, 0.03, { color: CR });
        // ---- west end: blue box over a brick recess and a corner pier
        solid(box(-1264.4, -1257, -339.7, -327.4), T - 8.6, T - 1.2, BL, { under: '#6b655f' }); const W1 = at([-1264.4, -339.7], [-1264.4, -327.4], [-1, 0]); for (const y of [-4.9, -7.7]) for (let i = 0; i < 5; i++) W1.window(3.3 + i * 1.75, y, 1.2, 1.35, { ...WF, mull: [1, 1] });
        const S1 = at([-1264.4, -327.4], [-1257, -327.4], [0, 1]); for (const y of [-4.9, -7.7]) S1.windows({ n: 3, y, w: 1.3, h: 1.35, ...WF, mull: [1, 1] });
        const W2 = at([-1261, -339.6], [-1261, -328], [-1, 0]); W2.panel(0, W2.L, lo, -8.6, 0.03, { color: BK }); for (const k of [1, 2]) W2.windows({ us: [2.4, 5.2, 8.6], y: -7.7 - 2.85 * k, w: 1.4, h: 1.4, ...WF, mull: [1, 1], out: 0.03 }); { const g = kit.heightAt(-1263.6, -328.4); b.box({ x: -1263.4, z: -328.3, y: g - 0.5, w: 1.9, d: 1.5, h: T - 8.6 - g + 0.5, color: '#8f8171' }); S.colliders.push({ ring: box(-1264.4, -1262.4, -329.1, -327.5), bottom: g - 0.5, top: T - 8.6, tag: id }); W2.box(4, 9.5, g - T + 3.0, g - T + 3.3, 0, 2.4, { color: BL }); W2.door(6.7, { y: W2.ground(6.7), double: true, out: 0.03 }); }
        // ---- street side, after the published rendering: cream block with the entrance, brick strip, blue fin, taller tan tower
        const F = at([-1261, -328], [-1209.5, -328], [0, 1]), V = (x) => x + 1261, gs = ys - T;
        F.panel(0, V(-1249), lo, 0, 0.09, { color: '#83786c' }); F.panel(V(-1249), V(-1228), lo, 0, 0.09, { color: '#d3c6a4' }); F.panel(V(-1228), V(-1219.4), lo, -0.9, 0.09, { color: BK }); F.box(V(-1249), V(-1228), 0, 0.5, -0.5, 0.15, { color: '#b9ab98' });
        for (let y = -4.6; y > gs + 3.6; y -= 2.85) { F.windows({ us: [-1258.5, -1254.8, -1251.2, -1246.6, -1242.6, -1238.6, -1234.6, -1230.6].map(V), y, w: 1.7, h: 1.55, ...WF, frame: '#3f4347', mull: [2, 1], out: 0.09 }); F.windows({ us: [V(-1225.9), V(-1222.4)], y, w: 1.4, h: 1.5, ...WF, mull: [1, 1], out: 0.09 }); }
        F.sign({ u: V(-1238.5), y: -2.7, w: 11, h: 2, text: 'Hampton Inn', bg: '#d3c6a4', fg: '#b02a30', edge: '#d3c6a4', out: 0.12, font: 'Georgia, serif', weight: 700 });
        solid(box(-1217.4, -1209.3, -338.6, -327.5), T - 1, T + 4, CR); at([-1209.3, -338.6], [-1217.4, -338.6], [0, -1]).panel(0, 8.1, -1, 4, 0.02, { color: '#8f8577' }); at([-1217.4, -338.6], [-1217.4, -330], [-1, 0]).panel(0, 8.6, -1, 4, 0.02, { color: '#8f8577' }); solid(box(-1219.4, -1217.4, -330.4, -326.6), Math.min(ys, kit.heightAt(-1218.4, -326)) - 1, T + 5.4, BL, { top: BL }); F.panel(V(-1217.4), V(-1209.5), lo, -0.9, 0.5, { color: CR });
        const Et = at([-1209.3, -327.5], [-1209.3, -338.6], [1, 0]); Et.panel(0, Et.L, lo, 4, 0.02, { color: CR }); Et.panel(5.2, 10.4, lo, 0.6, 0.05, { color: '#8a5038' }); Et.sign({ u: 7.8, y: 0.8, w: 3.6, h: 1.9, text: 'Hampton\nInn & Suites', bg: '#24356f', fg: '#ffffff', font: 'Georgia, serif', edge: '#a92a35' });
        for (let y = -4.6; y > gs + 1; y -= 2.85) { Et.windows({ us: [2.6, 6.6], y, w: 1.1, h: 1.4, ...WF, mull: [1, 1], out: 0.05 }); }
        const E3 = at([-1203.2, -338.7], [-1203.2, -350.5], [1, 0]); E3.panel(0.8, E3.L - 0.8, -11.4, -1.6, 0.05, { color: BL }); for (const y of [-4.75, -7.7, -10.6]) E3.windows({ n: 4, u0: 1, u1: E3.L - 1, y, w: 1.7, h: y > -5 ? 2.5 : 1.4, ...WF, mull: [2, 1], out: 0.05 });
        // entrance and its canopy on the old footprint of the drive-through
        F.y0 = ys; F.storefront({ u0: V(-1247), u1: V(-1229), h: 3.2, doors: [], bulk: 0.3, out: 0.1 }); F.storefront({ u0: V(-1227.6), u1: V(-1220), h: 3.2, doors: [0.5], bulk: 0.2, out: 0.1 }); F.windows({ us: [-1258, -1253.6].map(V), y: 0.9, w: 2, h: 1.9, ...WF, mull: [2, 1], out: 0.09 });
        F.box(V(-1228.5), V(-1211), 3.7, 4.6, 0.55, 8.3, { color: '#e2dcca' }); F.box(V(-1228.6), V(-1210.9), 4.35, 4.65, 0.5, 8.4, { color: BL }); S.colliders.push({ ring: box(-1228.5, -1211, -327.5, -319.7), bottom: ys + 3.7, top: ys + 4.6, tag: id });
        for (const x of [-1227.6, -1211.9]) { const g = F.ground(V(x), 7.6); F.box(V(x) - 0.4, V(x) + 0.4, g - 0.5, 3.7, 7.1, 7.9, { color: '#e2dcca' }); F.box(V(x) - 0.5, V(x) + 0.5, g - 0.5, g + 1, 7, 8, { color: BK }); S.colliders.push({ ring: [F.P(V(x) - 0.5, 7), F.P(V(x) + 0.5, 7), F.P(V(x) + 0.5, 8), F.P(V(x) - 0.5, 8)], bottom: ys + g - 0.5, top: ys + 3.7, tag: id }); }
      },
      // Dee Stadium: shallow steel vault running east-west over tan, red and brown metal siding; additions on the canal side
      dee(id) {
        const TN = '#b39a78', RD = '#96271d', BR = '#70533c', MR = '#5d3029', M2 = '#74372e', X0 = -1370.6, X1 = -1289.4, ZS = -403.6, ZN = -441.5, zc = (ZS + ZN) / 2, hw = (ZS - ZN) / 2, EV = 7.2, RISE = 5.2, R = (hw * hw + RISE * RISE) / (2 * RISE), SEG = 20;
        const y0 = kit.heightAt(X0 - 1.5, -417), lo = Math.min(...kit.footprint(id).map(p => kit.heightAt(...p))) - y0 - 1.2, arch = (z) => EV + Math.sqrt(Math.max(0, R * R - (z - zc) ** 2)) - (R - RISE), Y = (x, y, z) => [x, y0 + y, z];
        const zs = Array.from({ length: SEG + 1 }, (_, i) => zc + R * Math.sin(Math.asin(hw / R) * (-1 + 2 * i / SEG)));
        // vault: skin, underside lip and the curved fascia at both ends
        const xa = X0 - 0.6, xb = X1 + 0.6, RC = '#d9d3c0', TR = { color: '#c9bb9d', noSnow: true };
        for (let i = 0; i < SEG; i++) { let [a, c] = [zs[i], zs[i + 1]], [p, q] = [arch(a) + 0.22, arch(c) + 0.22]; if (i === 0) { p -= 0.7 * (q - p) / (c - a); a -= 0.7; } if (i === SEG - 1) { q += 0.7 * (q - p) / (c - a); c += 0.7; }
          const up = [0, c - a, p - q]; for (let k = 0; k < 4; k++) { const x = xa + (xb - xa) * k / 4, x2 = xa + (xb - xa) * (k + 1) / 4; Q(Y(x, p, a), Y(x2, p, a), Y(x2, q, c), Y(x, q, c), up, { color: RC, noSnow: i === SEG - 1 || i === 0 }); } Q(Y(xa, p - 0.3, a), Y(xb, p - 0.3, a), Y(xb, q - 0.3, c), Y(xa, q - 0.3, c), up.map(v => -v), TR);
          for (const [x, s] of [[xa, -1], [xb, 1]]) Q(Y(x, p - 0.42, a), Y(x, q - 0.42, c), Y(x, q, c), Y(x, p, a), [s, 0, 0], TR);
          S.colliders.push({ ring: [[X0, zs[i]], [X1, zs[i]], [X1, zs[i + 1]], [X0, zs[i + 1]]], bottom: y0 + lo, top: y0 + Math.min(p, q), tag: id }); if (i === 0 || i === SEG - 1) { const z = i ? c : a, y = i ? q : p; Q(Y(xa, y - 0.3, z), Y(xb, y - 0.3, z), Y(xb, y, z), Y(xa, y, z), [0, 0, i ? 1 : -1], TR); } }
        // end walls: strips that follow the curve; on the west the red band climbs to the eave
        const kn = -432.7, cl = [...new Set([...zs, kn, -438])].sort((a, c) => a - c);
        for (const [x, s] of [[X0, -1], [X1, 1]]) for (let i = 0; i < cl.length - 1; i++) { const [a, c] = [cl[i], cl[i + 1]], climb = (z, y, k) => Math.min(arch(z), s < 0 && z < kn ? y + (kn - z) * k : y), P = [(z) => lo, (z) => climb(z, 3.05, 0.47), (z) => climb(z, 5.15, 0.62), arch], cs = [s < 0 && c <= kn + 0.01 ? MR : BR, RD, TN];
          for (let j = 0; j < 3; j++) if (P[j + 1](a) - P[j](a) + P[j + 1](c) - P[j](c) > 0.01) Q(Y(x, P[j](a), a), Y(x, P[j](c), c), Y(x, P[j + 1](c), c), Y(x, P[j + 1](a), a), [s, 0, 0], { color: cs[j] }); }
        const mk = (A, B, n) => new Front(A, B, n, y0), So = mk([X0, ZS], [X1, ZS], [0, 1]), No = mk([X1, ZN], [X0, ZN], [0, -1]), We = mk([X0, ZN], [X0, ZS], [-1, 0]), L = So.L;
        for (const [f, base] of [[So, BR], [No, MR]]) { f.panel(0, L, lo, 3.05, 0, { color: base }); f.panel(0, L, 3.05, 5.15, 0, { color: RD }); f.panel(0, L, 5.15, EV + 0.05, 0, { color: TN }); }
        // west end: photo wall round the doors, duct, small windows
        const w = (z) => z - ZN, WH = { frame: '#eeeae2', fw: 0.1, mull: [1, 1], glass: '#4a3f58' }; We.panel(w(-416.3) - 0.6, w(-416.3) + 0.6, 4.6, 8.8, 0.12, { color: '#38434f', noSnow: true }); for (const z of [-433.6, -428.4, -423.3]) We.window(w(z), 3.5, 0.7, 1.4, WH); We.window(w(-439), 3.6, 1.9, 1.4, { ...WH, mull: [2, 1] }); We.door(w(-440.6), { y: We.ground(w(-440.6)), color: '#26221f', glass: '#26221f', emit: 0 });
        const c = w(-417), g = We.ground(c); We.sign({ u: c, y: g + 0.12, w: 7, h: 4.75, out: 0.2, edge: '#eceae4', res: 62, draw: poster }); We.panel(c - 1.05, c + 1.05, g, g + 2.3, 0.24, { color: '#e9e7e0', noSnow: true }); We.door(c, { y: g + 0.05, w: 0.95, h: 2.12, double: true, color: '#1b1c1e', out: 0.22 }); for (const s of [-1, 1]) { const q = We.ground(c + s * 5, 0.6); We.box(c + s * 5 - 0.8, c + s * 5 + 0.8, q + 0.38, q + 0.48, 0.3, 0.8, { color: '#8a5a36' }); for (const k of [-0.6, 0.6]) We.box(c + s * 5 + k - 0.05, c + s * 5 + k + 0.05, q - 0.2, q + 0.38, 0.35, 0.75, { color: '#2f2c2a' }); };
        // street side: name, letter board, entrance porch, unit heater hood
        letters(So, 'the', { u: 1.1, y: 6.12, h: 0.55, gap: 0.85, sw: 0.2, color: '#5b2f22' }); letters(So, 'dEE', { u: 1.1, y: 5.26, h: 0.78, gap: 0.95, sw: 0.24, color: '#5b2f22' }); So.sign({ u: 4.5, y: 6.1, w: 2.4, h: 0.36, text: '700 EAST LAKESHORE DR.', bg: '#6b3a2b', fg: '#e5d9bf', out: 0.08 }); So.sign({ u: 2.6, y: 3.9, w: 4.4, h: 1.25, text: 'BIRTHPLACE OF\nPROFESSIONAL HOCKEY\nEST. 1902', bg: '#f4f3ee', fg: '#1c1c1e', out: 0.22, res: 60 });
        { const a = 13, e = 29, d = 3.2; for (const [yy, up, o] of [[4.15, 1, { color: '#a5301f' }], [3.95, -1, TR]]) Q(So._v(a, yy, 0), So._v(e, yy, 0), So._v(e, yy - 1.1, d), So._v(a, yy - 1.1, d), [0, up * d, up * 1.1], o); So.panel(a, e, 2.8, 3.05, d, { color: '#6b3a2b', noSnow: true }); for (const [u, s] of [[a, -1], [e, 1]]) Q(So._v(u, 2.8, 0), So._v(u, 2.8, d), So._v(u, 3.05, d), So._v(u, 4.15, 0), [s, 0, 0], { color: '#6b3a2b', noSnow: true });
          for (let i = 0; i < 6; i++) { const u = a + 0.3 + (e - a - 0.6) * i / 5, gg = So.ground(u, d - 0.2); So.box(u - 0.1, u + 0.1, gg - 0.4, 2.85, d - 0.35, d - 0.15, { color: '#7a5a3c' }); } for (const u of [17, 25]) So.door(u, { y: So.ground(u), double: true, color: '#3b2d26', emit: 0.3 }); }
        So.box(19.5, 21.2, 6.1, 6.8, 0, 0.9, { color: '#cfcfca' }); for (const u of [45, 62]) So.door(u, { y: So.ground(u), color: '#5b4a3a', glass: '#5b4a3a', emit: 0 });
        // canal side: paired windows under the eave, the two sheds, the lounge wing (west) and the gabled wing (east)
        const n = (x) => X1 - x; for (let i = 0; i < 10; i++) { const u = n(-1301.5 - i * 5.3); for (const s of [-0.45, 0.45]) No.window(u + s, 5.0, 0.6, 1.7, { frame: '#6a5138', fw: 0.1, mull: [1, 1], glass: '#4b4a48', emit: 0 }); }
        const fr = (x0, x1, zN) => { const h = frame([x1, zN], [-1, 0], [0, -1], x1 - x0, ZN - zN); return Object.assign(h, { y0, lo, tag: id, fd: lo, trim: '#8a6a4c', roof: '#97291d', found: MR, wall: MR, win: {} }); };
        { const h = fr(X0, -1351.7, -446.3); lean(h, 5.35, 7.0, M2); const f = h.at(0), r = h.right(h.L); f.panel(0, h.L, 3.1, 4.75, 0.02, { color: RD }); f.panel(0, h.L, 4.75, 5.35, 0.02, { color: TN }); for (const u of [2.6, 7.2, 11.9, 16.5]) f.window(u, 3.75, 3.4, 1.35, { frame: '#efece5', mull: [4, 1], glass: '#30383d' }); f.door(5, { y: f.ground(5), color: '#c9cfd0', glass: '#c9cfd0', emit: 0 });
          r.window(2.35, 3.6, 3.3, 1.35, { frame: '#efece5', mull: [3, 1], glass: '#30383d' }); r.door(0.9, { y: r.ground(0.9), color: '#9aa7a5' }); }
        { const h = fr(-1351.7, -1344, -447); lean(h, 2.9, 4.0, MR); h.at(0).door(6, { y: h.at(0).ground(6), w: 1.8, h: 2.3, color: '#dfe3e3', glass: '#dfe3e3', emit: 0 }); const k = fr(-1344, -1325.5, -449); lean(k, 2.9, 4.3, MR); const f = k.at(0); f.door(17.2, { y: f.ground(17.2), double: true, w: 0.9, color: '#dfe3e3', glass: '#dfe3e3', emit: 0 }); f.door(3.4, { y: f.ground(3.4), color: '#8a4a3a', glass: '#8a4a3a', emit: 0 }); }
        { const h = fr(-1298.8, X1, -449); mass(h, { y1: 5.3, v1: h.D, roof: 'gableF', pitch: 0.42, over: 0.4, wall: BR, split: 3.05, upper: RD, gw: TN, color: '#a9a99f', bare: 0 }); const f = h.at(0); f.door(h.L - 3.4, { y: f.ground(h.L - 3.4), double: true, w: 0.9, color: '#b9b4a6', glass: '#b9b4a6', emit: 0 }); f.window(h.L - 1.4, 1.1, 0.9, 1.6, { frame: '#cfc9ba' }); f.window(h.L - 2, 3.5, 1, 1.5, { frame: '#cfc9ba' }); }
        function lean(h, y1, y2, wall) { mass(h, { y1, roof: 'none', cap: false, wall }); const o = 0.4, V = h.V, D = h.D, k = (y2 - y1) / D, T = { color: h.trim, noSnow: true }, lowY = y1 - o * k; for (const [t, up, st] of [[0.2, 1, { color: h.roof }], [0, -1, T]]) Q(V(-o, -o, lowY + t), V(h.L + o, -o, lowY + t), V(h.L + o, D, y2 + t), V(-o, D, y2 + t), [0, up * D, -up * (y2 - y1)], st);
          Q(V(-o, -o, lowY - 0.05), V(h.L + o, -o, lowY - 0.05), V(h.L + o, -o, lowY + 0.2), V(-o, -o, lowY + 0.2), [0, 0, -1], T); for (const [u, uu, s] of [[-o, 0, 1], [h.L + o, h.L, -1]]) { Q(V(u, -o, lowY), V(u, D, y2), V(u, D, y2 + 0.2), V(u, -o, lowY + 0.2), [s, 0, 0], T); Q(V(uu, 0, y1), V(uu, D, y1), V(uu, D, y2), V(uu, D, y2), [s, 0, 0], { color: wall }); } }
        // roof ventilators along the crown
        for (const x of [-1362, -1343, -1322, -1302]) { const v = { x, z: zc, y: y0 + EV + RISE, noSnow: true, seg: 10 }; b.cylinder({ ...v, r: 0.75, rTop: 0.75, h: 0.7, color: '#b9b4a6' }); b.cylinder({ ...v, y: v.y + 0.7, r: 1.05, rTop: 0.8, h: 0.35, color: '#d6d2c4' }); }
        // the entrance photo wall: painted from the photo as plain blocks and lettering
        function poster(c, W, H) { const bx = (x, y, w2, h2, col) => { c.fillStyle = col; c.fillRect(x * W, y * H, w2 * W, h2 * H); }, tx = (t, x, y, px, col) => { c.fillStyle = col; c.font = `800 ${px * H}px Archivo, Arial, sans-serif`; c.fillText(t, x * W, y * H); }; c.textAlign = 'center'; c.textBaseline = 'middle'; bx(0, 0, 1, 1, '#6d5a45'); c.fillStyle = '#c9ced0'; c.beginPath(); c.moveTo(0, 0); c.lineTo(W, 0); c.lineTo(W, 0.36 * H); c.quadraticCurveTo(0.5 * W, 0.12 * H, 0, 0.36 * H); c.fill();
          bx(0.33, 0.02, 0.35, 0.21, '#dfe3e2'); c.strokeStyle = '#6b4a38'; c.lineWidth = 3; c.strokeRect(0.33 * W, 0.02 * H, 0.35 * W, 0.21 * H); tx('DEE STADIUM', 0.505, 0.075, 0.062, '#6b3f2c'); tx('BIRTHPLACE OF', 0.505, 0.14, 0.034, '#6b3f2c'); tx('PROFESSIONAL HOCKEY', 0.505, 0.185, 0.034, '#6b3f2c');
          bx(0.09, 0.1, 0.17, 0.14, '#85898a'); bx(0.76, 0.12, 0.16, 0.13, '#85898a'); for (const [x, y] of [[0.06, 0.32], [0.37, 0.25], [0.69, 0.32]]) { bx(x, y, 0.27, 0.29, '#8f8d88'); for (let r = 0; r < 2; r++) for (let i = 0; i < 5; i++) { bx(x + 0.025 + i * 0.046, y + 0.07 + r * 0.1, 0.036, 0.11, '#26272a'); bx(x + 0.035 + i * 0.046, y + 0.035 + r * 0.1, 0.016, 0.035, '#cfc9c0'); } } bx(0.01, 0.63, 0.34, 0.16, '#4c443d'); bx(0.66, 0.63, 0.33, 0.16, '#4c443d'); for (const [x, w2] of [[0.01, 0.16], [0.19, 0.07], [0.27, 0.07], [0.7, 0.13], [0.85, 0.13]]) bx(x, 0.82, w2, 0.14, '#b9b7b0'); }
      },
      krist(id) { S.shell(id, { h: 4.4, front: 'S', wall: '#d9d2c2', side: '#c9c1b0', parapet: 0.7 }); const F = S.front(id, 'S'); F.band(3.6, 1.5, '#b3242b', 0.14); F.storefront({ h: 3.2, doors: [0.5], bulkColor: '#7f4b3a' }); F.sign({ y: 3.85, w: 6, h: 1.0, out: 0.2, text: 'KRIST', bg: '#b3242b', fg: '#fff', edge: '#b3242b' }); },
      kristCan(id) { const ring = kit.footprint(id), y = Math.max(...ring.map(p => kit.heightAt(...p))), xs = ring.map(p => p[0]), zs = ring.map(p => p[1]), x = (Math.min(...xs) + Math.max(...xs)) / 2, z0 = Math.min(...zs), z1 = Math.max(...zs), o = kit.offsetRing(ring, 0.6); b.walls(o, y + 4.6, y + 5.5, { color: '#b3242b' }); b.cap(o, y + 5.5, { color: '#8d8a84' }); b.cap(o, y + 4.6, { color: '#f4f2ec', down: true, noSnow: true, emit: 0.6 }); b.walls(kit.offsetRing(ring, 0.63), y + 4.95, y + 5.12, { color: '#f4f2ec' });
        for (const z of [z0 + 2.5, z1 - 2.5]) { const g = kit.heightAt(x, z); b.box({ x, z, y: g - 0.3, w: 0.4, d: 0.4, h: y + 4.7 - g + 0.3, color: '#e7e4dc' }); b.box({ x, z, y: g - 0.3, w: 1.2, d: 3.6, h: 0.47, color: '#a3a5a6' }); for (const s of [-1.2, 1.2]) { b.box({ x, z: z + s, y: g + 0.1, w: 0.6, d: 0.9, h: 1.7, color: '#e9e7e0' }); for (const k of [-0.31, 0.31]) b.box({ x: x + k, z: z + s, y: g + 1.1, w: 0.03, d: 0.6, h: 0.5, color: '#2b2e33', noSnow: true }); S.colliders.push({ ring: [[x - 0.4, z + s - 0.5], [x + 0.4, z + s - 0.5], [x + 0.4, z + s + 0.5], [x - 0.4, z + s + 0.5]], bottom: g - 0.3, top: g + 1.8, tag: id }); } }
        for (const [d, w] of [['S', 3.6], ['E', 5], ['W', 5]]) { const f = S.front(o, d); f.y0 = y; f.sign({ y: 4.7, w, h: 0.7, out: 0.06, text: 'KRIST', bg: '#b3242b', fg: '#fff', edge: '#b3242b' }); } S.colliders.push({ ring: o, bottom: y + 4.6, top: y + 5.5, tag: id }); },
      irnp(id) {                                                      // Isle Royale visitor center: sage board siding, low gable, timber ramp at the east end
        const SG = '#8b9484', h = house(id, 'S', { fd: 0.6, wall: SG, trim: '#5d4a3c', roof: '#7d6a5c', found: '#6b655c', win: { frame: '#cfd3c6', fw: 0.08 } }), L = h.L, D = h.D; mass(h, { y1: 3.5, roof: 'gableS', pitch: 0.36, over: 0.45 }); W(h, 0, [1.6, 4.6, 7.6, 10.6, 13.6], 1.5, 1.0, 1.3); h.back(D).windows({ n: 5, y: 1.5, w: 1, h: 1.3, ...h.win });
        const e = h.right(L), c = D / 2; e.panel(c - 1.2, c + 1.2, 0.6, 3.2, 0.03, { color: '#e6e6e0', noSnow: true }); for (const s of [-1, 1]) e.panel(c + s * 0.52 - 0.45, c + s * 0.52 + 0.45, 0.75, 2.75, 0.05, { color: '#3f4a52', noSnow: true, emit: 0.45 }); e.sign({ u: c, y: 3.35, w: 3, h: 0.36, text: 'ISLE ROYALE NATIONAL PARK', bg: '#a23b2c', fg: '#f4efe2' }); e.sign({ u: c + 2.7, y: 2.1, w: 1.7, h: 0.7, text: 'VISITOR CENTER', bg: '#5b4f8c', fg: '#f4efe2' });
        const s = sideFrame(h, 'R'), TB = '#94673c'; s.lo = Math.min(h.lo, kit.heightAt(...s.P(c, -3)) - h.y0 - 0.5); const f = s.at(0); const g = f.ground(c, 3); f.box(0.4, D - 0.4, g - 0.5, 0.6, 0, 2.6, { color: TB }); collide(s, [f.P(0.4, 0), f.P(D - 0.4, 0), f.P(D - 0.4, 2.6), f.P(0.4, 2.6)], g - 0.5, 0.6); rail(f, 0.4, c - 1.1, 0.6, 2.6, TB, 0.22); rail(f, c + 1.1, D - 0.4, 0.6, 2.6, TB, 0.22); steps(s, { u: c, w: 2.0, v: -2.6, y: 0.6, color: TB, side: TB });
        const p = f.P(D - 1, 5), gy = kit.heightAt(...p); b.cylinder({ x: p[0], z: p[1], y: gy, r: 0.07, rTop: 0.04, h: 10, seg: 6, color: '#c9ccce', noSnow: true }); const k = s.at(-5); k.y0 = gy; k.sign({ u: D - 0.1, y: 8.6, w: 1.8, h: 1.1, out: 0.02, res: 60, draw: flag }); void plain; },
    };
  }
}
