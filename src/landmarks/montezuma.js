// South side of Montezuma Avenue (US-41) and the hill above it, hand-modelled from photos.
//
// Photo-backed (sources in data/raw/photos/montezuma/SOURCES.md, not shipped):
//   225431497  Houghton County Courthouse, 1887, J. B. Sweatt. Buff brick, red sandstone base, strings and hoods, cream
//              arcaded cornice, copper mansards (the east one weathered dark), front tower with gabled belfry and flagpole, twin
//              chimneys round a sandstone gable, veranda on the west wing, red brick 20th-century addition behind.
//   235892616  Trinity Episcopal, 1910. Dark brown brick on a Jacobsville sandstone base, red sandstone dressings,
//              crenellated corner tower, clerestory, parish hall on the west end.
//   224158827  Grace United Methodist, 1892/1916. Red sandstone, open belfry, pale pyramid roof, brick entrance wing with arch.
//   224160220  St Ignatius Loyola, 1902. One central tower with copper gablets and a dark spire, glazed modern narthex.
//   224160226  Heritage Manor: five storeys of concrete balconies on a cross plan, blank stair cores, brick penthouse.
//   225193860  County office below the courthouse; 225175329 Seventh-day Adventist church; 224160229 Sherwin-Williams (mass);
//              590528951 Fine Line Tire (mass); houses 1355690236/235/234/233/232/228, 592783086/087/088, 1355690225.
// 997167436 parking deck behind the courthouse (aerial). 592783087 is built as 307 E. Montezuma; that match to the footprint is a guess.
// Inferred: rear and east walls, 224160230/325803398 (station), 224160231 (Little Caesars), 225431495 (sheriff), 1355690237.
import { makeStreet } from './storefront.js';

export const meta = {
  id: 'montezuma', name: 'Montezuma Avenue', replaces: ['225431497', '225431495', '997167436', '235892616', '224158827', '224160220', '224160226',
    '225193860', '225175329', '224160229', '590528951', '224160230', '325803398', '224160231',
    '1355690236', '1355690237', '1355690235', '1355690234', '1355690233', '1355690232', '1355690228',
    '592783086', '592783087', '1355690225', '592783088'],
};

const GL = '#36414d', RED = '#935040', CREAM = '#e3d7b4';

export function build(kit) {
  const S = makeStreet(kit, { atlas: 1024 }), { b, Q } = S, H = kit.heightAt, colliders = S.colliders;

  // ---------------------------------------------------------------- helpers (absolute x/z, y above a chosen datum)
  const R = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
  const face = (r, dir, Y) => { // r = [x0, z0, x1, z1]; F.at(world coordinate) gives u
    const F = S.front(R(...r), dir); F.y0 = Y;
    F.at = { N: v => r[2] - v, S: v => v - r[0], W: v => v - r[1], E: v => r[3] - v }[dir]; return F;
  };
  const faces = (r, Y) => ({ N: face(r, 'N', Y), S: face(r, 'S', Y), W: face(r, 'W', Y), E: face(r, 'E', Y) });
  const low = (r) => Math.min(H(r[0], r[1]), H(r[2], r[1]), H(r[0], r[3]), H(r[2], r[3])) - 1.5;
  const blk = (r, y0, y1, color, o = {}) => { b.walls(R(...r), y0, y1, { color, ...o }); if (o.cap) b.cap(R(...r), y1, { color: o.cap }); };
  const col = (ring, bottom, top, tag) => colliders.push({ ring, bottom, top, tag });
  // sloped band between two rectangles (mansard, hip, pyramid)
  function slope(r0, y0, r1, y1, o) {
    const A = R(...r0), B = R(...r1), n = [[0, -1], [1, 0], [0, 1], [-1, 0]];
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4, p = [A[i], A[j], B[j], B[i]].map((q, k) => [q[0], k < 2 ? y0 : y1, q[1]]), N = [n[i][0], 0.4, n[i][1]];
      if (Math.hypot(B[j][0] - B[i][0], B[j][1] - B[i][1]) < 0.01) Q(p[0], p[1], p[2], p[2], N, o); else Q(p[0], p[1], p[2], p[3], N, o);
    }
  }
  const grow = (r, d) => [r[0] - d, r[1] - d, r[2] + d, r[3] + d];
  function mansard(r, ye, yt, inset, color, trim = CREAM) {
    slope(grow(r, 0.45), ye, grow(r, -0.35), ye + 0.9, { color });
    slope(grow(r, -0.35), ye + 0.9, grow(r, -inset), yt - 0.45, { color });
    const t = grow(r, -inset);
    b.walls(R(...grow(t, 0.12)), yt - 0.5, yt - 0.15, { color: trim }); b.walls(R(...grow(t, 0.32)), yt - 0.15, yt + 0.12, { color: trim });
    b.cap(R(...grow(t, 0.32)), yt - 0.15, { color: trim, down: true }); b.cap(R(...grow(t, 0.32)), yt + 0.12, { color: '#6d6e70' });
  }
  // Triangular gable prism on front F centred at u: walls, two roof slopes running back `depth`, raking trim on the face(s)
  function gable(F, u, w, yb, yp, { depth, wall, roof, trim, over = 0.35, out = 0, tw = 0.3, proj = 0.18, back = false, noSnow = false } = {}) {
    F.pediment({ u0: u - w / 2, u1: u + w / 2, y0: yb, y1: yp, color: wall, th: depth, out });
    const m = (yp - yb) / (w / 2), n = F.n, t = F.t, bk = back ? over : 0;
    for (const s of [-1, 1]) {
      const e = u + s * (w / 2 + over), ye = yb - over * m, up = [t[0] * s * m, 1, t[1] * s * m];
      const v = (a, y, k) => F._v(a, y, k), o1 = out + over * 0.8, o0 = out - depth - bk;
      Q(v(e, ye + 0.12, o1), v(u, yp + 0.12, o1), v(u, yp + 0.12, o0), v(e, ye + 0.12, o0), up, { color: roof, noSnow });
      Q(v(e, ye, o1), v(u, yp, o1), v(u, yp, o0), v(e, ye, o0), up.map(q => -q), { color: trim ?? roof, noSnow: true });
      Q(v(e, ye, o1), v(e, ye + 0.12, o1), v(e, ye + 0.12, o0), v(e, ye, o0), [t[0] * s, 0, t[1] * s], { color: trim ?? roof, noSnow: true });
      if (trim) for (const [a, c] of back ? [[o1 - proj, o1 + 0.02], [o0 - 0.02, o0 + proj]] : [[o1 - proj, o1 + 0.02]])
        F._slab([[e, ye + 0.16], [u, yp + 0.16], [u, yp + 0.16 - tw * 1.35], [e, ye + 0.16 - tw]], a, c, { color: trim });
    }
  }
  // Pointed or round window. shape: 'gothic' | 'round'; ring: dressing width; louver: slat colour
  function arched(F, u, y, w, h, { shape = 'gothic', glass = GL, dress, ring = 0.22, frame = '#4a3a32', cols = 1, rows = 3, louver, sill = true, out = 0, emit = 0.12 } = {}) {
    const rise = (ww) => shape === 'gothic' ? ww * 0.95 : ww / 2;
    const half = (ww, k) => { // half width at fraction k of the rise
      if (shape !== 'gothic') return ww / 2 * Math.sqrt(Math.max(0, 1 - k * k));
      return Math.max(0, -ww / 2 + ww * Math.cos(Math.asin(Math.min(1, k * 0.866))));
    };
    const ys = y + h - rise(w), N = 6, n = [F.n[0], 0, F.n[1]];
    const poly = (ww, y0, y1, a, k, o) => {
      F.panel(u - ww / 2, u + ww / 2, y0, y1, k, o);
      for (let i = 0; i < N; i++) {
        const f0 = i / N, f1 = (i + 1) / N, h0 = half(ww, f0), h1 = half(ww, f1);
        const p = [F._v(u - h0, y1 + a * f0, k), F._v(u + h0, y1 + a * f0, k), F._v(u + h1, y1 + a * f1, k), F._v(u - h1, y1 + a * f1, k)];
        if (h1 < 1e-3) Q(p[0], p[1], p[2], p[2], n, o); else Q(...p, n, o);
      }
    };
    if (dress) poly(w + 2 * ring, y - 0.05, ys, rise(w) + ring * 1.25, out + 0.03, { color: dress, noSnow: true });
    const fw = 0.07; poly(w, y, ys, rise(w), out + 0.05, { color: frame, noSnow: true });
    poly(w - 2 * fw, y + fw, ys, rise(w) - fw, out + 0.07, { color: glass, noSnow: true, emit: louver ? 0 : emit });
    if (louver) {
      for (let q = y + 0.12; q < y + h - 0.35; q += 0.36) {
        const hw = (q < ys ? w / 2 : half(w, (q - ys) / rise(w))) - 0.08;
        if (hw > 0.1) Q(F._v(u - hw, q, out + 0.24), F._v(u + hw, q, out + 0.24), F._v(u + hw, q + 0.2, out + 0.08), F._v(u - hw, q + 0.2, out + 0.08), [n[0], 0.8, n[2]], { color: louver, noSnow: true });
      }
    } else for (let i = 1; i < rows; i++) { const q = y + (ys - y) * i / rows; F.panel(u - w / 2, u + w / 2, q - 0.03, q + 0.03, out + 0.085, { color: frame, noSnow: true }); }
    for (let i = 1; i < cols; i++) {
      const m = u - w / 2 + w * i / cols, k = Math.abs(m - u) / (w / 2);
      F.panel(m - 0.05, m + 0.05, y, ys + rise(w) * (shape === 'gothic' ? (1 - k) * 0.9 : Math.sqrt(1 - k * k) * 0.95), out + (louver ? 0.26 : 0.09), { color: louver ?? frame, noSnow: true });
    }
    if (dress && sill) F.box(u - w / 2 - ring, u + w / 2 + ring, y - 0.28, y - 0.02, out, out + 0.16, { color: dress });
  }
  function cross(x, y, z, h, color = '#8f8a80', alongX = true) {
    b.box({ x, y, z, w: 0.13, h, d: 0.13, color }); b.box({ x, y: y + h * 0.58, z, w: alongX ? h * 0.6 : 0.13, h: 0.13, d: alongX ? 0.13 : h * 0.6, color });
  }
  const post = (x, z, y0, y1, s, color) => b.box({ x, y: y0, z, w: s, h: y1 - y0, d: s, color });

  courthouse(); trinity(); grace(); ignatius(); heritage(); county(); houses(); west();
  return S.finish('montezuma');

  // ================================================================= Houghton County Courthouse
  function courthouse() {
    const Y = 11.0, BUFF = '#c8b58c', COPPER = '#5b7f77', DARK = '#4a5355', TOP = '#4c6765', STONE = '#7f4338';
    const E = [-1614.5, -130.6, -1596.8, -110.2], W = [-1633, -123.6, -1614.5, -107.6], T = [-1621.0, -127.4, -1614.6, -121];
    const lo = low([-1633, -131, -1596, -100]);

    // arcaded cream cornice under the mansards
    const cornice = (F, u0, u1, top) => {
      F.box(u0, u1, top - 0.28, top, 0, 0.62, { color: CREAM }); F.box(u0, u1, top - 0.5, top - 0.28, 0, 0.42, { color: CREAM });
      F.box(u0, u1, top - 1.35, top - 0.5, 0, 0.14, { color: CREAM });
      const n = Math.max(1, Math.round((u1 - u0) / 0.62)), d = (u1 - u0) / n, nn = [F.n[0], 0, F.n[1]];
      for (let i = 0; i < n; i++) {
        const u = u0 + d * (i + 0.5), a = F._v(u - 0.2, top - 1.12, 0.17), c = F._v(u + 0.2, top - 1.12, 0.17), e = F._v(u, top - 0.6, 0.17);
        Q(a, c, e, e, nn, { color: '#5f4a38', noSnow: true });
        if (i) F.box(u0 + d * i - 0.09, u0 + d * i + 0.09, top - 1.5, top - 0.5, 0.14, 0.36, { color: CREAM });
      }
    };
    const strings = (F, u0, u1, ys) => { for (const y of ys) F.box(u0, u1, y, y + 0.3, 0, 0.07, { color: RED }); };
    const base = (F, u0, u1) => { F.box(u0, u1, lo - Y, 1.15, 0, 0.16, { color: STONE }); F.box(u0, u1, 1.15, 1.35, 0, 0.22, { color: RED }); };
    // bank of tall narrow lights with a transom, red sill and flat red head or a low pointed one
    const bank = (F, u, y, h, n, { peak = 0, w = 0.78, blind = false } = {}) => {
      const W0 = n * (w + 0.22) - 0.22;
      for (let i = 0; i < n; i++) {
        const c = u - W0 / 2 + w / 2 + i * (w + 0.22);
        if (blind) { F.panel(c - w / 2, c + w / 2, y + h * 0.45, y + h, 0.05, { color: '#a98f60', noSnow: true }); F.window(c, y + h * 0.66, w * 0.8, 0.7, { frame: '#cdbd92', mull: [1, 1], fw: 0.05 }); }
        else { F.window(c, y, w, h, { frame: '#cdbd92', mull: [1, 1], fw: 0.06 }); F.panel(c - w / 2, c + w / 2, y + h * 0.7, y + h * 0.7 + 0.13, 0.07, { color: '#cdbd92', noSnow: true }); F.panel(c - w / 2, c + w / 2, y + h * 0.36, y + h * 0.36 + 0.06, 0.07, { color: '#cdbd92', noSnow: true }); }
      }
      F.box(u - W0 / 2 - 0.25, u + W0 / 2 + 0.25, y - 0.28, y - 0.08, 0, 0.16, { color: RED });
      if (peak) F._slab([[u - W0 / 2 - 0.4, y + h + 0.1], [u + W0 / 2 + 0.4, y + h + 0.1], [u + W0 / 2 + 0.4, y + h + 0.42], [u, y + h + 0.42 + peak], [u - W0 / 2 - 0.4, y + h + 0.42]], 0, 0.13, { color: RED });
      else { F.box(u - W0 / 2 - 0.3, u + W0 / 2 + 0.3, y + h + 0.1, y + h + 0.42, 0, 0.12, { color: RED }); F.box(u - W0 / 2 + 0.1, u + W0 / 2 - 0.1, y + h + 0.42, y + h + 0.6, 0, 0.12, { color: RED }); }
    };
    // sash window with a shallow red segmental hood
    const sash = (F, u, y, w, h) => { F.window(u, y, w, h, { arch: 0.14, frame: '#d6c89e', hood: RED, mull: [1, 2], fw: 0.07 }); F.box(u - w / 2 - 0.15, u + w / 2 + 0.15, y - 0.24, y - 0.07, 0, 0.13, { color: RED }); };
    const pair = (F, u, y, w, h) => { sash(F, u - w * 0.68, y, w, h); sash(F, u + w * 0.68, y, w, h); };

    // --- east wing: two tall court floors under a dark mansard
    const eave = 12.6, e = faces(E, Y);
    blk(E, lo, Y + eave, BUFF); mansard(E, Y + eave, Y + 17.4, 2.5, DARK);
    const N = e.N, L = N.L, mid = L / 2, pav = 5.2;       // centre pavilion steps forward
    N.box(mid - pav / 2, mid + pav / 2, lo - Y, eave, 0, 0.55, { color: BUFF });
    const Np = face([-1614.5, -131.15, -1596.8, -110.2], 'N', Y);
    for (const [F, a, c] of [[N, 0, mid - pav / 2], [N, mid + pav / 2, L], [Np, mid - pav / 2, mid + pav / 2]]) { base(F, a, c); strings(F, a, c, [5.75, 9.75]); cornice(F, a, c, eave); }
    for (const u of [mid - 5.6, mid + 5.6]) { bank(N, u, 2.35, 2.75, 3, { peak: 0.55 }); bank(N, u, 6.7, 2.6, 3); }
    bank(Np, mid, 2.35, 2.75, 3, { peak: 0.55, blind: true }); bank(Np, mid, 6.7, 2.6, 3);
    for (const s of [-1, 1]) for (const k of [mid + s * pav / 2]) N.box(k - 0.35, k + 0.35, 1.3, eave - 1.3, 0, 0.75, { color: BUFF });
    // twin chimneys and the sandstone gable between them
    for (const s of [-1, 1]) {
      const u = mid + s * 2.05;
      Np.box(u - 0.62, u + 0.62, eave, 17.2, -1.25, 0.12, { color: BUFF });
      Np.box(u - 0.74, u + 0.74, eave + 0.1, eave + 1.0, -1.35, 0.24, { color: STONE }); Np.box(u - 0.7, u + 0.7, 15.2, 15.5, -1.33, 0.2, { color: RED });
      Np.box(u - 0.72, u + 0.72, 17.0, 17.3, -1.35, 0.22, { color: RED }); Np.box(u - 0.88, u + 0.88, 17.3, 17.85, -1.5, 0.38, { color: STONE }); Np.box(u - 0.6, u + 0.6, 17.85, 18.3, -1.2, 0.08, { color: STONE });
      const p = Np.P(u, -0.55); b.cylinder({ x: p[0], y: Y + 18.3, z: p[1], r: 0.26, rTop: 0.2, h: 0.9, seg: 8, color: '#a65a42' });
    }
    Np.box(mid - 1.45, mid + 1.45, eave, 14.9, -3.2, -0.12, { color: STONE });
    gable(Np, mid, 2.9, 14.9, 17.0, { depth: 3.0, wall: STONE, roof: DARK, trim: RED, out: -0.12, over: 0.12 });
    arched(Np, mid, 13.35, 1.5, 1.95, { louver: '#ddd2b4', dress: RED, out: -0.1 });
    // returns and sides
    for (const [F, us] of [[e.W, [16.5]], [e.E, [3.4, 9.6, 15.8]], [e.S, [3, 14.6]]]) {
      base(F, 0, F.L); strings(F, 0, F.L, [5.75, 9.75]); cornice(F, 0, F.L, eave);
      for (const u of us) { bank(F, u, 2.35, 2.75, 3, { peak: 0.55 }); bank(F, u, 6.7, 2.6, 3); }
    }
    const eastDorm = (F, u) => { F.box(u - 1.3, u + 1.3, eave, eave + 2.0, -2.6, -0.2, { color: BUFF }); gable(F, u, 2.6, eave + 2, eave + 3.4, { depth: 2.6, out: -0.2, wall: BUFF, roof: DARK, trim: CREAM }); arched(F, u, eave + 0.5, 1.2, 1.9, { shape: 'round', dress: RED, out: -0.2 }); };
    eastDorm(e.E, e.E.L / 2);

    // --- west wing: sheriff's residence and jail, verdigris mansard with wall dormers
    const we = 10.3, w = faces(W, Y);
    blk(W, lo, Y + we, BUFF); mansard(W, Y + we, Y + 16.2, 3.1, COPPER);
    const wn = w.N, tu = wn.at(-1621);                       // u of the tower's west side
    base(wn, tu, wn.L); base(w.W, 0, w.W.L);
    strings(wn, tu, wn.L, [4.55, 8.0]); strings(w.W, 0, w.W.L, [4.55, 8.0]);
    const d1 = wn.at(-1624.4), d2 = wn.at(-1628.8), dw = 2.6;
    for (const [a, c] of [[tu, d1 - dw / 2 - 0.1], [d1 + dw / 2 + 0.1, d2 - dw / 2 - 0.1], [d2 + dw / 2 + 0.1, wn.L]]) cornice(wn, a, c, we);
    const dormer = (F, u, wall = BUFF) => {
      F.box(u - dw / 2, u + dw / 2, we - 1.4, we + 2.0, -3.2, 0.06, { color: wall });
      gable(F, u, dw, we + 2.0, we + 3.75, { depth: 4.2, out: 0.06, wall, roof: COPPER, trim: CREAM, tw: 0.38, over: 0.4 });
      F.box(u - 0.95, u + 0.95, we + 2.25, we + 2.5, 0.06, 0.14, { color: RED });
      for (const s of [-1, 1]) { const q = u + s * 0.6; F.window(q, we - 0.45, 0.8, 2.0, { arch: 0.12, frame: '#d6c89e', hood: RED, out: 0.07, mull: [1, 2], fw: 0.06 }); }
      F.box(u - 1.15, u + 1.15, we - 0.72, we - 0.53, 0.06, 0.2, { color: RED });
      F.panel(u - dw / 2, u + dw / 2, we + 1.2, we + 1.4, 0.065, { color: RED, noSnow: true });
    };
    dormer(wn, d1); dormer(wn, d2);
    sash(wn, tu + 0.95, 5.55, 0.8, 2.0); pair(wn, d1, 5.3, 0.9, 2.3); pair(wn, d2, 5.3, 0.9, 2.3); sash(wn, wn.L - 1.35, 5.3, 1.05, 2.4);
    pair(wn, d1, 1.75, 0.9, 2.35); pair(wn, d2, 1.75, 0.9, 2.3);
    // west end
    const ww = w.W, dW = 6.6;
    cornice(ww, 0, dW - dw / 2 - 0.1, we); cornice(ww, dW + dw / 2 + 0.1, ww.L, we); dormer(ww, dW);
    sash(ww, 2.4, 5.3, 0.95, 2.35); sash(ww, 2.4, 1.75, 0.95, 2.3); pair(ww, dW, 5.3, 0.85, 2.35); sash(ww, dW - 0.6, 1.75, 0.95, 2.3); sash(ww, 14, 5.3, 0.95, 2.35); pair(ww, 10.8, 5.3, 0.85, 2.3);
    ww.box(9.0, 12.6, lo - Y, 4.7, 0, 1.0, { color: BUFF }); ww.box(9.0, 12.6, lo - Y, 1.15, 0, 1.12, { color: STONE }); ww.box(8.8, 12.8, 4.3, 4.9, 0, 1.25, { color: CREAM });
    for (const u of [9.75, 10.8, 11.85]) ww.window(u, 1.8, 0.75, 2.3, { out: 1.0, frame: '#d6c89e', fw: 0.06 });
    // veranda at the west end of the front
    {
      const a = d2 - 2.2, c = wn.L - 0.1, dp = 2.3, y0 = 1.0, ph = 4.0;
      wn.box(a, c, lo - Y, y0, 0, dp, { color: STONE }); wn.box(a - 0.1, c + 0.1, y0, y0 + 0.12, 0, dp + 0.1, { color: '#9a8f7c' });
      const up = [wn.n[0] * 0.9, dp, wn.n[1] * 0.9];
      Q(wn._v(a - 0.25, ph + 0.9, 0), wn._v(c + 0.25, ph + 0.9, 0), wn._v(c + 0.25, ph + 0.25, dp + 0.35), wn._v(a - 0.25, ph + 0.25, dp + 0.35), up, { color: COPPER });
      wn.box(a - 0.15, c + 0.15, ph - 0.12, ph + 0.25, 0, dp + 0.25, { color: CREAM });
      const n = 5, us = Array.from({ length: n }, (_, i) => a + 0.15 + (c - a - 0.3) * i / (n - 1));
      us.forEach((u, i) => {
        wn.box(u - 0.09, u + 0.09, y0 + 0.1, ph - 0.1, dp - 0.18, dp, { color: CREAM });
        if (i < n - 1) {
          const v = us[i + 1], m = (u + v) / 2; // arched braces and balustrade
          for (const [p, q] of [[u, m], [v, m]]) wn._slab([[p, ph - 0.1], [p, ph - 0.75], [q, ph - 0.1]], dp - 0.12, dp - 0.04, { color: CREAM });
          if (i !== n - 3 + 2) { wn.box(u, v, y0 + 0.95, y0 + 1.05, dp - 0.14, dp - 0.04, { color: CREAM }); for (let k = u + 0.2; k < v; k += 0.22) wn.box(k - 0.035, k + 0.035, y0 + 0.15, y0 + 0.95, dp - 0.12, dp - 0.06, { color: CREAM }); }
        }
      });
      gable(wn, c - 1.1, 2.2, ph + 0.2, ph + 1.15, { depth: 1.7, out: dp + 0.25, wall: CREAM, roof: COPPER, trim: CREAM, over: 0.12 });
      wn.box(c - 2.0, c - 0.3, lo - Y, y0 * 0.66, dp, dp + 0.5, { color: STONE }); wn.box(c - 2.0, c - 0.3, lo - Y, y0 * 0.33, dp + 0.5, dp + 1.0, { color: STONE });
      sash(wn, c - 1.1, 1.2, 1.0, 2.5);
    }
    // side door with a braced hood beside the tower
    {
      const u = tu + 0.95; wn.door(u, { y: 1.0, h: 2.35, color: CREAM, glass: '#6d8790' });
      wn.box(u - 0.85, u + 0.85, 3.75, 3.95, 0, 1.7, { color: CREAM }); gable(wn, u, 1.7, 3.95, 4.7, { depth: 1.6, out: 1.65, wall: CREAM, roof: DARK, trim: CREAM, over: 0.12 });
      for (const s of [-0.75, 0.75]) wn.box(u + s - 0.07, u + s + 0.07, 1.0, 3.75, 1.5, 1.64, { color: CREAM });
    }

    // --- tower
    const t = faces(T, Y), TH = 19.0; blk(T, lo, Y + TH, BUFF);
    for (const k of ['N', 'W', 'E', 'S']) {
      const F = t[k], c = F.L / 2, from = k === 'N' || k === 'W' ? 0 : 17.6;
      if (!from) base(F, 0, F.L);
      for (const y of [8.35, 10.5, 15.1]) if (y > from) F.box(0, F.L, y, y + 0.3, 0, 0.07, { color: RED });
      const two = k === 'N' ? [c - 1.35, c + 1.35] : [c];
      for (const u of two) {
        if (k === 'N' || k === 'W') {
          if (k === 'N') { F.window(u, 6.0, 1.15, 2.25, { frame: '#d6c89e', mull: [1, 2], fw: 0.07 }); arched(F, u, 9.0, 1.05, 1.0, { shape: 'round', dress: RED, ring: 0.36, frame: '#d6c89e', rows: 1, sill: false }); }
        }
        arched(F, u, 12.4, 1.2, 3.55, { shape: 'round', dress: RED, ring: 0.36, frame: '#d6c89e', cols: 2, rows: 3, out: 0.02 });
        F.box(u - 0.85, u + 0.85, 12.1, 12.36, 0, 0.15, { color: RED });
      }
      // belfry: cream cornice broken by a gabled window, arcaded brackets and corner pendants
      arched(F, c, 17.75, 1.55, 2.75, { shape: 'round', dress: RED, ring: 0.42, frame: '#d6c89e', cols: 2, rows: 3, out: 0.32 });
      F.box(c - 1.35, c + 1.35, 17.5, 20.2, -0.4, 0.3, { color: BUFF });
      gable(F, c, 3.1, 20.1, 22.9, { depth: 2.6, out: 0.3, wall: BUFF, roof: TOP, trim: CREAM, tw: 0.5, proj: 0.3, over: 0.45 });
      const gx = F.P(c, 0.65); b.box({ x: gx[0], y: Y + 22.95, z: gx[1], w: 0.16, h: 0.75, d: 0.16, color: '#a98d58' });
      for (const s of [-1, 1]) {
        const a = c + s * 1.55, z = c + s * (F.L / 2 + 0.55), u0 = Math.min(a, z), u1 = Math.max(a, z);
        F.box(u0, u1, 18.95, 20.05, 0, 0.55, { color: CREAM }); F.box(u0, u1, 20.05, 20.3, 0, 0.75, { color: CREAM });
        F.box(u0 + (s > 0 ? 0 : 0.6), u1 - (s > 0 ? 0.6 : 0), 18.4, 18.95, 0, 0.3, { color: CREAM });
        const nn = [F.n[0], 0, F.n[1]];
        for (let i = 0; i < 3; i++) { const q = u0 + (u1 - u0) * (i + 0.5) / 3; Q(F._v(q - 0.2, 19.15, 0.57), F._v(q + 0.2, 19.15, 0.57), F._v(q, 19.8, 0.57), F._v(q, 19.8, 0.57), nn, { color: '#5f4a38', noSnow: true }); }
        const m = a + s * 0.22; F.box(m - 0.22, m + 0.22, 17.9, 20.9, 0, 0.5, { color: CREAM }); F.box(m - 0.14, m + 0.14, 17.4, 17.9, 0, 0.28, { color: CREAM });
      }
    }
    for (const x of [T[0], T[2]]) for (const z of [T[1], T[3]]) { // corner bartizans
      b.box({ x, y: Y + 18.3, z, w: 1.15, h: 0.75, d: 1.15, color: CREAM, bottom: true }); b.box({ x, y: Y + 17.6, z, w: 0.7, h: 0.7, d: 0.7, color: CREAM, bottom: true });
      b.box({ x, y: Y + 19.05, z, w: 1.5, h: 1.6, d: 1.5, color: CREAM, bottom: true }); slope([x - 0.8, z - 0.8, x + 0.8, z + 0.8], Y + 20.65, [x - 0.05, z - 0.05, x + 0.05, z + 0.05], Y + 21.7, { color: TOP });
    }
    const r0 = grow(T, 0.55), r1 = grow(T, -0.55), r2 = grow(T, -1.95), y0 = Y + 20.3, y1 = Y + 22.6, y2 = Y + 27.6;
    b.cap(R(...grow(T, 0.75)), y0, { color: CREAM }); slope(r0, y0, r1, y1, { color: TOP }); slope(r1, y1, r2, y2, { color: TOP });
    for (const [i, j, k, l] of [[0, 1, 0, 1], [2, 1, 2, 1], [0, 3, 0, 3], [2, 3, 2, 3]]) { // cream hips with crockets
      const rib = (A, ya, B, yb) => { for (let q = 0; q < 1; q += 0.1) { const p = [A[i] + (B[k] - A[i]) * q, A[j] + (B[l] - A[j]) * q]; b.box({ x: p[0], y: ya + (yb - ya) * q, z: p[1], w: 0.24, h: (yb - ya) * 0.1 + 0.02, d: 0.24, color: CREAM }); b.box({ x: p[0] + (i ? 0.1 : -0.1), y: ya + (yb - ya) * q, z: p[1] + (j > 1 ? 0.1 : -0.1), w: 0.2, h: 0.16, d: 0.2, color: CREAM }); } };
      rib(r0, y0, r1, y1); rib(r1, y1, r2, y2);
    }
    blk(grow(r2, 0.3), y2, y2 + 0.45, CREAM, { cap: '#6d6e70' }); b.cap(R(...grow(r2, 0.3)), y2, { color: CREAM, down: true });
    const rr = grow(r2, 0.2); for (const p of R(...rr)) post(p[0], p[1], y2 + 0.45, y2 + 1.35, 0.06, CREAM);
    for (const h of [0.95, 1.3]) for (const [p, q] of [[0, 1], [1, 2], [2, 3], [3, 0]]) { const A = R(...rr)[p], B = R(...rr)[q]; b.box({ x: (A[0] + B[0]) / 2, y: y2 + h, z: (A[1] + B[1]) / 2, w: Math.abs(A[0] - B[0]) + 0.05, h: 0.05, d: Math.abs(A[1] - B[1]) + 0.05, color: CREAM }); }
    const px = (T[0] + T[2]) / 2, pz = (T[1] + T[3]) / 2;
    b.cylinder({ x: px, y: y2 + 0.4, z: pz, r: 0.09, rTop: 0.05, h: 8.2, seg: 6, color: '#e8e8e6' });
    for (let i = 0; i < 7; i++) for (const s of [1, -1]) { const q = y2 + 6.6 + i * 0.22, z = pz + s * 0.012, z2 = pz + s * 0.012 + 0.12; Q([px + 0.08, q, z], [px + 2.7, q - 0.1, z2], [px + 2.7, q + 0.12, z2], [px + 0.08, q + 0.22, z], [0, 0, s], { color: i % 2 ? '#eeeae2' : '#a8323a', noSnow: true }); if (i > 2) Q([px + 0.08, q, z + s * 0.01], [px + 1.15, q - 0.04, z2 * 0.4 + z * 0.6 + s * 0.02], [px + 1.15, q + 0.18, z2 * 0.4 + z * 0.6 + s * 0.02], [px + 0.08, q + 0.22, z + s * 0.01], [0, 0, s], { color: '#2b3a63', noSnow: true }); }

    // sandstone entrance portal with a steep gable, stairs with cheek walls
    {
      const F = t.N, c = F.L / 2, d = 1.1;
      for (const s of [-1, 1]) { const u = c + s * 1.35; F.box(u - 0.42, u + 0.42, 1.15, 4.2, 0, d, { color: STONE }); F.box(u - 0.52, u + 0.52, 3.4, 3.7, 0, d + 0.12, { color: RED }); }
      F.box(c - 1.95, c + 1.95, 4.1, 4.9, 0, d + 0.1, { color: STONE });
      gable(F, c, 3.7, 4.9, 6.9, { depth: 1.2, out: d + 0.1, wall: STONE, roof: DARK, trim: RED, tw: 0.4, over: 0.25 });
      F.box(c - 0.9, c + 0.9, 5.0, 5.25, d + 0.1, d + 0.22, { color: RED });
      const g = F.P(c, d + 0.3); b.box({ x: g[0], y: Y + 6.95, z: g[1], w: 0.2, h: 0.6, d: 0.2, color: RED });
      arched(F, c, 1.2, 1.85, 3.0, { shape: 'round', glass: '#4b5c6b', frame: '#d6c89e', cols: 2, rows: 2, emit: 0.4, out: 0.1, sill: false });
      F.panel(c - 1.0, c + 1.0, 1.2, 4.2, 0.08, { color: '#3a2a26', noSnow: true });
      const bot = H(...F.P(c, 5.2)) - Y; // steps down to the plaza
      const n = 6; for (let i = 0; i < n; i++) F.box(c - 1.3, c + 1.3, lo - Y, 1.15 - (1.15 - bot) * i / n, d + i * 0.38, d + (i + 1) * 0.38, { color: '#a08a80' });
      for (const s of [-1, 1]) F.box(c + s * 1.65 - 0.33, c + s * 1.65 + 0.33, lo - Y, 1.5, d, d + 2.3, { color: STONE });
      F.box(c - 1.95, c + 1.95, lo - Y, 1.15, 0, d, { color: '#a08a80' });
      S.spots.downtownDoors.push(F.P(c, 3.8));
      const A = F.P(c - 1.3, d + 2.28), B = F.P(c + 1.3, 0);
      col(R(Math.min(A[0], B[0]), Math.min(A[1], B[1]), Math.max(A[0], B[0]), Math.max(A[1], B[1])), lo, Y + 0.6, '225431497');
    }

    // --- rear: flat-roofed south wings, red brick addition with a dark metal attic
    const SE = [-1605.8, -110.2, -1596.6, -100.2], AD = [-1633, -107.6, -1609.5, -100.4], BR = '#8a4636';
    blk(SE, lo, Y + 11.8, BUFF, { cap: '#7c7d7f' }); { const f = faces(SE, Y); for (const F of [f.E, f.S, f.W]) { base(F, 0, F.L); strings(F, 0, F.L, [5.75, 9.75]); cornice(F, 0, F.L, 11.8); } for (const u of [2.6, 7.2]) { bank(f.E, u, 2.35, 2.6, 2, { peak: 0.4 }); bank(f.E, u, 6.7, 2.5, 2); } bank(f.S, 4.6, 2.35, 2.6, 3, { peak: 0.4 }); bank(f.S, 4.6, 6.7, 2.5, 3); }
    blk(AD, lo, Y + 10.6, BR); slope(grow(AD, 0.15), Y + 10.6, grow(AD, -0.7), Y + 14.6, { color: '#4a4540' }); b.cap(R(...grow(AD, -0.7)), Y + 14.6, { color: '#75767a' });
    { const f = faces(AD, Y); f.S.windows({ n: 7, y: 5.6, w: 1.0, h: 1.5, frame: '#cfc8b8' }); f.S.windows({ n: 7, y: 2.6, w: 1.0, h: 1.5, frame: '#cfc8b8' }); f.S.band(4.6, 0.25, '#a86a54'); f.W.band(8.6, 0.25, '#a86a54'); f.W.windows({ us: [3.6], y: 5.6, w: 1.0, h: 1.5, frame: '#cfc8b8' }); }
    // colliders: the three masses and the tower
    col(R(...E), lo, Y + 17.5, '225431497'); col(R(...W), lo, Y + 16.3, '225431497'); col(R(...T), lo, y2 + 0.45, '225431497'); col(R(...SE), lo, Y + 11.8, '225431497'); col(R(...AD), lo, Y + 14.6, '225431497');
    // state marker
    { const F = face([-1626.6, -128.6, -1624.6, -128.5], 'N', H(-1625.6, -128.6)); F.sign({ u: 1, y: 0.75, w: 1.35, h: 1.5, text: ' HOUGHTON \n COUNTY \n COURTHOUSE ', bg: '#1f4a3a', fg: '#e6cf86', edge: '#e6cf86' }); for (const s of [0.25, 1.75]) F.box(s - 0.06, s + 0.06, -0.5, 2.3, 0, 0.12, { color: '#d9d9d5' }); }

    // county parking deck behind: one open concrete level (aerial photo)
    { const r = [-1637.7, -99.6, -1609.8, -79.3], top = 15.3, l = low(r), C = '#aaa69c', id = '997167436';
      blk(r, top - 0.75, top + 0.25, C, { cap: '#8b8c8e' }); b.cap(R(...r), top - 0.75, { color: '#77746d', down: true }); blk([r[0], -79.7, r[2], -79.3], l, top, C); blk([-1610.2, r[1], -1609.8, r[3]], l, top, C);
      for (let i = 0; i < 6; i++) for (const z of [-99.2, -89.5]) post(r[0] + 0.3 + i * 5.4, z, l, top - 0.75, 0.5, C); col(R(...r), top - 0.75, top + 0.25, id); col(R(r[0], -79.7, r[2], -79.3), l, top, id); }

    // sheriff's office next door: long, low, flat roofed (inferred detail)
    const s1 = [-1588.4, -121, -1570.2, -81.8], s2 = [-1586, -130.8, -1573.3, -121], sl = low(s2), sy = 10.0;
    for (const r of [s1, s2]) { blk(r, sl, sy + 4.4, '#b7a27c'); blk(grow(r, 0.35), sy + 4.4, sy + 5.0, '#d9d6cd', { cap: '#8c8d8e' }); b.cap(R(...grow(r, 0.35)), sy + 4.4, { color: '#d9d6cd', down: true }); col(R(...r), sl, sy + 5, '225431495'); }
    { const F = face(s2, 'N', sy); F.windows({ n: 3, u0: 5, y: 1.4, w: 1.9, h: 1.4, mull: [2, 1], frame: '#6b5a44' }); F.door(2.6, { y: 0.1 }); F.sign({ u: 6.4, y: 3.35, w: 5.2, h: 0.65, text: 'COUNTY SHERIFF', bg: '#d9d6cd', fg: '#3a342c' });
      const G = face(s1, 'W', sy); G.windows({ n: 9, y: 2.0, u0: 2, u1: 36, w: 1.5, h: 1.2, mull: [2, 1], frame: '#6b5a44' }); face(s1, 'E', sy).windows({ n: 9, y: 1.9, w: 1.5, h: 1.2, mull: [2, 1], frame: '#6b5a44' }); }
  }

  // ================================================================= Trinity Episcopal Church
  function trinity() {
    const Y = -3.7, BR = '#4f3931', ST = '#97675a', BASE = '#7e5348', RF = '#4b4d4c', id = '235892616';
    const T = [-1765.3, -221, -1759.2, -214.9], NV = [-1788.3, -214.9, -1759.4, -203], AI = [-1788.3, -220.4, -1765.3, -214.9];
    const lo = low([-1788, -221, -1759, -203]), G = { dress: ST, frame: '#8a7a6c', glass: '#52606c' };
    const sand = (F, a, c, top = 3.9) => { F.box(a, c, lo - Y, top, 0, 0.14, { color: BASE }); F.box(a, c, top, top + 0.22, 0, 0.24, { color: ST }); };
    const butt = (F, u, w, y1, o1, y2 = y1 * 0.62, o2 = o1 * 1.7) => { F.box(u - w / 2, u + w / 2, lo - Y, y2, 0, o2, { color: BR }); F.box(u - w / 2 - 0.04, u + w / 2 + 0.04, y2, y2 + 0.2, 0, o2 + 0.04, { color: ST }); F.box(u - w / 2, u + w / 2, y2 + 0.2, y1, 0, o1, { color: BR }); F.box(u - w / 2 - 0.06, u + w / 2 + 0.06, y1, y1 + 0.35, 0, o1 + 0.06, { color: ST }); F.box(u - w / 2 - 0.02, u + w / 2 + 0.02, lo - Y, 3.9, 0, o2 + 0.1, { color: BASE }); };
    // nave
    blk(NV, lo, Y + 8.6, BR); const E = face(NV, 'E', Y), wN = E.L, c = wN / 2;
    gable(E, c, wN, 8.6, 16.6, { depth: 28.9, wall: BR, roof: RF, trim: ST, tw: 0.42, over: 0.3, back: true });
    cross(-1759.2, Y + 16.7, -208.95, 1.9, ST, false);
    sand(E, 0, wN); butt(E, c - 2.35, 0.7, 10.2, 0.5); butt(E, c + 2.35, 0.7, 10.2, 0.5);
    arched(E, c, 5.4, 2.9, 6.6, { ...G, ring: 0.34, cols: 3, rows: 4, glass: '#7d8a93' });
    for (const s of [-1, 1]) arched(E, c + s * 4.2, 5.8, 1.1, 3.7, { ...G, ring: 0.28, rows: 4, glass: '#7d8a93' });
    for (const u of [c - 3.9, c, c + 3.7]) if (Y + 2.8 > H(...E.P(u, 1))) E.window(u, 1.7, 1.5, 1.1, { mull: [2, 1], frame: '#55483f', out: 0.14 });
    const WS = face(NV, 'S', Y); sand(WS, 0, WS.L, 5.2); for (let i = 0; i < 6; i++) { const u = 3 + i * 4.6; arched(WS, u, 5.9, 1.0, 2.4, { ...G, ring: 0.2 }); butt(WS, u + 2.3, 0.6, 7.6, 0.35, 6); }
    // clerestory and aisle along the avenue
    const N = face(NV, 'N', Y); for (let i = 0; i < 6; i++) { const u = N.at(-1768.2 - i * 3.5); N.window(u, 7.15, 1.9, 1.0, { mull: [3, 1], frame: '#e6e1d4', glass: '#6b7780', fw: 0.12 }); }
    blk(AI, lo, Y + 5.6, BR); const A = face(AI, 'N', Y);
    Q(A._v(-0.1, 5.45, 0.45), A._v(A.L + 0.35, 5.45, 0.45), A._v(A.L + 0.35, 7.0, -5.5), A._v(-0.1, 7.0, -5.5), [0, 1, -0.3], { color: RF });
    A.box(-0.1, A.L + 0.35, 5.25, 5.45, 0, 0.45, { color: '#6a6660' });
    { const F = face(AI, 'W', Y); F._slab([[0, 5.6], [F.L, 5.6], [F.L, 6.95]], -0.4, 0, { color: BR }); }
    sand(A, 0, A.L, 2.9);
    const gu = A.at(-1777.6);
    for (const x of [-1767.4, -1770.8, -1774.2, -1784, -1787]) { const u = A.at(x); A.window(u, 3.8, 1.15, 1.15, { frame: ST, fw: 0.2, mull: [2, 1], glass: '#6d7780' }); if (x > -1786) butt(A, u + 1.7, 0.6, 4.3, 0.45, 2.9); if (x !== -1770.8) A.window(u, 1.1, 0.9, 1.0, { frame: '#55483f', out: 0.14, mull: [1, 1] }); }
    // cross gablet with paired lancets
    A.box(gu - 2.2, gu + 2.2, lo - Y, 5.7, -3, 0.35, { color: BR }); A.box(gu - 2.22, gu + 2.22, lo - Y, 2.9, 0, 0.45, { color: BASE });
    gable(A, gu, 4.4, 5.7, 9.6, { depth: 6.2, out: 0.35, wall: BR, roof: RF, trim: ST, tw: 0.35, over: 0.25 });
    for (const s of [-0.62, 0.62]) arched(A, gu + s, 4.1, 0.8, 3.0, { ...G, ring: 0.18, out: 0.36, glass: '#7d8a93' });
    A.window(gu, 1.0, 1.3, 1.3, { frame: '#e6e1d4', out: 0.46, mull: [2, 1] });
    { const u = A.at(-1781.6); A.door(u, { y: Math.max(0, A.ground(u)), color: '#8b2f2a', glass: '#5a2220', out: 0.15 }); A.awning({ u0: u - 0.9, u1: u + 0.9, y: 3.2, drop: 0.5, depth: 1.0, valance: 0.12, color: '#474b48' }); }
    { const p = [-1783.2, -216.2]; b.box({ x: p[0], y: Y + 5, z: p[1], w: 1.0, h: 9.0, d: 1.3, color: BR }); b.box({ x: p[0], y: Y + 14, z: p[1], w: 1.15, h: 0.3, d: 1.45, color: ST }); b.cylinder({ x: p[0], y: Y + 14.3, z: p[1], r: 0.25, h: 0.7, color: '#8d9194' }); }
    // tower
    blk(T, lo, Y + 21.6, BR, { cap: '#777' }); const t = faces(T, Y);
    for (const k of ['N', 'E', 'W', 'S']) {
      const F = t[k], m = F.L / 2, lowIt = k === 'N' || k === 'E';
      if (lowIt) sand(F, 0, F.L);
      for (const y of [14.0, 15.7, 20.4]) F.box(-0.1, F.L + 0.1, y, y + 0.28, 0, 0.18, { color: ST });
      for (let i = 0; i < 5; i++) F.panel(m - 2.3 + i * 0.98, m - 1.72 + i * 0.98, 14.6, 15.35, 0.02, { color: '#3e2822', noSnow: true });
      arched(F, m, 16.0, 1.75, 3.9, { dress: ST, ring: 0.36, louver: '#6f6a62', glass: '#2a2523', cols: 2, frame: ST });
      if (lowIt) {
        for (const s of [-0.92, 0.92]) arched(F, m + s, 6.0, 0.95, 3.6, { ...G, ring: 0.26, rows: 3, glass: k === 'N' ? '#7d8a93' : GL });
        F.panel(m - 0.4, m + 0.4, 10.6, 12.1, 0.05, { color: ST, noSnow: true }); F.panel(m - 0.18, m + 0.18, 10.95, 11.6, 0.07, { color: GL, noSnow: true });
      }
      // stepped crenellation
      F.parapet([[0.5, F.L - 0.5, 22.0]], 21.6, BR, 0.4);
      for (const [a, d, h] of [[m - 1.45, m + 1.45, 22.7], [m - 0.8, m + 0.8, 23.2]]) F.parapet([[a, d, h]], 21.6, BR, 0.42);
      for (const [a, d, h] of [[m - 0.9, m + 0.9, 23.2], [m - 1.55, m - 0.8, 22.7], [m + 0.8, m + 1.55, 22.7], [0.5, m - 1.45, 22.0], [m + 1.45, F.L - 0.5, 22.0]]) F.box(a, d, h, h + 0.17, -0.5, 0.1, { color: ST });
      for (const s of [0, 1]) { const u = s ? F.L - 0.42 : 0.42; F.box(u - 0.42, u + 0.42, lo - Y, s && !lowIt ? 21 : 21.6, 0, 0.3, { color: BR }); if (lowIt) F.box(u - 0.46, u + 0.46, lo - Y, 3.9, 0, 0.44, { color: BASE }); }
    }
    [[T[2], T[1], 25.2], [T[0], T[1], 24.3], [T[2], T[3], 24.3], [T[0], T[3], 24.3]].forEach(([x, z, h]) => { // corner pinnacles with little gabled caps
      const cx = x + (x > -1762 ? -0.3 : 0.3), cz = z + (z < -218 ? 0.3 : -0.3);
      b.box({ x: cx, y: Y + 20.4, z: cz, w: 1.05, h: h - 20.4, d: 1.05, color: BR }); b.box({ x: cx, y: Y + h, z: cz, w: 1.3, h: 0.16, d: 1.3, color: ST, bottom: true });
      const r = [cx - 0.65, cz - 0.65, cx + 0.65, cz + 0.65]; slope(r, Y + h + 0.16, [cx, cz, cx, cz], Y + h + 0.95, { color: ST });
    });
    { const F = t.N, u = 1.7; F.door(u, { y: Math.max(0.05, F.ground(u)), color: '#7d2a27', glass: '#5a2220', w: 1.2, h: 2.4, out: 0.16 }); }
    // porch on the uphill corner: red doors in a sandstone arch under a half-timbered hood
    const P = [-1766, -203, -1760.2, -199.6], py = 4.1, pf = face(P, 'E', Y); blk(P, lo, Y + 7.4, BR);
    gable(pf, pf.L / 2, pf.L + 0.5, 7.4, 9.4, { depth: 5.6, out: 1.4, wall: '#d9d0c4', roof: RF, trim: '#4a3230', over: 0.35 });
    for (let i = 0; i < 5; i++) { const u = pf.L * (i + 0.5) / 5; pf.panel(u - 0.06, u + 0.06, 7.45, 8.6 - Math.abs(i - 2) * 0.4, 1.42, { color: '#4a3230', noSnow: true }); }
    for (const u of [0.1, pf.L - 0.1]) pf._slab([[u - 0.1, 5.4], [u + 0.1, 5.4], [u + 0.1, 7.4], [u - 0.1, 7.4]], 0, 1.3, { color: '#4a3230' });
    arched(pf, pf.L / 2, py, 2.0, 3.0, { dress: ST, ring: 0.4, glass: '#8e2f33', frame: '#6d2226', cols: 2, rows: 1, emit: 0.05, sill: false });
    pf.box(-1, pf.L + 0.2, lo - Y, py, 0, 1.9, { color: '#93503c' }); S.spots.downtownDoors.push(pf.P(pf.L / 2, 1));
    E.sign({ u: 0.75, y: 4.3, w: 1.15, h: 1.55, text: 'TRINITY\nEPISCOPAL\nCHURCH', bg: '#20382f', fg: '#eee9dc', out: 0.2 });
    // parish hall on the west end
    const PH = [-1802.7, -215, -1788.3, -205.4], PS = [-1802.7, -205.4, -1784.8, -199.3], HB = '#6d4338';
    blk(PH, lo, Y + 7.6, HB); blk(grow(PH, 0.12), Y + 7.6, Y + 8.0, ST, { cap: '#8a8a88' }); blk(PS, lo, Y + 8.6, HB);
    { const F = face(PS, 'W', Y); gable(F, F.L / 2, F.L, 8.6, 10.6, { depth: 17.9, wall: HB, roof: '#6a6560', trim: '#8c3b36', over: 0.25, back: true });
      const n = face(PH, 'N', Y); sand(n, 0, n.L, 2.2); n.windows({ n: 4, y: 3.7, w: 0.9, h: 1.8, frame: ST, glass: '#4c5862' }); n.windows({ n: 4, y: 0.95, w: 0.9, h: 1.0, frame: '#55483f', out: 0.14 });
      const w = face(PH, 'W', Y); w.windows({ us: [2.2, 7], y: 3.9, w: 2.4, h: 1.6, frame: '#e8e3d6', glass: '#93a0a6', mull: [2, 2] }); arched(w, 4.6, 4.2, 0.9, 2.2, { ...G, shape: 'round' }); }
    col(R(...T), lo, Y + 21.6, id); col(R(...NV), lo, Y + 13, id); col(R(...AI), lo, Y + 6.2, id); col(R(...P), lo, Y + 8.4, id); col(R(...PH), lo, Y + 8, id); col(R(...PS), lo, Y + 9.4, id);
    { const A2 = pf.P(-1, 1.9), B2 = pf.P(pf.L + 0.2, 0); col(R(Math.min(A2[0], B2[0]), Math.min(A2[1], B2[1]), Math.max(A2[0], B2[0]), Math.max(A2[1], B2[1])), lo, Y + py, id); }
  }

  // ================================================================= Grace United Methodist Church
  function grace() {
    const Y = -2.7, ST = '#a9553d', TR = '#8d3430', BR = '#b0694c', RF = '#7d837c', id = '224158827', FR = '#4b4640', SG = '#4c5a66';
    const T = [-1453.7, -221, -1448, -215.3], B = [-1453.5, -220.8, -1426.2, -206], lo = low([-1454, -221, -1426, -206]);
    const rough = (F, a, c, y0, y1) => { for (let y = y0; y < y1; y += 1.35) F.box(a, c, y, y + 0.1, 0, 0.04, { color: '#a04f38' }); }; // coursed sandstone
    const vous = (F, u, y, r, d) => { for (let i = 0; i <= 12; i++) { const a = Math.PI * i / 12, q = a + 0.02, k = (v, e) => [u - Math.cos(v) * e, y + Math.sin(v) * e]; F._slab([k(q - 0.09, r), k(q - 0.09, r + d), k(q + 0.09, r + d), k(q + 0.09, r)], 0, 0.05, { color: i % 2 ? '#b0604a' : '#9f4d38' }); } };
    blk(B, lo, Y + 9.4, ST); const f = faces(B, Y);
    // main roof: ridge east-west, hipped at the east end, gabled over the west window
    const zr = -210.8, yr = 15.2; { const x0 = -1453.3, x1 = -1426, xr = -1433;
      Q([x0, Y + 9.3, -221.2], [x1 + 0.3, Y + 9.3, -221.2], [xr, Y + yr, zr], [x0, Y + yr, zr], [0, 1, -0.5], { color: RF });
      Q([x0, Y + 9.3, -205.6], [x1 + 0.3, Y + 9.3, -205.6], [xr, Y + yr, zr], [x0, Y + yr, zr], [0, 1, 0.8], { color: RF });
      Q([x1 + 0.3, Y + 9.3, -221.2], [x1 + 0.3, Y + 9.3, -205.6], [xr, Y + yr, zr], [xr, Y + yr, zr], [1, 0.7, 0], { color: RF }); }
    // west gable beside the tower
    const Wg = [-1454.1, -215.3, -1453, -205.9], g = face(Wg, 'W', Y), gc = g.at(zr);
    blk([-1454.1, -215.3, -1450, -205.9], lo, Y + 8.4, ST); gable(g, gc, 9.6, 8.6, 15.6, { depth: 1.2, wall: ST, roof: RF, trim: TR, tw: 0.3, over: 0.15 }); rough(g, 0, g.L, 1.3, 8.4);
    { const p = g.P(gc, 0); b.box({ x: p[0], y: Y + 15.6, z: p[1], w: 0.3, h: 0.5, d: 0.3, color: ST }); }
    arched(g, gc - 0.4, 6.0, 3.3, 5.4, { shape: 'round', glass: SG, frame: FR, cols: 3, rows: 3 }); vous(g, gc - 0.4, 9.75, 1.72, 1.5);
    arched(g, gc + 3.4, 5.9, 1.4, 1.7, { shape: 'round', glass: SG, frame: FR }); vous(g, gc + 3.4, 6.9, 0.75, 0.6);
    for (let i = 0; i < 3; i++) g.window(1.8 + i * 1.6, 2.0, 1.05, 2.0, { frame: FR, mull: [1, 2], sill: ST });
    // avenue side
    const N = f.N, tl = N.at(-1448); rough(N, 0, tl, -1, 9.3); N.box(0, tl, 9.1, 9.4, 0, 0.35, { color: TR }); N.box(0, tl, 4.4, 4.65, 0, 0.12, { color: ST });
    const cg = N.at(-1439), cw = 9.4;
    N.box(cg - cw / 2, cg + cw / 2, lo - Y, 9.4, 0, 0.5, { color: ST }); rough(face([B[0], B[1] - 0.5, B[2], B[3]], 'N', Y), cg - cw / 2, cg + cw / 2, 0, 9.3);
    gable(N, cg, cw, 9.4, 14.6, { depth: 7, out: 0.5, wall: ST, roof: RF, trim: TR, tw: 0.3, over: 0.2 });
    const M = { shape: 'round', glass: SG, frame: FR, out: 0.5 };
    arched(N, cg, 5.2, 3.0, 5.6, { ...M, cols: 3, rows: 3 }); { const n2 = face([B[0], B[1] - 0.5, B[2], B[3]], 'N', Y); vous(n2, cg, 9.3, 1.55, 1.0); }
    for (const s of [-3.4, 3.4]) arched(N, cg + s, 5.4, 1.0, 2.9, M);
    for (const u of [cg + 5.6, cg + 7.2]) arched(N, u, 5.4, 1.0, 2.9, { ...M, out: 0 }); for (const u of [1.6, 3.6]) arched(N, u, 5.6, 1.0, 2.7, { ...M, out: 0 });
    for (const u of [cg - 2.4, cg - 0.8, cg + 0.8, cg + 2.4]) if (N.ground(u) < 3) N.window(u, 2.3, 1.0, 1.7, { frame: FR, out: 0.5, sill: ST });
    for (const u of [cg + 5.6, cg + 7.0]) N.window(u, 1.6, 1.0, 2.0, { frame: FR, sill: ST });
    f.E.windows({ n: 4, y: 6.2, w: 1.1, h: 2.2, arch: 0.5, frame: FR }); f.E.box(0, f.E.L, 9.1, 9.4, 0, 0.35, { color: TR }); rough(f.E, 0, f.E.L, 4, 9);
    // tower
    blk(T, lo, Y + 14.6, ST); const t = faces(T, Y);
    b.cap(R(...T), Y + 14.9, { color: '#666' });
    for (const k of ['N', 'W', 'E', 'S']) {
      const F = t[k], m = F.L / 2, ln = F.L;
      if (k === 'N' || k === 'W') { rough(F, 0, ln, 0.2, 14.4); for (const s of [-0.62, 0.62]) arched(F, m + s, 5.9, 0.85, 5.6, { shape: 'round', glass: SG, frame: FR, rows: 5 }); F.box(m - 1.3, m + 1.3, 5.55, 5.85, 0, 0.16, { color: '#8a4a38' }); vous(F, m, 11.0, 1.35, 0.7); }
      if (k === 'N') for (const u of [m - 1.3, m + 1.3]) F.window(u, 2.1, 0.8, 1.1, { frame: FR, sill: ST, mull: [1, 1] });
      for (const [y, h, d] of [[14.4, 0.4, 0.22], [14.8, 0.4, 0.4], [18.9, 0.45, 0.2], [19.35, 0.35, 0.35], [19.7, 0.4, 0.55]]) F.box(-d, ln + d, y, y + h, 0, d, { color: TR });
      // open belfry: corner piers, middle pier, arches
      F.box(0, 0.95, 15.2, 18.9, -0.8, 0, { color: ST }); F.box(ln - 0.95, ln, 15.2, 18.9, -0.8, 0, { color: ST }); F.box(m - 0.25, m + 0.25, 15.2, 17.9, -0.55, -0.02, { color: ST });
      for (const s of [-1, 1]) { // spandrels over each opening
        const a = s < 0 ? 0.95 : m + 0.25, c = s < 0 ? m - 0.25 : ln - 0.95, r = (c - a) / 2, u = (a + c) / 2, Z = 8;
        for (let i = 0; i < Z; i++) { const x0 = -1 + 2 * i / Z, x1 = -1 + 2 * (i + 1) / Z, h0 = 17.2 + r * Math.sqrt(1 - x0 * x0), h1 = 17.2 + r * Math.sqrt(1 - x1 * x1); F._slab([[u + r * x0, h0], [u + r * x1, h1], [u + r * x1, 18.9], [u + r * x0, 18.9]], -0.5, 0, { color: ST }); }
      }
      F.box(m - 0.25, m + 0.25, 17.2, 18.9, -0.5, 0, { color: ST }); F.box(0.9, ln - 0.9, 15.2, 15.7, -0.3, -0.02, { color: ST });
    }
    { const c = [(T[0] + T[2]) / 2, (T[1] + T[3]) / 2], PL = '#c9c8bf'; b.cap(R(...T), Y + 18.9, { color: '#5b3a30', down: true });
      slope(grow(T, 0.5), Y + 20.1, [c[0] - 1.9, c[1] - 1.9, c[0] + 1.9, c[1] + 1.9], Y + 22.6, { color: PL }); slope([c[0] - 1.9, c[1] - 1.9, c[0] + 1.9, c[1] + 1.9], Y + 22.6, [c[0] - 0.25, c[1] - 0.25, c[0] + 0.25, c[1] + 0.25], Y + 26.4, { color: PL });
      b.box({ x: c[0], y: Y + 26.4, z: c[1], w: 0.7, h: 0.18, d: 0.7, color: PL, bottom: true }); cross(c[0], Y + 26.5, c[1], 1.5, '#c8cbcc', false);
      b.cylinder({ x: c[0], y: Y + 16, z: c[1], r: 0.75, rTop: 0.35, h: 0.95, seg: 12, color: '#55503f' }); }
    { const F = t.W, u = F.L / 2 + 0.3, gy = F.ground(u, 1); arched(F, u, Math.max(gy, 0.3), 1.8, 3.1, { shape: 'round', glass: '#b98032', frame: '#6b4a22', cols: 2, rows: 1, emit: 0.05, sill: false }); vous(F, u, Math.max(gy, 0.3) + 2.2, 0.95, 0.75); F.box(u - 1.2, u + 1.2, gy - 1, Math.max(gy, 0.3), 0, 1.3, { color: '#a3a5a6' }); S.spots.downtownDoors.push(F.P(u, 1.8)); }
    // brick entrance wing with the big arched porch, uphill
    const A = [-1453.4, -206, -1426.2, -189.6], y2 = 5.6, a = face(A, 'W', Y), al = low(A);
    blk(A, al, Y + y2 + 3.4, BR);
    Q([A[0] - 0.5, Y + y2 + 3.1, A[1]], [A[0] - 0.5, Y + y2 + 3.1, A[3] + 0.3], [-1446.5, Y + y2 + 7, A[3] + 0.3], [-1446.5, Y + y2 + 7, A[1]], [-1, 1, 0], { color: RF });
    Q([-1440, Y + y2 + 3.6, A[1]], [-1440, Y + y2 + 3.6, A[3] + 0.3], [-1446.5, Y + y2 + 7, A[3] + 0.3], [-1446.5, Y + y2 + 7, A[1]], [1, 1, 0], { color: RF });
    b.cap(R(-1440, A[1], A[2], A[3]), Y + y2 + 3.6, { color: '#c4c2ba' }); b.walls(R(-1440, A[1], A[2], A[3]), Y + y2 + 3.4, Y + y2 + 3.6, { color: BR });
    { const s = face(A, 'S', Y); s._slab([[0, y2 + 3.4], [13.4, y2 + 3.4], [6.9, y2 + 7]], -0.4, 0, { color: BR }); s.windows({ n: 5, u0: 9, y: y2 + 1.2, w: 1.2, h: 1.4 }); }
    a.box(0, a.L, y2 + 2.9, y2 + 3.15, 0, 0.5, { color: TR });
    a.sign({ u: 1.75, y: y2 + 1.35, w: 2.7, h: 0.85, text: 'Grace United\nMethodist Church', bg: BR, fg: '#e5c27a', out: 0.05, edge: BR, font: 'Georgia, serif' });
    { // portal block: gabled brick front with a deep arch and a round window
      const P = [-1456.9, -202.1, -1452, -195.1], p = face(P, 'W', Y), m = p.L / 2, r = 1.9, ys = y2 + 3.1, D = -2.2, n = [-1, 0, 0]; const pl = low(P);
      p.box(0, m - r, pl - Y, y2 + 5.4, -4.9, 0, { color: BR }); p.box(m + r, p.L, pl - Y, y2 + 5.4, -4.9, 0, { color: BR });
      const Z = 12; for (let i = 0; i < Z; i++) {
        const x0 = -1 + 2 * i / Z, x1 = -1 + 2 * (i + 1) / Z, h0 = ys + r * Math.sqrt(1 - x0 * x0), h1 = ys + r * Math.sqrt(1 - x1 * x1), u0 = m + r * x0, u1 = m + r * x1;
        Q(p._v(u0, h0, 0), p._v(u1, h1, 0), p._v(u1, y2 + 5.4, 0), p._v(u0, y2 + 5.4, 0), n, { color: BR });
        Q(p._v(u0, h0, 0), p._v(u1, h1, 0), p._v(u1, h1, D), p._v(u0, h0, D), [0, -1, 0], { color: '#c88866', noSnow: true });
      }
      gable(p, m, p.L, y2 + 5.4, y2 + 8.2, { depth: 7.5, wall: BR, roof: RF, trim: TR, tw: 0.3, over: 0.2 });
      p.panel(m - r, m + r, pl - Y, y2 + 5.4, D, { color: '#b8775a', noSnow: true }); p.panel(m - 1.5, m + 1.5, y2, y2 + 2.3, D + 0.03, { color: '#2e2f33', noSnow: true });
      for (const s of [-1, 1]) p.panel(m + s * 0.75 - 0.62, m + s * 0.75 + 0.62, y2 + 0.15, y2 + 2.2, D + 0.05, { color: '#566470', noSnow: true, emit: 0.4 });
      const cy = y2 + 3.7, ring = (rr, k, o) => { for (let i = 0; i < 16; i++) { const q = i / 16 * 2 * Math.PI, w = (i + 1) / 16 * 2 * Math.PI, c = p._v(m, cy, k); Q(c, p._v(m + Math.cos(q) * rr, cy + Math.sin(q) * rr, k), p._v(m + Math.cos(w) * rr, cy + Math.sin(w) * rr, k), p._v(m + Math.cos(w) * rr, cy + Math.sin(w) * rr, k), n, o); } };
      ring(1.15, D + 0.03, { color: '#8a4a38', noSnow: true }); ring(1.0, D + 0.05, { color: '#56708a', noSnow: true, emit: 0.3 }); ring(0.35, D + 0.07, { color: '#a87a6a', noSnow: true });
      for (let i = 0; i < 4; i++) { const q = i * Math.PI / 4, s = Math.sin(q) * 0.98, c = Math.cos(q) * 0.98, e = 0.035; Q(p._v(m - c - s * e, cy - s + c * e, D + 0.08), p._v(m - c + s * e, cy - s - c * e, D + 0.08), p._v(m + c + s * e, cy + s - c * e, D + 0.08), p._v(m + c - s * e, cy + s + c * e, D + 0.08), n, { color: '#3c3a38', noSnow: true }); }
      S.spots.downtownDoors.push(p.P(m, 1.5)); col(R(...P), pl, Y + y2 + 6, id);
    }
    { // roadside sign board
      const x = -1455.6, z = -211.8, gy = H(x, z), F = face([x, z - 1.7, x + 0.1, z + 1.7], 'W', gy); F.sign({ u: 1.7, y: 1.5, w: 3.4, h: 1.5, text: 'Grace United\nMethodist Church\nSUNDAY WORSHIP 10 AM', scale: [1, 1, 0.7], bg: '#f0efe9', fg: '#7d2a30', border: '#8a8d92' }); for (const u of [0.1, 3.3]) F.box(u - 0.07, u + 0.07, -0.6, 3.05, -0.05, 0.1, { color: '#6d7075' }); }
    col(R(...T), lo, Y + 14.9, id); col(R(...B), lo, Y + 12, id); col(R(...A), al, Y + y2 + 4.5, id);
  }

  // ================================================================= St Ignatius Loyola
  function ignatius() {
    const Y = 15.0, ST = '#8f4334', DK = '#7a3629', RF = '#4e403a', CU = '#4d8c79', WH = '#e2dfd5', id = '224160220', GW = { glass: '#93a1a8', frame: '#d9d6cb' };
    const NA = [-1337.7, -141.7, -1321.2, -130.6], NV = [-1337.2, -130.6, -1321.7, -92.2], FB = [-1337.8, -130.6, -1321.1, -124.6], TR = [-1342.6, -106.5, -1316.2, -92.2], T = [-1332.6, -133.8, -1326.2, -127.4];
    const lo = low([-1343, -142, -1313, -92]), eave = 13, X = -1329.45, PK = 21.4;
    const corbel = (F, u0, u1, y) => { F.box(u0, u1, y - 0.3, y, 0, 0.4, { color: DK }); F.box(u0, u1, y - 0.95, y - 0.72, 0, 0.14, { color: DK }); for (let u = u0 + 0.35; u < u1; u += 0.7) F.box(u - 0.14, u + 0.14, y - 0.72, y - 0.3, 0, 0.26, { color: DK }); };
    const butt = (F, u, y) => { F.box(u - 0.42, u + 0.42, lo - Y, y * 0.62, 0, 1.0, { color: ST }); const s = (y0, k0, k1) => { Q(F._v(u - 0.46, y0, k0), F._v(u + 0.46, y0, k0), F._v(u + 0.46, y0 + 0.8, k1), F._v(u - 0.46, y0 + 0.8, k1), [F.n[0], 1, F.n[1]], { color: '#a4604c' }); for (const e of [-0.42, 0.42]) Q(F._v(u + e, y0, k1), F._v(u + e, y0, k0), F._v(u + e, y0 + 0.8, k1), F._v(u + e, y0 + 0.8, k1), [F.t[0] * e, 0, F.t[1] * e], { color: ST }); };
      s(y * 0.62, 1.05, 0.5); F.box(u - 0.42, u + 0.42, y * 0.62, y - 0.8, 0, 0.55, { color: ST }); s(y - 0.8, 0.6, 0); };
    blk(NV, lo, Y + eave, ST); blk(FB, lo, Y + eave + 0.3, ST); blk(TR, lo, Y + eave, ST);
    // roofs: long nave ridge, hipped towards the tower, cross gables over the transept
    { const r = grow(NV, 0.4), ry = Y + PK; // hip at the north end
      Q([r[0], Y + eave, -124.6], [r[0], Y + eave, r[3]], [X, ry, r[3]], [X, ry, -124.6], [-1, 1, 0], { color: RF }); Q([r[2], Y + eave, -124.6], [r[2], Y + eave, r[3]], [X, ry, r[3]], [X, ry, -124.6], [1, 1, 0], { color: RF });
      const f = grow(FB, 0.45), yb = Y + eave + 0.3;
      Q([f[0], yb, f[1]], [f[2], yb, f[1]], [X, ry + 0.2, -125.6], [X, ry + 0.2, -125.6], [0, 1, -1], { color: RF }); for (const s of [0, 2]) { Q([f[s], yb, f[1]], [f[s], yb, f[3]], [X, ry + 0.2, f[3]], [X, ry + 0.2, -125.6], [s ? 1 : -1, 1, 0], { color: RF }); }
      Q([f[0], yb, f[3]], [f[2], yb, f[3]], [X, ry + 0.2, f[3]], [X, ry + 0.2, f[3]], [0, 0, 1], { color: RF });
      const s = face(NV, 'S', Y); s._slab([[0, eave], [s.L, eave], [s.L / 2, PK - 0.1]], -0.4, 0, { color: ST }); }
    const w = faces(NV, Y), t = faces(TR, Y), fb = faces(FB, Y);
    for (const k of ['W', 'E']) {
      const F = w[k], G = t[k], P = fb[k];
      const m = G.L / 2; gable(G, m, G.L, eave, PK - 0.4, { depth: 13.2, wall: ST, roof: RF, trim: '#5a5048', tw: 0.5, over: 0.25 });
      { const c = G.P(m, 0); cross(c[0], Y + PK - 0.2, c[1], 1.7, '#4e4c48', false); }
      arched(G, m, 7.6, 2.9, 6.8, { ...GW, dress: DK, ring: 0.3, cols: 2, rows: 5 }); G.panel(m - 0.12, m + 0.12, 16.2, 18, 0.03, { color: '#2e2523', noSnow: true });
      for (const u of [m - 3.6, m + 3.6]) butt(G, u, 11.6); for (const u of [0.45, G.L - 0.45]) { butt(G, u, 12.6); const c = G.P(u, 0); b.box({ x: c[0], y: Y + 12.6, z: c[1], w: 0.8, h: 2.0, d: 0.8, color: '#4b423d' }); slope([c[0] - 0.5, c[1] - 0.5, c[0] + 0.5, c[1] + 0.5], Y + 14.6, [c[0], c[1], c[0], c[1]], Y + 15.8, { color: '#4b423d' }); }
      const zs = [-122.1, -117.6, -113.1, -108.7]; for (const z of zs) { const u = F.at(z); arched(F, u, 6.1, 1.75, 5.6, { ...GW, dress: DK, ring: 0.24, cols: 2, rows: 5 }); if (z > -122) butt(F, F.at(z - 2.25), 11.2); }
      corbel(F, F.at(k === 'W' ? -124.6 : -106.5), F.at(k === 'W' ? -106.5 : -124.6), eave);
      arched(P, P.L / 2, 5.6, 2.0, 6.7, { ...GW, dress: DK, ring: 0.28, cols: 2, rows: 5 }); butt(P, 0.5, 11.6); butt(P, P.L - 0.5, 11.6); corbel(P, 0, P.L, eave + 0.3);
      for (const z of [-120, -111]) if (H(...F.P(F.at(z), 1)) < Y + 3.2) F.window(F.at(z), 3.3, 1.5, 0.8, { frame: '#d9d6cb', mull: [3, 1], out: 0.02 });
    }
    corbel(fb.N, 0, fb.N.L, eave + 0.3); for (const u of [2.0, 3.6, fb.N.L - 3.6, fb.N.L - 2.0]) arched(fb.N, u, 9.1, 0.9, 2.5, { ...GW, dress: DK, ring: 0.2 });
    cross(X, Y + PK + 0.2, -125.6, 1.8, '#4e4c48');
    { const z = -103.5; b.box({ x: X, y: Y + PK - 1, z, w: 1.8, h: 2.0, d: 1.8, color: RF }); b.box({ x: X, y: Y + PK + 1, z, w: 1.2, h: 1.8, d: 1.2, color: '#5e6660' }); slope([X - 0.85, z - 0.85, X + 0.85, z + 0.85], Y + PK + 2.8, [X, z, X, z], Y + PK + 5.4, { color: '#474240' }); cross(X, Y + PK + 5.3, z, 0.8, '#4e4c48', false); }
    // tower
    blk(T, lo, Y + 24.5, ST); const tw = faces(T, Y);
    for (const k of ['N', 'E', 'W', 'S']) {
      const F = tw[k], m = F.L / 2;
      arched(F, m, 17.2, 2.5, 8.6, { louver: '#ddd8c8', glass: '#3a3230', dress: DK, ring: 0.22, frame: '#ddd8c8', cols: 3 });
      if (k !== 'S') arched(F, m, k === 'N' ? 9.4 : 12.4, 2.0, k === 'N' ? 5.0 : 3.4, { ...GW, dress: DK, ring: 0.26, cols: 2, rows: 4 });
      F.box(0, F.L, 16.3, 16.6, 0, 0.2, { color: DK }); for (let u = 0.9; u < F.L - 0.6; u += 0.75) F.box(u - 0.14, u + 0.14, 15.8, 16.3, 0, 0.16, { color: DK });
      for (const u of [0.5, F.L - 0.5]) { F.box(u - 0.5, u + 0.5, lo - Y, 15.4, 0, 1.0, { color: ST }); Q(F._v(u - 0.52, 15.4, 1.02), F._v(u + 0.52, 15.4, 1.02), F._v(u + 0.52, 16.4, 0.45), F._v(u - 0.52, 16.4, 0.45), [F.n[0], 1, F.n[1]], { color: '#a4604c' }); F.box(u - 0.5, u + 0.5, 15.4, 23.2, 0, 0.45, { color: ST });
        F.box(u - 0.55, u + 0.55, 23.2, 24.6, 0, 0.55, { color: CU }); }
      // copper gablet over each louver
      gable(F, m, F.L - 0.6, 23.9, 27.9, { depth: 3.2, out: 0.1, wall: ST, roof: CU, trim: CU, tw: 0.75, proj: 0.35, over: 0.35, noSnow: true });
      arched(F, m, 17.2, 2.5, 8.9, { louver: '#ddd8c8', glass: '#3a3230', frame: '#ddd8c8', cols: 3, out: 0.12 });
      const c = F.P(m, 0.25); b.box({ x: c[0], y: Y + 27.6, z: c[1], w: 0.5, h: 0.7, d: 0.5, color: CU });
    }
    for (const x of [T[0], T[2]]) for (const z of [T[1], T[3]]) { b.box({ x, y: Y + 24.4, z, w: 1.35, h: 2.3, d: 1.35, color: CU }); b.box({ x, y: Y + 26.7, z, w: 1.6, h: 0.18, d: 1.6, color: CU, bottom: true }); b.box({ x, y: Y + 26.8, z, w: 0.85, h: 1.3, d: 0.85, color: CU }); slope([x - 0.6, z - 0.6, x + 0.6, z + 0.6], Y + 28.1, [x, z, x, z], Y + 29.5, { color: CU }); cross(x, Y + 29.3, z, 1.1, '#4e4c48', false); }
    { const c = [(T[0] + T[2]) / 2, (T[1] + T[3]) / 2]; slope(grow(T, 0.1), Y + 24.5, grow(T, -0.7), Y + 27, { color: '#3f3e40', noSnow: true });
      b.cylinder({ x: c[0], y: Y + 26.6, z: c[1], r: 2.75, rTop: 1.35, h: 5.4, seg: 8, color: '#4a4646', capTop: false, noSnow: true }); b.cylinder({ x: c[0], y: Y + 32, z: c[1], r: 1.35, rTop: 0.16, h: 7.4, seg: 8, color: '#4a4646', noSnow: true });
      b.cylinder({ x: c[0], y: Y + 39.3, z: c[1], r: 0.3, h: 0.2, seg: 8, color: '#5a5652' }); cross(c[0], Y + 39.4, c[1], 1.8, '#5a5652'); }
    // modern narthex: brick base with arched doors, white concrete frame, tall glazing, black fascia
    blk(NA, lo, Y + 1.9, '#8a4636'); blk(grow(NA, -0.25), Y + 1.9, Y + 7.2, '#39434c', { noSnow: true, emit: 0.12 }); blk(grow(NA, 0.35), Y + 7.2, Y + 8.4, '#2f3033', { noSnow: true, cap: '#55565a' }); b.cap(R(...grow(NA, 0.35)), Y + 7.2, { color: '#2f3033', down: true });
    for (const k of ['N', 'E', 'W']) {
      const F = face(NA, k, Y), n = 3, L = k === 'N' ? F.L : 9.6, o = k === 'W' ? 0 : k === 'E' ? F.L - 9.6 : 0;
      F.box(o, o + L, 1.75, 2.1, -0.2, 0.12, { color: WH }); F.box(o, o + L, 6.95, 7.25, -0.25, 0.05, { color: WH });
      for (let i = 0; i <= n; i++) { const u = o + 0.25 + (L - 0.5) * i / n; F.box(u - 0.26, u + 0.26, 1.9, 7.2, -0.3, 0.16, { color: WH }); F.box(u - 0.4, u + 0.4, 1.0, 2.3, 0, 0.24, { color: WH }); F.box(u - 0.4, u + 0.4, lo - Y, 1.0, 0, 0.3, { color: '#8a4636' });
        if (i < n) { const v = o + 0.25 + (L - 0.5) * (i + 1) / n; F.box(u, v, 4.75, 4.95, -0.24, -0.1, { color: '#8d9290' }); for (let q = 1; q < 7; q++) { const g = u + (v - u) * q / 7; F.box(g - 0.05, g + 0.05, 4.9, 7, -0.24, -0.12, { color: WH }); if (q % 2) F.box(g - 0.03, g + 0.03, 2.1, 4.8, -0.24, -0.16, { color: '#23262a' }); }
          F.panel(u + 0.2, v - 0.2, 5.0, 6.95, -0.2, { color: '#a9b0ae', noSnow: true, emit: 0.1 });
          const m = (u + v) / 2, gy = Math.max(F.ground(m), -1.2); if (k !== 'E' || F.ground(m) < -0.3) { arched(F, m, gy, 1.9, 1.7 - gy, { shape: 'round', dress: WH, ring: 0.2, glass: '#3a3b40', frame: '#23262a', cols: 2, rows: 1, emit: 0.35, sill: false }); if (k === 'N') S.spots.downtownDoors.push(F.P(m, 1.4)); } }
      }
    }
    // parish wings on the hill side: plain brick, flat roofs (inferred)
    const wing = (r, h, wins) => { const l = low(r), top = Math.max(H(r[0], r[1]), H(r[2], r[1]), H(r[0], r[3]), H(r[2], r[3])) + h; blk(r, l, top, '#96573f', { win: wins }); blk(grow(r, 0.3), top, top + 0.4, '#d7d2c6', { cap: '#7b7c7e' }); b.cap(R(...grow(r, 0.3)), top, { color: '#d7d2c6', down: true }); col(R(...r), l, top + 0.4, id); };
    const wn = { floorH: 3.6, w: 1.6, spacing: 3.2, h: 0.4 }; wing([-1316.2, -102, -1287, -85.7], 3.6, wn); wing([-1361.7, -92.2, -1337.6, -82.6], 3.4, wn);
    col(R(...NA), lo, Y + 8.4, id); col(R(...NV), lo, Y + 18, id); col(R(...FB), lo, Y + 17, id); col(R(...TR), lo, Y + 17, id); col(R(...T), lo, Y + 25, id);
  }

  // ================================================================= Heritage Manor
  function heritage() {
    const Y = -1.1, CO = '#b9b2a4', BK = '#5c4338', id = '224160226', fh = 2.95, n = 5, top = fh * n + 1.0;
    const C = [-1603.2, -218.3, -1582.9, -193.6], W = [-1610, -212.6, -1603.2, -199.3], E = [-1582.9, -212.6, -1574.9, -199.3], lo = low([-1610, -218, -1575, -194]);
    for (const r of [C, W, E]) { blk(r, lo, Y + top + 0.5, CO, { cap: '#8b8c8e' }); col(R(...r), lo, Y + top + 0.5, id); }
    const balc = (F, a, c, bays) => { // recessed balconies: dark brick and glass behind slab edges, fins and rails
      for (let f = 0; f < n; f++) {
        const y = 1.0 + f * fh, w = (c - a) / bays; if (y + 1.2 < F.ground((a + c) / 2)) continue;
        F.panel(a, c, y, y + fh, 0.02, { color: '#4a4038', noSnow: true });
        for (let i = 0; i < bays; i++) { const u = a + w * i; F.panel(u + 0.35, u + w * 0.42, y + 0.1, y + 2.4, 0.04, { color: i % 2 ? '#6b4a3c' : BK, noSnow: true }); F.panel(u + w * 0.48, u + w - 0.4, y + 0.15, y + 2.35, 0.05, { color: '#3b4650', noSnow: true, emit: 0.3 }); F.panel(u + w * 0.7, u + w * 0.7 + 0.08, y + 0.1, y + 2.4, 0.06, { color: '#9a958a', noSnow: true }); }
        F.box(a, c, y - 0.2, y + 0.1, 0, 1.0, { color: CO }); F.box(a, c, y + 0.92, y + 1.02, 0.86, 0.96, { color: '#c9c4b8' }); F.box(a, c, y + 0.5, y + 0.57, 0.88, 0.94, { color: '#c9c4b8' });
      }
      for (let i = 0; i <= bays; i++) { const u = a + (c - a) * i / bays; F.box(u - 0.17, u + 0.17, Math.min(F.ground(u, 0.5), 0) - 1, top, 0, 1.08, { color: CO }); }
      F.box(a - 0.2, c + 0.2, top - 0.35, top + 0.5, 0, 1.1, { color: CO });
    };
    const N = face(C, 'N', Y); balc(N, 0.2, N.L - 0.2, 3); const SS = face(C, 'S', Y); balc(SS, 0.2, SS.L - 0.2, 3);
    const w = face(W, 'W', Y); balc(w, 0.2, w.L - 0.2, 2); const e = face(E, 'E', Y); balc(e, 0.2, e.L - 0.2, 2);
    const P = [-1599, -211, -1589, -202]; blk(P, Y + top, Y + top + 4.6, '#6b5145', { cap: '#8b8c8e' });
    { const F = face(P, 'N', Y); F.box(0, F.L, top + 4.35, top + 4.75, 0, 0.12, { color: CO }); }
    { const F = face(W, 'N', Y), u = F.L / 2, g = Math.max(0, F.ground(u)); F.door(u, { y: g, double: true, color: '#6d6f72' }); F.canopy({ u0: u - 2, u1: u + 2, y: g + 2.6, h: 0.35, depth: 2, color: CO }); F.sign({ u, y: g + 3.2, w: 4.4, h: 0.55, text: 'HERITAGE MANOR', bg: CO, fg: '#3a342c', edge: CO, out: 0.05 }); }
  }

  // ================================================================= county office on the courthouse slope
  function county() {
    const r = [-1642, -186, -1620.2, -170.2], id = '225193860', lo = low(r), Y = Math.max(H(-1642, -186), H(-1620, -186)) + 0.2, F = face(r, 'N', Y);
    blk(r, lo, Y + 6.6, '#dedbd2'); blk(grow(r, 0.9), Y + 6.6, Y + 7.6, '#efede6', { cap: '#7d7e80' }); b.cap(R(...grow(r, 0.9)), Y + 6.6, { color: '#cfccc2', down: true }); col(R(...r), lo, Y + 7.6, id);
    F.panel(0.4, F.L - 0.4, 3.6, 6.3, 0.03, { color: '#5b5143', noSnow: true });
    for (let i = 0; i < 10; i++) { const u = 0.6 + i * 2.08; F.panel(u, u + 1.85, 4.3, 6.1, 0.05, { color: '#46505a', noSnow: true, emit: 0.3 }); F.box(u + 1.9, u + 2.02, 3.6, 6.3, 0, 0.16, { color: '#cfc7b4' }); }
    F.windows({ n: 6, y: 1.3, w: 0.9, h: 1.3, frame: '#8d877a', mull: [1, 1] });
    for (const k of ['W', 'E']) { const G = face(r, k, Y); G.panel(0.4, 11, 3.6, 6.3, 0.03, { color: '#b3a88e', noSnow: true }); G.windows({ us: [3.2, 8.2], y: 4, w: 1.3, h: 1.9, frame: '#5b5143' }); G.window(3.2, 1.4, 1, 1.3); }
  }

  // ================================================================= houses fronting the avenue
  // o: ridge 'NS' | 'EW', e/p eave and peak heights, colours, windows per storey, porch { w, off, depth }
  function house(id, r, o) {
    const lo = low(r), Y = o.y ?? Math.max(H((r[0] + r[2]) / 2, r[1] - 0.5), H(r[0], r[1]), H(r[2], r[1])) + (o.up ?? 0.7), f = faces(r, Y), trim = o.trim ?? '#eeece4', wall = o.wall;
    blk(r, lo, Y + 0.02, o.base ?? '#8d857a'); blk(r, Y, Y + o.e, wall); col(R(...r), lo, Y + (o.e + o.p) / 2, id);
    if (o.hip) slope(grow(r, 0.4), Y + o.e, r[2] - r[0] > r[3] - r[1] ? [r[0] + o.hip, (r[1] + r[3]) / 2, r[2] - o.hip, (r[1] + r[3]) / 2] : [(r[0] + r[2]) / 2, r[1] + o.hip, (r[0] + r[2]) / 2, r[3] - o.hip], Y + o.p, { color: o.roof });
    else { const F = f[o.ridge === 'EW' ? 'W' : 'N']; gable(F, F.L / 2, F.L, o.e, o.p, { depth: o.ridge === 'EW' ? r[2] - r[0] : r[3] - r[1], wall: o.gab ?? wall, roof: o.roof, trim, back: true, over: 0.4 }); }
    const st = o.st ?? 2, W = { frame: trim, fw: 0.12, w: 0.95, h: 1.5, mull: [1, 2] };
    for (const k of ['N', 'S', 'E', 'W']) { const F = f[k], nn = o['n' + k] ?? Math.max(1, Math.round(F.L / 3.6)); for (let s = 0; s < st; s++) F.windows({ ...W, n: nn, y: 0.95 + s * 2.8 }); for (const u of [0.07, F.L - 0.07]) F.box(u - 0.09, u + 0.09, 0, o.e, 0, 0.05, { color: trim }); }
    if (o.attic) { const F = f[o.ridge === 'EW' ? 'W' : 'N']; F.windows({ ...W, n: o.attic, u0: F.L / 2 - o.attic * 0.8, u1: F.L / 2 + o.attic * 0.8, y: o.e + 0.5, w: 0.75, h: 1.1 }); }
    if (o.porch) {
      const F = f[o.porch.side ?? 'N'], a = o.porch.a ?? 0, c = o.porch.c ?? F.L, d = o.porch.d ?? 2, pc = o.porch.color ?? trim, gy = Math.min(F.ground(a, d), F.ground(c, d), F.ground((a + c) / 2, d)) - 0.4;
      F.box(a, c, gy, 0, 0, d, { color: o.porch.base ?? wall });
      Q(F._v(a - 0.2, 3.2, 0), F._v(c + 0.2, 3.2, 0), F._v(c + 0.2, 2.65, d + 0.3), F._v(a - 0.2, 2.65, d + 0.3), [F.n[0] * 0.3, 1, F.n[1] * 0.3], { color: o.roof }); F.box(a - 0.1, c + 0.1, 2.4, 2.65, 0, d + 0.15, { color: pc });
      if (o.porch.glazed) { F.box(a, c, 0, 0.9, 0, d, { color: wall }); const m = Math.round((c - a) / 1.1); for (let i = 0; i < m; i++) F.window(a + (c - a) * (i + 0.5) / m, 1.0, 0.85, 1.3, { out: d - 0.02, frame: pc, mull: [2, 1] }); F.box(a, c, 0.9, 2.4, 0, d - 0.04, { color: '#4a4a48' }); }
      else { const m = Math.max(2, Math.round((c - a) / 2)); for (let i = 0; i <= m; i++) { const u = a + 0.1 + (c - a - 0.2) * i / m; F.box(u - 0.07, u + 0.07, 0, 2.4, d - 0.2, d - 0.06, { color: pc }); }
        const dr = o.porch.stair ?? c - 0.9; for (const [x, y] of [[a, dr - 0.6], [dr + 0.6, c]]) if (y - x > 0.3) { F.box(x, y, 0.85, 0.93, d - 0.16, d - 0.08, { color: pc }); for (let u = x + 0.15; u < y; u += 0.25) F.box(u - 0.03, u + 0.03, 0.05, 0.85, d - 0.15, d - 0.09, { color: pc }); }
        const g0 = Math.min(0, F.ground(dr, d + 0.8)), k = Math.max(1, Math.ceil(-g0 / 0.2)); for (let i = 1; i < k; i++) F.box(dr - 0.55, dr + 0.55, g0 - 0.3, -(i * -g0 / k), d + (i - 1) * 0.28, d + i * 0.28, { color: '#a3a5a6' }); }
      F.door(o.porch.door ?? c - 0.9, { y: 0, color: '#6e5a48', out: 0.05 });
      const A = F.P(a, d), B = F.P(c, 0); col(R(Math.min(A[0], B[0]), Math.min(A[1], B[1]), Math.max(A[0], B[0]), Math.max(A[1], B[1])), lo, Y, id);
    } else f.N.door(o.door ?? f.N.L / 2, { y: 0, color: '#6e5a48' });
    if (o.chim) { const [x, z, h] = o.chim; b.box({ x, y: Y + o.e, z, w: 0.65, h: h - o.e, d: 0.65, color: '#8a4a38' }); }
    return { f, Y };
  }
  function houses() {
    // 100 block, Bridge Street corner to Trinity
    { const h = house('1355690236', [-1928.6, -214.8, -1916.2, -202.3], { wall: '#eceae3', roof: '#4c4f55', e: 3.0, p: 5.6, ridge: 'EW', st: 1, nN: 3, chim: [-1924.5, -207, 6.6], door: 9.4, up: 0.5 }), W = h.f.W; // white corner bungalow; hooded doors face Bridge St
      for (const u of [2.4, 8.8]) { W.box(u - 0.9, u + 0.9, -1.5, 2.4, 0, 1.1, { color: '#eceae3' }); gable(W, u, 1.8, 2.4, 3.2, { depth: 1.5, out: 1.1, wall: '#eceae3', roof: '#4c4f55', trim: '#eceae3', over: 0.15 }); W.door(u, { y: 0, out: 1.1, color: '#d9d7cf' }); } }
    { const r = [-1930, -196.3, -1922.6, -191.6], Y = H(-1926, -197) + 0.1; blk(r, low(r), Y + 2.5, '#eceae3'); const F = face(r, 'W', Y); gable(F, F.L / 2, F.L, 2.5, 4.0, { depth: 7.4, wall: '#eceae3', roof: '#4c4f55', trim: '#eceae3', back: true }); F.box(F.L / 2 - 1.4, F.L / 2 + 1.4, -1, 2.2, 0, 0.05, { color: '#d8d6cd' }); col(R(...r), low(r), Y + 3, '1355690237'); }
    { const h = house('1355690235', [-1894, -217.8, -1886.4, -202.4], { wall: '#a9b9cb', roof: '#6d6a68', e: 5.4, p: 8.6, ridge: 'NS', attic: 1, up: 1.1, porch: { d: 1.9, c: 5 } }), W = h.f.W; // pale blue, cross gable to the west
      gable(W, 9.5, 6.5, 5.4, 8.3, { depth: 4.2, wall: '#a9b9cb', roof: '#6d6a68', trim: '#eeece4', out: 0.05 }); W.window(9.5, 5.9, 0.9, 1.3); b.box({ x: -1890.2, y: h.Y + 8.2, z: -210, w: 0.6, h: 1.4, d: 0.6, color: '#c9c4bb' }); }
    { const h = house('1355690234', [-1884, -217.6, -1873.6, -204.2], { wall: '#ddd3b4', gab: '#5d6b5a', roof: '#77716a', trim: '#e8e4d6', e: 5.5, p: 9.9, ridge: 'NS', attic: 2, nN: 3, up: 1.1, porch: { d: 2.1, base: '#ddd3b4', stair: 3.45, door: 3.45 } }); // cream house, green shingled gable, dormers
      for (const k of ['W', 'E']) { const F = h.f[k]; F.box(5.4, 7.9, 6.3, 7.9, -3.2, -0.9, { color: '#5d6b5a' }); gable(F, 6.65, 2.5, 7.9, 9.0, { depth: 3.2, out: -0.9, wall: '#5d6b5a', roof: '#77716a', trim: '#e8e4d6', over: 0.25 }); F.windows({ us: [6.2, 7.1], y: 6.7, w: 0.65, h: 1.0, out: -0.9, frame: '#e8e4d6' }); } }
    { // 109/111 E. Montezuma: white two-storey gable (east) with a lower wing (west), one long turned-post porch
      const w = '#e9e9e6', rf = '#5a5a5c', h = house('1355690233', [-1864.3, -219.6, -1856.4, -210.2], { wall: w, roof: rf, e: 5.7, p: 8.6, ridge: 'NS', nN: 2, up: 1.5, chim: [-1860.4, -212, 9.6], porch: { d: 2.0, c: 12.6, stair: 8.8, door: 3.95 } });
      const r = [-1869.4, -218.6, -1864.3, -210.4]; blk(r, low(r), h.Y + 3.9, w); const F = face(r, 'W', h.Y); gable(F, F.L / 2, F.L, 3.9, 6.0, { depth: 5.1, wall: w, roof: rf, trim: '#eeece4' }); const N = face(r, 'N', h.Y); N.window(3.4, 0.95, 0.95, 1.5); N.window(1.2, 3.3, 0.7, 0.45, { mull: [1, 1] }); F.windows({ n: 2, y: 0.95, w: 0.95, h: 1.5 });
      const G = h.f.N, c = G.L / 2, seg = 6; for (let i = 0; i < seg; i++) { const q = Math.PI * i / seg, s = Math.PI * (i + 1) / seg, V = (a, k) => G._v(c + Math.cos(a) * k, 6.7 + Math.sin(a) * k, 0.03); Q(G._v(c, 6.7, 0.03), V(q, 0.4), V(s, 0.4), V(s, 0.4), [0, 0, -1], { color: GL, noSnow: true }); }
      col(R(...r), low(r), h.Y + 5, '1355690233'); }
    house('1355690232', [-1868.6, -201.8, -1855.4, -191.4], { wall: '#e9e9e6', roof: '#85807a', e: 5.6, p: 8.9, ridge: 'NS', attic: 1, up: 0.6, chim: [-1862, -196, 9.8] });
    house('1355690228', [-1835.9, -189.7, -1826.3, -178.2], { wall: '#7f9084', roof: '#5d5f63', e: 3.6, p: 7.6, ridge: 'NS', attic: 2, st: 1, up: 0.8, porch: { d: 2, glazed: true, color: '#efece2' } });
    // 300 block, Isle Royale to Dodge
    house('592783086', [-1739, -218.6, -1732.2, -204.4], { wall: '#eeeeea', roof: '#a58c68', e: 5.5, p: 8.7, ridge: 'NS', nN: 2, attic: 1, up: 0.9, porch: { d: 1.9, stair: 3.4, door: 3.4 } });
    house('592783087', [-1722.8, -218.6, -1712.4, -206.4], { wall: '#6e3530', roof: '#5a4c48', trim: '#dfd6c0', e: 5.7, p: 10.3, ridge: 'NS', nN: 3, attic: 1, up: 0.9, porch: { d: 2.0, c: 6.6, glazed: true, door: 8.6, color: '#e6dfca' } }); // 307 E. Montezuma, dark red shingles
    house('1355690225', [-1706.6, -209.6, -1694.2, -201.4], { wall: '#b9ad98', roof: '#6f6258', e: 3.0, p: 5.4, ridge: 'EW', st: 1, nN: 3, up: 0.3 });
    { // teal two-storey block with a dish, and its low brown-roofed wing
      const a = [-1688.2, -210.6, -1680.6, -201.2], c = [-1680.6, -210.6, -1666.2, -202], Y = H(-1678, -211.5) + 0.1, id = '592783088';
      blk(a, low(a), Y + 6.2, '#6f9184', { cap: '#77787a' }); blk(grow(a, 0.15), Y + 6.2, Y + 6.5, '#54746a', { cap: '#77787a' }); blk(c, low(c), Y + 3.4, '#6b5648'); slope(grow(c, 0.7), Y + 3.4, grow(c, -3), Y + 5.0, { color: '#6a4a3a' }); b.cap(R(...grow(c, -3)), Y + 5, { color: '#6a4a3a' }); b.cap(R(...grow(c, 0.7)), Y + 3.4, { color: '#6a4a3a', down: true });
      const A = face(a, 'N', Y), W = face(a, 'W', Y), C = face(c, 'N', Y); A.windows({ n: 2, y: 3.8, w: 1.2, h: 1.2, mull: [2, 1] }); A.windows({ us: [5.6], y: 1, w: 1.5, h: 1.3, mull: [2, 1] }); A.door(2, { y: 0 }); W.windows({ n: 2, y: 3.8, w: 1.1, h: 1.1 }); W.windows({ n: 2, y: 1, w: 1.1, h: 1.2 }); C.storefront({ u0: 1, u1: 13, h: 2.9, doors: [0.5], transom: 0, frame: '#d8cfbd', bulkColor: '#6b5648' });
      const x = -1683, z = -206; b.cylinder({ x, y: Y + 6.2, z, r: 0.12, h: 1.2, color: '#c9ccd0' }); const N = 12; for (let i = 0; i < N; i++) { const p = (k) => { const q = k / N * 2 * Math.PI, X = Math.cos(q) * 1.4, V = Math.sin(q) * 1.4; return [x + X, Y + 7.8 + V * 0.8, z + V * 0.6]; }; const m = [x, Y + 7.55, z + 0.35]; Q(m, p(i), p(i + 1), p(i + 1), [0, 0.6, -1], { color: '#d9dbdc', noSnow: true }); Q(m, p(i), p(i + 1), p(i + 1), [0, -0.6, 1], { color: '#b9bbbd', noSnow: true }); }
      col(R(...a), low(a), Y + 6.5, id); col(R(...c), low(c), Y + 4.6, id); }
    { // Seventh-day Adventist church, Bridge Street: white, steep gable to the avenue with an outside brick chimney
      const w = '#eceae4', r = [-1926.6, -181.5, -1919.3, -163.2], id = '225175329', h = house(id, r, { wall: w, roof: '#5a5c61', e: 5.0, p: 9.4, ridge: 'NS', st: 1, nN: 0, nW: 0, nE: 5, up: 0.6, attic: 0, door: 1.4 });
      const N = h.f.N; N.box(3.3, 4.1, -2.5, 10.2, 0, 0.7, { color: '#7d4538' }); N.window(5.6, 5.4, 0.7, 1.2); N.window(1.6, 4.0, 0.7, 1.0); N.sign({ u: 5.7, y: 2.7, w: 2.3, h: 1.2, text: 'SEVENTH-DAY\nADVENTIST\nCHURCH', bg: '#2b4a7c', fg: '#fff' });
      const l = [-1930, -181.4, -1926.6, -163.2]; blk(l, low(l), h.Y + 2.7, w); Q([l[0] - 0.3, h.Y + 2.6, l[1] - 0.3], [l[0] - 0.3, h.Y + 2.6, l[3] + 0.3], [l[2], h.Y + 3.9, l[3] + 0.3], [l[2], h.Y + 3.9, l[1] - 0.3], [-0.4, 1, 0], { color: '#d9d9d6' });
      face(l, 'N', h.Y)._slab([[0, 2.7], [3.4, 2.7], [0, 3.85]], -0.3, 0, { color: w }); const W = face(l, 'W', h.Y); W.windows({ us: [3, 6, 12, 15], y: 1, w: 0.95, h: 1.3 }); W.door(9.2, { y: 0, double: true, color: '#6b3a30' }); h.f.W.windows({ n: 4, y: 3.95, w: 0.8, h: 0.8, mull: [1, 1] }); cross(-1922.9, h.Y + 9.6, -181.5, 1.4, '#eceae4'); col(R(...l), low(l), h.Y + 3.4, id); }
  }

  // ================================================================= west end: shops and the filling station
  function west() {
    { // Sherwin-Williams: long low dark brick shop behind its corner car park
      const id = '224160229'; S.shell(id, { h: 4.6, front: 'N', wall: '#6f3f36', side: '#6f3f36', roof: '#8d8a84', parapet: 0.4 });
      const F = S.front([[-1978.8, -177.3], [-1962.3, -177.3], [-1962.3, -162.2], [-1978.8, -162.2]], 'N'), G = S.front([[-1962.3, -179.1], [-1947.7, -179.1], [-1947.7, -172.7], [-1962.3, -172.7]], 'N');
      G.storefront({ u0: 0.8, u1: 13.8, h: 3.0, doors: [0.5], frame: '#c9cdd2', bulk: 0.4, bulkColor: '#5c332c' }); G.sign({ y: 3.4, w: 12.6, h: 1.15, text: 'SHERWIN-WILLIAMS', bg: '#2b4f8f', fg: '#ffffff' }); F.storefront({ u0: 1, u1: 9, h: 2.8, doors: [0.8], frame: '#c9cdd2', bulkColor: '#5c332c' }); F.windows({ us: [12, 14.5], y: 1, w: 1.5, h: 1.4 });
      for (const f of [F, G]) f.box(0, f.L, 4.75, 5.05, 0, 0.12, { color: '#cfccc4' }); }
    { // Little Caesars (inferred: small white box, orange band)
      const id = '224160231'; S.shell(id, { h: 4.4, front: 'N', wall: '#e3dfd6', side: '#d8d3c8', roof: '#8d8a84', parapet: 0.5 }); const F = S.front(id, 'N'), E = S.front(id, 'E');
      F.storefront({ h: 2.9, doors: [0.7], transom: 0, frame: '#4a4d52', bulkColor: '#c8c2b6' }); F.box(0, F.L, 3.5, 4.9, 0, 0.12, { color: '#d9662b' }); F.sign({ y: 3.75, w: 6.4, h: 0.85, text: 'LITTLE CAESARS', bg: '#d9662b', fg: '#fff', out: 0.18, edge: '#d9662b' }); E.y0 = F.y0; E.box(0, E.L, 3.5, 4.9, 0, 0.12, { color: '#d9662b' }); E.windows({ us: [10], y: 0.9, w: 1.8, h: 1.7, mull: [2, 1] }); }
    { // filling station: brown brick store and a canopy (former Freedom, now Amoco)
      const id = '224160230'; S.shell(id, { h: 3.9, front: 'N', wall: '#7a5444', side: '#7a5444', roof: '#8d8a84', parapet: 0.5 }); const F = S.front(id, 'N');
      F.storefront({ u0: 1, u1: 14, h: 2.8, doors: [0.55], transom: 0, frame: '#d9dadb', bulkColor: '#6b4a3c' }); F.box(0, F.L, 3.2, 4.4, 0, 0.35, { color: '#e9e9e7' }); F.sign({ u: 7.5, y: 3.4, w: 5, h: 0.8, text: 'FOOD MART', bg: '#e9e9e7', fg: '#1f3f86', edge: '#e9e9e7', out: 0.42 }); F.windows({ us: [17], y: 1, w: 1.6, h: 1.3, mull: [2, 1] });
      const r = [-2017.7, -218.7, -1995.5, -209.3], cy = H(-2006.6, -214); blk(r, cy + 4.5, cy + 5.4, '#f0f0ee', { cap: '#c9cac8' }); b.cap(R(...r), cy + 4.5, { color: '#f0f0ee', down: true, emit: 0.35 });
      const n = face(r, 'N', cy); for (const k of ['N', 'S', 'E', 'W']) { const f = face(r, k, cy); f.box(0, f.L, 4.62, 4.85, 0, 0.04, { color: '#1f3f86' }); f.box(0, f.L, 4.5, 4.62, 0, 0.04, { color: '#c0392f' }); } n.sign({ u: 4, y: 4.88, w: 3.4, h: 0.5, text: 'AMOCO', bg: '#f0f0ee', fg: '#1f3f86', edge: '#f0f0ee', out: 0.05 }); face(r, 'E', cy).sign({ y: 4.88, w: 3.4, h: 0.5, text: 'AMOCO', bg: '#f0f0ee', fg: '#1f3f86', edge: '#f0f0ee', out: 0.05 });
      for (const x of [-2012.5, -2000.7]) { const g = H(x, -214); post(x, -214, g - 0.5, cy + 4.5, 0.45, '#e2e3e3'); col(R(x - 0.9, -216.4, x + 0.9, -211.6), g - 1, g + 0.2); b.box({ x, y: g - 0.3, z: -214, w: 1.3, h: 0.45, d: 5, color: '#a3a5a6' }); for (const z of [-215.6, -212.4]) { b.box({ x, y: g + 0.1, z, w: 0.6, h: 1.8, d: 0.9, color: '#e8e8e6' }); b.box({ x, y: g + 1.25, z, w: 0.64, h: 0.4, d: 0.6, color: '#2a2f36', noSnow: true }); b.box({ x, y: g + 1.9, z, w: 0.62, h: 0.18, d: 0.92, color: '#1f3f86' }); col(R(x - 0.3, z - 0.45, x + 0.3, z + 0.45), g, g + 2); } } }
    { // Fine Line Tire Express: brick box, pale parapet band, service bays
      const id = '590528951'; S.shell(id, { h: 5.0, front: 'N', wall: '#7b4133', side: '#7b4133', roof: '#8d8a84', parapet: 0.6 }); const F = S.front(id, 'N');
      F.box(0, F.L, 4.7, 5.6, 0, 0.12, { color: '#c4c3bd' }); for (const u of [10.2, 14.4, 18.6]) { const g = Math.min(0, F.ground(u)); F.panel(u - 1.75, u + 1.75, g - 0.2, 3.5, 0.04, { color: '#d8d6cf', noSnow: true }); F.panel(u - 1.6, u + 1.6, 1.7, 2.5, 0.06, { color: GL, noSnow: true, emit: 0.3 }); for (const y of [0.8, 1.6, 2.6]) F.panel(u - 1.65, u + 1.65, y, y + 0.05, 0.065, { color: '#a5a39c', noSnow: true }); }
      F.storefront({ u0: 0.8, u1: 7.4, h: 2.9, doors: [0.7], transom: 0, frame: '#3a3d42', bulkColor: '#5f3228' }); F.sign({ u: 6.5, y: 3.62, w: 11, h: 0.95, text: 'FINE LINE TIRE EXPRESS', bg: '#1d2430', fg: '#f3d13c' }); }
    { // red pylon at the Bridge Street corner lot
      const x = -1950.5, z = -218.2, g = H(x, z), F = face([x - 0.15, z - 1.2, x + 0.15, z + 1.2], 'E', g), W = face([x - 0.15, z - 1.2, x + 0.15, z + 1.2], 'W', g); post(x, z, g - 0.5, g + 3.4, 0.28, '#3c3f45'); for (const f of [F, W]) f.sign({ y: 3.2, w: 2.3, h: 2.8, text: 'LITTLE\nCAESARS\nPIZZA', bg: '#c9402c', fg: '#fff' }); }
  }
}
