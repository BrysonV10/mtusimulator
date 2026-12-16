// Michigan Tech Administration Building (OSM way 129965005), Townsend Drive / College Ave, west end of campus.
//
// From photos (2014 kite aerial "Michigan Tech Administration Building, Social Science/Business, and ROTC Building",
// Esri satellite): a 1960s brown-red brick block, not a historic building. A broad two-storey base fills the
// footprint; a three-storey brick tower sits on it, set back on the west, south and east sides. The brick is ribbed
// with shallow vertical pilasters and pierced by small slot windows; thin pale metal copings cap every roof. A big
// tan mechanical penthouse with louvre panels sits on the tower roof, and a smaller tan box on the low SW roof.
// Entrances: east side near the NE corner (seen in the aerial), plus south and west doors where OSM walks meet the
// wall (no photo: plain flat canopies). Nothing is built on the construction lot to the east.
export const meta = { id: 'admin', name: 'Administration Building', replaces: ['129965005'] };

const ID = '129965005';
const BRICK = '#8b4d3b', BRICK_DK = '#74402f', COPING = '#b7bfba', TAN = '#c6b49c', LOUVRE = '#8f8372';
const GLASS = '#2d3540', CONC = '#b9b3a8', STEP = '#9a9ea3';

export function build(kit) {
  const rec = kit.building(ID);
  const ring = kit.footprint(ID);
  if (!rec || !ring) return null;
  const pad = rec.p, sink = rec.lo - 1.5;

  // Local frame from the footprint: u along the north wall (WSW -> ENE), v perpendicular, toward the south.
  // ring: A(SW) B C D(NW notch) E(NE) F(SE). Fit the frame on D -> E.
  const D = ring[3], E = ring[4];
  const L = Math.hypot(E[0] - D[0], E[1] - D[1]);
  const ux = (E[0] - D[0]) / L, uz = (E[1] - D[1]) / L;
  const vx = -uz, vz = ux;                         // points south (+z) for this footprint
  const proj = (p) => [(p[0] - D[0]) * ux + (p[1] - D[1]) * uz, (p[0] - D[0]) * vx + (p[1] - D[1]) * vz];
  const U0 = Math.min(...ring.map(p => proj(p)[0]));       // west wall (about -3.9)
  const W = Math.max(...ring.map(p => proj(p)[0])) - U0;    // about 45.5 m
  const DEP = Math.max(...ring.map(p => proj(p)[1]));       // about 38 m
  const P = (U, v) => [D[0] + (U + U0) * ux + v * vx, D[1] + (U + U0) * uz + v * vz];
  const rect = (u0, v0, u1, v1) => [P(u0, v0), P(u1, v0), P(u1, v1), P(u0, v1)];
  const rotY = Math.atan2(-uz, ux);                // box() rotY so its local x runs along u

  const baseTop = pad + 8.6;                       // two storeys
  const towerTop = pad + 20.0;                     // five levels (OSM 20 m)
  const phTop = towerTop + 4.4;

  const b = kit.builder();

  // ---- helpers ---------------------------------------------------------------------------------------------
  const cen = (r) => [r.reduce((s, p) => s + p[0], 0) / r.length, r.reduce((s, p) => s + p[1], 0) / r.length];
  // Vertical fin (pilaster) standing on a wall at point q, edge direction t, outward normal n.
  function fin(q, t, n, w, d, y0, y1, color) {
    const hw = w / 2;
    const a = [q[0] - t[0] * hw, q[1] - t[1] * hw], c = [q[0] + t[0] * hw, q[1] + t[1] * hw];
    const a2 = [a[0] + n[0] * d, a[1] + n[1] * d], c2 = [c[0] + n[0] * d, c[1] + n[1] * d];
    const o = { color };
    // front, two sides, top
    b.quad([a2[0], y0, a2[1]], [c2[0], y0, c2[1]], [c2[0], y1, c2[1]], [a2[0], y1, a2[1]], o);
    b.quad([a[0], y0, a[1]], [a2[0], y0, a2[1]], [a2[0], y1, a2[1]], [a[0], y1, a[1]], o);
    b.quad([c2[0], y0, c2[1]], [c[0], y0, c[1]], [c[0], y1, c[1]], [c2[0], y1, c2[1]], o);
    b.quad([a2[0], y1, a2[1]], [c2[0], y1, c2[1]], [c[0], y1, c[1]], [a[0], y1, a[1]], o);
  }
  // Fins along every edge of a ring, aligned with the window cells walls() lays out (cell = L / round(L / sp)).
  // offs: fin positions inside a cell as fractions (0 = cell boundary). skip(q) -> true to leave a gap (doors).
  function finsOnRing(r, sp, offs, w, d, y0, y1, color, skip) {
    const c = cen(r);
    for (let i = 0; i < r.length; i++) {
      const a = r[i], e = r[(i + 1) % r.length];
      const len = Math.hypot(e[0] - a[0], e[1] - a[1]);
      if (len < 2) continue;
      const t = [(e[0] - a[0]) / len, (e[1] - a[1]) / len];
      let n = [t[1], -t[0]];
      const mid = [(a[0] + e[0]) / 2, (a[1] + e[1]) / 2];
      if ((mid[0] - c[0]) * n[0] + (mid[1] - c[1]) * n[1] < 0) n = [-n[0], -n[1]];
      const nW = Math.max(1, Math.round(len / sp)), cell = len / nW;
      for (let k = 0; k < nW; k++) for (const f of offs) {
        const s = (k + f) * cell;
        if (s < 0.4 || s > len - 0.4) continue;   // corners get a corner pier instead
        const q = [a[0] + t[0] * s, a[1] + t[1] * s];
        if (skip && skip(q)) continue;
        fin(q, t, n, w, d, y0, y1, color);
      }
      // corner pier at the start vertex
      fin([a[0] + t[0] * 0.35, a[1] + t[1] * 0.35], t, n, 0.7, d + 0.04, y0, y1, color);
    }
  }
  const near = (q, U, v, r) => { const [qu, qv] = proj(q); return Math.hypot(qu - U0 - U, qv - v) < r; };

  // ---- base: whole footprint, two storeys ---------------------------------------------------------------------
  const BASE_WIN = { floorH: 4.15, w: 0.75, spacing: 2.3, h: 0.32 };
  b.walls(ring, sink, baseTop - 0.45, { color: BRICK, win: BASE_WIN, vBase: pad });
  const doors = (q) => near(q, 25, DEP, 6.5) || near(q, W, 4.5, 3.5) || near(q, 0, 20, 2.6);
  finsOnRing(ring, 2.3, [0, 0.5 + 0.28], 0.26, 0.24, sink, baseTop - 0.45, BRICK_DK, doors);
  // coping band + roof (the base roof is one flat deck; the tower stands on it)
  const baseCop = kit.offsetRing(ring, 0.3);
  b.prism(baseCop, baseTop - 0.45, baseTop, { color: COPING, roofColor: '#6c6a66', bottom: true, noSnow: false });
  // undersides of overhangs stay dark: re-cap bottom without snow
  b.cap(baseCop, baseTop - 0.46, { color: '#5d5a55', down: true, noSnow: true });

  // ---- tower: three storeys on the base, set back W / S / E ---------------------------------------------------
  const TW = rect(9.5, 2.5, W - 4.0, 23.0);
  const TOWER_WIN = { floorH: (towerTop - 0.7 - baseTop) / 3, w: 0.7, spacing: 2.0, h: 0.36 };
  b.walls(TW, baseTop - 0.05, towerTop - 0.7, { color: BRICK, win: TOWER_WIN, vBase: baseTop });
  finsOnRing(TW, 2.0, [0, 0.27, 0.73], 0.22, 0.3, baseTop, towerTop - 0.7, BRICK_DK);
  const towCop = kit.offsetRing(TW, 0.32);
  b.prism(towCop, towerTop - 0.7, towerTop, { color: COPING, roofColor: '#6c6a66' });
  b.cap(towCop, towerTop - 0.71, { color: '#5d5a55', down: true, noSnow: true });

  // ---- penthouse (tan, louvre panels) --------------------------------------------------------------------------
  const PH = rect(14, 7.5, 33, 21.5);
  b.prism(PH, towerTop - 0.1, phTop - 0.35, { color: TAN, roofColor: '#77736c' });
  b.prism(kit.offsetRing(PH, 0.15), phTop - 0.35, phTop, { color: COPING, roofColor: '#77736c' });
  // louvre panels: two per long face, one per short face, slightly proud of the wall
  const louvre = (U, v, nU, nV, w) => {
    const o = 0.04;
    const tU = nV, tV = -nU; // tangent in (U,v)
    const p0 = P(U - tU * w / 2 + nU * o, v - tV * w / 2 + nV * o), p1 = P(U + tU * w / 2 + nU * o, v + tV * w / 2 + nV * o);
    const y0 = towerTop + 0.8, y1 = phTop - 0.9;
    b.walls([p0, p1], y0, y1, { color: LOUVRE, noSnow: true });
    b.walls([p1, p0], y0, y1, { color: LOUVRE, noSnow: true });
  };
  louvre(18.5, 21.5, 0, 1, 2.4); louvre(29, 21.5, 0, 1, 2.4);
  louvre(18.5, 7.5, 0, -1, 2.4); louvre(29, 7.5, 0, -1, 2.4);
  louvre(33, 14.5, 1, 0, 2.4); louvre(14, 14.5, -1, 0, 2.4);
  // rooftop units on the tower roof
  for (const [U, v, w, d] of [[37, 6, 2.6, 1.8], [12, 19, 2.0, 2.0], [36.5, 18.5, 1.6, 1.6]]) {
    const c = P(U, v);
    b.box({ x: c[0], z: c[1], y: towerTop, w, d, h: 1.3, rotY, color: '#9a9b98' });
  }

  // ---- low roof: tan box at SW, hatches and units --------------------------------------------------------------
  { const c = P(9.5, 29); b.box({ x: c[0], z: c[1], y: baseTop, w: 10, d: 6.5, h: 2.6, rotY, color: TAN, roofColor: '#77736c' }); }
  for (const [U, v, w, d, h] of [[20, 30, 1.6, 1.6, 0.9], [27, 33, 2.2, 1.4, 1.1], [41, 30, 1.2, 1.2, 0.8], [3.5, 12, 1.8, 1.4, 1.0]]) {
    const c = P(U, v);
    b.box({ x: c[0], z: c[1], y: baseTop, w, d, h, rotY, color: '#8e8f8c' });
  }

  // ---- entrances -----------------------------------------------------------------------------------------------
  // glazed door panel on a wall. (U, v) = centre at the wall, (nU, nV) outward, w wide, h tall
  function doorway(U, v, nU, nV, w, h) {
    const tU = nV, tV = -nU;
    const pt = (s, o) => P(U + tU * s + nU * o, v + tV * s + nV * o);
    // recessed look: dark brick reveal frame, then glass, then mullions
    const g = rect2(pt(-w / 2, 0.06), pt(w / 2, 0.06));
    b.walls(g, pad - 0.2, pad + h, { color: GLASS, noSnow: true, emit: 0.45 });
    const nM = Math.max(2, Math.round(w / 1.3));
    for (let i = 0; i <= nM; i++) {
      const s = -w / 2 + (i / nM) * w;
      const q = pt(s, 0.06);
      const n = dirW(nU, nV), t = dirW(tU, tV);
      fin(q, t, n, 0.12, 0.08, pad - 0.2, pad + h, '#3c3f44');
    }
  }
  const rect2 = (p0, p1) => [p0, p1];
  const dirW = (dU, dV) => [dU * ux + dV * vx, dU * uz + dV * vz];

  // flat canopy: box in (U,v) space, y bottom, thickness, lit soffit
  function canopy(u0, v0, u1, v1, y, th) {
    const r = rect(u0, v0, u1, v1);
    b.walls(r, y, y + th, { color: CONC });
    b.cap(r, y + th, { color: CONC });
    b.cap(r, y - 0.01, { color: '#d8d0c0', down: true, noSnow: true, emit: 0.9 });
  }

  // South entrance (centre where the OSM walk meets the wall; no photo)
  doorway(25, DEP, 0, 1, 7, 3.0);
  canopy(19.5, DEP - 0.2, 30.5, DEP + 4.4, pad + 3.5, 0.55);
  for (const U of [20.2, 29.8]) { const c = P(U, DEP + 3.9); b.box({ x: c[0], z: c[1], y: sink + 1, w: 0.6, d: 0.6, h: pad + 3.5 - sink - 1, rotY, color: BRICK_DK }); }
  { const c = P(25, DEP + 2.6); b.box({ x: c[0], z: c[1], y: Math.min(sink + 1, pad - 0.6), w: 12, d: 5.2, h: pad + 0.12 - Math.min(sink + 1, pad - 0.6), rotY, color: STEP }); }
  { const c = P(25, DEP + 5.6); b.box({ x: c[0], z: c[1], y: pad - 0.6, w: 9, d: 0.9, h: 0.6, rotY, color: STEP }); }

  // East entrance near the NE corner (seen in the 2014 aerial: glazed doors, walk to the lot)
  doorway(W, 4.5, 1, 0, 4.2, 2.9);
  canopy(W - 0.2, 1.8, W + 2.8, 7.2, pad + 3.3, 0.45);
  { const c = P(W + 1.6, 4.5); b.box({ x: c[0], z: c[1], y: pad - 0.8, w: 3.2, d: 6, h: 0.9, rotY, color: STEP }); }

  // West door toward Townsend Drive (OSM walk; no photo)
  doorway(0, 20, -1, 0, 2.6, 2.8);
  canopy(-2.2, 18.3, 0.2, 21.7, pad + 3.0, 0.4);

  // wall lamps beside doors (glow at night)
  for (const [U, v, nU, nV] of [[18.5, DEP, 0, 1], [31.5, DEP, 0, 1], [W, 1.5, 1, 0], [0, 17.8, -1, 0]]) {
    const c = P(U + nU * 0.15, v + nV * 0.15);
    b.box({ x: c[0], z: c[1], y: pad + 2.6, w: 0.3, d: 0.3, h: 0.45, rotY, color: '#ffe2b0', emit: 1, noSnow: true });
  }

  const group = new kit.THREE.Group();
  // ---- monument sign by the south walk (MTU style: limestone panel, dark letters, on a brick base) ------------------
  {
    const sb = b;
    const sc = P(6, DEP + 6.5);
    sb.box({ x: sc[0], z: sc[1], y: pad - 0.6, w: 4.6, d: 0.7, h: 1.4, rotY, color: BRICK });
    sb.box({ x: sc[0], z: sc[1], y: pad + 0.8, w: 4.4, d: 0.55, h: 1.1, rotY, color: '#cfc6b4' });
    sb.box({ x: sc[0], z: sc[1], y: pad + 1.9, w: 4.6, d: 0.7, h: 0.12, rotY, color: '#d8d2c4' });
    group.add(kit.mesh(b));
    const tex = kit.textTexture(1024, 256, (c, w, h) => {
      c.clearRect(0, 0, w, h);
      c.fillStyle = '#2b3138';
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.font = 'bold 92px Arial, Helvetica, sans-serif';
      c.fillText('ADMINISTRATION', w / 2, h * 0.34);
      c.font = 'bold 70px Arial, Helvetica, sans-serif';
      c.fillText('BUILDING', w / 2, h * 0.74);
    });
    const mat = kit.signMaterial(tex, { emissive: 0.15 });
    const plane = new kit.THREE.Mesh(new kit.THREE.PlaneGeometry(4.2, 1.05), mat);
    const n = dirW(0, 1);
    plane.position.set(sc[0] + n[0] * 0.29, pad + 1.35, sc[1] + n[1] * 0.29);
    plane.rotation.y = Math.atan2(n[0], n[1]);
    plane.updateMatrix(); plane.matrixAutoUpdate = false;
    group.add(plane);
  }

  // ---- colliders ---------------------------------------------------------------------------------------------
  const colliders = [
    { ring: ring.map(p => p.slice()), bottom: sink, top: baseTop, tag: ID },
    { ring: TW, bottom: baseTop, top: towerTop, tag: ID },
    { ring: PH, bottom: towerTop, top: phTop, tag: ID },
  ];
  const tc = cen(TW);
  return { object: group, colliders, spots: { adminRoof: [tc[0], towerTop + 0.1, tc[1]] } };
}
