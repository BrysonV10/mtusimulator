// M&M: the Minerals and Materials Engineering Building (opened 1991), Michigan Tech.
//
// Two halves joined by a glazed skybridge (OSM relation 16369087 is one multipolygon that includes the bridge):
//  - "Undergrad side" on the flat campus level (lecture halls, classrooms): red brick, three storeys, cream precast
//    bands, punched windows, and a rounded lecture-hall end toward the campus walk.
//  - "Graduate side" on the bluff above Cliff Drive and the Portage waterfront (offices, labs): orange-red brick,
//    seven storeys on the lake side (ribbon windows with cream sill bands, a punched-window base storey with teal
//    doors) but only about three and a half above the campus grade on its uphill face. Teal roundels on the parapet,
//    a pale mechanical penthouse on the roof.
// Walls go down to the real terrain under every corner (min ground along the adjacent edges, minus 1.5 m).
export const meta = { id: 'mm', name: 'M&M (Minerals and Materials Engineering)', replaces: ['r16369087'] };

const ID = 'r16369087';
const C = {
  brickN: '#b0613f',     // graduate side, orange-red brick
  brickS: '#9d5039',     // undergrad side, deeper red brick
  cream: '#d8ccb0',      // precast bands and cornices
  creamDark: '#bfb294',
  teal: '#2f8a80',       // doors, roundels, stripe
  glass: '#3b4552',
  door: '#7d725e',       // lit glazed entrances (warm at night)
  roof: '#c9c6c0',
  pent: '#cfc4a8',
  metal: '#8a8d92',
  concrete: '#9b9183',
};

// The OSM outline split into its three parts (see the multipolygon: ring vertices 7..9 and 15..16 are the bridge).
const NORTH = [[252.7, -20.0], [182.2, -45.3], [197.1, -72.5], [284.7, -40.2], [263.2, -21.1], [262.2, -21.3]];
const SOUTH = [[228.1, 3.0], [229.1, 4.2], [231.75, 7.03], [207.9, 29.2], [203.9, 31.4], [198.9, 32.6], [193.1, 32.6],
  [187.3, 30.9], [182.8, 27.9], [178.3, 23.4], [176.3, 19.2], [175.6, 13.0], [176.2, 7.5], [163.2, 1.8], [171.0, -21.3],
  [187.6, -16.0], [187.2, -14.6], [191.4, -13.0], [190.5, -10.3]];
const CURVE = [3, 11];   // SOUTH indices of the rounded lecture-hall end (edges 3..10)

export function build(kit) {
  const { THREE } = kit;
  const b = kit.builder();
  const H = (x, z) => kit.heightAt(x, z);

  // ---------- helpers
  const sign = (r) => { let s = 0; for (let i = 0; i < r.length; i++) { const a = r[i], c = r[(i + 1) % r.length]; s += a[0] * c[1] - c[0] * a[1]; } return s; };
  const pin = (ring, x, z) => {
    let c = false;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [ax, az] = ring[i], [bx, bz] = ring[j];
      if ((az > z) !== (bz > z) && x < (bx - ax) * (z - az) / (bz - az) + ax) c = !c;
    }
    return c;
  };
  // lowest ground along an edge
  const edgeMin = (a, c) => {
    const L = Math.hypot(c[0] - a[0], c[1] - a[1]); const n = Math.max(1, Math.ceil(L / 2));
    let m = Infinity;
    for (let i = 0; i <= n; i++) { const t = i / n; m = Math.min(m, H(a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t)); }
    return m;
  };
  // per-vertex wall bottoms: never above the ground anywhere on either adjacent edge
  const bottoms = (ring) => {
    const n = ring.length, em = ring.map((a, i) => edgeMin(a, ring[(i + 1) % n]));
    return ring.map((_, i) => Math.min(em[i], em[(i - 1 + n) % n]) - 1.5);
  };
  // one wall face a->c (outward per ring orientation ccw), bottom ya/yc, top y1, windows from o.win measured from o.vBase
  const face = (a, c, ya, yc, y1, o, ccw, st) => {
    const L = Math.hypot(c[0] - a[0], c[1] - a[1]); if (L < 1e-3) return;
    const base = o.vBase ?? 0, sp = o.win?.spacing ?? 3;
    const ub = o.win ? Math.max(1, Math.round(L / sp)) * sp : L;
    const u = (o.u0 ?? 0);
    const p0 = [a[0], ya, a[1]], p1 = [c[0], yc, c[1]], p2 = [c[0], y1, c[1]], p3 = [a[0], y1, a[1]];
    const uv = [[u, ya - base], [u + ub, yc - base], [u + ub, y1 - base], [u, y1 - base]];
    if (ccw) b.quad(p0, p3, p2, p1, o, [uv[0], uv[3], uv[2], uv[1]], st);
    else b.quad(p0, p1, p2, p3, o, uv, st);
  };
  // walls on a run of edges [i0, i1) of a ring
  const run = (ring, y0, y1, o, i0 = 0, i1 = ring.length) => {
    const ccw = sign(ring) > 0, st = b._style(o), n = ring.length;
    for (let i = i0; i < i1; i++) {
      const j = (i + 1) % n;
      const ya = Array.isArray(y0) ? y0[i] : y0, yc = Array.isArray(y0) ? y0[j] : y0;
      face(ring[i], ring[j], ya, yc, y1, { ...o, u0: i * 1000 }, ccw, st);
    }
  };
  // a horizontal band standing proud of the wall (offset d), with a snow-catching top ledge
  const band = (ring, y0, y1, d, color, ledge = true) => {
    const out = kit.offsetRing(ring, d);
    run(out, y0, y1, { color });
    if (ledge) b.cap(out, y1, { color, holes: [ring.slice().reverse()] });
    b.cap(out, y0, { color, down: true, noSnow: true, holes: [ring.slice().reverse()] });
  };
  // parapet: inner face + top coping (outer face is the main wall carried up)
  const parapet = (ring, yRoof, yTop, color, coping) => {
    const inner = kit.offsetRing(ring, -0.35);
    const ccw = sign(inner) > 0, st = b._style({ color });
    for (let i = 0; i < inner.length; i++) face(inner[(i + 1) % inner.length], inner[i], yRoof, yRoof, yTop, { color }, ccw, st);
    const cop = kit.offsetRing(ring, 0.12);
    b.cap(cop, yTop + 0.18, { color: coping, holes: [inner.slice().reverse()] });
    run(cop, yTop - 0.1, yTop + 0.18, { color: coping });
  };
  // flat disc on a wall face (roundels)
  const disc = (a, c, t, y, r, out, color, seg = 14) => {
    const dx = c[0] - a[0], dz = c[1] - a[1], L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L;
    const px = a[0] + dx * t + out[0] * 0.1, pz = a[1] + dz * t + out[1] * 0.1;
    const st = b._style({ color, noSnow: true });
    const ctr = [px, y, pz];
    for (let i = 0; i < seg; i++) {
      const a0 = i / seg * Math.PI * 2, a1 = (i + 1) / seg * Math.PI * 2;
      const q0 = [px + ux * Math.cos(a0) * r, y + Math.sin(a0) * r, pz + uz * Math.cos(a0) * r];
      const q1 = [px + ux * Math.cos(a1) * r, y + Math.sin(a1) * r, pz + uz * Math.cos(a1) * r];
      // (ctr, q0, q1) has normal (-uz, 0, ux); flip it if that points into the wall
      const cr = ux * out[1] - uz * out[0];
      if (cr > 0) b.tri(ctr, q0, q1, {}, null, st); else b.tri(ctr, q1, q0, {}, null, st);
    }
  };
  // outward unit normal of edge a->c of ring
  const outward = (ring, a, c) => {
    const dx = c[0] - a[0], dz = c[1] - a[1], L = Math.hypot(dx, dz);
    let n = [dz / L, -dx / L];
    const mx = (a[0] + c[0]) / 2, mz = (a[1] + c[1]) / 2;
    if (pin(ring, mx + n[0] * 0.5, mz + n[1] * 0.5)) n = [-n[0], -n[1]];
    return n;
  };
  // an axis box from a centre point on a wall, pushed outward
  const boxOut = (ring, a, c, t, along, w, d, y0, y1, o) => {
    const n = outward(ring, a, c);
    const mx = a[0] + (c[0] - a[0]) * t + n[0] * (d / 2 + along), mz = a[1] + (c[1] - a[1]) * t + n[1] * (d / 2 + along);
    const rot = Math.atan2(-(c[1] - a[1]), c[0] - a[0]);
    b.box({ x: mx, z: mz, y: y0, w, d, h: y1 - y0, rotY: rot, ...o });
  };

  // ======================================================= graduate side (lake wing)
  const F1 = -18.2, FH = 4.1, NF = 7;
  const roofN = F1 + FH * NF;           // 10.5
  const parN = roofN + 1.3;
  const botN = bottoms(NORTH);
  // base storey: punched windows, brick
  run(NORTH, botN, F1 + FH, { color: C.brickN, vBase: F1, win: { floorH: FH, w: 1.3, spacing: 3.4, h: 0.4 } });
  // floors 2..7: long ribbon windows
  run(NORTH, F1 + FH, roofN, { color: C.brickN, vBase: F1, win: { floorH: FH, w: 1.9, spacing: 2.05, h: 0.34 } });
  // parapet storey band (brick) above the top ribbon
  run(NORTH, roofN, parN, { color: C.brickN });
  // cream sill band under every ribbon, and a cream belt over the base storey
  for (let k = 1; k < NF; k++) {
    band(NORTH, F1 + FH * k + 0.55, F1 + FH * k + 1.4, 0.07, C.cream, k === 1);
    band(NORTH, F1 + FH * k + 3.0, F1 + FH * k + 3.3, 0.05, C.cream, false);
  }
  band(NORTH, F1 + 3.35, F1 + 3.9, 0.1, C.cream);
  // cream cornice under the parapet, thin teal line
  band(NORTH, roofN - 0.55, roofN + 0.1, 0.12, C.cream);
  band(NORTH, roofN + 0.5, roofN + 0.68, 0.05, C.teal, false);
  parapet(NORTH, roofN, parN, C.brickN, C.cream);
  b.cap(kit.offsetRing(NORTH, -0.3), roofN, { color: C.roof });
  // lake facade (edge 2 -> 3) and east end (3 -> 4): teal roundels in the parapet band, teal doors at Cliff Drive level
  const nA = NORTH[2], nB = NORTH[3], nE = NORTH[4];
  const outL = outward(NORTH, nA, nB), outE = outward(NORTH, nB, nE);
  for (const t of [0.14, 0.47, 0.8]) disc(nA, nB, t, roofN - 0.2, 1.25, outL, C.teal);
  disc(nB, nE, 0.5, roofN - 0.2, 1.25, outE, C.teal);
  const doorBase = (t) => H(nA[0] + (nB[0] - nA[0]) * t, nA[1] + (nB[1] - nA[1]) * t);
  for (const [t, w, em] of [[0.36, 4.2, 0], [0.42, 4.2, 0], [0.66, 3.2, 0.6], [0.9, 2.6, 0.6]]) {
    const y0 = Math.min(doorBase(t), F1) - 0.3;
    boxOut(NORTH, nA, nB, t, -0.02, w, 0.14, y0, F1 + 3.3, { color: C.teal, emit: em, noSnow: true });
  }
  // entrance from the campus walk on the uphill (south) face, under a small cream canopy
  {
    const a = NORTH[0], c = NORTH[1], t = 0.22;
    const g = H(a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t);
    boxOut(NORTH, a, c, t, -0.05, 3.2, 0.2, g - 0.2, g + 2.8, { color: C.door, emit: 1, noSnow: true });
    boxOut(NORTH, a, c, t, 0, 5.5, 2.6, g + 3.1, g + 3.55, { color: C.cream, roofColor: C.cream });
  }
  // mechanical penthouse (pale, set back from the lake face), a few rooftop units
  {
    const ux = (nB[0] - nA[0]), uz = (nB[1] - nA[1]), L = Math.hypot(ux, uz);
    const rot = Math.atan2(-uz, ux), nx = -outL[0], nz = -outL[1];
    const cx = nA[0] + ux * 0.47 + nx * 13, cz = nA[1] + uz * 0.47 + nz * 13;
    b.box({ x: cx, z: cz, y: roofN, w: L * 0.42, d: 11, h: 3.4, rotY: rot, color: C.pent, roofColor: C.roof,
      win: { floorH: 3.4, w: 2.6, spacing: 3.2, h: 0.32 } });
    b.box({ x: cx, z: cz, y: roofN + 3.4, w: L * 0.42 + 0.3, d: 11.3, h: 0.3, rotY: rot, color: C.creamDark });
    for (const [s, d, w] of [[-0.36, 6, 4], [0.33, 7, 3], [0.38, 20, 5], [-0.2, 22, 3]]) {
      b.box({ x: nA[0] + ux * (0.47 + s) + nx * d, z: nA[1] + uz * (0.47 + s) + nz * d, y: roofN, w, d: 2.4, h: 1.6, rotY: rot, color: C.metal });
    }
  }

  // ======================================================= undergrad side (campus level)
  const FS = -2.25, FHs = 4.0, NFs = 3;
  const roofS = FS + FHs * NFs;          // 9.75
  const parS = roofS + 1.2;
  const botS = bottoms(SOUTH);
  const nS = SOUTH.length;
  // straight faces: punched windows; rounded lecture-hall end: tall narrow slots
  run(SOUTH, botS, roofS, { color: C.brickS, vBase: FS, win: { floorH: FHs, w: 1.5, spacing: 2.7, h: 0.44 } }, CURVE[1], nS);
  run(SOUTH, botS, roofS, { color: C.brickS, vBase: FS, win: { floorH: FHs, w: 1.5, spacing: 2.7, h: 0.44 } }, 0, CURVE[0]);
  run(SOUTH, botS, roofS, { color: C.brickS, vBase: FS, win: { floorH: FHs * 2, w: 0.7, spacing: 5.4, h: 0.62 } }, CURVE[0], CURVE[1]);
  run(SOUTH, roofS, parS, { color: C.brickS });
  // the thick cream precast belt at the second-floor sill, base course, cornice
  band(SOUTH, FS + FHs + 0.55, FS + FHs + 1.25, 0.12, C.cream);
  band(SOUTH, FS + FHs * 2 + 0.7, FS + FHs * 2 + 1.05, 0.06, C.cream, false);
  band(SOUTH, FS - 0.6, FS + 0.55, 0.08, C.concrete);
  band(SOUTH, roofS - 0.45, roofS + 0.15, 0.12, C.cream);
  parapet(SOUTH, roofS, parS, C.brickS, C.cream);
  b.cap(kit.offsetRing(SOUTH, -0.3), roofS, { color: C.roof });
  // rooftop units
  for (const [x, z, w, d, h] of [[195, 0, 9, 5, 2.2], [182, -8, 4, 3, 1.5], [206, 14, 5, 4, 1.6], [214, 6, 3, 3, 1.2]]) {
    b.box({ x, z, y: roofS, w, d, h, rotY: 0.33, color: C.metal });
  }
  // main entrance on the south-west face (toward the campus walk): glass vestibule + deep canopy
  {
    const a = SOUTH[12], c = SOUTH[13];
    const g = Math.min(H(a[0], a[1]), H(c[0], c[1]));
    boxOut(SOUTH, a, c, 0.45, -0.3, 6.5, 2.4, g - 0.3, FS + 3.4, { color: C.door, emit: 1, noSnow: true, roofColor: C.cream });
    boxOut(SOUTH, a, c, 0.45, -0.3, 9.5, 4.6, FS + 3.6, FS + 4.15, { color: C.cream, roofColor: C.cream });
    boxOut(SOUTH, a, c, 0.45, 3.8, 0.45, 0.45, g - 0.3, FS + 3.6, { color: C.cream });
  }
  // second entrance into the courtyard face (north-east), toward the bridge
  {
    const a = SOUTH[18], c = SOUTH[0];
    const g = H((a[0] + c[0]) / 2, (a[1] + c[1]) / 2);
    boxOut(SOUTH, a, c, 0.3, -0.05, 3.0, 0.2, g - 0.2, g + 2.8, { color: C.door, emit: 1, noSnow: true });
    boxOut(SOUTH, a, c, 0.3, 0, 5, 2.2, g + 3.0, g + 3.45, { color: C.cream, roofColor: C.cream });
  }

  // ======================================================= skybridge (glazed, on round piers)
  const m0 = [230.4, 5.6], m1 = [254.85, -16.95];
  const bdx = m1[0] - m0[0], bdz = m1[1] - m0[1], bL = Math.hypot(bdx, bdz), bux = bdx / bL, buz = bdz / bL;
  const bw = 3.9, bnx = -buz, bnz = bux;
  const s0 = [m0[0] - bux * 1.0, m0[1] - buz * 1.0], s1 = [m1[0] + bux * 1.5, m1[1] + buz * 1.5];
  const bRing = [
    [s0[0] + bnx * bw / 2, s0[1] + bnz * bw / 2], [s1[0] + bnx * bw / 2, s1[1] + bnz * bw / 2],
    [s1[0] - bnx * bw / 2, s1[1] - bnz * bw / 2], [s0[0] - bnx * bw / 2, s0[1] - bnz * bw / 2]];
  const yDeck0 = 0.7, yGl0 = 1.9, yGl1 = 4.6, yTop = 5.5;
  run(bRing, yDeck0, yGl0, { color: C.concrete });
  b.cap(bRing, yDeck0, { color: C.concrete, down: true, noSnow: true });
  run(bRing, yGl0, yGl1, { color: '#4a5563', vBase: yGl0 - 0.1, win: { floorH: 2.7, w: 1.45, spacing: 1.55, h: 0.97 } });
  run(bRing, yGl1, yTop, { color: C.concrete });
  b.cap(bRing, yTop, { color: C.concrete });
  for (const t of [0.3, 0.62]) {
    const px = m0[0] + bdx * t, pz = m0[1] + bdz * t;
    b.cylinder({ x: px, z: pz, y: H(px, pz) - 0.8, r: 0.5, h: yDeck0 - H(px, pz) + 0.8, seg: 10, color: C.concrete, capTop: false });
    b.cylinder({ x: px, z: pz, y: yDeck0 - 0.5, r: 0.5, rTop: 0.9, h: 0.5, seg: 10, color: C.concrete, capTop: false, noSnow: true });
  }

  const object = new THREE.Group();
  object.add(kit.mesh(b));
  object.updateMatrixWorld(true);

  const lowN = Math.min(...botN), lowS = Math.min(...botS);
  const colliders = [
    { ring: NORTH, bottom: lowN, top: roofN, tag: ID },
    { ring: SOUTH, bottom: lowS, top: roofS, tag: ID },
    { ring: bRing, bottom: yDeck0, top: yTop, tag: ID },
  ];
  const cN = NORTH.reduce((s, p) => [s[0] + p[0] / NORTH.length, s[1] + p[1] / NORTH.length], [0, 0]);
  return {
    object, colliders,
    spots: { mmRoof: [cN[0], roofN, cN[1]], mmLakeDoor: [(nA[0] + nB[0]) / 2, F1, (nA[1] + nB[1]) / 2] },
  };
}
