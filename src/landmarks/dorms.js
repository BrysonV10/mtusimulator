// Michigan Tech residence halls: East Hall, Douglass Houghton, Hillside Place (Wadsworth and McNair have their own files).
// One merged mesh per hall (5 draw calls). All of them sit on the slope down to the Portage, so every wall is
// sunk to the real ground along its own edge, and long footprints are split into sections with their own roofs.
//
// References (viewed): Commons "Wadsworth_Hall.jpg", "McNair_Hall.jpg", "Douglass_Houghton_Hall.jpg",
// "Hillside_Place.jpg"; mtu.edu Wadsworth winter banner; Niles Bolton East Hall gallery (corner, dusk, aerials);
// mtu.edu East Hall news photos. Plan splits (tall wings vs low commons) read from an orthophoto.

export const meta = {
  id: 'dorms', name: 'Residence halls',
  replaces: ['1308038361', '130051884', '129995534'],
};

const EAST = '1308038361', DHH = '130051884', HILL = '129995534';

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
// local frame: origin o, unit axis u (t along u, s along the left-hand normal v = (-u.z, u.x))
function frame(o, u) {
  const L = Math.hypot(u[0], u[1]); const ux = u[0] / L, uz = u[1] / L, vx = -uz, vz = ux;
  return {
    u: [ux, uz], v: [vx, vz],
    P: (t, s) => [o[0] + ux * t + vx * s, o[1] + uz * t + vz * s],
    ts: (p) => [(p[0] - o[0]) * ux + (p[1] - o[1]) * uz, (p[0] - o[0]) * vx + (p[1] - o[1]) * vz],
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
    for (let x = mnx; x <= mxx; x += 3) for (let z = mnz; z <= mxz; z += 3) if (pointIn(r, x, z)) m = Math.max(m, H(x, z));
    return m;
  };

  // One wall quad a->b. ya/yb bottoms, ta/tb tops. Outward for a ring of sign `pos` unless o.inward.
  function seg(gb, a, b, ya, yb, ta, tb, o, pos, u0 = 0) {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (L < 1e-3 || (ta <= ya && tb <= yb)) return;
    const sp = o.win ? (o.win.spacing ?? 3) : 1;
    const nW = o.win ? Math.max(1, Math.round(L / sp)) : 1;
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
  // simple rotated box from a rect ring [[x,z]x4]
  const prismR = (gb, ring, y0, y1, o) => gb.prism(ring, y0, y1, o);
  // rect on a frame: t0..t1, s0..s1
  const rectF = (F, t0, t1, s0, s1) => [F.P(t0, s0), F.P(t1, s0), F.P(t1, s1), F.P(t0, s1)];
  // rect from a point on a wall, along unit d, outward unit n: from a+d*x0 to a+d*x1, depth from n*n0 to n*n1
  const rectW = (a, d, n, x0, x1, n0, n1) => [
    [a[0] + d[0] * x0 + n[0] * n0, a[1] + d[1] * x0 + n[1] * n0], [a[0] + d[0] * x1 + n[0] * n0, a[1] + d[1] * x1 + n[1] * n0],
    [a[0] + d[0] * x1 + n[0] * n1, a[1] + d[1] * x1 + n[1] * n1], [a[0] + d[0] * x0 + n[0] * n1, a[1] + d[1] * x0 + n[1] * n1]];
  const wallDir = (a, b, inside) => {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]); const d = [(b[0] - a[0]) / L, (b[1] - a[1]) / L];
    let n = [d[1], -d[0]];
    const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    if ((m[0] + n[0] - inside[0]) ** 2 + (m[1] + n[1] - inside[1]) ** 2 < (m[0] - n[0] - inside[0]) ** 2 + (m[1] - n[1] - inside[1]) ** 2) n = [-n[0], -n[1]];
    return { d, n, L };
  };
  const cyl = (gb, x, z, r, y0, y1, o) => gb.cylinder({ x, z, y: y0, r, h: y1 - y0, seg: 8, ...o });

  // ---------------------------------------------------------------------------------------- sectioned massing
  // ring: footprint. secs: [{ cell: half-planes, R: roof y, par: parapet h, minClear?, bands(e) -> [{y0?, y1, ...style}],
  //   parColor, coping, roof, top?(p) curved parapet top }]. Returns the clipped sections (with .poly).
  function massing(gb, ring, secs, tag) {
    const orig = ring;
    for (const S of secs) {
      let p = ring.slice();
      for (const [P, n] of S.cell) p = clipHalf(p, P, n);
      S.poly = clean(p);
      if (S.poly.length < 3 || Math.abs(sgnArea(S.poly)) < 2) { S.poly = null; continue; }
      if (S.minClear != null) S.R = Math.max(S.R, maxGroundIn(S.poly) + S.minClear);
    }
    const live = secs.filter(S => S.poly);
    const topOf = (S, p) => S.top ? S.top(p) : S.R + S.par;
    for (const S of live) {
      const r = S.poly, n = r.length, pos = sgnArea(r) > 0, base = baseOf(r);
      const inner = kit.offsetRing(r, -0.3);
      const c = centroid(r);
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n, a = r[i], b = r[j];
        const L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.05) continue;
        const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
        const isOrig = orig.some((q, k) => segDist(m, q, orig[(k + 1) % orig.length]) < 0.05);
        const nx = (pos ? 1 : -1) * (b[1] - a[1]) / L, nz = (pos ? 1 : -1) * -(b[0] - a[0]) / L; // outward
        let nb = null;
        if (!isOrig) { const q = [m[0] + nx * 0.4, m[1] + nz * 0.4]; nb = live.find(T => T !== S && pointIn(T.poly, q[0], q[1])) || null; }
        const e = { a, b, i, n: [nx, nz], L, mid: m, S, base: [base[i], base[j]], c };
        let wallFrom = null; // null = from ground; number = from that height (step wall above a lower neighbour)
        let parapet = true;
        if (!isOrig && nb) {
          if (nb.R < S.R - 0.01) wallFrom = nb.R;
          else {
            parapet = false;
            // own parapet higher than neighbour's: show the difference as a parapet wall (both faces)
            const ta = topOf(S, a), tb = topOf(S, b), na = topOf(nb, a), nbt = topOf(nb, b);
            if (ta > na + 0.05 || tb > nbt + 0.05) {
              const st = { color: S.parColor };
              seg(gb, a, b, S.R, S.R, ta, tb, st, pos, i * 1000);
              seg(gb, inner[i], inner[j], S.R, S.R, ta, tb, { ...st, inward: true }, pos);
              upQuad(gb, [a[0], ta, a[1]], [b[0], tb, b[1]], [inner[j][0], tb, inner[j][1]], [inner[i][0], ta, inner[i][1]], { color: S.coping });
            }
            continue;
          }
        }
        // main wall in bands up to the roof line
        const bands = S.bands(e);
        for (const bd of bands) {
          const ya = Math.max(wallFrom ?? -1e9, bd.y0 ?? base[i]), yb = Math.max(wallFrom ?? -1e9, bd.y0 ?? base[j]);
          const y1 = Math.min(bd.y1, S.R);
          if (y1 <= Math.min(ya, yb) + 0.01) continue;
          seg(gb, a, b, Math.min(ya, y1), Math.min(yb, y1), y1, y1, bd, pos, i * 1000);
        }
        if (!parapet) continue;
        // parapet (subdivided when the top curves)
        const pieces = S.top ? Math.max(1, Math.ceil(L / 4)) : 1;
        for (let k = 0; k < pieces; k++) {
          const f0 = k / pieces, f1 = (k + 1) / pieces;
          const A = [a[0] + (b[0] - a[0]) * f0, a[1] + (b[1] - a[1]) * f0], B = [a[0] + (b[0] - a[0]) * f1, a[1] + (b[1] - a[1]) * f1];
          const IA = [inner[i][0] + (inner[j][0] - inner[i][0]) * f0, inner[i][1] + (inner[j][1] - inner[i][1]) * f0];
          const IB = [inner[i][0] + (inner[j][0] - inner[i][0]) * f1, inner[i][1] + (inner[j][1] - inner[i][1]) * f1];
          const ta = topOf(S, A), tb = topOf(S, B);
          seg(gb, A, B, S.R, S.R, ta, tb, { color: S.parColor }, pos, 0);
          seg(gb, IA, IB, S.R, S.R, ta, tb, { color: S.parColor, inward: true, noSnow: true }, pos, 0);
          upQuad(gb, [A[0], ta, A[1]], [B[0], tb, B[1]], [IB[0], tb, IB[1]], [IA[0], ta, IA[1]], { color: S.coping });
        }
      }
      gb.cap(r, S.R, { color: S.roof ?? '#6d7076', holes: S.holes });
      colliders.push({ ring: r, bottom: Math.min(...base), top: S.R, tag });
    }
    return live;
  }

  // ================================================================================================ EAST HALL
  // 2025, Niles Bolton. Four storeys in a V around a south lawn. Canal wing: charcoal metal panel over a red brick
  // ground floor. Head (gateway corner): white vertical-seam metal with a swooping parapet, a dark red brick panel
  // on a grey block base, glass lounges with Husky-gold reveals over gold-trimmed pilotis. West wing: brick with a
  // charcoal stretch near the apex, a white end block with a gold stripe and a one-storey glass market pavilion.
  {
    const ring = kit.footprint(EAST);
    if (ring) {
      const gb = kit.builder();
      const FF = -5.0, FH = 3.3, R = FF + 4 * FH + 0.2;
      const WHITE = '#e3e6e9', GREY = '#575b62', BR = '#87402f', BR2 = '#7a372b', CMU = '#5a5b5e', GOLD = '#f2c200', BLK = '#1d2024';
      const glassWin = { floorH: FH, w: 1.5, spacing: 1.65, h: 0.86 };
      const resWin = { floorH: FH, w: 1.15, spacing: 2.6, h: 0.5 };
      // cuts: canal|head through the head's north edge, canal|west near the apex, pavilion bump on the west wing
      const N1 = [608.2, 246.4], N2 = [628.1, 240.8];
      const A1 = [553.2, 185.5], A2 = [552.3, 206.9];
      const P1 = [537, 218.7], P2 = [510.8, 238.9];
      const nrm = (p, q, toward) => { const d = [q[0] - p[0], q[1] - p[1]]; let n = [-d[1], d[0]]; if ((toward[0] - p[0]) * n[0] + (toward[1] - p[1]) * n[1] < 0) n = [-n[0], -n[1]]; return n; };
      const headC = [612, 262], canalC = [590, 220], westC = [525, 215], pavC = [526, 236];
      const hpHead = [N1, nrm(N1, N2, headC)], hpNotHead = [N1, nrm(N1, N2, canalC)];
      const hpCanal = [A1, nrm(A1, A2, canalC)], hpWest = [A1, nrm(A1, A2, westC)];
      const hpPav = [P1, nrm(P1, P2, pavC)], hpNotPav = [P1, nrm(P1, P2, westC)];
      // west wing axis (from the apex toward the west end)
      const wu = [-0.792, 0.611];
      const wt = (p) => (p[0] - 553.2) * wu[0] + (p[1] - 185.5) * wu[1];
      const canal = {
        cell: [hpNotHead, hpCanal], R, par: 0.8, parColor: GREY, coping: '#3f4247', roof: '#5a5d62',
        bands: () => [
          { y1: FF + FH, color: BR, win: resWin, vBase: FF },
          { y0: FF + FH, y1: R, color: GREY, win: resWin, vBase: FF },
        ],
      };
      const west = {
        cell: [hpWest, hpNotPav], R, par: 0.8, parColor: BR2, coping: '#3f4247', roof: '#5a5d62',
        bands: (e) => {
          const t = wt(e.mid);
          if (t > 64) return [{ y1: R, color: WHITE, win: resWin, vBase: FF }];
          if (t < 24) return [{ y1: FF + FH, color: BR, win: resWin, vBase: FF }, { y0: FF + FH, y1: R, color: GREY, win: resWin, vBase: FF }];
          return [{ y1: R, color: BR2, win: resWin, vBase: FF }];
        },
      };
      const PR = FF + 4.4;
      const pav = {
        cell: [hpWest, hpPav], R: PR, par: 0.6, parColor: WHITE, coping: '#f4f5f6', roof: '#c9ccd0',
        bands: () => [{ y1: FF + 0.4, color: CMU }, { y0: FF + 0.4, y1: PR, color: BLK, win: { floorH: 4.0, w: 2.7, spacing: 3.0, h: 0.72 }, vBase: FF + 0.1 }],
      };
      // head: swooping white parapet, highest at the canal-side corner
      const hd = [N2[0] - 613.3, N2[1] - 277.3], hL = Math.hypot(hd[0], hd[1]);
      const head = {
        cell: [hpHead], R, par: 2, parColor: WHITE, coping: '#f4f5f6', roof: '#5a5d62',
        top: (p) => { const f = Math.max(0, Math.min(1, ((p[0] - 613.3) * hd[0] + (p[1] - 277.3) * hd[1]) / (hL * hL))); return R + 1.5 + 2.9 * Math.pow(f, 1.7); },
        bands: () => [{ y1: R, color: WHITE, win: { floorH: FH, w: 1.05, spacing: 2.4, h: 0.5 }, vBase: FF }],
      };
      massing(gb, ring, [canal, west, pav, head], EAST);

      // --- head, ENE face (N2 -> S corner): white, brick panel, gold-revealed glass bay, glass lounge on pilotis
      const S0 = [613.3, 277.3];
      {
        const { d, n } = wallDir(N2, S0, headC);
        const g0 = Math.min(H(N2[0], N2[1]), H(S0[0], S0[1])) - 1.5;
        // brick panel with grey block base
        const bp = rectW(N2, d, n, 10.5, 27.5, -0.1, 0.35);
        const pos = sgnArea(bp) > 0;
        for (let i = 0; i < 4; i++) {
          const a = bp[i], b = bp[(i + 1) % 4];
          seg(gb, a, b, g0, g0, FF + FH, FF + FH, { color: CMU, win: { floorH: FH, w: 1.5, spacing: 3.4, h: 0.5 }, vBase: FF }, pos, i * 1000);
          seg(gb, a, b, FF + FH, FF + FH, R - 0.2, R - 0.2, { color: BR2, win: { floorH: FH, w: 1.5, spacing: 3.4, h: 0.5 }, vBase: FF }, pos, i * 1000);
        }
        gb.cap(bp, R - 0.2, { color: '#3a3c40' });
        // glass bay with a gold reveal (north part)
        gb.prism(rectW(N2, d, n, 4.2, 10.2, -0.1, 0.3), FF + FH - 0.3, R + 0.2, { color: GOLD, noSnow: true });
        gb.prism(rectW(N2, d, n, 4.6, 9.4, -0.1, 0.65), FF + FH, R - 0.3, { color: BLK, win: glassWin, vBase: FF, noSnow: true });
        // south glass lounge (floors 2-4), gold soffit band, gold columns, dark recessed ground floor
        gb.prism(rectW(N2, d, n, 28.2, 38.6, -0.1, 0.9), FF + FH, R - 0.5, { color: BLK, win: glassWin, vBase: FF, noSnow: true });
        gb.prism(rectW(N2, d, n, 28.0, 38.8, -0.1, 1.0), FF + FH - 0.45, FF + FH, { color: GOLD, bottom: true });
        gb.prism(rectW(N2, d, n, 28.2, 38.6, -0.1, 0.06), g0, FF + FH - 0.45, { color: '#2a2e33', win: { floorH: FH, w: 2.2, spacing: 2.6, h: 0.7 }, vBase: FF, noSnow: true });
        for (const x of [29.5, 33.4, 37.3]) { const p = [N2[0] + d[0] * x + n[0] * 0.6, N2[1] + d[1] * x + n[1] * 0.6]; cyl(gb, p[0], p[1], 0.22, H(p[0], p[1]) - 0.5, FF + FH - 0.45, { color: '#d8a23a' }); }
      }
      // --- head, south face (toward the corner lawn): gold-framed glass lounge at the west end over pilotis,
      // small sunshade fins over the east windows
      const W0 = [598, 271.2];
      {
        const { d, n } = wallDir(S0, W0, headC);
        gb.prism(rectW(S0, d, n, 7.0, 16.9, -0.1, 0.55), FF + FH - 0.5, R + 0.1, { color: GOLD, noSnow: true });
        gb.prism(rectW(S0, d, n, 7.4, 16.4, -0.1, 0.85), FF + FH, R - 0.35, { color: BLK, win: glassWin, vBase: FF, noSnow: true });
        gb.prism(rectW(S0, d, n, 7.4, 16.4, -0.1, 0.06), H(S0[0], S0[1]) - 1.5, FF + FH - 0.5, { color: '#2a2e33', win: { floorH: FH, w: 2.2, spacing: 2.6, h: 0.7 }, vBase: FF, noSnow: true });
        for (const x of [8.5, 12.2, 15.6]) { const p = [S0[0] + d[0] * x + n[0] * 0.55, S0[1] + d[1] * x + n[1] * 0.55]; cyl(gb, p[0], p[1], 0.22, H(p[0], p[1]) - 0.5, FF + FH - 0.5, { color: '#d8a23a' }); }
        for (let f = 1; f < 4; f++) for (const x of [1.6, 3.9]) {
          gb.prism(rectW(S0, d, n, x - 0.7, x + 0.7, 0, 0.7), FF + f * FH + 2.45, FF + f * FH + 2.55, { color: '#3a3d42', bottom: true });
        }
        spots.eastHallCorner = [S0[0] + d[0] * 12 + n[0] * 6, H(S0[0] + n[0] * 6, S0[1] + n[1] * 6), S0[1] + d[1] * 12 + n[1] * 6];
      }
      // --- west wing: gold stripe on the white end block (courtyard face), lit entry canopy at the pavilion
      {
        const a = [503.6, 244.5], b = [510.8, 238.9];
        const { d, n } = wallDir(a, b, westC);
        gb.prism(rectW(a, d, n, 2.6, 5.2, -0.05, 0.12), FF + 1.0, R - 0.6, { color: GOLD, noSnow: true });
        // canopy over the pavilion's courtyard doors
        const pd = wallDir([513.6, 242.9], [540.1, 222.3], pavC);
        gb.prism(rectW([513.6, 242.9], pd.d, pd.n, 12, 20, -0.1, 3.2), PR - 0.9, PR - 0.55, { color: '#f0f1f2', bottom: true });
        gb.prism(rectW([513.6, 242.9], pd.d, pd.n, 13, 19, 0.5, 2.8), PR - 0.98, PR - 0.9, { color: '#ffe2b0', emit: 1, noSnow: true, cap: false, bottom: true });
      }
      // rooftop mechanical: penthouses and condensing units (seen in all aerials)
      const units = [[[604, 236], [5, 3]], [[586, 222], [3, 2]], [[570, 210], [3, 2]], [[548, 198], [6, 4]], [[528, 214], [3, 2]], [[512, 226], [3, 2]], [[612, 258], [6, 4]], [[617, 268], [3, 2]]];
      for (const [[x, z], [w, dd]] of units) gb.box({ x, z, y: R, w, d: dd, h: w > 4 ? 2.8 : 1.6, rotY: -Math.atan2(0.594, 0.8045), color: '#a7a9ac' });
      group.add(kit.mesh(gb));
    }
  }

  // ================================================================================================ HILLSIDE PLACE
  // 2000s, on the hill above McNair: five floors of red brick with cast-stone belt courses on a beige cast-stone
  // base storey (exposed downhill), tall window strips, grey metal-panel stair towers at the ends (Commons photo).
  {
    const ring = kit.footprint(HILL);
    if (ring) {
      const gb = kit.builder();
      const Hf = frame([410.6, 346.5], [0.88, 0.47]);
      const FF = 9.8, R = FF + 3.6 + 5 * 3.0 + 0.2;
      const BR = '#8e4331', STONE = '#cdbf9f', METAL = '#a9adb2';
      const brickBands = () => [
        { y1: FF + 3.6, color: STONE, win: { floorH: 3.6, w: 1.6, spacing: 4.0, h: 0.55 }, vBase: FF },
        { y0: FF + 3.6, y1: R, color: BR, win: { floorH: 3.0, w: 0.95, spacing: 1.75, h: 0.42 }, vBase: FF + 3.6 },
      ];
      // metal-panel towers; the east one has a glazed stair face looking downhill
      const metalBands = (e) => e.n[1] < -0.4 && e.mid[0] > 440
        ? [{ y1: FF + 0.6, color: METAL }, { y0: FF + 0.6, y1: R + 3, color: '#262b31', win: { floorH: 3.0, w: 1.5, spacing: 1.7, h: 0.86 }, vBase: FF + 0.6, noSnow: true }]
        : [{ y1: R + 3, color: METAL, win: { floorH: 3.0, w: 0.9, spacing: 2.4, h: 0.5 }, vBase: FF + 0.6 }];
      const secs = [
        { cell: Hf.cell(null, 7, null, null), R: R + 2.8, par: 0.4, parColor: METAL, coping: '#c4c8cc', roof: '#6a6c70', bands: metalBands },
        { cell: Hf.cell(7, 64, null, null), R, par: 0.7, parColor: BR, coping: STONE, roof: '#6a6c70', bands: brickBands },
        { cell: Hf.cell(64, 73, null, null), R: R + 2.8, par: 0.4, parColor: METAL, coping: '#c4c8cc', roof: '#6a6c70', bands: metalBands },
        { cell: Hf.cell(73, null, null, null), R, par: 0.7, parColor: BR, coping: STONE, roof: '#6a6c70', bands: brickBands },
      ];
      const live = massing(gb, ring, secs, HILL);
      // cast-stone belt courses on the brick sections (thin proud bands)
      for (const S of live) if (S.parColor === BR) {
        const r = S.poly, out = kit.offsetRing(r, 0.07);
        for (const y of [FF + 3.6, FF + 3.6 + 4 * 3.0 - 0.15]) {
          // only along faces that are real footprint walls (skip the tower joints)
          for (let i = 0; i < r.length; i++) {
            const a = r[i], b = r[(i + 1) % r.length], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
            if (!ring.some((q, k) => segDist(m, q, ring[(k + 1) % ring.length]) < 0.05)) continue;
            const pos = sgnArea(out) > 0;
            seg(gb, out[i], out[(i + 1) % r.length], y, y, y + 0.35, y + 0.35, { color: STONE }, pos);
            upQuad(gb, [out[i][0], y + 0.35, out[i][1]], [out[(i + 1) % r.length][0], y + 0.35, out[(i + 1) % r.length][1]], [b[0], y + 0.35, b[1]], [a[0], y + 0.35, a[1]], { color: STONE });
          }
        }
      }
      // entrance canopy at the east end (lit)
      {
        const c = Hf.P(68.5, 18.5), g = H(c[0], c[1]);
        gb.box({ x: c[0], z: c[1], y: g + 3.1, w: 7, d: 3.4, h: 0.35, rotY: -Math.atan2(0.47, 0.88), color: '#e9e6df', bottom: true });
        gb.box({ x: c[0], z: c[1], y: g + 3.02, w: 6, d: 2.8, h: 0.08, rotY: -Math.atan2(0.47, 0.88), color: '#ffe2b0', emit: 1, noSnow: true, cap: false, bottom: true });
      }
      group.add(kit.mesh(gb));
    }
  }

  // ================================================================================================ DOUGLASS HOUGHTON
  // 1939 collegiate Tudor: three storeys of red brick with limestone trim and base, steep slate gables, front-
  // facing gabled pavilions at both ends and mid-facade, rows of dormers and brick chimneys (Commons photo).
  {
    const ring = kit.footprint(DHH);
    if (ring) {
      const gb = kit.builder();
      const BR = '#8e4c3a', LIME = '#cfc4ad', SLATE = '#4b4f57';
      const g0 = -2.6, E = g0 + 0.5 + 3 * 3.15 + 0.2;
      const win = { floorH: 3.15, w: 1.15, spacing: 2.7, h: 0.5 };
      const rects = [
        { r: [[249.8, 20.2], [261.2, 24.6], [247.4, 58.2], [236.2, 53.7]], ridge: [0.38, -0.93] },        // west pavilion
        { r: [[254.2, 40.65], [320.7, 65.5], [316.7, 76.2], [250.2, 51.3]], ridge: [0.937, 0.35], dormers: true }, // main bar
        { r: [[263.9, 28], [282.3, 34.4], [277, 49.5], [258.9, 42.4]], ridge: [0.33, -0.94] },           // north wing 1
        { r: [[287.5, 35.6], [298, 39.3], [292.5, 55.1], [282.1, 51.2]], ridge: [0.33, -0.94] },         // north wing 2
        { r: [[280.0, 57.1], [291.5, 61.7], [287.5, 72.3], [276, 67.7]], ridge: [0.35, -0.937] },         // south entrance bay
        { r: [[327.1, 49.8], [339.6, 54.1], [327.2, 88.7], [313.2, 83.5]], ridge: [0.34, -0.94] },        // east pavilion
      ];
      for (const R of rects) {
        const r = R.r, base = baseOf(r);
        gb.walls(r, base, E, { color: BR, win, vBase: g0 + 0.5 });
        gb.walls(kit.offsetRing(r, 0.06), base.map(b => b + 0.2), g0 + 1.2, { color: LIME });
        gb.walls(kit.offsetRing(r, 0.05), E - 0.35, E - 0.1, { color: LIME });
        // gable roof along the axis closest to the hint
        const o = kit.obb(r);
        let u = o.u, v = o.v, hu = o.hu, hv = o.hv;
        if (Math.abs(u[0] * R.ridge[0] + u[1] * R.ridge[1]) < Math.abs(v[0] * R.ridge[0] + v[1] * R.ridge[1])) { [u, v] = [v, u]; [hu, hv] = [hv, hu]; }
        const rise = Math.min(hv * 0.95, 6.2), ov = 0.45;
        const P = (a, b, y) => [o.c[0] + u[0] * a + v[0] * b, y, o.c[1] + u[1] * a + v[1] * b];
        const y0 = E - ov * rise / hv, y1 = E + rise, Lr = hu + 0.3;
        const roof = { color: SLATE };
        upQuad(gb, P(-Lr, -hv - ov, y0), P(Lr, -hv - ov, y0), P(Lr, 0, y1), P(-Lr, 0, y1), roof);
        upQuad(gb, P(Lr, hv + ov, y0), P(-Lr, hv + ov, y0), P(-Lr, 0, y1), P(Lr, 0, y1), roof);
        // gable ends in brick with a limestone attic window band
        for (const sgn of [-1, 1]) {
          const a = P(sgn * hu, -hv, E), b = P(sgn * hu, hv, E), c = P(sgn * hu, 0, y1 - 0.05);
          const nx = u[0] * sgn, nz = u[1] * sgn;
          const ax = b[0] - a[0], ay = b[1] - a[1], az = b[2] - a[2], bx = c[0] - a[0], by = c[1] - a[1], bz = c[2] - a[2];
          const fx = ay * bz - az * by, fz = ax * by - ay * bx;
          if (fx * nx + fz * nz > 0) gb.tri(a, b, c, { color: BR }); else gb.tri(a, c, b, { color: BR });
          // attic window (lit at night) as a small proud panel
          const wc = P(sgn * (hu + 0.06), 0, E + 1.0);
          gb.box({ x: wc[0], z: wc[2], y: E + 0.8, w: 0.12, d: 1.6, h: 1.3, rotY: -Math.atan2(u[1], u[0]), color: '#39424e', noSnow: true });
        }
        upQuad(gb, P(-Lr, -hv - ov, y0), P(-Lr, hv + ov, y0), P(Lr, hv + ov, y0), P(Lr, -hv - ov, y0), { color: BR, noSnow: true }); // soffit (faces down after upQuad? keep simple)
        if (R.dormers) {
          for (const sgn of [-1, 1]) for (let a = -hu + 5; a <= hu - 4; a += 5.2) {
            const c = P(a, sgn * (hv * 0.45), 0);
            gb.box({ x: c[0], z: c[2], y: E - 0.2, w: 2.0, d: 2.4, h: 2.4, rotY: -Math.atan2(u[1], u[0]), color: '#5a5550', win: { floorH: 2.4, w: 1.1, spacing: 2.0, h: 0.5 }, vBase: E - 0.9 });
          }
          for (const a of [-hu * 0.6, 0.0, hu * 0.55]) {
            const c = P(a, 0.6, 0);
            gb.box({ x: c[0], z: c[2], y: y1 - 1.5, w: 1.3, d: 0.9, h: 3.0, rotY: -Math.atan2(u[1], u[0]), color: '#7e4434' });
          }
        }
        colliders.push({ ring: r, bottom: Math.min(...base), top: E, tag: DHH });
      }
      // lit arched-door hoods on the south face of the main bar
      for (const t of [0.2, 0.78]) {
        const a = [250.2, 51.3], b = [316.7, 76.2];
        const p = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
        gb.box({ x: p[0] - 0.35 * 1.0, z: p[1] + 0.937 * 1.0, y: g0 + 2.6, w: 2.6, d: 2.0, h: 0.35, rotY: -Math.atan2(0.35, 0.937), color: '#d9d2c4', bottom: true });
        gb.box({ x: p[0] - 0.35 * 1.0, z: p[1] + 0.937 * 1.0, y: g0 + 2.52, w: 2.0, d: 1.6, h: 0.08, rotY: -Math.atan2(0.35, 0.937), color: '#ffe2b0', emit: 1, noSnow: true, cap: false, bottom: true });
      }
      group.add(kit.mesh(gb));
    }
  }

  return { object: group, colliders, spots };
}
