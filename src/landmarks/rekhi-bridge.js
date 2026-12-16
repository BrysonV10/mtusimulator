// Enclosed skybridge between the Opie wing of the Van Pelt and Opie Library and Kanwal and Ann Rekhi Hall.
//
// Built 2003-05 with Opie and Rekhi as "phase 1 of an enclosed 100-foot pedestrian pathway": a second-storey
// clear-span bridge (no piers) over the campus walk south of Rovano Plaza. The library's 2nd-floor plan marks
// "BRIDGE TO REKHI" at the east end of the Opie wing.
// OSM maps it as way 1308706436 (building=bridge, min_level 1, layer 1): a 30 m x 2.8 m strip, which the bake
// extruded from the ground like any building; this model replaces that block with a raised bridge.
// Look (2024 photo from the walk north of it): light-grey metal frame, a thin light fascia/roof edge, a
// continuous glass wall with regular vertical mullions and a clerestory band, a light spandrel/deck band below,
// and a big gold "TOMORROW NEEDS MICHIGAN TECH" banner on the north face.

export const meta = { id: 'rekhi-bridge', name: 'Rekhi-Library skybridge', replaces: ['1308706436'] };

const OSM = '1308706436';
const LIB = '129970111', REK = '129970114';

const C = {
  frame: '#c3c7ca', fascia: '#dcdedf', spandrel: '#b9bdc0', soffit: '#8e9399', roof: '#a9adb1', gold: '#ffcd00',
};

function sgnRing(r) { let s = 0; for (let i = 0; i < r.length; i++) { const a = r[i], b = r[(i + 1) % r.length]; s += a[0] * b[1] - b[0] * a[1]; } return s; }

// distance t along the ray p + t*d to the nearest crossing with the ring's edges (or null)
function rayHit(ring, p, d) {
  let best = null;
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length];
    const ex = b[0] - a[0], ez = b[1] - a[1];
    const den = d[0] * ez - d[1] * ex;
    if (Math.abs(den) < 1e-9) continue;
    const t = ((a[0] - p[0]) * ez - (a[1] - p[1]) * ex) / den;
    const s = ((a[0] - p[0]) * d[1] - (a[1] - p[1]) * d[0]) / den;
    if (s >= 0 && s <= 1 && t > 0 && (best === null || t < best)) best = t;
  }
  return best;
}

// vertical quad a->c facing n with window uv (u along, v = y - vBase)
function seg(b, a, c, y0, y1, n, o, vBase, u0 = 0) {
  const L = Math.hypot(c[0] - a[0], c[1] - a[1]);
  const p0 = [a[0], y0, a[1]], p1 = [c[0], y0, c[1]], p2 = [c[0], y1, c[1]], p3 = [a[0], y1, a[1]];
  const uv = [[u0, y0 - vBase], [u0 + L, y0 - vBase], [u0 + L, y1 - vBase], [u0, y1 - vBase]];
  // pick winding so the face normal matches n
  const ex = c[0] - a[0], ez = c[1] - a[1];
  const nx = -ez, nz = ex;                       // normal of (p0,p1,p2) winding... check sign against n
  if (nx * n[0] + nz * n[1] > 0) b.quad(p0, p1, p2, p3, o, uv);
  else b.quad(p0, p3, p2, p1, o, [uv[0], uv[3], uv[2], uv[1]]);
}

export function build(kit) {
  const { THREE } = kit;
  const R = kit.footprint(OSM);
  const lib = kit.building(LIB);
  if (!R || R.length < 4 || !lib) return null;

  // ---- plan: centreline of the OSM strip, carried to both building walls and buried 0.3 m into them
  const W = [(R[0][0] + R[3][0]) / 2, (R[0][1] + R[3][1]) / 2];   // library end
  const E = [(R[1][0] + R[2][0]) / 2, (R[1][1] + R[2][1]) / 2];   // Rekhi end
  const L0 = Math.hypot(E[0] - W[0], E[1] - W[1]);
  const d = [(E[0] - W[0]) / L0, (E[1] - W[1]) / L0];
  const s = [-d[1], d[0]];                                        // side axis: along the Opie east face, toward its south end
  // shift 0.25 m toward the south end of the Opie east face so the side wall clears the projecting bay window
  const shift = 0.25;
  const mid = [(W[0] + E[0]) / 2 + s[0] * shift, (W[1] + E[1]) / 2 + s[1] * shift];
  const libF = kit.footprint(LIB), rekF = kit.footprint(REK);
  const tW = libF ? rayHit(libF, mid, [-d[0], -d[1]]) : null;
  const tE = rekF ? rayHit(rekF, mid, d) : null;
  const bury = 0.3;
  const aLen = (tW ?? L0 / 2) + bury, bLen = (tE ?? L0 / 2) + bury;
  const P0 = [mid[0] - d[0] * aLen, mid[1] - d[1] * aLen];       // west end (inside the library wall)
  const P1 = [mid[0] + d[0] * bLen, mid[1] + d[1] * bLen];       // east end (inside Rekhi's wall)
  const span = aLen + bLen;

  // ---- levels: library 2nd floor (Opie floor 1 sits at pad + 4.65), level clear span
  const pad = lib.p;
  const yFloor = pad + 4.6;          // walking surface
  const yUnder = yFloor - 0.75;      // underside of the deck band (~4.5 m clear over the walk)
  const yGlass1 = yFloor + 2.1;      // transom between main glass and clerestory
  const yGlass2 = yFloor + 2.95;     // head of glazing
  const yRoof = yGlass2 + 0.55;      // top of roof fascia
  const hw = 1.6;                    // half width of the glazed body (OSM strip is 2.8 m; frame adds a little)

  const at = (t, off) => [P0[0] + d[0] * t + s[0] * off, P0[1] + d[1] * t + s[1] * off];
  const rect = (t0, t1, h) => [at(t0, -h), at(t1, -h), at(t1, h), at(t0, h)];
  // which side faces north (-z)?
  const sideN = s[1] < 0 ? 1 : -1;  // offset sign of the north face
  const nN = [s[0] * sideN, s[1] * sideN], nS = [-nN[0], -nN[1]];

  const b = kit.builder();

  // deck / spandrel band and its soffit
  const deck = rect(0, span, hw + 0.05);
  b.walls(deck, yUnder, yFloor + 0.15, { color: C.spandrel });
  b.cap(deck, yUnder, { down: true, color: C.soffit, noSnow: true });
  // thin drip line at the bottom edge of the spandrel
  b.walls(rect(0, span, hw + 0.12), yUnder - 0.02, yUnder + 0.14, { color: C.fascia });
  b.cap(rect(0, span, hw + 0.12), yUnder - 0.02, { down: true, color: C.soffit, noSnow: true });

  // glazing: main panes and a clerestory band, mullions on a ~1.5 m module, both long sides
  const nPane = Math.max(4, Math.round(span / 1.5)), sp = span / nPane;
  let u0 = 0;
  for (const side of [1, -1]) {
    const n = [s[0] * side, s[1] * side];
    const a = at(0, hw * side), c = at(span, hw * side);
    const h1 = yGlass1 - (yFloor + 0.15), h2 = yGlass2 - (yGlass1 + 0.08);
    seg(b, a, c, yFloor + 0.15, yGlass1, n, { color: C.frame, win: { floorH: h1, w: sp - 0.12, spacing: sp, h: 0.94 } }, yFloor + 0.15 - h1, u0);
    u0 += 1000;
    seg(b, a, c, yGlass1, yGlass1 + 0.08, n, { color: C.frame }, 0);
    seg(b, a, c, yGlass1 + 0.08, yGlass2, n, { color: C.frame, win: { floorH: h2, w: sp - 0.12, spacing: sp, h: 0.88 } }, yGlass1 + 0.08 - h2, u0);
    u0 += 1000;
    // projecting mullion caps every module (depth reads from an angle)
    for (let k = 1; k < nPane; k++) {
      const p = at(k * sp, (hw + 0.04) * side);
      b.box({ x: p[0], z: p[1], y: yFloor + 0.15, w: 0.08, d: 0.08, h: yGlass2 - yFloor - 0.15, rotY: Math.atan2(-d[1], d[0]), color: C.frame });
    }
  }

  // roof: light fascia with a small overhang, flat snow-covered roof
  const roof = rect(0, span, hw + 0.22);
  b.prism(roof, yGlass2, yRoof, { color: C.fascia, roofColor: C.roof });
  b.cap(roof, yGlass2, { down: true, color: C.soffit, noSnow: true });

  const group = new THREE.Group();
  group.add(kit.mesh(b));

  // ---- the gold banner on the north face
  const bannerL = Math.min(18, span * 0.62), bannerH = 1.75;
  const tex = kit.textTexture(2048, 200, (c, w, h) => {
    c.fillStyle = C.gold; c.fillRect(0, 0, w, h);
    c.fillStyle = '#111111'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = 'bold 54px Arial, Helvetica, sans-serif';
    if ('letterSpacing' in c) c.letterSpacing = '22px';
    c.fillText('TOMORROW NEEDS', w / 2, h * 0.26);
    c.font = 'italic bold 112px Arial Black, Arial, Helvetica, sans-serif';
    if ('letterSpacing' in c) c.letterSpacing = '30px';
    c.fillText('MICHIGAN TECH', w / 2, h * 0.67);
  });
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(bannerL, bannerH), kit.signMaterial(tex, { emissive: 0.12 }));
  const bc = at(span * 0.5, (hw + 0.14) * sideN);
  plane.position.set(bc[0], yFloor + 0.3 + bannerH / 2, bc[1]);
  plane.rotation.y = Math.atan2(nN[0], nN[1]);
  plane.updateMatrix(); plane.matrixAutoUpdate = false;
  plane.castShadow = false; plane.receiveShadow = true;
  group.add(plane);

  // ---- colliders: the deck as a raised prism (walk underneath, stand on the roof). No piers: clear span.
  const colliders = [{ ring: rect(0, span, hw + 0.2), bottom: yUnder, top: yRoof, tag: OSM }];
  const m = at(span / 2, 0);
  return { object: group, colliders, spots: { rekhiBridgeRoof: [+m[0].toFixed(2), +(yRoof + 0.05).toFixed(2), +m[1].toFixed(2)] } };
}
