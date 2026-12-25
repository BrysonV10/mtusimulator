// Shelden Avenue, 500-600 blocks east of Huron St, from Montezuma Ave down to Lakeshore Dr. Reference photos were opened
// and compared; they stay in data/raw/photos/shelden-east (SOURCES.md there), never shipped.
//
// From photos:
//  225175331  Douglass House, 517 Shelden (1899-1900): orange-tan brick, two corner towers with belvederes and cupolas on
//             the Shelden front, 7-arch cream loggia over cream shopfronts, arched dining-room windows and columned
//             portico on Isle Royale St. The Montezuma (south) face had no close photo: storey lines carried round, inferred.
//  235892675 + 235892651  Shelden-Dee block, 512-524 Shelden (1899-1900): smooth red sandstone, paired windows between
//             pilasters, balconies on the end pavilions, prism-glass transoms, deep green-black copper cornice.
//  235892645  The Library, 62 Isle Royale: brown brick, curved Dutch gable, metal-roofed oriel, oval window (partial views).
//  235892671  The Library's stucco addition, north side: window wall to the canal (distant view).
//  235892668  The Vault Hotel, 600 Shelden (Houghton National Bank, 1887-89).
//  235892625  606 Shelden, Four Seasons Tea Room (Kroll block, "1897").
//  235892674  608 Shelden, 1959 one-storey office: only its stone west edge shows in photos, the rest is inferred.
//  235892633  610-614 Shelden: red brick, 2 + 1 + 2 arched windows, corbelled cornice, black awnings (oblique views).
//  130208506  Houghton City Center, 616 Shelden (Masonic Temple, 1910).
//  130208514  Houghton Club, 100 Portage St (1910). Its portico is white in the archive photo and assumed so today.
//  225175333  609 Shelden: low brick office with a big west window wall (1970s-80s photos); street front inferred.
//  226094666  James Dee / Gazette building, 65 Isle Royale (1899): sandstone, three great arches (archive + canal view).
//  211221183  Michigan Tech Lakeshore Center (west and north faces from photos; south and east inferred).
//  211926580  sloping red roof on posts behind the City Center (canal view taken before the 2023 deck demolition).
// Inferred: 225175332 and 257541572, public parking on the slope: low decks with the city's brick parapet.
// The Lode marquee stands just west of the Shelden-Dee block, outside this module.
import { makeStreet } from './storefront.js';

export const meta = {
  id: 'shelden-east', name: 'Shelden Avenue, 500-600 blocks',
  replaces: ['225175331', '235892675', '235892651', '235892645', '235892671', '235892668', '235892625', '235892674', '235892633',
    '130208506', '130208514', '225175333', '226094666', '211221183', '211926580', '225175332', '257541572'],
};

const GLASS = '#3b4552', CREAM = '#e6ddc8', DARK = '#2b2a2c';

export function build(kit) {
  const S = makeStreet(kit, { atlas: 2048 }), { b, Q } = S;
  const rect = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];

  // ---- helpers. Every building has one datum D (absolute y); all its fronts measure y from it.
  const face = (ring, dir, D) => { const f = S.front(ring, dir); f.y0 = D; return f; };
  function shell(ring, D, h, o) { const f = S.front(ring, o.front ?? 'S'); return S.shell(ring, { ...o, h: D + h - f.y0 }); }
  // windows that the sloping ground would bury are shortened or dropped
  function wins(F, us, y, w, h, o = {}) {
    for (const u of us) {
      const g = F.ground(u) + 0.35, y0 = Math.max(y, g);
      if (y + h - y0 < Math.max(0.7, (o.arch ?? 0) + 0.5)) continue;
      F.window(u, y0, w, y + h - y0, o);
    }
  }
  const spread = (n, a, c) => Array.from({ length: n }, (_, i) => a + (c - a) * (i + 0.5) / n);
  const pairs = (cs, d) => cs.flatMap(c => [c - d, c + d]);
  // horizontal joints of ashlar
  function courses(F, u0, u1, y0, y1, step, color, out = 0.02) { for (let y = y0; y < y1; y += step) F.panel(u0, u1, y, y + 0.05, out, { color, noSnow: true }); }
  // rock-faced ashlar: staggered blocks in slightly different shades, joints left as the wall behind
  function rough(F, u0, u1, y0, y1, cols, out = 0.02, bw = 1.2, bh = 0.52) {
    for (let y = y0, j = 0; y < y1 - 0.1; y += bh, j++) for (let u = u0 - (j % 2) * bw / 2, i = 0; u < u1 - 0.05; u += bw, i++) {
      const a = Math.max(u, u0) + 0.02, c = Math.min(u + bw, u1) - 0.02;
      if (c - a > 0.08) F.panel(a, c, y + 0.02, Math.min(y + bh, y1) - 0.02, out, { color: cols[(i * 7 + j * 5 + (i * j) % 3) % cols.length], noSnow: true });
    }
  }
  // shopfront whose sill follows the pavement while its head stays level
  function shop(F, u0, u1, { top, transom = 0.6, transomColor, sub = 0, doors = [], frame = DARK, bulk = frame, glass = '#46525f', pane = 1.8, out = 0.04, doorColor = frame, sill = 0.5, double = false }) {
    const gs = [u0, (u0 + u1) / 2, u1].map(u => F.ground(u)), hi = Math.max(...gs), lo = Math.min(...gs) - 0.4;
    const nk = { noSnow: true }, head = top - transom, dw = double ? 1.15 : 0.62;
    F.panel(u0, u1, lo, top, out, { color: frame, ...nk });
    F.panel(u0 + 0.06, u1 - 0.06, lo, hi + sill, out + 0.015, { color: bulk, ...nk });
    const n = Math.max(1, Math.round((u1 - u0) / pane));
    for (let i = 0; i < n; i++) {
      const a = u0 + (u1 - u0) * i / n + 0.06, c = u0 + (u1 - u0) * (i + 1) / n - 0.06;
      let segs = [[a, c]];
      for (const d of doors) segs = segs.flatMap(([p, q]) => q < d - dw || p > d + dw ? [[p, q]] : [[p, d - dw - 0.05], [d + dw + 0.05, q]]);
      for (const [p, q] of segs) if (q - p > 0.2) F.panel(p, q, hi + sill + 0.05, head - 0.08, out + 0.03, { color: glass, emit: 0.32, ...nk });
      if (transom) {
        F.panel(a, c, head, top - 0.08, out + 0.03, { color: transomColor ?? glass, emit: transomColor ? 0.05 : 0.3, ...nk });
        for (let k = 1; k < sub; k++) { const y = head + (top - 0.08 - head) * k / sub; F.panel(a, c, y - 0.015, y + 0.015, out + 0.045, { color: frame, ...nk }); }
      }
    }
    for (const d of doors) F.door(d, { y: F.ground(d), h: Math.min(2.3, head - F.ground(d) - 0.1), color: doorColor, out: out + 0.03, double, glass });
  }
  // cloth dome over a door
  function dome(F, u, y, w, h, d, color) {
    const N = 8, M = 4, p = (i, j) => { const t = Math.PI * i / N, f = Math.PI / 2 * j / M; return F._v(u - Math.cos(t) * Math.cos(f) * w / 2, y + Math.sin(f) * h, 0.05 + Math.sin(t) * Math.cos(f) * d); };
    for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) {
      const t = Math.PI * (i + 0.5) / N, n = [-F.t[0] * Math.cos(t) + F.n[0] * Math.sin(t), 0.5, -F.t[1] * Math.cos(t) + F.n[1] * Math.sin(t)], q = [p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1)];
      Q(...q, n, { color }); Q(...q, n.map(v => -v), { color, noSnow: true });
    }
  }
  const col = (F, u, y0, y1, r, out, color, seg = 8) => { const p = F.P(u, out); b.cylinder({ x: p[0], z: p[1], y: F.y0 + y0, h: y1 - y0, r, rTop: r * 0.86, seg, color }); };
  const disc = (F, u, y, r, out, color, ry = r) => { const c = F._v(u, y, out), pt = i => F._v(u + Math.cos(i * Math.PI / 5) * r, y + Math.sin(i * Math.PI / 5) * ry, out); for (let i = 0; i < 10; i++) Q(c, pt(i), pt(i + 1), pt(i + 1), [F.n[0], 0, F.n[1]], { color, noSnow: true }); };
  const vertical = (text, fg, font, edge) => (c, W, H) => { if (edge) { c.strokeStyle = edge; c.lineWidth = W * 0.05; c.strokeRect(W * 0.06, W * 0.06, W * 0.88, H - W * 0.12); } const n = text.length, st = H * 0.94 / n; c.fillStyle = fg; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `700 ${Math.min(st * 0.98, W * 0.8)}px ${font ?? 'Georgia, serif'}`; [...text].forEach((ch, i) => c.fillText(ch, W / 2, H * 0.03 + st * (i + 0.55))); };
  // board standing across a building corner, seen from both streets
  function cornerSign(x, z, nx, nz, D, y0, h, w, o) {
    const l = Math.hypot(nx, nz), n = [nx / l, nz / l], t = [n[1], -n[0]], tmp = S.front(rect(0, 0, 1, 1), 'S'), F = Object.create(Object.getPrototypeOf(tmp));
    Object.assign(F, { A: [x - t[0] * w / 2, z - t[1] * w / 2], B: [x + t[0] * w / 2, z + t[1] * w / 2], n, t, L: w, y0: D });
    F.sign({ y: y0, w, h, out: 0.2, ...o });
  }

  // ================================================================ Douglass House
  {
    const ring = kit.footprint('225175331'), D = -12.3, BR = '#a26c50', TR = CREAM;
    shell(ring, D, 15.2, { front: 'N', wall: BR, side: BR, parapet: 0.9, roof: '#5d5f63', tag: '225175331' });
    const N = face(ring, 'N', D), E = face(ring, 'E', D), So = face(ring, 'S', D), Ct = face(ring, 'W', D);
    const W1 = face(rect(-1505.2, -299.4, -1490, -276.6), 'W', D), W2 = face(rect(-1516.1, -249.9, -1490, -240), 'W', D);
    const T = 6.4, L = N.L, wo = { frame: '#a3937c', fw: 0.07, sill: TR, mull: [1, 2] };
    // string courses and cornice all the way round (E face: the later southern part steps in)
    for (const [F, u0, u1] of [[N, T + 0.1, L - T - 0.1], [E, 0, E.L - T - 0.1], [So, 0, So.L], [W2, 0, W2.L]]) { // the cornice stops against the towers
      F.band(8.55, 0.22, TR, 0.1, u0, u1); F.band(11.95, 0.2, TR, 0.08, u0, u1); F.cornice({ u0, u1, y: 14.35, h: 0.75, depth: 0.45, color: TR, dentils: 0.55 }); F.band(15.95, 0.2, '#cdb9a0', 0.1, u0, u1);
    }
    for (const [F, u0, u1] of [[N, T + 2, L - T - 1], [E, 2, E.L - T - 1]]) for (let u = u0; u < u1; u += 5.2) F.box(u - 0.45, u + 0.45, 15.2, 16.32, -0.35, 0.12, { color: BR });

    // Shelden front: seven bays between the towers, roundels between the top windows
    const c7 = spread(7, T + 0.2, L - T - 0.2);
    wins(N, c7, 9.35, 1.15, 1.95, wo); wins(N, c7, 12.35, 1.15, 1.75, wo);
    for (let i = 0; i <= 7; i++) disc(N, T + 0.2 + (L - 2 * T - 0.4) * i / 7, 13.95, 0.2, 0.05, TR);
    // loggia: bracketed box with seven arches, columns, lattice apron and cresting
    const l0 = T - 0.35, l1 = L - T + 0.35, O = 1.25;
    N.box(l0, l1, 4.75, 8.5, 0, O, { color: TR });
    N.box(l0 - 0.15, l1 + 0.15, 4.6, 4.85, 0, O + 0.15, { color: '#d8cdb5' }); N.box(l0 - 0.1, l1 + 0.1, 5.7, 5.88, 0, O + 0.12, { color: '#f0e9d8' });
    N.box(l0 - 0.2, l1 + 0.2, 8.45, 8.75, 0, O + 0.25, { color: '#f0e9d8' }); N.box(l0 - 0.35, l1 + 0.35, 8.75, 8.95, 0, O + 0.45, { color: TR });
    for (let u = l0 + 0.1; u < l1; u += 0.55) N.box(u, u + 0.22, 8.95, 9.17, O + 0.2, O + 0.42, { color: TR });
    N.panel(l0 + 0.1, l1 - 0.1, 4.95, 5.62, O + 0.02, { color: '#b9ad97', noSnow: true });
    for (let u = l0 + 0.35; u < l1 - 0.2; u += 0.62) disc(N, u, 5.28, 0.25, O + 0.04, '#eee6d3');
    const la = spread(7, l0 + 0.25, l1 - 0.25), lw = la[1] - la[0];
    for (const u of la) N.window(u, 5.95, 1.72, 2.35, { arch: 0.86, out: O, frame: '#f0e9d8', mull: [2, 2], glass: '#36404d' });
    for (let i = 0; i <= 7; i++) col(N, la[0] - lw / 2 + lw * i, 5.88, 8.4, 0.17, O + 0.14, '#f3ecdc');
    for (const [u, s] of [[l0, -1], [l1, 1]]) Q(N._v(u + s * 0.03, 6, 0.25), N._v(u + s * 0.03, 6, 1.05), N._v(u + s * 0.03, 8, 1.05), N._v(u + s * 0.03, 8, 0.25), [N.t[0] * s, 0, N.t[1] * s], { color: GLASS, noSnow: true, emit: 0.12 });

    // Isle Royale St: arched dining-room windows, portico, bay window, then the plainer 1902 end
    const e = (m) => E.L - m;                                   // metres from the Shelden corner
    const sP = [[8, 1], [11.4, 2], [15, 1], [18.4, 2], [22, 1], [25.4, 2], [29, 1], [32.2, 2]], sQ = [[37, 1], [40.6, 2], [44.6, 2], [48.6, 1], [52.2, 2], [56, 2]];
    const us = [...sP, ...sQ].flatMap(([m, n]) => n === 1 ? [e(m)] : [e(m) - 0.75, e(m) + 0.75]);
    wins(E, us, 9.35, 1.05, 1.95, wo); wins(E, us, 12.35, 1.05, 1.75, wo);
    E.pilaster(e(34.7), 0.5, -1, 15.9, BR, 0.12);
    wins(E, [9.2, 12.8, 16.4, 20, 27.4].map(e), 5.2, 2.05, 2.75, { arch: 1.0, hood: '#c98a5f', frame: TR, sill: TR, mull: [3, 2] });
    wins(E, [9.2, 12.8, 16.4, 20].map(e), 2.35, 1.1, 1.1, { frame: '#d9d2c2', sill: TR, lintel: TR, mull: [1, 1] });
    { // portico: paired columns, entablature, arched light with two seated lions
      const u = e(23.7), g = E.ground(u);
      E.box(u - 2.2, u + 2.2, g - 1, g + 0.35, 0, 2.0, { color: '#b9b2a6' }); E.box(u - 1.6, u + 1.6, g - 1, g + 0.17, 0, 2.5, { color: '#b9b2a6' });
      for (const s of [-1.85, -1.25, 1.25, 1.85]) col(E, u + s, g + 0.35, 6.3, 0.2, 1.4, '#f0e9d8', 10);
      E.panel(u - 1.0, u + 1.0, g + 0.35, 6.2, 0.05, { color: TR, noSnow: true });
      E.door(u, { y: g + 0.35, w: 0.85, h: 2.3, color: '#4a3226', double: true, out: 0.06 });
      E.box(u - 2.25, u + 2.25, 6.3, 6.6, 0, 1.75, { color: '#f0e9d8' }); E.box(u - 2.4, u + 2.4, 6.6, 6.9, 0, 1.95, { color: TR });
      E.window(u, 6.95, 1.9, 1.15, { arch: 0.95, frame: TR, mull: [1, 1], glass: '#5a6f6a' });
      for (const s of [-1, 1]) { E.box(u + s * 1.55 - 0.28, u + s * 1.55 + 0.28, 6.9, 7.7, 0.5, 1.5, { color: TR }); E.box(u + s * 1.4 - 0.2, u + s * 1.4 + 0.2, 7.6, 8.15, 1.0, 1.6, { color: TR }); }
    }
    { const u = e(31.4), g = Math.max(5.6, E.ground(u) + 0.7); E.box(u - 1.3, u + 1.3, g - 0.4, g + 2.5, 0, 0.7, { color: TR }); E.windows({ us: [u - 0.75, u, u + 0.75], y: g, w: 0.58, h: 1.9, out: 0.7, frame: TR, mull: [1, 2] }); E.box(u - 1.5, u + 1.5, g + 2.5, g + 2.75, 0, 0.9, { color: TR }); }

    // Montezuma face (inferred), light court and west walls
    const sU = spread(13, 0.6, So.L - 0.6); wins(So, sU, 9.35, 1.05, 1.95, wo); wins(So, sU, 12.35, 1.05, 1.75, wo); wins(So, sU, 5.6, 1.05, 2.0, wo);
    { const u = So.L * 0.5, g = So.ground(u); So.box(u - 1.5, u + 1.5, 8.2, 8.5, 0, 1.3, { color: TR }); So.door(u, { y: g, w: 0.85, h: Math.min(2.2, 8.0 - g), double: true, color: '#4a3226' }); }
    for (const F of [Ct, W1, W2]) { const k = spread(Math.round(F.L / 3.4), 0.4, F.L - 0.4); wins(F, k, 9.35, 1.05, 1.95, wo); wins(F, k, 12.35, 1.05, 1.75, wo); }

    // towers
    for (const [cx, cz, side] of [[-1475.25 - 3.2, -299.7 + 3.2, 'E'], [-1505.25 + 3.2, -299.4 + 3.2, 'W']]) {
      const H = 3.45, R = rect(cx - H, cz - H, cx + H, cz + H);
      b.prism(R, D - 3.5, D + 16.1, { color: BR });
      for (const d of ['N', side]) {
        const F = face(R, d, D), u = F.L / 2;
        F.window(u, 5.5, 1.75, 1.9, { frame: '#d9d2c2', sill: TR, mull: [2, 2] });
        F.panel(u - 1.0, u + 1.0, 7.55, 8.1, 0.05, { color: '#33513f', noSnow: true });
        F.band(4.55, 0.25, TR, 0.12); F.band(8.55, 0.22, TR, 0.1);
        F.box(u - 0.95, u + 0.95, 9.0, 11.55, 0, 0.12, { color: TR }); F.window(u, 9.35, 1.2, 1.9, { frame: '#d9d2c2', out: 0.12 });
        F.box(u - 1.2, u + 1.2, 11.85, 12.15, 0, 0.25, { color: TR }); F.box(u - 1.0, u + 1.0, 12.15, 14.1, 0, 0.12, { color: TR }); F.window(u, 12.35, 1.2, 1.7, { frame: '#d9d2c2', out: 0.12 });
        for (const s of [-1, 1]) F.box(u + s * 0.9 - 0.14, u + s * 0.9 + 0.14, 12.15, 14.0, 0.1, 0.26, { color: '#f0e9d8' });
        F.box(u - 1.3, u + 1.3, 14.05, 14.35, 0, 0.36, { color: TR });
        F.window(u, 14.35, 1.9, 0.98, { arch: 0.95, frame: TR, fw: 0.2, glass: '#c8b99b', mull: [1, 1], emit: 0 }); disc(F, u, 14.72, 0.3, 0.09, '#f3ecdc');
        F.band(9.0 - 0.45, 0.2, TR, 0.1);
      }
      const bx = (h, y0, y1, color) => b.box({ x: cx, z: cz, w: 2 * h, d: 2 * h, y: D + y0, h: y1 - y0, color });
      bx(H + 0.18, 15.55, 15.9, TR); bx(H, 15.9, 16.5, BR); bx(H - 0.75, 16.5, 18.7, '#4a4f55');
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box({ x: cx + sx * (H - 0.65), z: cz + sz * (H - 0.65), w: 1.3, d: 1.3, y: D + 16.5, h: 2.2, color: BR });
      for (const d of ['N', 'E', 'S', 'W']) {
        const F = face(R, d, D);
        for (const k of [-2.0, -0.68, 0.68, 2.0]) col(F, H + k, 16.5, 18.3, 0.17, -0.25, '#f3ecdc');
        F.box(1.3, F.L - 1.3, 16.45, 16.65, -0.6, 0.08, { color: TR }); F.box(1.3, F.L - 1.3, 18.2, 18.7, -0.7, 0.02, { color: TR });
      }
      bx(H + 0.2, 18.7, 19.05, TR); bx(H + 0.5, 19.05, 19.4, '#efe7d5');
      const cyl = (x, z, r, rTop, y, h, color, seg = 8) => b.cylinder({ x, z, r, rTop, y: D + y, h, seg, color });
      const CU = '#b87f5e';
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        const x = cx + sx * 2.75, z = cz + sz * 2.75;
        cyl(x, z, 0.62, 0.62, 19.4, 0.3, TR); cyl(x, z, 0.45, 0.45, 19.7, 0.75, '#efe7d5'); cyl(x, z, 0.68, 0.68, 20.45, 0.18, TR); cyl(x, z, 0.55, 0.48, 20.63, 0.25, CU); cyl(x, z, 0.48, 0.22, 20.88, 0.25, CU); cyl(x, z, 0.1, 0.05, 21.13, 0.35, CU, 5);
      }
      bx(2.25, 19.4, 20.2, TR); bx(1.95, 20.2, 20.9, '#efe7d5'); cyl(cx, cz, 1.85, 1.85, 20.9, 0.3, TR, 12);
      cyl(cx, cz, 1.0, 1.0, 21.2, 2.1, '#efe7d5', 8);
      for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, c = Math.cos(a), s = Math.sin(a), a2 = a + Math.PI / 8; cyl(cx + c * 1.42, cz + s * 1.42, 0.17, 0.15, 21.2, 2.1, '#f6f0e2', 6); b.box({ x: cx + Math.cos(a2) * 0.93, z: cz + Math.sin(a2) * 0.93, w: 0.06, d: 0.42, h: 0.75, y: D + 22.1, rotY: -a2, color: '#4a4f55', noSnow: true }); }
      cyl(cx, cz, 1.72, 1.72, 23.3, 0.3, TR, 12); cyl(cx, cz, 1.9, 1.9, 23.6, 0.16, '#efe7d5', 12);
      let r = 1.45, y = 23.76; for (const [r2, h] of [[1.32, 0.45], [1.02, 0.45], [0.55, 0.35], [0.16, 0.15]]) { cyl(cx, cz, r, r2, y, h, CU, 12); r = r2; y += h; }
      cyl(cx, cz, 0.16, 0.12, y, 0.45, TR, 6); cyl(cx, cz, 0.2, 0.04, y + 0.45, 0.35, TR, 6);
      S.colliders.push({ ring: R, bottom: D - 3.5, top: D + 19.4 });
    }

    // cream shopfront wrapping the Shelden corner
    const sr = rect(-1505.6, -300.15, -1474.75, -293.6), sN = face(sr, 'N', D), sE = face(sr, 'E', D), SL = sN.L;
    b.prism(sr, D - 3.5, D + 4.5, { color: CREAM });
    sN.box(-0.1, SL + 0.1, 4.35, 4.6, 0, 0.2, { color: '#efe7d5' }); sE.box(0, sE.L + 0.1, 4.35, 4.6, 0, 0.2, { color: '#efe7d5' });
    for (let u = 1.4; u < SL; u += 2.25) sN.box(u - 0.06, u + 0.06, 3.15, 4.35, 0, 0.07, { color: '#f0e9d8' });
    const seg = [[0.4, 6.2, [4.9]], [6.7, 12.4, []], [12.9, 18, [13.8]], [18.4, 23.4, []], [23.8, SL - 0.4, [24.8]]];
    for (const [a, c, doors] of seg) shop(sN, a, c, { top: 3.05, transom: 0, doors, frame: '#d9cfb8', bulk: CREAM, glass: '#3f4a55', pane: 1.7, doorColor: '#efe7d5' });
    shop(sE, 1.0, sE.L - 0.4, { top: 2.9, transom: 0, frame: '#d9cfb8', bulk: CREAM, pane: 2.4 });
    for (const u of [4.9, 13.8, 24.8]) dome(sN, u, 2.65, 2.3, 1.1, 1.1, '#5d1f2b');
    sE.sign({ u: sE.L - 3, y: 3.05, w: 4.6, h: 1.2, out: 0.1, bg: '#17181b', fg: '#f4f1e8', font: 'Georgia, serif', text: 'DOUGLASS HOUSE SALOON\nTHE MIRROR BARBER SHOP\nDOUGLASS HOUSE APARTMENTS' });
    sN.sign({ u: 16.95, y: 3.3, w: 3.0, h: 0.6, out: 0.1, bg: '#efe7d5', edge: '#d9cfb8', fg: '#4a3a30', font: 'Georgia, serif', text: 'DOUGLASS HOUSE' });
    sN.sign({ u: 21, y: 3.3, w: 3.0, h: 0.6, out: 0.1, bg: '#2a1c1a', fg: '#ead9b0', font: 'Georgia, serif', text: 'SALOON' });
    cornerSign(-1475.0, -299.95, 1, -1, D, 6.2, 8.2, 0.95, { bg: '#16181c', draw: vertical('DOUGLASS HOUSE', '#f4f1e8', null, '#d8d4ca') });
  }

  // ================================================================ Shelden-Dee block
  {
    const ring = [[-1506.1, -317.1], [-1475.8, -317.1], [-1475.8, -337.6], [-1491.2, -337.7], [-1491.3, -348.8], [-1506.1, -348.7]];
    const D = -13.6, ST = '#a35a49', LT = '#b06a57', DK = '#34403c';
    shell(ring, D, 13.2, { wall: ST, side: ST, parapet: 0.3, roof: '#55585c', tag: '235892651' });
    const F = face(ring, 'S', D), E = face(rect(-1506.1, -337.6, -1475.8, -317.1), 'E', D), N = face(ring, 'N', D), L = F.L, P = 6.2;
    const wo = { frame: '#3c3431', sill: LT, mull: [1, 2] };
    courses(E, 0, E.L, -3, 5, 0.75, '#8d4a3b');
    // floors 2 and 3: end pavilions with a pair each, five pairs between pilasters
    const bays = spread(5, P, L - P), bw = bays[1] - bays[0];
    for (const [y, h] of [[5.75, 2.1], [9.15, 2.05]]) { wins(F, pairs([P / 2, L - P / 2], 0.95), y, 1.3, h, wo); wins(F, pairs(bays, 0.78), y, 1.2, h, wo); }
    for (let i = 0; i <= 5; i++) { const u = P + bw * i; F.box(u - 0.27, u + 0.27, 5.5, 11.2, 0, 0.16, { color: LT }); F.box(u - 0.36, u + 0.36, 11.2, 11.5, 0, 0.24, { color: LT }); }
    for (const G of [F, E]) { G.band(8.35, 0.2, LT, 0.12); G.band(11.5, 0.18, LT, 0.12); for (let u = 0.6; u < G.L; u += 1.2) disc(G, u, 11.95, 0.17, 0.04, '#8d4a3b'); }
    for (const u of [P / 2, L - P / 2]) {              // balconies
      F.box(u - 2.0, u + 2.0, 8.7, 8.95, 0, 1.0, { color: LT }); F.box(u - 2.0, u + 2.0, 9.6, 9.75, 0.82, 1.0, { color: LT });
      for (let k = -1.95; k <= 1.96; k += 0.39) F.box(u + k - 0.05, u + k + 0.05, 8.95, 9.6, 0.86, 0.96, { color: LT });
      for (const s of [-1.98, 1.98]) F.box(u + s - 0.05, u + s + 0.05, 8.95, 9.75, 0, 1.0, { color: LT });
      for (const s of [-1.5, 0, 1.5]) { F.box(u + s - 0.18, u + s + 0.18, 8.3, 8.7, 0, 0.8, { color: LT }); F.box(u + s - 0.18, u + s + 0.18, 7.85, 8.3, 0, 0.4, { color: LT }); }
    }
    const eb = spread(3, 4.6, E.L - 3.6), ew = eb[1] - eb[0];
    for (const [y, h] of [[5.75, 2.1], [9.15, 2.05]]) { wins(E, [2.3, E.L - 1.7], y, 1.2, h, wo); wins(E, pairs(eb, 0.85), y, 1.25, h, wo); }
    for (let i = 0; i <= 3; i++) E.box(eb[0] - ew / 2 + ew * i - 0.25, eb[0] - ew / 2 + ew * i + 0.25, 8.6, 11.3, 0, 0.14, { color: LT });
    E.box(4.4, E.L - 3.4, 5.25, 5.45, 0, 0.2, { color: '#8d4a3b' });
    wins(E, [7, 10.2, 13.4, 16.4, 19], 2.9, 1.05, 1.0, { ...wo, mull: [1, 1] }); wins(E, [9.5, 12.5, 15.5, 18.8], -0.6, 1.1, 1.6, wo);
    const nU = spread(5, 0.5, N.L - 0.5); for (const y of [-2.6, 1.6, 5.75, 9.15]) wins(N, nU, y, 1.1, 1.7, wo);
    // copper cornice with antefixes
    const cor = (G, a, c) => { G.box(a, c, 12.3, 12.65, 0, 0.3, { color: DK }); G.box(a, c, 12.65, 13.05, 0, 0.75, { color: DK }); G.box(a, c, 13.05, 13.4, 0, 1.25, { color: '#2c3532' }); G.box(a, c, 13.4, 13.5, 0, 1.3, { color: '#4f7a68' }); for (let u = a + 0.4; u < c; u += 2.4) G.box(u - 0.13, u + 0.13, 13.5, 14.0, 1.0, 1.18, { color: '#4f7a68' }); };
    cor(F, 0, L + 1.25); cor(E, -1.25, E.L);
    // street level: dark metal shopfronts under prism glass, two carved round-arched doorways
    const d0 = bays[0] - 0.4, d1 = bays[4] + 0.4, so = { top: 4.75, transom: 1.75, sub: 6, transomColor: '#a9aaa2', frame: '#2f3331', bulk: '#3a3f3c', pane: 1.5 };
    shop(F, 0.35, d0 - 1.3, { ...so, doors: [d0 - 2.2] }); shop(F, d0 + 1.3, L / 2 - 0.15, { ...so, doors: [d0 + 5] }); shop(F, L / 2 + 0.15, d1 - 1.3, { ...so, doors: [L / 2 + 1.6] });
    shop(F, d1 + 1.3, L, { ...so, doors: [d1 + 3.0] }); shop(E, 0, 3.9, so);
    for (const [G, a, c] of [[F, 0, d0 - 1.2], [F, d0 + 1.2, d1 - 1.2], [F, d1 + 1.2, L + 0.3], [E, -0.3, 4.1]]) G.box(a, c, 4.75, 5.1, 0, 0.32, { color: DK });
    for (const u of [d0, d1]) {
      const g = F.ground(u); F.box(u - 1.25, u + 1.25, g - 0.5, 4.6, 0, 0.18, { color: LT });
      F.window(u, 3.3, 1.5, 1.35, { arch: 0.75, frame: '#8d4a3b', fw: 0.28, out: 0.18, mull: [3, 1] }); F.door(u, { y: g, w: 1.2, h: Math.min(2.8, 3.1 - g), color: '#4a2f28', out: 0.18 });
      F.box(u - 1.2, u + 1.2, 3.0, 3.25, 0.1, 0.42, { color: LT }); for (const s of [-1.02, 1.02]) F.box(u + s - 0.18, u + s + 0.18, g - 0.4, 3.0, 0.1, 0.34, { color: LT });
    }
    const sg = (u, w, text, o) => F.sign({ u, y: 2.45, w, h: 0.5, out: 0.16, ...o, text });
    sg((0.35 + d0 - 1.3) / 2, 4.2, "VICTORIA'S KITCHEN", { bg: '#efe6d2', fg: '#5a2230', font: 'Georgia, serif' });
    sg((L / 2 + d1 - 1.15) / 2, 3.8, 'CHICKADEES', { bg: '#23493f', fg: '#f4efdc', font: 'Georgia, serif' });
    sg((d1 + 1.3 + L) / 2, 3.6, 'CYBERIA CAFE', { bg: '#1d2420', fg: '#cfe3cf', font: 'Georgia, serif' });
  }

  // ================================================================ The Library, 62 Isle Royale, and its canal-side addition
  {
    const ring = kit.footprint('235892645'), D = -16.0, BR = '#8a6a58', CP = '#5f6b6a';
    shell(ring, D, 6.8, { front: 'E', wall: BR, side: '#8d6e58', parapet: 0.2, tag: '235892645' });
    const E = face(ring, 'E', D), L = E.L, g0 = 2.3, m = (g0 + L) / 2, H = (L - g0) / 2;
    // curved gable: shoulder scroll, concave sweep, rounded crown
    const prof = (u) => { const k = Math.abs(u - m) / H; if (k < 0.2) return 10.35 + 0.65 * Math.sqrt(1 - (k / 0.2) ** 2); if (k < 0.62) { const t = (k - 0.2) / 0.42; return 10.35 - 2.15 * Math.sin(t * Math.PI / 2); } if (k < 0.8) return 8.2 + 0.25 * Math.sin((k - 0.62) / 0.18 * Math.PI); return 8.2 - 1.4 * ((k - 0.8) / 0.2) ** 1.5; };
    const NN = 34; for (let i = 0; i < NN; i++) {
      const a = g0 + (L - g0) * i / NN, c = g0 + (L - g0) * (i + 1) / NN, p = prof(a), q = prof(c);
      E._slab([[a, 6.6], [c, 6.6], [c, q], [a, p]], -0.4, 0.03, { color: BR }); E._slab([[a, p], [c, q], [c, q + 0.16], [a, p + 0.16]], -0.48, 0.14, { color: CP });
    }
    // metal mansard beside the gable
    Q(E._v(0, 6.2, 0.35), E._v(g0, 6.2, 0.35), E._v(g0, 8.0, -0.8), E._v(0, 8.0, -0.8), [E.n[0], 0.6, E.n[1]], { color: '#4d5557' }); E.box(0, g0, 5.95, 6.22, 0, 0.4, { color: '#3d4446' });
    E.awning({ u0: 0.3, u1: g0 - 0.2, y: 2.9, drop: 0.7, depth: 0.9, color: '#4d5557' }); E.door(1.25, { y: E.ground(1.25), color: '#33241d' });
    E.panel(g0, L, -3, 0.55, 0.05, { color: '#5b4c45' }); E.band(3.55, 0.25, '#5b4c45', 0.14, g0, L);
    wins(E, [g0 + 1.45, m, L - 1.45], 0.75, 1.75, 2.6, { arch: 0.87, frame: '#33241d', hood: '#6d5143', mull: [2, 2], emit: 0.4, glass: '#4a3a30' });
    E.door(m, { y: E.ground(m), color: '#33241d', h: 2.3, out: 0.08 });
    for (const s of [-1, 1]) { disc(E, m + s * 2.75, 5.5, 0.55, 0.05, '#d5cdbb', 0.8); disc(E, m + s * 2.75, 5.5, 0.42, 0.07, GLASS, 0.67); }
    // oriel with a pointed metal roof
    const pt = [[-1.45, 0.02], [-0.85, 0.85], [0.85, 0.85], [1.45, 0.02]], ov = (i, y, k = 1) => E._v(m + pt[i][0] * k, y, pt[i][1] * k);
    for (let i = 0; i < 3; i++) {
      const dd = i === 1 ? 1 : 0.7, nn = [E.t[0] * (i - 1) * 0.8 + E.n[0] * dd, 0, E.t[1] * (i - 1) * 0.8 + E.n[1] * dd];
      Q(ov(i, 4.0), ov(i + 1, 4.0), ov(i + 1, 7.0), ov(i, 7.0), nn, { color: '#6b7271' });
      const mix = (f, y) => { const a = ov(i, y, 1.025), c = ov(i + 1, y, 1.025); return a.map((v, k) => v + (c[k] - v) * f); };
      for (const [f0, f1] of i === 1 ? [[0.08, 0.47], [0.53, 0.92]] : [[0.18, 0.86]]) Q(mix(f0, 4.95), mix(f1, 4.95), mix(f1, 6.6), mix(f0, 6.6), nn, { color: GLASS, noSnow: true, emit: 0.3 });
      Q(ov(i, 7.0, 1.12), ov(i + 1, 7.0, 1.12), E._v(m, 8.5, 0.05), E._v(m, 8.5, 0.05), [nn[0], 0.7, nn[2]], { color: '#66777a' });
      Q(ov(i, 4.0), ov(i + 1, 4.0), E._v(m, 3.4, 0.02), E._v(m, 3.4, 0.02), [nn[0], -0.8, nn[2]], { color: '#5b4c45', noSnow: true });
    }
    E.blade({ u: L - 0.5, y: 3.9, w: 2.3, h: 1.25, gap: 0.4, bg: '#2a2624', fg: '#d8dce6', font: 'UnifrakturCook, "Old English Text MT", Georgia, serif', text: 'The\nLibrary', scale: [0.6, 1] });

    const r2 = kit.footprint('235892671'), SU = '#c79c86', D2 = -18.0;
    shell(r2, D2, 7.4, { front: 'E', wall: SU, side: SU, parapet: 0.5, tag: '235892671' });
    const A = face(r2, 'E', D2), B = face(r2, 'N', D2), W = face(r2, 'W', D2), wo = { frame: '#3a3533', mull: [2, 2], emit: 0.35 };
    for (const F of [A, B]) { F.band(3.35, 0.3, '#d9b8a3', 0.1); F.cornice({ y: 7.1, h: 0.7, depth: 0.35, color: '#d9b8a3' }); }
    wins(A, spread(4, 0.5, A.L - 0.5), 4.1, 1.6, 2.6, wo); wins(B, spread(6, 0.5, B.L - 0.5), 4.1, 2.0, 2.6, wo); wins(B, spread(6, 0.5, B.L - 0.5), 0, 1.8, 2.4, wo); wins(W, spread(3, 1, W.L - 1), 4.1, 1.2, 1.8, wo);
    shop(A, 0.7, A.L - 0.7, { top: 3.1, transom: 0, doors: [A.L - 2], frame: '#3a3533', bulk: '#a87c67' });
    B.sign({ y: 7.05, w: 6.4, h: 0.62, out: 0.4, bg: '#2a2624', fg: '#efe7d5', font: 'Georgia, serif', text: 'LIBRARY RESTAURANT & BREW PUB' });
  }

  // ================================================================ The Vault Hotel
  {
    const ring = kit.footprint('235892668'), D = -13.05, BR = '#a34c33', ST = '#b8674b', GB = '#55524f';
    shell(ring, D, 13.3, { wall: BR, side: BR, parapet: 0.4, roof: '#55585c', tag: '235892668' });
    const F = face(ring, 'S', D), W = face(ring, 'W', D), N = face(ring, 'N', D), L = F.L, WL = W.L;
    const top = { frame: '#2f2d2e', fw: 0.07, mull: [1, 1], glass: '#4a5560' };
    // rusticated ground storey
    const RK = ['#b96c50', '#c47a5c', '#ad6047', '#bf7456', '#b46549'];
    rough(F, 0, L, -1.3, 4.9, RK, 0.03, 0.95); rough(W, WL - 5.4, WL, -2.86, 4.9, RK, 0.03, 0.95); rough(W, 0, WL - 5.4, -3.4, -0.8, RK, 0.03, 0.95);
    const arch = (G, u, w, y0, y1) => { // stone ring, dark-red tympanum, plate glass, marble apron
      const g = Math.max(G.ground(u), y0); G.window(u, g + 0.1, w, y1 - g, { arch: w / 2, hood: '#c97a5c', frame: '#8f4631', fw: 0.16, glass: '#8b5745', mull: [1, 1], emit: 0, out: 0.04 });
      G.panel(u - w / 2 + 0.05, u + w / 2 - 0.05, g + 0.1, g + 0.8, 0.11, { color: '#7d7f80', noSnow: true }); G.panel(u - w / 2 + 0.05, u + w / 2 - 0.05, g + 0.85, y1 - w / 2 + 0.05, 0.11, { color: '#394450', noSnow: true, emit: 0.3 });
    };
    for (const u of [1.7, 4.55, 7.4]) arch(F, u, 2.1, 0, 3.9);
    arch(W, WL - 2.6, 2.1, -0.2, 3.9);
    for (const u of [0.35, 3.1, 5.97, 8.85, 11.75, 14.05]) F.box(u - 0.3, u + 0.3, 2.3, 2.75, 0, 0.16, { color: '#c97a5c' });
    F.window(10.25, 0.1, 2.3, 3.8, { arch: 1.15, hood: '#c97a5c', frame: '#8f4631', glass: '#2c2b2d', mull: [1, 1], emit: 0.1, out: 0.04 });
    F.door(10.25, { y: F.ground(10.25), w: 0.95, h: 2.35, double: true, color: '#232323', out: 0.12 }); dome(F, 10.25, 2.75, 2.9, 1.35, 1.5, '#2a2a2b');
    F.door(12.95, { y: F.ground(12.95), w: 1.15, h: 2.3, color: '#2b2523', out: 0.08 }); F.window(12.95, 3.0, 1.4, 0.95, { ...top, out: 0.05 });
    // belt, second floor with transoms, third floor under round arches
    for (const G of [F, W]) { G.band(4.9, 0.35, '#c4775a', 0.16); G.band(8.0, 0.25, ST, 0.1); G.band(5.45, 0.18, ST, 0.1); G.band(8.95, 0.2, ST, 0.09); }
    const f2 = [1.05, 2.75, 4.2, 6.75, 8.4, 10.05, 12.95], f3 = [0.95, 2.15, 3.35, 4.55, 6.75, 8.4, 10.05, 12.95];
    for (const u of f2) { const w = u > 12 ? 1.45 : 1.1; F.window(u, 5.65, w, 1.65, top); F.window(u, 7.42, w, 0.5, top); }
    for (const u of f3) { const w = u > 12 ? 1.45 : u < 5 ? 0.78 : 1.05; F.window(u, 9.15, w, 2.45, { ...top, arch: w / 2, hood: '#c4603f', mull: [1, 2] }); }
    F.pilaster(11.55, 0.4, 5.2, 12.3, BR, 0.12); F.pilaster(L - 0.25, 0.5, 5.2, 12.3, BR, 0.12); F.pilaster(0.2, 0.4, 5.2, 12.3, BR, 0.12);
    const wU = [WL - 1.9, WL - 3.7, WL - 7.2, WL - 9, WL - 12.4, WL - 14.2, WL - 17.6, WL - 19.4];
    for (const u of wU) { W.window(u, 5.65, 1.05, 2.25, { ...top, mull: [1, 2] }); W.window(u, 9.15, 1.05, 2.45, { ...top, arch: 0.52, hood: '#c4603f' }); }
    wins(W, wU.slice(2), 0.9, 1.05, 2.4, { ...top, sill: ST, lintel: ST }); wins(W, wU.slice(2), -2.2, 1.0, 1.3, { ...top, lintel: ST });
    for (const y of [-2.2, 1.2, 5.65, 9.15]) wins(N, spread(5, 0.4, N.L - 0.4), y, 1.0, 1.8, { ...top, sill: ST });
    // corbel table, cornice, arcaded parapet with the date panel
    for (const [G, a, c] of [[F, -0.35, L], [W, 0, WL + 0.35]]) {
      G.cornice({ u0: a, u1: c, y: 12.15, h: 0.65, depth: 0.5, color: '#9c4d37', dentils: 0.34 });
      G.box(a + 0.3, c - 0.3 * (G === W), 12.8, 14.3, -0.35, 0.06, { color: ST }); G.box(a + 0.2, c, 14.3, 14.55, -0.4, 0.2, { color: '#c4775a' });
      for (let u = a + 0.8; u < c - 0.4; u += 0.62) if (G === W || Math.abs(u - L / 2) > 1.35) G.window(u, 13.25, 0.3, 0.72, { arch: 0.15, frame: ST, glass: '#7a3b2a', mull: [1, 1], emit: 0, out: 0.05 });
    }
    F.sign({ y: 13.15, w: 2.3, h: 0.85, out: 0.14, bg: '#a85a42', edge: '#c4775a', fg: '#e3b04b', font: 'Georgia, serif', text: '1887' });
    F.sign({ y: 11.72, w: 9.6, h: 0.52, out: 0.14, bg: '#a34c33', edge: '#a34c33', fg: '#f1ead9', font: 'Georgia, serif', text: 'HOUGHTON NATIONAL BANK' });
    F.blade({ u: 5.6, y: 6.9, w: 0.95, h: 4.2, gap: 0.35, bg: '#17181a', draw: vertical('VAULT', '#f4f1e8', null, '#c9c4b8') });
    for (const u of [1.9, 3.48, 5.5, 7.58, 9.23, 11.55, 14.1]) F.box(u - 0.08, u + 0.08, 6.0, 6.6, 0, 0.16, { color: GB, emit: 0.2 });
  }

  // ================================================================ 606 Shelden, Four Seasons Tea Room
  {
    const ring = kit.footprint('235892625'), D = -12.95, ST = '#b06a54', LT = '#bd7a63', BK = '#26272a';
    shell(ring, D, 8.9, { wall: ST, side: '#94604f', parapet: 0.5, tag: '235892625' });
    const F = face(ring, 'S', D), L = F.L, N = face(ring, 'N', D);
    courses(F, 0, L, 4.3, 9.3, 0.62, '#98553f');
    F.box(-0.02, L + 0.02, 9.2, 9.5, -0.3, 0.12, { color: LT }); F.band(7.05, 0.16, LT, 0.08); F.band(4.45, 0.25, LT, 0.14);
    const us = spread(3, 0.9, L - 0.9), w = 1.75;
    for (const u of us) F.window(u, 4.75, w, 2.95, { arch: w / 2, hood: '#8d4f3b', frame: BK, fw: 0.14, sill: LT, mull: [2, 2], emit: 0.2 });
    for (const u of [0.62, (us[0] + us[1]) / 2, (us[1] + us[2]) / 2, L - 0.62]) { col(F, u, 4.75, 6.75, 0.14, 0.12, LT); F.box(u - 0.24, u + 0.24, 6.75, 7.05, 0, 0.3, { color: LT }); }
    F.box(0.2, L - 0.2, 3.25, 4.4, 0, 0.35, { color: BK });
    shop(F, 0.35, L - 0.35, { top: 3.25, transom: 0, doors: [1.3, L * 0.52], frame: '#ddd3ac', bulk: '#a5583f', pane: 1.9, doorColor: BK, sill: 0.45 });
    F.sign({ y: 8.15, w: 2.2, h: 0.66, out: 0.04, bg: ST, edge: ST, fg: '#efe3c4', font: 'Georgia, serif', text: '1897' });
    F.sign({ y: 3.5, w: 6.6, h: 0.66, out: 0.4, bg: BK, fg: '#efe7d5', font: 'Georgia, serif', text: 'FOUR SEASONS TEA ROOM' });
    for (const u of [0.35, L - 0.35]) F.box(u - 0.12, u + 0.12, 2.5, 3.1, 0.1, 0.4, { color: BK, emit: 0.3 });
    for (const y of [-2, 1, 5]) wins(N, spread(3, 0.5, N.L - 0.5), y, 1.1, 1.7, { frame: '#d0c8ba' });
  }

  // ================================================================ 608 Shelden, Ameriprise (1959)
  {
    const ring = kit.footprint('235892674'), D = -12.75, TN = '#c2ab86';
    shell(ring, D, 4.3, { wall: TN, side: '#a98f74', parapet: 0.4, tag: '235892674' });
    const F = face(ring, 'S', D), N = face(ring, 'N', D), L = F.L;
    for (let y = -0.2, i = 0; y < 4.4; y += 0.34, i++) for (const [a, c] of [[0, 2.1], [L - 1.1, L]]) for (let u = a, k = i; u < c - 0.01; k++) { const e = Math.min(c, u + (k % 3 ? 0.75 : 0.45)); F.panel(u + 0.02, e - 0.02, y + 0.02, y + 0.32, 0.02, { color: ['#cdb893', '#b89f78', '#d6c5a2', '#c0a57f'][(k + i * 3) % 4], noSnow: true }); u = e; }
    shop(F, 2.2, L - 1.2, { top: 3.05, transom: 0, doors: [3.0], frame: '#b9bcbe', bulk: '#8d9092', pane: 2.0 });
    F.box(-0.02, L + 0.02, 4.45, 4.75, -0.3, 0.1, { color: '#8a8478' });
    F.sign({ u: (L + 1) / 2, y: 3.3, w: 5.6, h: 0.8, out: 0.12, bg: '#eceae4', edge: '#9a9c9e', fg: '#1e3a5f', text: 'AMERIPRISE FINANCIAL' });
    for (const y of [-3.2, 0.8]) wins(N, spread(4, 0.5, N.L - 0.5), y, 1.7, 1.4, { frame: '#d5d2ca', mull: [2, 1] });
  }

  // ================================================================ 610-614 Shelden, Camp Coffee and Grace + Gather
  {
    const ring = kit.footprint('235892633'), D = -12.65, BR = '#93503f', ST = '#a8806c', BK = '#222326';
    shell(ring, D, 8.2, { wall: BR, side: '#8a5342', parapet: 0.5, tag: '235892633' });
    const F = face(ring, 'S', D), N = face(ring, 'N', D), L = F.L;
    const us = [1.75, 3.95, L / 2, L - 3.95, L - 1.75], wo = { arch: 0.35, frame: '#4a3a34', hood: ST, sill: ST };
    F.windows({ us, y: 4.75, w: 1.05, h: 2.25, ...wo }); for (const u of us) F.box(u - 0.12, u + 0.12, 6.98, 7.3, 0, 0.1, { color: ST });
    for (const u of [0.3, 5.75, L - 5.75, L - 0.3]) F.pilaster(u, 0.45, 3.9, 8.3, BR, 0.14);
    F.band(3.95, 0.25, ST, 0.12);
    for (const [a, c, y] of [[0, 5.75, 7.9], [5.75, L - 5.75, 8.0], [L - 5.75, L, 8.15]]) { F.box(a, c, y - 0.42, y - 0.25, 0, 0.14, { color: '#a4604c' }); for (let u = a + 0.25; u < c - 0.1; u += 0.5) F.box(u - 0.1, u + 0.1, y - 0.25, y + 0.35, 0, 0.26, { color: '#a4604c' }); F.box(a, c, y + 0.35, y + 0.95, -0.3, 0.32, { color: BR }); F.box(a, c, y + 0.95, y + 1.1, -0.35, 0.42, { color: '#6d4a40' }); }
    shop(F, 0.55, 6.4, { top: 3.7, transom: 0.7, doors: [3.4], frame: BK, bulk: '#5a3a30' }); shop(F, L - 6.4, L - 0.55, { top: 3.7, transom: 0.7, doors: [L - 3.4], frame: BK, bulk: '#5a3a30' });
    F.window(L / 2, 1.9, 1.5, 1.6, { arch: 0.75, frame: BK, hood: ST, mull: [1, 1] }); F.door(L / 2, { y: F.ground(L / 2), h: 2.1 - F.ground(L / 2) * 0.5, color: '#3a2620' });
    F.awning({ u0: 0.6, u1: 3.4, y: 3.65, drop: 1.0, depth: 1.15, color: BK }); F.awning({ u0: 3.5, u1: 6.35, y: 3.65, drop: 1.0, depth: 1.15, color: BK });
    dome(F, L - 4.95, 2.6, 2.7, 1.05, 1.1, BK); dome(F, L - 2.05, 2.6, 2.7, 1.05, 1.1, BK);
    F.sign({ u: 3.45, y: 3.98, w: 3.6, h: 0.55, out: 0.2, bg: '#e9e2d0', fg: '#2f4a3c', text: 'CAMP COFFEE' });
    F.sign({ u: L - 3.45, y: 3.98, w: 4.2, h: 0.55, out: 0.2, bg: '#f0ede6', fg: '#3a3a3a', font: 'Georgia, serif', text: 'GRACE + GATHER' });
    for (const y of [-2, 1, 4.75]) wins(N, spread(4, 0.5, N.L - 0.5), y, 1.1, 1.9, { frame: '#d0c8ba', arch: 0.2 });
  }

  // ================================================================ Houghton City Center
  {
    const ring = kit.footprint('130208506'), D = -12.35, ST = '#985a46', SM = '#a9684f', CO = '#3b2a27';
    shell(ring, D, 15.4, { wall: ST, side: ST, parapet: 0.2, roof: '#55585c', tag: '130208506' });
    const F = face(ring, 'S', D), E = face(ring, 'E', D), N = face(ring, 'N', D), W = face(ring, 'W', D), L = F.L, EL = E.L;
    const wo = { frame: '#4a423f', mull: [1, 2] }, rows = [[4.95, 2.0], [8.35, 2.0], [11.75, 1.95]];
    const RK = ['#a3614b', '#ab6a53', '#9b5943', '#a6654d'];
    rough(F, 0, L, 4.5, 14.4, RK, 0.02, 1.35); rough(E, 0, EL, -3.8, 14.4, RK, 0.02, 1.35);
    // Shelden: 3 + 3 + 1 + 3 + 3 windows between smooth pilasters
    const pil = [0.4, 5.75, 11.45, L - 11.45, L - 5.75, L - 0.4], bays = [[0, 1, 3], [1, 2, 3], [2, 3, 1], [3, 4, 3], [4, 5, 3]];
    for (const [i, j, n] of bays) {
      const a = pil[i], c = pil[j], m = (a + c) / 2;
      for (const [y, h] of rows) F.windows({ us: n === 1 ? [m] : [m - 1.5, m, m + 1.5], y, w: 1.12, h, ...wo });
      if (n === 3) { for (let k = 0; k < 6; k++) { const f = x => 13.85 + 0.55 * Math.sqrt(1 - (x * 0.98) ** 2), x0 = -1 + k / 3, x1 = -1 + (k + 1) / 3; F._slab([[m + x0 * 2.3, f(x0)], [m + x1 * 2.3, f(x1)], [m + x1 * 2.3, f(x1) + 0.14], [m + x0 * 2.3, f(x0) + 0.14]], 0, 0.1, { color: SM }); } F.box(m - 0.22, m + 0.22, 13.9, 14.8, 0, 0.35, { color: SM }); }
    }
    const eB = [[0.4, 5.0], [5.0, 9.4]].map(([a, c]) => [EL - c, EL - a]), eT = Array.from({ length: 5 }, (_, i) => EL - 9.4 - (EL - 9.8) * (i + 0.5) / 5);
    for (const [a, c] of eB) for (const [y, h] of rows) E.windows({ us: [(a + c) / 2 - 0.95, (a + c) / 2 + 0.95], y, w: 1.15, h, ...wo });
    for (const u of eT) { E.windows({ us: [u - 0.72, u + 0.72], y: 4.95, w: 0.95, h: 2.0, ...wo }); E.window(u, 8.35, 1.9, 3.3, { frame: '#4a423f', mull: [2, 3] }); E.box(u - 1.45, u + 1.45, 13.6, 13.8, 0, 0.1, { color: SM }); }
    const pE = [EL - 0.4, EL - 5.0, EL - 9.4, ...Array.from({ length: 5 }, (_, i) => EL - 9.4 - (EL - 9.8) * (i + 1) / 5)];
    for (const [G, ps, nB] of [[F, pil, 6], [E, pE, 3]]) ps.forEach((u, i) => {
      G.box(u - 0.42, u + 0.42, 4.3, 14.4, 0, 0.14, { color: SM });
      if (i < nB) { G.box(u - 0.3, u + 0.3, 13.5, 15.1, 0, 0.55, { color: SM }); G.box(u - 0.36, u + 0.36, 14.2, 15.1, 0, 1.05, { color: '#b5745a' }); G.box(u - 0.24, u + 0.24, 12.6, 13.5, 0, 0.3, { color: '#7d4a3c' }); }
    });
    for (const G of [F, E]) { G.band(4.15, 0.28, SM, 0.2); G.band(11.35, 0.16, SM, 0.17); G.band(7.55, 0.12, SM, 0.05); }
    for (const [G, a, c] of [[F, 0, L + 1.3], [E, -1.0, EL + 1.3], [W, 0, 3]]) { G.box(a, c, 15.05, 15.3, 0, 1.0, { color: CO }); G.box(a, c, 15.3, 15.7, 0, 1.3, { color: CO }); }
    // street level: glass-block transoms, red metal frames, carved pedimented doorway
    const so = { top: 4.0, transom: 1.05, sub: 4, transomColor: '#b9c0b4', frame: '#6d2a22', bulk: '#7a4032', pane: 1.75, sill: 0.35 };
    for (const [i, j, d] of [[0, 1, 3.9], [1, 2, 7.1], [3, 4, L - 7.1], [4, 5, L - 4.6]]) { const a = pil[i] + 0.5, c = pil[j] - 0.5; F.box(a - 0.62, a, -1.3, 4.1, 0, 0.12, { color: ST }); shop(F, a, c, { ...so, doors: [d] }); }
    shop(E, EL - 4.6, EL - 0.8, so);
    { const m = L / 2, g = F.ground(m); for (const s of [-1.15, 1.15]) F.box(m + s - 0.32, m + s + 0.32, g - 0.4, 3.55, 0, 0.5, { color: SM }); F.panel(m - 0.85, m + 0.85, g, 3.5, 0.05, { color: '#5a221c', noSnow: true }); F.panel(m - 0.75, m + 0.75, 2.5 + g * 0.5, 3.4, 0.08, { color: GLASS, noSnow: true, emit: 0.3 }); F.door(m, { y: g, w: 0.78, h: 2.25, double: true, color: '#5a221c', out: 0.08 }); F.box(m - 1.7, m + 1.7, 3.55, 3.9, 0, 0.62, { color: SM }); F.pediment({ u0: m - 1.75, u1: m + 1.75, y0: 3.9, y1: 4.85, color: SM, th: 0.6, out: 0.65 }); disc(F, m, 4.2, 0.24, 0.68, '#c07a5f'); }
    F.sign({ u: (pil[3] + pil[4]) / 2, y: 2.35, w: 3.6, h: 0.5, out: 0.12, bg: '#2a1c1a', fg: '#c9a24a', font: 'Georgia, serif', text: 'CITY of HOUGHTON' });
    cornerSign(-1381.4, -317.1, 1, 1, D, 5.0, 6.9, 0.95, { bg: '#17130f', draw: vertical('CITY CENTER', '#e5c04f', null, '#c9a24a') });
    wins(E, eT, 1.6, 1.3, 1.0, { ...wo, mull: [1, 1] }); wins(E, eT, -2.8, 1.6, 2.4, wo);
    for (const y of [-2.8, 1.0, 4.95, 8.35, 11.75]) wins(N, spread(8, 0.6, N.L - 0.6), y, 1.05, 1.95, { ...wo, arch: 0.2 });
    wins(W, spread(7, 3, W.L - 3), 11.75, 1.05, 1.9, wo); wins(W, spread(3, 1, 12), 5.6, 1.05, 1.6, wo);
  }

  // ================================================================ Houghton Club, 100 Portage St
  {
    const ring = kit.footprint('130208514'), D = -10.0, BR = '#8b5b48', LS = '#cfc5b2', TM = '#7a3a2f';
    shell(ring, D, 11.6, { front: 'N', wall: BR, side: BR, parapet: 0, roof: '#6b4a44', tag: '130208514' });
    const N = face(ring, 'N', D), E = face(ring, 'E', D), So = face(ring, 'S', D), W = face(ring, 'W', D);
    const wo = { frame: '#3b3f3c', sill: LS }, up = { ...wo, arch: 0.55, hood: '#a5705a' };
    for (const F of [N, E, So, W]) {
      F.panel(0, F.L, -1.5, 3.5, 0.03, { color: LS }); courses(F, 0, F.L, -0.6, 3.4, 0.7, '#b3a993', 0.045); F.band(3.5, 0.3, '#ddd4c2', 0.14); F.band(7.1, 0.35, '#ddd4c2', 0.1);
      F.box(-0.25, F.L + 0.25, 11.2, 11.45, 0, 0.25, { color: TM }); F.box(-0.9, F.L + 0.9, 11.6, 11.95, -0.2, 0.9, { color: TM }); for (let u = 0.3; u < F.L; u += 0.8) F.box(u - 0.12, u + 0.12, 11.4, 11.62, 0, 0.8, { color: '#94503f' });
    }
    const r2 = kit.offsetRing(ring, 0.9);   // shallow hipped roof
    { const xs = r2.map(p => p[0]), zs = r2.map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs), y = D + 11.95, t = y + 1.9, xm = (x0 + x1) / 2, h = (x1 - x0) / 2, a = [xm, t, z0 + h], d = [xm, t, z1 - h], o = { color: '#6b4a44' };
      Q([x0, y, z0], [x1, y, z0], a, a, [0, 1, -0.3], o); Q([x0, y, z1], [x1, y, z1], d, d, [0, 1, 0.3], o); Q([x0, y, z0], [x0, y, z1], d, a, [-0.3, 1, 0], o); Q([x1, y, z0], [x1, y, z1], d, a, [0.3, 1, 0], o); b.box({ x: x1 - 3.5, z: z1 - 6, w: 1.1, d: 1.6, y: D + 11.5, h: 3.0, color: BR }); }
    const n5 = spread(5, 0.8, N.L - 0.8); for (const F of [N, So]) { const u = n5; wins(F, u, 4.15, 1.2, 2.3, { ...wo, lintel: LS }); wins(F, u, 8.0, 1.2, 2.3, up); for (const k of u) F.box(k - 0.12, k + 0.12, 10.25, 10.65, 0, 0.1, { color: LS }); }
    wins(N, [n5[0], n5[2], n5[3], n5[4]], 0.95, 1.2, 1.7, wo); N.door(n5[1], { y: N.ground(n5[1]), h: 2.4, w: 1.1, color: '#4a3a30', out: 0.03 });
    const EL = E.L, m = EL / 2, side = [2.2, 5.6, EL - 5.6, EL - 2.2]; wins(E, side, 4.15, 1.3, 2.3, { ...wo, lintel: LS }); wins(E, side, 8.0, 1.3, 2.3, up); wins(E, side, 0.9, 1.3, 1.4, wo);
    for (const s of [-2.3, 0, 2.3]) E.window(m + s, 7.75, 1.7, 2.75, { arch: 0.85, hood: '#a5705a', frame: LS, glass: '#25282b', mull: [1, 1], emit: 0.05 });
    { const g = Math.max(E.ground(m, 2), 2.6); E.box(m - 4.2, m + 4.2, -1, g, 0, 2.6, { color: LS }); E.box(m - 1.8, m + 1.8, -1, g - 0.35, 0, 3.2, { color: LS }); E.door(m, { y: g, w: 0.9, h: 2.4, double: true, color: '#4a2f22' }); wins(E, [m - 2.6, m + 2.6], g + 0.9, 1.0, 1.6, wo);
      for (const s of [-3.8, -3.2, -1.7, 1.7, 3.2, 3.8]) col(E, m + s, g, 6.6, 0.2, 2.2, '#f0ede4', 10); E.box(m - 4.2, m + 4.2, 6.6, 7.15, 0, 2.6, { color: '#f0ede4' }); E.box(m - 4.1, m + 4.1, 7.75, 7.87, 2.35, 2.5, { color: '#f0ede4' }); for (let k = -4; k <= 4.01; k += 0.4) E.box(m + k - 0.05, m + k + 0.05, 7.15, 7.75, 2.38, 2.48, { color: '#f0ede4' }); }
    const wu = spread(7, 0.8, W.L - 0.8); wins(W, wu, 4.15, 1.2, 2.2, wo); wins(W, wu, 8.0, 1.2, 2.3, up);
  }

  // ================================================================ 609 Shelden, Keweenaw Title Agency
  {
    const ring = kit.footprint('225175333'), D = -10.75, BR = '#7d4236';
    shell(ring, D, 5.3, { front: 'N', wall: BR, side: BR, parapet: 0.35, tag: '225175333' });
    const N = face(ring, 'N', D), W = face(ring, 'W', D);
    for (const F of [N, W]) F.box(-0.08, F.L + 0.08, 5.55, 5.8, -0.35, 0.1, { color: '#8d9088' });
    W.box(W.L * 0.3, W.L - 1.1, 0.4, 1.2, 0, 0.08, { color: '#a7a69f' });
    wins(W, spread(5, W.L * 0.3 + 0.1, W.L - 1.2), 1.2, 3.0, 2.9, { frame: '#93a3a4', mull: [2, 3], emit: 0.2 });
    shop(N, 1.0, N.L - 1.0, { top: 3.1, transom: 0.5, doors: [N.L / 2], frame: '#93a3a4', bulk: '#a7a69f' });
    N.sign({ y: 3.55, w: 7.2, h: 0.95, out: 0.12, bg: '#e9e5da', fg: '#233a55', font: 'Georgia, serif', text: 'KEWEENAW TITLE AGENCY' });
  }

  // ================================================================ James Dee / Daily Mining Gazette building (apartments)
  {
    const ring = kit.footprint('226094666'), D = -16.6, ST = '#96513f', LT = '#a8634e', JN = '#7f4131';
    shell(ring, D, 13.6, { front: 'W', wall: ST, side: ST, parapet: 0.8, tag: '226094666' });
    const F = face(ring, 'W', D), N = face(ring, 'N', D), E = face(ring, 'E', D), So = face(ring, 'S', D), L = F.L, wo = { frame: '#d8d2c6', sill: LT };
    courses(F, 0, L, -4, 12.4, 0.5, JN);
    const a3 = [L / 2 - 4.6, L / 2, L / 2 + 4.6], q = [1.75, L - 1.75];
    for (const u of a3) { F.window(u, 8.55, 3.2, 3.3, { arch: 1.6, hood: '#b06d57', frame: '#d8d2c6', mull: [3, 2], sill: LT, fw: 0.12 }); F.window(u, 5.0, 3.2, 1.95, { ...wo, mull: [3, 1] }); }
    wins(F, q, 8.75, 1.2, 1.5, wo); wins(F, q, 5.0, 1.2, 1.9, wo); for (const u of q) { disc(F, u, 11.3, 0.62, 0.05, LT); disc(F, u, 11.3, 0.42, 0.07, GLASS); }
    F.band(4.35, 0.3, LT, 0.2); F.band(8.1, 0.18, LT, 0.1); F.cornice({ y: 12.4, h: 0.9, depth: 0.6, color: LT, dentils: 0.5 });
    // glass-block shopfronts either side of the carved entrance
    for (const [a, c] of [[1.5, 6.7], [L - 6.7, L - 1.5]]) { const g = Math.max(F.ground(a), F.ground(c)); F.panel(a, c, g + 0.5, 3.9, 0.04, { color: '#5b4a43', noSnow: true }); for (let u = a + 0.1; u < c - 0.3; u += 0.52) for (let y = g + 0.6; y < 3.4; y += 0.52) F.panel(u, u + 0.46, y, y + 0.46, 0.07, { color: '#a9b7b3', noSnow: true, emit: 0.2 }); }
    { const m = L / 2, g = F.ground(m); for (const s of [-1.4, 1.4]) F.box(m + s - 0.35, m + s + 0.35, g - 0.4, 3.1, 0, 0.45, { color: LT }); F.box(m - 2.0, m + 2.0, 3.1, 3.5, 0, 0.65, { color: LT }); F.door(m, { y: g, w: 1.2, h: Math.min(2.6, 3 - g), color: '#3d2a24', out: 0.03 }); }
    wins(F, [1.9, 4.9], -3.0, 1.2, 1.6, wo);
    F.blade({ u: 7.35, y: 5.3, w: 0.8, h: 5.6, gap: 0.2, bg: '#5a241c', edge: '#3a1712', draw: vertical('APARTMENTS', '#f4f1e8', 'Arial, sans-serif') });
    for (const y of [-2.9, 1.0, 5.0, 8.75]) { wins(N, spread(6, 0.5, N.L - 0.5), y, 1.15, 1.9, wo); wins(E, spread(6, 0.5, E.L - 0.5), y, 1.1, 1.8, wo); }
    wins(So, spread(5, 0.5, So.L - 0.5), 5.0, 1.1, 1.9, wo); wins(So, spread(5, 0.5, So.L - 0.5), 8.75, 1.1, 1.8, wo);
  }

  // ================================================================ Michigan Tech Lakeshore Center
  {
    const ring = kit.footprint('211221183'), D = -24.9, WL = '#cfc3ad', CR = '#a3937e', BS = '#7b5145', GL = '#34505f';
    shell(ring, D, 12.0, { front: 'W', wall: WL, side: WL, parapet: 0.6, roof: '#8a8c90', tag: '211221183' });
    const W = face(ring, 'W', D), N = face(ring, 'N', D), So = face(ring, 'S', D), E = face(ring, 'E', D), wo = { frame: '#3f4a50', glass: GL, mull: [1, 1], fw: 0.06 };
    for (const F of [W, N, So, E]) {
      F.panel(0, F.L, -3, 1.15, 0.05, { color: BS }); F.band(1.15, 0.14, '#b9ab95', 0.12); F.band(10.3, 0.14, '#b9ab95', 0.1);
      F.box(-0.15, F.L + 0.15, 11.2, 11.6, 0, 0.15, { color: CR }); F.box(-0.3, F.L + 0.3, 11.6, 12.3, 0, 0.3, { color: CR }); F.box(-0.45, F.L + 0.45, 12.3, 12.62, -0.4, 0.45, { color: '#8f806d' });
      const front = F === W || F === E, n = front ? 9 : 19, c = spread(n, front ? 2.6 : 1.2, F.L - (front ? 2.6 : 1.2));
      if (front) { wins(F, c, 9.15, 0.85, 1.1, wo); wins(F, [1.5, F.L - 1.5], 8.2, 0.9, 2.1, wo); wins(F, [1.5, F.L - 1.5], 4.7, 0.95, 1.8, wo); wins(F, [0, 1, 2, 6, 7, 8].map(i => c[i]), 4.7, 2.25, 1.8, wo); wins(F, [c[4] - 1.75, c[4] + 1.75], 5.1, 0.95, 1.4, wo); wins(F, [c[4]], 5.1, 1.6, 1.4, wo); }
      else { wins(F, pairs(c, 0.7), 8.7, 0.85, 1.5, wo); wins(F, pairs(c, 0.8), 4.7, 0.6, 1.8, wo); }
      wins(F, front ? [0, 1, 2, 6, 7, 8].map(i => c[i]) : c.filter((_, i) => i % 2), 0.15, 2.2, 2.2, { ...wo, glass: '#2b3740' });
    }
    { // arched entrance pavilion
      const m = W.L / 2, hw = 4.1, d = 2.6; W.box(m - hw, m + hw, -1, 2.6, 0, d, { color: WL }); W.panel(m - hw, m + hw, -1, 1.0, d + 0.02, { color: BS });
      const f = x => 2.6 + 1.25 * Math.cos(x * Math.PI / 2 * 0.92); for (let i = 0; i < 10; i++) { const x0 = -1 + i / 5, x1 = x0 + 0.2; W._slab([[m + x0 * hw, 2.55], [m + x1 * hw, 2.55], [m + x1 * hw, f(x1)], [m + x0 * hw, f(x0)]], 0, d, { color: WL }); W._slab([[m + x0 * (hw + 0.3), f(x0)], [m + x1 * (hw + 0.3), f(x1)], [m + x1 * (hw + 0.3), f(x1) + 0.2], [m + x0 * (hw + 0.3), f(x0) + 0.2]], 0, d + 0.3, { color: '#5a4638' }); }
      for (const s of [-1.85, 1.85]) W.window(m + s, 0.95, 3.1, 1.65, { ...wo, out: d, mull: [2, 1] }); W.sign({ u: m, y: 2.8, w: 4.6, h: 0.4, out: d + 0.05, bg: '#ccc0aa', edge: WL, fg: '#4a3c30', text: '600 East Lakeshore Drive' });
      const sd = face(rect(W.P(0, d)[0], W.P(m, 0)[1] - hw, W.P(0, 0)[0], W.P(m, 0)[1] + hw), 'S', D); sd.door(1.3, { y: sd.ground(1.3), w: 0.9, h: 2.2, color: '#3f4a50' });
      W.sign({ u: m, y: 7.0, w: 17, h: 1.05, out: 0.035, bg: '#ccc0aa', edge: WL, fg: '#5b4a3c', res: 40, text: 'Michigan Tech Lakeshore Center' });
      N.sign({ y: 7.0, w: 17, h: 1.05, out: 0.035, bg: '#ccc0aa', edge: WL, fg: '#5b4a3c', res: 28, text: 'Michigan Tech Lakeshore Center' });
      W.sign({ u: W.L - 7, y: 3.1, w: 3.2, h: 0.5, out: 0.035, bg: '#ccc0aa', edge: WL, fg: '#4a3c30', text: 'SMARTZONE' });
    }
  }

  // ================================================================ parking: two low decks on the slope and the red-roofed shelter
  for (const [id, dir] of [['225175332', 'N'], ['257541572', 'N']]) {
    const ring = kit.footprint(id), gs = ring.map(p => kit.heightAt(p[0], p[1])), hi = Math.max(...gs), lo = Math.min(...gs) - 1.2, t = hi + 0.25;
    b.walls(ring, lo, t + 0.9, { color: '#94523f' }); b.walls(ring, t, t + 0.9, { color: '#94523f', inward: true }); b.cap(ring, t, { color: '#8f9194' });
    b.walls(kit.offsetRing(ring, 0.06), t + 0.85, t + 1.02, { color: '#b4aca0' }); b.walls(kit.offsetRing(ring, 0.05), t - 0.35, t - 0.05, { color: '#b4aca0' });
    S.colliders.push({ ring, bottom: lo, top: t, tag: id });
    const F = face(ring, dir, t); for (const u of spread(Math.round(F.L / 5), 0.4, F.L - 0.4)) { const g = F.ground(u); if (g < -2.6) F.panel(u - 1.9, u + 1.9, g + 0.9, -0.5, 0.03, { color: '#2b2d30', noSnow: true }); }
  }
  {
    const x0 = -1423.5, x1 = -1363.3, zN = -368.6, zS = -362.4, n = 12, o = { color: '#9a4a40' };
    for (let i = 0; i < n; i++) { // roof follows the ground, higher at the uphill side
      const a = x0 + (x1 - x0) * i / n, c = x0 + (x1 - x0) * (i + 1) / n, y = (x) => kit.heightAt(x, zS) + 3.7, ya = y(a), yc = y(c), k = 1.1;
      Q([a, ya - k, zN], [c, yc - k, zN], [c, yc, zS], [a, ya, zS], [0, 1, 0], o); Q([a, ya - k - 0.15, zN], [c, yc - k - 0.15, zN], [c, yc - 0.15, zS], [a, ya - 0.15, zS], [0, -1, 0], { color: '#5b4a43', noSnow: true });
      Q([a, ya - k - 0.3, zN], [c, yc - k - 0.3, zN], [c, yc - k, zN], [a, ya - k, zN], [0, 0, -1], o); Q([a, ya - 0.3, zS], [c, yc - 0.3, zS], [c, yc, zS], [a, ya, zS], [0, 0, 1], o);
      if (i % 2 === 0 || i === n - 1) for (const [z, h] of [[zN + 0.4, ya - k - 0.1], [zS - 0.4, ya - 0.2]]) { const x = i === n - 1 ? c - 0.3 : a + 0.3, g = kit.heightAt(x, z) - 0.3; b.box({ x, z, w: 0.22, d: 0.22, y: g, h: h - g, color: '#4a3f3b' }); S.colliders.push({ ring: rect(x - 0.11, z - 0.11, x + 0.11, z + 0.11), bottom: g, top: h }); }
    }
    S.colliders[S.colliders.length - 1].tag = '211926580';
  }

  return S.finish('shelden-east');
}
