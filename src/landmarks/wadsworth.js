// Wadsworth Hall (1955-66): a quarter-mile of orange-red brick along Townsend Dr. Five-storey slabs step down the
// hill from the west block to the north wing at the Townsend crossing; a low cream commons/dining block fills the
// Townsend side between them. One merged mesh, every wall sunk to the real ground along its own edge.
//
// References (viewed): Commons "Wadsworth_Hall.jpg" (north wing from the Townsend crosswalk, winter) and the
// mtu.edu residential-living banner "wadworthhallsnow-banner" (same corner, looking west down Townsend). They set:
// five storeys on the north wing, paired windows close under a thin pale coping, the full-height black stair glazing
// on the wing's north end near its east corner (on a brick end block that stands a little proud), a second glazing
// strip at the south end of the wing's east face, a one-storey pale entrance pavilion with a flat canopy across the
// foot of the end, the commons as a long one-to-two-storey cream block with a glazed clerestory and rooftop units,
// and the west block's stair glazing on its east face at the north end. South faces and the slab heights between
// are inferred (no photo): roofs step down with the ground.

export const meta = { id: 'wadsworth', name: 'Wadsworth Hall', replaces: ['129969083'] };

const WADS = '129969083';

// ------------------------------------------------------------------------------------------------ 2D helpers
const sgnArea = (r) => { let s = 0; for (let i = 0; i < r.length; i++) { const a = r[i], b = r[(i + 1) % r.length]; s += a[0] * b[1] - b[0] * a[1]; } return s; };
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
// keep the side where (p - P)·n >= 0 (Sutherland-Hodgman, one plane)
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
// local frame: origin o, unit axis u (t along u, s along v = (-u.z, u.x))
function frame(o, u) {
  const L = Math.hypot(u[0], u[1]); const ux = u[0] / L, uz = u[1] / L, vx = -uz, vz = ux;
  return {
    u: [ux, uz], v: [vx, vz],
    P: (t, s) => [o[0] + ux * t + vx * s, o[1] + uz * t + vz * s],
    // half-planes bounding t0 <= t < t1, s0 <= s < s1 (null = open)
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

// ------------------------------------------------------------------------------------------------ build
export function build(kit) {
  const { THREE } = kit;
  const H = (x, z) => kit.heightAt(x, z);
  const group = new THREE.Group();
  const colliders = [];
  const spots = {};
  const ring = kit.footprint(WADS);
  if (!ring) return { object: group, colliders, spots };

  const edgeMin = (a, b) => {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(L / 2.5));
    let m = Infinity;
    for (let k = 0; k <= n; k++) { const t = k / n; m = Math.min(m, H(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)); }
    return m;
  };
  // per-vertex wall bottoms: below the lowest ground along both adjacent edges
  const baseOf = (r, depth = 1.5) => r.map((p, i) => Math.min(edgeMin(r[(i - 1 + r.length) % r.length], p), edgeMin(p, r[(i + 1) % r.length])) - depth);
  const maxGroundIn = (r) => {
    let mnx = Infinity, mxx = -Infinity, mnz = Infinity, mxz = -Infinity, m = -Infinity;
    for (const [x, z] of r) { mnx = Math.min(mnx, x); mxx = Math.max(mxx, x); mnz = Math.min(mnz, z); mxz = Math.max(mxz, z); m = Math.max(m, H(x, z)); }
    for (let x = mnx; x <= mxx; x += 2) for (let z = mnz; z <= mxz; z += 2) if (pointIn(r, x, z)) m = Math.max(m, H(x, z));
    return m;
  };

  // One wall quad a->b. ya/yb bottoms, ta/tb tops. Outward for a ring of sign `pos` unless o.inward.
  // Jogs too short for a whole window bay stay plain brick (no sliver windows at the footprint's little steps).
  function seg(gb, a, b, ya, yb, ta, tb, o, pos, u0 = 0) {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (L < 1e-3 || (ta <= ya && tb <= yb)) return;
    if (o.win && L < (o.win.minLen ?? 2.6)) o = { ...o, win: null };
    const sp = o.win ? (o.win.spacing ?? 3) : 1;
    const nW = o.win ? Math.max(1, Math.round(L / sp)) : 1;
    // stretch u so a whole number of bays fits and windows centre on the wall
    const ub = o.win ? nW * sp : L;
    const base = o.vBase ?? Math.min(ya, yb);
    const p0 = [a[0], ya, a[1]], p1 = [b[0], yb, b[1]], p2 = [b[0], tb, b[1]], p3 = [a[0], ta, a[1]];
    const uv = [[u0, ya - base], [u0 + ub, yb - base], [u0 + ub, tb - base], [u0, ta - base]];
    if (pos !== !!o.inward) gb.quad(p0, p3, p2, p1, o, [uv[0], uv[3], uv[2], uv[1]]);
    else gb.quad(p0, p1, p2, p3, o, uv);
  }
  // up-facing quad regardless of winding
  function upQuad(gb, a, b, c, d, o) {
    const ux = b[0] - a[0], uz = b[2] - a[2], vx = c[0] - a[0], vz = c[2] - a[2];
    if (uz * vx - ux * vz > 0) gb.quad(a, b, c, d, o); else gb.quad(a, d, c, b, o);
  }

  // ---------------------------------------------------------------------------------------- sectioned massing
  // secs: [{ cell: half-planes, R: roof y, par: parapet h, minClear?, bands(e) -> [{y0?, y1, ...style}], parColor, coping, roof }]
  function massing(gb, secs) {
    for (const S of secs) {
      let p = ring.slice();
      for (const [P, n] of S.cell) p = clipHalf(p, P, n);
      S.poly = clean(p);
      if (S.poly.length < 3 || Math.abs(sgnArea(S.poly)) < 2) { S.poly = null; continue; }
      if (S.minClear != null) S.R = Math.max(S.R, maxGroundIn(S.poly) + S.minClear);
    }
    const live = secs.filter(S => S.poly);
    const topOf = (S) => S.R + S.par;
    for (const S of live) {
      const r = S.poly, n = r.length, pos = sgnArea(r) > 0, base = baseOf(r);
      const inner = kit.offsetRing(r, -0.3);
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n, a = r[i], b = r[j];
        const L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.05) continue;
        const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
        const isOrig = ring.some((q, k) => segDist(m, q, ring[(k + 1) % ring.length]) < 0.05);
        const nx = (pos ? 1 : -1) * (b[1] - a[1]) / L, nz = (pos ? 1 : -1) * -(b[0] - a[0]) / L; // outward
        let nb = null;
        if (!isOrig) { const q = [m[0] + nx * 0.4, m[1] + nz * 0.4]; nb = live.find(T => T !== S && pointIn(T.poly, q[0], q[1])) || null; }
        const e = { a, b, i, n: [nx, nz], L, mid: m, S, base: [base[i], base[j]] };
        let wallFrom = null; // null = from ground; number = step wall above a lower neighbour
        if (!isOrig && nb) {
          if (nb.R < S.R - 0.01) wallFrom = nb.R;
          else {
            // same or taller neighbour: only show what of our parapet stands above its parapet
            const ta = topOf(S), na = topOf(nb);
            if (ta > na + 0.05) {
              seg(gb, a, b, S.R, S.R, ta, ta, { color: S.parColor }, pos, i * 1000);
              seg(gb, inner[i], inner[j], S.R, S.R, ta, ta, { color: S.parColor, inward: true, noSnow: true }, pos);
              upQuad(gb, [a[0], ta, a[1]], [b[0], ta, b[1]], [inner[j][0], ta, inner[j][1]], [inner[i][0], ta, inner[i][1]], { color: S.coping });
            }
            continue;
          }
        }
        // main wall in bands up to the roof line
        for (const bd of S.bands(e)) {
          const ya = Math.max(wallFrom ?? -1e9, bd.y0 ?? base[i]), yb = Math.max(wallFrom ?? -1e9, bd.y0 ?? base[j]);
          const y1 = Math.min(bd.y1, S.R);
          if (y1 <= Math.min(ya, yb) + 0.01) continue;
          seg(gb, a, b, Math.min(ya, y1), Math.min(yb, y1), y1, y1, bd, pos, i * 1000);
        }
        // parapet: outer face, inner face, coping
        const t = topOf(S);
        seg(gb, a, b, S.R, S.R, t, t, { color: S.parColor }, pos, 0);
        seg(gb, inner[i], inner[j], S.R, S.R, t, t, { color: S.parColor, inward: true, noSnow: true }, pos, 0);
        upQuad(gb, [a[0], t, a[1]], [b[0], t, b[1]], [inner[j][0], t, inner[j][1]], [inner[i][0], t, inner[i][1]], { color: S.coping });
      }
      gb.cap(r, S.R, { color: S.roof });
      colliders.push({ ring: r, bottom: Math.min(...base), top: S.R, tag: WADS });
    }
    return live;
  }

  const gb = kit.builder();
  // frame along the long axis: t runs ESE along Townsend, s runs SSW (uphill). t = x*ux + z*uz - 200, s = -x*uz + z*ux - 150
  const ux = 0.9506, uz = 0.3103, L = Math.hypot(ux, uz);
  const o = [(200 * ux - 150 * uz) / L / L, (200 * uz + 150 * ux) / L / L];
  const W = frame(o, [ux, uz]);
  const rectF = (t0, t1, s0, s1) => [W.P(t0, s0), W.P(t1, s0), W.P(t1, s1), W.P(t0, s1)];
  const groundUnder = (r) => Math.min(...r.map(p => H(p[0], p[1])));

  const BRICK = '#ab573b', CREAM = '#ddd6c6', COPE = '#ebe9e4', ROOF = '#6a6d72', GLASS = '#1f242a';
  const FH = 3.0;
  const dormWin = { floorH: FH, w: 1.6, spacing: 3.1, h: 0.42, minLen: 4.5 };
  // top window row sits just under the coping, whatever the roof height
  const tall = (R) => ({
    R, par: 0.45, parColor: BRICK, coping: COPE, roof: ROOF,
    bands: () => [{ y1: R, color: BRICK, win: dormWin, vBase: R - 0.25 - 9 * FH }],
  });
  const low = (R) => ({
    R, par: 0.4, minClear: 0.7, parColor: CREAM, coping: COPE, roof: '#7a7c80',
    bands: (e) => [{ y1: e.S.R, color: CREAM, win: { floorH: 3.4, w: 1.3, spacing: 2.6, h: 0.5, minLen: 4 }, vBase: e.S.R - 0.9 - 2 * 3.4 }],
  });
  // Slab roofs step down by whole storeys (3 m) so window rows line up across the steps.
  // Plan (frame metres): west block + west bar | bar slabs stepping down east | north wing at Townsend.
  // The commons fills the Townsend side between t 68 and 167.
  const T_AB = 67.5, T_BC = 154.4, T_CN = 202.7;
  const secs = [
    { name: 'A', cell: W.cell(null, T_AB, null, null), ...tall(23.5) },
    { name: 'B1', cell: W.cell(T_AB, 108, 7.5, null), ...tall(20.5) },
    { name: 'B2', cell: W.cell(108, T_BC, 12, null), ...tall(20.5) },
    { name: 'C1', cell: W.cell(T_BC, T_CN, -1, null), ...tall(17.5) },
    { name: 'N', cell: W.cell(T_CN, null, null, null), ...tall(13.4) },
    // commons: a low front along Townsend and a taller back block rising into the hill behind it
    { name: 'K1', cell: W.cell(T_AB, 108, -6, 7.5), ...low(7.0) },
    { name: 'K1f', cell: W.cell(T_AB, 108, null, -6), ...low(4.5) },
    { name: 'K2', cell: W.cell(108, T_BC, -9, 12), ...low(5.5) },
    { name: 'K2f', cell: W.cell(108, T_BC, null, -9), ...low(3.0) },
    { name: 'K3', cell: W.cell(T_BC, T_CN, null, -1), ...low(3.0) },
  ];
  const live = massing(gb, secs);
  const sec = Object.fromEntries(live.map(S => [S.name, S]));

  // ---- stair glazing: tall black mullioned strips on brick, standing a hand's width proud of the face.
  // face: a point on the wall and the outward normal (frame units), along: unit along the wall.
  const strip = (cT, cS, alongT, outT, outS, w, y0, y1) => {
    const hw = w / 2, d0 = -0.05, d1 = 0.1;
    const c0 = [cT - (alongT ? hw : 0) + outT * d0, cS - (alongT ? 0 : hw) + outS * d0];
    const c1 = [cT + (alongT ? hw : 0) + outT * d1, cS + (alongT ? 0 : hw) + outS * d1];
    const r = rectF(Math.min(c0[0], c1[0]), Math.max(c0[0], c1[0]), Math.min(c0[1], c1[1]), Math.max(c0[1], c1[1]));
    gb.prism(r, y0, y1, { color: GLASS, noSnow: true, win: { floorH: 1.5, w: w / 3 - 0.12, spacing: w / 3, h: 0.9, minLen: 0.5 }, vBase: y0 - 0.75 });
  };

  // ---- north wing end at Townsend (both photos): brick end block a little proud and taller, black stair glazing
  // near its east corner over a one-storey pale entrance pavilion with a flat white canopy.
  const N = sec.N;
  if (N) {
    const sN = -25.25;                                   // the end face (OSM)
    const blk = rectF(T_CN + 0.2, 215.4, sN - 0.55, sN + 0.6);
    const gEnd = groundUnder(blk);
    const top = N.R + N.par + 0.35;
    gb.prism(blk, gEnd - 1.5, top - 0.12, { color: BRICK });
    gb.prism(kit.offsetRing(blk, 0.05), top - 0.12, top, { color: COPE });
    // pavilion across the foot of the end (pale concrete, ribbon windows, glass doors at the east)
    const pav = rectF(204.0, 218.4, sN - 4.6, sN - 0.4);
    const g = groundUnder(pav);
    gb.prism(pav, g - 1.5, g + 3.9, { color: '#d9d4ca', roofColor: '#8d8a84', win: { floorH: 3.9, w: 2.0, spacing: 2.6, h: 0.42, minLen: 2 }, vBase: g + 1.4 - 3.9 * 0.5 });
    gb.walls(kit.offsetRing(pav, 0.06), g + 3.75, g + 4.05, { color: COPE });
    // glass entry bay on the pavilion's north face and the canopy over it
    strip(214.6, sN - 4.6, true, 0, -1, 3.2, g + 0.05, g + 2.7);
    gb.prism(rectF(212.4, 217.4, sN - 6.4, sN - 4.5), g + 2.95, g + 3.25, { color: '#f0eee9', bottom: true });
    gb.prism(rectF(213.2, 216.6, sN - 6.1, sN - 5.3), g + 2.88, g + 2.95, { color: '#ffe2b0', emit: 1, noSnow: true, cap: false, bottom: true });
    colliders.push({ ring: pav, bottom: g - 1.5, top: g + 3.9, tag: WADS });
    const door = W.P(214.8, sN - 7.4);
    spots.wadsworthDoor = [door[0], H(door[0], door[1]), door[1]];
    // stair glazing on the end block, from the pavilion roof to the top floor
    strip(213.4, sN - 0.55, true, 0, -1, 2.0, g + 4.1, N.R - 0.6);
    // second stair at the south end of the wing's east face (banner photo)
    const tE = 217.7, gE = H(...W.P(tE + 1, 5.5));
    strip(tE, 5.5, false, 1, 0, 2.0, gE + 3.2, N.R - 0.6);
  }
  // ---- west block: stair glazing on the east face of the projecting north stair (Townsend view).
  if (sec.A) {
    const gW = H(...W.P(21, -16));
    strip(20.1, -16.0, false, 1, 0, 2.0, gW + 3.2, sec.A.R - 0.6);
  }

  // ---- commons: glazed clerestory over the dining hall, an entrance canopy on Townsend, rooftop units.
  if (sec.K1) {
    const R = sec.K1.R, cl = rectF(76, 100, -5, 4);
    gb.prism(cl, R - 0.2, R + 2.0, { color: '#e6e1d6', roofColor: '#7a7c80', win: { floorH: 2.2, w: 1.5, spacing: 1.7, h: 0.62 }, vBase: R - 0.2 });
    gb.walls(kit.offsetRing(cl, 0.05), R + 1.85, R + 2.1, { color: COPE });
  }
  if (sec.K2) {
    const R = sec.K2.R;
    const can = rectF(121, 128, -23.6, -21.2), gC = groundUnder(can);
    gb.prism(can, gC + 2.9, gC + 3.2, { color: '#f0eee9', bottom: true });
    strip(124.5, -21.2, true, 0, -1, 3.0, gC + 0.05, gC + 2.6);
    for (const [t, s, w, d, h] of [[118, -2, 6, 4, 1.6], [134, -8, 4, 3, 1.3], [146, 4, 5, 4, 1.8]]) {
      gb.prism(rectF(t - w / 2, t + w / 2, s - d / 2, s + d / 2), R - 0.1, R + h, { color: '#a7a49d' });
    }
  }
  // ---- elevator / mechanical penthouses on the slabs (one visible over B in both photos)
  for (const [S, t, s] of [[sec.A, 40, 13], [sec.B2, 122, 20], [sec.C1, 180, 18]]) {
    if (!S) continue;
    gb.prism(rectF(t - 4, t + 4, s - 2.5, s + 2.5), S.R - 0.1, S.R + 2.6, { color: '#a59f95', roofColor: '#8a8680' });
  }

  group.add(kit.mesh(gb));
  return { object: group, colliders, spots };
}
