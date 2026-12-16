// ME-EM: the R. L. Smith Mechanical Engineering-Engineering Mechanics Building (OSM way 129965016).
//
// Michigan Tech's tallest building: a 13-storey, late-1960s brick tower that is almost windowless.
// - The south and east faces are broken into tall brick piers. Between them run narrow, full-height glass
//   slots (OSM traces the 7 slots on the south face as 1 m notches).
// - The north and west faces are plain brick, each with one deep slot. A brick stair/lift shaft
//   (the OSM bumps on the west and east faces) rises above the roofline.
// - The top four floors flare out about 0.75 m over a sloped band, the tower's signature corbel.
// - The northern third of the OSM footprint is a separate two-storey brick wing with a glass entrance.
// The whole landmark is one draw call. Players ride the lift to the roof and jump off, so the roof has a low
// parapet that they can hop over.
export const meta = { id: 'meem', name: 'ME-EM', replaces: ['129965016'] };

const ID = '129965016';
// Local frame: u runs along the south face (about 20 deg off east), v points outward from that face (about south).
const ANG = 19.9 * Math.PI / 180, UX = Math.cos(ANG), UZ = Math.sin(ANG);
const W = (u, v) => [u * UX - v * UZ, u * UZ + v * UX];

// Tower plan at roof level, in u/v metres, fitted to the OSM outline.
const U0 = -150.7, U1 = -119.0, V0 = -28.9, V1 = 6.9;
// Features along each face: c = position along the face, w = width, d = depth (+ notch in, - shaft out), k = kind
const FEAT = {
  N: [{ c: -134.85, w: 1.6, d: 1.0, k: 'glass' }],
  E: [
    { c: -24.5, w: 1.0, d: 0.9, k: 'glass' }, { c: -20.4, w: 1.0, d: 0.9, k: 'glass' }, { c: -16.3, w: 1.0, d: 0.9, k: 'glass' },
    { c: -9.25, w: 3.7, d: -4.2, k: 'brick' },              // stair/lift shaft
    { c: -5.98, w: 2.75, d: 2.2, k: 'glass' },              // deep slot beside it
    { c: -2.35, w: 1.0, d: 0.9, k: 'glass' }, { c: 2.3, w: 1.0, d: 0.9, k: 'glass' },
  ],
  S: [-122.9, -127.4, -131.4, -135.45, -139.65, -143.45, -147.4].map(c => ({ c, w: 1.0, d: 0.9, k: 'glass' })),
  W: [
    { c: -5.43, w: 2.65, d: 2.0, k: 'glass' },
    { c: -8.78, w: 3.85, d: -4.7, k: 'brick' },
  ],
};

// Build the tower ring with every face pushed out by f (the flare). Each point carries the kind of the edge that
// starts there: 'brick' for faces, 'side' for notch cheeks, 'glass' for the slot backs.
function towerRing(f) {
  const sides = [
    { s0: U0 - f, s1: U1 + f, dir: 1, P: (s, k) => [s, V0 - f + k], feats: FEAT.N },   // north, west to east
    { s0: V0 - f, s1: V1 + f, dir: 1, P: (s, k) => [U1 + f - k, s], feats: FEAT.E },   // east, north to south
    { s0: U1 + f, s1: U0 - f, dir: -1, P: (s, k) => [s, V1 + f - k], feats: FEAT.S },  // south, east to west
    { s0: V1 + f, s1: V0 - f, dir: -1, P: (s, k) => [U0 - f + k, s], feats: FEAT.W },  // west, south to north
  ];
  const out = [];
  for (const sd of sides) {
    out.push({ p: sd.P(sd.s0, 0), t: 'brick' });
    const fs = [...sd.feats].sort((a, b) => (a.c - b.c) * sd.dir);
    for (const ft of fs) {
      const sa = ft.c - sd.dir * ft.w / 2, sb = ft.c + sd.dir * ft.w / 2;
      out.push({ p: sd.P(sa, 0), t: 'side' });
      out.push({ p: sd.P(sa, ft.d), t: ft.k });
      out.push({ p: sd.P(sb, ft.d), t: 'side' });
      out.push({ p: sd.P(sb, 0), t: 'brick' });
    }
  }
  return out.map(o => ({ p: W(o.p[0], o.p[1]), t: o.t }));
}

const rectUV = (u0, v0, u1, v1) => [W(u0, v0), W(u1, v0), W(u1, v1), W(u0, v1)];

export function build(kit) {
  const b = kit.building(ID);
  if (!b) return null;
  const P = b.p, B = b.lo - 1.5;
  const FLOOR = 3.75, STOREYS = 13;
  const roofY = P + 50.0;               // 13 storeys + mechanical floor/parapet zone; real height unpublished, from photos
  const yk = roofY - 14.0;              // flare starts (top ~4 floors corbel out)
  const BAND = 1.0, PAR = 0.75;
  const flareF = 0.75;

  const brick = '#90604b', brickDk = '#825542', brickSide = '#875a46', coping = '#c8c0b3', roofC = '#8e9095';
  const glass = kit.PAL.glass, metal = kit.PAL.metal;
  const slotWin = { floorH: FLOOR, w: 0.62, spacing: 1.0, h: 0.8 };
  const deepWin = { floorH: FLOOR, w: 0.7, spacing: 0.95, h: 0.8 };

  const g = kit.builder();
  const lo = towerRing(-flareF), hi = towerRing(0);
  const ccw = ringSignXZ(hi.map(o => o.p)) > 0;

  const styleOf = (t, a, c) => {
    const L = Math.hypot(c[0] - a[0], c[1] - a[1]);
    if (t === 'glass') return { color: glass, win: L > 2 ? deepWin : slotWin, vBase: P };
    if (t === 'side') return { color: brickSide };
    return { color: brick };
  };
  // one wall quad a->c from y0 to y1 with window uv measured from vBase
  const wall = (a, c, y0, y1, o) => {
    const L = Math.hypot(c[0] - a[0], c[1] - a[1]);
    if (L < 1e-3) return;
    let ub = L;
    if (o.win) { const n = Math.max(1, Math.round(L / o.win.spacing)); ub = n * o.win.spacing; }
    const vb = o.vBase ?? y0;
    const p0 = [a[0], y0, a[1]], p1 = [c[0], y0, c[1]], p2 = [c[0], y1, c[1]], p3 = [a[0], y1, a[1]];
    const uv = [[0, y0 - vb], [ub, y0 - vb], [ub, y1 - vb], [0, y1 - vb]];
    if (ccw) g.quad(p0, p3, p2, p1, o, [uv[0], uv[3], uv[2], uv[1]]);
    else g.quad(p0, p1, p2, p3, o, uv);
  };

  // --- tower shaft (below the flare), the sloped corbel band, and the flared top up to the parapet
  for (let i = 0; i < lo.length; i++) {
    const j = (i + 1) % lo.length;
    const st = styleOf(lo[i].t, lo[i].p, lo[j].p);
    wall(lo[i].p, lo[j].p, B, yk, st);
    const sh = styleOf(hi[i].t, hi[i].p, hi[j].p);
    wall(hi[i].p, hi[j].p, yk + BAND, roofY + PAR, sh);
    // band: low ring at yk -> high ring at yk + BAND (faces out and down: no snow)
    const a0 = [lo[i].p[0], yk, lo[i].p[1]], b0 = [lo[j].p[0], yk, lo[j].p[1]];
    const a1 = [hi[i].p[0], yk + BAND, hi[i].p[1]], b1 = [hi[j].p[0], yk + BAND, hi[j].p[1]];
    const bo = { color: lo[i].t === 'glass' ? '#4a4f58' : brickDk, noSnow: true };
    if (ccw) g.quad(a0, a1, b1, b0, bo); else g.quad(a0, b0, b1, a1, bo);
  }

  // --- roof: parapet (outer face is the wall above), inner face, coping, roof deck
  const hiR = hi.map(o => o.p);
  const inner = kit.offsetRing(hiR, -0.3);
  g.walls(inner, roofY, roofY + PAR, { color: brickDk, inward: true });
  g.cap(hiR, roofY + PAR, { color: coping, holes: [inner] });
  g.cap(inner, roofY, { color: roofC });

  // --- the two brick shafts rise one storey above the roof (west one has the lift)
  const shaftW = rectUV(-155.4 - 0.0, -10.7, U0 + 0.3, -6.86);
  const shaftE = rectUV(U1 - 0.3, -11.1, -114.8, -7.4);
  const shaftTop = roofY + 4.6;
  for (const r of [shaftW, shaftE]) {
    g.prism(r, roofY, shaftTop, { color: brick });
    g.prism(kit.offsetRing(r, 0.12), shaftTop, shaftTop + 0.35, { color: coping });
  }
  // a lit lift lobby door facing the roof on the west shaft
  {
    const d0 = W(U0 + 0.31, -9.6), d1 = W(U0 + 0.31, -7.9);
    g.quad([d0[0], roofY, d0[1]], [d1[0], roofY, d1[1]], [d1[0], roofY + 2.3, d1[1]], [d0[0], roofY + 2.3, d0[1]], { color: '#a08a6a', emit: 0.9, noSnow: true });
    const c0 = W(U0 + 0.3, -10.0), c1 = W(U0 + 1.6, -10.0), c2 = W(U0 + 1.6, -7.5), c3 = W(U0 + 0.3, -7.5);
    g.prism([c0, c1, c2, c3], roofY + 2.6, roofY + 2.8, { color: coping, bottom: true });
  }

  // --- mechanical penthouse (east half of the roof, as on the satellite view) + equipment + mast
  const phR = rectUV(-132.0, -17.0, -120.0, -7.8);
  const phTop = roofY + 4.2;
  g.walls(phR, roofY, roofY + 2.6, { color: brickDk });
  g.walls(kit.offsetRing(phR, 0.02), roofY + 2.6, phTop, { color: '#55585d', win: { floorH: 1.6, w: 2.6, spacing: 3.0, h: 0.6 }, vBase: roofY + 2.6 });
  g.cap(phR, phTop, { color: '#6d7075' });
  const units = [[-141, -20, 3.2, 2.2, 1.6], [-141, -24.5, 3.2, 2.2, 1.6], [-126, -23, 4.0, 3.0, 2.0], [-138, 1.5, 2.4, 1.8, 1.2]];
  for (const [u, v, w, d, h] of units) g.prism(rectUV(u - w / 2, v - d / 2, u + w / 2, v + d / 2), roofY, roofY + h, { color: metal });
  for (const [u, v] of [[-128, -12.4], [-124, -12.4]]) { const p = W(u, v); g.cylinder({ x: p[0], z: p[1], y: phTop, r: 0.45, h: 1.6, seg: 8, color: '#b9bcc0' }); }
  { const p = W(-127, -10); g.box({ x: p[0], z: p[1], y: phTop, w: 0.35, d: 0.35, h: 9, rotY: -ANG, color: '#6f7277' }); }

  // --- ground floor: south entrance (towards the MUB and Husky Plaza) with a canopy
  const vs = V1 - flareF;                 // south wall line below the flare
  {
    const a = W(-134.75, vs + 0.03), c = W(-132.05, vs + 0.03);
    // glass doors (wall is ccw-agnostic: build facing +v explicitly)
    quadFacing(g, a, c, P, P + 3.0, W(0, 1), { color: '#a08a6a', emit: 0.9, noSnow: true });
    const ca = rectUV(-138.2, vs, -128.6, vs + 3.2);
    g.prism(ca, P + 3.3, P + 3.7, { color: coping });
    g.cap(ca, P + 3.3, { color: '#fff1d6', emit: 0.55, noSnow: true, down: true });
    for (const u of [-137.8, -129.0]) { const p = W(u, vs + 2.9); g.box({ x: p[0], z: p[1], y: P - 0.5, w: 0.3, d: 0.3, h: 3.85, rotY: -ANG, color: '#5c5f64' }); }
    // concrete landing
    g.prism(rectUV(-138.6, vs - 0.2, -128.2, vs + 3.6), Math.min(P, kit.heightAt(...W(-133.4, vs + 3.6))) - 0.6, P + 0.12, { color: '#a9aaa8' });
  }

  // --- north wing: two storeys of brick on the northern third of the footprint, glass entrance on its west side
  const wingTop = P + 8.0;
  const wing = [W(-150.6, -28.0), W(-150.6, -48.6), W(-129.0, -48.6), W(-129.0, -44.9), W(-117.0, -44.9), W(-117.0, -28.0)];
  g.walls(wing, B, wingTop, { color: brickDk });
  g.walls(kit.offsetRing(wing, 0.06), wingTop - 0.9, wingTop + 0.45, { color: '#94654f' });   // slightly proud fascia course
  const wingIn = kit.offsetRing(wing, -0.3);
  g.walls(wingIn, wingTop, wingTop + 0.45, { color: brickDk, inward: true });
  g.cap(kit.offsetRing(wing, 0.06), wingTop + 0.45, { color: coping, holes: [wingIn] });
  g.cap(wingIn, wingTop, { color: roofC });
  {
    // recessed glass entrance bay on the west face, near the tower
    const bay = rectUV(-151.3, -35.0, -150.55, -30.4);
    const a = W(-150.62, -35.0), c = W(-150.62, -30.4);
    quadFacing(g, c, a, P, P + 3.4, W(-1, 0), { color: '#a08a6a', emit: 0.8, noSnow: true });
    quadFacing(g, c, a, P + 3.4, P + 6.6, W(-1, 0), { color: glass, win: { floorH: 3.2, w: 1.3, spacing: 1.55, h: 0.7 }, vBase: P + 3.4, noSnow: true });
    g.prism(bay, P + 6.6, P + 7.1, { color: '#4d5056', bottom: true });
    // a dark strip window high on the north face
    const n0 = W(-146, -48.63), n1 = W(-133, -48.63);
    quadFacing(g, n0, n1, P + 5.0, P + 6.2, W(0, -1), { color: glass, win: { floorH: 3.0, w: 1.6, spacing: 2.2, h: 0.4 }, vBase: P + 4.4 });
  }

  const object = new kit.THREE.Group();
  object.add(kit.mesh(g));

  // --- colliders
  const colliders = [];
  const loR = lo.map(o => o.p);
  colliders.push({ ring: loR, bottom: B, top: roofY, tag: ID });
  colliders.push({ ring: hiR, bottom: yk, top: roofY, tag: ID });
  for (let i = 0; i < hiR.length; i++) {        // parapet strips, low enough to hop over
    const j = (i + 1) % hiR.length;
    if (Math.hypot(hiR[j][0] - hiR[i][0], hiR[j][1] - hiR[i][1]) < 0.05) continue;
    colliders.push({ ring: [hiR[i], hiR[j], inner[j], inner[i]], bottom: roofY, top: roofY + PAR, tag: ID });
  }
  colliders.push({ ring: shaftW, bottom: roofY - 1, top: shaftTop + 0.35, tag: ID });
  colliders.push({ ring: shaftE, bottom: roofY - 1, top: shaftTop + 0.35, tag: ID });
  colliders.push({ ring: phR, bottom: roofY - 1, top: phTop, tag: ID });
  colliders.push({ ring: wing, bottom: B, top: wingTop, tag: ID });

  const door = W(-133.4, vs + 2.0);
  const roofSpot = W(-145.5, -3.0);
  const spots = {
    meemDoor: [door[0], kit.heightAt(door[0], door[1]), door[1]],
    meemRoof: [roofSpot[0], roofY, roofSpot[1]],
  };
  return { object, colliders, spots };
}

// Quad a->c from y0 to y1 whose normal faces the horizontal direction n ([nx, nz]).
function quadFacing(g, a, c, y0, y1, n, o) {
  const p0 = [a[0], y0, a[1]], p1 = [c[0], y0, c[1]], p2 = [c[0], y1, c[1]], p3 = [a[0], y1, a[1]];
  const L = Math.hypot(c[0] - a[0], c[1] - a[1]);
  const uv = [[0, y0 - (o.vBase ?? y0)], [L, y0 - (o.vBase ?? y0)], [L, y1 - (o.vBase ?? y0)], [0, y1 - (o.vBase ?? y0)]];
  // normal of (p0,p1,p2) = (p1-p0) x (p2-p0); horizontal part ~ (dz, -dx) * (y1-y0)
  const dx = c[0] - a[0], dz = c[1] - a[1];
  const nx = -dz, nz = dx;
  if (nx * n[0] + nz * n[1] >= 0) g.quad(p0, p1, p2, p3, o, uv);
  else g.quad(p1, p0, p3, p2, o, [uv[1], uv[0], uv[3], uv[2]]);
}

function ringSignXZ(r) {
  let s = 0;
  for (let i = 0; i < r.length; i++) { const a = r[i], b = r[(i + 1) % r.length]; s += a[0] * b[1] - b[0] * a[1]; }
  return s;
}
