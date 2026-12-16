// EERC (Electrical Energy Resources Center, 1976) and H-STEM (Engineering and Health Technologies Complex, 2024).
//
// From photos and imagery:
// - EERC is a ~38 x 37 m red-brown brick tower (8 storeys + blank brick attic) at the SOUTH end of its OSM outline,
//   with a low 3-storey brick annex wrapping its north and west sides (the tower's shadow falls across the annex
//   roof in aerial imagery). The south face has a projecting entrance bay with cantilevered ribbon-window floors and
//   one deep recessed loggia storey over a recessed glass entrance; the north face has a recessed central bay of
//   ribbon windows; the side faces carry thin horizontal slot windows.
// - H-STEM is a 3-storey bar against the east face of Chemical Sciences: a dark warm-brown metal-panel volume over a
//   fully glazed ground floor, pairs of tall narrow slot windows, a two-storey curtain-wall bay at the entrance (gold
//   sign), a glazed south-east corner under an overhanging roof plate, and a set-back penthouse clad in dark solar
//   panels with a white return and a gold logo panel.
// One mesh, one draw call for the whole cluster.

export const meta = { id: 'eerc-hstem', name: 'EERC + H-STEM', replaces: ['627609903', '1206698318'] };

const EERC = '627609903', HSTEM = '1206698318';

const BRICK = '#93533f', BRICK_D = '#7d4434', GLASS = '#34404c', DARK = '#26282c';
const PANEL = '#574842', PANEL_D = '#4a3d38', PV = '#1b2436', WHITE = '#e4e6e8', GOLD = '#ffcd00', METAL = '#8a8d92';

// Local frame: P(a, b) = O + a*E + b*N (metres), E and N unit vectors in x/z.
function frame(O, E, N) {
  return {
    P: (a, b) => [O[0] + a * E[0] + b * N[0], O[1] + a * E[1] + b * N[1]],
    E, N,
  };
}

// One vertical wall quad a->b (world x/z), outward = [nx, nz]. Windows centred along it like GeoBuilder.walls.
function seg(gb, a, b, y0, y1, out, o = {}) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
  if (L < 1e-3) return;
  const vb = o.vBase ?? y0;
  const sp = o.win ? (o.win.spacing ?? 3) : 1;
  const ub = o.win ? Math.max(1, Math.round(L / sp)) * sp : L;
  const u0 = o.u0 ?? 0;
  // normal of quad (p0,p1,p2,...) with p0=a@y0, p1=b@y0, p2=b@y1 is (b-a) x up; check against out
  const dx = b[0] - a[0], dz = b[1] - a[1];
  const nx = -dz, nz = dx; // (b-a) x (0,1,0) = (-dz, 0, dx) ... sign check below
  const front = nx * out[0] + nz * out[1] > 0;
  const p0 = [a[0], y0, a[1]], p1 = [b[0], y0, b[1]], p2 = [b[0], y1, b[1]], p3 = [a[0], y1, a[1]];
  const uv = [[u0, y0 - vb], [u0 + ub, y0 - vb], [u0 + ub, y1 - vb], [u0, y1 - vb]];
  // quad(p0,p1,p2,p3) normal = (p1-p0) x (p2-p0) = (dx,0,dz) x (dx,h,dz) -> (-dz*h, 0, dx*h): equals (nx,nz) for h>0
  if (front) gb.quad(p0, p1, p2, p3, o, uv);
  else gb.quad(p1, p0, p3, p2, o, [uv[1], uv[0], uv[3], uv[2]]);
}

// Box in a local frame: a0..a1 along E, b0..b1 along N, y0..y1.
function lbox(gb, F, a0, a1, b0, b1, y0, y1, o = {}) {
  const ring = [F.P(a0, b0), F.P(a1, b0), F.P(a1, b1), F.P(a0, b1)];
  gb.prism(ring, y0, y1, o);
  return ring;
}

// Wall face on a local-frame line (b fixed or a fixed), offset d outward.
function faceB(gb, F, b, a0, a1, y0, y1, outSign, o, d = 0.03) {
  const out = [F.N[0] * outSign, F.N[1] * outSign];
  seg(gb, F.P(a0, b + outSign * d), F.P(a1, b + outSign * d), y0, y1, out, o);
}
function faceA(gb, F, a, b0, b1, y0, y1, outSign, o, d = 0.03) {
  const out = [F.E[0] * outSign, F.E[1] * outSign];
  seg(gb, F.P(a + outSign * d, b0), F.P(a + outSign * d, b1), y0, y1, out, o);
}

export function build(kit) {
  const { THREE } = kit;
  const gb = kit.builder();
  const colliders = [];
  const spots = {};

  // ------------------------------------------------------------------ EERC
  const be = kit.building(EERC);
  if (be) {
    const pad = be.p, base = be.lo - 1.5;
    // tower frame: origin at the tower's south-west corner, E along the south face, N toward Townsend Dr
    const F = frame([14.6, -16.7], [0.937, 0.348], [0.352, -0.936]);
    const W = 38.5, D = 36.6;            // tower plan
    const TOP = pad + 31.6;              // attic parapet top
    const ROOF = pad + 30.9;
    const G = 4.5, FL = 3.6;             // ground storey, typical storey
    const vFloors = pad + G - FL;        // window rows align with storeys 2..8
    const ANNEX = pad + 12.2;

    // --- low annex wrapping north and west (OSM outline minus the tower)
    const annexRing = [[20.7, -33.6], [-1.6, -41.4], [7.1, -65.8], [15.8, -62.7], [17.8, -68.4], [21.4, -67.2],
      [19.3, -61.5], [32.7, -56.8], [37.3, -72], [63.7, -62.8], [55.1, -40.8], F.P(0, D)];
    // (55.1,-40.8) lies on the tower's north face, F.P(0,D) is the tower's north-west corner, (20.7,-33.6) is on its
    // west face: the annex wraps the tower's north and west sides.
    const annexWin = { floorH: 3.8, w: 2.4, spacing: 3.4, h: 0.45 };
    gb.walls(annexRing, base, ANNEX, { color: BRICK, win: annexWin, vBase: pad });
    // parapet: coping band + roof
    gb.walls(kit.offsetRing(annexRing, 0.12), ANNEX - 0.5, ANNEX + 0.05, { color: BRICK_D });
    gb.cap(kit.offsetRing(annexRing, 0.12), ANNEX + 0.05, { color: '#8d8a84' });
    // long glazed skylight ridge along the west wing (white strip in aerial imagery)
    {
      const A = [-1.6, -41.4], B = [7.1, -65.8];
      const ux = (B[0] - A[0]), uz = (B[1] - A[1]); const L = Math.hypot(ux, uz);
      const u = [ux / L, uz / L], n = [-u[1], u[0]]; // n points east (into the wing)
      const p = (s, t, y) => [A[0] + u[0] * s + n[0] * t, y, A[1] + u[1] * s + n[1] * t];
      const y0 = ANNEX + 0.05, y1 = ANNEX + 1.4, s0 = 3, s1 = L - 3, t0 = 2.5, t1 = 6.5, tm = (t0 + t1) / 2;
      const o = { color: '#9fb0bf', noSnow: false };
      gb.quad(p(s0, t0, y0), p(s1, t0, y0), p(s1, tm, y1), p(s0, tm, y1), o);
      gb.quad(p(s1, t1, y0), p(s0, t1, y0), p(s0, tm, y1), p(s1, tm, y1), o);
      gb.tri(p(s0, t0, y0), p(s0, tm, y1), p(s0, t1, y0), o);
      gb.tri(p(s1, t1, y0), p(s1, tm, y1), p(s1, t0, y0), o);
    }
    // rooftop units on the annex
    lbox(gb, F, 18, 25, 45, 51, ANNEX + 0.05, ANNEX + 2.2, { color: METAL });

    // --- tower: notched ring (south entrance bay handled separately, north recess)
    const towerRing = [F.P(0, 0), F.P(W, 0), F.P(W, D), F.P(25, D), F.P(25, D - 0.8), F.P(13.5, D - 0.8), F.P(13.5, D), F.P(0, D)];
    // south face (b = 0): blank brick either side of the bay, ground-storey glazing
    faceB(gb, F, 0, 0, 11, base, TOP, -1, { color: BRICK }, 0);
    faceB(gb, F, 0, 21.3, W, base, TOP, -1, { color: BRICK }, 0);
    faceB(gb, F, 0, 11, 21.3, base, TOP, -1, { color: BRICK }, 0); // behind the bay / loggia back wall
    // ground storey windows on south face sides
    faceB(gb, F, 0, 2, 9.5, pad, pad + G, -1, { color: BRICK, win: { floorH: G, w: 2.2, spacing: 2.5, h: 0.55 }, vBase: pad });
    faceB(gb, F, 0, 23, 36, pad, pad + G, -1, { color: BRICK, win: { floorH: G, w: 2.2, spacing: 2.6, h: 0.55 }, vBase: pad });
    // east face (a = W) and west face (a = 0): thin horizontal slot windows over the middle, blank ends
    const slot = { floorH: FL, w: 3.0, spacing: 3.0, h: 0.17 };
    for (const [a, s] of [[W, 1], [0, -1]]) {
      faceA(gb, F, a, 0, 6, base, TOP, s, { color: BRICK }, 0);
      faceA(gb, F, a, 6, 30, base, pad + G, s, { color: BRICK, win: { floorH: G, w: 2.0, spacing: 3.0, h: 0.5 }, vBase: pad }, 0);
      faceA(gb, F, a, 6, 30, pad + G, pad + G + 7 * FL, s, { color: BRICK, win: slot, vBase: vFloors }, 0);
      faceA(gb, F, a, 6, 30, pad + G + 7 * FL, TOP, s, { color: BRICK }, 0);
      faceA(gb, F, a, 30, D, base, TOP, s, { color: BRICK }, 0);
    }
    // north face (b = D) with the recessed ribbon-window bay in the middle
    faceB(gb, F, D, 0, 13.5, base, TOP, 1, { color: BRICK }, 0);
    faceB(gb, F, D, 25, W, base, TOP, 1, { color: BRICK }, 0);
    faceA(gb, F, 13.5, D - 0.8, D, base, TOP, 1, { color: BRICK_D }, 0);
    faceA(gb, F, 25, D - 0.8, D, base, TOP, -1, { color: BRICK_D }, 0);
    faceB(gb, F, D - 0.8, 13.5, 25, base, pad + G + 7 * FL, 1, { color: BRICK, win: { floorH: FL, w: 2.9, spacing: 2.9, h: 0.42 }, vBase: vFloors }, 0);
    faceB(gb, F, D - 0.8, 13.5, 25, pad + G + 7 * FL, TOP, 1, { color: BRICK }, 0);
    // attic coping line (slightly darker band) and roof with parapet
    gb.walls(kit.offsetRing(towerRing, 0.05), TOP - 0.45, TOP, { color: BRICK_D });
    const inner = kit.offsetRing(towerRing, -0.45);
    gb.cap(towerRing, TOP, { color: BRICK_D, holes: [inner] });
    gb.walls(inner, ROOF, TOP, { color: BRICK, inward: true });
    gb.cap(inner, ROOF, { color: '#8d8a84' });
    // rooftop mechanical box + antenna/dish (seen in photos from across the canal)
    lbox(gb, F, 16, 26, 14, 22, ROOF, ROOF + 2.8, { color: BRICK_D });
    { const [x, z] = F.P(23, 20); gb.cylinder({ x, z, y: ROOF + 2.8, r: 0.8, rTop: 1.4, h: 0.9, seg: 10, color: '#d8d8d4' }); }
    { const [x, z] = F.P(30, 28); gb.cylinder({ x, z, y: ROOF, r: 0.08, h: 9, seg: 4, color: METAL, capTop: false }); }

    // --- south entrance bay: cantilevered ribbon floors, one recessed loggia storey, recessed glass entrance below
    const bayA0 = 11, bayA1 = 21.3, bayB = -2.5;
    const ribbon = { floorH: FL, w: 2.9, spacing: 2.9, h: 0.44 };
    const bayPart = (y0, y1) => {
      const r = [F.P(bayA0, bayB), F.P(bayA1, bayB), F.P(bayA1, 0), F.P(bayA0, 0)];
      gb.walls(r, y0, y1, { color: BRICK, win: ribbon, vBase: vFloors });
      gb.cap(r, y1, { color: BRICK_D });
      gb.cap(r, y0, { color: BRICK_D, down: true, noSnow: true });
    };
    bayPart(pad + G, pad + G + FL);                          // storey 2
    bayPart(pad + G + 2 * FL, pad + G + 6 * FL);            // storeys 4-7
    // loggia storey 3: dark recess, glazing set back 1.5 m behind the bay line
    faceB(gb, F, -1.0, bayA0 + 0.3, bayA1 - 0.3, pad + G + FL, pad + G + 2 * FL, -1, { color: GLASS, win: { floorH: FL, w: 2.4, spacing: 2.5, h: 0.62 }, vBase: vFloors, noSnow: true }, 0);
    // slab edges of the loggia floor seen as thin bands are already the bay caps; loggia side returns
    for (const [a, s] of [[bayA0, -1], [bayA1, 1]]) faceA(gb, F, a, bayB, 0, pad + G + FL, pad + G + 2 * FL, s, { color: BRICK_D }, 0);
    // entrance: recessed glass under the bay, warm at night
    faceB(gb, F, -0.6, bayA0 + 0.4, bayA1 - 0.4, base, pad + G - 0.2, -1, { color: '#55606a', emit: 0.55, win: { floorH: G, w: 2.3, spacing: 2.5, h: 0.75 }, vBase: pad - 0.3, noSnow: true }, 0);
    for (const [a, s] of [[bayA0, -1], [bayA1, 1]]) faceA(gb, F, a, bayB, 0, base, pad + G, s, { color: BRICK_D }, 0);
    // two piers holding the bay corners
    lbox(gb, F, bayA0, bayA0 + 0.6, bayB, bayB + 0.6, base, pad + G, { color: BRICK_D });
    lbox(gb, F, bayA1 - 0.6, bayA1, bayB, bayB + 0.6, base, pad + G, { color: BRICK_D });
    // entrance lamps
    for (const a of [bayA0 + 2, bayA1 - 2]) { const [x, z] = F.P(a, bayB + 0.3); gb.box({ x, z, y: pad + G - 0.35, w: 0.6, h: 0.12, d: 0.6, color: '#fff2d8', emit: 1, noSnow: true }); }
    // underside of bay over the entrance already capped by bayPart (down)
    // fix the gap between the loggia ceiling and storey 2: the bay's top at storey 2 is capped; fine.

    colliders.push({ ring: towerRing, bottom: base, top: TOP, tag: EERC });
    colliders.push({ ring: [F.P(bayA0, bayB), F.P(bayA1, bayB), F.P(bayA1, 0), F.P(bayA0, 0)], bottom: pad + G, top: pad + G + 6 * FL, tag: EERC });
    colliders.push({ ring: annexRing, bottom: base, top: ANNEX + 0.05, tag: EERC });
    const c = F.P(W / 2, D / 2);
    spots.eercRoof = [c[0], ROOF, c[1]];
    const d = F.P((bayA0 + bayA1) / 2, -4);
    spots.eercDoor = [d[0], pad, d[1]];
  }

  // ------------------------------------------------------------------ H-STEM
  const bh = kit.building(HSTEM);
  if (bh) {
    const pad = bh.p, base = bh.lo - 1.5;
    // frame: origin at the south-east corner, E along the south face (west -> east), N up the east face
    const F = frame([-28.7, -17.9], [0.944, 0.329], [0.347, -0.938]);
    const LEN = 64.9, WID = 28.6;
    // OSM outline with the saw-tooth west side (it fills between Chemical Sciences' piers) straightened to the
    // pier tips: that side is buried in Chem Sci anyway.
    const ring = [F.P(0, 0), F.P(0, LEN), F.P(-27.7, LEN - 0.5), F.P(-WID, 0)];
    const G = 4.4, TOP = pad + 13.4, PAR = pad + 13.9;
    const inset = kit.offsetRing(ring, -0.9);

    // glazed ground floor, recessed under the panel volume
    gb.walls(inset, base, pad + G, { color: GLASS, win: { floorH: G, w: 1.45, spacing: 1.55, h: 0.82 }, vBase: pad - 0.5 });
    // panel volume over it: walls, soffit, roof, parapet
    gb.walls(ring, pad + G, PAR, { color: PANEL });
    gb.cap(ring, pad + G, { color: PANEL_D, down: true, noSnow: true });
    const pin = kit.offsetRing(ring, -0.35);
    gb.cap(ring, PAR, { color: PANEL_D, holes: [pin] });
    gb.walls(pin, TOP, PAR, { color: PANEL_D, inward: true });
    gb.cap(pin, TOP, { color: '#8d8a84' });
    // horizontal panel joints read as faint lines: two darker bands on the east face
    for (const y of [pad + 7.6, pad + 10.6]) faceA(gb, F, 0, 6.2, LEN, y, y + 0.08, 1, { color: PANEL_D }, 0.02);

    // tall slot-window pairs (east face), from the Husky Plaza photo
    const slotO = { color: GLASS, win: { floorH: 1.85, w: 0.78, spacing: 0.9, h: 0.9 }, noSnow: true };
    const slotPair = (b, faceFn) => { for (const o of [-1.05, 1.05]) faceFn(b + o - 0.45, b + o + 0.45); };
    const eastSlot = (b0, b1) => faceA(gb, F, 0, b0, b1, pad + 5.3, pad + 12.6, 1, { ...slotO, vBase: pad + 5.3 - 1.0 }, 0.04);
    for (const b of [12, 20.5, 28.5, 36, 51, 58]) slotPair(b, eastSlot);
    // north end (inferred, no photo): two slot pairs
    const northSlot = (a0, a1) => faceB(gb, F, LEN, a0, a1, pad + 5.3, pad + 12.6, 1, { ...slotO, vBase: pad + 5.3 - 1.0 }, 0.04);
    for (const a of [-8, -19]) slotPair(a, northSlot);

    // two-storey curtain-wall bay at the entrance, slightly proud
    {
      const b0 = 41, b1 = 46.5;
      const r = [F.P(0, b0), F.P(0.35, b0), F.P(0.35, b1), F.P(0, b1)];
      gb.walls(r, pad + G, pad + 13.2, { color: GLASS, win: { floorH: 4.4, w: 1.28, spacing: 1.38, h: 0.9 }, vBase: pad + G - 1.0, noSnow: true });
      gb.cap(r, pad + 13.2, { color: PANEL_D });
      // gold entrance sign band + canopy under it
      lbox(gb, F, 0, 2.0, b0 + 0.5, b1 - 0.5, pad + 3.5, pad + 3.75, { color: GOLD, emit: 0.35 });
      faceA(gb, F, 2.0, b0 + 0.5, b1 - 0.5, pad + 3.5, pad + 3.75, 1, { color: GOLD, emit: 0.6 }, 0.01);
      // lit entrance doors
      faceA(gb, F, -0.9, b0 + 1.2, b1 - 1.2, pad, pad + 3.0, 1, { color: '#6b7680', emit: 0.7, noSnow: true }, 0.05);
      const [x, z] = F.P(4, (b0 + b1) / 2);
      spots.hstemDoor = [x, pad, z];
    }

    // glazed south-east corner: south face glass across most of the width, wrapping 6 m up the east face
    const cw = { color: GLASS, win: { floorH: 4.5, w: 1.4, spacing: 1.5, h: 0.9 }, noSnow: true };
    faceB(gb, F, 0, -WID + 2.0, -0.05, pad + G, pad + 13.0, -1, { ...cw, vBase: pad + G - 1.0 }, 0.04);
    faceA(gb, F, 0, 0.05, 6.0, pad + G, pad + 13.0, 1, { ...cw, vBase: pad + G - 1.0 }, 0.04);
    // corner glass at ground level fills the recess so the corner reads as one glass box
    faceB(gb, F, 0, -6, -0.05, base, pad + G, -1, { ...cw, vBase: pad - 0.5 }, 0.04);
    faceA(gb, F, 0, 0.05, 6.0, base, pad + G, 1, { ...cw, vBase: pad - 0.5 }, 0.04);
    // overhanging roof plate over the glazed corner (the "frame" seen in the photos)
    {
      const r = [F.P(-WID + 1.0, -1.8), F.P(1.6, -1.8), F.P(1.6, 7.0), F.P(0.2, 7.0), F.P(0.2, 0.2), F.P(-WID + 1.0, 0.2)];
      gb.prism(r, pad + 13.0, PAR + 0.15, { color: PANEL });
      gb.cap(r, pad + 13.0, { color: PANEL_D, down: true, noSnow: true });
      // thin corner fins
      lbox(gb, F, -WID + 1.0, -WID + 1.6, -1.8, 0.0, pad + G, pad + 13.0, { color: PANEL });
      lbox(gb, F, 1.0, 1.6, 6.4, 7.0, pad + G, pad + 13.0, { color: PANEL });
    }

    // penthouse: dark solar-panel screen on the east, white returns, gold logo panel
    {
      const a0 = -16, a1 = -2.2, b0 = 19, b1 = 60, y0 = TOP, y1 = TOP + 4.8;
      const pv = { color: PV, noSnow: true }; // solar screen: plain dark navy (a window grid read as grey glass)
      faceA(gb, F, a1, b0, b1, y0, y1, 1, pv, 0);
      faceA(gb, F, a0, b0, b1, y0, y1, -1, { color: WHITE }, 0);
      faceB(gb, F, b0, a0, a1, y0, y1, -1, { color: WHITE }, 0);
      faceB(gb, F, b1, a0, a1, y0, y1, 1, { color: WHITE }, 0);
      gb.cap([F.P(a0, b0), F.P(a1, b0), F.P(a1, b1), F.P(a0, b1)], y1, { color: '#b9bcc0' });
      // logo: gold square with a dark lower band (the "1885" bar); no artwork reproduced
      faceA(gb, F, a1, 22.0, 24.4, y0 + 1.2, y1 - 0.4, 1, { color: GOLD, emit: 0.25 }, 0.06);
      faceA(gb, F, a1, 22.6, 23.8, y0 + 1.45, y0 + 1.75, 1, { color: '#111111' }, 0.08);
      faceA(gb, F, a1, 22.75, 23.65, y0 + 2.2, y0 + 3.5, 1, { color: '#111111' }, 0.08);
      // exhaust stacks behind
      for (const b of [30, 34, 38, 42, 46]) { const [x, z] = F.P(-10, b); gb.cylinder({ x, z, y: y1, r: 0.3, h: 2.4, seg: 6, color: '#c8cacc' }); }
      colliders.push({ ring: [F.P(a0, b0), F.P(a1, b0), F.P(a1, b1), F.P(a0, b1)], bottom: y0, top: y1, tag: HSTEM });
    }

    colliders.push({ ring, bottom: base, top: TOP, tag: HSTEM });
  }

  const mesh = kit.mesh(gb);
  mesh.name = 'eerc-hstem';
  const group = new THREE.Group();
  group.add(mesh);
  return { object: group, colliders, spots };
}
