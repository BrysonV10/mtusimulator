// J. R. Van Pelt and John and Ruanne Opie Library, plus the Husky statue and Husky Plaza at the world origin.
//
// Library (OSM way 129970111) is two buildings in one footprint:
//  - Van Pelt (1966, Ralph Calder): the near-square north block. Cream precast with full-height piers, tall
//    slot windows between them, a continuous slab band at the second floor, a recessed glazed ground floor
//    under the overhang and a heavy cantilevered cornice.
//  - Opie (2005): the south wing. Warm-grey stone panels, projecting metal-framed ribbon "bay" windows,
//    and the curved glass 24-hour reading room on the south-west corner.
// Husky statue (dedicated 13 Oct 2014): ~9 ft bronze husky (Hanlon Sculpture Studio) standing on a 19-ton
// Baraga County boulder in a gravel circle, ringed by 8 bollards, a brick paver ring and 8 granite benches.
// He is a male dog and the sculpture says so; modelled matter-of-factly at statue scale.

export const meta = { id: 'library', name: 'Van Pelt and Opie Library + Husky Plaza', replaces: ['129970111'] };

const ID = '129970111';

// ------------------------------------------------------------------------------------------------ helpers
function hash(x, y, z = 0) {
  const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
  return s - Math.floor(s);
}
function sgnRing(r) { let s = 0; for (let i = 0; i < r.length; i++) { const a = r[i], b = r[(i + 1) % r.length]; s += a[0] * b[1] - b[0] * a[1]; } return s; }
// outward normal (x,z) of edge a->b of a ring with sign sg
function outN(a, b, sg) {
  const ex = b[0] - a[0], ez = b[1] - a[1], L = Math.hypot(ex, ez) || 1;
  const s = sg > 0 ? 1 : -1;
  return [ez / L * s, -ex / L * s];
}
// vertical wall quad a->c facing outward n; window uv: u 0..U, v = y - vBase
function seg(b, a, c, y0, y1, n, o, vBase = y0, U = null, u0 = 0) {
  const ex = c[0] - a[0], ez = c[1] - a[1];
  const L = Math.hypot(ex, ez); if (L < 1e-3) return;
  U = U ?? L;
  let p0 = [a[0], y0, a[1]], p1 = [c[0], y0, c[1]], p2 = [c[0], y1, c[1]], p3 = [a[0], y1, a[1]];
  let uv = [[u0, y0 - vBase], [u0 + U, y0 - vBase], [u0 + U, y1 - vBase], [u0, y1 - vBase]];
  if (-ez * n[0] + ex * n[1] < 0) {
    [p0, p1, p2, p3] = [p1, p0, p3, p2];
    uv = [uv[1], uv[0], uv[3], uv[2]];
  }
  b.quad(p0, p1, p2, p3, o, uv);
}
// any quad, flipped so its normal agrees with hint [x,y,z]
function face(b, p0, p1, p2, p3, hint, o) {
  const ax = p1[0] - p0[0], ay = p1[1] - p0[1], az = p1[2] - p0[2];
  const bx = p2[0] - p0[0], by = p2[1] - p0[1], bz = p2[2] - p0[2];
  const nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx;
  if (nx * hint[0] + ny * hint[1] + nz * hint[2] < 0) b.quad(p3, p2, p1, p0, o); else b.quad(p0, p1, p2, p3, o);
}
const lerp2 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
function catmull(pts, sub) {
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
    for (let k = 0; k < sub; k++) {
      const t = k / sub, t2 = t * t, t3 = t2 * t;
      out.push([0, 1].map(j => 0.5 * ((2 * p1[j]) + (-p0[j] + p2[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t3)));
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
}

// colours
const C = {
  precast: '#d4cab6', pier: '#ddd3c0', cornice: '#e2dac9', soffit: '#a9a294', band: '#d9d0bd',
  stone: '#c0b4a0', stoneDark: '#a99d89', frame: '#8f969c', mullion: '#9aa3aa', glassWall: '#4e5a66',
  door: '#8b97a2', roofUnit: '#b9b3a7', plinth: '#9e978b',
  bronze: '#5e432b', bronzeMid: '#6b4a2c', bronzeHi: '#94704a', bronzePolish: '#b08a58', bronzeDark: '#4a3422',
  rock: '#5f5a54', rockRust: '#6e5948', rockLight: '#79736b',
  gravel: '#b9a68c', curb: '#bdb8b0', granite: '#9c9893', bollard: '#4a4d52',
};

// ------------------------------------------------------------------------------------------------ build
export function build(kit) {
  const { THREE } = kit;
  const rec = kit.building(ID);
  const F = kit.footprint(ID);
  if (!rec || !F || F.length < 21) return null;
  const pad = rec.p;               // 0.9
  const sink = Math.min(rec.lo, pad) - 1.5;
  const b = kit.builder();

  // ============================================================ Van Pelt (1966) north block
  const Q = [F[0], F[1], F[2], F[20]];
  const qs = sgnRing(Q);
  const yBand0 = pad + 4.4, yBand1 = pad + 5.1;      // second-floor slab band
  const yTop = pad + 13.1;                            // underside of cornice
  const yCor = pad + 14.3;                            // cornice / roof top
  const G = kit.offsetRing(Q, -1.7);                  // recessed ground-floor glazing line
  const gs = sgnRing(G);
  let uOff = 0;
  for (let i = 0; i < 4; i++) {
    const a = Q[i], c = Q[(i + 1) % 4], n = outN(a, c, qs), L = Math.hypot(c[0] - a[0], c[1] - a[1]);
    const nb = Math.max(1, Math.round(L / 5.4)), sp = L / nb;
    // upper floors: two tall slot windows per bay rhythm (one per bay, two floors)
    seg(b, a, c, yBand1, yTop + 0.05, n, { color: C.precast, win: { floorH: 4.0, w: 1.35, spacing: sp, h: 0.8 } }, yBand1 - 4.0, L, uOff);
    uOff += 1000;
    // recessed ground floor glass
    const ga = G[i], gc = G[(i + 1) % 4], gn = outN(ga, gc, gs), GL = Math.hypot(gc[0] - ga[0], gc[1] - ga[1]);
    const gnw = Math.max(1, Math.round(GL / 2.7));
    seg(b, ga, gc, pad - 0.2, yBand0 + 0.02, gn, { color: C.mullion, win: { floorH: 4.6, w: GL / gnw - 0.22, spacing: GL / gnw, h: 0.8 } }, pad - 0.6, GL, uOff);
    uOff += 1000;
    if (i === 2) continue;                            // shared with the Opie wing: no piers
    // piers: full height from below grade to the cornice, crossing the band
    for (let k = 0; k <= nb; k++) {
      if (k === nb) continue;
      const p = lerp2(a, c, k / nb);
      const corner = k === 0;
      const w = corner ? 0.95 : 0.72, d = corner ? 0.95 : 0.62;
      const off = corner ? 0.0 : d / 2;
      b.box({ x: p[0] + n[0] * off, z: p[1] + n[1] * off, y: sink, h: yTop + 0.05 - sink, w, d,
        rotY: Math.atan2(-(c[1] - a[1]), c[0] - a[0]), color: C.pier });
    }
    // last corner of edge 1 -> edge 2 (south-east), and edge 3 start is covered by k=0 of edge 3 / 0
    if (i === 1) {
      const p = c;
      b.box({ x: p[0], z: p[1], y: sink, h: yTop + 0.05 - sink, w: 0.95, d: 0.95, rotY: Math.atan2(-(c[1] - a[1]), c[0] - a[0]), color: C.pier });
    }
  }
  // soffit under the overhang, plinth / arcade floor
  b.cap(kit.offsetRing(Q, 0.02), yBand0, { down: true, holes: [G], color: C.soffit, noSnow: true });
  b.walls(kit.offsetRing(Q, 0.05), sink, pad, { color: C.plinth });
  b.cap(kit.offsetRing(Q, 0.05), pad, { holes: [G], color: '#a7a39c', noSnow: true });
  // the slab band, flush with the pier faces
  const band = kit.offsetRing(Q, 0.64);
  b.prism(band, yBand0, yBand1, { color: C.band, bottom: true });
  // cornice: deep cantilevered fascia, flat roof
  const cor = kit.offsetRing(Q, 1.05);
  b.prism(cor, yTop, yCor, { color: C.cornice, roofColor: '#d8d3ca', bottom: true });
  // penthouse
  const qc = Q.reduce((s, p) => [s[0] + p[0] / 4, s[1] + p[1] / 4], [0, 0]);
  const qrot = Math.atan2(-(Q[1][1] - Q[0][1]), Q[1][0] - Q[0][0]);
  b.box({ x: qc[0], z: qc[1], y: yCor, w: 15, d: 8, h: 3.0, rotY: qrot, color: C.precast });
  b.box({ x: qc[0] + 12 * Math.cos(qrot), z: qc[1] - 12 * Math.sin(qrot), y: yCor, w: 3.5, d: 2.4, h: 1.4, rotY: qrot, color: C.roofUnit });

  // main entrance on the north-east face toward Husky Plaza (footway meets the face at about (-18.4, 23.7))
  {
    const ga = G[0], gc = G[1], gn = outN(ga, gc, gs);
    const GL = Math.hypot(gc[0] - ga[0], gc[1] - ga[1]);
    const t = 0.555, half = 2.3 / GL;
    const a = lerp2(ga, gc, t - half), c = lerp2(ga, gc, t + half);
    const o = 0.05;
    seg(b, [a[0] + gn[0] * o, a[1] + gn[1] * o], [c[0] + gn[0] * o, c[1] + gn[1] * o], pad, pad + 2.7, gn,
      { color: C.door, emit: 0.45, noSnow: true, win: { floorH: 2.9, w: 1.0, spacing: 1.15, h: 0.9 } }, pad - 2.9, 4.6, 77);
    // transom frame
    seg(b, [a[0] + gn[0] * o, a[1] + gn[1] * o], [c[0] + gn[0] * o, c[1] + gn[1] * o], pad + 2.7, pad + 2.9, gn, { color: C.frame });
  }

  // ============================================================ Opie (2005) south wing
  const curve = catmull(F.slice(7, 14), 2);                       // smooth the reading-room curve
  const O = [...F.slice(2, 7), ...curve, ...F.slice(14, 21)];      // F[2..6], curve F[7..13], F[14..20]
  const os = sgnRing(O);
  const oTop = pad + 13.2;
  const curveStart = 5, curveEnd = 5 + curve.length - 1;          // indices in O of curve vertices
  const bays = [];
  for (let i = 0; i < O.length; i++) {
    const a = O[i], c = O[(i + 1) % O.length];
    if (i === O.length - 1) continue;                              // shared edge with Van Pelt (F[20] -> F[2])
    const n = outN(a, c, os), L = Math.hypot(c[0] - a[0], c[1] - a[1]);
    if (i >= curveStart && i < curveEnd) {
      // curved glass reading room, full height, with a metal fascia
      seg(b, a, c, sink, pad + 12.3, n, { color: C.mullion, win: { floorH: 1.55, w: L / Math.max(1, Math.round(L / 1.6)) - 0.12, spacing: L / Math.max(1, Math.round(L / 1.6)), h: 0.93 } }, pad - 1.0, L, uOff);
      seg(b, a, c, pad + 12.3, oTop, n, { color: C.frame });
      uOff += 1000;
      continue;
    }
    seg(b, a, c, sink, oTop, n, { color: C.stone });
    if (L >= 8) bays.push({ a, c, n, L, i });
  }
  b.cap(O, oTop, { color: C.stone });
  // low parapet line / coping
  b.walls(kit.offsetRing(O, 0.06), oTop - 0.35, oTop + 0.05, { color: C.stoneDark });
  // rooftop units on the Opie wing
  b.box({ x: -32, z: 72, y: oTop, w: 6, d: 3.5, h: 1.6, rotY: qrot, color: C.roofUnit });
  b.box({ x: -12, z: 80, y: oTop, w: 3, d: 3, h: 1.1, rotY: qrot, color: C.roofUnit });

  // projecting metal-framed ribbon windows ("bays"), 3 floors
  let opieSign = null;
  for (const e of bays) {
    const dir = [(e.c[0] - e.a[0]) / e.L, (e.c[1] - e.a[1]) / e.L];
    const rot = Math.atan2(-dir[1], dir[0]);
    const isEast = Math.abs(e.L - 19.5) < 1.5;    // east face gets two bays with the "Opie" lettering between
    const nB = isEast ? 2 : Math.max(1, Math.floor(e.L / 6.6));
    const bw = Math.min(4.6, e.L / nB - 1.6);
    for (let k = 0; k < nB; k++) {
      const t = (k + 0.5) / nB;
      const p = lerp2(e.a, e.c, t);
      for (let f = 0; f < 3; f++) {
        const y0 = pad + 0.6 + f * 4.05, h = 2.75, dep = 0.48;
        b.box({ x: p[0] + e.n[0] * dep / 2, z: p[1] + e.n[1] * dep / 2, y: y0, w: bw, d: dep, h, rotY: rot, color: C.frame, bottom: true });
        // glass front with mullions + a clerestory strip
        const gw = bw - 0.3, gh = h - 0.3, o = dep + 0.02;
        const ga = [p[0] - dir[0] * gw / 2 + e.n[0] * o, p[1] - dir[1] * gw / 2 + e.n[1] * o];
        const gc = [p[0] + dir[0] * gw / 2 + e.n[0] * o, p[1] + dir[1] * gw / 2 + e.n[1] * o];
        seg(b, ga, gc, y0 + 0.15, y0 + 0.15 + gh * 0.74, e.n, { color: C.frame, win: { floorH: gh * 0.74, w: gw / 3 - 0.1, spacing: gw / 3, h: 0.9 } }, y0 + 0.15 - gh * 0.74, gw, uOff);
        uOff += 1000;
        seg(b, ga, gc, y0 + 0.2 + gh * 0.74, y0 + 0.15 + gh, e.n, { color: C.frame, win: { floorH: gh * 0.26, w: gw / 3 - 0.1, spacing: gw / 3, h: 0.75 } }, y0 + 0.2 - gh * 0.26 + gh * 0.74 - 0.0, gw, uOff);
        uOff += 1000;
      }
    }
    if (isEast) {
      const p = lerp2(e.a, e.c, 0.5);
      opieSign = { c: [p[0] + e.n[0] * 0.04, pad + 0.6 + 2 * 4.05 + 1.5, p[1] + e.n[1] * 0.04], n: e.n };
    }
  }

  // ============================================================ Husky Plaza
  const hz = kit.heightAt(0, 0);
  const gy = (x, z) => kit.heightAt(x, z);
  // brick paver ring with alumni name bricks: mosaic of reds, buffs and tans
  const bricks = ['#9b5a4a', '#a8664f', '#b77a5e', '#c9a27a', '#8a4f44', '#d2b48c', '#a35e4c', '#bf8f6a'];
  const R0 = 3.05, R1 = 6.6, NR = 5, NS = 44;
  for (let r = 0; r < NR; r++) {
    const ra = R0 + (R1 - R0) * r / NR, rb = R0 + (R1 - R0) * (r + 1) / NR;
    for (let s = 0; s < NS; s++) {
      const a0 = s / NS * Math.PI * 2 + r * 0.05, a1 = (s + 1) / NS * Math.PI * 2 + r * 0.05;
      const P = (rr, aa) => { const x = Math.cos(aa) * rr, z = Math.sin(aa) * rr; return [x, gy(x, z) + 0.06, z]; };
      const col = bricks[Math.floor(hash(r, s) * bricks.length)];
      face(b, P(ra, a0), P(rb, a0), P(rb, a1), P(ra, a1), [0, 1, 0], { color: col, noSnow: true });
    }
  }
  // concrete edge band + skirt
  {
    const NS2 = 48;
    for (let s = 0; s < NS2; s++) {
      const a0 = s / NS2 * Math.PI * 2, a1 = (s + 1) / NS2 * Math.PI * 2;
      const P = (rr, aa, dy) => { const x = Math.cos(aa) * rr, z = Math.sin(aa) * rr; return [x, gy(x, z) + dy, z]; };
      face(b, P(R1, a0, 0.06), P(R1 + 0.3, a0, 0.06), P(R1 + 0.3, a1, 0.06), P(R1, a1, 0.06), [0, 1, 0], { color: C.curb, noSnow: true });
      const o0 = P(R1 + 0.3, a0, 0.06), o1 = P(R1 + 0.3, a1, 0.06);
      face(b, [o0[0], o0[1] - 0.4, o0[2]], [o1[0], o1[1] - 0.4, o1[2]], o1, o0, [Math.cos((a0 + a1) / 2), 0, Math.sin((a0 + a1) / 2)], { color: C.curb, noSnow: true });
      // raised curb around the gravel circle
      const ci = P(2.85, a0, 0.16), cj = P(2.85, a1, 0.16), co = P(R0, a0, 0.16), cp = P(R0, a1, 0.16);
      face(b, ci, co, cp, cj, [0, 1, 0], { color: C.curb, noSnow: true });
      face(b, [co[0], co[1] - 0.12, co[2]], [cp[0], cp[1] - 0.12, cp[2]], cp, co, [Math.cos(a0), 0, Math.sin(a0)], { color: C.curb, noSnow: true });
      // gravel bed inside (collects snow)
      face(b, [0, hz + 0.1, 0], P(2.85, a0, 0.1), P(2.85, a1, 0.1), [0, hz + 0.1, 0], [0, 1, 0], { color: C.gravel });
    }
  }
  // 8 bollards on the gravel edge
  for (let i = 0; i < 8; i++) {
    const a = (i + 0.5) / 8 * Math.PI * 2 + 0.2, x = Math.cos(a) * 3.3, z = Math.sin(a) * 3.3, y = gy(x, z) + 0.06;
    b.cylinder({ x, z, y, r: 0.09, h: 0.78, seg: 8, color: C.bollard, noSnow: true });
    b.cylinder({ x, z, y: y + 0.78, r: 0.095, h: 0.08, seg: 8, color: '#ffe2b0', emit: 1, noSnow: true, capTop: false });
    b.cylinder({ x, z, y: y + 0.86, r: 0.1, rTop: 0.03, h: 0.09, seg: 8, color: '#8d9196', noSnow: true });
  }
  // 8 granite benches at the OSM bench nodes
  const benchSpots = (kit.game?.world?.poi?.benches || []).filter(p => Math.hypot(p[0], p[1]) < 9);
  const colliders = [];
  for (const [x, z] of benchSpots) {
    const a = Math.atan2(z, x), t = [-Math.sin(a), Math.cos(a)];   // tangent
    const rot = Math.atan2(-t[1], t[0]);
    const y = gy(x, z);
    b.box({ x, z, y: y - 0.3, w: 2.3, d: 1.1, h: 0.32, rotY: rot, color: C.curb, noSnow: true });   // concrete pad
    for (const s of [-0.7, 0.7]) b.box({ x: x + t[0] * s, z: z + t[1] * s, y: y - 0.2, w: 0.3, d: 0.42, h: 0.62, rotY: rot, color: C.granite });
    b.box({ x, z, y: y + 0.42, w: 2.0, d: 0.55, h: 0.12, rotY: rot, color: C.granite, bottom: true });
    const ring = [[-1, -0.28], [1, -0.28], [1, 0.28], [-1, 0.28]].map(([u, v]) => [x + t[0] * u + Math.cos(a) * v, z + t[1] * u + Math.sin(a) * v]);
    colliders.push({ ring, bottom: y - 1, top: y + 0.54, tag: 'husky-plaza' });
  }

  // ============================================================ the boulder
  const H = [0.8, 0.6];                                   // statue faces ESE (photos: toward Alumni Way / H-STEM side)
  const hl = Math.hypot(H[0], H[1]); H[0] /= hl; H[1] /= hl;
  const yaw = Math.atan2(-H[1], H[0]);
  const rockTop = hz + 1.02;
  {
    const geo = new THREE.IcosahedronGeometry(1, 2);
    const pos = geo.attributes.position;
    const m = new THREE.Matrix4().makeRotationY(yaw);
    const v = new THREE.Vector3();
    const P = [];
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i);
      const nz = 1 + 0.16 * (hash(Math.round(v.x * 50), Math.round(v.y * 50), Math.round(v.z * 50)) - 0.5)
        + 0.14 * Math.sin(v.x * 3.1 + v.z * 2.3) + 0.12 * Math.cos(v.y * 2.7 - v.x * 1.9 + 0.7) * Math.sin(v.z * 2.2 + 1.3);
      let x = v.x * 1.85 * nz, y = v.y * 0.72 * nz + 0.42 + hz, z = v.z * 1.2 * nz;
      if (y > rockTop) y = rockTop - 0.03 * hash(Math.round(x * 20), Math.round(z * 20));
      if (y < hz - 0.25) y = hz - 0.25;
      v.set(x, y, z).applyMatrix4(m);
      P.push([v.x, v.y, v.z]);
    }
    for (let i = 0; i < P.length; i += 3) {
      const h = hash(P[i][0] * 3, P[i][2] * 3, i);
      const col = h < 0.55 ? C.rock : h < 0.8 ? C.rockRust : C.rockLight;
      b.tri(P[i], P[i + 1], P[i + 2], { color: col });
    }
    const ring = [];
    for (let k = 0; k < 8; k++) {
      const a = k / 8 * Math.PI * 2, lx = Math.cos(a) * 1.75, lz = Math.sin(a) * 1.1;
      ring.push([lx * Math.cos(yaw) + lz * Math.sin(yaw), -lx * Math.sin(yaw) + lz * Math.cos(yaw)]);
    }
    colliders.push({ ring, bottom: hz - 1.5, top: rockTop, tag: 'husky' });
  }

  // ============================================================ the Husky (bronze)
  const dog = kit.builder();
  const M = new THREE.Matrix4().makeRotationY(yaw).setPosition(0, rockTop - 0.02, 0);
  const tmp = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3(), tr = new THREE.Vector3();
  const sphere = new THREE.SphereGeometry(1, 12, 8), small = new THREE.SphereGeometry(1, 8, 6);
  const DO = (color) => ({ color, noSnow: true });
  function ell(x, y, z, rx, ry, rz, color, rz_ = 0, ry_ = 0, rx_ = 0, geo = sphere) {
    e.set(rx_, ry_, rz_); q.setFromEuler(e); sc.set(rx, ry, rz); tr.set(x, y, z);
    tmp.compose(tr, q, sc).premultiply(M);
    dog.geometry(geo, DO(color), tmp);
  }
  const up = new THREE.Vector3(0, 1, 0), d3 = new THREE.Vector3();
  function limb(p0, p1, r0, r1, color, segs = 8) {
    d3.set(p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]);
    const L = d3.length(); d3.normalize();
    const g = new THREE.CylinderGeometry(r1, r0, L, segs, 1, false);
    q.setFromUnitVectors(up, d3); sc.set(1, 1, 1);
    tr.set((p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2, (p0[2] + p1[2]) / 2);
    tmp.compose(tr, q, sc).premultiply(M);
    dog.geometry(g, DO(color), tmp);
  }
  // body: deep chest, barrel, rump
  ell(0.5, 1.33, 0, 0.56, 0.5, 0.42, C.bronzeMid);
  ell(-0.05, 1.4, 0, 0.78, 0.35, 0.38, C.bronze);
  ell(-0.63, 1.43, 0, 0.46, 0.37, 0.37, C.bronze);
  // shaggy neck ruff (the sculpture's big mane) and head
  ell(0.8, 1.82, 0, 0.38, 0.56, 0.44, C.bronzeMid, -0.55);
  ell(0.66, 1.55, 0, 0.32, 0.5, 0.38, C.bronzeHi, -0.25);           // chest ruff, worn lighter
  ell(0.93, 2.12, 0, 0.29, 0.29, 0.35, C.bronzeMid, -0.2);            // cheek ruff
  ell(1.05, 2.25, 0, 0.32, 0.27, 0.26, C.bronzeHi);                   // skull
  limb([1.2, 2.19, 0], [1.6, 2.08, 0], 0.16, 0.09, C.bronzeMid);  // muzzle
  limb([1.14, 2.03, 0], [1.5, 1.97, 0], 0.1, 0.055, C.bronzeDark); // lower jaw, mouth slightly open
  ell(1.61, 2.09, 0, 0.055, 0.05, 0.065, C.bronzePolish, 0, 0, 0, small);            // nose, rubbed shiny
  const cone = new THREE.ConeGeometry(1, 1, 4); cone.translate(0, 0.5, 0);
  for (const s of [-1, 1]) {
    ell(0.99, 2.38, 0.15 * s, 0.12, 0.38, 0.085, C.bronzeHi, -0.12, 0, -0.28 * s, cone);   // erect ears
    ell(1.27, 2.3, 0.11 * s, 0.035, 0.025, 0.035, C.bronzeDark, 0, 0, 0, small);                         // eyes
  }
  // front legs
  for (const s of [-1, 1]) {
    ell(0.55, 1.26, 0.23 * s, 0.25, 0.38, 0.15, C.bronzeMid, 0.1);
    limb([0.56, 1.2, 0.21 * s], [0.66, 0.6, 0.19 * s], 0.17, 0.125, C.bronze);
    limb([0.66, 0.62, 0.19 * s], [0.67, 0.07, 0.18 * s], 0.12, 0.095, C.bronze);
    ell(0.75, 0.06, 0.18 * s, 0.16, 0.075, 0.11, C.bronzeHi, 0, 0, 0, small);
  }
  // hind legs (left one set back a little: a calm stride)
  for (const s of [-1, 1]) {
    const dx = s > 0 ? -0.12 : 0.02;
    ell(-0.66 + dx, 1.2, 0.22 * s, 0.33, 0.44, 0.17, C.bronze, 0.3);
    limb([-0.6 + dx, 0.95, 0.21 * s], [-0.93 + dx, 0.42, 0.19 * s], 0.15, 0.1, C.bronze);
    limb([-0.93 + dx, 0.44, 0.19 * s], [-0.86 + dx, 0.06, 0.19 * s], 0.095, 0.08, C.bronze);
    ell(-0.93 + dx, 0.43, 0.19 * s, 0.1, 0.1, 0.1, C.bronze, 0, 0, 0, small);
    ell(-0.79 + dx, 0.06, 0.19 * s, 0.15, 0.07, 0.105, C.bronzeHi, 0, 0, 0, small);
  }
  // bushy tail, hanging low behind the hocks as on the real statue
  {
    const T = [[-1.0, 1.58, 0.02], [-1.2, 1.45, 0.08], [-1.3, 1.15, 0.16], [-1.28, 0.85, 0.22], [-1.18, 0.62, 0.24]];
    const R = [0.12, 0.16, 0.15, 0.12, 0.06];
    for (let i = 0; i < T.length - 1; i++) {
      limb(T[i], T[i + 1], R[i], R[i + 1], C.bronze);
      if (i > 0) ell(T[i][0], T[i][1], T[i][2], R[i], R[i], R[i], C.bronze, 0, 0, 0, small);
    }
  }
  // male anatomy, statue-accurate and small: sheath under the belly, scrotum between the hind legs
  ell(-0.2, 1.0, 0, 0.17, 0.065, 0.065, C.bronze, 0.22, 0, 0, small);
  for (const s of [-1, 1]) ell(-0.92, 1.07, 0.055 * s, 0.07, 0.085, 0.065, C.bronze, 0, 0, 0, small);
  // sculpted fur: per-facet brightness jitter, raised (up-facing) fur worn lighter
  for (let i = 0; i < dog.col.length; i += 9) {
    const k = 0.82 + 0.32 * hash(i * 0.013, dog.pos[i], dog.pos[i + 2]) + 0.22 * Math.max(0, dog.nor[i + 1]);
    for (let j = 0; j < 9; j++) dog.col[i + j] *= k;
  }
  b.append(dog);
  {
    const ring = [[-1.35, -0.42], [1.62, -0.42], [1.62, 0.42], [-1.35, 0.42]].map(([lx, lz]) =>
      [lx * Math.cos(yaw) + lz * Math.sin(yaw), -lx * Math.sin(yaw) + lz * Math.cos(yaw)]);
    colliders.push({ ring, bottom: rockTop - 0.1, top: rockTop + 1.78, tag: 'husky' });
  }

  // ============================================================ plaque pedestal (granite) near the base
  const pDir = [Math.cos(0.35) * H[0] - Math.sin(0.35) * H[1], Math.sin(0.35) * H[0] + Math.cos(0.35) * H[1]];  // a little off the dog's nose line
  const pr = 3.85, pc = [pDir[0] * pr, pDir[1] * pr];
  const pgy = gy(pc[0], pc[1]) + 0.06;
  const nH = pDir, rt = [nH[1], -nH[0]];   // outward normal, reader's right
  const PW = 0.95, PD = 0.5, hf = 0.62, hb = 0.92;
  const L3 = (lx, ly, lz) => [pc[0] + rt[0] * lx + nH[0] * lz, pgy + ly, pc[1] + rt[1] * lx + nH[1] * lz];
  {
    const o = { color: '#8f8b86' };
    const fl = L3(-PW / 2, hf, PD / 2), fr = L3(PW / 2, hf, PD / 2), br = L3(PW / 2, hb, -PD / 2), bl = L3(-PW / 2, hb, -PD / 2);
    const fl0 = L3(-PW / 2, -0.3, PD / 2), fr0 = L3(PW / 2, -0.3, PD / 2), br0 = L3(PW / 2, -0.3, -PD / 2), bl0 = L3(-PW / 2, -0.3, -PD / 2);
    face(b, fl0, fr0, fr, fl, [nH[0], 0, nH[1]], o);
    face(b, br0, bl0, bl, br, [-nH[0], 0, -nH[1]], o);
    face(b, fr0, br0, br, fr, [rt[0], 0, rt[1]], o);
    face(b, bl0, fl0, fl, bl, [-rt[0], 0, -rt[1]], o);
    face(b, fl, fr, br, bl, [0, 1, 0], { ...o, noSnow: true });
    colliders.push({ ring: [L3(-PW / 2, 0, PD / 2), L3(PW / 2, 0, PD / 2), L3(PW / 2, 0, -PD / 2), L3(-PW / 2, 0, -PD / 2)].map(p => [p[0], p[2]]), bottom: pgy - 1, top: pgy + hb, tag: 'husky-plaza' });
  }
  const slope = Math.atan2(hb - hf, PD);
  const plaqueN = [nH[0] * Math.sin(slope), Math.cos(slope), nH[1] * Math.sin(slope)];
  const plaqueUp = [-nH[0] * Math.cos(slope), Math.sin(slope), -nH[1] * Math.cos(slope)];
  const pmid = L3(0, (hf + hb) / 2, 0);
  const plaqueC = [pmid[0] + plaqueN[0] * 0.012, pmid[1] + plaqueN[1] * 0.012, pmid[2] + plaqueN[2] * 0.012];

  const object = new THREE.Group();
  const mesh = kit.mesh(b);
  object.add(mesh);

  // ============================================================ signs (one atlas, one draw call)
  const tex = kit.textTexture(2048, 1024, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    // plaque (0,0)-(1024,512): cast bronze
    const g = c.createLinearGradient(0, 0, 1024, 512);
    g.addColorStop(0, '#6b4a2c'); g.addColorStop(1, '#53381f');
    c.fillStyle = g; c.fillRect(0, 0, 1024, 512);
    c.strokeStyle = '#c9a46a'; c.lineWidth = 10; c.strokeRect(22, 22, 980, 468);
    c.lineWidth = 3; c.strokeRect(40, 40, 944, 432);
    c.fillStyle = '#ecd3a0'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = '700 150px Georgia, "Times New Roman", serif';
    c.fillText('THE HUSKY', 512, 175);
    c.fillRect(312, 268, 400, 4);
    c.font = '400 50px Georgia, "Times New Roman", serif';
    c.fillText('Est. 2014 ·', 512, 330);
    c.font = 'italic 400 50px Georgia, "Times New Roman", serif';
    c.fillText('Anatomically correct. Yes, we checked.', 512, 400);
    // Opie lettering (1024,0)-(2048,256)
    c.fillStyle = '#4f483f';
    c.font = '600 92px Georgia, "Times New Roman", serif';
    c.fillText('JOHN AND RUANNE OPIE', 1536, 80);
    c.fillText('LIBRARY', 1536, 190);
    // Van Pelt band lettering (0,560)-(2048,690)
    c.fillStyle = '#3e352b';
    c.font = '600 104px Georgia, "Times New Roman", serif';
    if ('letterSpacing' in c) c.letterSpacing = '10px';
    c.fillText('VAN PELT AND OPIE LIBRARY', 1024, 628);
  });
  const pos = [], nor = [], uv = [];
  function plane(ctr, right, upv, w, hh, rect) {
    const [x0, y0, x1, y1] = rect;
    const u0 = x0 / 2048, u1 = x1 / 2048, v0 = 1 - y1 / 1024, v1 = 1 - y0 / 1024;
    const n = [right[1] * upv[2] - right[2] * upv[1], right[2] * upv[0] - right[0] * upv[2], right[0] * upv[1] - right[1] * upv[0]];
    const P = (sx, sy) => [ctr[0] + right[0] * sx * w / 2 + upv[0] * sy * hh / 2, ctr[1] + right[1] * sx * w / 2 + upv[1] * sy * hh / 2, ctr[2] + right[2] * sx * w / 2 + upv[2] * sy * hh / 2];
    const quad = [[P(-1, -1), [u0, v0]], [P(1, -1), [u1, v0]], [P(1, 1), [u1, v1]], [P(-1, -1), [u0, v0]], [P(1, 1), [u1, v1]], [P(-1, 1), [u0, v1]]];
    for (const [p, t] of quad) { pos.push(...p); nor.push(...n); uv.push(...t); }
  }
  // plaque
  plane(plaqueC, [rt[0], 0, rt[1]], plaqueUp, 0.82, 0.41, [0, 0, 1024, 512]);
  // Van Pelt band lettering over the entrance
  {
    const a = Q[0], c2 = Q[1], n = outN(a, c2, qs);
    const p = lerp2(a, c2, 0.555), o = 0.66;
    plane([p[0] + n[0] * o, (yBand0 + yBand1) / 2, p[1] + n[1] * o], [n[1], 0, -n[0]], [0, 1, 0], 8.6, 0.54, [0, 566, 2048, 690]);
  }
  if (opieSign) {
    const n = opieSign.n;
    plane(opieSign.c, [n[1], 0, -n[0]], [0, 1, 0], 3.2, 0.8, [1024, 0, 2048, 256]);
  }
  const sg = new THREE.BufferGeometry();
  sg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  sg.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  sg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  const signs = new THREE.Mesh(sg, kit.signMaterial(tex));
  signs.matrixAutoUpdate = false; signs.receiveShadow = true;
  object.add(signs);

  // ============================================================ colliders + spots
  colliders.push({ ring: kit.offsetRing(Q, 0.64), bottom: sink, top: yCor, tag: ID });
  colliders.push({ ring: O, bottom: sink, top: oTop, tag: ID });
  const door = lerp2(G[0], G[1], 0.555), dn = outN(G[0], G[1], gs);
  return {
    object,
    colliders,
    spots: {
      huskyPlaque: plaqueC.map(v => +v.toFixed(2)),
      libraryDoor: [+(door[0] + dn[0] * 3).toFixed(2), pad, +(door[1] + dn[1] * 3).toFixed(2)],
      libraryRoof: [+qc[0].toFixed(2), yCor, +qc[1].toFixed(2)],
    },
  };
}
