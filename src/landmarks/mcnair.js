// McNair Hall (Tarapata-MacMahon Associates, 1965-68): West McNair (Phase I, three storeys around an open
// courtyard), the two-storey food-service block and the East McNair high-rise (Phase II), all one merged mesh.
//
// References viewed: Commons "McNair_Hall.jpg" (2012, from Townsend: long ribbon-window bars over a glazed,
// pier-lined ground floor, the glassy dining block on the left); Michigan Tech CCA page (Schlager 2006 photos:
// north facades of West McNair, East McNair and the food-service block with the causeway to West McNair, plus the
// text: three-storey Phase I, two-storey food service, six-storey Phase II); mtu.edu housing banner 2021 (West
// McNair's east face: buff brick, concrete-framed ribbon windows, concrete fascia, recessed ground floor with brick
// panels and a covered undercroft entrance with a column and a door at the back); mtu.edu admissions banner (East
// McNair's north face: plain brick stair-tower end, concrete sill ledges, a punched-window floor over a glazed base
// band); Esri orthophoto (plan only: courtyard with one deciduous tree in the west half, a pale paved square with a
// darker central square in the north-middle, stair bays on the north and south courtyard walls, causeway position).
// Courtyard shape: OSM relation 1753306 inner way 130071201. Through-passage from the undercroft to the courtyard
// is inferred (no photo of the courtyard side).

export const meta = { id: 'mcnair', name: 'McNair Hall', replaces: ['r1753306', '129969079'] };

const WMC = 'r1753306', EMC = '129969079';

// ------------------------------------------------------------------------------------------------ 2D helpers
const sgnArea = (r) => { let s = 0; for (let i = 0; i < r.length; i++) { const a = r[i], b = r[(i + 1) % r.length]; s += a[0] * b[1] - b[0] * a[1]; } return s; };
const centroid = (r) => [r.reduce((s, p) => s + p[0], 0) / r.length, r.reduce((s, p) => s + p[1], 0) / r.length];
function pointIn(r, x, z) {
  let c = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const [ax, az] = r[i], [bx, bz] = r[j];
    if ((az > z) !== (bz > z) && x < (bx - ax) * (z - az) / (bz - az) + ax) c = !c;
  }
  return c;
}
function segDist(p, a, b) {
  const dx = b[0] - a[0], dz = b[1] - a[1], L2 = dx * dx + dz * dz || 1e-9;
  const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / L2));
  return Math.hypot(p[0] - a[0] - dx * t, p[1] - a[1] - dz * t);
}
function clipHalf(poly, P, n) {
  const out = [], d = (p) => (p[0] - P[0]) * n[0] + (p[1] - P[1]) * n[1];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length], da = d(a), db = d(b);
    if (da >= 0) out.push(a);
    if ((da >= 0) !== (db >= 0)) { const t = da / (da - db); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
  }
  return out;
}
function clean(poly) {
  const o = [];
  for (const p of poly) { const q = o[o.length - 1]; if (!q || Math.hypot(p[0] - q[0], p[1] - q[1]) > 0.05) o.push(p); }
  while (o.length > 2 && Math.hypot(o[0][0] - o[o.length - 1][0], o[0][1] - o[o.length - 1][1]) < 0.05) o.pop();
  return o;
}
// local frame: origin o, unit axis u; t along u, s along v = (-u.z, u.x)
function frame(o, u) {
  const L = Math.hypot(u[0], u[1]); const ux = u[0] / L, uz = u[1] / L, vx = -uz, vz = ux;
  return {
    u: [ux, uz], v: [vx, vz], rotY: -Math.atan2(uz, ux),
    P: (t, s) => [o[0] + ux * t + vx * s, o[1] + uz * t + vz * s],
    cell(t0, t1, s0, s1) {
      const h = [];
      if (t0 != null) h.push([this.P(t0, 0), [ux, uz]]);
      if (t1 != null) h.push([this.P(t1, 0), [-ux, -uz]]);
      if (s0 != null) h.push([this.P(0, s0), [vx, vz]]);
      if (s1 != null) h.push([this.P(0, s1), [-vx, -vz]]);
      return h;
    },
  };
}
// window style for a band y0..y1 holding one row of panes glassH tall, centred (keeps the shader's 0.9 m floor)
function winBand(y0, y1, glassH, w, spacing) {
  const fh = y1 - y0, k = Math.max(0, Math.ceil((0.9 + glassH / 2) / fh - 0.54));
  return { win: { floorH: fh, w, spacing, h: glassH / fh }, vBase: (y0 + y1) / 2 - (k + 0.54) * fh };
}
function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// ------------------------------------------------------------------------------------------------ build
export function build(kit) {
  const { THREE } = kit;
  const H = (x, z) => kit.heightAt(x, z);
  const group = new THREE.Group();
  const colliders = [];
  const spots = {};
  const gb = kit.builder();

  const edgeMin = (a, b) => {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(L / 2.5));
    let m = Infinity;
    for (let k = 0; k <= n; k++) { const t = k / n; m = Math.min(m, H(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)); }
    return m;
  };
  const baseOf = (r, depth = 1.5) => r.map((p, i) => Math.min(edgeMin(r[(i - 1 + r.length) % r.length], p), edgeMin(p, r[(i + 1) % r.length])) - depth);
  const maxGroundIn = (r) => {
    let mnx = Infinity, mxx = -Infinity, mnz = Infinity, mxz = -Infinity, m = -Infinity;
    for (const [x, z] of r) { mnx = Math.min(mnx, x); mxx = Math.max(mxx, x); mnz = Math.min(mnz, z); mxz = Math.max(mxz, z); m = Math.max(m, H(x, z)); }
    for (let x = mnx; x <= mxx; x += 2) for (let z = mnz; z <= mxz; z += 2) if (pointIn(r, x, z)) m = Math.max(m, H(x, z));
    return m;
  };
  // wall quad A->B (2D) facing its left normal (-dz, dx); bottoms ya/yb, tops ta/tb
  function face(A, B, ya, yb, ta, tb, o, u0 = 0) {
    const L = Math.hypot(B[0] - A[0], B[1] - A[1]);
    if (L < 1e-3 || (ta <= ya + 1e-3 && tb <= yb + 1e-3)) return;
    const sp = o.win ? (o.win.spacing ?? 3) : 1;
    const ub = o.win ? Math.max(1, Math.round(L / sp)) * sp : L;
    const vb = o.vBase ?? Math.min(ya, yb);
    gb.quad([A[0], ya, A[1]], [B[0], yb, B[1]], [B[0], tb, B[1]], [A[0], ta, A[1]], o,
      [[u0, ya - vb], [u0 + ub, yb - vb], [u0 + ub, tb - vb], [u0, ta - vb]]);
  }
  // horizontal quad from 4 corners (any winding), up or down
  function flat(pts, y, o, down = false) {
    const [a, b, c, d] = pts.map(p => [p[0], Array.isArray(y) ? 0 : y, p[1]]);
    if (Array.isArray(y)) { a[1] = y[0]; b[1] = y[1]; c[1] = y[2]; d[1] = y[3]; }
    const ux = b[0] - a[0], uz = b[2] - a[2], vx = c[0] - a[0], vz = c[2] - a[2];
    const up = uz * vx - ux * vz > 0;
    if (up !== down) gb.quad(a, b, c, d, o); else gb.quad(a, d, c, b, o);
  }
  // one-sided proud strip along A->B (left normal outward), depth d, y0..y1, with top (and optional bottom)
  function strip(A, B, n, d, y0, y1, o, bottom = false) {
    const A2 = [A[0] + n[0] * d, A[1] + n[1] * d], B2 = [B[0] + n[0] * d, B[1] + n[1] * d];
    face(A2, B2, y0, y0, y1, y1, o);
    flat([A, B, B2, A2], y1, o);
    if (bottom) flat([A, B, B2, A2], y0, { ...o, noSnow: true }, true);
    // end caps
    face(A, A2, y0, y0, y1, y1, o); face(B2, B, y0, y0, y1, y1, o);
  }
  const leftN = (A, B) => { const L = Math.hypot(B[0] - A[0], B[1] - A[1]); return [-(B[1] - A[1]) / L, (B[0] - A[0]) / L]; };
  const lerp2 = (A, B, f) => [A[0] + (B[0] - A[0]) * f, A[1] + (B[1] - A[1]) * f];

  // a small bare deciduous tree (the courtyard maple seen in the orthophoto)
  function bareTree(x, z, scale, seed) {
    const rnd = mulberry(seed), y = H(x, z) - 0.2;
    const branch = (px, py, pz, dx, dy, dz, r, depth) => {
      const L = Math.hypot(dx, dy, dz);
      const cyl = new THREE.CylinderGeometry(r * 0.62, r, L, 5, 1, true); cyl.translate(0, L / 2, 0);
      const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(dx, dy, dz).normalize());
      gb.geometry(cyl, { color: '#5e524a' }, new THREE.Matrix4().compose(new THREE.Vector3(px, py, pz), q, new THREE.Vector3(1, 1, 1)));
      if (depth > 0) {
        const n = depth > 1 ? 3 : 2;
        for (let i = 0; i < n; i++) {
          const a = rnd() * Math.PI * 2, spread = 0.55 + rnd() * 0.35, len = L * (0.62 + rnd() * 0.15);
          branch(px + dx, py + dy, pz + dz, Math.cos(a) * spread * len, len * (0.75 + rnd() * 0.2), Math.sin(a) * spread * len, r * 0.6, depth - 1);
        }
      }
    };
    branch(x, y, z, 0, 3.6 * scale, 0, 0.3 * scale, 3);
    colliders.push({ ring: [[x - 0.35, z - 0.35], [x + 0.35, z - 0.35], [x + 0.35, z + 0.35], [x - 0.35, z + 0.35]], bottom: y - 1, top: y + 6, tag: WMC });
  }

  // ================================================================================================ WEST McNAIR
  // Square ring of three storeys around an open courtyard: a recessed, glazed ground floor with brick panels behind
  // concrete piers under a deep concrete fascia, then two floors of buff brick with concrete-framed ribbon windows and
  // a concrete coping. The site falls ~7 m from the south wing to Townsend, so walls sink to the ground on every edge.
  if (kit.footprint(WMC)) {
    const F = frame([438.1, 281.0], [0.96105, 0.27639]);
    const P = F.P;
    const T = 55.3, S = 43.45;                       // outer rectangle (OSM outer way, measured in this frame)
    const FF0 = 4.4, YC = 7.6, FF1 = 8.4, FL = 3.0, R = FF1 + 2 * FL, PAR = 0.45;
    const BRICK = '#b27c5a', BRICK_D = '#8f6047', CONC = '#c9c1b4', CONC_D = '#aaa398', COPE = '#ddd7cc', ROOF = '#8b8d90';
    const ribbonOf = (k) => winBand(FF1 + k * FL + 0.95, FF1 + k * FL + 2.3, 1.2, 2.75, 3.05);
    const GROUND_IN = winBand(FF0 + 0.9, YC - 0.3, 2.0, 2.3, 3.05);   // courtyard ground floor
    const GROUND_REC = winBand(FF0, YC, 2.6, 2.7, 3.05);               // recessed ground floor behind the piers

    // brick, ribbon, brick ... up to the coping, from y = from (the fascia top) on any wall A->B
    const upper = (A, B, u0, plain = false) => {
      face(A, B, YC, YC, FF1 + 0.1, FF1 + 0.1, { color: CONC }, u0);            // ground-floor fascia
      for (let k = 0; k < 2; k++) {
        const f = FF1 + k * FL;
        if (plain) { face(A, B, Math.max(f, FF1 + 0.1), Math.max(f, FF1 + 0.1), k === 1 ? R - 0.15 : f + FL, k === 1 ? R - 0.15 : f + FL, { color: BRICK }, u0); continue; }
        face(A, B, Math.max(f, FF1 + 0.1), Math.max(f, FF1 + 0.1), f + 0.95, f + 0.95, { color: BRICK }, u0);
        face(A, B, f + 0.95, f + 0.95, f + 2.3, f + 2.3, { color: CONC, ...ribbonOf(k) }, u0);
        face(A, B, f + 2.3, f + 2.3, k === 1 ? R - 0.15 : f + FL, k === 1 ? R - 0.15 : f + FL, { color: BRICK }, u0);
      }
      face(A, B, R - 0.15, R - 0.15, R + PAR, R + PAR, { color: CONC }, u0);   // concrete coping band
      // concrete sill ledges under each ribbon (proud, they cast the shadow lines seen in the photos)
      if (!plain) { const n = leftN(A, B); for (let k = 0; k < 2; k++) strip(A, B, n, 0.14, FF1 + k * FL + 0.83, FF1 + k * FL + 0.95, { color: COPE }, true); }
    };

    // ---- outer walls (left normal = outward): N, W, S, E
    const outerTS = [[T, 0], [0, 0], [0, S], [T, S]];
    const UND = [21, 30];      // undercroft on the east face (s range), passage s 24..28 through to the courtyard
    const PAS = [24, 28], UT = 50.8;
    for (let i = 0; i < 4; i++) {
      const a = outerTS[i], b = outerTS[(i + 1) % 4];
      const A = P(...a), B = P(...b), L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      // pieces along the edge (east edge loses the undercroft at ground level)
      const isE = i === 3;
      const pieces = isE ? [[0, S - UND[1]], [S - UND[1], S - UND[0], true], [S - UND[0], S]] : [[0, L]];
      // recess line, 1.0 m in
      const inset = (p) => [p[0] + (p[0] === 0 ? 1 : p[0] === T ? -1 : 0), p[1] + (p[1] === 0 ? 1 : p[1] === S ? -1 : 0)];
      const ra = inset(a), rb = inset(b);
      for (const [d0, d1, open] of pieces) {
        const f0 = d0 / L, f1 = d1 / L;
        const A0 = lerp2(A, B, f0), B0 = lerp2(A, B, f1);
        const RA = P(...lerp2(ra, rb, f0)), RB = P(...lerp2(ra, rb, f1));
        if (open) continue;
        const ba = edgeMin(A0, B0) - 1.5;
        face(A0, B0, ba, ba, FF0, FF0, { color: CONC_D }, i * 1000);                                     // base wall
        face(RA, RB, FF0 - 0.2, FF0 - 0.2, YC, YC, { color: BRICK_D, ...GROUND_REC }, i * 1000 + 300);    // glazed ground floor
        flat([A0, B0, RB, RA], FF0, { color: CONC_D });                                                   // ledge
        flat([A0, B0, RB, RA], YC, { color: CONC, noSnow: true }, true);                                  // soffit
        // concrete piers every ~6.1 m at the face
        const n = leftN(A, B), Lp = d1 - d0, np = Math.max(1, Math.round(Lp / 6.1));
        for (let k = 1; k < np; k++) {
          const c = lerp2(A0, B0, k / np), cc = [c[0] - n[0] * 0.3, c[1] - n[1] * 0.3];
          gb.box({ x: cc[0], z: cc[1], y: FF0, w: 0.5, d: 0.5, h: YC - FF0, rotY: F.rotY, color: CONC, cap: false });
        }
      }
      upper(A, B, i * 1000);
    }
    // close the recess at the four corners is implicit (the recess lines meet); undercroft + passage walls
    {
      const g = (t, s) => H(...P(t, s)) - 1.2;
      const W = (a, b, o) => face(P(...a), P(...b), g(...a), g(...b), YC, YC, o);
      const lobby = { color: BRICK_D, ...winBand(FF0, YC, 2.4, 2.4, 2.6) };
      W([UT, UND[0]], [T, UND[0]], { color: CONC });                 // undercroft north side (faces +s)
      W([T, UND[1]], [UT, UND[1]], { color: CONC });                 // undercroft south side (faces -s)
      W([UT, PAS[0]], [UT, UND[0]], lobby);                         // back wall, north of the passage (faces +t)
      W([UT, UND[1]], [UT, PAS[1]], lobby);                         // back wall, south of the passage
      W([42, PAS[0]], [UT, PAS[0]], lobby);                         // passage north wall (glazed lobby)
      W([UT, PAS[1]], [42, PAS[1]], lobby);                         // passage south wall
      flat([P(UT, UND[0]), P(T, UND[0]), P(T, UND[1]), P(UT, UND[1])], YC, { color: CONC, noSnow: true }, true);
      flat([P(42, PAS[0]), P(UT, PAS[0]), P(UT, PAS[1]), P(42, PAS[1])], YC, { color: CONC, noSnow: true }, true);
      // ceiling lights down the passage, lit glass doors at the courtyard end
      for (let t = 44; t < T - 1; t += 3.2) flat([P(t, 25.6), P(t + 1.2, 25.6), P(t + 1.2, 26.4), P(t, 26.4)], YC - 0.02, { color: '#ffe2b0', emit: 1, noSnow: true }, true);
      // column in the undercroft mouth (housing banner)
      const c = P(T - 0.5, 22.5);
      gb.box({ x: c[0], z: c[1], y: g(T - 0.5, 22.5), w: 0.6, d: 0.6, h: YC - g(T - 0.5, 22.5), rotY: F.rotY, color: CONC, cap: false });
      colliders.push({ ring: [P(T - 0.8, 22.2), P(T - 0.2, 22.2), P(T - 0.2, 22.8), P(T - 0.8, 22.8)], bottom: -10, top: YC, tag: WMC });
      const dp = P(T + 2.5, 26); spots.mcnairPassageDoor = [dp[0], H(dp[0], dp[1]), dp[1]];
    }

    // ---- courtyard walls (left normal = into the courtyard). OSM inner ring, with the stair bays on N and S.
    const innerTS = [[12.5, 12], [25.4, 12], [25.4, 13], [31.4, 13], [31.4, 12], [42, 12], [42, 30.7], [28.9, 30.7], [28.9, 29.55], [22.8, 29.55], [22.8, 30.7], [12.5, 30.7]];
    for (let i = 0; i < innerTS.length; i++) {
      const a = innerTS[i], b = innerTS[(i + 1) % innerTS.length];
      const A = P(...a), B = P(...b), L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const bay = (i === 2 || i === 8);                      // stair-bay fronts: plain brick + a tall glazing strip
      const pieces = (a[0] === 42 && b[0] === 42) ? [[0, PAS[0] - 12], [PAS[1] - 12, L]] : [[0, L]];
      for (const [d0, d1] of pieces) {
        const A0 = lerp2(A, B, d0 / L), B0 = lerp2(A, B, d1 / L);
        const ba = edgeMin(A0, B0) - 1.5;
        face(A0, B0, ba, ba, YC, YC, bay || L < 2 ? { color: BRICK } : { color: BRICK, ...GROUND_IN }, 5000 + i * 1000);
      }
      upper(A, B, 5000 + i * 1000, bay || L < 2);
      if (bay) {
        // tall stair glazing + a lit glass door with a flat canopy at the courtyard grade
        const n = leftN(A, B), m0 = lerp2(A, B, 0.5 - 1.1 / L), m1 = lerp2(A, B, 0.5 + 1.1 / L), gy = H(...lerp2(A, B, 0.5));
        const s0 = [m0[0] + n[0] * 0.02, m0[1] + n[1] * 0.02], s1 = [m1[0] + n[0] * 0.02, m1[1] + n[1] * 0.02];
        face(s0, s1, gy + 3.4, gy + 3.4, R - 0.6, R - 0.6, { color: '#2a3038', noSnow: true, ...winBand(gy + 3.4, R - 0.6, (R - gy - 4.0) * 0.96, 1.9, 2.2) });
        face(s0, s1, gy - 0.3, gy - 0.3, gy + 2.4, gy + 2.4, { color: '#2a3038', noSnow: true, ...winBand(gy - 0.3, gy + 2.4, 2.2, 1.9, 2.2) });
        const c0 = lerp2(A, B, 0.5 - 1.8 / L), c1 = lerp2(A, B, 0.5 + 1.8 / L);
        strip(c0, c1, n, 1.6, gy + 2.6, gy + 2.85, { color: COPE }, true);
        const l0 = [c0[0] + n[0] * 0.3, c0[1] + n[1] * 0.3], l1 = [c1[0] + n[0] * 0.3, c1[1] + n[1] * 0.3];
        flat([l0, l1, [l1[0] + n[0] * 1.0, l1[1] + n[1] * 1.0], [l0[0] + n[0] * 1.0, l0[1] + n[1] * 1.0]], gy + 2.58, { color: '#ffe2b0', emit: 1, noSnow: true }, true);
      }
    }

    // ---- roof, parapets, coping
    const outerW = outerTS.map(p => P(...p)), innerW = innerTS.map(p => P(...p));
    const outerIn = kit.offsetRing(outerW, -0.3), innerOut = kit.offsetRing(innerW, 0.3);
    gb.walls(outerIn, R, R + PAR, { color: CONC, inward: true, noSnow: true });
    gb.walls(innerOut, R, R + PAR, { color: CONC, noSnow: true });
    gb.cap(outerW, R + PAR, { color: COPE, holes: [outerIn] });
    gb.cap(innerOut, R + PAR, { color: COPE, holes: [innerW] });
    gb.cap(outerIn, R, { color: ROOF, holes: [innerOut] });
    // rooftop: two small mechanical boxes and roof hatches (orthophoto)
    for (const [t, s, w, d, h] of [[6, 6, 3, 2.2, 1.2], [49, 37, 3, 2.2, 1.2], [30, 6, 1.4, 1.4, 0.8], [26, 37, 1.4, 1.4, 0.8]]) {
      const c = P(t, s); gb.box({ x: c[0], z: c[1], y: R, w, d, h, rotY: F.rotY, color: '#a39d94' });
    }

    // ---- causeway to the food-service block: a glazed one-storey link on a concrete base (CCA photo)
    {
      const t0 = T, t1 = 70.1, s0 = 4.6, s1 = 9.4, top = FF0 + 3.0;
      const ring = [P(t0, s0), P(t1, s0), P(t1, s1), P(t0, s1)];
      const bs = baseOf(ring);
      // base (south and north faces), glazed band, fascia
      for (const [a, b] of [[[t1, s0], [t0, s0]], [[t0, s1], [t1, s1]]]) {
        const A = P(...a), B = P(...b), ba = edgeMin(A, B) - 1.5;
        face(A, B, ba, ba, FF0, FF0, { color: CONC_D });
        face(A, B, FF0, FF0, FF0 + 0.7, FF0 + 0.7, { color: CONC });
        face(A, B, FF0 + 0.7, FF0 + 0.7, top - 0.5, top - 0.5, { color: '#3a4048', noSnow: true, ...winBand(FF0 + 0.7, top - 0.5, 1.7, 1.75, 1.9) });
        face(A, B, top - 0.5, top - 0.5, top + 0.3, top + 0.3, { color: CONC });
      }
      gb.cap(ring, top + 0.3, { color: COPE });
      colliders.push({ ring, bottom: Math.min(...bs), top: top + 0.3, tag: WMC });
    }

    // ---- courtyard ground: cleared paving draped on the slope, a snow-filled square planter, the maple
    {
      const drape = (t0, t1, s0, s1, o) => {
        const nt = Math.max(1, Math.ceil((t1 - t0) / 1.6)), ns = Math.max(1, Math.ceil((s1 - s0) / 1.6));
        const Y = (t, s) => H(...P(t, s)) + 0.07;
        for (let i = 0; i < nt; i++) for (let j = 0; j < ns; j++) {
          const ta = t0 + (t1 - t0) * i / nt, tb = t0 + (t1 - t0) * (i + 1) / nt, sa = s0 + (s1 - s0) * j / ns, sb = s0 + (s1 - s0) * (j + 1) / ns;
          flat([P(ta, sa), P(tb, sa), P(tb, sb), P(ta, sb)], [Y(ta, sa), Y(tb, sa), Y(tb, sb), Y(ta, sb)], o);
        }
      };
      const PAVE = { color: '#a3a5a6', noSnow: true };
      drape(19.5, 36.5, 13, 25.5, PAVE);              // the pale paved square (orthophoto)
      drape(36.5, T, 24.4, 27.6, PAVE);               // to the passage and the undercroft
      drape(24.35, 27.35, 25.5, 29.55, PAVE);         // to the south stair-bay door
      // planter: concrete curb, snow inside
      const pr = [P(24.6, 15.2), P(31.2, 15.2), P(31.2, 21.8), P(24.6, 21.8)];
      const pin = kit.offsetRing(pr, -0.35), top = pr.reduce((m, p) => m + H(...p), 0) / 4 + 0.5, pb = Math.min(...pr.map(p => H(...p))) - 0.6;
      gb.walls(pr, pb, top, { color: CONC });
      gb.walls(pin, pb, top, { color: CONC, inward: true });
      gb.cap(pr, top, { color: COPE, holes: [pin] });
      gb.cap(pin, top - 0.12, { color: kit.PAL.snow });
      colliders.push({ ring: pr, bottom: pb, top, tag: WMC });
      const tp = P(18.5, 22.5); bareTree(tp[0], tp[1], 1.25, 17);
      const c = P(27.5, 21.5); spots.mcnairCourtyard = [c[0], H(c[0], c[1]), c[1]];
    }

    // ---- colliders: four wings, the east wing cut by the undercroft and passage, the stair bays
    const rectTS = (t0, t1, s0, s1) => [P(t0, s0), P(t1, s0), P(t1, s1), P(t0, s1)];
    const bot = Math.min(...baseOf(outerW));
    for (const [t0, t1, s0, s1] of [[0, T, 0, 12], [0, T, 30.7, S], [0, 12.5, 12, 30.7], [42, T, 12, UND[0]], [42, UT, UND[0], PAS[0]], [42, UT, PAS[1], 30.7], [UT, T, UND[1], 30.7], [25.4, 31.4, 11.9, 13], [22.8, 28.9, 29.55, 30.8]]) {
      colliders.push({ ring: rectTS(t0, t1, s0, s1), bottom: bot, top: R + PAR, tag: WMC });
    }
    colliders.push({ ring: rectTS(42, T, UND[0], UND[1]), bottom: YC, top: R + PAR, tag: WMC });
  }

  // ================================================================================================ EAST McNAIR
  // Food-service block (north, two storeys: glazed ground floor behind concrete piers, a deep concrete beam, brick
  // spandrel and a fully glazed dining floor) in front of the high-rise: a basement glazing band, a punched-window
  // floor, five ribbon floors with concrete sill ledges, plain brick stair towers at both ends.
  const ering = kit.footprint(EMC);
  if (ering) {
    const F = frame([509.8, 351.4], [0.96599, 0.25862]);
    const P = F.P;
    const BRICK = '#a8705a', BRICK2 = '#9b6450', CONC = '#c9c1b4', COPE = '#ddd7cc', DARK = '#3b3f44';
    const FB = 2.6, F2 = FB + 3.3, F3 = F2 + 2.9, FLT = 2.9, RT = F3 + 5 * FLT;     // tower levels
    const FD = 0.4, FU = 4.4, RD = 8.9;                                              // dining levels
    const RIBT = (k) => winBand(F3 + k * FLT + 0.85, F3 + k * FLT + 2.3, 1.32, 2.7, 2.95);
    const isOrigEdge = (e) => ering.some((q, k) => segDist(e.mid, q, ering[(k + 1) % ering.length]) < 0.05);
    const towerBands = (e) => {
      const end = Math.abs(e.n[0] * F.u[0] + e.n[1] * F.u[1]) > 0.8 || e.L < 3.2;
      const b = [
        { y1: FB + 1.3, color: BRICK2 },
        end ? { y0: FB + 1.3, y1: FB + 2.7, color: BRICK2 } : { y0: FB + 1.3, y1: FB + 2.7, color: CONC, ...winBand(FB + 1.3, FB + 2.7, 1.05, 2.7, 3.0) },
        { y0: FB + 2.7, y1: F2, color: CONC },
        { y0: F2, y1: F3, color: BRICK, ...(end ? {} : winBand(F2, F3, 1.05, 1.0, 4.4)) },
      ];
      for (let k = 0; k < 5; k++) {
        const f = F3 + k * FLT;
        if (end) { b.push({ y0: f, y1: f + FLT, color: BRICK }); continue; }
        b.push({ y0: f, y1: f + 0.85, color: BRICK }, { y0: f + 0.85, y1: f + 2.3, color: '#cfc7ba', ...RIBT(k) }, { y0: f + 2.3, y1: f + FLT, color: BRICK });
      }
      return b;
    };
    const diningBands = () => [
      { y1: FD + 0.4, color: CONC },
      { y0: FD + 0.4, y1: FU - 0.6, color: DARK, noSnow: true, ...winBand(FD + 0.4, FU - 0.6, 2.75, 2.85, 3.0) },
      { y0: FU - 0.6, y1: FU + 0.2, color: CONC },
      { y0: FU + 0.2, y1: FU + 1.1, color: BRICK },
      { y0: FU + 1.1, y1: RD - 0.3, color: DARK, noSnow: true, ...winBand(FU + 1.1, RD - 0.3, 3.1, 2.9, 3.0) },
      { y0: RD - 0.3, y1: RD, color: '#55585d' },
    ];
    const secs = [
      { cell: F.cell(null, null, -21, null), R: RT, par: 0.5, parColor: CONC, coping: COPE, roof: '#6d7076', bands: towerBands },
      { cell: F.cell(null, null, null, -21), R: RD, par: 0.2, parColor: '#55585d', coping: '#6a6d72', roof: '#6d7076', bands: diningBands },
    ];
    const live = massing(ering, secs, EMC);
    // tower: concrete sill ledges on the long faces, base fascia
    const tower = live.find(S => S.R === RT);
    if (tower) {
      const r = tower.poly, pos = sgnArea(r) > 0;
      for (let i = 0; i < r.length; i++) {
        const a = r[i], b = r[(i + 1) % r.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
        const e = { mid: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] };
        if (L < 6 || !isOrigEdge(e)) continue;
        const nx = (pos ? 1 : -1) * (b[1] - a[1]) / L, nz = (pos ? 1 : -1) * -(b[0] - a[0]) / L;
        if (Math.abs(nx * F.u[0] + nz * F.u[1]) > 0.8) continue;
        // strip() wants left normal outward: order the points so that holds
        const [A, B] = (-(b[1] - a[1]) * nx + (b[0] - a[0]) * nz) > 0 ? [a, b] : [b, a];
        const n = [nx, nz];
        for (let k = 0; k < 5; k++) strip(A, B, n, 0.16, F3 + k * FLT + 0.78, F3 + k * FLT + 0.9, { color: COPE }, true);
        strip(A, B, n, 0.25, FB + 2.7, F2 - 0.05, { color: CONC }, true);
      }
    }
    // stair towers at both ends rise above the roof (admissions banner, CCA photos)
    for (const [t0, t1, s0, s1] of [[83.2, 86.6, -12, -7.1], [-1.6, 2.2, -11.9, -5.9]]) {
      const r = [P(t0, s0), P(t1, s0), P(t1, s1), P(t0, s1)];
      gb.prism(r, RT - 1, RT + 2.0, { color: BRICK, roofColor: '#6d7076' });
      gb.walls(kit.offsetRing(r, 0.06), RT + 1.7, RT + 2.1, { color: COPE });
      gb.cap(kit.offsetRing(r, 0.06), RT + 2.1, { color: COPE });
    }
    // rooftop penthouse and units
    { const c = P(42, -9); gb.box({ x: c[0], z: c[1], y: RT, w: 8, d: 6, h: 2.8, rotY: F.rotY, color: '#a59f95' }); }
    for (const [t, s] of [[15, -8], [62, -6], [72, -11]]) { const c = P(t, s); gb.box({ x: c[0], z: c[1], y: RT, w: 2.4, d: 1.6, h: 1.4, rotY: F.rotY, color: '#a7a9ac' }); }
    // dining: proud concrete piers and beam on the north and east faces, clerestory, brick stair block at the west end
    {
      const north = [P(22.5, -55.6), P(-12.6, -55.6)];       // left normal = north (outward)
      const east = [P(23.6, -46.2), P(22.4, -55.6)];
      for (const [A, B] of [north, east]) {
        const n = leftN(A, B), L = Math.hypot(B[0] - A[0], B[1] - A[1]), np = Math.max(1, Math.round(L / 6));
        strip(A, B, n, 0.55, FU - 0.6, FU + 0.2, { color: CONC }, true);
        for (let k = 1; k < np; k++) {
          const c = lerp2(A, B, k / np), cc = [c[0] + n[0] * 0.3, c[1] + n[1] * 0.3];
          gb.box({ x: cc[0], z: cc[1], y: edgeMin(c, c) - 1, w: 0.55, d: 0.55, h: FU - 0.6 - edgeMin(c, c) + 1, rotY: F.rotY, color: CONC, cap: false });
        }
      }
      const pc = P(1, -42); gb.box({ x: pc[0], z: pc[1], y: RD, w: 11, d: 10, h: 1.8, rotY: F.rotY, color: '#7d8086', win: { floorH: 1.8, w: 1.6, spacing: 2.0, h: 0.5 } });
      for (const [t, s] of [[-8, -50], [12, -52], [16, -30]]) { const c = P(t, s); gb.box({ x: c[0], z: c[1], y: RD, w: 2.4, d: 1.8, h: 1.3, rotY: F.rotY, color: '#a7a9ac' }); }
      const st = [P(-12.6, -55.8), P(-7.6, -55.8), P(-7.6, -50.4), P(-12.6, -50.4)];
      const sb = Math.min(...baseOf(st));
      gb.prism(kit.offsetRing(st, 0.05), sb, RD + 1.4, { color: BRICK, roofColor: '#6d7076' });
      // entrance at the tower/dining junction: dark barrel-vault canopy on posts, lit underside (Commons photo)
      const t0 = 26.5, t1 = 32.5, s0 = -25.6, s1 = -20.4, gy = H(...P(29.5, -23)), y0 = gy + 2.7;
      const seg = 6;
      for (let k = 0; k < seg; k++) {
        const a0 = Math.PI * k / seg, a1 = Math.PI * (k + 1) / seg, rr = (t1 - t0) / 2, tc = (t0 + t1) / 2;
        const p = (a, s) => { const q = P(tc - Math.cos(a) * rr, s); return [q[0], y0 + Math.sin(a) * 1.3, q[1]]; };
        gb.quad(p(a0, s0), p(a1, s0), p(a1, s1), p(a0, s1), { color: '#2b2e33' });
        gb.quad(p(a0, s0), p(a0, s1), p(a1, s1), p(a1, s0), { color: '#ffe2b0', emit: 0.6, noSnow: true });
      }
      for (const [t, s] of [[t0, s0], [t1, s0]]) { const c = P(t, s); gb.cylinder({ x: c[0], z: c[1], y: gy - 0.3, r: 0.09, h: 3.0, seg: 6, color: '#2b2e33' }); }
      const d = P(29.5, -27); spots.eastMcnairDoor = [d[0], H(d[0], d[1]), d[1]];
    }
  }

  group.add(kit.mesh(gb));
  return { object: group, colliders, spots };

  // ---------------------------------------------------------------------------------------- sectioned massing
  // (from dorms.js) ring: footprint; secs: [{ cell, R, par, bands(e), parColor, coping, roof }]
  function massing(ring, secs, tag) {
    const orig = ring;
    for (const S of secs) {
      let p = ring.slice();
      for (const [Pt, n] of S.cell) p = clipHalf(p, Pt, n);
      S.poly = clean(p);
      if (S.poly.length < 3 || Math.abs(sgnArea(S.poly)) < 2) { S.poly = null; continue; }
    }
    const live = secs.filter(S => S.poly);
    for (const S of live) {
      const r = S.poly, n = r.length, pos = sgnArea(r) > 0, base = baseOf(r);
      const inner = kit.offsetRing(r, -0.3);
      const c = centroid(r);
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n, a = r[i], b = r[j];
        const L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.05) continue;
        const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
        const isOrig = orig.some((q, k) => segDist(m, q, orig[(k + 1) % orig.length]) < 0.05);
        const nx = (pos ? 1 : -1) * (b[1] - a[1]) / L, nz = (pos ? 1 : -1) * -(b[0] - a[0]) / L;
        let nb = null;
        if (!isOrig) { const q = [m[0] + nx * 0.4, m[1] + nz * 0.4]; nb = live.find(T => T !== S && pointIn(T.poly, q[0], q[1])) || null; }
        const e = { a, b, i, n: [nx, nz], L, mid: m, S, base: [base[i], base[j]], c };
        // outward face A->B as a left-normal pair
        const [A, B, yA, yB] = (-(b[1] - a[1]) * nx + (b[0] - a[0]) * nz) > 0 ? [a, b, base[i], base[j]] : [b, a, base[j], base[i]];
        const [IA, IB] = (-(b[1] - a[1]) * nx + (b[0] - a[0]) * nz) > 0 ? [inner[i], inner[j]] : [inner[j], inner[i]];
        let wallFrom = null, parapet = true;
        if (!isOrig && nb) {
          if (nb.R < S.R - 0.01) wallFrom = nb.R;
          else continue;
        }
        for (const bd of S.bands(e)) {
          const ya = Math.max(wallFrom ?? -1e9, bd.y0 ?? yA), yb = Math.max(wallFrom ?? -1e9, bd.y0 ?? yB);
          const y1 = Math.min(bd.y1, S.R);
          if (y1 <= Math.min(ya, yb) + 0.01) continue;
          face(A, B, Math.min(ya, y1), Math.min(yb, y1), y1, y1, bd, i * 1000);
        }
        if (!parapet) continue;
        const top = S.R + S.par;
        face(A, B, S.R, S.R, top, top, { color: S.parColor }, 0);
        face(IB, IA, S.R, S.R, top, top, { color: S.parColor, noSnow: true }, 0);
        flat([A, B, IB, IA], top, { color: S.coping });
      }
      gb.cap(r, S.R, { color: S.roof ?? '#6d7076' });
      colliders.push({ ring: r, bottom: Math.min(...base), top: S.R + S.par, tag });
    }
    return live;
  }
}
