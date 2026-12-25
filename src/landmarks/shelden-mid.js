// Shelden Avenue, 326 to the middle of the 500 block (x -1660..-1505), both sides, down to Montezuma's north side and
// the library on the canal. Reference photos and pages: data/raw/photos/shelden-mid/SOURCES.md (not shipped).
//
// PHOTO-BACKED (street face seen in at least one photo; heights are read off the photos, not surveyed)
//  225470356  Continental Fire Company (1883), Montezuma at Huron. Photos c1900, c2009, 2012, c2014: red-painted brick, black
//             bracketed cornice, pedimented hoods, arched door, two engine openings, black false front + hose-tower stub.
//  235892663  404 E Montezuma, the fire hall's one-storey west addition. White siding in 2012, bare brick in c2014.
//             The brick is modelled; the openings come from the 2012 photo.
//  225175330  Carnegie Museum / 1910 public library. Photos 2011, 2018, 2023: brown brick, sandstone base, dark red trim.
//  225175334  Swift Hardware (402). 2024 photo of the gable sign, 2007 street view, 2019 aerial, 2023 rear view.
//  130208511  Foley / Bergdahl Building (408, Keweenaw Brewing Co.). 2006-07 fronts, 2023 photo of the rear deck.
//  235892641  Murphy / Briggs Building (414). 2007.
//  226094670  Leopold Building (418), Huron St corner. 1903, 2007 and c2010.
//  130208513  Suomi Restaurant (54 Huron). Photo published 2024.
//  235892664  sandstone and brick corner block, SW corner of Huron. c2010.
//  235892624  415 Shelden, painted stone gable. c2010.     (gap ring) 411, shingled one-storey barber shop. c2010.
//  225175326  Mueller Hall (409). c2010: brown clapboard, two full-width balconies, deep flat cornice.
//  235892650  narrow red brick block at the Dodge St corner. c2010, seen at an angle: details approximate.
//  235892653  brick block behind the fire hall. Small in the c2014 photo: colour, storeys and cornice only.
//  130208508  Young Building (503, Black Ice Comics). c1903, c2010, shopfront 2021: gold pressed-metal frieze.
//  235892662, 130208509   narrow red tile front and the 1914 brown brick block. c2010.
//  235892672  Huron Square, rubble side wall. 2011.   235892677 orange-sided slot front 2011, balconied rear 2018.
//  235892656  grey block with green windows and medallions. 2011.   235892667 Lode Theatre. Colour photo, rear 2018.
//  211221185  Portage Lake District Library. 2018.
//  225175335  former Mineral Range depot (57 Huron). Archive photo only: walls' colour from the text (Jacobsville stone).
// INFERRED (no usable photo): 130208515 (326), 235892673 (Sky Sushi, 401), and what the Love Wall mural looks like
//  (OSM puts it on the east wall of the building next to 326). The white gabled 505-509 is gone; its lot stays open.
//  235892634, a small back building, stays procedural.
import { makeStreet } from './storefront.js';

const ID = {
  fire: '225470356', annex: '235892663', carnegie: '225175330', swift: '225175334', kbc: '130208511', briggs: '235892641',
  leopold: '226094670', suomi: '130208513', corner: '235892664', gable: '235892624', mueller: '225175326', redBrick: '235892650',
  back: '235892653', young: '130208508', tile: '235892662', brown: '130208509', huronSq: '235892672', slot: '235892677',
  green: '235892656', lode: '235892667', library: '211221185', depot: '225175335', b326: '130208515', sky: '235892673',
};
export const meta = { id: 'shelden-mid', name: 'Shelden Avenue, 300-500 blocks', replaces: Object.values(ID) };

const BLACK = '#25262a', CREAM = '#e3d8b8', SAND = '#96513f', SANDL = '#b0705a';

export function build(kit) {
  const S = makeStreet(kit, { atlas: 2048 }), { b, Q } = S;

  // ---------------------------------------------------------------- helpers on top of the street kit
  const shift = (F, out) => { const g = F.part(0, F.L, F.y0); g.A = F.P(0, out); g.B = F.P(F.L, out); return g; };
  const side = (id, dir, y0) => { const F = S.front(id, dir); F.y0 = y0; return F; };
  // horizontal quad on front coords; out0 < out1
  const slab = (F, u0, u1, o0, o1, y, o) => Q(F._v(u0, y, o0), F._v(u1, y, o0), F._v(u1, y, o1), F._v(u0, y, o1), [0, o.down ? -1 : 1, 0], o);
  // panel facing away from the street, for things that can be walked round
  const back = (F, u0, u1, y0, y1, out, o) => Q(F._v(u0, y0, out), F._v(u1, y0, out), F._v(u1, y1, out), F._v(u0, y1, out), [-F.n[0], 0, -F.n[1]], o);
  // block standing on or behind the front (o0 < o1), with a top
  const block = (F, u0, u1, y0, y1, o0, o1, o) => { F.box(u0, u1, y0, y1, o0, o1, o); back(F, u0, u1, y0, y1, o0, o); };
  // gabled roof, ridge running back from the front: walls from yb to ye, ridge at yp
  function gable(F, { u0, u1, yb, ye, yp, depth, over = 0.35, wall, roof, trim }) {
    const m = (u0 + u1) / 2, o = { color: wall };
    F._slab([[u0, yb], [u1, yb], [u1, ye], [m, yp], [u0, ye]], -0.3, 0, o);
    F._slab([[u0, yb], [u1, yb], [u1, ye], [m, yp], [u0, ye]], -depth, -depth + 0.3, o);
    for (const [u, s] of [[u0, -1], [u1, 1]]) {
      const N = [F.t[0] * s, 0, F.t[1] * s];
      Q(F._v(u, yb, 0), F._v(u, yb, -depth), F._v(u, ye, -depth), F._v(u, ye, 0), N, o);
      const k = (yp - ye) / (m - u0), e = u + s * over, y = ye - over * k, up = [N[0] * (yp - ye), Math.abs(m - u), N[2] * (yp - ye)];
      Q(F._v(e, y + 0.18, over), F._v(m, yp + 0.18, over), F._v(m, yp + 0.18, -depth - over), F._v(e, y + 0.18, -depth - over), up, { color: roof });
      Q(F._v(e, y, over), F._v(m, yp, over), F._v(m, yp, -depth - over), F._v(e, y, -depth - over), up.map(v => -v), { color: trim ?? wall, noSnow: true });
      F._slab([[e, y - 0.12], [m, yp - 0.12], [m, yp + 0.18], [e, y + 0.18]], over - 0.06, over + 0.02, { color: trim ?? wall, noSnow: true });
      Q(F._v(e, y, over), F._v(e, y, -depth - over), F._v(e, y + 0.18, -depth - over), F._v(e, y + 0.18, over), N, { color: trim ?? wall });
    }
  }
  // hipped roof over a rectangle u0..u1, o0 (back) .. o1 (front)
  function hip(F, u0, u1, o0, o1, ye, yp, o) {
    const h = Math.min(u1 - u0, o1 - o0) / 2, om = (o0 + o1) / 2, um = (u0 + u1) / 2, dy = yp - ye, along = u1 - u0 > o1 - o0;
    const r0 = along ? F._v(u0 + h, yp, om) : F._v(um, yp, o0 + h), r1 = along ? F._v(u1 - h, yp, om) : F._v(um, yp, o1 - h);
    const a = F._v(u0, ye, o0), c = F._v(u1, ye, o0), d = F._v(u1, ye, o1), e = F._v(u0, ye, o1), T = F.t, N = F.n;
    const nn = (x, z) => [x * dy, h, z * dy];
    const [f0, f1, l0, l1, bk0, bk1, rr0, rr1] = along ? [r0, r1, r0, r0, r0, r1, r1, r1] : [r1, r1, r0, r1, r0, r0, r0, r1];
    Q(e, d, f1, f0, nn(N[0], N[1]), o); Q(a, c, bk1, bk0, nn(-N[0], -N[1]), o);
    Q(a, e, l1, l0, nn(-T[0], -T[1]), o); Q(c, d, rr1, rr0, nn(T[0], T[1]), o);
  }
  function rail(F, u0, u1, y, out, { h = 1.0, color = '#33363a', step = 0.45 } = {}) {
    F.box(u0, u1, y + h - 0.06, y + h, out - 0.05, out, { color }); F.box(u0, u1, y + 0.1, y + 0.15, out - 0.04, out, { color });
    const n = Math.max(1, Math.round((u1 - u0) / step));
    for (let i = 0; i <= n; i++) { const u = u0 + (u1 - u0) * i / n, w = i % 5 ? 0.013 : 0.035; F.panel(u - w, u + w, y, y + h, out + 0.002, { color, noSnow: true }); F.panel(u - w, u + w, y, y + h, out - 0.052, { color, noSnow: true }); }
  }
  function railSide(F, u, y, o0, o1, { h = 1.0, color = '#33363a' } = {}) { F.box(u - 0.03, u + 0.03, y + h - 0.06, y + h, o0, o1, { color }); F.box(u - 0.02, u + 0.02, y + 0.1, y + 0.15, o0, o1, { color }); for (let o = o0; o <= o1; o += 0.45) F.box(u - 0.015, u + 0.015, y, y + h, o - 0.03, o, { color }); }
  // rubble masonry: jittered flat stones on a mortar-coloured wall
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  function rubble(F, u0, u1, y0, y1, cols, { w = 0.95, h = 0.55, out = 0.03, skip = [] } = {}) {
    for (let y = y0; y < y1 - 0.15; y += h) for (let u = u0 - rnd() * w; u < u1;) {
      const ww = w * (0.55 + rnd() * 0.85); let a = Math.max(u0, u + 0.025), c = Math.min(u1, u + ww - 0.025); const d = y + 0.02 + rnd() * 0.05, e = Math.min(y1, y + h * (0.93 + rnd() * 0.05)); u += ww;
      for (const s of skip) if (e > s[2] && d < s[3]) { if (a < s[0] && c > s[0]) c = s[0]; else if (a < s[1] && c > s[1]) a = s[1]; else if (a >= s[0] && c <= s[1]) c = a; }
      if (c - a < 0.12) continue;
      const j = () => rnd() * h * 0.22, N = [F.n[0], 0, F.n[1]], o = { color: cols[Math.floor(rnd() * cols.length)] };
      Q(F._v(a + j() * 0.5, d + j(), out), F._v(c - j() * 0.5, d + j() * 0.6, out), F._v(c - j(), e - j(), out), F._v(a + j(), e - j() * 0.6, out), N, o);
    }
  }
  const joints = (F, u0, u1, y0, y1, dy, color, out = 0.03) => { for (let y = y0; y < y1; y += dy) F.panel(u0, u1, y, y + 0.035, out, { color }); };
  // rounded cloth awning, as on the brewery
  function barrel(F, u0, u1, yTop, drop, depth, color) {
    const N = 5, p = i => { const a = i / N * Math.PI / 2; return [yTop - drop * (1 - Math.cos(a)), depth * Math.sin(a)]; };
    for (let i = 0; i < N; i++) {
      const [ya, oa] = p(i), [yb, ob] = p(i + 1), n = [F.n[0] * (ya - yb), ob - oa, F.n[1] * (ya - yb)], o = { color, noSnow: i > 1 };
      Q(F._v(u0, ya, oa), F._v(u1, ya, oa), F._v(u1, yb, ob), F._v(u0, yb, ob), n, o);
      Q(F._v(u0, ya, oa), F._v(u1, ya, oa), F._v(u1, yb, ob), F._v(u0, yb, ob), n.map(v => -v), { color, noSnow: true });
      for (const [u, s] of [[u0, -1], [u1, 1]]) Q(F._v(u, yTop - drop, 0), F._v(u, ya, oa), F._v(u, yb, ob), F._v(u, yTop - drop, 0), [F.t[0] * s, 0, F.t[1] * s], { color, noSnow: true });
    }
    F.panel(u0, u1, yTop - drop - 0.2, yTop - drop, depth, { color, noSnow: true });
  }
  // door on an upper floor: kit's door() would drop a concrete step from it to the ground
  const upDoor = (T, u, y, w, h, color, { out = 0.02, glass } = {}) => { T.panel(u - w / 2, u + w / 2, y, y + h, out + 0.04, { color, noSnow: true }); if (glass) T.panel(u - w / 2 + 0.13, u + w / 2 - 0.13, y + 0.45, y + h - 0.15, out + 0.055, { color: glass, noSnow: true, emit: 0.3 }); };
  const pairs = (n, u0, u1, gap) => Array.from({ length: n }, (_, i) => { const c = u0 + (u1 - u0) * (i + 0.5) / n; return [c - gap / 2, c + gap / 2]; }).flat();

  // ================================================================ Montezuma Avenue
  // ---- Continental Fire Company
  {
    const RED = '#b04436', WHITE = '#e2dfd8';
    const h = S.shell(ID.fire, { h: 9.1, wall: RED, front: 'S', parapet: 0.25, roof: '#5b5d62' }), y0 = h.y0;
    const F = side(ID.fire, 'S', y0), L = F.L, k = L / 13.8, G = shift(F, 0.35), c0 = 4.85 * k, c1 = 8.75 * k;
    F.box(c0, c1, -1.5, 9.1, 0, 0.35, { color: RED });
    const hood = (T, u, y, w, small) => {               // sheet-metal pediment on consoles
      const e = w / 2 + (small ? 0.16 : 0.32), r = small ? 0.42 : 0.62;
      T.box(u - e, u + e, y, y + 0.16, 0, 0.26, { color: BLACK });
      T.pediment({ u0: u - e, u1: u + e, y0: y + 0.16, y1: y + 0.16 + r, color: BLACK, th: 0.22, out: 0.22 });
      for (const s of [-1, 1]) T.box(u + s * (e - 0.08) - 0.08, u + s * (e - 0.08) + 0.08, y - (small ? 0.4 : 0.55), y, 0, 0.18, { color: BLACK });
      T.box(u - 0.1, u + 0.1, y + 0.16 + r * 0.25, y + 0.16 + r * 0.7, 0.2, 0.27, { color: '#3d3f45' });
    };
    const W = { frame: BLACK, mull: [2, 2], glass: '#39434d', sill: '#8f3a2f' };
    F.window(2.45 * k, 5.05, 1.75, 2.45, W); hood(F, 2.45 * k, 7.5, 1.75);
    G.window((c0 + c1) / 2, 5.05, 1.95, 2.55, W); hood(G, (c0 + c1) / 2, 7.6, 1.95);
    F.window(11.25 * k, 5.05, 1.85, 2.45, W); hood(F, 11.25 * k, 7.5, 1.85);
    // arched entrance with its black surround
    const du = 2.45 * k;
    F.window(du, 0.05, 2.5, 3.25, { arch: 1.0, frame: BLACK, fw: 0.28, glass: '#2e3238', mull: [1, 1], hood: BLACK });
    F.door(du, { w: 0.95, h: 2.15, double: true, color: '#191a1d', out: 0.03 });
    for (const s of [-1, 1]) F.box(du + s * 1.55 - 0.16, du + s * 1.55 + 0.16, 1.95, 2.45, 0, 0.26, { color: BLACK });
    F.box(du - 0.12, du + 0.12, 3.42, 3.8, 0, 0.24, { color: BLACK });
    // glazed engine doors
    for (const [T, a, c] of [[G, c0 + 0.3, c1 - 0.3], [F, 9.25 * k, 13.15 * k]]) {
      const lo = Math.min(T.ground(a), T.ground(c), 0) - 0.2;
      T.box(a - 0.2, c + 0.2, lo, 3.35, 0, 0.1, { color: BLACK }); T.panel(a, c, 0.12, 3.15, 0.12, { color: '#3b444d', noSnow: true, emit: 0.3 });
      for (const m of [1 / 3, 2 / 3]) T.panel(a, c, 0.12 + 3 * m - 0.04, 0.12 + 3 * m + 0.04, 0.135, { color: BLACK, noSnow: true });
      T.panel((a + c) / 2 - 0.05, (a + c) / 2 + 0.05, 0.12, 3.15, 0.137, { color: BLACK, noSnow: true });
    }
    for (const [T, u] of [[F, 0.45], [G, c0 + 0.25], [G, c1 - 0.25], [F, L - 0.8]]) T.box(u - 0.2, u + 0.2, 4.0, 4.2, 0, 0.3, { color: BLACK });
    // Huron Street side
    const E = side(ID.fire, 'E', y0), kE = E.L / 22.3, P = shift(E, 0.3), p0 = 9.6 * kE, p1 = 18.4 * kE;
    E.box(p0, p1, -5, 9.1, 0, 0.3, { color: RED });
    E.panel(0, p0, -6, 0, 0.04, { color: WHITE }); P.panel(p0, p1, -6, -0.25, 0.04, { color: WHITE }); E.panel(p1, E.L, -6, -0.45, 0.04, { color: WHITE });
    const slim = { frame: BLACK, fw: 0.07, mull: [1, 2], glass: '#333d47', sill: '#8f3a2f' };
    for (const [T, us] of [[E, [2.3, 4.9, 7.5]], [P, [11.6, 13.95, 16.3]]]) for (const u of us) for (const y of [0.75, 5.05]) { T.window(u * kE, y, 0.85, 2.6, slim); hood(T, u * kE, y + 2.6, 0.85, true); }
    for (const u of [11.6, 16.3]) P.window(u * kE, -2.7, 0.8, 1.7, { frame: BLACK, arch: 0.3, mull: [1, 1], out: 0.04 });
    P.window(13.95 * kE, -3.2, 1.15, 2.4, { frame: BLACK, arch: 0.45, glass: '#1f2226', mull: [1, 1], out: 0.04 });
    E.panel(19.4 * kE, 20.9 * kE, -2.6, 8.2, 0.05, { color: BLACK, noSnow: true });     // new glazed stair
    for (let i = 0; i < 6; i++) E.panel(19.52 * kE, 20.78 * kE, -2.45 + i * 1.77, -0.85 + i * 1.77, 0.07, { color: '#4a5661', noSnow: true, emit: 0.35 });
    // bracketed cornice right round the street sides
    const cor = { y: 8.55, h: 1.0, depth: 0.7, color: BLACK };
    F.cornice({ ...cor, u0: -0.5, u1: c0, brackets: 5 }); F.cornice({ ...cor, u0: c1, u1: L + 0.5, brackets: 5 }); G.cornice({ ...cor, u0: c0 - 0.25, u1: c1 + 0.25, brackets: 6 });
    E.cornice({ ...cor, u0: 0, u1: p0, brackets: 8 }); P.cornice({ ...cor, u0: p0 - 0.2, u1: p1 + 0.2, brackets: 7 }); E.cornice({ ...cor, u0: p1, u1: E.L, brackets: 3 });
    side(ID.fire, 'W', y0).cornice({ ...cor, brackets: 10 }); side(ID.fire, 'N', y0).cornice({ ...cor });
    // false front with the arched name panel, hose-tower stub, lantern and flagpole
    F.box(c0 + 0.05, c1 - 0.05, 9.0, 12.1, -5.2, 0.2, { color: '#2f3136' }); back(F, c0 + 0.05, c1 - 0.05, 9, 12.1, -5.2, { color: '#2f3136' });
    block(F, c0 - 0.12, c1 + 0.12, 12.1, 12.3, -5.35, 0.42, { color: BLACK });
    const N = shift(F, 0.2);
    N.sign({ u: (c0 + c1) / 2, y: 10.0, w: c1 - c0 - 0.5, h: 1.95, out: 0.05, edge: BLACK, draw(c, W, H) {
      c.fillStyle = '#2f3136'; c.fillRect(0, 0, W, H);
      const R = W * 0.62, cy = H * 0.1 + R; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#e9c15c';
      c.strokeStyle = '#15161a'; c.lineWidth = H * 0.05; c.beginPath(); c.arc(W / 2, cy, R, -Math.PI / 2 - 0.86, -Math.PI / 2 + 0.86); c.stroke();
      const t = 'CONTINENTAL', st = 0.142; c.font = `800 ${H * 0.23}px Archivo, Arial, sans-serif`;
      [...t].forEach((ch, i) => { const a = (i - (t.length - 1) / 2) * st; c.save(); c.translate(W / 2 + Math.sin(a) * (R - H * 0.2), cy - Math.cos(a) * (R - H * 0.2)); c.rotate(a); c.fillText(ch, 0, 0); c.restore(); });
      c.font = `800 ${H * 0.21}px Archivo, Arial, sans-serif`; c.fillText('1883', W / 2, H * 0.56); c.fillText('FIRE. CO. N. 1.', W / 2, H * 0.83);
    } });
    const m = (c0 + c1) / 2;
    block(F, m - 1.05, m + 1.05, 12.3, 13.35, -3.4, -1.3, { color: '#35373d' });
    hip(F, m - 1.5, m + 1.5, -3.85, -0.85, 13.35, 14.05, { color: BLACK }); slab(F, m - 1.5, m + 1.5, -3.85, -0.85, 13.34, { color: BLACK, down: true, noSnow: true });
    { const c = F.P(m, -2.35); b.cylinder({ x: c[0], z: c[1], y: y0 + 13.9, r: 0.05, h: 4.6, seg: 5, color: BLACK }); }
    for (const [T, u] of [[F, 0.15], [F, L - 0.15], [G, c0 + 0.1], [G, c1 - 0.1]]) { block(T, u - 0.17, u + 0.17, 9.55, 10.15, 0, 0.34, { color: BLACK }); block(T, u - 0.25, u + 0.25, 10.15, 10.25, -0.08, 0.42, { color: BLACK }); hip(T, u - 0.25, u + 0.25, -0.08, 0.42, 10.25, 10.55, { color: BLACK }); }
  }
  // ---- one-storey brick addition west of the fire hall (404 E Montezuma)
  {
    const BR = '#94694f', h = S.shell(ID.annex, { h: 5.1, wall: BR, side: '#9c8e7c', parapet: 0.5, front: 'S' }), F = side(ID.annex, 'S', h.y0), L = F.L;
    F.box(0, L, 5.45, 5.68, -0.4, 0.12, { color: '#4d4a48' }); F.band(4.5, 0.18, '#7d553f', 0.06); F.band(-0.5, 0.75, '#7b6f66', 0.06);
    for (let i = 0; i <= 5; i++) F.pilaster(0.35 + (L - 0.7) * i / 5, 0.6, -0.5, 5.1, '#8a6049', 0.12);
    const at = i => 0.35 + (L - 0.7) * (i + 0.5) / 5, w = { frame: '#3a3c40', mull: [3, 2], w: 2.3, h: 2.0, glass: '#424c56', sill: '#7b6f66' };
    F.door(at(0), { w: 1.05, h: 2.2, color: '#2f3b4d', glass: '#3d5f8c', emit: 0 });
    F.window(at(1), 1.15, w.w, w.h, w); F.door(at(2), { w: 0.95, h: 2.3, double: true }); F.window(at(3), 1.15, w.w, w.h, w); F.window(at(4), 1.15, w.w, w.h, w);
  }
  // ---- Carnegie Museum
  {
    const BR = '#836250', TR = '#6f302d', TR2 = '#7d3d38', ST = '#98584a';
    const h = S.shell(ID.carnegie, { h: 6.05, wall: BR, front: 'S', parapet: 0.75, roof: '#77787a' }), y0 = h.y0, ring = kit.footprint(ID.carnegie);
    const F = side(ID.carnegie, 'S', y0), W = side(ID.carnegie, 'W', y0), E = side(ID.carnegie, 'E', y0), Nn = side(ID.carnegie, 'N', y0);
    // sandstone base, entablature and parapet cap wrap the whole building
    b.walls(kit.offsetRing(ring, 0.14), y0 - 5, y0 + 0.4, { color: ST }); b.walls(kit.offsetRing(ring, 0.2), y0 + 0.4, y0 + 0.62, { color: SANDL });
    b.cap(kit.offsetRing(ring, 0.2), y0 + 0.62, { color: SANDL });
    for (const [T, m] of [[F, 0], [W, 0], [E, 0], [Nn, 0]]) {
      T.box(-0.12, T.L + 0.12, 4.5, 4.72, 0, 0.12 + m, { color: TR }); T.box(-0.1, T.L + 0.1, 4.72, 5.35, 0, 0.1, { color: TR2 });
      T.box(-0.3, T.L + 0.3, 5.35, 5.55, 0, 0.3, { color: TR }); T.box(-0.5, T.L + 0.5, 5.55, 5.72, 0, 0.5, { color: TR }); T.box(-0.62, T.L + 0.62, 5.72, 5.9, 0, 0.62, { color: TR });
      T.box(-0.15, T.L + 0.15, 6.68, 6.95, -0.4, 0.15, { color: TR });
    }
    const pil = (T, u, w = 0.55, y = 0.62) => { T.pilaster(u, w, y, 4.5, BR, 0.12); for (let i = 0; i < 3; i++) T.box(u - w / 2 - 0.03 * (i + 1), u + w / 2 + 0.03 * (i + 1), 4.12 + i * 0.12, 4.2 + i * 0.12, 0, 0.14 + 0.03 * i, { color: '#96705c' }); };
    const lat = (T, u, y, w, hh) => {                     // window with the diamond-leaded upper sash
      T.window(u, y, w, hh, { frame: TR, glass: '#3f4d50', mull: [1, 1], fw: 0.1 }); const t = y + hh, k = 0.75;
      T.panel(u - w / 2, u + w / 2, t - k - 0.05, t - k + 0.02, 0.07, { color: TR, noSnow: true });
      for (const s of [-1, 1]) for (const a of [0, 1]) { const x0 = u - w / 2 + a * w / 2, x1 = x0 + w / 2, ya = s > 0 ? t - k : t, yb = s > 0 ? t : t - k, N = [T.n[0], 0, T.n[1]]; Q(T._v(x0, ya - 0.02, 0.068), T._v(x1, yb - 0.02, 0.068), T._v(x1, yb + 0.02, 0.068), T._v(x0, ya + 0.02, 0.068), N, { color: '#93a3a2', noSnow: true }); }
      T.box(u - w / 2 - 0.15, u + w / 2 + 0.15, t + 0.05, t + 0.42, 0, 0.07, { color: SANDL });
      if (y > 0.8) T.box(u - w / 2 - 0.15, u + w / 2 + 0.15, y - 0.26, y - 0.08, 0, 0.16, { color: SANDL });
    };
    const kS = F.L / 12.5;
    for (const u of [1.0, 3.65, 5.1, 7.4, 8.85, 11.5]) pil(F, u * kS);
    lat(F, 2.32 * kS, 1.95, 1.65, 2.05); lat(F, 6.25 * kS, 0.65, 1.45, 3.35); lat(F, 10.18 * kS, 1.95, 1.65, 2.05);
    for (const a of [4.37, 8.12]) F.box((a - 0.45) * kS, (a + 0.45) * kS, 4.05, 4.42, 0, 0.07, { color: SANDL });
    // east wall: no photo; same window rhythm, blank in the middle where the text puts the fireplace
    for (const f of [0.03, 0.27, 0.42, 0.58, 0.73, 0.97]) pil(E, E.L * f); for (const f of [0.15, 0.85]) lat(E, E.L * f, 1.15, 1.6, 2.85);
    // Huron Street front: portico in the middle, two tall windows either side
    const L = W.L, m = L / 2, P = shift(W, 1.1), pw = 3.3;
    for (const s of [-1, 1]) { for (const u of [4.35, 6.45, 8.55]) pil(W, m + s * u, 0.5); for (const u of [5.4, 7.5]) lat(W, m + s * u, 1.15, 1.5, 2.85); W.box(...(s < 0 ? [m - pw, m - 1.85] : [m + 1.85, m + pw]), -4, 4.5, 0, 1.1, { color: BR }); }
    slab(W, m - pw, m + pw, 0, 1.1, 0.02, { color: SANDL });
    W.panel(m - 1.85, m + 1.85, 0, 4.5, 0.03, { color: '#8e4a3a', noSnow: true });
    W.box(m - 1.0, m + 1.0, 3.25, 3.95, 0, 0.3, { color: ST }); W.sign({ u: m, y: 3.35, w: 1.8, h: 0.42, out: 0.31, edge: ST, text: 'PUBLIC LIBRARY', bg: '#98584a', fg: '#5e2a22', font: 'Georgia, serif' });
    for (const s of [-1, 1]) W.box(m + s * 0.85 - 0.18, m + s * 0.85 + 0.18, 0, 3.25, 0, 0.22, { color: ST });
    W.door(m, { w: 0.62, h: 2.2, double: true, color: '#6a4a2c', out: 0.02 }); W.panel(m - 0.65, m + 0.65, 2.35, 3.15, 0.08, { color: '#46525f', noSnow: true, emit: 0.4 });
    for (const s of [-1, 1]) { const c = W.P(m + s * 1.42, 0.75); b.cylinder({ x: c[0], z: c[1], y: y0, r: 0.3, rTop: 0.25, h: 4.15, seg: 12, color: ST }); W.box(m + s * 1.42 - 0.36, m + s * 1.42 + 0.36, 4.15, 4.5, 0.4, 1.1, { color: ST }); }
    P.box(m - pw - 0.05, m + pw + 0.05, 4.5, 5.35, -1.1, 0.08, { color: TR2 }); P.box(m - pw - 0.3, m + pw + 0.3, 5.35, 5.6, -1.1, 0.3, { color: TR }); P.box(m - pw - 0.5, m + pw + 0.5, 5.6, 5.8, -1.1, 0.5, { color: TR });
    slab(W, m - 1.85, m + 1.85, 0, 1.1, 4.49, { color: TR, down: true, noSnow: true });
    gable(P, { u0: m - pw, u1: m + pw, yb: 5.8, ye: 5.85, yp: 7.75, depth: 3.6, over: 0.45, wall: BR, roof: '#6f7378', trim: TR });
    // sandstone terrace along Huron with its railing
    const t0 = 1.2, t1 = L - 0.1, tr = [W.P(t0, 0.15), W.P(t1, 0.15), W.P(t1, 2.6), W.P(t0, 2.6)];
    W.box(t0, t1, -5, 0, 0.1, 2.6, { color: ST }); joints(W, t0, t1, -3.6, -0.1, 0.42, '#7f3d2e', 2.62);
    slab(W, t0, t1, 0.1, 2.6, 0.015, { color: '#a9a7a2', noSnow: true });
    S.colliders.push({ ring: tr, bottom: y0 - 5, top: y0 });
    rail(W, t0, t1, 0, 2.5); railSide(W, t0, 0, 0.2, 2.5); const FS = shift(F, 0.95);
    for (const [a, c] of [[1.4, 3.3], [5.2, 7.3], [9.1, 11.2]]) { FS.box(a * kS, c * kS, -0.4, 0.12, -0.8, 0, { color: '#9c9a95' }); rail(FS, a * kS, c * kS, 0.12, 0, { h: 0.85 }); railSide(FS, a * kS, 0.12, -0.8, 0, { h: 0.85 }); railSide(FS, c * kS, 0.12, -0.8, 0, { h: 0.85 }); }
    // the teal sign at the corner
    const B = shift(F, 1.15); for (const u of [-0.55, 0.85]) B.box(u - 0.06, u + 0.06, -0.4, 3.1, -0.06, 0.06, { color: BLACK });
    const R = shift(B, 0); [R.A, R.B] = [R.B, R.A]; R.n = R.n.map(v => -v); R.t = R.t.map(v => -v); R.box(R.L - 0.75, R.L + 0.45, 0.75, 1.95, 0, 0.05, { color: '#d9d8d2' });
    for (const [T, u] of [[B, 0.15], [R, R.L - 0.15]]) T.sign({ u, y: 2.05, w: 1.28, h: 0.85, out: 0.05, edge: BLACK, text: 'CARNEGIE\nMUSEUM\nof the Keweenaw', scale: [1, 1, 0.55], bg: '#a9dbd0', fg: '#1b2a2a', border: '#1b2a2a' });
    B.box(-0.45, 0.75, 0.75, 1.95, 0, 0.05, { color: '#d9d8d2' });
  }
  // ---- brick block on Huron, behind the fire hall
  {
    const BR = '#a4583f', h = S.shell(ID.back, { h: 6.6, wall: BR, front: 'E', parapet: 0.3, win: { floorH: 3.4, w: 1.0, spacing: 3.2, h: 0.5 } }), F = side(ID.back, 'E', h.y0);
    F.cornice({ y: 6.0, h: 0.8, depth: 0.5, color: '#4a3a34', dentils: 0.6 });
    F.windows({ n: 4, y: 3.9, w: 1.0, h: 1.7, arch: 0.2, frame: '#4a3a34', sill: SAND });
    F.window(F.L * 0.14, 0.9, 1.1, 1.8, { arch: 0.2, frame: '#4a3a34', sill: SAND }); F.window(F.L * 0.4, 0.9, 1.1, 1.8, { arch: 0.2, frame: '#4a3a34', sill: SAND });
    F.door(F.L * 0.75, { color: '#4a3a34' });
  }

  // ================================================================ Shelden Avenue, north side
  // ---- 326 (inferred: low modern building behind the plaza)
  {
    const h = S.shell(ID.b326, { h: 4.3, wall: '#a58d72', front: 'S', parapet: 0.4, win: { floorH: 3.6, w: 1.6, spacing: 3.6, h: 0.4 } });
    const F = side(ID.b326, 'S', h.y0), D = side(ID.b326, [-0.63, 0.78], h.y0);
    for (const T of [F, D]) T.box(0, T.L, 3.5, 4.75, 0, 0.18, { color: '#5b4b40' });
    F.storefront({ h: 2.9, doors: [0.5], transom: 0 }); D.storefront({ h: 2.9, doors: [], transom: 0, u0: 0.6, u1: D.L - 0.6 });
    F.sign({ y: 3.75, w: 1.6, h: 0.7, out: 0.24, text: '326', bg: '#5b4b40', fg: '#efe7d8', edge: '#5b4b40' });
    // Love Wall: OSM pins the mural to the east wall of the next building. Its design here is made up, no photo was found.
    const ring = kit.footprint('235892629');
    if (ring) { const M = S.front(ring, 'E'), u = 7, g = Math.max(M.ground(u - 4.2), M.ground(u + 4.2));
      M.sign({ u, y: g + 0.35, w: 8.4, h: 2.9, out: 0.17, edge: '#d9d4c8', res: 60, draw(c, W, H) {
        c.fillStyle = '#e9e3d3'; c.fillRect(0, 0, W, H);
        const cols = ['#d6455d', '#e98a3a', '#f0c33f', '#4d9c6b', '#3a78b8', '#7a57a5'];
        for (let i = 0; i < 6; i++) { c.fillStyle = cols[i]; c.beginPath(); c.moveTo(W * i / 6, 0); c.lineTo(W * (i + 1) / 6, 0); c.lineTo(W * (i + 0.6) / 6, H); c.lineTo(W * (i - 0.4) / 6, H); c.fill(); }
        c.fillStyle = '#fbf7ec'; c.font = `900 ${H * 0.72}px Archivo, Arial, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('LOVE', W / 2, H * 0.55);
      } }); }
  }
  // ---- Swift Hardware
  {
    const h = S.shell(ID.swift, { h: 5.6, wall: '#d2c6a8', side: '#c2a474', front: 'S', parapet: 0.5 }), F = side(ID.swift, 'S', h.y0), L = F.L;
    F.box(0, L, 6.0, 6.2, -0.35, 0.14, { color: '#557a94' }); for (let u = 0.6; u < L; u += 0.6) F.panel(u - 0.03, u + 0.03, 4.4, 6.0, 0.02, { color: '#b9ad90', noSnow: true });
    // shingled skirt roof with the teal gable sign
    F.awning({ u0: 0, u1: L, y: 4.75, drop: 1.15, depth: 1.5, valance: 0.28, color: '#4c4b4f' });
    const g = shift(F, 1.5), m = L * 0.5, gw = 6.4;
    g._slab([[m - gw, 3.35], [m + gw, 3.35], [m, 6.35]], -1.5, 0.05, { color: '#8c8070' });
    g._slab([[m - gw + 1.1, 3.55], [m + gw - 1.1, 3.55], [m, 6.0]], 0, 0.1, { color: '#1f9fb0', noSnow: true });
    g.sign({ u: m, y: 4.5, w: 2.4, h: 0.76, out: 0.1, edge: '#1f9fb0', text: 'SWIFT', bg: '#1f9fb0', fg: '#ffffff' });
    g.sign({ u: m, y: 3.66, w: 5.2, h: 0.82, out: 0.1, edge: '#1f9fb0', text: 'HARDWARE', bg: '#1f9fb0', fg: '#ffffff' });
    F.storefront({ u0: 0.8, u1: L - 0.8, h: 3.1, bulk: 0.5, bulkColor: '#8a6a55', frame: '#d9d2c2', transom: 0, pane: 2.3, doors: [0.27, 0.5], doorColor: '#3a3d42' });
    for (let i = 0; i <= 6; i++) F.pilaster(0.4 + (L - 0.8) * i / 6, 0.7, -0.5, 3.3, '#a5684c', 0.18);
    const B = side(ID.swift, 'N', h.y0); B.panel(0, B.L, -6, 6.1, 0.03, { color: '#3f86b8' }); B.panel(0, B.L, -6, -0.6, 0.05, { color: '#c0652f' }); B.box(0, B.L, -0.6, -0.35, 0, 0.15, { color: '#9fc2d6' }); B.door(B.L * 0.7, { y: B.ground(B.L * 0.7), color: '#2c4f69', glass: '#2c4f69', emit: 0 });
  }
  // ---- the twin 1902-03 Shand & Eastman blocks: Bergdahl (408, brewery) and Briggs (414)
  const twin = (id, { corn, name, nameBg, nameFg, ball }) => {
    const BR = '#b57049', h = S.shell(id, { h: 7.6, wall: BR, side: '#a08a72', front: 'S', parapet: 0.5 }), F = side(id, 'S', h.y0), L = F.L;
    F.box(0, L, 3.95, 4.2, 0, 0.12, { color: SANDL }); F.box(0, L, 6.75, 6.92, 0, 0.06, { color: SANDL });
    F.windows({ us: pairs(4, 0.7, L - 0.7, 1.55), y: 4.65, w: 0.98, h: 1.95, frame: '#5c3530', fw: 0.13, glass: '#59646d', mull: [1, 2], sill: SAND });
    // sheet-metal cornice that steps up over the nameplate
    const a = L * 0.32, c = L * 0.68;
    F.box(0, L, 7.25, 8.1, 0, 0.1, { color: corn }); F.box(a, c, 8.1, 9.0, -0.3, 0.12, { color: nameBg });
    for (const [p, q, y] of [[-0.05, a, 8.1], [c, L + 0.05, 8.1], [a - 0.55, c + 0.55, 9.0]]) { F.box(p, q, y, y + 0.14, -0.3, 0.55, { color: corn }); F.box(p, q, y + 0.14, y + 0.28, -0.3, 0.75, { color: corn }); }
    F.box(a - 0.3, a, 8.38, 9.0, -0.3, 0.3, { color: corn }); F.box(c, c + 0.3, 8.38, 9.0, -0.3, 0.3, { color: corn });
    F.box(L / 2 - 1.2, L / 2 + 1.2, 9.28, 9.5, -0.2, 0.3, { color: corn }); { const p = F.P(L / 2, 0.15); b.geometry(new kit.THREE.CylinderGeometry(0.36, 0.36, 0.25, 12).rotateX(Math.PI / 2).translate(p[0], h.y0 + 9.82, p[1]), { color: ball }); }
    F.sign({ y: 8.0, w: 3.9, h: 0.78, out: 0.16, edge: corn, text: name, bg: nameBg, fg: nameFg, border: corn });
    return { h, F, L };
  };
  {
    const { h, F, L } = twin(ID.kbc, { corn: '#4c2f2c', name: 'BERGDAHL', nameBg: '#75453d', nameFg: '#d9b3a4', ball: '#c3a595' }), m = L / 2;
    F.storefront({ u0: 0.75, u1: m - 1.35, h: 3.9, transom: 0.9, bulk: 0.7, bulkColor: '#8b4a38', doors: [0.5] }); F.storefront({ u0: m + 1.35, u1: L - 0.75, h: 3.9, transom: 0.9, bulk: 0.7, bulkColor: '#8b4a38', doors: [0.5] });
    for (const [a, c] of [[0, 0.75], [m - 1.35, m + 1.35], [L - 0.75, L]]) { F.box(a, c, -0.6, 3.95, 0, 0.16, { color: SAND }); joints(F, a, c, 0.35, 3.9, 0.45, '#74382b', 0.175); }
    const D = shift(F, 0.16); D.window(m, 0, 1.45, 3.35, { arch: 0.72, frame: SANDL, fw: 0.3, glass: '#23262b', mull: [1, 1] }); D.door(m, { w: 1.05, color: '#3a2a28', out: 0.03 }); D.box(m - 0.16, m + 0.16, 3.25, 3.85, 0, 0.12, { color: SANDL });
    for (const [a, c] of [[0.6, m - 1.3], [m + 1.3, L - 0.6]]) { barrel(F, a, c, 3.95, 1.25, 1.35, '#8f3a4c'); const q = (c - a) * 0.23; for (const u of [a + q, c - q]) F.sign({ u, y: 1.75, w: 1.9, h: 0.42, out: 0.08, edge: '#46525f', text: 'KEWEENAW', bg: '#3b444d', fg: '#d8b45a', font: 'Georgia, serif' }); }
    F.blade({ u: m - 1.0, y: 4.35, w: 0.95, h: 0.95, text: 'KBC\nTAP ROOM', scale: [1, 0.5], bg: '#1d1b1a', fg: '#e3bd62', border: '#e3bd62' });
    // Rear: cream-painted brick, round-headed windows and the steel deck
    const B = side(ID.kbc, 'N', h.y0), CB = '#cfc4a6'; B.panel(0, B.L, -7, 8.0, 0.03, { color: CB });
    B.windows({ us: pairs(4, 0.8, B.L - 0.8, 1.5), y: 4.6, w: 0.95, h: 1.9, arch: 0.15, frame: '#4d3550', out: 0.03, sill: '#4d3550' }); B.windows({ n: 5, u0: 0.6, u1: B.L - 0.6, y: 0.6, w: 1.6, h: 2.5, arch: 0.8, frame: '#4d3550', out: 0.03, mull: [2, 2], sill: '#4d3550' });
    B.sign({ u: 2.6, y: -1.35, w: 4, h: 0.75, out: 0.1, text: 'KEWEENAW\nBREWING COMPANY', scale: [1, 0.5], bg: '#d7cdb4', fg: '#7a3d25', font: 'Georgia, serif' });
    const d0 = 5.0, d1 = B.L - 0.3, dp = 8.0; block(B, d0, d1, -0.5, -0.12, 0.05, dp, { color: '#6d5a4c' }); slab(B, d0, d1, 0.05, dp, -0.1, { color: '#8a7a68', noSnow: true });
    for (const o of [0.6, 4.1, 7.8]) for (const u of [d0 + 0.2, (d0 + d1) / 2, d1 - 0.2]) B.box(u - 0.12, u + 0.12, -5, -0.5, o - 0.24, o, { color: '#4b4038' });
    rail(B, d0, d1, -0.1, dp, { color: '#5a4a40' }); railSide(B, d0, -0.1, 0.1, dp, { color: '#5a4a40' }); railSide(B, d1, -0.1, 0.1, dp, { color: '#5a4a40' });
    S.colliders.push({ ring: [B.P(d0, 0), B.P(d1, 0), B.P(d1, dp), B.P(d0, dp)], bottom: h.y0 - 0.5, top: h.y0 - 0.1 });
    B.awning({ u0: d0, u1: d0 + 6, y: 3.3, drop: 1.0, depth: 4.6, valance: 0.7, color: '#e6e3da' }); B.sign({ u: d0 + 3, y: 1.72, w: 3.2, h: 0.5, out: 4.62, edge: '#e6e3da', text: 'KEWEENAW', bg: '#e6e3da', fg: '#2c3138', font: 'Georgia, serif' });
  }
  {
    const { F, L } = twin(ID.briggs, { corn: '#c9a13f', name: 'BRIGGS', nameBg: '#d6b35a', nameFg: '#7a5a1c', ball: '#dcb95c' }), W = '#9c5a34';
    F.box(0, L, 2.75, 3.95, 0, 0.14, { color: '#3b3d3b' }); for (let u = 0.3; u < L; u += 0.3) F.panel(u, u + 0.03, 2.75, 3.95, 0.15, { color: '#2c2e2c', noSnow: true });
    F.storefront({ u0: 0.5, u1: L * 0.4, h: 2.75, transom: 0, bulk: 0.75, bulkColor: W, frame: W, doors: [], pane: 0.9 }); F.panel(L * 0.4, L * 0.52, -0.6, 2.75, 0.04, { color: W }); F.door(L * 0.45, { color: '#cfc7b8', out: 0.03 }); F.storefront({ u0: L * 0.52, u1: L - 0.4, h: 2.75, transom: 0, bulk: 0.55, bulkColor: W, frame: W, doors: [0.55], doorColor: '#6b3d22' });
    F.sign({ u: L * 0.74, y: 3.0, w: 1.3, h: 0.7, out: 0.18, text: '414', bg: '#3b3d3b', fg: '#e8d9ae', edge: '#3b3d3b' });
  }
  // ---- Leopold Building, 418
  {
    const BR = '#8d4438', GL = '#ddd5bf', MR = '#5e2a2b', OL = '#a59b7c', h = S.shell(ID.leopold, { h: 8.0, wall: BR, front: 'S', parapet: 0.2 }), F = side(ID.leopold, 'S', h.y0), E = side(ID.leopold, 'E', h.y0), L = F.L;
    const WN = { w: 1.35, h: 2.15, y: 4.75, frame: '#e9e6dd', fw: 0.09, glass: '#3d474f' };
    const bay = (T, u, panel) => { T.box(u - 0.88, u + 0.88, 4.58, 7.05, 0, 0.03, { color: GL }); T.window(u, WN.y, WN.w, WN.h, { ...WN, out: 0.03 }); if (panel) T.box(u - 0.8, u + 0.8, 7.18, 7.6, 0, 0.05, { color: GL }); };
    const pil = (T, u) => { T.pilaster(u, 0.5, 4.3, 7.55, GL, 0.1); T.box(u - 0.33, u + 0.33, 7.4, 7.7, 0, 0.14, { color: GL }); };
    const cu = [1.55, L * 0.32, L * 0.5, L * 0.68, L - 1.55]; cu.forEach((u, i) => bay(F, u, i > 0 && i < 4)); for (const u of [L * 0.225, L * 0.41, L * 0.59, L * 0.775]) pil(F, u);
    for (const [a, c] of [[0, L * 0.2], [L * 0.8, L]]) { F.box(a, c, 7.55, 7.78, 0, 0.05, { color: GL }); F.box(a, c, 7.18, 7.28, 0, 0.05, { color: GL }); }
    const eL = E.L, eb = Array.from({ length: 9 }, (_, i) => 1.6 + (eL - 3.2) * i / 8); eb.forEach((u, i) => { bay(E, u, i > 0 && i < 8); if (i) pil(E, (u + eb[i - 1]) / 2); }); E.box(0, 3.0, 7.55, 7.78, 0, 0.05, { color: GL }); E.box(0, 3.0, 7.18, 7.28, 0, 0.05, { color: GL });
    for (const [T, a, c] of [[F, -0.8, L + 0.0], [E, 0, eL + 0.3]]) { T.box(a, c, 7.85, 8.0, 0, 0.35, { color: MR }); T.box(a, c, 8.0, 8.3, 0, 0.8, { color: MR }); T.box(a, c, 8.3, 8.42, -0.4, 0.95, { color: '#4a2224' }); }
    // maroon and olive shopfront wrapping the corner
    const shop = (T, a, c, doors) => { T.box(a, c, 2.9, 4.3, 0, 0.1, { color: MR }); const n = Math.round((c - a) / 2.5); for (let i = 0; i < n; i++) { const p = a + (c - a) * i / n + 0.09, q = a + (c - a) * (i + 1) / n - 0.09; T.panel(p, q, 3.2, 3.92, 0.12, { color: i % 3 ? OL : '#9fb0aa', noSnow: true }); T.panel(p, q, 4.02, 4.18, 0.12, { color: GL, noSnow: true }); } T.storefront({ u0: a, u1: c, h: 2.9, transom: 0, bulk: 0.45, bulkColor: GL, frame: MR, pane: 1.7, doors, doorColor: MR }); };
    shop(F, 0.1, L - 0.05, [0.3, 0.86]); shop(E, 0.05, 8.2, []);
    for (let y = -2.4; y < 4.2; y += 0.95) E.box(8.4, eL, y, y + 0.16, 0, 0.04, { color: GL }); for (const u of [11, 15, 19, 23]) E.window(u, 2.55, 0.9, 0.95, { frame: '#e9e6dd', mull: [1, 1] });
    for (const u of [17, 26.5]) { E.window(u + (u > 20 ? -2.4 : 2.6), E.ground(u) + 0.8, 1.6, 1.5, { frame: MR, mull: [2, 1] }); E.door(u, { y: E.ground(u) + 0.1, color: MR }); }
  }
  // ---- Suomi Restaurant, on Huron
  {
    const RD = '#b0383a', CR = '#ebdfb4', BL = '#2f7fb5', h = S.shell(ID.suomi, { h: 4.9, wall: CR, side: '#a8494a', front: 'E', parapet: 0.35, win: { floorH: 5.2, w: 1.1, spacing: 3.6, h: 0.3 } });
    const F = side(ID.suomi, 'E', h.y0), L = F.L, e = 3.7, fl = 0.55;
    F.panel(0, e, 4.35, 5.25, 0.04, { color: RD }); F.box(0, e, 4.2, 4.38, 0, 0.16, { color: CR }); F.box(0, e, 5.2, 5.35, 0, 0.12, { color: CR });
    F.panel(0.2, e - 0.15, 3.15, 4.2, 0.04, { color: RD }); F.sign({ u: e / 2, y: 3.2, w: 2.5, h: 0.92, out: 0.14, text: 'SUOMI\nRESTAURANT', scale: [1, 0.5], bg: '#5a2338', fg: '#efd989', border: '#efd989', font: 'Georgia, serif' });
    for (const u of [0.1, e - 0.05]) F.pilaster(u, 0.18, 0, 4.2, RD, 0.08);
    F.panel(0.35, e - 0.3, fl, 3.1, 0.04, { color: CR }); for (const u of [0.85, 2.85]) F.panel(u - 0.36, u + 0.36, 1.2, 2.95, 0.06, { color: '#3b444d', noSnow: true, emit: 0.4 }); F.door(1.85, { y: fl, w: 1.1, h: 2.35, color: BL, out: 0.03 });
    // gabled main part with the projecting upstairs bays
    gable(F, { u0: e, u1: L, yb: 4.7, ye: 6.4, yp: 10.0, depth: 13, over: 0.75, wall: RD, roof: '#8f8d86', trim: CR });
    for (let y = 5.4, d; y < 9.3; y += 0.24) F.panel(e + 0.1 + (d = Math.max(0, y + 0.05 - 6.4) * 1.07), L - 0.1 - d, y, y + 0.03, 0.015, { color: '#8f2b2e' });
    const n = 5, a0 = e + 0.2, w = (L - 1.35 - a0) / n;
    for (let i = 0; i < n; i++) { const p = a0 + w * i + 0.07, q = p + w - 0.14; F.panel(p, q, 1.05, 3.15, 0.05, { color: '#cfd0b4', noSnow: true, emit: 0.3 }); F.panel(p, q, 3.28, 4.1, 0.05, { color: '#8fa9a4', noSnow: true, emit: 0.25 }); for (const s of [0.33, 0.66]) F.panel(p, q, 3.28 + 0.82 * s, 3.3 + 0.82 * s, 0.056, { color: '#6d8580', noSnow: true }); }
    for (const u of [e + 0.08, e + 0.2 + w, L - 1.35, L - 0.08]) F.pilaster(u, 0.12, 0, 4.2, RD, 0.07); F.door(L - 0.7, { y: fl, w: 0.85, h: 2.15, color: BL, out: 0.03 }); F.panel(L - 1.15, L - 0.25, 3.28, 4.1, 0.05, { color: '#8fa9a4', noSnow: true });
    for (const [a, c, o] of [[e + 0.55, e + 3.05, 0.75], [e + 3.05, L - 0.1, 1.15]]) {
      F.box(a, c, 4.45, 5.45, 0, o, { color: RD }); F.box(a, c, 5.45, 6.95, 0, o, { color: CR }); F.box(a - 0.02, c + 0.02, 4.3, 4.5, 0, o + 0.05, { color: CR }); F.box(a - 0.2, c + 0.2, 6.95, 7.12, 0, o + 0.3, { color: '#8b7f64' });
      const B = shift(F, o), k = Math.round((c - a) / 1.1); for (let i = 0; i < k; i++) { const u = a + (c - a) * (i + 0.5) / k; B.window(u, 5.55, (c - a) / k - 0.28, 1.3, { frame: CR, mull: [1, 1] }); B.panel(u - 0.42, u + 0.42, 6.3, 6.34, 0.07, { color: CR, noSnow: true }); for (const s of [-0.2, 0, 0.2]) B.panel(u + s - 0.015, u + s + 0.015, 6.3, 6.85, 0.07, { color: CR, noSnow: true }); }
    }
    F.blade({ u: L - 0.05, y: 4.7, w: 0.62, h: 2.0, gap: 1.35, text: 'S\nU\nO\nM\nI', bg: '#a3303a', fg: '#f3e6b4', border: '#5a2338' });
    // terrace, stone facing, blue flower boxes
    F.box(0.6, L, -3, fl - 0.02, 0, 1.9, { color: '#a9a49b' }); F.panel(2.4, L, -3, fl - 0.18, 1.92, { color: '#8b5a55' }); S.colliders.push({ ring: [F.P(0.6, 0), F.P(L, 0), F.P(L, 1.9), F.P(0.6, 1.9)], bottom: h.y0 - 3, top: h.y0 + fl });
    F.box(0.6, 2.2, -1, 0.27, 1.9, 2.3, { color: '#a9a49b' }); rail(F, 2.4, L, fl, 1.85); railSide(F, L - 0.05, fl, 0.1, 1.85);
    for (const u of [5.2, 7.7, 10.1]) F.box(u - 0.75, u + 0.75, fl + 0.55, fl + 0.8, 1.86, 2.08, { color: BL });
  }
  // ---- Huron Square (NE corner of Huron)
  {
    const ST = '#7d6750', h = S.shell(ID.huronSq, { h: 7.7, wall: ST, side: '#a99f8a', front: 'S', parapet: 0.35 }), F = side(ID.huronSq, 'S', h.y0), W = side(ID.huronSq, 'W', h.y0), L = F.L;
    rubble(F, 0, L, 3.9, 8.0, ['#7a634c', '#856e56', '#71594a', '#8a705a', '#7d6750'], { w: 0.8, h: 0.42 });
    F.parapet([[L * 0.17, L * 0.83, 8.45], [L * 0.3, L * 0.7, 8.9]], 8.05, ST); F.box(0, L * 0.17, 8.03, 8.13, -0.4, 0.08, { color: '#54483e' }); F.box(L * 0.83, L, 8.03, 8.13, -0.4, 0.08, { color: '#54483e' }); F.box(L * 0.17, L * 0.3, 8.43, 8.53, -0.4, 0.08, { color: '#54483e' }); F.box(L * 0.7, L * 0.83, 8.43, 8.53, -0.4, 0.08, { color: '#54483e' }); F.box(L * 0.3, L * 0.7, 8.88, 8.98, -0.4, 0.08, { color: '#54483e' });
    const f = { frame: '#5b6166', mull: [2, 2], out: 0.05 }; for (const [u, w] of [[L * 0.2, 1.8], [L * 0.52, 1.0], [L * 0.8, 1.7]]) { F.window(u, 4.35, w, 1.75, { ...f, mull: [w > 1.2 ? 2 : 1, 2] }); F.box(u - w / 2 - 0.09, u + w / 2 + 0.09, 6.12, 6.75, 0, 0.09, { color: '#8a8f8c' }); }
    F.sign({ y: 7.0, w: 4.2, h: 0.68, out: 0.16, text: 'HURON SQUARE', bg: '#4c3a30', fg: '#e8dc9a', border: '#a4604c', edge: '#a4604c' });
    F.box(0, L, 3.7, 3.95, 0, 1.0, { color: '#6f7478' }); F.box(1.7, L, 2.75, 3.7, 0, 0.9, { color: '#80878a' }); F.box(0, 1.7, -0.8, 3.7, 0, 0.75, { color: '#a68d6c' });
    F.storefront({ u0: 1.7, u1: L - 0.2, h: 2.75, transom: 0, bulk: 0.85, bulkColor: '#a68d6c', frame: '#d8d4c8', pane: 1.05, doors: [0.12, 0.92] });
    const wl = W.L, sk = [[wl - 4.8, wl - 2.4, 0, 9], [wl - 12.3, wl - 9.7, 0, 9], [wl - 0.6, wl, -9, 9]];
    rubble(W, 0, wl, -4.5, 7.95, ['#6f6a62', '#7d776d', '#8b8272', '#5f5b57', '#867456', '#938c80', '#6b5a4e'], { skip: sk, w: 0.8, h: 0.44 });
    for (let y = -2; y < 7.9; y += 0.55) W.box(wl - 0.62 + (Math.round(y / 0.55) % 2 ? 0.15 : 0), wl, y, y + 0.5, 0, 0.05, { color: '#a3674f' });
    for (const u of [wl - 3.6, wl - 11]) for (const y of [0.9, 4.4]) { W.panel(u - 1.2, u + 1.2, y - 0.6, y + 2.8, 0.04, { color: '#a29a89' }); W.window(u, y, 1.7, 2.1, { arch: 0.35, frame: '#e4e0d4', mull: [2, 2], hood: '#b8a982', out: 0.05 }); }
  }
  // ---- narrow orange-sided front, with the balconied apartments down on Lakeshore Drive
  {
    // L-shaped footprint: cut in two, or the long hidden step behind Huron Square would count as the street front
    const r = kit.footprint(ID.slot), xe = Math.max(...r.map(p => p[0])), zs = Math.max(...r.map(p => p[1])), zn = Math.min(...r.map(p => p[1])), xw = Math.min(...r.map(p => p[0]));
    const xi = kit.footprint(ID.huronSq).reduce((m, p) => Math.max(m, p[0]), -1e9), zi = kit.footprint(ID.huronSq).reduce((m, p) => Math.min(m, p[1]), 1e9);
    const xf = r.filter(p => p[1] > zs - 1).reduce((m, p) => Math.max(m, p[0]), -1e9), r1 = [[xi, zs], [xf, zs], [xf, zi], [xi, zi]], r2 = [[xw, zi], [xe, zi], [xe, zn], [xw, zn]];
    const h = S.shell(r1, { h: 6.4, wall: '#b4583a', front: 'S', parapet: 0.3, tag: ID.slot }), F = S.front(r1, 'S'), B = S.front(r2, 'N'), L = B.L; F.y0 = B.y0 = h.y0;
    S.shell(r2, { h: h.y0 + 6.4 - S.front(r2, 'N').y0, wall: '#e0d2a8', front: 'N', parapet: 0.3, tag: ID.slot });
    F.box(0, F.L, 6.0, 6.75, 0, 0.1, { color: '#4b545c' }); for (let y = 3.5; y < 6; y += 0.24) F.panel(0, F.L, y, y + 0.03, 0.02, { color: '#8f4229' }); F.window(F.L / 2, 4.3, 0.8, 1.2, { frame: '#6d3423', mull: [1, 1] }); F.box(0, F.L, 2.9, 3.4, 0, 0.12, { color: '#8f4229' }); F.door(F.L / 2, { w: 1.1 });
    const g = Math.min(B.ground(0.5), B.ground(L - 0.5)), f = 3.05, WD = '#7a4a2c', u0 = 1.6, u1 = L - 0.5, n = 6;
    B.panel(0, L, g - 0.6, g + 2.4, 0.03, { color: '#6f5f58' });
    for (let k = 0; k < 3; k++) {
      const y = g + k * f; B.panel(u0, u1, y + 0.05, y + f, 0.05, { color: k < 2 ? '#5f3522' : WD });
      for (let i = 0; i < n; i++) { const u = u0 + (u1 - u0) * (i + 0.5) / n; if (k === 2) B.panel(u - 0.62, u + 0.62, y + 0.1, y + f - 0.1, 0.06, { color: '#4e8a76', noSnow: true }); B.window(u - (k < 2 ? 0.45 : 0), y + 0.12, k < 2 ? 1.3 : 1.05, 2.0, { frame: '#3a3532', mull: [2, 1], out: 0.05, emit: 0.3 }); if (k < 2) upDoor(B, u + 0.85, y + 0.1, 0.85, 2.05, '#234236', { out: 0.05 }); }
      if (k) { block(B, u0 - 0.1, u1 + 0.1, y - 0.28, y, 0.05, 1.7, { color: '#8a7f72' }); rail(B, u0 - 0.1, u1 + 0.1, y, 1.66, { color: '#6a5844', step: 1.6 }); for (const q of [0.38, 0.64]) B.box(u0 - 0.1, u1 + 0.1, y + q, y + q + 0.05, 1.6, 1.65, { color: '#6a5844' }); }
    }
    for (let i = 0; i <= 4; i++) { const u = u0 + (u1 - u0) * i / 4; B.box(u - 0.07, u + 0.07, g - 0.5, g + 2 * f, 1.4, 1.54, { color: '#4a3a30' }); }
    B.box(-0.1, L + 0.1, 6.45, 6.8, -0.3, 0.3, { color: '#7f97a8' });
  }
  // ---- grey block with green windows and lion-boss medallions
  {
    const GY = '#a09f98', GN = '#2f7358', h = S.shell(ID.green, { h: 11.6, wall: GY, side: '#b39a6c', front: 'S', parapet: 0.35, win: { floorH: 3.7, w: 1.0, spacing: 3.9, h: 0.45 } }), F = side(ID.green, 'S', h.y0), L = F.L;
    F.box(1.0, L - 1.0, 4.5, 9.7, 0, 0.05, { color: GN });
    for (let i = 0; i < 5; i++) { const w = (L - 2) / 5, u = 1 + w * (i + 0.5); for (const y of [4.7, 7.55]) F.window(u, y, w - 0.55, 2.0, { frame: '#cfe0d0', fw: 0.05, out: 0.05, mull: [1, 2] }); F.panel(u - 0.6, u + 0.6, 6.85, 7.4, 0.07, { color: '#86a88f', noSnow: true }); if (i) F.pilaster(1 + w * i, 0.26, 4.5, 9.7, GN, 0.2); }
    for (let i = 0; i < 5; i++) { const p = F.P(1.5 + (L - 3) * i / 4, 0.06); b.geometry(new kit.THREE.CylinderGeometry(0.36, 0.44, 0.16, 10).rotateX(Math.PI / 2).translate(p[0], h.y0 + 10.45, p[1]), { color: '#8d7448' }); b.geometry(new kit.THREE.CylinderGeometry(0.16, 0.2, 0.3, 8).rotateX(Math.PI / 2).translate(p[0], h.y0 + 10.45, p[1]), { color: '#6d5a3a' }); }
    F.box(0, L, 9.75, 9.95, 0, 0.12, { color: '#8a8983' }); F.cornice({ y: 11.2, h: 0.85, depth: 0.85, color: '#5d5e60', u0: -0.1, u1: L + 0.1 });
    F.box(0, L, 3.7, 4.1, 0, 0.22, { color: '#8c4a3c' }); F.storefront({ h: 3.7, transom: 0.9, transomColor: '#4c5a54', frame: '#234f3f', bulkColor: '#234f3f', doors: [0.2, 0.62], doorColor: '#234f3f' }); F.box(0, 0.45, -0.6, 3.7, 0, 0.12, { color: '#b4583a' }); F.box(L - 0.45, L, -0.6, 3.7, 0, 0.12, { color: '#234f3f' });
  }
  // ---- Lode Theatre
  {
    const BR = '#b38650', MR = '#7c2631', CR = '#d9c27f', h = S.shell(ID.lode, { h: 7.3, wall: BR, side: '#ab8a5f', front: 'S', parapet: 0.35 }), F = side(ID.lode, 'S', h.y0), L = F.L;
    F.box(0, L, 7.6, 7.8, -0.35, 0.1, { color: '#8e7a62' }); F.panel(0, L, -0.7, 3.3, 0.04, { color: MR, noSnow: true }); for (const y of [0.35, 0.5, 0.65, 2.35]) F.panel(0, L, y, y + 0.05, 0.05, { color: CR, noSnow: true });
    for (const [a, c] of [[1.0, 3.8], [6.6, 8.0], [10.6, 13.2]]) { F.box(a - 0.1, c + 0.1, 0.8, 2.3, 0, 0.1, { color: '#c9b98a' }); F.panel(a, c, 0.9, 2.2, 0.12, { color: '#39424a', noSnow: true, emit: 0.35 }); } for (const u of [4.7, 9.2]) F.door(u, { w: 0.85, double: true, color: MR, out: 0.03 }); F.door(L - 0.8, { color: MR, glass: MR, emit: 0, out: 0.03 });
    // wedge marquee: two long faces and short returns
    const y0 = 3.35, y1 = 5.7, pts = [[0.1, 0.5], [1.2, 1.9], [L - 5.2, 2.5], [L - 0.1, 0.9]];
    const base = pts.map(p => F.P(...p)), all = [F.P(0.1, 0), ...base, F.P(L - 0.1, 0)];
    b.prism(all, h.y0 + y0, h.y0 + y1, { color: MR }); b.cap(all, h.y0 + y0 - 0.005, { down: true, color: '#ffe2b0', emit: 0.7, noSnow: true });
    const face = (i, lode) => { const A = base[i], B = base[i + 1], l = Math.hypot(B[0] - A[0], B[1] - A[1]), G = F.part(0, 1, h.y0); G.A = A; G.B = B; G.L = l; G.t = [(B[0] - A[0]) / l, (B[1] - A[1]) / l]; const nn = [-G.t[1], G.t[0]], s = nn[0] * F.n[0] + nn[1] * F.n[1] > 0 ? 1 : -1; G.n = [nn[0] * s, nn[1] * s];
      G.panel(0.08, l - 0.08, 3.5, 4.7, 0.03, { color: '#e8e8e0', emit: 0.3, noSnow: true }); for (const y of [3.78, 4.08, 4.38]) G.panel(0.08, l - 0.08, y, y + 0.03, 0.04, { color: '#4a4038', noSnow: true }); for (const y of [4.85, 5.05, 5.25, 5.45]) G.panel(0.08, l - 0.08, y, y + 0.07, 0.03, { color: CR, noSnow: true });
      if (lode) G.sign({ u: l * lode, y: 4.8, w: Math.min(3.8, l * 0.8), h: 0.82, out: 0.08, text: 'LODE', bg: '#c8ab5a', fg: '#fff8e4', edge: CR }); };
    face(0, 0); face(1, 0.32); face(2, 0.6); { const u = L - 5.2; for (let i = -2; i <= 2; i++) F.box(u + i * 0.22 - 0.08, u + i * 0.22 + 0.08, 4.75, 6.15, 0, 2.56, { color: CR }); }
    // bowed auditorium wall at the back
    const B = side(ID.lode, 'N', h.y0), l = B.L; B._slab(Array.from({ length: 9 }, (_, i) => [l * i / 8, 7.6 + 1.5 * Math.sin(Math.PI * i / 8)]), -0.5, 0, { color: '#ab8a5f' });
    const g = B.ground(l / 2); B.panel(0, l, g - 1, g + 2.8, 0.03, { color: '#8d8374' }); rubble(B, 0, l, g - 0.6, g + 2.8, ['#6f6a62', '#7d776d', '#5f5b57', '#867456'], { out: 0.05 }); block(B, l * 0.42, l * 0.42 + 1.5, g - 1, 10.6, 0, 0.7, { color: '#9a5c40' });
  }

  // ================================================================ Shelden Avenue, south side
  // ---- Sky Sushi, set back from the corner (inferred)
  {
    const h = S.shell(ID.sky, { h: 4.3, wall: '#c9c6bd', front: 'N', parapet: 0.6 }), F = side(ID.sky, 'N', h.y0), L = F.L;
    F.box(0, L, 3.4, 4.95, 0, 0.15, { color: '#38434c' }); F.box(0, L, 4.85, 5.0, -0.35, 0.2, { color: '#242b31' });
    F.storefront({ u0: 0.7, u1: L - 0.7, h: 3.0, transom: 0, doors: [0.5], pane: 2.0, bulkColor: '#8b7566' }); F.sign({ y: 3.65, w: 5.2, h: 0.95, out: 0.22, text: 'SKY SUSHI', bg: '#1d2a3a', fg: '#ffffff', edge: '#1d2a3a' });
  }
  // ---- red brick block by Dodge Street
  {
    const BR = '#97483a', h = S.shell(ID.redBrick, { h: 10.2, wall: BR, front: 'N', parapet: 0.3, win: { floorH: 3.4, w: 0.95, spacing: 3.0, h: 0.5 } }), F = side(ID.redBrick, 'N', h.y0), L = F.L;
    for (const y of [4.1, 7.2]) F.windows({ us: pairs(3, 0.3, L - 0.3, 1.1), y, w: 0.72, h: 1.95, arch: 0.36, frame: '#d8cbb6', fw: 0.06, hood: '#7d3a2f', mull: [1, 2] });
    F.cornice({ y: 9.75, h: 0.85, depth: 0.55, color: '#6e372d', dentils: 0.5 }); F.box(0, L, 3.25, 3.7, 0, 0.12, { color: CREAM });
    F.storefront({ h: 3.2, transom: 0.4, frame: CREAM, bulkColor: CREAM, doors: [0.25, 0.8] }); F.awning({ u0: 0.2, u1: L * 0.72, y: 3.2, drop: 0.75, depth: 1.0, color: '#59626a' });
  }
  // ---- Mueller Hall, 409
  {
    const WD = '#8f7358', DK = '#5e4636', h = S.shell(ID.mueller, { h: 11.6, wall: WD, side: '#d3d2cb', front: 'N', parapet: 0.2, win: { floorH: 3.6, w: 0.9, spacing: 5.0, h: 0.4 } }), F = side(ID.mueller, 'N', h.y0), L = F.L;
    for (let y = 3.9; y < 11.3; y += 0.3) F.panel(0, L, y, y + 0.035, 0.012, { color: '#75593f' }); for (const u of [0.15, L - 0.15]) F.pilaster(u, 0.3, 3.4, 11.4, '#a08669', 0.06);
    F.box(0, L, -0.6, 3.5, 0, 0.08, { color: DK }); F.storefront({ u0: 1.0, u1: L * 0.6, h: 2.8, transom: 0, bulk: 0.9, bulkColor: DK, frame: '#3e2f26', doors: [0.8], out: 0.08 }); F.door(L * 0.8, { color: '#cdbfa8', out: 0.08 }); F.window(L * 0.9, 1.0, 0.8, 1.4, { frame: '#cdbfa8', out: 0.08 });
    for (const y of [3.75, 7.15]) {
      block(F, 0.2, L - 0.2, y - 0.25, y, 0, 1.6, { color: '#7d6a56' }); rail(F, 0.2, L - 0.2, y, 1.56, { color: '#8b7862', step: 0.32 }); railSide(F, 0.23, y, 0.05, 1.56, { color: '#8b7862' }); railSide(F, L - 0.23, y, 0.05, 1.56, { color: '#8b7862' });
      for (let u = 0.8; u < L; u += 1.8) F.box(u - 0.06, u + 0.06, y - 0.42, y - 0.25, 0, 1.5, { color: '#6a5846' });
      for (const u of [L * 0.14, L * 0.44, L * 0.86]) F.window(u, y + 0.75, 0.95, 1.6, { frame: '#d8cdb8', out: 0.012 }); for (const u of [L * 0.29, L * 0.66]) upDoor(F, u, y + 0.02, 0.95, 2.15, '#d8cdb8', { glass: '#46525f' });
    }
    F.box(L * 0.3, L * 0.7, 9.85, 10.55, 0, 0.1, { color: '#a08669' }); F.panel(L * 0.3 + 0.12, L * 0.7 - 0.12, 9.95, 10.45, 0.11, { color: '#6e573f', noSnow: true });
    F.box(-0.3, L + 0.3, 11.3, 11.75, 0, 1.3, { color: DK }); F.box(-0.35, L + 0.35, 11.75, 11.95, -0.3, 1.45, { color: '#4a3a2f' });
  }
  // ---- 411, low shop in the gap (not in OSM)
  {
    const A = kit.footprint(ID.mueller), B = kit.footprint(ID.gable), xs = r => r.map(p => p[0]), x0 = Math.max(...xs(A)) + 0.05, x1 = Math.min(...xs(B)) - 0.05;
    const ring = [[x0, -300.1], [x1, -300.1], [x1, -287], [x0, -287]], h = S.shell(ring, { h: 4.6, wall: '#48708f', side: '#8c8b86', front: 'N', parapet: 0.1 }), F = S.front(ring, 'N'), L = F.L; F.y0 = h.y0;
    F._slab([[0, 3.0], [L, 3.0], [L, 5.2], [0, 5.2]], -0.3, 0.05, { color: '#857a6c' });
    for (let i = 0; i < 7; i++) { const y = 2.75 + i * 0.36, o = 0.95 - i * 0.13; F.box(0, L, y, y + 0.38, 0, o, { color: i % 2 ? '#8b7f70' : '#7b7063' }); }
    for (let y = 0.2; y < 2.7; y += 0.2) F.panel(0, L, y, y + 0.025, 0.02, { color: '#365a76', noSnow: true });
    F.window(L * 0.3, 0.9, 2.1, 1.5, { frame: '#8e2f38', mull: [2, 1], out: 0.02, emit: 0.3 }); F.door(L * 0.66, { color: '#8e2f38', out: 0.02 }); F.window(L * 0.87, 0.9, 1.0, 1.5, { frame: '#8e2f38', mull: [1, 1], out: 0.02, emit: 0.3 });
    const p = F.P(L * 0.52, 0.3); b.cylinder({ x: p[0], z: p[1], y: h.y0 + 1.5, r: 0.1, h: 0.7, seg: 10, color: '#f0eee8', noSnow: true }); for (let i = 0; i < 3; i++) b.cylinder({ x: p[0], z: p[1], y: h.y0 + 1.55 + i * 0.22, r: 0.107, h: 0.1, seg: 10, color: i === 1 ? '#2f56a0' : '#b92f35', noSnow: true }); b.cylinder({ x: p[0], z: p[1], y: h.y0 + 2.2, r: 0.14, rTop: 0.08, h: 0.2, seg: 8, color: '#f0eee8', emit: 0.6, noSnow: true });
  }
  // ---- 415, painted stone gable
  {
    const RD = '#874048', h = S.shell(ID.gable, { h: 7.6, wall: RD, side: '#6d5a52', front: 'N', parapet: 0 }), F = side(ID.gable, 'N', h.y0), L = F.L;
    gable(F, { u0: 0, u1: L, yb: 7.55, ye: 7.6, yp: 11.4, depth: 16.4, over: 0.35, wall: RD, roof: '#54565c', trim: '#6b4745' });
    joints(F, 0, L, 4.7, 7.5, 0.5, '#74353d', 0.012); for (const u of [0.35, L - 0.35]) F.box(u - 0.4, u + 0.4, 7.35, 7.65, 0, 0.18, { color: '#7a3a40' });
    const w = (u, y) => { F.window(u, y, 1.12, 2.35, { arch: 0.3, frame: '#8d6552', glass: '#8d6552', mull: [1, 1], emit: 0, hood: '#7a3a40', sill: '#b48474' }); F.window(u, y + 0.12, 0.88, 1.6, { out: 0.03, frame: '#ece9e2' }); };
    for (const k of [0.23, 0.52, 0.79]) w(L * k, 4.75); for (const k of [0.36, 0.64]) w(L * k, 7.9);
    F.awning({ u0: 0, u1: L, y: 4.35, drop: 0.7, depth: 0.75, valance: 0.1, color: '#4a4e4c' }); F.panel(0, L, -0.7, 3.8, 0.04, { color: CREAM }); for (let u = 0.3; u < L; u += 0.3) F.panel(u, u + 0.02, 2.75, 3.65, 0.05, { color: '#c4b995', noSnow: true });
    F.storefront({ u0: 0.9, u1: L - 0.9, h: 2.7, transom: 0, bulk: 0.2, bulkColor: CREAM, frame: CREAM, pane: 1.05, doors: [0.1, 0.9], doorColor: '#d8cba4', out: 0.03 });
  }
  // ---- sandstone and brick corner block, SW corner of Huron
  {
    const BR = '#91563f', CO = '#52413a', h = S.shell(ID.corner, { h: 7.3, wall: BR, front: 'N', parapet: 0.35 }), F = side(ID.corner, 'N', h.y0), E = side(ID.corner, 'E', h.y0), L = F.L;
    const WN = { w: 0.92, h: 2.0, y: 4.35, frame: '#d8d2c4', fw: 0.07 };
    F.windows({ us: pairs(4, 0.8, L - 0.8, 1.25), ...WN }); E.windows({ us: [2.2, 8.5, 12, 14.8].map(u => u * E.L / 17.4), ...WN, sill: SAND });
    for (const T of [F, E]) { T.box(-0.02, T.L + 0.02, 4.0, 4.2, 0, 0.1, { color: '#6d3b2e' }); T.box(0, T.L, 6.45, 6.72, 0, 0.05, { color: '#7a4334' }); T.box(-0.55, T.L + (T === F ? 0 : 0.55), 7.15, 7.4, 0, 0.45, { color: CO }); T.box(-0.7, T.L + (T === F ? 0 : 0.7), 7.4, 7.72, -0.35, 0.7, { color: CO }); }
    // rock-faced sandstone below the sill line on Huron
    E.panel(0, E.L, -1.5, 4.0, 0.03, { color: SAND }); rubble(E, 0, E.L, 0, 4.0, ['#96513f', '#8a4938', '#a05c48', '#7f4334', '#6f4238'], { w: 1.15, h: 0.45, out: 0.045, skip: [[4.1, 5.9, 1.4, 3.2]] });
    E.window(5, 1.6, 1.35, 1.4, { frame: '#5a3a30', mull: [3, 3], glass: '#8d9a98', out: 0.05 });
    F.box(0, L, 3.85, 4.0, 0, 0.3, { color: '#c9c5b8' }); F.panel(0, L, 2.5, 3.85, 0.14, { color: '#2d2c30' }); for (let u = 0; u < L; u += 0.35) F.box(u, u + 0.1, 2.5, 3.85, 0, 0.2, { color: '#232226' });
    F.box(0, L, -0.7, 2.5, 0, 0.1, { color: '#8f3233' }); for (let u = 0.35; u < L; u += 0.35) F.panel(u, u + 0.03, -0.3, 2.5, 0.11, { color: '#742627', noSnow: true });
    F.window(L * 0.75, 1.5, 4.0, 0.75, { out: 0.1, frame: '#5e2425', mull: [3, 1] }); F.window(L * 0.17, 1.5, 3.0, 0.75, { out: 0.1, frame: '#5e2425', mull: [2, 1] }); F.door(L * 0.4, { color: '#5e2425', out: 0.1 });
  }
  // ---- Young Building, 503: gold pressed-metal front
  {
    const GD = '#bd8f35', GD2 = '#a87b29', PN = '#4b4240', BR = '#8d4337', h = S.shell(ID.young, { h: 7.9, wall: GD, side: '#5d4a3c', front: 'N', parapet: 0.2 }), F = side(ID.young, 'N', h.y0), W = side(ID.young, 'W', h.y0), L = F.L;
    for (let y = 0.2; y < 7.8; y += 0.3) W.panel(3.9, W.L, y, y + 0.03, 0.015, { color: '#463629' }); W.panel(3.9, W.L, -3, 7.8, 0.01, { color: '#5d4a3c' });
    const disc = (T, u, y, r) => { const p = T.P(u, 0.1); const g = new kit.THREE.CylinderGeometry(r * 0.35, r, 0.16, 10).rotateX(Math.PI / 2 * (T === F ? -1 : 1)); if (T === W) g.rotateY(-Math.PI / 2); b.geometry(g.translate(p[0], h.y0 + y, p[1]), { color: '#dcb35a', noSnow: true }); };
    const face = (T, u0, u1, bays, urns) => {
      T.box(u0, u1, 6.35, 7.95, 0, 0.05, { color: GD }); T.box(u0, u1, 6.2, 6.38, 0, 0.16, { color: GD2 });
      const st = (u1 - u0) / urns; for (let i = 0; i < urns; i++) { const u = u0 + st * (i + 0.72); T.box(u - 0.33, u + 0.33, 6.6, 7.42, 0.04, 0.09, { color: '#84601f' }); T.box(u - 0.22, u + 0.22, 6.72, 7.32, 0.08, 0.13, { color: '#d3a748' }); T._slab([[u - 0.12, 6.86], [u + 0.12, 6.86], [u + 0.18, 7.12], [u - 0.18, 7.12]], 0.1, 0.17, { color: '#6b4b17', noSnow: true }); T.box(u - 0.38, u + 0.38, 7.42, 7.5, 0.04, 0.14, { color: GD2 }); disc(T, u0 + st * (i + 0.22), 7.05, 0.24); }
      for (let u = u0 + 0.1; u < u1; u += 0.24) T.box(u - 0.06, u + 0.06, 7.68, 7.82, 0.04, 0.14, { color: '#8a6322' });
      const bw = (u1 - u0) / bays; for (let i = 0; i <= bays; i++) T.pilaster(Math.min(u1 - 0.22, Math.max(u0 + 0.22, u0 + bw * i)), 0.44, 3.4, 6.35, GD, 0.2);
      for (let i = 0; i < bays; i++) { const a = u0 + bw * i + 0.3, c = u0 + bw * (i + 1) - 0.3; T.panel(a, c, 4.65, 6.2, 0.03, { color: PN, noSnow: true }); if (bays > 1) T.window((a + c) / 2, 4.95, 1.85, 0.95, { frame: '#f0efe9', mull: [3, 1], out: 0.03 }); T.box(a, c, 3.45, 4.62, 0, 0.07, { color: GD2 }); const n = bays > 1 ? 3 : 2; for (let j = 0; j < n; j++) { const p = a + (c - a) * j / n + 0.07, q = a + (c - a) * (j + 1) / n - 0.07; T.panel(p, q, 3.52, 4.55, 0.08, { color: GD, noSnow: true }); for (const f of [0.2, 0.5, 0.8]) { const u = p + (q - p) * f; T.box(u - 0.05, u + 0.05, 3.85, 4.4, 0.07, 0.12, { color: '#8a6322' }); T.box(u - 0.15, u + 0.15, 3.6, 3.82, 0.07, 0.13, { color: '#cfa24a' }); } T.box(p, q, 4.42, 4.5, 0.07, 0.12, { color: '#8a6322' }); } }
      T.box(u0 - 0.3, u1 + (T === F ? 0.6 : 0.1), 7.95, 8.15, 0, 0.35, { color: GD2 }); T.box(u0 - 0.5, u1 + (T === F ? 0.8 : 0.1), 8.15, 8.35, -0.3, 0.75, { color: GD });
      T.awning({ u0: u0 - (T === W ? 0 : 0.1), u1: u1 + (T === F ? 0.95 : 0.1), y: 3.5, drop: 0.62, depth: 0.95, valance: 0.14, color: '#2c7a56' });
    };
    face(F, 0, L, 3, 9);
    // W face runs north to south as seen from Huron: the metal returns only over the first bay
    face(W, 0, 3.9, 1, 2);
    F.box(0, L, -0.7, 3.2, 0, 0.05, { color: BR }); W.panel(0, 3.9, -1, 3.2, 0.05, { color: BR });
    const shop = (T, a, c) => { T.box(a - 0.08, c + 0.08, 0.62, 0.74, 0, 0.16, { color: '#ddd8cb' }); T.panel(a - 0.06, c + 0.06, 0.74, 2.85, 0.07, { color: '#e6e2d6', noSnow: true }); T.panel(a + 0.05, (a + c) / 2 - 0.05, 0.84, 2.75, 0.085, { color: '#46525f', noSnow: true, emit: 0.35 }); T.panel((a + c) / 2 + 0.05, c - 0.05, 0.84, 2.75, 0.085, { color: '#46525f', noSnow: true, emit: 0.35 }); };
    shop(F, 0.7, L * 0.34 - 0.2); shop(F, L * 0.66 + 0.2, L - 0.6); shop(W, 0.6, 3.3); F.storefront({ u0: L * 0.36, u1: L * 0.64, h: 2.9, transom: 0.5, frame: '#e6e2d6', bulk: 0.1, doors: [0.28, 0.72], doorColor: '#d9d5c8', out: 0.06 });
    F.sign({ u: L * 0.5, y: 2.92, w: 4.4, h: 0.5, out: 0.98, text: 'BLACK ICE COMICS', bg: '#14161c', fg: '#8fd3f0', edge: '#14161c' });
  }
  // ---- narrow red tile front
  {
    const h = S.shell(ID.tile, { h: 6.4, wall: '#a5564c', front: 'N', parapet: 0.2 }), F = side(ID.tile, 'N', h.y0), L = F.L;
    joints(F, 0, L, 0.6, 5.2, 0.5, '#8a453d', 0.015); F.box(0, L, 4.9, 6.6, 0, 0.16, { color: '#8b8578' }); F.window(L * 0.5, 5.3, 1.3, 0.8, { out: 0.16, frame: '#5e594f', mull: [1, 1] }); F.window(L * 0.5, 3.0, 1.1, 1.5, { frame: '#5e594f' }); F.door(L * 0.68, { color: '#3a3431' }); F.window(L * 0.24, 0.6, 0.6, 1.6, { mull: [1, 1], frame: '#3a3431' });
  }
  // ---- 1914 brown brick block
  {
    const BR = '#76473b', DK = '#54413a', h = S.shell(ID.brown, { h: 7.2, wall: BR, front: 'N', parapet: 0.3 }), F = side(ID.brown, 'N', h.y0), L = F.L;
    F.parapet([[0, L * 0.1, 8.7], [L * 0.1, L * 0.36, 8.3], [L * 0.36, L * 0.64, 8.65], [L * 0.64, L * 0.9, 8.3], [L * 0.9, L, 8.7]], 7.4, BR); for (const [a, c, y] of [[0, 0.1, 8.7], [0.1, 0.36, 8.3], [0.36, 0.64, 8.65], [0.64, 0.9, 8.3], [0.9, 1, 8.7]]) F.box(L * a, L * c, y, y + 0.1, -0.42, 0.07, { color: '#b9b5ab' });
    F.box(-0.1, L, 6.95, 7.3, 0, 0.32, { color: DK }); for (let i = 0; i < 4; i++) { const u = L * (i + 0.5) / 4; F.window(u, 4.6, 2.2, 1.95, { frame: '#e4e1d8', mull: [3, 2], sill: DK }); F._slab([[u - 0.16, 4.02], [u, 3.84], [u + 0.16, 4.02], [u, 4.2]], 0, 0.05, { color: SAND }); }
    for (let i = 0; i <= 4; i++) F.pilaster(Math.min(L - 0.25, Math.max(0.25, L * i / 4)), 0.4, 3.9, 6.95, '#7f4d40', 0.1); for (const u of [0.75, L - 0.75]) F._slab([[u - 0.2, 7.95], [u, 7.6], [u + 0.2, 7.95], [u, 8.3]], 0, 0.06, { color: SAND }); F.sign({ y: 7.72, w: 1.3, h: 0.5, out: 0.08, text: '1914', bg: '#96513f', fg: '#5a2f25', edge: SAND });
    F.box(0, L, 3.4, 3.85, 0, 0.3, { color: '#8d8a84' }); F.awning({ u0: 0.1, u1: L - 0.1, y: 3.4, drop: 1.05, depth: 1.5, valance: 0.3, color: '#1f7a58' });
    F.storefront({ h: 2.7, transom: 0, bulk: 0.7, bulkColor: '#86503f', frame: '#6d4236', pane: 2.6, doors: [0.3, 0.72] });
  }

  // ================================================================ down by the canal
  // ---- Portage Lake District Library
  {
    const TN = '#ad8a64', PB = '#866660', CP = '#54262a', id = ID.library, ring = kit.footprint(id), D = [0.72, 0.69], h = S.shell(id, { h: 5.1, wall: TN, front: D, parapet: 0.25 }), y0 = h.y0;
    b.walls(kit.offsetRing(ring, 0.05), y0 - 1.6, y0 + 3.15, { color: PB }); b.walls(kit.offsetRing(ring, 0.1), y0 + 5.15, y0 + 5.42, { color: CP }); b.cap(kit.offsetRing(ring, 0.1), y0 + 5.42, { color: CP, holes: [kit.offsetRing(ring, -0.4).reverse()] });
    b.walls(kit.offsetRing(ring, 0.08), y0 + 3.1, y0 + 3.25, { color: '#c0a07c' });
    const F = side(id, D, y0), L = F.L, a = 0.4, c = 5.4;
    // entrance tower with the recessed doors
    for (const [p, q] of [[a, a + 0.8], [c - 0.8, c]]) { F.box(p, q, -1, 6.1, -0.5, 0.7, { color: PB }); F.box(p - 0.03, q + 0.03, -1, 0.75, 0, 0.75, { color: '#c9bba4' }); } F.box(a + 0.8, c - 0.8, 2.7, 3.1, 0, 0.6, { color: '#c9bba4' }); F.box(a + 0.8, c - 0.8, 3.1, 6.1, -0.5, 0.6, { color: TN }); back(F, a, c, 5, 6.1, -0.5, { color: TN }); block(F, a - 0.12, c + 0.12, 6.1, 6.35, -0.6, 0.85, { color: CP });
    F.panel(a + 0.8, c - 0.8, -0.3, 2.7, 0.07, { color: '#3a3436', noSnow: true }); F.door((a + c) / 2, { w: 0.95, h: 2.2, double: true, color: '#8b8d8e', out: 0.06 });
    const T = shift(F, 0.6); T.sign({ u: (a + c) / 2, y: 4.35, w: 2.3, h: 0.72, out: 0.1, text: 'PORTAGE LAKE\nDISTRICT', bg: '#2b3a78', fg: '#f3efe2' }); T.sign({ u: (a + c) / 2, y: 3.6, w: 3.0, h: 0.66, out: 0.16, text: 'LIBRARY', bg: '#17181c', fg: '#e2c987', border: '#e2c987', font: 'Georgia, serif' });
    for (const u of [7.3, 8.95, 10.6]) { F.window(u, 1.15, 1.05, 1.65, { frame: '#cfc9b6', mull: [1, 1], out: 0.05 }); F.box(u - 0.6, u + 0.6, 2.88, 3.12, 0, 0.09, { color: '#96574a' }); }
    const s = side(id, 'S', y0), n = 8; for (let i = 0; i <= n; i++) { const u = Math.min(s.L - 0.4, Math.max(0.4, s.L * i / n)); s.box(u - 0.4, u + 0.4, -1.4, 5.75, -0.4, 0.22, { color: PB }); s.box(u - 0.45, u + 0.45, 5.75, 5.95, -0.45, 0.28, { color: CP }); }
    for (const i of [1, 3, 4, 6]) s.window(s.L * (i + 0.5) / n, 1.0, 2.0, 1.7, { frame: '#cfc9b6', mull: [2, 1], out: 0.05 });
    const w = side(id, 'N', y0); for (let u = 2.5; u < w.L - 1; u += 3.2) w.window(u, 0.8, 2.1, 2.2, { frame: '#cfc9b6', mull: [2, 1], out: 0.05, emit: 0.3 });
  }
  // ---- former Mineral Range depot
  {
    const ST = '#8a5146', h = S.shell(ID.depot, { h: 4.0, wall: ST, front: 'S', parapet: 0 }), y0 = h.y0, F = side(ID.depot, 'S', y0), N = side(ID.depot, 'N', y0), L = F.L, dp = Math.abs((N.A[0] - F.A[0]) * F.n[0] + (N.A[1] - F.A[1]) * F.n[1]);
    for (const T of [F, N, side(ID.depot, 'E', y0), side(ID.depot, 'W', y0)]) { T.box(0, T.L, -1.2, 0.8, 0, 0.12, { color: '#7f4335' }); joints(T, 0, T.L, 1.2, 3.9, 0.45, '#7f4335', 0.015); const n = Math.round(T.L / 3.4); for (let i = 0; i < n; i++) { const u = T.L * (i + 0.5) / n; if (T.L > 20 && (i === 3 || i === n - 4)) T.door(u, { w: 0.95, double: true, color: '#4d2c26' }); else T.window(u, 1.05, 1.25, 1.95, { frame: '#e3d9c4', lintel: SANDL, out: 0.02 }); } for (let i = 0; i <= n; i++) { const u = Math.min(T.L - 0.15, Math.max(0.15, T.L * i / n)); T._slab([[u - 0.07, 2.4], [u + 0.07, 2.4], [u + 0.07, 2.62], [u - 0.07, 2.62]], 0, 0.5, { color: '#4d2c26' }); T.box(u - 0.07, u + 0.07, 3.55, 3.75, 0, 1.5, { color: '#4d2c26' }); Q(T._v(u, 2.5, 0.45), T._v(u, 2.7, 0.45), T._v(u, 3.65, 1.4), T._v(u, 3.45, 1.4), [T.t[0], 0, T.t[1]], { color: '#4d2c26', noSnow: true }); Q(T._v(u, 2.5, 0.45), T._v(u, 2.7, 0.45), T._v(u, 3.65, 1.4), T._v(u, 3.45, 1.4), [-T.t[0], 0, -T.t[1]], { color: '#4d2c26', noSnow: true }); } }
    const o = 1.9; hip(F, -o, L + o, -dp - o, o, 3.75, 8.6, { color: '#73777b' }); slab(F, -o, L + o, -dp - o, o, 3.74, { color: '#b9a98e', down: true, noSnow: true });
    const m = L * 0.42, q = -dp / 2; block(F, m - 1.3, m + 1.3, 7.2, 9.7, q - 1.3, q + 1.3, { color: '#8c867a' }); for (const s of [-1, 0, 1]) F.panel(m + s * 0.8 - 0.3, m + s * 0.8 + 0.3, 8.85, 9.5, q + 1.32, { color: '#3b444d', noSnow: true }); hip(F, m - 1.8, m + 1.8, q - 1.8, q + 1.8, 9.7, 10.8, { color: '#73777b' }); slab(F, m - 1.8, m + 1.8, q - 1.8, q + 1.8, 9.69, { color: '#8c867a', down: true, noSnow: true });
    F.sign({ u: L * 0.5, y: 3.1, w: 3.2, h: 0.5, out: 0.14, text: 'U.P. KIDS', bg: '#f1eee4', fg: '#2d5f8c' });
  }
  return S.finish('shelden-mid');
}
