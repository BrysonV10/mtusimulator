// Shelden Avenue, 100-300 blocks (Bridge Street to just before Dodge Street), the Montezuma backs of those blocks, and
// the west gateway below the lift bridge. (P) = modelled from photos that were opened and compared, (A) = massing,
// colours and roofs from the 2019 aerial of the bridge head with the street face partly inferred, (I) = inferred.
//
// North side of Shelden
//   235892676  100, Downtowner Bar & Grill (A): beige gabled two-storey bar, low dark roof with a yellow sign, patio over
//              two garage doors on Lakeshore Drive.
//   235892619  110, Downtowner Motel (A): low bar wing, red brick lower storeys to the canal, two-storey motel wing with a
//              gallery round a courtyard car park, yellow and orange MOTEL pole sign.
//   235892659  120, Laiti Jewelers (P): tan brick piers, white standing-seam awning cut round the door, fieldstone bulkheads.
//   224058128  126, The Ambassador, Bosch building, H. T. Liebert 1901 (P: 2006, 2011, 2020 views of all sides): red
//              sandstone, colonnade of small pilasters, dark bracketed cornice, brick tavern front, sage metal west wall, tan
//              brick rear with a timber gallery and gold blackletter.
//   225175336  200, Surplus Outlet (P front, A sides): maroon brick, glass-block transoms, green domed awning.
//   224160228  206, Daily Mining Gazette (A): plain orange brick box with a loading dock; street face inferred.
//   235892666  210, The Den (P): black one-storey front, tall glazing, gold sign band.
//   224160227  220-224, H. T. Liebert 1908 (P front and rear): tan brick, Ionic sandstone pilasters, The Print Shop.
//   235892678  302-306, Michigan Made and Joey's Seafood (P front, A side): cream brick, paired windows, roundel, blue awnings.
//   235892620  308-310, Down Wind Sports (A, front inferred): one storey, white roof, long brick rear.
//   235892639  314, I. E. Swift store 1911, now the Marketplace (P 1911 + A): arched windows, bracketed cornice, tall rear.
//   235892628  318 (I): narrow two-storey infill.
//   235892629  320, Hall Building, Charlton & Gilbert 1902 (P + A): red brick and sandstone, quoins, wide flat eaves,
//              painted DOUGLASS AGENCY sign. The Love Wall mural beside it belongs to a neighbouring module.
//   235892622  314 E Lakeshore, Swift warehouse, now flats (P gable end): brick gable with white balconies.
// South side of Shelden
//   1501640267 101-105 (P part of front, A): low brick front, cream side with little gabled dormers, cream gabled house behind.
//   224058127  109, Odd Fellows building, Maass Bros 1910 (P 2007 + A 2019): three storeys, ghost KIRKISH sign, rebuilt rear.
//   225175321  113 (A): maroon two-storey with a stepped false gable.
//   225175320  covered parking deck (A): white roof, dark green fascia.
//   225263507  215, Quality Inn & Suites (P east front, A): cream boards, blue metal roofs, stone panels, stair tower, porte
//              cochere; tall south wing on Montezuma.
//   235892637  301, Hunan Garden (A): one storey, white, brown mansard with a green sign.
//   235892669  309 (A): three-storey brown brick.      235892661  313 (A): low cream two-storey.
//   235892648  317, 235892665  321, 235892654  323 Studio 13 (P 1890s + A + written descriptions): three gabled fronts.
//   235892631  narrow infill between 317 and 321 (I).
// Montezuma Avenue
//   225175328  Bridge House (A): red brick on a white basement, hipped roof with arched dormers.
//   225175322  white gabled house on a tan basement (A).          225175323  Travel Leaders (A): white, low gable.
//   225263505  brick with a green mansard band (A + 2011 street view).
//   225175325  white block of stepped parapets with a garage bay (P, 2011 street view).
//   225175327, 225175324  dark shingled gabled houses with white trim (P, 2011 street view).
// West gateway
//   224058126  Powerhouse, 1890, MTEC SmartZone (A + history): dark red sandstone, tall mullioned windows, stepped east gable.
//   224058124  Copper Range depot, 1899 (P): brick with sandstone quoins, hipped roof, cross gable, deep bracketed canopy.
//   224058125  Roy's Pasties & Bakery (P): red and brown clapboard, corner tower, three tall windows, block terrace.
// Left procedural: 1355690240, 224058123, 1501625899, 225431773 (no photos; minor).
import { makeStreet } from './storefront.js';

export const meta = {
  id: 'shelden-west', name: 'Shelden Avenue, west end',
  replaces: ['235892676', '235892619', '235892659', '224058128', '225175336', '224160228', '235892666', '224160227', '235892678', '235892620',
    '235892639', '235892628', '235892629', '235892622', '1501640267', '224058127', '225175321', '225175320', '225263507', '235892637', '235892669',
    '235892661', '235892648', '235892665', '235892654', '235892631', '225175328', '225175322', '225175323', '225263505', '225175325', '225175327',
    '225175324', '224058126', '224058124', '224058125'],
};

const BLACKLETTER = '"UnifrakturCook","Old English Text MT","UnifrakturMaguntia",Georgia,serif';
const SERIF = 'Georgia,"Times New Roman",serif';
const SCRIPT = '"Brush Script MT","Segoe Script",Georgia,serif';
const DARK = '#33363c', SHINGLE = '#4c4a4b', STONE = '#85493d', CREAM = '#e4dcc6', BLUE = '#3f6fae', DKGLASS = '#36414d';

export function build(kit) {
  const S = makeStreet(kit, { atlas: 2048 });
  const { Q, b } = S;
  const H = (x, z) => kit.heightAt(x, z);
  const rc = (x0, x1, z0, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];

  // ---- frames: local axes (a, b) in plan; the default frame is plain x, z
  const frame = (o, u) => { const v = [-u[1], u[0]]; return { u, v, P: (a, c) => [o[0] + u[0] * a + v[0] * c, o[1] + u[1] * a + v[1] * c], N: (da, h, dc) => [u[0] * da + v[0] * dc, h, u[1] * da + v[1] * dc] }; };
  const XZ = frame([0, 0], [1, 0]);
  const ringIn = (f, a0, a1, c0, c1) => [f.P(a0, c0), f.P(a1, c0), f.P(a1, c1), f.P(a0, c1)];

  // Gable roof standing on a rectangle. ridge: 'a' or 'c' axis. ye eave, yr ridge (world heights).
  function gable(f, a0, a1, c0, c1, ye, yr, { ridge = 'a', roof = SHINGLE, wall = CREAM, over = 0.4, rake = 0.35, trim = '#e8e4da' } = {}) {
    const al = ridge === 'a', L0 = al ? a0 : c0, L1 = al ? a1 : c1, W0 = al ? c0 : a0, W1 = al ? c1 : a1, m = (W0 + W1) / 2, sl = (yr - ye) / (m - W0);
    const pt = (l, w, y) => { const p = al ? f.P(l, w) : f.P(w, l); return [p[0], y, p[1]]; };
    const nn = (dl, h, dw) => al ? f.N(dl, h, dw) : f.N(dw, h, dl);
    for (const [w, s] of [[W0, -1], [W1, 1]]) {
      const e = w + s * over, ye2 = ye - over * sl;
      Q(pt(L0 - rake, e, ye2 + 0.12), pt(L1 + rake, e, ye2 + 0.12), pt(L1 + rake, m, yr + 0.12), pt(L0 - rake, m, yr + 0.12), nn(0, m - W0, s * (yr - ye)), { color: roof });
      Q(pt(L0 - rake, e, ye2 - 0.08), pt(L1 + rake, e, ye2 - 0.08), pt(L1 + rake, m, yr - 0.08), pt(L0 - rake, m, yr - 0.08), nn(0, -(m - W0), -s * (yr - ye)), { color: trim, noSnow: true });
      Q(pt(L0 - rake, e, ye2 - 0.08), pt(L1 + rake, e, ye2 - 0.08), pt(L1 + rake, e, ye2 + 0.12), pt(L0 - rake, e, ye2 + 0.12), nn(0, 0, s), { color: trim, noSnow: true });
      for (const [l, k] of [[L0 - rake, -1], [L1 + rake, 1]]) Q(pt(l, e, ye2 - 0.18), pt(l, m, yr - 0.18), pt(l, m, yr + 0.12), pt(l, e, ye2 + 0.12), nn(k, 0, 0), { color: trim, noSnow: true });
    }
    for (const [l, k] of [[L0, -1], [L1, 1]]) Q(pt(l, W0, ye), pt(l, W1, ye), pt(l, m, yr), pt(l, m, yr), nn(k, 0, 0), { color: wall });
  }
  // Hipped roof; hipA, hipC = run of the hip ends along a.
  function hip(f, a0, a1, c0, c1, ye, yr, { run = (c1 - c0) / 2, roof = SHINGLE, over = 0.5, trim = '#e8e4da' } = {}) {
    a0 -= over; a1 += over; c0 -= over; c1 += over; run += over;
    const m = (c0 + c1) / 2, w = m - c0, hh = yr - ye, V = (a, c, y) => { const p = f.P(a, c); return [p[0], y, p[1]]; };
    const r0 = V(Math.min(a0 + run, (a0 + a1) / 2), m, yr), r1 = V(Math.max(a1 - run, (a0 + a1) / 2), m, yr);
    Q(V(a0, c0, ye), V(a1, c0, ye), r1, r0, f.N(0, w, -hh), { color: roof }); Q(V(a0, c1, ye), V(a1, c1, ye), r1, r0, f.N(0, w, hh), { color: roof });
    Q(V(a0, c0, ye), V(a0, c1, ye), r0, r0, f.N(-hh, run, 0), { color: roof }); Q(V(a1, c0, ye), V(a1, c1, ye), r1, r1, f.N(hh, run, 0), { color: roof });
    const R = ringIn(f, a0, a1, c0, c1); b.cap(R, ye - 0.22, { color: trim, noSnow: true, down: true });
    for (const [p, q, n] of [[[a0, c0], [a1, c0], [0, -1]], [[a0, c1], [a1, c1], [0, 1]], [[a0, c0], [a0, c1], [-1, 0]], [[a1, c0], [a1, c1], [1, 0]]])
      Q(V(...p, ye - 0.22), V(...q, ye - 0.22), V(...q, ye), V(...p, ye), f.N(n[0], 0, n[1]), { color: trim, noSnow: true });
  }
  // Straight wall face between two plan points; n points outward
  function face(ring, dir, y0) { const F = S.front(ring, dir); if (y0 != null) F.y0 = y0; return F; }
  // Lettering straight on a wall or awning. tilt: how far the top edge leans back
  function flat(F, { u = F.L / 2, y, w, h, out = 0.05, tilt = 0, ...o }) {
    const r = S.textCell(w, h, o); if (!r) return;
    S.signQuad([F._v(u - w / 2, y, out), F._v(u + w / 2, y, out), F._v(u + w / 2, y + h, out - tilt), F._v(u - w / 2, y + h, out - tilt)], r);
  }
  function rail(F, u0, u1, y, out, { h = 1.05, color = '#6d5d4c', step = 1.6, back = 0 } = {}) {
    const o = { color };
    for (const k of [0.15, 0.5, 0.97]) F.box(u0, u1, y + h * k, y + h * k + 0.07, out - 0.06, out, o);
    const n = Math.max(1, Math.round((u1 - u0) / step));
    for (let i = 0; i <= n; i++) { const u = u0 + (u1 - u0) * i / n; F.box(u - 0.05, u + 0.05, y, y + h, out - 0.1, out, o); }
    if (back) for (const u of [u0, u1]) for (const k of [0.5, 0.97]) F.box(u - 0.04, u + 0.04, y + h * k, y + h * k + 0.07, out - back, out, o);
  }
  const post = (x, z, y0, y1, w, color) => b.box({ x, z, y: y0, w, d: w, h: y1 - y0, color });
  const unit = (x, z, y, w = 1.6, d = 1.2, h = 0.9) => b.box({ x, z, y, w, d, h, color: '#b9bcbd' });
  const chimney = (x, z, y0, y1, w = 0.7, color = '#8a4a38') => b.box({ x, z, y: y0, w, d: w, h: y1 - y0, color });

  // a thin front to hang a two-sided pole sign on (blades centred on the pole, facing along the street)
  const poleFront = (f, a, c) => S.front(ringIn(f, a - 0.5, a + 0.5, c - 0.02, c + 0.02), [f.v[0], f.v[1]]);

  // ================================================================ 100 Downtowner Bar & Grill, 110 Motel
  {
    const BEIGE = '#d5c8ab', RED = '#8b4636', ID = '235892676';
    const main = rc(-1930, -1921.4, -344.1, -319.5), low = rc(-1921.4, -1915.2, -344.1, -319.5), patio = rc(-1928.2, -1915.2, -358.7, -344.1);
    const m = S.shell(main, { h: 6.1, wall: BEIGE, side: BEIGE, parapet: 0, roof: SHINGLE, tag: ID }), Y = m.y0;
    gable(XZ, -1930, -1921.4, -344.1, -319.5, Y + 6.1, Y + 8.5, { ridge: 'c', wall: BEIGE, roof: SHINGLE });
    const F = face(main, 'S', Y);
    F.panel(0, F.L, -0.6, 3.3, 0.03, { color: '#6d4032', noSnow: true });
    F.storefront({ u0: 0.6, u1: F.L - 0.4, h: 2.7, bulk: 0.9, bulkColor: '#6d4032', doors: [0.82], transom: 0, frame: '#d8cdb4', pane: 2.0, emit: 0.4 });
    F.band(3.15, 0.35, '#5b372c', 0.35);
    F.sign({ y: 3.6, w: 6.6, h: 0.75, text: 'DOWNTOWNER BAR & GRILL', bg: '#f2c81e', fg: '#2a1d16', out: 0.2 });
    F.windows({ n: 3, y: 4.75, w: 0.9, h: 1.2, frame: '#f1ece0' });
    F.window(F.L / 2, 6.5, 0.7, 0.9, { frame: '#f1ece0', mull: [1, 1] });
    const W = face(main, 'W', Y);                              // left = north end
    W.windows({ us: [10.5, 12.6, 14.7, 16.8, 18.9], y: 1.2, w: 0.75, h: 1.3, frame: '#f1ece0' });
    W.windows({ us: [9.5, 14.2, 19.6], y: 4.2, w: 0.8, h: 1.2, frame: '#f1ece0' });
    W.window(22.9, 1.0, 1.2, 1.7, { frame: '#6d4032', mull: [1, 1], emit: 0.35 });
    W.box(8, W.L, -0.5, -0.2, 0, 1.3, { color: '#7a4b36' }); rail(W, 8, W.L, -0.2, 1.3, { color: '#7a4b36' });
    for (let u = 8.2; u < W.L; u += 3) W.box(u, u + 0.2, Math.min(-0.6, W.ground(u, 1.2)) - 0.3, -0.5, 1.05, 1.25, { color: '#6a4331' });
    S.shell(low, { h: 4.2, wall: BEIGE, side: BEIGE, parapet: 0.25, roof: SHINGLE, tag: ID });
    const L = face(low, 'S', Y);
    L.panel(0, L.L, -0.6, 3.3, 0.03, { color: '#6d4032', noSnow: true });
    L.windows({ n: 2, y: 1.0, w: 2.1, h: 1.6, frame: '#d8cdb4', mull: [2, 1], emit: 0.4 }); L.band(3.15, 0.35, '#5b372c', 0.35);
    // patio over the garage on Lakeshore Drive
    S.shell(patio, { h: 4.6, front: 'N', wall: '#cfc6b2', side: '#cfc6b2', parapet: 0, roof: '#8a6f55', tag: ID });
    const G = face(patio, 'N');
    for (const u of [3.6, 7.4]) { G.panel(u - 1.65, u + 1.65, -0.1, 2.75, 0.03, { color: '#8f8877' }); G.panel(u - 1.5, u + 1.5, -0.1, 2.6, 0.05, { color: '#eef0ef' }); for (const y of [0.65, 1.3, 1.95]) G.panel(u - 1.5, u + 1.5, y, y + 0.04, 0.06, { color: '#c3c6c6' }); }
    G.box(0, G.L, 4.0, 4.6, 0, 0.35, { color: '#9a7a52' }); rail(G, 0, G.L, 4.6, 0.3, { color: '#7a4b36' });
    const GW = face(patio, 'W', G.y0); GW.box(0, GW.L, 4.0, 4.6, 0, 0.3, { color: '#9a7a52' }); rail(GW, 0, GW.L, 4.6, 0.3, { color: '#7a4b36' });
    for (const [x, z] of [[-1925, -355], [-1921.5, -351.5], [-1925.5, -348.5], [-1918.5, -355.5]]) { // furled summer umbrellas
      post(x, z, G.y0 + 4.6, G.y0 + 6.9, 0.07, '#8a8d92'); b.cylinder({ x, z, y: G.y0 + 5.5, r: 0.2, rTop: 0.05, h: 1.4, seg: 6, color: '#b8332f' }); }

    // --- the motel
    const MID = '235892619';
    const wing = S.shell(rc(-1915.2, -1906.9, -353.6, -319.5), { h: 3.9, wall: BEIGE, side: BEIGE, parapet: 0.2, roof: SHINGLE, tag: MID }), Ym = wing.y0;
    const A = face(rc(-1915.2, -1906.9, -353.6, -319.5), 'S', Ym);
    A.panel(0, A.L, -0.6, 2.9, 0.03, { color: '#6d4032', noSnow: true });
    A.windows({ us: [1.6, 6.3], y: 0.9, w: 1.9, h: 1.5, frame: '#d8cdb4', mull: [2, 1], emit: 0.4 }); A.door(4.0, { color: '#4a2f26' });
    A.sign({ y: 3.95, w: 5.6, h: 0.75, text: 'Downtowner Lounge', font: SCRIPT, bg: '#f2c81e', fg: '#8c2a1c', out: 0.25 });
    Q(...[[-2.8, 3.95], [2.8, 3.95], [2.8, 4.7], [-2.8, 4.7]].map(([u, y]) => A._v(A.L / 2 + u, y, 0)), [0, 0, -1], { color: '#5b372c', noSnow: true }); // back of the sign, which stands above the roof (kit boxes have none)
    const AE = face(rc(-1915.2, -1906.9, -353.6, -319.5), 'E', Ym); AE.windows({ us: [6, 12, 18], y: 0.9, w: 1.3, h: 1.3, frame: '#efe9da', mull: [2, 1] });
    const midR = rc(-1906.9, -1887.1, -349.8, -342.7);
    S.shell(midR, { h: Ym + 0.3 - S.front(midR, 'S').y0, front: 'S', wall: RED, side: RED, parapet: 0.3, roof: '#8d8a84', tag: MID });
    S.b.prism(rc(-1893.2, -1887.6, -348.6, -343.2), Ym - 3, Ym + 3.0, { color: RED, roofColor: SHINGLE });
    const O = face(rc(-1893.2, -1887.6, -348.6, -343.2), 'W', Ym); O.windows({ n: 2, y: 1.0, w: 1.6, h: 1.4, frame: '#efe9da', mull: [2, 1], emit: 0.35 });
    const Ering = rc(-1887.1, -1877.95, -349.8, -318.9);
    S.shell(Ering, { h: 5.6, wall: '#d9d0ba', side: RED, parapet: 0, roof: SHINGLE, tag: MID });
    // shallow shed roof carried out over the gallery
    const V = (x, y, z) => [x, Ym + y, z];
    Q(V(-1889, 5.45, -350.2), V(-1889, 5.45, -318.5), V(-1877.95, 6.5, -318.5), V(-1877.95, 6.5, -350.2), [-1, 10, 0], { color: SHINGLE });
    Q(V(-1889, 5.3, -350.2), V(-1889, 5.3, -318.5), V(-1877.95, 6.3, -318.5), V(-1877.95, 6.3, -350.2), [1, -10, 0], { color: '#e8e4da', noSnow: true });
    Q(V(-1889, 5.2, -350.2), V(-1889, 5.2, -318.5), V(-1889, 5.45, -318.5), V(-1889, 5.45, -350.2), [-1, 0, 0], { color: '#efeade' });
    for (const [z, n] of [[-318.5, 1], [-350.2, -1]]) Q(V(-1889, 5.2, z), V(-1877.95, 5.2, z), V(-1877.95, 6.5, z), V(-1889, 5.45, z), [0, 0, n], { color: '#efeade' });
    const M = face(Ering, 'W', Ym);                             // left = north
    M.panel(0, M.L, -0.4, 5.4, 0.03, { color: '#e2dac6' });
    for (let i = 0; i < 7; i++) for (const y of [0, 2.85]) {
      const u = 9 + i * 3.25; M.window(u, y + 0.85, 1.4, 1.2, { frame: '#6a6f73', mull: [2, 1], out: 0.03, emit: i % 3 ? 0.05 : 0.45 });
      M.panel(u + 1.0, u + 1.85, y, y + 2.05, 0.06, { color: '#5b3b2e', noSnow: true });
    }
    M.box(0, M.L, 2.65, 2.85, 0, 1.7, { color: '#d8d2c2' }); rail(M, 0, M.L, 2.85, 1.7, { color: '#54575b' });
    for (let u = 1; u < M.L; u += 5) M.box(u, u + 0.12, Math.min(-0.2, M.ground(u, 1.6)) - 0.3, 5.3, 1.55, 1.67, { color: '#54575b' });
    const MS = face(Ering, 'S', Ym); MS.panel(0, MS.L, -0.5, 5.5, 0.03, { color: '#e2dac6' }); MS.window(MS.L * 0.62, 1.0, 1.8, 1.4, { frame: '#6a6f73', mull: [2, 1] }); MS.window(MS.L * 0.62, 3.75, 1.8, 1.3, { frame: '#6a6f73', mull: [2, 1] });
    // canal face: tall red brick with a weathered painted sign
    const N = face(rc(-1902.4, -1877.95, -349.8, -340), 'N', Ym);
    N.windows({ us: [2.6, 6.0], y: 3.6, w: 0.9, h: 1.3, frame: '#cfc8b8' }); N.windows({ us: [2.6, 6.0], y: 0.8, w: 0.9, h: 1.3, frame: '#cfc8b8' }); N.window(10.2, -2.4, 0.9, 1.1, { frame: '#cfc8b8' });
    flat(N, { u: 16.5, y: -2.6, w: 9, h: 1.5, out: 0.04, text: 'DOWNTOWNER MOTEL', bg: '#8b4636', fg: '#c79b3c', res: 36 });
    // pole sign beside the courtyard
    const px = -1888.6, pz = -319.8, py = H(px, pz); for (const d of [-0.9, 0.9]) post(px, pz + d, py - 0.4, py + 6, 0.18, '#d9dbdb');
    const PS = poleFront(XZ, px, pz);
    for (const [y, h, w, t, bg, fg] of [[6.6, 1.1, 3.4, 'Downtowner', '#f4d42a', '#8c2a1c'], [5.35, 1.0, 3.4, 'MOTEL', '#e07a26', '#fff3dc'], [4.2, 0.95, 2.6, 'VACANCY\nBAR & GRILL', '#f3f3ee', '#333']])
      PS.blade({ u: PS.L / 2, y: py + y - PS.y0, w, h, gap: -w / 2, th: 0.3, text: t, bg, fg, edge: '#8a8d92', res: 90 });
  }

  // ================================================================ 120 Laiti Jewelers
  {
    const id = '235892659', { y0 } = S.shell(id, { h: 4.6, wall: '#b9875c', side: '#a98f78', parapet: 0.5 });
    const F = face(id, 'S', y0), L = F.L, u0 = 0.75, u1 = L - 0.75, md = L / 2;
    F.storefront({ u0, u1, h: 2.75, bulk: 0.85, bulkColor: '#98948a', transom: 0, pane: 3.4, doors: [], frame: '#d9dad6', emit: 0.55 });
    F.panel(md - 1.25, md + 1.25, -0.4, 2.8, 0.07, { color: '#2c2723', noSnow: true });
    F.door(md, { h: 2.15, color: '#9a5b2c', out: 0.04, emit: 0.55 });
    for (const [a, c] of [[u0, md - 1.3], [md + 1.3, u1]]) {      // fieldstone bulkheads, one row of rough stones each
      const n = 6; for (let r = 0; r < 2; r++) for (let i = 0; i < n; i++) { const w = (c - a) / n, k = (i * 7 + r * 3) % 4, q = (j) => a + Math.min(n, Math.max(0, j + (j % n ? 0.22 * Math.sin(j * 5 + r * 2.1) + r * 0.3 : 0))) * w; F.box(q(i) + 0.03, q(i + 1) - 0.03, 0.02 + r * 0.42, 0.40 + r * 0.42, 0.05, 0.12 + 0.02 * k, { color: ['#8f8b82', '#a39c8c', '#7d7a75', '#b0a78f'][k], noSnow: true }); }
      F.box(a, c, 0.86, 0.94, 0.05, 0.22, { color: '#e2e0d8' });
    }
    const aw = { y: 4.05, drop: 1.15, depth: 0.85, valance: 0.12, color: '#eceeec' };
    F.awning({ ...aw, u0: u0 - 0.05, u1: md - 1.35 }); F.awning({ ...aw, u0: md + 1.35, u1: u1 + 0.05 });
    F.awning({ ...aw, u0: md - 1.35, u1: md + 1.35, drop: 0.42, depth: 0.42, valance: 0.1 });
    for (let u = u0 + 0.4; u < u1; u += 0.55) if (Math.abs(u - md) > 1.4) Q(F._v(u, 4.07, 0.02), F._v(u + 0.05, 4.07, 0.02), F._v(u + 0.05, 2.93, 0.87), F._v(u, 2.93, 0.87), [0, 1, 1], { color: '#c3c8c8' });
    F.sign({ y: 4.2, w: 3.8, h: 0.5, text: 'Laiti Jewelers', font: SCRIPT, bg: '#b9875c', fg: '#2c2016', out: 0.06, edge: '#a87a52' });
  }

  // ================================================================ 126 The Ambassador
  {
    const id = '224058128', { y0 } = S.shell(id, { h: 8.9, wall: STONE, side: STONE, parapet: 0.25, roof: '#c9c7c0' });
    const SILL = '#965a4b', PIL = '#8f5445', FR = '#4a3a33', CORN = '#352f2d', WOOD = '#64472f';
    const colonnade = (F, n, a, c, boarded) => {
      F.band(4.85, 0.3, SILL, 0.18, a, c);
      const w = (c - a) / n;
      for (let i = 0; i < n; i++) F.window(a + (i + 0.5) * w, 5.3, w - 0.62, 1.95, { frame: '#3f322c', glass: boarded(i) ? '#3d312b' : '#4a5866', mull: boarded(i) ? [1, 1] : [1, 2], emit: boarded(i) ? 0 : i % 4 === 1 ? 0.4 : 0.08 });
      for (let i = 0; i <= n; i++) {
        const u = Math.min(c - 0.2, Math.max(a + 0.2, a + i * w));
        F.box(u - 0.17, u + 0.17, 5.15, 7.1, 0, 0.2, { color: PIL }); F.box(u - 0.25, u + 0.25, 7.05, 7.35, 0, 0.28, { color: SILL }); F.box(u - 0.23, u + 0.23, 5.12, 5.32, 0, 0.26, { color: SILL });
      }
      F.band(7.35, 0.28, PIL, 0.24, a, c); F.panel(a, c, 7.63, 8.4, 0.05, { color: '#7c4a3a' });
      const m = Math.round(n * 0.75); for (let i = 0; i < m; i++) F.box(a + (c - a) * (i + 0.12) / m, a + (c - a) * (i + 0.88) / m, 7.75, 8.25, 0.05, 0.1, { color: FR });
    };
    const F = face(id, 'S', y0), L = F.L;
    colonnade(F, 9, 0, L, () => false);
    F.cornice({ y: 8.35, h: 0.8, depth: 0.95, color: CORN, dentils: 0.6, u0: -0.2, u1: L + 0.95 });
    // tavern front: dark red brick, small windows, timber fascia, the restaurant sign on the corner
    F.panel(0, L, -1.2, 3.35, 0.05, { color: '#68302a' });
    for (const u of [0.4, 4.6, 8.9, 12.3, L - 0.35]) F.box(u - 0.35, u + 0.35, -1.0, 3.3, 0.05, 0.22, { color: '#7d3a2e' });
    F.window(2.5, 1.5, 1.7, 1.0, { frame: '#5a4636', mull: [4, 3], glass: '#8c9a92', out: 0.05, emit: 0.35 });
    F.door(6.3, { double: true, w: 0.95, h: 2.35, color: '#3a2a22', glass: '#3a2a22', emit: 0.0, out: 0.05 });
    F.window(7.95, 1.4, 0.8, 1.2, { frame: '#5a4636', out: 0.05, mull: [1, 1], emit: 0.3 });
    F.door(10.6, { double: true, w: 0.85, h: 2.3, color: '#d9dad6', out: 0.05, emit: 0.55 });
    F.window(14.0, 1.4, 1.9, 0.95, { frame: '#5a4636', out: 0.05, mull: [2, 1], glass: '#5d7a4c', emit: 0.45 });
    F.box(0, L, 3.25, 4.2, 0, 0.35, { color: WOOD });
    for (let u = 0.35; u < L; u += 0.45) F.panel(u, u + 0.05, 3.27, 4.18, 0.36, { color: '#4f3825' });
    F.awning({ u0: 0, u1: L, y: 4.8, drop: 0.55, depth: 0.55, valance: 0.05, color: '#5f7a68' });
    const sg = { h: 0.78, y: 3.33, text: 'Ambassador Restaurant', font: BLACKLETTER, weight: 700, bg: '#a4552f', fg: '#1d1512' };
    F.sign({ ...sg, u: L - 3.0, w: 5.6, out: 0.46, edge: '#7a3f24' }); F.sign({ ...sg, u: 3.1, w: 5.6, out: 0.46, edge: '#7a3f24' });

    const E = face(id, 'E', y0);                                 // left = Shelden, falling away to the canal
    colonnade(E, 12, 0, E.L, (i) => i < 5);
    E.cornice({ y: 8.35, h: 0.8, depth: 0.95, color: CORN, dentils: 0.6, u0: -0.95, u1: E.L });
    E.panel(0, 5.2, -1.6, 3.35, 0.05, { color: '#68302a' }); E.window(1.6, 1.4, 1.3, 0.95, { frame: '#5a4636', out: 0.05, mull: [1, 1], glass: '#5d7a4c', emit: 0.45 }); E.window(3.8, 1.4, 1.3, 0.95, { frame: '#5a4636', out: 0.05, mull: [1, 1], glass: '#5d7a4c', emit: 0.45 });
    E.box(0, 5.2, 3.25, 4.2, 0, 0.35, { color: WOOD }); E.awning({ u0: 0, u1: 5.2, y: 4.8, drop: 0.55, depth: 0.55, valance: 0.05, color: '#5f7a68' });
    E.sign({ ...sg, u: 2.7, w: 4.8, out: 0.46, edge: '#7a3f24' });
    for (let y = -2.4, r = 0; y < 4.7; y += 0.52, r++) {          // rock-faced courses
      E.panel(5.2, E.L, y, y + 0.05, 0.02, { color: '#6d3a2d' });
      for (let u = 5.8 + (r % 2) * 0.7; u < E.L - 0.3; u += 1.45) E.panel(u, u + 0.05, y, y + 0.52, 0.02, { color: '#7a4334' });
    }
    E.windows({ us: [7.2, 9.4, 11.6, 13.8, 16.0], y: 2.35, w: 1.0, h: 0.95, frame: '#3f322c', mull: [2, 1], glass: '#5d7a4c', emit: 0.5, sill: SILL });
    E.door(19.6, { y: Math.max(-2.2, E.ground(19.6)), h: 2.1, color: '#4a3a33', glass: '#4a3a33', emit: 0 }); E.window(16.6, -0.9, 0.8, 0.9, { frame: '#4a3a33', mull: [1, 1] });

    const W = face(id, 'W', y0); W.panel(0.35, W.L, -2.5, 8.9, 0.03, { color: '#a7b1a5' }); for (let u = 1.2; u < W.L; u += 1.2) W.panel(u, u + 0.06, 4.8, 8.9, 0.04, { color: '#98a397' });
    W.box(9.6, 10.8, 5.6, 9.4, 0.03, 0.8, { color: '#8d9894' });

    const N = face(id, 'N', y0), g = N.ground(N.L / 2), WD = '#8c7b66';
    N.panel(0, N.L, -0.6, 8.9, 0.03, { color: '#a08f6e' }); N.panel(0, N.L, g - 1.2, -0.6, 0.05, { color: '#6d3d32' });
    N.windows({ n: 7, u0: 0.4, u1: N.L - 0.4, y: 5.0, w: 0.95, h: 1.85, arch: 0.18, frame: '#4a3a33', hood: '#8d7c5d', out: 0.03 });
    flat(N, { y: 7.05, w: 11.5, h: 1.75, out: 0.06, text: 'Ambassador', font: BLACKLETTER, weight: 700, bg: '#a08f6e', fg: '#d99a12' });
    N.box(0, N.L, 4.35, 4.6, 0, 1.6, { color: WD }); rail(N, 0, N.L, 4.6, 1.6, { color: WD, step: 1.1, back: 1.6 });
    for (const u of [0.4, 4, 7.8, 11.6, N.L - 0.4]) for (let i = 0; i < 4; i++) N.box(u - 0.08, u + 0.08, 2.9 + i * 0.38, 3.3 + i * 0.38, i * 0.36, i * 0.36 + 0.42, { color: WD });
    N.windows({ us: [1.8, 3.9, 6.6], y: 0.3, w: 1.05, h: 2.6, arch: 0, frame: '#2f3136', glass: '#6f8fae', mull: [1, 2], hood: '#8d7c5d', emit: 0.35, out: 0.03 });
    N.window(12.0, 0.9, 5.0, 1.5, { frame: '#5a4636', mull: [3, 1], glass: '#6f8797', emit: 0.35, out: 0.03 });
    flat(N, { u: 9.4, y: 2.6, w: 3.0, h: 0.6, out: 0.06, text: 'Ambassador', font: BLACKLETTER, bg: '#a08f6e', fg: '#d59b1c' });
    N.door(14.8, { y: g, h: 2.1, color: '#5a4636', glass: '#5a4636', emit: 0 });
  }

  // ================================================================ 200 Surplus Outlet, 206 Mining Gazette
  {
    const id = '225175336', MAR = '#7c3f38', { y0 } = S.shell(id, { h: 5.5, wall: MAR, side: '#7b4a38', parapet: 0.5 }), F = face(id, 'S', y0), L = F.L;
    F.box(-0.1, L + 0.1, 5.6, 6.1, 0, 0.35, { color: '#5a5550' }); F.box(0.4, L - 0.4, 4.75, 4.92, 0, 0.14, { color: '#9a5c50' }); F.box(0.4, 0.55, 4.4, 4.8, 0, 0.12, { color: '#9a5c50' }); F.box(L - 0.55, L - 0.4, 4.4, 4.8, 0, 0.12, { color: '#9a5c50' });
    F.panel(0, L, -0.8, 0.95, 0.03, { color: '#9c5646' });
    const shop = (u0, u1, d) => {
      F.storefront({ u0, u1, h: 3.3, bulk: 0.55, bulkColor: '#9c5646', transom: 0, frame: '#23262a', pane: 1.7, doors: d, emit: 0.4 });
      F.panel(u0, u1, 3.3, 4.5, 0.05, { color: '#23262a', noSnow: true });
      const n = Math.round((u1 - u0) / 1.9);
      for (let i = 0; i < n; i++) { const a = u0 + (u1 - u0) * i / n + 0.08, c = u0 + (u1 - u0) * (i + 1) / n - 0.08; F.panel(a, c, 3.38, 4.42, 0.06, { color: '#8b979c', noSnow: true, emit: 0.15 }); for (let k = 1; k < 7; k++) F.panel(a + (c - a) * k / 7 - 0.015, a + (c - a) * k / 7 + 0.015, 3.38, 4.42, 0.065, { color: '#5b6468', noSnow: true }); for (let k = 1; k < 4; k++) F.panel(a, c, 3.38 + 0.26 * k - 0.015, 3.38 + 0.26 * k + 0.015, 0.065, { color: '#5b6468', noSnow: true }); }
    };
    shop(0.6, 9.2, [0.5]); shop(10.2, L - 0.5, []);
    // green domed awning over the door
    const GR = '#1f5a45', uc = 4.9, r = 1.35, yb = 2.6, seg = 10, V = (t, y, k = 1) => F._v(uc + Math.cos(t) * r * k, y, 0.05 + Math.sin(t) * r * 0.95 * k);
    for (let i = 0; i < seg; i++) {
      const a = Math.PI * i / seg, c = Math.PI * (i + 1) / seg, m = (a + c) / 2, nm = [F.t[0] * Math.cos(m) + F.n[0] * Math.sin(m), 0, F.t[1] * Math.cos(m) + F.n[1] * Math.sin(m)], o = { color: i % 2 ? GR : '#286a52', noSnow: true };
      Q(V(a, yb), V(c, yb), V(c, yb + 1.1), V(a, yb + 1.1), nm, { color: GR, noSnow: true });
      for (let j = 0; j < 3; j++) { const p = j / 3 * Math.PI / 2, q = (j + 1) / 3 * Math.PI / 2; Q(V(a, yb + 1.1 + Math.sin(p) * 1.15, Math.cos(p)), V(c, yb + 1.1 + Math.sin(p) * 1.15, Math.cos(p)), V(c, yb + 1.1 + Math.sin(q) * 1.15, Math.cos(q)), V(a, yb + 1.1 + Math.sin(q) * 1.15, Math.cos(q)), [nm[0], 0.6 + j * 0.5, nm[2]], { ...o, noSnow: false }); }
    }
    const cell = S.textCell(3.6, 1.0, { text: 'SURPLUS OUTLET\nSURPLUS OUTLET', draw: (c, w, h) => { c.fillStyle = GR; c.fillRect(0, 0, w, h); c.fillStyle = '#f2f2ea'; c.fillRect(0, 2, w, 4); c.fillRect(0, h - 6, w, 4); c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `700 ${h * 0.34}px ${SERIF}`; for (const x of [0.22, 0.78]) { c.fillText('SURPLUS', w * x, h * 0.32, w * 0.42); c.fillText('OUTLET', w * x, h * 0.7, w * 0.42); } } });
    if (cell) for (let i = 0; i < seg; i++) { const a = Math.PI * (1 - i / seg), c = Math.PI * (1 - (i + 1) / seg), x0 = cell[0] + (cell[2] - cell[0]) * i / seg, x1 = cell[0] + (cell[2] - cell[0]) * (i + 1) / seg; S.signQuad([V(a, yb + 0.05, 1.02), V(c, yb + 0.05, 1.02), V(c, yb + 1.05, 1.02), V(a, yb + 1.05, 1.02)], [x0, cell[1], x1, cell[3]]); }
    const W = face(id, 'W', y0); W.windows({ us: [6.2, 8.4, 12.6, 14.6], y: 3.4, w: 1.0, h: 0.85, frame: '#d8d2c4', mull: [1, 1] }); W.door(3.2, { y: W.ground(3.2), color: '#c9ccc9', glass: '#c9ccc9', emit: 0, double: true });
    const N = face(id, 'N', y0); N.windows({ n: 4, y: 2.6, w: 1.0, h: 1.4, arch: 0.15, frame: '#4f4039', hood: '#6a3f30' }); N.windows({ n: 4, y: -0.8, w: 1.0, h: 1.4, arch: 0.15, frame: '#4f4039', hood: '#6a3f30' }); N.sign({ u: 9, y: 1.2, w: 5, h: 0.6, text: 'SURPLUS OUTLET', bg: '#eeeeea', fg: '#1f5a45', out: 0.08 });
    unit(-1826, -331, y0 + 5.5); unit(-1823, -336, y0 + 5.5, 1.2, 1.2);
  }
  {
    const id = '224160228', BR = '#a65a3a', { y0 } = S.shell(id, { h: 6.0, wall: BR, side: BR, parapet: 0.4, roof: '#55575b' }), F = face(id, 'S', y0), L = F.L;
    F.band(6.1, 0.35, '#5a5550', 0.12); F.band(0, 0.5, '#7d4530', 0.08); F.band(4.1, 0.14, '#c9b79a', 0.08);
    F.storefront({ u0: 1.0, u1: 9.4, h: 2.9, bulk: 0.7, bulkColor: '#7d4530', frame: '#3b3e42', transom: 0, pane: 2.1, doors: [0.88], emit: 0.4 });
    F.windows({ us: [12.3, 15.3, 18.4], y: 1.0, w: 1.9, h: 1.7, frame: '#3b3e42', mull: [2, 1], emit: 0.35 });
    F.sign({ u: 6.2, y: 4.5, w: 9.2, h: 1.1, text: 'The Daily Mining Gazette', font: BLACKLETTER, weight: 700, bg: '#e9e5d8', fg: '#17181a', out: 0.1, edge: '#3b3e42' });
    const N = face(id, 'N', y0), g = N.ground(N.L / 2), CO = '#b4b0a6';
    N.panel(0.6, N.L - 0.6, g - 0.4, g + 3.2, 0.03, { color: '#3a3330', noSnow: true });
    for (let i = 0; i < 6; i++) { const u = 0.6 + (N.L - 1.2) * i / 5; N.box(u - 0.4, u + 0.4, g - 0.5, g + 3.3, 0, 0.5, { color: CO }); }
    N.box(0.2, N.L - 0.2, g + 3.2, g + 3.6, 0, 0.7, { color: '#7b8488' });
    for (const u of [5, 13]) N.panel(u - 1.5, u + 1.5, g, g + 2.8, 0.05, { color: '#9aa3a4' });
    N.sign({ u: 5.5, y: 4.6, w: 5.6, h: 0.9, text: 'The Daily Mining Gazette', font: BLACKLETTER, weight: 700, bg: '#e9e5d8', fg: '#17181a', out: 0.08 });
    unit(-1801, -324, y0 + 6.0, 2.4, 1.8, 1.3); unit(-1801, -330, y0 + 6.0, 2.2, 1.6, 1.2); unit(-1810, -326, y0 + 6.0);
  }

  // ================================================================ 210 The Den
  {
    const id = '235892666', BK = '#22272b', { y0 } = S.shell(id, { h: 4.3, wall: BK, side: '#b59a78', parapet: 0.35, roof: '#6f7276' }), F = face(id, 'S', y0), L = F.L, k = L - 2.7;
    F.box(0, 0.35, -0.5, 4.75, 0, 0.3, { color: BK }); F.box(k - 0.2, k + 0.2, -0.5, 5.0, 0, 0.34, { color: BK }); F.box(L - 0.35, L, -0.5, 5.0, 0, 0.34, { color: BK }); F.box(k, L, 3.4, 4.95, 0, 0.2, { color: '#2d3338' });
    F.box(0.35, k - 0.2, 3.35, 4.6, 0, 0.18, { color: '#8a6a34' });
    flat(F, { u: (k + 0.15) / 2, y: 3.4, w: k - 0.6, h: 1.14, out: 0.2, draw: (c, w, h) => { const g = c.createLinearGradient(0, 0, w, 0); g.addColorStop(0, '#8a6a34'); g.addColorStop(0.6, '#c29a50'); g.addColorStop(1, '#b08a45'); c.fillStyle = g; c.fillRect(0, 0, w, h); c.fillStyle = '#14171a'; c.textBaseline = 'middle'; c.textAlign = 'right'; c.font = `800 ${h * 0.66}px Archivo,Arial,sans-serif`; c.fillText('DEN', w * 0.97, h * 0.52); const e = w * 0.97 - c.measureText('DEN').width - h * 0.08; c.font = `700 ${h * 0.32}px Archivo,Arial,sans-serif`; c.fillText('THE', e, h * 0.36); c.font = `600 ${h * 0.2}px Archivo,Arial,sans-serif`; c.fillText('RESTAURANT', e, h * 0.68); } });
    F.panel(0.35, k - 0.2, -0.5, 3.35, 0.03, { color: '#1b1f23', noSnow: true });
    for (let i = 0; i < 6; i++) { const a = 0.45 + (k - 0.75) * i / 6; F.panel(a, a + (k - 0.75) / 6 - 0.08, 0.35, 3.25, 0.05, { color: '#2c3036', noSnow: true, emit: 0.25 }); }
    for (let i = 0; i < 11; i++) { const u = 0.8 + (k - 1.8) * ((i * 0.618) % 1), y = 1.9 + ((i * 0.37) % 1) * 1.1; F.panel(u, u + 0.13, y, y + 0.13, 0.06, { color: '#ffd9a0', emit: 1, noSnow: true }); }
    F.panel(k + 0.2, L - 0.35, -0.5, 3.4, 0.02, { color: '#15181b', noSnow: true }); F.door((k + L) / 2, { h: 2.6, w: 1.1, color: '#2d3338', emit: 0.5, out: 0.02 });
    const N = face(id, 'N', y0), g = N.ground(N.L / 2); N.panel(0, N.L, g - 0.6, -0.4, 0.03, { color: '#7b6b5c' }); N.windows({ us: [2.4, 5.4], y: 1.0, w: 1.4, h: 1.0, frame: '#4a4d50', mull: [2, 1] }); N.door(8.6, { y: g, color: '#54483d', glass: '#54483d', emit: 0 });
    N.sign({ y: 4.7, w: 5, h: 1.0, text: 'THE DEN', bg: '#f1f1ee', fg: '#20262b', out: 0.1 });
    unit(-1788, -337, y0 + 4.3); unit(-1785, -334, y0 + 4.3); unit(-1782, -338, y0 + 4.3, 1.4, 1.4, 1.2); unit(-1786.5, -328, y0 + 4.3);
  }

  // ================================================================ 220-224 Shelden, The Print Shop
  {
    const id = '224160227', TAN = '#b39664', SS = '#8c5540', SS2 = '#a06650', { y0 } = S.shell(id, { h: 8.0, wall: TAN, side: '#a5895c', parapet: 0.3, roof: '#5b5d61' }), F = face(id, 'S', y0), L = F.L, m = L / 2;
    const o = { y: 4.95, h: 1.75, frame: '#3a2f29', mull: [1, 2] };
    F.band(4.15, 0.5, SS, 0.16); F.band(4.62, 0.16, SS2, 0.26); F.band(6.95, 0.22, SS2, 0.1);
    F.panel(0, L, 7.2, 7.75, 0.03, { color: '#9b7f50' }); for (let i = 0; i < 9; i++) F.box(0.7 + i * (L - 1.0) / 9, 0.7 + (i + 0.82) * (L - 1.0) / 9, 7.27, 7.68, 0.03, 0.09, { color: '#c0a573' });
    const ionic = (u, w = 0.46) => { F.pilaster(u, w, 4.78, 6.85, SS2, 0.2); F.box(u - w * 0.75, u + w * 0.75, 6.62, 6.95, 0, 0.3, { color: SS }); F.box(u - w * 0.68, u + w * 0.68, 4.78, 5.0, 0, 0.28, { color: SS }); };
    F.window(1.6, 4.95, 1.05, 1.75, o); F.windows({ us: [4.1, 5.5, 6.9, 8.3], w: 1.15, ...o, glass: DKGLASS, mull: [1, 1] }); F.window(m, 4.95, 1.0, 1.75, o);
    F.windows({ us: [L - 7.6, L - 5.95, L - 4.3], w: 1.05, ...o }); F.window(L - 1.6, 4.95, 1.05, 1.75, o);
    for (const u of [0.35, 2.8, m - 0.95, m + 0.95, L - 2.8, L - 0.35]) ionic(u); for (const u of [L - 8.45, L - 6.78, L - 5.12, L - 3.5]) F.pilaster(u, 0.28, 4.78, 6.8, SS2, 0.12);
    F.cornice({ y: 7.8, h: 0.6, depth: 0.85, color: '#2f3a34', u1: L + 0.7 });
    // left shop: tan sign band over a dark front; right shop: white band
    F.storefront({ u0: 0.5, u1: m - 1.2, h: 2.75, bulk: 0.5, bulkColor: '#4a3630', frame: '#40322b', transom: 0, doors: [0.36], pane: 2.4, emit: 0.35 }); F.panel(0.3, m - 1.15, 2.75, 4.12, 0.04, { color: '#c4a486' });
    F.storefront({ u0: m + 1.2, u1: L - 0.5, h: 2.75, bulk: 0.35, bulkColor: '#6f7f75', frame: '#e5e3d8', transom: 0, doors: [0.5], pane: 2.6, emit: 0.45 }); F.box(m + 1.15, L - 0.3, 2.75, 4.12, 0, 0.14, { color: '#efeee6' });
    for (let y = 2.95; y < 4.1; y += 0.2) F.panel(m + 1.2, L - 0.35, y, y + 0.025, 0.15, { color: '#d5d4cb' });
    F.sign({ u: m + 4.3, y: 2.85, w: 1.5, h: 1.2, text: 'THE\nPRINT\nSHOP', bg: '#16222c', fg: '#7fb6cf', border: '#c9a64e', out: 0.26 });
    for (const u of [m - 0.95, m + 0.95]) F.box(u - 0.22, u + 0.22, -0.6, 4.15, 0, 0.28, { color: SS }); F.box(m - 1.3, m + 1.3, 3.75, 4.15, 0, 0.4, { color: SS2 });
    F.panel(m - 0.75, m + 0.75, -0.4, 3.75, 0.02, { color: '#d9cdb5' }); F.window(m, 2.8, 1.1, 0.65, { frame: '#d9cdb5', mull: [1, 1], emit: 0.4 }); F.door(m, { h: 2.2, color: '#eceade', out: 0.02 });
    // rear: dark brick, ghost sign, iron stair; painted west wall
    const N = face(id, 'N', y0), g = N.ground(N.L / 2); N.panel(0, N.L, g - 1, 8.3, 0.03, { color: '#5d4334' });
    N.windows({ us: [1.8, 6.6, 9.6, 12.1, 14.6, 17.0, 19.8], y: 4.4, w: 1.05, h: 1.9, arch: 0.2, frame: '#2f2622', hood: '#4a3529', out: 0.03 }); N.window(4.2, 4.4, 1.05, 1.9, { arch: 0.2, glass: '#4a3529', frame: '#3b2a22', mull: [1, 1], emit: 0, out: 0.03 });
    N.windows({ us: [16.6, 19.4], y: 0.4, w: 0.9, h: 1.5, frame: '#2f2622', out: 0.03 }); N.door(11.4, { y: g, h: 2.1, color: '#6d4a37', glass: '#8b8378', emit: 0.1, out: 0.03 }); N.panel(7.75, 8.65, 4.05, 6.15, 0.07, { color: '#8b8378', noSnow: true });
    flat(N, { u: 8, y: 6.75, w: 12, h: 1.2, out: 0.05, text: "MILLER'S DEPARTMENT STORE", bg: '#5d4334', fg: '#745743', res: 30 });
    N.box(7.4, 9.0, 3.9, 4.05, 0, 1.2, { color: '#26282b' }); rail(N, 7.4, 9.0, 4.05, 1.2, { color: '#26282b', back: 1.2 });
    const st = 9; for (let i = 0; i < st; i++) { const y = 3.9 - (3.9 - g) * (i + 1) / st, u = 7.4 - (i + 1) * 0.5; N.box(u, u + 0.52, y, y + 0.1, 0.1, 1.15, { color: '#26282b' }); }
    for (const k of [0.1, 1.17]) for (const [d, t] of [[-0.12, 0.26], [1.0, 0.08]]) N._slab([[7.4 - st * 0.5, g + d], [7.4, 3.9 + d], [7.4, 3.9 + d + t], [7.4 - st * 0.5, g + d + t]], k - 0.05, k, { color: '#26282b' });
    const W = face(id, 'W', y0); W.panel(0.35, W.L, -3.2, 8.28, 0.03, { color: '#d3cfc4' }); W.windows({ us: [6.5, 12.5], y: 4.9, w: 1.0, h: 1.8, frame: '#5b4a3f', out: 0.03 });
    const E = face(id, 'E', y0); E.windows({ us: [2.2, 7, 11.5, 16, 20.5, 25], y: 4.9, w: 1.0, h: 1.75, arch: 0.18, frame: '#3a2f29', hood: '#8c744a' }); E.windows({ us: [2.4], y: 0.8, w: 2.2, h: 1.9, frame: '#e5e3d8', mull: [2, 1], emit: 0.4 });
    chimney(-1776.5, -324, y0 + 8, y0 + 9.6, 1.0, '#9c5b3c');
  }

  // ================================================================ 302 Michigan Made, 304 Joey's Seafood & Grill, 308 Down Wind Sports
  {
    const id = '235892678', CR = '#d9cba6', BRN = '#84634a', { y0 } = S.shell(id, { h: 7.7, wall: CR, side: '#c4a26c', parapet: 0.7 }), F = face(id, 'S', y0), L = F.L;
    F.parapet([[0, 1.3, 8.9], [L - 1.3, L, 8.9]], 8.4, CR); F.box(0, L, 8.38, 8.55, 0, 0.12, { color: '#efe8d2' }); F.band(7.35, 0.24, BRN, 0.09); F.band(3.72, 0.16, BRN, 0.1);
    for (const u of [2.3, L / 2, L - 2.3]) { F.window(u, 4.7, 2.3, 2.0, { frame: BRN, mull: [2, 2], glass: '#6c7780' }); F.box(u - 1.35, u + 1.35, 4.4, 4.62, 0, 0.16, { color: '#96755a' }); F.box(u - 1.3, u + 1.3, 6.8, 6.95, 0, 0.08, { color: BRN }); }
    { const y = 7.95, N = 12, uc = L / 2; for (const [r, k, c] of [[0.42, 0.06, BRN], [0.28, 0.09, '#a98c6c']]) for (let i = 0; i < N; i++) { const a = i / N * 6.2832, d = (i + 1) / N * 6.2832; Q(F._v(uc, y, k), F._v(uc + Math.cos(a) * r, y + Math.sin(a) * r, k), F._v(uc + Math.cos(d) * r, y + Math.sin(d) * r, k), F._v(uc + Math.cos(d) * r, y + Math.sin(d) * r, k), [F.n[0], 0, F.n[1]], { color: c }); } }
    F.storefront({ u0: 0.6, u1: 6.0, h: 2.75, bulk: 0.6, bulkColor: '#a27843', frame: '#6a3f22', transom: 0, doors: [0.5], doorColor: '#6a3f22', pane: 2.0, emit: 0.5 });
    F.storefront({ u0: 7.5, u1: 12.7, h: 2.75, bulk: 0.62, bulkColor: '#2b4a9a', frame: '#e9e3d0', transom: 0, doors: [0.45], pane: 2.2, emit: 0.5 });
    for (const [a, c] of [[7.55, 9.2], [10.5, 12.65]]) { const n = Math.round((c - a) / 0.2); for (let r = 0; r < 3; r++) for (let i = 0; i < n; i++) F.panel(a + (c - a) * i / n, a + (c - a) * (i + 1) / n, 0.02 + r * 0.2, 0.22 + r * 0.2, 0.09, { color: ['#c23a31', '#22357c', '#f0c92e', '#3aa0a8'][(i * 3 + r * 2 + ((i * r) % 3)) % 4], noSnow: true }); }
    F.door(L - 0.95, { h: 2.15, color: '#d5d6d2', emit: 0.25 }); F.window(L - 0.95, 2.6, 1.0, 0.65, { frame: BRN, mull: [1, 1] }); F.door(6.75, { h: 2.15, color: '#8b6b4c', emit: 0.2 });
    const BL = '#1f49a8', aw = { y: 3.7, drop: 0.85, depth: 1.15, valance: 0.3, color: BL };
    F.awning({ ...aw, u0: 0.5, u1: 6.1 }); F.awning({ ...aw, u0: 7.4, u1: 12.8 });
    const slope = (u, w, t0, t1, o) => { const r = S.textCell(w, (t1 - t0) * 1.43, { bg: BL, fg: '#f4f6ff', ...o }); if (r) { const p = (uu, t) => F._v(uu, 3.7 - 0.85 * (1 - t) + 0.03, 1.15 * (1 - t) + 0.02); S.signQuad([p(u - w / 2, t0), p(u + w / 2, t0), p(u + w / 2, t1), p(u - w / 2, t1)], r); } };
    slope(3.3, 4.2, 0.2, 0.75, { text: 'Michigan Made', font: SCRIPT }); slope(10.1, 5.0, 0.15, 0.7, { text: 'CHICKEN, BURGERS, RIBS, STEAK AND PASTA\nBEER, WINE AND COCKTAILS', weight: 600 });
    flat(F, { u: 10.0, y: 3.82, w: 4.6, h: 0.72, out: 0.22, draw: (c, w, h) => { c.clearRect(0, 0, w, h); c.textBaseline = 'middle'; c.lineJoin = 'round'; const t = (s, x, y, p, col) => { c.font = `800 ${p}px ${SERIF}`; c.strokeStyle = '#111827'; c.lineWidth = h * 0.09; c.strokeText(s, x, y); c.fillStyle = col; c.fillText(s, x, y); }; t("JOEY'S", w * 0.02, h * 0.54, h * 0.74, '#7da4ee'); t('SEAFOOD', w * 0.53, h * 0.3, h * 0.42, '#f6f7f8'); t('& GRILL', w * 0.57, h * 0.72, h * 0.42, '#f6f7f8'); } });
    const W = face(id, 'W', y0), k = W.L; W.windows({ us: [k - 2.6, k - 5, k - 9.2, k - 11, k - 13, k - 16.6, k - 18.6], y: 4.7, w: 1.0, h: 1.8, frame: BRN }); W.window(5, 4.7, 1.9, 1.5, { frame: BRN, mull: [2, 1] }); W.window(5, 0.2, 1.6, 1.9, { frame: '#e8e4da', mull: [2, 1] });
    W.panel(k - 5.5, k, -1.5, 8.4, 0.02, { color: CR });
    const N = face(id, 'N', y0); N.windows({ n: 3, y: 4.6, w: 1.0, h: 1.8, frame: '#6a4a36' }); N.door(4.5, { y: N.ground(4.5), color: '#6a4a36', emit: 0.1 });
  }
  {
    const id = '235892620', BR = '#94664a', { y0 } = S.shell(id, { h: 4.7, wall: BR, side: '#7d5a44', parapet: 0.55, roof: '#e3e1da' }), F = face(id, 'S', y0), L = F.L;
    F.box(0, L, 5.1, 5.3, 0, 0.15, { color: '#cfc4ae' }); F.band(3.5, 0.18, '#cfc4ae', 0.1);
    F.storefront({ u0: 0.6, u1: 13.4, h: 3.1, bulk: 0.5, bulkColor: '#6b4534', frame: '#3b3e42', transom: 0.5, doors: [0.5], pane: 2.1, emit: 0.45 });
    F.storefront({ u0: 14.4, u1: L - 0.6, h: 3.1, bulk: 0.5, bulkColor: '#6b4534', frame: '#3b3e42', transom: 0.5, doors: [0.3], pane: 2.1, emit: 0.35 });
    F.sign({ u: 7, y: 3.8, w: 9.5, h: 0.95, text: 'DOWN WIND SPORTS', bg: '#1d3f63', fg: '#f3f5f2', out: 0.16 });
    const N = face(id, 'N', y0); N.sign({ u: N.L - 4, y: 0.2, w: 6.0, h: 2.6, text: 'DOWN WIND\nSPORTS', bg: '#1f58b8', fg: '#eef2fb', out: 0.08, res: 48 }); N.door(12, { y: N.ground(12), color: '#54483d', glass: '#54483d', emit: 0 }); N.windows({ us: [3, 6.5, 9.4], y: 0.6, w: 1.2, h: 1.3, frame: '#54483d' });
    unit(-1716, -334, y0 + 4.7); unit(-1709, -328, y0 + 4.7);
  }

  // ================================================================ 314 I. E. Swift store, 318, 320 Hall Building, Swift warehouse
  {
    const id = '235892639', BF = '#bfa27c', { y0 } = S.shell(id, { h: 8.4, wall: BF, side: '#a98d6b', parapet: 0.4 }), F = face(id, 'S', y0), L = F.L;
    F.windows({ n: 5, u0: 0.5, u1: L - 0.5, y: 4.9, w: 1.55, h: 2.2, arch: 0.32, hood: '#cdb48e', frame: '#e7dfcc', sill: '#8f5846', mull: [2, 2] });
    F.cornice({ y: 7.9, h: 0.75, depth: 0.85, color: '#5a4434', brackets: 8 }); F.band(4.3, 0.34, '#8f5846', 0.12);
    flat(F, { y: 3.62, w: 4.4, h: 0.56, out: 0.14, text: 'I. E. SWIFT CO. 1911', font: SERIF, bg: '#8f5846', fg: '#5f3529' }); F.box(0, L, 3.55, 4.25, 0, 0.12, { color: '#8f5846' });
    F.storefront({ u0: 0.6, u1: L - 0.6, h: 3.4, bulk: 0.5, frame: '#4a3a30', bulkColor: '#6d4a37', transom: 0.8, doors: [0.25, 0.75], pane: 2.0, emit: 0.4 });
    F.sign({ u: L / 2, y: 2.62, w: 4.4, h: 0.5, text: 'THE MARKETPLACE', font: SERIF, bg: '#2f4a3c', fg: '#efe6cc', out: 0.2 });
    const N = face(id, 'N', y0), g = N.ground(N.L / 2); N.windows({ n: 5, y: 1.0, w: 1.2, h: 1.9, arch: 0.18, frame: '#4a3a30', hood: '#8d7050' }); N.windows({ n: 5, y: 4.4, w: 1.2, h: 1.7, arch: 0.18, frame: '#4a3a30', hood: '#8d7050' });
    flat(N, { y: 6.9, w: 12.5, h: 1.25, out: 0.05, text: 'I. E. SWIFT CO.', bg: '#4a4038', fg: '#f0ece2', res: 40 }); N.door(4, { y: g, color: '#4a3a30', emit: 0.2 }); N.door(11, { y: g, color: '#4a3a30', emit: 0.2, double: true });
    b.prism(rc(-1698.5, -1689, -338, -331), y0 + 8.4, y0 + 11.2, { color: '#e9e6dd', roofColor: '#8d8a84' }); face(rc(-1698.5, -1689, -338, -331), 'W', y0 + 8.4).windows({ n: 4, y: 1.1, w: 0.9, h: 0.9, frame: '#8d8a84', mull: [1, 1] });
    const W = face(id, 'W', y0); W.windows({ us: [W.L - 3, W.L - 6.5, W.L - 12, W.L - 15.5], y: 5.4, w: 1.1, h: 1.6, arch: 0.2, frame: '#e7dfcc', hood: '#97795a' });
    chimney(-1700.4, -322, y0 + 8.4, y0 + 10.2, 0.9, '#8a5a40');
  }
  {
    const id = '235892628', BR = '#7f4f3d', { y0 } = S.shell(id, { h: 7.6, wall: BR, side: '#8b6a50', parapet: 0.4 }), F = face(id, 'S', y0), L = F.L;
    F.windows({ n: 2, y: 4.7, w: 1.35, h: 1.9, lintel: '#a87a62', sill: '#a87a62', frame: '#3a2f29' }); F.cornice({ y: 7.2, h: 0.65, depth: 0.6, color: '#37302d', dentils: 0.4 });
    F.storefront({ h: 3.2, doors: [0.8], frame: '#33291f', bulkColor: '#5a3a2d' }); F.band(3.5, 0.5, '#5a3a2d', 0.14); const N = face(id, 'N', y0); N.windows({ n: 2, y: 4.5, w: 1, h: 1.6 }); N.windows({ n: 2, y: 0.8, w: 1, h: 1.6 });
  }
  {
    const id = '235892629', BR = '#93503f', SS = '#a9604d', SS2 = '#b87362', { y0 } = S.shell(id, { h: 13.4, wall: BR, side: '#a07e5f', parapet: 0, roof: '#7f8b95' }), F = face(id, 'S', y0), L = F.L;
    const E = face(id, 'E', y0), DK = '#3b2f29', EV = '#2f2b2b';
    const upper = (G, xs, pw) => {
      G.panel(0, G.L, -4.5, 13.4, 0.02, { color: BR });
      G.band(4.25, 0.4, SS, 0.2); G.band(8.15, 0.3, SS2, 0.16); G.band(11.75, 0.18, SS2, 0.14);
      for (const u of xs) {
        for (const s of [-1, 1]) G.window(u + s * pw * 0.27, 5.0, pw * 0.42, 2.05, { frame: DK, glass: '#6c7780', out: 0.02 });
        G.box(u - pw * 0.53, u + pw * 0.53, 7.12, 7.42, 0.02, 0.1, { color: SS }); G.box(u - pw * 0.53, u + pw * 0.53, 4.7, 4.9, 0.02, 0.18, { color: SS2 });
        G.window(u, 8.75, pw, 2.75, { frame: DK, mull: [2, 1], glass: '#76828b', out: 0.02 }); G.panel(u - pw / 2, u + pw / 2, 10.45, 10.6, 0.1, { color: DK }); G.panel(u - pw / 2, u + pw / 2, 9.55, 9.63, 0.1, { color: DK });
        G.box(u - pw * 0.55, u + pw * 0.55, 8.45, 8.68, 0.02, 0.2, { color: SS2 });
      }
      for (const u of [0.35, G.L - 0.35]) for (let y = 4.7, i = 0; y < 11.7; y += 0.5, i++) G.box(u - (i % 2 ? 0.35 : 0.22), u + (i % 2 ? 0.35 : 0.22), y, y + 0.46, 0.02, 0.09, { color: i % 2 ? SS : SS2 });
      // diaper-work frieze
      G.panel(0.1, G.L - 0.1, 12.0, 13.3, 0.04, { color: '#7d4236' }); for (let u = 0.3, i = 0; u < G.L - 0.5; u += 0.62, i++) for (let r = 0; r < 2; r++) G.panel(u + (r % 2) * 0.31, u + (r % 2) * 0.31 + 0.24, 12.2 + r * 0.55, 12.44 + r * 0.55, 0.05, { color: '#b77a62' });
    };
    upper(F, [3.4, L / 2, L - 3.4], 3.3); upper(E, [3.4, 9.4, 15.4, 21.4, 27.6], 2.7);
    const top = rc(-1681.1, -1660.2, -350.9, -315.7); b.prism(top, y0 + 13.4, y0 + 13.75, { color: EV, roofColor: '#7f8b95', bottom: true });
    // ground floor: left shop with awning, twin sandstone entrances, brick office front
    F.storefront({ u0: 0.6, u1: 5.9, h: 3.6, frame: DK, bulkColor: '#5a3a2d', transom: 0.9, transomColor: '#4c3d6b', doors: [0.2], pane: 1.8, emit: 0.4 });
    F.awning({ u0: 0.5, u1: 6.0, y: 3.15, drop: 0.5, depth: 1.0, valance: 0.4, color: '#223a6c' }); flat(F, { u: 3.25, y: 2.27, w: 5.2, h: 0.36, out: 1.03, text: 'DOUGLASS REAL ESTATE', bg: '#f3f3f0', fg: '#223a6c' });
    for (const u of [6.5, 8.55, 10.6]) { F.box(u - 0.28, u + 0.28, -0.4, 3.9, 0.02, 0.34, { color: SS }); F.box(u - 0.38, u + 0.38, 3.5, 3.9, 0.02, 0.44, { color: SS2 }); }
    F.box(6.1, 11.0, 3.9, 4.25, 0.02, 0.46, { color: SS2 });
    for (const u of [7.52, 9.58]) { F.panel(u - 0.75, u + 0.75, -0.4, 3.9, 0.03, { color: '#1f1b1a', noSnow: true }); F.door(u, { h: 2.4, color: DK, out: 0.03, emit: 0.4 }); F.window(u, 2.75, 1.2, 0.8, { frame: DK, mull: [1, 1], glass: '#a68a4b', emit: 0.5, out: 0.03 }); }
    F.panel(11.0, L, -1, 1.05, 0.05, { color: '#5e4136' }); F.window(14.4, 1.1, 5.4, 2.7, { frame: DK, mull: [3, 1], emit: 0.35, out: 0.05 }); F.panel(11.7, 17.1, 2.65, 2.78, 0.13, { color: DK }); F.box(11.7, 17.1, 2.78, 3.75, 0.1, 0.12, { color: '#c9d0cd' });
    flat(F, { u: 14.4, y: 1.7, w: 1.6, h: 0.7, out: 0.13, text: 'Frank A. Douglass\nAgency', font: SERIF, weight: 600, bg: '#46525f', fg: '#e6cf8a' });
    E.windows({ us: [3.4, 9.4], y: 1.0, w: 2.6, h: 2.4, frame: DK, mull: [2, 2], emit: 0.3, out: 0.02, sill: SS2 }); E.windows({ us: [21.4, 27.6], y: -0.3, w: 1.6, h: 1.7, frame: DK, out: 0.02 });
    const W = face(id, 'W', y0); flat(W, { u: 11.5, y: 9.9, w: 17, h: 2.6, out: 0.05, text: 'DOUGLASS AGENCY', bg: '#2b2928', fg: '#efece2', res: 26 }); W.panel(20.5, W.L, 9.4, 13.3, 0.04, { color: '#d9d2bf' });
    const N = face(id, 'N', y0); N.panel(0, N.L, -4.5, 13.3, 0.02, { color: '#7c5f48' }); for (const y of [0.6, 4.9, 8.9]) N.windows({ n: 5, y, w: 1.15, h: 2.1, arch: 0.18, frame: DK, hood: '#6a4f3b', out: 0.02 }); N.windows({ n: 4, y: -2.6, w: 1.1, h: 1.5, frame: DK, out: 0.02 });
  }
  {
    const id = '235892622', BR = '#95745a', { y0, top } = S.shell(id, { h: 5.4, front: 'N', wall: BR, side: BR, parapet: 0, win: { floorH: 2.9, w: 1.1, spacing: 3, h: 0.5 } });
    gable(XZ, -1700.4, -1685, -390.4, -360.1, top, top + 4.6, { ridge: 'c', wall: BR, roof: '#6d6f73', trim: '#e9e6dd', over: 0.3 });
    const N = face(id, 'N', y0); for (const [y, a, c] of [[2.7, 1.5, N.L - 1.5], [5.6, 4, N.L - 4]]) { N.box(a, c, y - 0.2, y, 0, 1.8, { color: '#dfdcd2' }); rail(N, a, c, y, 1.8, { color: '#eeece4', step: 1.0, back: 1.8 }); }
    for (const u of [4.2, N.L - 4.2]) { N.window(u, 0.2, 1.9, 2.0, { frame: '#eeece4', mull: [2, 1], emit: 0.3 }); N.window(u, 2.8, 1.9, 2.0, { frame: '#eeece4', mull: [2, 1], emit: 0.3 }); } N.window(N.L / 2, 5.7, 1.9, 2.0, { frame: '#eeece4', mull: [2, 1], emit: 0.4 });
    for (const u of [1.6, N.L - 1.6]) N.box(u - 0.1, u + 0.1, -0.6, 2.5, 1.6, 1.8, { color: '#eeece4' });
    const Sg = face(id, 'S', y0); flat(Sg, { y: 3.6, w: 10, h: 1.0, out: 0.05, text: 'I. E. SWIFT CO.', bg: '#3f3a36', fg: '#f0ece2', res: 40 });
  }

  // ================================================================ south side: 101-105, 109 Odd Fellows, 113, parking deck
  {
    const id = '1501640267', CRM = '#ddd2b6', BR = '#6d3c33', lowR = rc(-1925.2, -1915, -300, -279.7), bk = rc(-1929, -1914.8, -279.7, -270.2);
    const { y0 } = S.shell(lowR, { h: 3.3, front: 'N', wall: BR, side: CRM, parapet: 0, tag: id }); gable(XZ, -1925.2, -1915, -300, -279.7, y0 + 3.3, y0 + 5.9, { ridge: 'c', wall: BR, roof: SHINGLE });
    const N = face(lowR, 'N', y0); N.windows({ us: [2.4, 7.8], y: 0.9, w: 2.2, h: 1.3, frame: '#f1ece0', mull: [2, 1], emit: 0.3 }); N.door(5.1, { color: '#f1ece0' });
    const W = face(lowR, 'W', y0); W.windows({ us: [2.4, 8.6, 14.8], y: 1.4, w: 1.9, h: 1.1, frame: '#8a7a5c', mull: [3, 1] }); W.door(5.6, { y: Math.max(0, W.ground(5.6)), color: '#7a4b36' }); W.door(11.8, { y: Math.max(0, W.ground(11.8)), color: '#7a4b36' });
    for (const u of [2.4, 8.6, 14.8]) { const [x, z] = W.P(17.8 - u + 2.5); gable(XZ, x - 0.35, x + 2.6, z - 1.1, z + 1.1, y0 + 3.55, y0 + 4.7, { ridge: 'a', wall: CRM, roof: SHINGLE, over: 0.2, rake: 0.2 }); }
    const B = S.shell(bk, { h: 6.0, front: 'W', wall: CRM, side: CRM, parapet: 0, tag: id }); gable(XZ, -1929, -1914.8, -279.7, -270.2, B.top, B.top + 3.0, { ridge: 'a', wall: CRM, roof: SHINGLE, trim: '#a35f4c' });
    const BW = face(bk, 'W', B.y0); BW.window(4.2, 4.0, 1.7, 1.4, { frame: '#5a5550', mull: [2, 1] }); BW.window(4.2, 0.9, 1.5, 1.7, { frame: '#5a5550' }); BW.window(BW.L / 2, 6.9, 0.7, 0.9, { frame: '#5a5550' }); BW.door(7.2, { y: 0, color: '#7a4b36' });
    const BS = face(bk, 'S', B.y0); BS.windows({ n: 4, y: 3.9, w: 1.0, h: 1.4, frame: '#f1ece0' });
  }
  {
    const id = '224058127', BR = '#a3764c', TR = '#5a4a68', SS = '#80463a', fr = rc(-1915.1, -1899.7, -300.1, -291.5), bk = rc(-1914.9, -1899.65, -291.5, -273.05);
    const { y0 } = S.shell(fr, { h: 13.2, front: 'N', wall: BR, side: '#b08a5e', parapet: 0.35, roof: '#d8d6d0', tag: id }); S.shell(bk, { h: 11.4 - 0, front: 'N', wall: '#5b4d43', side: '#5b4d43', parapet: 0.3, roof: '#e6e4de', tag: id });
    const N = face(fr, 'N', y0), L = N.L; // left = east
    N.band(12.6, 0.3, '#8b6440', 0.1); N.band(11.2, 0.22, '#8b4a40', 0.12); N.panel(3.1, L - 3.1, 11.45, 12.55, 0.04, { color: '#a8695a' });
    for (const u of [1.6, L - 1.6]) { N.window(u, 8.0, 1.25, 2.6, { arch: 0.32, frame: '#e8e6ea', hood: '#b8895c', mull: [1, 2] }); N.window(u, 4.6, 1.35, 2.5, { frame: TR, mull: [1, 2] }); N.box(u - 0.95, u + 0.95, 7.2, 7.42, 0, 0.14, { color: TR }); }
    for (let i = 0; i < 3; i++) { const u = L / 2 + (i - 1) * 3.0; N.window(u, 8.0, 2.05, 2.6, { arch: 0.42, frame: '#e8e6ea', hood: '#b8895c', mull: [2, 2] }); N.window(u, 4.55, 2.75, 2.7, { frame: TR, mull: [2, 1], fw: 0.12, emit: 0.05 }); N.panel(u - 1.37, u + 1.37, 6.25, 6.35, 0.08, { color: TR }); }
    N.box(L / 2 - 4.6, L / 2 + 4.6, 7.35, 7.6, 0, 0.18, { color: TR }); N.band(7.75, 0.14, '#8b6440', 0.1, L / 2 - 4.6, L / 2 + 4.6);
    N.box(0, L, 3.65, 4.2, 0, 0.4, { color: '#4c4150' }); N.panel(0, L, -1, 3.65, 0.02, { color: SS });
    N.storefront({ u0: 0.9, u1: L - 3.3, h: 3.5, bulk: 0.45, bulkColor: '#4c4150', frame: '#5c5666', transom: 0.8, transomColor: '#7f8a82', doors: [0.5], doorColor: '#c5c8c8', pane: 2.0, emit: 0.12, out: 0.02 });
    N.panel(L - 2.9, L - 0.5, -0.5, 3.0, 0.04, { color: '#4c4150' }); N.pediment({ u0: L - 3.1, u1: L - 0.3, y0: 3.0, y1: 3.75, color: '#5a4a68', out: 0.5, th: 0.5 }); N.door(L - 1.7, { h: 2.3, color: '#3a3240', out: 0.04, emit: 0.1 });
    const W = face(fr, 'W', y0);                                    // left = Shelden
    flat(W, { u: 4.5, y: 8.3, w: 7.2, h: 4.2, out: 0.05, text: 'KIRKISH\nAppliances\n& Home', scale: [1, 0.72, 0.72], font: SERIF, bg: '#2e2e30', fg: '#dedbd2', res: 40 });
    const BS = face(bk, 'S', y0), g = BS.ground(BS.L / 2); BS.windows({ n: 4, y: g + 4.4, w: 1.1, h: 1.3, frame: '#cfc8b8' }); BS.door(3, { y: g, color: '#8d8a84', glass: '#8d8a84', emit: 0 }); BS.door(11, { y: g, color: '#8d8a84', glass: '#8d8a84', emit: 0 });
    chimney(-1900.6, -293, y0 + 13, y0 + 15, 0.8);
  }
  {
    const id = '225175321', MR = '#6b2f34', { y0 } = S.shell(id, { h: 6.0, front: 'N', wall: MR, side: '#5f2c30', parapet: 0, roof: SHINGLE }), F = face(id, 'N', y0), L = F.L, m = L / 2;
    gable(XZ, -1895.6, -1883.3, -299.6, -280.2, y0 + 6.0, y0 + 8.6, { ridge: 'c', wall: MR, roof: SHINGLE, trim: '#54262b' });
    F.parapet([[0, 1.2, 7.4], [1.2, 3.2, 6.9], [3.2, m - 1.6, 8.0], [m + 1.6, L - 3.2, 8.0], [L - 3.2, L - 1.2, 6.9], [L - 1.2, L, 7.4], [m - 1.6, m + 1.6, 9.2]], 6.0, MR); F.pediment({ u0: m - 1.75, u1: m + 1.75, y0: 9.2, y1: 10.1, color: '#54262b', out: 0.08, th: 0.45 });
    F.band(5.75, 0.2, '#874a4c', 0.14); F.windows({ us: [2.2, m - 1.1, m + 1.1, L - 2.2], y: 3.9, w: 1.0, h: 1.5, frame: '#a87d74' });
    F.storefront({ u0: 0.8, u1: L - 0.8, h: 2.9, bulk: 0.6, bulkColor: '#54262b', frame: '#4a2125', transom: 0.4, doors: [0.5], doorColor: '#4a2125', emit: 0.2 }); F.awning({ u0: 0.6, u1: L - 0.6, y: 3.45, drop: 0.4, depth: 0.9, valance: 0.2, color: '#4d3a55' });
    const B = face(id, 'S', y0), g = B.ground(B.L / 2); B.windows({ n: 3, y: Math.max(g + 0.8, 3.2), w: 1.0, h: 1.4, frame: '#a87d74' });
    const E = face(id, 'E', y0); E.windows({ us: [4, 9, 14], y: 3.9, w: 0.9, h: 1.4, frame: '#a87d74' });
  }
  {
    const id = '225175320', x0 = -1883.1, x1 = -1852.9, z0 = -300.2, z1 = -280.2, y0 = H(-1868, -300.8), GR = '#2c4a40', s = y0 + 4.2;
    b.prism(rc(x0, x1, z0, z1), s, s + 1.15, { color: GR, roofColor: '#e6e2d8', bottom: true }); S.colliders.push({ ring: rc(x0, x1, z0, z1), bottom: s, top: s + 1.15, tag: id });
    for (let i = 0; i <= 6; i++) for (const z of [z0 + 0.8, (z0 + z1) / 2, z1 - 0.8]) { const x = x0 + 0.8 + (x1 - x0 - 1.6) * i / 6; post(x, z, H(x, z) - 0.6, s, 0.32, GR); }
    const F = face(rc(x0, x1, z0, z1), 'N', y0); for (let u = 0; u < F.L - 1; u += 2) F.box(u, u + 2, F.ground(u + 1) - 0.8, Math.max(0.75, F.ground(u + 1) + 0.6), -0.25, 0, { color: '#6d3d34' });
    F.sign({ y: 4.35, w: 6, h: 0.75, text: 'PUBLIC PARKING', bg: GR, fg: '#e9ece6', out: 0.06, edge: GR });
  }

  // ================================================================ 215 Quality Inn & Suites
  {
    const id = '225263507', BO = '#e6dfc9', TRM = '#f2efe6', ST = '#8a8178', B0 = H(-1800, -285), wn = { frame: TRM, glass: '#4b6076', emit: 0.12 };
    const wingAt = (ring, eave, f = 'N') => { const s = S.shell(ring, { h: eave - S.front(ring, f).y0, front: f, wall: BO, side: BO, parapet: 0, roof: BLUE, tag: id }); return s; };
    const stonePanel = (F, u0, u1, y0, y1) => { F.box(u0, u1, y0, y1, 0, 0.12, { color: ST }); for (let y = y0 + 0.2, r = 0; y < y1 - 0.1; y += 0.32, r++) for (let u = u0 + 0.05 + (r % 2) * 0.35; u < u1 - 0.45; u += 0.75) F.panel(u, u + 0.6, y, y + 0.22, 0.13, { color: ['#6f675f', '#a2988b', '#94826f'][(r + Math.round(u * 3)) % 3], noSnow: true }); };
    const boards = (F, u0, u1, y0, y1) => { for (let u = u0 + 0.6; u < u1; u += 1.2) F.panel(u, u + 0.07, y0, y1, 0.015, { color: '#d2cab2' }); };
    // west wing: two storeys, gable to Shelden, entrance front facing the car park (east)
    const wr = rc(-1835, -1819.7, -299.5, -270), we = B0 + 6.3; wingAt(wr, we); gable(XZ, -1835, -1819.7, -299.5, -270, we, we + 2.7, { ridge: 'c', wall: BO, roof: BLUE, trim: TRM });
    const WE = face(wr, 'E', B0), WN = face(wr, 'N', B0), WW = face(wr, 'W', B0);       // WE: left = south
    boards(WE, 0, WE.L, -0.5, 6.2); WE.windows({ us: [17, 19.8, 22.6], y: 3.6, w: 1.7, h: 1.9, mull: [2, 2], ...wn }); WE.window(26.5, 3.7, 1.7, 1.9, { mull: [2, 2], ...wn }); WE.windows({ us: [16.8, 22.2], y: 0.5, w: 1.7, h: 2.1, mull: [2, 2], ...wn });
    WE.band(3.1, 0.18, TRM, 0.08); stonePanel(WE, 18.2, 20.9, -0.5, 3.1); stonePanel(WE, 23.8, WE.L, -0.5, 3.1); WE.door(25.4, { double: true, h: 2.4, w: 1.1, color: TRM, emit: 0.55, out: 0.13 });
    gable(XZ, -1822.6, -1819.5, -294.4, -285.2, we - 0.1, we + 2.2, { ridge: 'a', wall: BO, roof: BLUE, trim: BLUE, over: 0.3 });
    const gs = 19.8; flat(WE, { u: gs, y: 5.75, w: 5.2, h: 1.0, out: 0.24, text: 'QUALITY\nINN & SUITES', scale: [1, 0.6], font: SERIF, bg: BO, fg: '#a5802f' }); flat(WE, { u: gs, y: 6.85, w: 0.85, h: 0.85, out: 0.24, text: 'Q', bg: '#1e6a4c', fg: '#f4f4ee' });
    boards(WN, 0, WN.L, -1, 6.2); boards(WW, 0, WW.L, -1, 6.2); WW.door(12, { y: WW.ground(12), color: '#c9b98e', emit: 0.1 });
    // porte-cochere
    { const x0 = -1819.7, x1 = -1811.4, z0 = -299.6, z1 = -294, ye = B0 + 3.3; b.prism(rc(x0, x1, z0, z1), ye, ye + 0.45, { color: TRM, bottom: true }); gable(XZ, x0, x1, z0, z1, ye + 0.45, ye + 1.7, { ridge: 'a', wall: TRM, roof: BLUE, trim: TRM }); for (const z of [z0 + 0.5, z1 - 0.5]) { const g = H(x1 - 0.6, z); b.box({ x: x1 - 0.6, z, y: g - 0.5, w: 0.95, d: 0.95, h: 1.9, color: ST }); post(x1 - 0.6, z, g + 1.4, ye, 0.4, TRM); } }
    S.shell([[-1819.7, -285.1], [-1815.2, -285.1], [-1813.7, -283.9], [-1811.1, -281.9], [-1806.1, -280], [-1819.7, -280]], { h: 3.2, front: 'N', wall: BO, side: BO, parapet: 0.2, roof: BLUE, tag: id });
    // middle wing: three rows of small windows over the car park
    const mr = rc(-1819.7, -1768.3, -280, -270.1), me = B0 + 9.1; wingAt(mr, me); gable(XZ, -1819.7, -1768.3, -280, -270.1, me, me + 1.9, { ridge: 'a', wall: BO, roof: BLUE, trim: TRM });
    const MN = face(mr, 'N', B0); for (const y of [1.6, 4.25, 6.9]) for (let i = 0; i < 14; i++) { const u = 7.8 + i * 2.55; if (u < (y < 2 ? 36.5 : 41)) MN.window(u, y, 1.15, 1.4, { mull: [2, 1], frame: TRM, glass: '#46586b', emit: (i * 5 + Math.round(y)) % 4 ? 0.05 : 0.45 }); }
    // east block and the stair tower with the sign
    const er = rc(-1768.3, -1758.6, -282, -270.3), ee = B0 + 9.0; wingAt(er, ee); gable(XZ, -1768.3, -1758.6, -282, -270.3, ee, ee + 2.0, { ridge: 'a', wall: BO, roof: BLUE, trim: TRM });
    const EN = face(er, 'N', B0); EN.windows({ us: [2.6, 6.6], y: 5.7, w: 1.9, h: 1.7, mull: [2, 1], ...wn }); EN.windows({ us: [2.6, 6.6], y: 2.9, w: 1.9, h: 1.6, mull: [2, 1], ...wn }); stonePanel(EN, 0, EN.L, -0.6, 2.4);
    const EE = face(er, 'E', B0); EE.windows({ us: [4, 8], y: 5.7, w: 1.4, h: 1.5, mull: [2, 1], ...wn });
    const tr = rc(-1773.6, -1768.3, -286.6, -280), te = B0 + 11.4; wingAt(tr, te); hip(XZ, -1773.6, -1768.3, -286.6, -280, te, te + 1.1, { roof: '#d9dcdc', trim: TRM });
    for (const d of ['N', 'E', 'W']) { const T = face(tr, d, B0); T.box(0, 0.25, 0, 11.3, 0, 0.08, { color: TRM }); T.box(T.L - 0.25, T.L, 0, 11.3, 0, 0.08, { color: TRM }); for (const y of [1.2, 4.1, 7.0]) T.window(T.L / 2, y, 1.9, 2.1, { mull: [3, 3], frame: TRM, glass: '#46586b', emit: 0.25 }); flat(T, { y: 9.6, w: 1.5, h: 1.5, out: 0.05, text: 'Q', bg: '#1e6a4c', fg: '#f4f4ee' }); }
    const lr = rc(-1780.5, -1773.6, -286.5, -280); wingAt(lr, B0 + 3.4); hip(XZ, -1780.5, -1773.6, -286.5, -280, B0 + 3.4, B0 + 4.6, { roof: SHINGLE, trim: TRM }); const LN = face(lr, 'N', B0); stonePanel(LN, 0, LN.L, -0.8, 1.1); LN.windows({ n: 2, y: 1.3, w: 1.3, h: 1.4, ...wn, mull: [2, 1] });
    // Montezuma wing: three floors to the court, two to the avenue
    const sr = rc(-1804.8, -1773.4, -262.3, -250.6), YM = H(-1789, -249.5), se = YM + 5.7; wingAt(sr, se, 'S'); gable(XZ, -1804.8, -1773.4, -262.3, -250.6, se, se + 2.6, { ridge: 'a', wall: BO, roof: BLUE, trim: TRM });
    const SS = face(sr, 'S', YM), SN = face(sr, 'N', YM), SW = face(sr, 'W', YM); boards(SS, 0, SS.L, -0.6, 5.6); boards(SW, 0, SW.L, -3, 5.6);
    for (let i = 0; i < 10; i++) { const u = 1.8 + i * 3.08; if (i !== 4) SS.window(u, 0.7, 1.5, 1.5, { mull: [2, 1], ...wn, glass: '#4f7ea6', emit: i % 3 ? 0.08 : 0.45 }); SS.window(u, 3.5, 1.5, 1.5, { mull: [2, 1], ...wn, glass: '#4f7ea6', emit: i % 4 ? 0.08 : 0.45 }); }
    for (let i = 0; i < 9; i++) { const u = 2.2 + i * 3.35; SN.window(u, -2.3, 1.3, 2.1, { mull: [1, 2], ...wn }); for (const y of [0.9, 3.6]) SN.window(u, y, 1.5, 1.5, { mull: [2, 1], ...wn, glass: '#4f7ea6' }); }
    SS.band(2.85, 0.18, TRM, 0.08); stonePanel(SS, 12.8, 15.5, -0.6, 2.8); SS.door(14.15, { double: true, h: 2.3, color: TRM, emit: 0.5, out: 0.13 });
    gable(XZ, -1792.6, -1788.6, -251, -248.9, YM + 2.9, YM + 4.1, { ridge: 'c', wall: BO, roof: BLUE, trim: TRM, over: 0.25 }); for (const x of [-1792.4, -1788.8]) post(x, -249.1, YM - 0.8, YM + 2.9, 0.25, TRM);
    SS.sign({ u: 24, y: 2.35, w: 5.4, h: 0.95, text: 'QUALITY INN & SUITES', font: SERIF, bg: '#1e6a4c', fg: '#f4f0dc', out: 0.14 });
    wingAt(rc(-1779, -1773.5, -270.2, -262.3), B0 + 6.6);
    // pole sign on Montezuma
    { const x = -1776, z = -243, g = H(x, z); post(x, z, g - 0.5, g + 4.6, 0.25, '#8a8d92'); const P = poleFront(XZ, x, z); P.blade({ u: P.L / 2, y: g + 4.6 - P.y0, w: 2.6, h: 1.4, gap: -1.3, th: 0.3, text: 'Quality\nINN & SUITES', scale: [1, 0.5], bg: '#f0c62c', fg: '#1e6a4c', res: 80 }); }
  }

  // ================================================================ 301 Hunan Garden, 309, 313, 317-323
  {
    const id = '235892637', { y0 } = S.shell(id, { h: 3.7, front: 'N', wall: '#e3e1d9', side: '#d8d5cb', parapet: 0.45, roof: '#4c4e52' }), F = face(id, 'N', y0), L = F.L; // left = east
    F.storefront({ u0: 0.6, u1: 9.6, h: 2.6, bulk: 0.8, bulkColor: '#8a5a45', frame: '#54382c', transom: 0, doors: [0.72], doorColor: '#54382c', emit: 0.45 });
    F.awning({ u0: 0, u1: 10.2, y: 4.2, drop: 1.35, depth: 1.05, valance: 0.15, color: '#7a4d3a' }); F.windows({ us: [12.4, 16.4], y: 1.0, w: 3.0, h: 1.35, frame: '#9aa3a4', mull: [2, 1], emit: 0.35 }); F.band(3.75, 0.4, '#b9c9cc', 0.12, 10.3, L);
    F.sign({ u: 6.4, y: 2.95, w: 4.6, h: 0.85, text: 'HUNAN GARDEN', bg: '#2d8a62', fg: '#f8f3da', out: 1.12, edge: '#1f5f45' });
    const B = face(id, 'S', y0); B.door(5, { y: Math.max(0, B.ground(5)), color: '#8d8a84', glass: '#8d8a84', emit: 0 });
    for (const [x, z] of [[-1737, -293], [-1733, -289], [-1729, -293], [-1727, -286], [-1736, -284]]) unit(x, z, y0 + 3.7); b.cylinder({ x: -1731, z: -283, y: y0 + 3.7, r: 0.5, h: 1.0, color: '#b9bcbd' });
  }
  {
    const id = '235892669', BR = '#7a4b38', { y0 } = S.shell(id, { h: 10.8, front: 'N', wall: BR, side: '#8a553e', parapet: 0.45, roof: '#5b5d61' }), F = face(id, 'N', y0), L = F.L;
    for (const y of [4.6, 7.9]) F.windows({ n: 4, y, w: 1.15, h: 2.0, arch: 0.2, hood: '#94624c', frame: '#3a2f29', sill: '#a5795f' });
    F.cornice({ y: 10.2, h: 0.8, depth: 0.55, color: '#4c3a30', brackets: 6 }); F.band(4.0, 0.25, '#a5795f', 0.14); F.storefront({ h: 3.5, doors: [0.3, 0.9], frame: '#3a2f29', bulkColor: '#5a3a2d', emit: 0.4 });
    const W = face(id, 'W', y0); W.windows({ us: [3, 7, 11.2], y: 7.9, w: 1.0, h: 1.7, arch: 0.18, hood: '#73432f', frame: '#cfc0a8' }); W.windows({ us: [3, 7, 11.2], y: 4.6, w: 1.0, h: 1.7, arch: 0.18, hood: '#73432f', frame: '#cfc0a8' });
    const B = face(id, 'S', y0); for (const y of [4.6, 7.9]) B.windows({ n: 3, y, w: 1.0, h: 1.7, arch: 0.18, hood: '#73432f', frame: '#cfc0a8' }); chimney(-1713, -286.6, y0 + 10.8, y0 + 12.8, 0.8);
  }
  {
    const id = '235892661', CR = '#cdbb95', { y0 } = S.shell(id, { h: 6.5, front: 'N', wall: CR, side: '#a9885c', parapet: 0.4 }), F = face(id, 'N', y0);
    F.windows({ n: 6, y: 4.3, w: 1.0, h: 1.5, frame: '#f1ece0' }); F.box(0, F.L, 6.6, 6.95, 0, 0.22, { color: '#efe7d2' }); F.band(3.55, 0.2, '#efe7d2', 0.12);
    F.storefront({ u0: 0.5, u1: 7.4, h: 3.1, doors: [0.8], frame: '#6a6f73', bulkColor: '#8d7a5c' }); F.storefront({ u0: 8.2, u1: F.L - 0.5, h: 3.1, doors: [0.2], frame: '#6a6f73', bulkColor: '#8d7a5c' });
    const B = face(id, 'S', y0); B.windows({ n: 4, y: 4.3, w: 1.0, h: 1.4, frame: '#f1ece0' });
  }
  {
    // three gabled fronts, then the infill between the first two
    const house = (id, x0, x1, z1, h, rise, wall, side, roof, wd) => { const s = S.shell(rc(x0, x1, -299.9, z1), { h, front: 'N', wall, side, parapet: 0, roof, tag: id }); gable(XZ, x0, x1, -299.9, z1, s.top, s.top + rise, { ridge: 'c', wall, roof, trim: wd, over: 0.3 }); const F = face(rc(x0, x1, -299.9, z1), 'N', s.y0), B = face(rc(x0, x1, -299.9, z1), 'S', s.y0); return { F, B, y0: s.y0, rear: B.ground(B.L / 2) }; };
    const lap = (F, y0, y1, c, u1 = F.L) => { for (let y = y0; y < y1; y += 0.42) F.panel(0, u1, y, y + 0.045, 0.012, { color: c }); };
    { // 317: two storeys and attic, wood siding, columned door
      const { F, B, rear, y0 } = house('235892648', -1692.95, -1683.75, -282.2, 6.4, 3.6, '#6b4a3c', '#d8d2c4', '#7a5a4c', '#e3dccb'), L = F.L; lap(F, 3.6, 6.4, '#5b3e32');
      F.windows({ n: 3, y: 4.1, w: 1.0, h: 1.6, frame: '#efe9da' }); F.window(L / 2, 7.2, 1.0, 1.4, { frame: '#efe9da' }); F.storefront({ u0: 0.5, u1: L - 0.5, h: 2.9, bulk: 0.7, bulkColor: '#5b3e32', frame: '#efe9da', transom: 0.4, doors: [0.5], doorColor: '#7a3a30', emit: 0.3 });
      for (const u of [0.35, L - 0.35, L / 2 - 1, L / 2 + 1]) F.box(u - 0.17, u + 0.17, -0.5, 3.1, 0, 0.3, { color: '#8d7f72' }); F.box(0, L, 3.1, 3.5, 0, 0.4, { color: '#efe9da' }); B.windows({ n: 3, y: 4.3, w: 0.95, h: 1.4, frame: '#efe9da' }); B.window(B.L / 2, 7.3, 0.9, 1.3, { frame: '#efe9da' }); B.door(2.4, { y: rear, color: '#efe9da' }); chimney(-1690, -291, y0 + 8, y0 + 11.2); chimney(-1687, -286, y0 + 8, y0 + 11);
    }
    { // 321: grey, three storeys, five windows stepping up into the gable
      const { F, B, rear } = house('235892665', -1680.1, -1670.75, -281.95, 7.4, 3.9, '#8b8f94', '#d6d2c8', '#7b5f64', '#d9dcdc'), L = F.L; lap(F, 3.7, 7.4, '#7a7e84');
      F.windows({ us: [2.2, L - 2.2], y: 4.3, w: 1.05, h: 1.75, frame: '#eceeee' }); F.windows({ us: [L / 2 - 1.35, L / 2 + 1.35], y: 6.9, w: 0.95, h: 1.5, frame: '#eceeee' }); F.window(L / 2, 9.0, 0.8, 1.1, { frame: '#eceeee' }); F.window(L / 2, 4.3, 1.05, 1.75, { frame: '#eceeee' });
      F.storefront({ u0: 0.6, u1: L - 0.6, h: 2.9, bulk: 0.6, bulkColor: '#6d7176', frame: '#4c5056', doors: [0.3], emit: 0.45 }); for (const u of [0.35, L - 0.35]) F.box(u - 0.3, u + 0.3, -0.5, 3.0, 0, 0.3, { color: '#6d7176' }); F.box(0, L, 3.0, 3.6, 0, 0.32, { color: '#a9adb1' });
      F.sign({ y: 3.03, w: 4.6, h: 0.52, text: '906 VAPOR', bg: '#1e2329', fg: '#8fd3e8', out: 0.38 }); B.windows({ n: 3, y: 4.6, w: 0.95, h: 1.4, frame: '#eceeee' }); B.window(B.L / 2, 7.8, 0.9, 1.3, { frame: '#eceeee' }); B.door(6.8, { y: rear, color: '#eceeee' });
    }
    { // 323 Studio 13: four windows a floor over a stone ground floor
      const { F, B, rear } = house('235892654', -1670.65, -1662.55, -281.95, 8.6, 3.7, '#7b5a48', '#8a6a55', '#6d4f45', '#d8cfbd'), L = F.L; lap(F, 3.6, 8.6, '#694b3c');
      for (const y of [4.1, 6.6]) F.windows({ n: 4, y, w: 0.9, h: 1.6, frame: '#e9e2d2', lintel: '#d8cfbd' }); F.window(L / 2, 9.7, 0.6, 1.0, { arch: 0.3, frame: '#e9e2d2', mull: [1, 1] });
      F.panel(0, L, -0.8, 3.3, 0.02, { color: '#6f6660' }); F.storefront({ u0: 1.2, u1: L - 0.6, h: 2.8, bulk: 0.55, bulkColor: '#57504b', frame: '#24272b', transom: 0.4, doors: [0.5], emit: 0.5, out: 0.02 }); F.box(0, L, 2.95, 3.55, 0, 0.28, { color: '#2c2a2b' }); F.sign({ y: 2.98, w: 5.0, h: 0.54, text: 'STUDIO 13', bg: '#191b1e', fg: '#f1efe8', out: 0.34 });
      const E = S.front(rc(-1670.65, -1662.55, -299.9, -281.95), 'E'); E.y0 = F.y0; E.windows({ us: [3, 7.5, 12, 15.5], y: 6.6, w: 0.9, h: 1.5, frame: '#e9e2d2' }); E.windows({ us: [3, 7.5, 12, 15.5], y: 4.1, w: 0.9, h: 1.5, frame: '#e9e2d2' }); B.windows({ n: 3, y: 4.6, w: 0.95, h: 1.4, frame: '#e9e2d2' }); B.windows({ n: 2, y: 7.0, w: 0.95, h: 1.4, frame: '#e9e2d2' }); B.door(4, { y: rear, color: '#e9e2d2' });
    }
    const id = '235892631', { y0 } = S.shell(id, { h: 3.6, front: 'N', wall: '#75685c', side: '#75685c', parapet: 0.3 }), F = face(id, 'N', y0); F.storefront({ u0: 0.2, u1: F.L - 0.2, h: 2.8, doors: [0.7], pane: 1.3 });
  }

  // ================================================================ Montezuma Avenue, north side
  {
    const id = '225175328', BR = '#8b4233', WH = '#e6e2d8', x0 = -1930, x1 = -1916.5, z0 = -254.5, z1 = -239.9, YS = H(-1923, -239), top = YS + 6.4;
    S.shell(id, { h: 6.4, front: 'S', wall: BR, side: BR, parapet: 0, roof: '#4a4d54' }); hip(XZ, x0, x1, z0, z1, top, top + 4.2, { roof: '#4a4d54', run: 4.8, over: 0.55, trim: WH });
    const lo = H(-1923, -255.2) - YS;
    for (const d of ['N', 'S', 'E', 'W']) { const F = face(id, d, YS), wide = F.L > 14; F.panel(0, F.L, Math.min(lo, 0) - 1.2, 0.2, 0.03, { color: WH }); F.band(6.1, 0.3, WH, 0.18); F.band(3.15, 0.12, '#c9bfae', 0.08);
      const us = wide ? [2, 5.6, F.L - 5.6, F.L - 2] : [2, F.L / 2, F.L - 2]; F.windows({ us, y: 3.9, w: 1.05, h: 1.7, frame: WH, lintel: '#cfc6b4', sill: '#cfc6b4' }); F.windows({ us: d === 'S' ? [2, F.L - 2] : us, y: 0.9, w: 1.05, h: 1.75, frame: WH, lintel: '#cfc6b4', sill: '#cfc6b4' }); }
    const F = face(id, 'S', YS), m = F.L / 2; F.door(m, { color: '#4a3126' }); F.box(m - 1.7, m + 1.7, 2.7, 3.0, 0, 1.8, { color: WH }); for (const u of [m - 1.5, m + 1.5]) F.box(u - 0.12, u + 0.12, -0.6, 2.7, 1.5, 1.74, { color: WH });
    for (const [x, z, ax] of [[-1923.2, -240.8, 'S'], [-1923.2, -253.6, 'N'], [-1929.1, -247.2, 'W']]) { // arched dormers
      const c = ax === 'W', R = c ? rc(x, x + 3, z - 1.1, z + 1.1) : rc(x - 1.1, x + 1.1, Math.min(z, z + (ax === 'S' ? -3 : 3)), Math.max(z, z + (ax === 'S' ? -3 : 3))); b.prism(R, top + 0.2, top + 2.0, { color: WH });
      const xs = R.map(p => p[0]), zs = R.map(p => p[1]); gable(XZ, Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs), top + 2.0, top + 2.9, { ridge: c ? 'a' : 'c', wall: WH, roof: '#4a4d54', over: 0.2, rake: 0.15 }); S.front(R, ax); const D = face(R, ax, top); D.window(D.L / 2, 0.6, 1.1, 1.7, { arch: 0.55, frame: '#5c5148', mull: [2, 2] }); }
    const W = face(id, 'W', YS); W.box(1, 5, 0.1, 0.3, 0, 1.8, { color: '#b9b3a5' }); rail(W, 1, 5, 0.3, 1.8, { color: WH, back: 1.8 }); for (const u of [1.2, 4.8]) W.box(u - 0.1, u + 0.1, Math.min(W.ground(u, 1.6), 0) - 0.5, 0.1, 1.55, 1.75, { color: WH }); chimney(-1919, -250, top + 1, top + 5.2, 0.8);
  }
  {
    const id = '225175322', WH = '#eceae3', main = rc(-1864.6, -1855.1, -253, -245.4), YS = H(-1859, -239), { y0, top } = S.shell(main, { h: YS + 5.6 - S.front(main, 'S').y0, front: 'S', wall: WH, side: WH, parapet: 0, tag: id });
    void y0; gable(XZ, -1864.6, -1855.1, -253, -245.4, top, top + 3.0, { ridge: 'a', wall: WH, roof: '#7a5b48', trim: WH }); const ent = rc(-1862.6, -1855.1, -245.4, -239.7); const e = S.shell(ent, { h: 3.0, front: 'S', wall: '#d9ccab', side: '#d9ccab', parapet: 0, tag: id }); gable(XZ, -1862.6, -1855.1, -245.4, -239.7, e.top, e.top + 1.9, { ridge: 'c', wall: '#d9ccab', roof: '#a58a63', trim: WH });
    const F = face(ent, 'S', e.y0); F.door(3.75, { color: '#7a4b36' }); F.windows({ us: [1.6, 6.0], y: 0.9, w: 1.1, h: 1.4, frame: WH }); const N = face(main, 'N', YS); N.panel(0, N.L, -5, -0.3, 0.03, { color: '#b5a27c' }); N.windows({ us: [2.6, 6.8], y: 3.2, w: 0.85, h: 1.3, frame: '#c9c5b9' }); N.windows({ us: [2.6, 6.8], y: 0.6, w: 0.85, h: 1.3, frame: '#c9c5b9' }); N.windows({ us: [2.6, 6.8], y: -2, w: 0.7, h: 0.7, frame: '#c9c5b9', mull: [1, 1] });
    const W = face(main, 'W', YS); W.window(W.L / 2, 6.2, 0.8, 1.2, { frame: '#c9c5b9' }); W.windows({ n: 2, y: 3.0, w: 0.85, h: 1.3, frame: '#c9c5b9' }); W.panel(0, W.L, -5, -0.3, 0.03, { color: '#b5a27c' });
  }
  {
    const id = '225175323', WH = '#e9e8e0', { y0, top } = S.shell(id, { h: 5.3, front: 'S', wall: WH, side: WH, parapet: 0 }); gable(XZ, -1834.85, -1818, -256.9, -246.7, top, top + 1.7, { ridge: 'a', wall: WH, roof: '#8d9094', trim: WH, over: 0.6, rake: 0.7 });
    const F = face(id, 'S', y0); F.windows({ us: [2, 5.2, 11.6, 14.8], y: 3.3, w: 1.6, h: 1.1, frame: '#5b6066', mull: [2, 1] }); F.windows({ us: [2.6, 12.8], y: 0.8, w: 2.6, h: 1.4, frame: '#5b6066', mull: [3, 1], emit: 0.4 }); F.door(7.6, { color: '#5b6066' }); F.sign({ u: 8.4, y: 2.45, w: 6.4, h: 0.7, text: 'TRAVEL LEADERS\nSuperior Travel', scale: [1, 0.6], bg: '#20558a', fg: '#fff', out: 0.12 });
    const N = face(id, 'N', y0); N.windows({ us: [2.2, 5.5, 9, 14, 16], y: 3.2, w: 1.1, h: 0.9, frame: '#5b6066', mull: [2, 1] }); N.windows({ us: [2.6, 11.5], y: 0.4, w: 1.8, h: 1.2, frame: '#5b6066', mull: [2, 1] }); N.door(8, { y: Math.max(-1, N.ground(8)), color: '#5b6066' });
    const W = face(id, 'W', y0); W.windows({ us: [3, 7], y: 3.2, w: 1.0, h: 0.9, frame: '#5b6066', mull: [2, 1] });
  }
  {
    const id = '225263505', BR = '#8f5440', GR = '#4c6458', { y0, top } = S.shell(id, { h: 3.6, front: 'S', wall: BR, side: BR, parapet: 0, roof: '#6a6058' });
    const R = kit.footprint(id), out = kit.offsetRing(R, 0.55); void out;
    for (const d of ['N', 'S', 'E', 'W']) { const F = face(id, d, y0); F.awning({ u0: -0.5, u1: F.L + 0.5, y: 4.35, drop: 1.0, depth: 0.55, valance: 0.3, color: GR }); F.panel(0, F.L, 3.6, 4.35, 0, { color: GR }); }
    b.cap(R, top + 0.75, { color: '#6a6058' });
    const F = face(id, 'S', y0); F.windows({ us: [2.6, 6.3], y: 0.8, w: 2.8, h: 1.7, frame: '#3b3e42', mull: [2, 1], emit: 0.35 }); F.door(9.4, { color: '#3b3e42' }); F.window(12.2, 0.8, 2.6, 1.7, { frame: '#3b3e42', mull: [2, 1], emit: 0.35 }); const W = face(id, 'W', y0); W.windows({ us: [5, 14], y: 0.8, w: 2.4, h: 1.6, frame: '#3b3e42', mull: [2, 1], emit: 0.3 }); const N = face(id, 'N', y0); N.windows({ n: 3, y: 0.9, w: 1.4, h: 1.2, frame: '#3b3e42' });
    b.box({ x: -1762, z: -254, y: top + 0.75, w: 0.9, d: 0.9, h: 1.0, color: '#6a6058' });
  }
  {
    const id = '225175325', WH = '#e8e5db', CR = '#ddd3bb', { y0 } = S.shell(id, { h: 3.7, front: 'S', wall: WH, side: '#eeece5', parapet: 0.2, roof: '#5b5d61' }), F = face(id, 'S', y0), L = F.L;
    F.box(0, 6.2, -1, 3.95, 0, 0.1, { color: CR }); F.box(6.2, 11.8, -1, 6.3, -0.5, 0.35, { color: WH }); F.box(11.8, 13.6, -1, 4.6, 0, 0.12, { color: CR }); F.box(13.6, 16.4, -1, 6.3, -4, 0.5, { color: WH }); F.box(16.4, 17.4, -1, 4.6, 0, 0.15, { color: CR }); F.box(17.4, L, -1, 6.3, -4, 0.35, { color: WH });
    F.panel(7.3, 10.7, -0.6, 2.8, 0.37, { color: '#cfc9ba' }); F.panel(7.5, 10.5, -0.6, 2.6, 0.38, { color: '#33302e', noSnow: true }); F.panel(7.5, 8.9, 0, 2.6, 0.39, { color: '#d9d6cc' }); F.window(19.1, 0.9, 1.4, 1.2, { frame: '#f4f2ec', mull: [2, 1], out: 0.35 });
    for (let y = 0.4; y < 6.2; y += 0.45) for (const [a, c, o] of [[13.6, 16.4, 0.51], [17.4, L, 0.36]]) F.panel(a, c, y, y + 0.04, o, { color: '#d3cfc3' });
    const E = face(id, 'E', y0), N = face(id, 'N', y0); E.windows({ us: [5, 10], y: 1.0, w: 0.9, h: 1.3, frame: '#b9b5a9' }); for (const G of [E, N]) G.panel(0, G.L, Math.min(0, G.ground(G.L / 2)) - 1.5, -0.1, 0.03, { color: '#3f7467' }); N.windows({ n: 5, y: 1.0, w: 1.0, h: 1.3, frame: '#b9b5a9' });
  }
  {
    const SH = '#54402f', WH = '#ece9df';
    const cot = (id, x0, x1, z0, z1, h, rise, side, roof) => { const s = S.shell(rc(x0, x1, z0, z1), { h, front: 'S', wall: SH, side, parapet: 0, roof, tag: id }); gable(XZ, x0, x1, z0, z1, s.top, s.top + rise, { ridge: 'c', wall: SH, roof, trim: WH }); const F = face(rc(x0, x1, z0, z1), 'S', s.y0); for (let y = 0.2; y < h; y += 0.4) F.panel(0, F.L, y, y + 0.04, 0.012, { color: '#463425' }); return [F, s, rc(x0, x1, z0, z1)]; };
    const [F, s, R] = cot('225175327', -1685.7, -1677.6, -256, -238.2, 5.3, 3.4, SH, '#58615a'), m = F.L / 2;
    F.windows({ us: [m - 1.5, m + 1.5], y: 5.0, w: 0.95, h: 1.5, frame: WH }); F.windows({ us: [m - 0.6, m + 0.55], y: 2.9, w: 0.85, h: 1.3, frame: WH }); F.window(m - 2.4, 0.9, 1.1, 1.3, { frame: WH }); F.door(m + 1.7, { color: WH }); F.window(m, 7.2, 0.6, 0.8, { frame: WH, mull: [1, 1] });
    for (const d of ['E', 'W', 'N']) { const G = face(R, d, s.y0); G.windows({ n: d === 'N' ? 2 : 4, y: 3.2, w: 0.9, h: 1.3, frame: WH }); G.windows({ n: d === 'N' ? 2 : 4, y: 0.4, w: 0.9, h: 1.3, frame: WH }); } chimney(-1682.6, -249, s.top + 1, s.top + 4.4);
    const rear = cot('225175324', -1673.7, -1662.9, -253.7, -243.4, 5.4, 3.3, '#a58f70', '#7a4c3c'), fr = cot('225175324', -1672.2, -1665.6, -243.4, -238.7, 3.9, 2.2, '#a58f70', '#7a4c3c');
    const f = fr[0], k = f.L / 2; f.windows({ us: [k - 0.9, k + 0.9], y: 3.0, w: 0.85, h: 1.35, frame: WH }); f.window(k - 1.7, 0.9, 0.9, 1.1, { frame: WH }); f.door(k + 1.0, { color: WH }); const rf = rear[0]; rf.window(rf.L / 2, 6.3, 0.8, 1.0, { frame: WH });
    const E = face(rear[2], 'E', rear[1].y0); E.windows({ n: 3, y: 3.2, w: 0.9, h: 1.35, frame: WH }); E.windows({ us: [2.4, 7.6], y: 0.4, w: 0.9, h: 1.3, frame: WH }); E.door(5, { y: Math.max(-1, E.ground(5)), color: WH }); const N = face(rear[2], 'N', rear[1].y0); N.windows({ n: 3, y: 3.2, w: 0.9, h: 1.35, frame: WH }); N.windows({ n: 3, y: 0, w: 0.9, h: 1.35, frame: WH });
    face(fr[2], 'E', fr[1].y0).window(2.3, 0.9, 0.85, 1.3, { frame: WH }); const W = face(rear[2], 'W', rear[1].y0); W.windows({ n: 3, y: 3.2, w: 0.9, h: 1.35, frame: WH }); chimney(-1670.6, -249, rear[1].top + 1, rear[1].top + 4.2);
  }

  // ================================================================ Powerhouse (MTEC SmartZone)
  {
    const id = '224058126', RS = '#7d4a44', RB = '#8a4a3c', MU = '#b9a765', main = rc(-2049.1, -2025.25, -324.4, -304.5), ann = rc(-2025.25, -2013.35, -324.5, -310.35), G0 = H(-2030, -325.5);
    const { top } = S.shell(main, { h: G0 + 9.4 - S.front(main, 'N').y0, front: 'N', wall: RS, side: RS, parapet: 0, tag: id }); gable(XZ, -2049.1, -2025.25, -324.4, -304.5, top, top + 5.2, { ridge: 'a', wall: RS, roof: '#4a4646', trim: '#5c3a36', over: 0.35 });
    const a = S.shell(ann, { h: G0 + 7.2 - S.front(ann, 'N').y0, front: 'N', wall: RS, side: RS, parapet: 0, tag: id }); gable(XZ, -2025.25, -2013.35, -324.5, -310.35, a.top, a.top + 3.6, { ridge: 'a', wall: RS, roof: '#4a4646', trim: '#5c3a36', over: 0.25, rake: 0 });
    const rubble = (F, y0, y1, k) => { for (let i = 0; i < F.L * (y1 - y0) * k; i++) { const u = 0.3 + ((i * 0.61803) % 1) * (F.L - 1.3), y = y0 + ((i * 0.32471 + 0.11) % 1) * (y1 - y0 - 0.35), w = 0.5 + ((i * 7) % 5) * 0.12; F.panel(u, u + w, y, y + 0.28, 0.012 + (i % 3) * 0.003, { color: ['#93605a', '#673a37', '#8a5047', '#a0716a'][i % 4] }); } };
    const tall = (F, us, y, w, h) => { for (const u of us) { F.window(u, y, w, h, { frame: MU, glass: '#4d5750', mull: [2, 5], fw: 0.1, emit: 0.3 }); F.box(u - w / 2 - 0.3, u + w / 2 + 0.3, y + h + 0.1, y + h + 0.45, 0, 0.1, { color: '#9a635b' }); F.box(u - w / 2 - 0.2, u + w / 2 + 0.2, y - 0.3, y - 0.12, 0, 0.16, { color: '#9a635b' }); } };
    const N = face(main, 'N', G0), A = face(ann, 'N', G0); for (const F of [N, A]) F.panel(0, F.L, -0.8, 2.7, 0.02, { color: RB });
    rubble(N, 2.8, 9.2, 0.5); rubble(A, 2.8, 7.0, 0.5); tall(N, [2.4, 7.2, 12, 16.8, 21.4], 3.9, 1.5, 4.3); tall(A, [1.8, 4.6, 7.4, 10.2], 3.4, 1.0, 2.9);
    N.door(9.6, { double: true, w: 1.1, h: 2.3, color: '#4c3a34', emit: 0.5, out: 0.02 }); N.canopy({ u0: 7.9, u1: 11.3, y: 2.65, h: 0.2, depth: 1.3, color: '#3f6f5c' }); N.sign({ u: 9.6, y: 2.95, w: 4.2, h: 0.65, text: 'MTEC SMARTZONE', bg: '#20466b', fg: '#fff', out: 0.14 }); A.door(9.0, { h: 2.2, color: '#4c3a34', out: 0.02 });
    // stepped east gable and the green canopy
    const E = face(ann, 'E', G0), m = E.L / 2, ey = a.top - G0; for (let i = 0; i < 6; i++) { const y = ey + i * 0.66, hw = m * (1 - i / 6); E._slab([[m - hw - 0.1, y - 0.3], [m + hw + 0.1, y - 0.3], [m + hw + 0.1, y + 0.72], [m - hw - 0.1, y + 0.72]], -0.45, 0.12, { color: '#875049' }); }
    rubble(E, 1, 7.0, 0.5); tall(E, [m - 3.6, m + 3.6], 3.4, 1.0, 2.9); E.door(m, { y: Math.max(0, E.ground(m)), h: 2.2, color: '#4c3a34' }); { const g = Math.max(0, E.ground(m, 2)); E.awning({ u0: m - 2.4, u1: m + 2.4, y: g + 3.5, drop: 0.6, depth: 3.4, valance: 0.15, color: '#3f8f74' }); for (const u of [m - 2.2, m + 2.2]) { const [x, z] = E.P(u, 3.2); post(x, z, H(x, z) - 0.5, G0 + g + 2.9, 0.16, '#c9ccc9'); } }
    const SF = face(main, 'S', G0), W = face(main, 'W', G0), y = Math.max(3.9, SF.ground(SF.L / 2) + 1.0); rubble(SF, y - 1, 9.2, 0.35); tall(SF, [2.4, 7.2, 12, 16.8, 21.4], y, 1.5, Math.min(4.3, 8.6 - y)); rubble(W, 2, 9.2, 0.35); tall(W, [3.4, 9.95, 16.5], 3.9, 1.5, 4.3); W.window(W.L / 2, 10.6, 1.4, 1.9, { arch: 0.5, frame: MU, mull: [2, 2] });
    b.box({ x: -2037, z: -314.4, y: top + 4.9, w: 1.6, d: 1.6, h: 1.0, color: '#6f8a7a' });
  }

  // ================================================================ Copper Range depot
  {
    const id = '224058124', f = frame([-2198.1, -292.5], [0.9530, -0.3030]), BR = '#b67f58', SS = '#a2503c', RF = '#8a4a3a', RD = '#a8402e';
    const [nx, nz] = f.P(19, -0.8), G0 = H(nx, nz) + 0.25, V = (a, c) => f.P(a, c), a0 = 2.8, a1 = 35.2, c0 = 3.0, c1 = 13.2, Y1 = G0 + 7.4, hipR = 5.6;
    const body = ringIn(f, a0, a1, c0, c1), dn = f.N(0, 0, -1), D = { N: [dn[0], dn[2]], S: [-dn[0], -dn[2]], E: f.u, W: [-f.u[0], -f.u[1]] };
    S.shell(body, { h: Y1 - S.front(body, D.N).y0, front: D.N, wall: BR, side: BR, parapet: 0, tag: id }); hip(f, a0, a1, c0, c1, Y1, Y1 + 5.4, { run: hipR, roof: RF, over: 0.7, trim: RD });
    // platform and south lean-to
    const pl = ringIn(f, 0, 38.3, 0, 13.4); b.prism(pl, G0 - 2.2, G0, { color: '#b9b09f' }); S.colliders.push({ ring: pl, bottom: G0 - 2.2, top: G0, tag: id + 'p' });
    const ext = ringIn(f, 4.3, 34.3, 13.2, 20.6); const e = S.shell(ext, { h: G0 + 3.7 - S.front(ext, D.S).y0, front: D.S, wall: '#a87c50', side: '#a87c50', parapet: 0.2, roof: RF, tag: id }); void e;
    const quoin = (F, u) => { for (let y = 0.1, i = 0; y < 7.2; y += 0.48, i++) F.box(u - (i % 2 ? 0.42 : 0.26), u + (i % 2 ? 0.42 : 0.26), y, y + 0.44, 0, 0.07, { color: i % 2 ? SS : '#b15e49' }); };
    const wn = { frame: '#5a3a30', glass: '#5f7484', lintel: SS, sill: SS };
    for (const d of ['N', 'S', 'E', 'W']) {
      const F = face(body, D[d], G0); F.band(0, 0.9, SS, 0.1); F.band(6.9, 0.35, RD, 0.12); quoin(F, 0.35); quoin(F, F.L - 0.35);
      if (d === 'N') {
        F.windows({ us: [2.2, 6.6, 10.8, 20.8, 24.8, 28.6, 30.6], y: 4.75, w: 1.05, h: 1.75, ...wn }); F.windows({ us: [2.6, 5.4, 12.0, 17.6, 20.4, 26.2, 29.6], y: 0.95, w: 1.15, h: 2.05, ...wn, emit: 0.4 });
        for (const u of [8.4, 23.2]) F.door(u, { h: 2.25, color: '#a33a3c', emit: 0.4 }); F.door(15, { h: 2.3, double: true, color: '#a33a3c', emit: 0.5 });
      } else if (d !== 'S') { F.windows({ us: [2.2, 5.1, 8.0], y: 4.75, w: 1.05, h: 1.75, ...wn }); F.window(F.L / 2, 0.9, 4.6, 1.9, { frame: '#5a3a30', mull: [4, 1], emit: 0.4 }); }
      else F.windows({ n: 8, y: 4.75, w: 1.05, h: 1.75, ...wn });
    }
    // cross gable on the track side
    { const m = 16.2, w = 5.4, ye = Y1 + 1.9, yr = Y1 + 4.9, gr = ringIn(f, m - w / 2, m + w / 2, c0 - 0.45, c0 + 5); b.prism(gr, G0 + 3.9, ye, { color: BR, bottom: true }); gable(f, m - w / 2, m + w / 2, c0 - 0.45, c0 + 5.4, ye, yr, { ridge: 'c', wall: BR, roof: RF, trim: SS, over: 0.25, rake: 0.2 });
      const F = face(gr, D.N, G0), k = F.L / 2; for (let y = 4.0, i = 0; y < ye - G0; y += 0.48, i++) for (const u of [0.3, F.L - 0.3]) F.box(u - (i % 2 ? 0.36 : 0.22), u + (i % 2 ? 0.36 : 0.22), y, y + 0.44, 0, 0.07, { color: i % 2 ? SS : '#b15e49' }); F.windows({ us: [k - 1.15, k + 1.15], y: 4.75, w: 1.05, h: 1.75, ...wn }); F.window(k, 8.0, 1.05, 1.35, { ...wn, mull: [1, 2] }); }
    // end dormers
    for (const [s, aa] of [['W', a0], ['E', a1]]) { const q = s === 'W' ? [aa + 0.8, aa + 5] : [aa - 5, aa - 0.8], c = (c0 + c1) / 2, r = ringIn(f, q[0], q[1], c - 1.6, c + 1.6); b.prism(r, Y1 + 0.3, Y1 + 2.7, { color: '#c9a58a' }); gable(f, q[0], q[1], c - 1.6, c + 1.6, Y1 + 2.7, Y1 + 4.3, { ridge: 'a', wall: '#c9a58a', roof: RF, trim: RD, over: 0.3 }); const F = face(r, D[s], Y1); F.window(F.L / 2, 0.95, 1.7, 1.5, { frame: '#5a3a30', mull: [3, 1] }); }
    // deep canopy on timber brackets around three sides
    const cy = G0 + 4.35, ey = G0 + 3.35, P3 = (a, c, y) => { const p = V(a, c); return [p[0], y, p[1]]; };
    const slope = (p, q, r, s, n) => { const up = f.N(n[0] * 1, 3, n[1] * 1); Q(p, q, r, s, up, { color: RF }); const d = (t) => [t[0], t[1] - 0.16, t[2]]; Q(d(p), d(q), d(r), d(s), up.map(t => -t), { color: '#d9a45c', noSnow: true }); Q(d(d(p)), d(d(q)), q, p, f.N(n[0], 0, n[1]), { color: RD, noSnow: true }); };
    slope(P3(-0.2, -0.2, ey), P3(38.5, -0.2, ey), P3(a1, c0, cy), P3(a0, c0, cy), [0, -1]); slope(P3(-0.2, 13.4, ey), P3(-0.2, -0.2, ey), P3(a0, c0, cy), P3(a0, 13.4, cy), [-1, 0]); slope(P3(38.5, -0.2, ey), P3(38.5, 13.4, ey), P3(a1, 13.4, cy), P3(a1, c0, cy), [1, 0]);
    { const F = face(body, D.N, G0); for (let i = 0; i < 10; i++) { const u = 0.4 + (F.L - 0.8) * i / 9; F.box(u - 0.09, u + 0.09, 3.3, 3.5, 0, 2.6, { color: RD }); for (let k = 0; k < 5; k++) F.box(u - 0.07, u + 0.07, 1.6 + k * 0.36, 2.05 + k * 0.36, k * 0.42, k * 0.42 + 0.5, { color: RD }); } }
    { const F = face(pl, D.N, G0); rail(F, 0.3, 13, 0, -0.1, { color: '#33363a', step: 2 }); rail(F, 22, F.L - 0.3, 0, -0.1, { color: '#33363a', step: 2 }); F.panel(0, F.L, -0.25, 0, 0.02, { color: '#d9b23a', noSnow: true }); }
    const [kx, kz] = V(13, 9.5), [vx, vz] = V(25, 8.1); chimney(kx, kz, Y1 + 3, Y1 + 6.6, 0.8); b.cylinder({ x: vx, z: vz, y: Y1 + 5.3, r: 0.3, rTop: 0.1, h: 1.2, color: SS });
    // roadside sign for the depot and the bakery
    const [sx, sz] = V(-14, -7), sg = H(sx, sz); for (const d of [-1.5, 1.5]) post(sx + f.v[0] * d, sz + f.v[1] * d, sg - 0.4, sg + 5.4, 0.28, '#cf6f3a');
    const PS = poleFront(f, -14, -7); PS.blade({ u: PS.L / 2, y: sg + 3.7 - PS.y0, w: 2.7, h: 1.3, gap: -1.35, th: 0.16, text: 'COPPER RANGE DEPOT\nFamily Restaurant', scale: [1, 0.7], font: SERIF, bg: '#f1ede0', fg: '#2f3a34', res: 80 }); PS.blade({ u: PS.L / 2, y: sg + 2.7 - PS.y0, w: 2.7, h: 0.9, gap: -1.35, th: 0.16, text: "Roy's Pasties & Bakery", bg: '#26312f', fg: '#5fd08a', res: 80 });
  }

  // ================================================================ Roy's Pasties & Bakery
  {
    const id = '224058125', f = frame([-2272.3, -272.0], [0.9445, -0.3285]), RD = '#8e2f36', BN = '#9a7768', WH = '#eee9dd', RF = '#6d5a4b';
    const dw = f.N(-1, 0, 0), W = [dw[0], dw[2]], N = [f.N(0, 0, -1)[0], f.N(0, 0, -1)[2]], SO = [-N[0], -N[1]], EA = [-W[0], -W[1]], [gx, gz] = f.P(-2.5, 9), G0 = H(gx, gz) + 1.0; // terrace level
    const mk = (r, h, c) => { S.shell(r, { h: G0 + h - S.front(r, W).y0, front: W, wall: c, side: c, parapet: 0, roof: RF, tag: id }); return (d) => face(r, d, G0); };
    const lap = (F, y1, c) => { for (let y = 0.2; y < y1; y += 0.4) F.panel(0, F.L, y, y + 0.045, 0.012, { color: c }); };
    // terrace of split-face block with a railing and steps (west side)
    const tr = ringIn(f, -4.2, 0.2, 3.0, 20.4); b.prism(tr, G0 - 2.5, G0, { color: '#8d8b87' }); S.colliders.push({ ring: tr, bottom: G0 - 2.5, top: G0, tag: id + 't' });
    const T = face(tr, W, G0); for (const y of [-0.35, -0.7]) T.panel(0, T.L, y, y + 0.03, 0.01, { color: '#706e6b' }); rail(T, 0, 7.4, 0, 0, { color: '#2a2c2f', step: 0.9 }); rail(T, 9.8, 11.6, 0, 0, { color: '#2a2c2f', step: 0.9 }); for (let i = 0; i < 5; i++) T.box(7.6, 9.6, -1.4, -0.2 * (i + 1), 0.34 * i, 0.34 * (i + 1), { color: '#c3c0b8' });
    const north = mk(ringIn(f, 0.4, 13, 0.2, 7.4), 3.4, BN)(W); lap(north, 3.3, '#8a6859'); north.window(4.0, 0.9, 2.6, 1.6, { frame: WH, mull: [1, 1], emit: 0.5 }); north.box(0, north.L, 3.3, 3.5, 0, 0.12, { color: WH });
    const upR = ringIn(f, 4.0, 17, 0.4, 9), up = mk(upR, 6.0, BN)(W); lap(up, 0, BN); up.windows({ us: [1.6, 3.6, 5.6], y: 4.2, w: 1.5, h: 1.2, frame: WH, mull: [2, 1], emit: 0.3 }); hip(f, 4.0, 17, 0.4, 9, G0 + 6.0, G0 + 7.9, { roof: RF, trim: WH });
    const hr = ringIn(f, 1.4, 19.0, 9.6, 20.3), hall = mk(hr, 5.6, RD), HW = hall(W); lap(HW, 5.5, '#7f262e'); HW.box(0, HW.L, 5.3, 5.6, 0, 0.1, { color: WH }); hip(f, 1.4, 19.0, 9.6, 20.3, G0 + 5.6, G0 + 8.1, { roof: RF, trim: WH, over: 0.8 });
    HW.windows({ us: [2.4, 5.3, 8.2], y: 0.35, w: 2.3, h: 3.9, frame: WH, mull: [2, 3], glass: '#4a5866', emit: 0.45 }); HW.door(5.3, { h: 2.3, color: '#33363a', emit: 0.5, double: true, out: 0.05 });
    const twR = ringIn(f, 0, 3.6, 6.6, 10.2), tw = mk(twR, 7.2, '#a04a48'); hip(f, 0, 3.6, 6.6, 10.2, G0 + 7.2, G0 + 8.5, { roof: RF, trim: WH, over: 0.6, run: 1.8 });
    for (const d of [W, N, SO]) { const F = tw(d); for (const u of [0, F.L]) F.box(Math.max(0, u - 0.2), Math.min(F.L, u + 0.2), 0, 7.1, 0, 0.06, { color: WH }); if (d === N) F.window(1.8, 4.1, 2.0, 1.9, { frame: WH, mull: [1, 1] }); else { F.window(1.8, 3.2, 1.9, 2.0, { frame: WH, mull: [1, 1], emit: 0.3 }); } flat(F, { u: 1.8, y: 5.6, w: 3.0, h: 1.35, out: 0.07, text: "Roy's\nPasties & Bakery", scale: [1, 0.38], font: SCRIPT, bg: '#a04a48', fg: '#3fd07a' }); }
    tw(W).door(1.8, { h: 2.2, color: WH, emit: 0.5 });
    const HS = hall(SO); lap(HS, 5.4, '#7f262e'); HS.windows({ us: [3, 7, 11, 15], y: 3.4, w: 1.4, h: 1.2, frame: WH, mull: [2, 1] }); const NN = face(ringIn(f, 0.4, 13, 0.2, 7.4), N, G0); NN.windows({ us: [3.5, 8.5], y: 1.0, w: 1.5, h: 1.3, frame: WH, mull: [2, 1], emit: 0.4 });
    const HE = hall(EA); HE.windows({ n: 3, y: 3.4, w: 1.4, h: 1.2, frame: WH, mull: [2, 1] });
  }

  return S.finish('shelden-west');
}
