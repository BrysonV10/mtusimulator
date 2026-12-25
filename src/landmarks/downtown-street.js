// The street itself, downtown Houghton: Shelden, Montezuma and College Avenues from the lift bridge to campus.
// No buildings here, only what stands on (or is painted on) the street. Photo references: data/raw/photos/downtown-street/SOURCES.md
//
// Photo-backed
//   Shelden Ave roadway   brick from Franklin Square to the bridge (2010 MDOT streetscape); wet red-brown under salt and tyre tracks,
//                         one dashed white line, two lanes both running WEST, parallel parking on both sides (photos + OSM parking:both).
//   Twin-globe lamps      black post on a drum base, crossarm across the street, two hanging white globes, three finials; some with a
//                         wreath and red bow, some with a lit snowflake, all wound with lights. Street names on black blades.
//   Isle Royale St        the only signalled corner downtown: yellow heads and a ONE WAY box on span wire between grey poles.
//   Lantern lamps         College Ave and Franklin Square. Wooden utility poles with cobra heads: Montezuma Ave.
//   Shields, US 41 / M 26 assembly and the "14-0 on bridge" diamond by the Ambassador; SOUTH 41 on Montezuma.
//   The Miner (E. Biesiot, 1979) striding with lunch pail and pick on a boulder; Civil War soldier, name wall and benches at the
//   Veterans Memorial; town clock; round planters; mesh benches; mailboxes at the Douglass House; hydrants with tall markers.
// Inferred: exact spots of furniture, clock, field gun and sign wall; car mix; which lamps carry wreaths or snowflakes.
// Left out on purpose: lights strung over Shelden and banners on its lamps (no photo of today's street shows them); the covered
// skywalks (removed 2006-2009).
import { makeStreet } from './storefront.js';

export const meta = { id: 'downtown-street', name: 'Shelden, Montezuma and College Avenues', replaces: [] };

// Shelden cross-section, metres of z. Fronts stand at about -317.1 (north) and -300 (south).
const NC = -314.3, SC = -302.9, WEST = -1944, EAST = -1172;
const INK = '#17191c', IRON = { color: INK, noSnow: true }, GREY = { color: '#8b9094', noSnow: true }, SNOW = { color: '#f3f6fb' };
// name, x, has a leg to the south / north, x of the painted crossings over Shelden
const CROSS = [
  { n: 'BRIDGE ST', x: -1939, s: 1, w: [-1927.2] }, { n: 'QUINCY ST', x: -1844, s: 1, k: 1, w: [-1831] },
  { n: 'PEWABIC ST', x: -1748.2, s: 1, w: [-1735] }, { n: 'DODGE ST', x: -1653, s: 1, w: [-1641.9] },
  { n: 'HURON ST', x: -1559.4, s: 1, k: 1, w: [-1546.7] }, { n: 'ISLE ROYALE ST', x: -1465.2, s: 1, k: 1, w: [-1475.7, -1454.4] },
  { n: 'PORTAGE ST', x: -1372.2, s: 1, w: [-1359.2] }, { n: 'FRANKLIN ST', x: -1161, s: 1, k: 1, w: [] },
];

export function build(kit) {
  const { THREE } = kit, S = makeStreet(kit), { b, colliders, signQuad } = S, H = kit.heightAt;
  let seed = 41; const rnd = () => { seed = Math.imul(seed ^ (seed >>> 15), 0x2c1b3c6d) + 0x9e3779b9 | 0; const t = Math.imul(seed ^ (seed >>> 13), 0x297a2d39); return ((t ^ (t >>> 16)) >>> 0) / 4294967296; };
  const pick = (a) => a[Math.floor(rnd() * a.length)];

  // ------------------------------------------------------------------------------------------ geometry helpers
  // tapered tube between two points
  function limb(p, q, r0, r1, seg, o, caps = false) {
    const A = new THREE.Vector3(...p), D = new THREE.Vector3(...q).sub(A); if (D.lengthSq() < 1e-8) return; D.normalize();
    const X = new THREE.Vector3(Math.abs(D.y) > 0.9 ? 1 : 0, Math.abs(D.y) > 0.9 ? 0 : 1, 0).cross(D).normalize(), Y = D.clone().cross(X);
    const at = (c, r, i) => { const a = i / seg * Math.PI * 2, u = Math.cos(a) * r, v = Math.sin(a) * r; return [c[0] + X.x * u + Y.x * v, c[1] + X.y * u + Y.y * v, c[2] + X.z * u + Y.z * v]; };
    for (let i = 0; i < seg; i++) {
      const a = at(p, r0, i), c = at(p, r0, i + 1), d = at(q, r1, i + 1), e = at(q, r1, i);
      b.quad(a, c, d, e, o); if (caps) { b.tri(q, e, d, o); b.tri(p, c, a, o); }
    }
  }
  const post = (x, y, z, r, h, o = GREY, seg = 6) => b.cylinder({ x, y, z, r, h, seg, ...o });
  const ball = (x, y, z, r, o, m = 7, n = 4) => b.geometry(new THREE.SphereGeometry(r, m, n), o, new THREE.Matrix4().makeTranslation(x, y, z));
  // local frame at (x, y, z), +l forward along yaw direction d = [dx, dz], +s to its right
  const frame = (x, y, z, d) => (l, v, s) => [x + d[0] * l - d[1] * s, y + v, z + d[1] * l + d[0] * s];
  const right = (n) => [n[1], -n[0]];
  const boxRing = (x, z, d, hl, hw) => [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([a, c]) => [x + d[0] * hl * a - d[1] * hw * c, z + d[1] * hl * a + d[0] * hw * c]);
  const solid = (ring, bottom, top) => colliders.push({ ring, bottom, top, tag: 'downtown-street' });
  const near = [];
  function clear(x, z, r) { // no building within r
    for (const c of kit.game.buildings.near(x, z, near)) {
      if (x < c.minx - r || x > c.maxx + r || z < c.minz - r || z > c.maxz + r) continue;
      let inside = false; const R = c.ring;
      for (let i = 0, j = R.length - 1; i < R.length; j = i++) {
        const [ax, az] = R[j], [bx, bz] = R[i], L2 = (bx - ax) ** 2 + (bz - az) ** 2 || 1e-9, t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / L2));
        if (Math.hypot(x - ax - (bx - ax) * t, z - az - (bz - az) * t) < r) return false;
        if ((az > z) !== (bz > z) && x < (bx - ax) * (z - az) / (bz - az) + ax) inside = !inside;
      }
      if (inside) return false;
    }
    return true;
  }
  const lines = kit.game.world.roads.map(r => ({ r, pts: Array.from({ length: r.p.length / 2 }, (_, i) => [r.p[2 * i] / 10, r.p[2 * i + 1] / 10]) }))
    .filter(l => l.pts.some(([x, z]) => x > -2160 && x < -380 && z > -350 && z < -120));
  function offPaving(x, z, m = 0.4) { // metres clear of every road and of the middle of every walk
    for (const { r, pts } of lines) for (let i = 1; i < pts.length; i++) {
      const [ax, az] = pts[i - 1], [bx, bz] = pts[i], L2 = (bx - ax) ** 2 + (bz - az) ** 2 || 1e-9, t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / L2));
      if (Math.hypot(x - ax - (bx - ax) * t, z - az - (bz - az) * t) < r.w / 2 + m) return false;
    }
    return true;
  }

  // ------------------------------------------------------------------------------------------ paving: one draped, textured mesh
  // Every polygon is cut along the terrain's own triangles, so it neither sinks nor floats.
  const G = kit.game.terrain.g, pp = [], pn = [], pu = [];
  function clip(poly, a, c, k) { // keep a*x + c*z <= k
    const out = [];
    for (let i = 0; i < poly.length; i++) {
      const p = poly[i], q = poly[(i + 1) % poly.length], dp = a * p[0] + c * p[1] - k, dq = a * q[0] + c * q[1] - k;
      if (dp <= 0) out.push(p);
      if (dp * dq < 0) { const t = dp / (dp - dq); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); }
    }
    return out;
  }
  function drape(poly, uv, lift) {
    if (typeof uv !== 'function') { const { a, c } = uv, x0 = Math.min(...poly.map(p => p[0])), w = Math.max(...poly.map(p => p[0])) - x0 || 1; uv = (x, z) => [(a + 8 + (c - a - 16) * (x - x0) / w) / TW, z / 34 + x0 * 0.137]; }
    const s = G.step, xs = poly.map(p => p[0]), zs = poly.map(p => p[1]);
    for (let j = Math.floor((Math.min(...xs) - G.x0) / s); j <= Math.floor((Math.max(...xs) - G.x0) / s); j++)
      for (let i = Math.floor((Math.min(...zs) - G.z0) / s); i <= Math.floor((Math.max(...zs) - G.z0) / s); i++) {
        const x = G.x0 + j * s, z = G.z0 + i * s;
        let cell = clip(clip(clip(clip(poly, -1, 0, -x), 1, 0, x + s), 0, -1, -z), 0, 1, z + s); if (cell.length < 3) continue;
        for (const sg of [1, -1]) {
          const t = clip(cell, -sg, sg, sg * (z - x)); if (t.length < 3) continue;
          const v = t.map(([a, c]) => [a, H(a, c) + lift, c]);
          for (let k = 1; k < v.length - 1; k++) {
            let q = [0, k, k + 1], A = v[0], B = v[k], C = v[k + 1];
            const ux = B[0] - A[0], uy = B[1] - A[1], uz = B[2] - A[2], wx = C[0] - A[0], wy = C[1] - A[1], wz = C[2] - A[2];
            let n = [uy * wz - uz * wy, uz * wx - ux * wz, ux * wy - uy * wx]; const L = Math.hypot(...n); if (L < 1e-6) continue;
            if (n[1] < 0) { q = [0, k + 1, k]; n = n.map(e => -e); }
            for (const e of q) { pp.push(...v[e]); pn.push(n[0] / L, n[1] / L, n[2] / L); pu.push(...uv(t[e][0], t[e][1])); }
          }
        }
      }
  }
  const TW = 1280, TH = 2048, RW = SC - NC, TV = TH / (1024 / RW); // texture: 1024 px of brick across, TV metres long
  const col = (a, c) => ({ a, c });
  const WHITE = col(1152, 1208), YELLOW = col(1216, 1272);
  function pavingTexture() {
    const cv = document.createElement('canvas'); cv.width = TW; cv.height = TH; const c = cv.getContext('2d');
    c.fillStyle = '#5b4a45'; c.fillRect(0, 0, TW, TH);
    // stretcher bond, bricks lying across the street
    const cw = 1024 / 57, rh = TH / 228, tones = ['#80594f', '#77544b', '#8a6156', '#6d5049', '#7d6058', '#886a60', '#735d57'];
    for (let r = 0; r < 228; r++) for (let i = -1; i < 57; i++) { c.fillStyle = pick(tones); c.fillRect((i + (r % 2) / 2) * cw + 0.8, r * rh + 0.8, cw - 1.6, rh - 1.6); }
    const m = 1024 / RW, wrap = (x, y, w, h, a, style, rot) => { for (const dy of [-TH, 0, TH]) { c.save(); c.globalAlpha = a; c.translate(x, y + dy); c.rotate(rot); c.scale(w, h); const g = c.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, `rgba(${style},1)`); g.addColorStop(1, `rgba(${style},0)`); c.fillStyle = g; c.fillRect(-1, -1, 2, 2); c.restore(); } };
    c.save(); c.beginPath(); c.rect(0, 0, 1024, TH); c.clip();
    // salt film, wet wheel tracks, ploughed slush in the parking lanes
    for (let i = 0; i < 90; i++) wrap(rnd() * 1024, rnd() * TH, 40 + rnd() * 110, 120 + rnd() * 320, 0.10 + rnd() * 0.14, '184,176,174', (rnd() - 0.5) * 0.2);
    for (const lane of [3.75, 7.65]) for (const o of [-0.85, 0.85]) for (let k = 0; k < 4; k++) {
      const x = (lane + o + (rnd() - 0.5) * 0.35) * m, w = (0.14 + rnd() * 0.12) * m, g = c.createLinearGradient(x - w * 2, 0, x + w * 2, 0);
      g.addColorStop(0, 'rgba(52,40,40,0)'); g.addColorStop(0.5, 'rgba(58,44,42,0.13)'); g.addColorStop(1, 'rgba(52,40,40,0)'); c.fillStyle = g; c.fillRect(x - w * 2, 0, w * 4, TH);
    }
    for (const side of [0, 1]) for (let i = 0; i < 95; i++) {
      const d = Math.pow(rnd(), 1.7) * 2.0 * m; wrap(side ? 1024 - d : d, rnd() * TH, 14 + rnd() * 34, 40 + rnd() * 130, 0.35 + rnd() * 0.5, pick(['226,229,236', '205,208,214', '240,243,249']), (rnd() - 0.5) * 0.25);
    }
    c.restore();
    c.fillStyle = '#9da0a3'; c.fillRect(1024, 0, 124, TH);
    for (let i = 0; i < 2600; i++) { c.fillStyle = pick(['rgba(132,136,140,.16)', 'rgba(206,210,214,.2)', 'rgba(226,230,236,.2)']); c.fillRect(1026 + rnd() * 120, rnd() * TH, 2 + rnd() * 10, 2 + rnd() * 14); }
    for (const [x, bg] of [[1148, '#d9dadb'], [1212, '#c9a23a']]) { c.fillStyle = bg; c.fillRect(x, 0, 68, TH); for (let i = 0; i < 900; i++) { c.fillStyle = 'rgba(110,110,114,.35)'; c.fillRect(x + rnd() * 68, rnd() * TH, 2 + rnd() * 12, 2 + rnd() * 7); } }
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
  }
  const rect = (x0, x1, z0, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
  drape(rect(WEST, EAST, NC, SC), (x, z) => [Math.min(1022, Math.max(2, (z - NC) / RW * 1024)) / TW, x / TV], 0.03);

  for (const x of [WEST, EAST - 0.45]) drape(rect(x, x + 0.45, NC, SC), (a, c) => [(1040 + (a - x) * 180) / TW, c / TV], 0.045); // concrete headers

  // painted line along a polyline at sideways offset off (+ = right of travel), width w, dash/gap metres
  function stripe(pts, off, w, uv, dash = 0, gap = 0, x0 = -1e9, x1 = 1e9) {
    let s = 0; const P = [];
    for (let i = 1; i < pts.length; i++) {
      const [ax, az] = pts[i - 1], [bx, bz] = pts[i], L = Math.hypot(bx - ax, bz - az); if (L < 0.01) continue;
      const d = [(bx - ax) / L, (bz - az) / L];
      P.push({ a: [ax, az], d, s, L }); s += L;
    }
    const per = dash ? dash + gap : s;
    for (let u = 0; u < s; u += per) for (const g of P) {
      const e0 = Math.max(u, g.s), e1 = Math.min(u + (dash || s), g.s + g.L); if (e1 - e0 < 0.02) continue;
      const q = (t, o) => [g.a[0] + g.d[0] * (t - g.s) - g.d[1] * o, g.a[1] + g.d[1] * (t - g.s) + g.d[0] * o];
      const m = q((e0 + e1) / 2, off); if (m[0] < x0 || m[0] > x1) continue;
      drape([q(e0, off - w / 2), q(e1, off - w / 2), q(e1, off + w / 2), q(e0, off + w / 2)], uv, 0.05);
    }
  }
  // ladder crossing from kerb A to kerb B
  function ladder(ax, az, bx, bz, wide = 2.4, bars = true) {
    const L = Math.hypot(bx - ax, bz - az), d = [(bx - ax) / L, (bz - az) / L], q = (t, o) => [ax + d[0] * t - d[1] * o, az + d[1] * t + d[0] * o];
    const bar = (t0, t1, o0, o1) => drape([q(t0, o0), q(t1, o0), q(t1, o1), q(t0, o1)], WHITE, 0.05);
    for (const o of [-wide / 2, wide / 2]) bar(0, L, o - 0.1, o + 0.1);
    if (bars) { const n = Math.floor((L - 0.4) / 1.15); for (let i = 0; i < n; i++) { const t = (L - (n - 1) * 1.15) / 2 + i * 1.15; bar(t - 0.24, t + 0.24, -wide / 2, wide / 2); } }
  }
  stripe([[EAST, (NC + SC) / 2], [WEST + 6, (NC + SC) / 2]], 0, 0.12, WHITE, 3, 7.5);
  for (const k of CROSS) {
    for (const x of k.w) ladder(x, NC + 0.3, x, SC - 0.3);
    if (k.s && k.x < -1200) ladder(k.x - 4, SC + 1.3, k.x + 4, SC + 1.3, 2.2);
    if (k.k && k.x < -1200) ladder(k.x - 3.9, NC - 1.3, k.x + 3.9, NC - 1.3, 2.2);
  }
  ladder(-1165.5, -314.6, -1156.5, -311.8); ladder(-1103, -275.4, -1099, -281.6); ladder(-1094, -262.4, -1093.7, -256.4);
  // Montezuma: two eastbound lanes. College: two-way with a centre turn lane.
  const MZ = [[-2075.6, -230.1], [-1938.3, -228.3], [-1844.1, -227.5], [-1559.9, -227.8], [-1466.1, -228.5], [-1372.3, -231.8], [-1337.3, -237.9], [-1307.2, -244.8], [-1281.4, -249.3], [-1261.4, -251.7], [-1240.7, -253.4], [-1172, -256.3]];
  const CO = [[-1045.9, -257.6], [-1001.8, -248.5], [-878.4, -221.4], [-868.4, -219.5], [-833.7, -213.6], [-672.4, -192.1], [-517.8, -170.7], [-488, -164.1]];
  stripe(MZ, 0, 0.12, WHITE, 3, 9);
  for (const s of [-1, 1]) { stripe(CO, 1.75 * s, 0.12, YELLOW); stripe(CO, 1.45 * s, 0.12, YELLOW, 3, 9); stripe(CO, 6.0 * s, 0.1, WHITE); }
  for (const x of [-2050.8, -1950.5, -1852.7, -1739.2, -1665.8, -1646.8, -1567.1, -1551.5]) { const z = x < -1938 ? -229.2 : -227.9; ladder(x, z - 4.2, x, z + 4.2); }
  ladder(-938, -241, -937, -229, 2.6, false); ladder(-1003.5, -254.5, -1000, -242.6, 2.6, false);

  // ------------------------------------------------------------------------------------------ kerbs and the ploughed ridge on them
  const inLeg = (x, side) => CROSS.some(k => (side < 0 ? k.k : k.s) && Math.abs(x - k.x) < 4.6);
  const atCross = (x) => CROSS.some(k => k.w.some(w => Math.abs(x - w) < 1.9)) || Math.abs(x + 1245) < 3.2;
  for (const side of [-1, 1]) {
    const kz = side < 0 ? NC : SC;
    let run = null; const flush = (x) => { if (run != null && x - run > 0.5) drape(side < 0 ? rect(run, x, NC - 0.75, NC) : rect(run, x, SC, SC + 0.75), (a, c) => [(1036 + Math.abs(c - kz) * 110) / TW, a / TV], 0.045); run = null; };
    for (let x = WEST; x <= EAST; x += 2) {
      if (inLeg(x + 1, side)) { flush(x); continue; }
      run ??= x;
      const y0 = H(x, kz), y1 = H(x + 2, kz), f = [0, 0.14 * -side];
      if (!atCross(x + 1)) { // granite kerb, 10 cm proud
        const p = (a, y, o) => [a, y, kz + o];
        const A = p(x, y0 + 0.1, 0), B = p(x + 2, y1 + 0.1, 0), C = p(x + 2, y1 + 0.1, f[1] * -1), D = p(x, y0 + 0.1, f[1] * -1), E = p(x, y0 - 0.05, 0), F = p(x + 2, y1 - 0.05, 0), o = { color: '#a9abad', noSnow: true };
        if (side < 0) { b.quad(D, A, B, C, o); b.quad(E, F, B, A, o); } else { b.quad(A, D, C, B, o); b.quad(F, E, A, B, o); }
      }
    }
    flush(EAST);
    ridge(side);
  }
  function ridge(side) {
    const z0 = side < 0 ? NC - 0.32 : SC + 0.32, off = [-0.5, -0.2, 0.16, 0.5], shp = [0, 0.85, 1, 0];
    const cl = new THREE.Color('#eef2f8'), dk = new THREE.Color('#c2c5ca');
    let prev = null, amp = 0.3;
    for (let x = WEST + 6; x <= EAST - 4; x += 2.1) {
      const stop = inLeg(x, side) || atCross(x) || inLeg(x + 2.1, side) || atCross(x + 2.1) || (Math.sin(x * 0.37 + side) > 0.93);
      amp = amp * 0.6 + (0.12 + rnd() * 0.42) * 0.4;
      const h = stop || !prev ? 0 : amp, ring = off.map((o, i) => { const z = z0 + o * (0.85 + rnd() * 0.3); return [x + (rnd() - 0.5) * 0.3, H(x, z) + h * shp[i] * (0.85 + rnd() * 0.3) - (shp[i] ? 0 : 0.03), z]; });
      if (prev && (h || prev.h)) for (let i = 0; i < 3; i++) {
        const nz = (i, hh) => { const s = [-1, -0.55, 0.45, 1][i] * Math.min(1.4, hh * 3); const L = Math.hypot(1, s); return [0, 1 / L, s / L]; };
        const v = [[prev.r[i], nz(i, prev.h), i], [prev.r[i + 1], nz(i + 1, prev.h), i + 1], [ring[i + 1], nz(i + 1, h), i + 1], [ring[i], nz(i, h), i]];
        for (const k of [0, 1, 2, 0, 2, 3]) { const [p, n, j] = v[k], c = shp[j] ? cl : dk; b.pos.push(...p); b.nor.push(...n); b.col.push(c.r, c.g, c.b); b.win.push(0, 0, 0, 0); b.uv2.push(0, 0); b.emi.push(0); b.nos.push(1); }
      }
      prev = { r: ring, h };
    }
  }
  // soft heap of shovelled snow
  function heap(x, z, rx, rz, h, seg = 9) {
    const y = H(x, z), c = new THREE.Color('#f1f4fa'), w = Array.from({ length: seg }, () => 0.8 + rnd() * 0.35);
    const at = (r, i) => { const a = (i % seg) / seg * Math.PI * 2, k = r * w[i % seg], px = x + Math.cos(a) * rx * k, pz = z + Math.sin(a) * rz * k; return { p: [px, (r === 1 ? H(px, pz) - 0.04 : y + h * 0.72), pz], n: [Math.cos(a) * 0.75 * r, 0.7, Math.sin(a) * 0.75 * r] }; };
    const top = { p: [x, y + h, z], n: [0, 1, 0] }, put = (...v) => { for (const { p, n } of v) { b.pos.push(...p); b.nor.push(...n); b.col.push(c.r, c.g, c.b); b.win.push(0, 0, 0, 0); b.uv2.push(0, 0); b.emi.push(0); b.nos.push(1); } };
    for (let i = 0; i < seg; i++) { const a = at(0.55, i), d = at(0.55, i + 1), e = at(1, i), f = at(1, i + 1); put(top, d, a); put(a, d, f); put(a, f, e); }
  }

  // ------------------------------------------------------------------------------------------ signs
  const cells = new Map();
  const cell = (key, w, h, o) => { if (!cells.has(key)) cells.set(key, S.textCell(w, h, { res: 150, ...o })); return cells.get(key); };
  // sign face centred at (x, y, z), facing n = [nx, nz]; sides = polygon of the back plate (4 = rectangle, 45 = diamond, 8, 16)
  function face(x, y, z, n, w, h, key, o, plate = 4) {
    const r = cell(key, w, h, o); if (!r) return; const t = right(n), v = (u, k, d) => [x + t[0] * u + n[0] * d, y + k, z + t[1] * u + n[1] * d];
    signQuad([v(-w / 2, -h / 2, 0.025), v(w / 2, -h / 2, 0.025), v(w / 2, h / 2, 0.025), v(-w / 2, h / 2, 0.025)], r);
    const N = plate === 45 ? 4 : plate, a0 = plate === 4 ? Math.PI / 4 : plate === 45 ? 0 : Math.PI / N, k = plate === 4 ? Math.SQRT1_2 : 0.5;
    const P = Array.from({ length: N }, (_, i) => { const a = a0 + i / N * 2 * Math.PI; return v(Math.cos(a) * w * k, Math.sin(a) * h * k, 0.01); });
    for (let i = 1; i < N - 1; i++) b.tri(P[0], P[i + 1], P[i], GREY);
  }
  const blank = 'rgba(0,0,0,0)', font = (p, w = 800) => `${w} ${p}px Archivo, Arial, sans-serif`;
  const T = (c, t, x, y, p, col = '#111', w = 800) => { c.fillStyle = col; c.font = font(p, w); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, x, y); };
  const arrow = (c, x, y, r, a, col) => { c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = col; c.beginPath(); for (const [i, j] of [[0, -1], [0.62, -0.25], [0.2, -0.32], [0.2, 1], [-0.2, 1], [-0.2, -0.32], [-0.62, -0.25]]) c.lineTo(i * r, j * r); c.fill(); c.restore(); };
  const US41 = { bg: '#121212', draw: (c, W, Hh) => {
    c.fillStyle = '#fff'; c.beginPath(); c.moveTo(W * .5, Hh * .1); c.quadraticCurveTo(W * .36, Hh * .16, W * .2, Hh * .08); c.quadraticCurveTo(W * .1, Hh * .22, W * .1, Hh * .3); c.bezierCurveTo(W * .2, Hh * .5, W * 0, Hh * .62, W * .14, Hh * .78); c.quadraticCurveTo(W * .26, Hh * .9, W * .5, Hh * .95);
    c.quadraticCurveTo(W * .74, Hh * .9, W * .86, Hh * .78); c.bezierCurveTo(W, Hh * .62, W * .8, Hh * .5, W * .9, Hh * .3); c.quadraticCurveTo(W * .9, Hh * .22, W * .8, Hh * .08); c.quadraticCurveTo(W * .64, Hh * .16, W * .5, Hh * .1); c.fill(); T(c, '41', W / 2, Hh * .54, Hh * .52); } };
  const M26 = { bg: '#121212', draw: (c, W, Hh) => { c.fillStyle = '#fff'; c.beginPath(); c.moveTo(W / 2, Hh * .04); c.lineTo(W * .96, Hh / 2); c.lineTo(W / 2, Hh * .96); c.lineTo(W * .04, Hh / 2); c.fill(); T(c, 'M', W / 2, Hh * .25, Hh * .2); T(c, '26', W / 2, Hh * .56, Hh * .4); } };
  const plateO = (t) => ({ bg: '#f2f2ee', border: '#111', fg: '#111', text: t });
  const dirO = (a) => ({ bg: '#f2f2ee', border: '#111', draw: (c, W, Hh) => arrow(c, W / 2, Hh / 2, Hh * .36, a, '#111') });
  // stack of [w, h, key, options] from the top down on one post
  function assembly(x, z, n, top, stack, o = GREY) {
    const y = H(x, z); post(x - n[0] * 0.05, y - 0.3, z - n[1] * 0.05, 0.04, top + 0.35, o, 5); let k = y + top;
    for (const [w, h, key, q, pl] of stack) { face(x, k - h / 2, z, n, w, h, key, q, pl); k -= h + 0.03; }
  }
  const ONEWAY = (dir) => [0.95, 0.32, 'ow' + dir, { bg: '#111', draw: (c, W, Hh) => { // dir -1 = arrow to the reader's left
    c.fillStyle = '#fff'; c.save(); c.translate(W / 2, Hh / 2); c.scale(dir, 1); c.beginPath(); for (const [i, j] of [[-.46, -.24], [.22, -.24], [.22, -.42], [.47, 0], [.22, .42], [.22, .24], [-.46, .24]]) c.lineTo(i * W, j * Hh); c.fill(); c.restore(); T(c, 'ONE WAY', W / 2 - dir * W * .1, Hh * .53, Hh * .34); } }];
  const DNE = [0.75, 0.75, 'dne', { bg: '#f4f4f2', draw: (c, W, Hh) => { c.fillStyle = '#b3202a'; c.beginPath(); c.arc(W / 2, Hh / 2, W * .47, 0, 7); c.fill(); T(c, 'DO NOT', W / 2, Hh * .3, Hh * .13, '#fff'); T(c, 'ENTER', W / 2, Hh * .71, Hh * .13, '#fff'); c.fillStyle = '#fff'; c.fillRect(W * .16, Hh * .43, W * .68, Hh * .14); } }];

  // ------------------------------------------------------------------------------------------ lamps
  const pools = [];
  const GLOBE = { color: '#fffaf0', emit: 0.95, noSnow: true }, SPARK = { color: '#ffe2ad', emit: 1, noSnow: true };
  function wreath(x, y, z, n, r, seg = 8) {
    const t = right(n), v = (a, d = 0) => [x + t[0] * Math.cos(a) * r + n[0] * d, y + Math.sin(a) * r, z + t[1] * Math.cos(a) * r + n[1] * d], o = { color: '#29452f' };
    for (let i = 0; i < seg; i++) limb(v(i / seg * 6.2832), v((i + 1) / seg * 6.2832), r * 0.27, r * 0.27, 3, o);
    const red = { color: '#b3222b', noSnow: true }, q = (u, k) => [x + t[0] * u + n[0] * r * 0.3, y + r + k, z + t[1] * u + n[1] * r * 0.3];
    for (const s of [-1, 1]) for (const [a, c, d] of [[[0, 0], [s * r * .55, r * .3], [s * r * .55, -r * .2]], [[0, 0], [s * r * .12, -r * .7], [s * r * .38, -r * .62]]]) { const p = [q(...a), q(...c), q(...d)]; if (s < 0) p.reverse(); b.tri(...p, red); }
  }
  // Shelden twin-globe lamp; arms cross the street direction (d = unit vector of the arms)
  function twin(x, z, d, deco, name) {
    const y = H(x, z) - 0.15; pools.push([x, z]);
    b.cylinder({ x, y, z, r: 0.31, h: 0.85, seg: 6, ...IRON }); b.cylinder({ x, y: y + 0.85, z, r: 0.2, rTop: 0.11, h: 0.4, seg: 6, capTop: false, ...IRON });
    b.cylinder({ x, y: y + 1.25, z, r: 0.1, rTop: 0.075, h: 3.95, seg: 6, capTop: false, ...IRON });
    const top = y + 5.2, at = (u, v) => [x + d[0] * u, top + v, z + d[1] * u];
    limb(at(-0.95, 0.05), at(0.95, 0.05), 0.085, 0.085, 4, IRON, true); limb(at(-0.5, 0), at(0, -0.32), 0.05, 0.09, 4, IRON); limb(at(0.5, 0), at(0, -0.32), 0.05, 0.09, 4, IRON);
    for (const s of [-0.85, 0, 0.85]) { const p = at(s, 0.1); b.cylinder({ x: p[0], y: p[1], z: p[2], r: 0.08, rTop: 0.02, h: s ? 0.28 : 0.4, seg: 5, capTop: false, ...IRON }); }
    for (const s of [-0.85, 0.85]) { const p = at(s, -0.3); b.cylinder({ x: p[0], y: p[1], z: p[2], r: 0.17, rTop: 0.05, h: 0.3, seg: 6, capTop: false, ...IRON }); ball(p[0], p[1] - 0.17, p[2], 0.23, GLOBE); }
    // lights wound round the post
    for (let i = 0; i < 7; i++) { const a = i * 2.1, k = y + 1.5 + i * 0.46; b.cylinder({ x: x + Math.cos(a) * 0.11, y: k, z: z + Math.sin(a) * 0.11, r: 0.03, rTop: 0, h: 0.06, seg: 3, ...SPARK }); }
    const n = [-d[1], d[0]];
    if (deco === 'wreath') for (const s of [-1, 1]) wreath(x + n[0] * 0.14 * s, top - 0.75, z + n[1] * 0.14 * s, [n[0] * s, n[1] * s], 0.36);
    if (deco === 'flake') for (let i = 0; i < 6; i++) { const a = i / 6 * 6.2832 + 0.26, r = 0.42, c = [x + n[0] * 0.13, y + 3.4, z + n[1] * 0.13], q = [c[0] + d[0] * Math.cos(a) * r, c[1] + Math.sin(a) * r, c[2] + d[1] * Math.cos(a) * r]; limb(c, q, 0.022, 0.022, 3, { color: '#eef4ff', emit: 0.9, noSnow: true }); }
    if (name) { // black blade over the kerb, read from both directions along the street
      const s = z < -308 ? 1 : -1, w = Math.min(1.5, 0.45 + name.length * 0.083), c = [x + d[0] * s * (w / 2 + 0.14), y + 3.95, z + d[1] * s * (w / 2 + 0.14)];
      for (const k of [-1, 1]) face(c[0] + n[0] * k * 0.01, c[1], c[2] + n[1] * k * 0.01, [n[0] * k, n[1] * k], w, 0.24, name, { res: 220, bg: '#101312', fg: '#d9e6c8', border: '#3c4540', text: name });
    }
  }
  // College Avenue / Franklin Square lantern
  function lantern(x, z, base = INK) {
    pools.push([x, z]); const y = H(x, z) - 0.2, o = { color: base, noSnow: true };
    b.cylinder({ x, y, z, r: 0.2, rTop: 0.15, h: 0.95, seg: 6, ...o }); b.cylinder({ x, y: y + 0.95, z, r: 0.085, rTop: 0.06, h: 2.85, seg: 5, ...o });
    b.cylinder({ x, y: y + 3.8, z, r: 0.12, rTop: 0.21, h: 0.52, seg: 6, capTop: false, capBottom: true, ...GLOBE });
    b.cylinder({ x, y: y + 4.32, z, r: 0.27, rTop: 0.07, h: 0.25, seg: 6, color: INK }); b.cylinder({ x, y: y + 4.57, z, r: 0.04, rTop: 0, h: 0.28, seg: 4, ...IRON });
  }

  // ------------------------------------------------------------------------------------------ cars
  const PAINT = ['#23272d', '#3b4148', '#7c8288', '#b9bdc1', '#d7d9da', '#1f3350', '#7a2026', '#a92a2a', '#39473d', '#54402f', '#4a6280', '#14161a'];
  const KIND = { // lower body stations [l, yBottom, yTop, halfWidth]; cabin [rear base, front base, rear roof, front roof, belt, roof]
    sedan: { r: 0.33, w: 0.9, body: [[-2.35, .42, .86, .78], [-2.2, .26, 1.0, .87], [-1.3, .24, 1.0, .9], [.95, .24, .97, .9], [1.95, .26, .86, .86], [2.35, .4, .68, .74]], cab: [-1.75, 1.1, -1.0, .25, .98, 1.45], ax: [-1.38, 1.4] },
    suv: { r: 0.37, w: 0.94, body: [[-2.32, .45, 1.05, .84], [-2.22, .32, 1.1, .92], [-1.2, .3, 1.1, .94], [1.0, .3, 1.08, .94], [2.0, .32, .98, .9], [2.35, .46, .8, .78]], cab: [-2.2, 1.2, -1.95, .4, 1.08, 1.74], ax: [-1.4, 1.42] },
    hatch: { r: 0.32, w: 0.88, body: [[-2.0, .42, .95, .78], [-1.9, .26, 1.0, .86], [-1.0, .24, 1.0, .88], [.95, .24, .97, .88], [1.75, .26, .88, .84], [2.05, .4, .7, .74]], cab: [-1.88, 1.15, -1.5, .2, .98, 1.5], ax: [-1.22, 1.25] },
    truck: { r: 0.41, w: 0.98, body: [[-2.85, .5, 1.12, .92], [-2.75, .42, 1.18, .97], [-1.0, .4, 1.18, .98], [1.2, .4, 1.16, .98], [2.45, .42, 1.1, .95], [2.8, .52, .95, .86]], cab: [-.75, 1.4, -.55, .6, 1.16, 1.88], ax: [-1.75, 1.75] },
  };
  function car(x, z, d, kind, color, snow) {
    const K = KIND[kind], gf = H(x + d[0] * K.ax[1], z + d[1] * K.ax[1]), gr = H(x + d[0] * K.ax[0], z + d[1] * K.ax[0]), sl = (gf - gr) / (K.ax[1] - K.ax[0]), g0 = gr - sl * K.ax[0] + 0.03;
    const P = (l, v, s) => [x + d[0] * l - d[1] * s, g0 + sl * l + v, z + d[1] * l + d[0] * s], o = { color, noSnow: !snow }, B = K.body;
    // quad seen from +s side for side = 1
    const side = (s, q, m) => { const p = q.map(([l, v, w]) => P(l, v, w * s)); if (s > 0) b.quad(p[0], p[1], p[2], p[3], m); else b.quad(p[3], p[2], p[1], p[0], m); };
    const DK = { color: '#16181b', noSnow: true };
    for (let i = 1; i < B.length; i++) {
      const [l0, a0, t0, w0] = B[i - 1], [l1, a1, t1, w1] = B[i];
      for (const s of [1, -1]) { side(s, [[l1, t1, w1], [l0, t0, w0], [l0, a0 + 0.14, w0], [l1, a1 + 0.14, w1]], { ...o, noSnow: true }); side(s, [[l1, a1 + 0.14, w1], [l0, a0 + 0.14, w0], [l0, a0, w0 - 0.05], [l1, a1, w1 - 0.05]], DK); }
      b.quad(P(l0, t0, w0), P(l1, t1, w1), P(l1, t1, -w1), P(l0, t0, -w0), o);
    }
    const e = B[B.length - 1], r = B[0];
    b.quad(P(e[0], e[1], e[3]), P(e[0], e[1], -e[3]), P(e[0], e[2], -e[3]), P(e[0], e[2], e[3]), { ...o, noSnow: true });
    b.quad(P(e[0] + .012, e[1] + .02, e[3] - .1), P(e[0] + .012, e[1] + .02, .1 - e[3]), P(e[0] + .012, e[2] - .1, .36 - e[3]), P(e[0] + .012, e[2] - .1, e[3] - .36), DK);
    b.quad(P(r[0], r[1], -r[3]), P(r[0], r[1], r[3]), P(r[0], r[2], r[3]), P(r[0], r[2], -r[3]), { ...o, noSnow: true });
    for (const s of [1, -1]) {
      const lamp = (l, v, h, i, w, m, f) => { const q = [P(l, v, s * i), P(l, v, s * w), P(l, v + h, s * w), P(l, v + h, s * i)]; if (s * f > 0) q.reverse(); b.quad(...q, m); };
      lamp(e[0] + 0.015, e[2] - 0.2, 0.15, e[3] - 0.32, e[3] - 0.03, { color: '#e9edf0', noSnow: true }, 1);
      lamp(r[0] - 0.015, r[2] - 0.32, 0.22, r[3] - 0.26, r[3] - 0.02, { color: '#a3161c', noSnow: true, emit: 0.12 }, -1);
    }
    b.quad(P(r[0] - 0.02, .62, -.22), P(r[0] - 0.02, .62, .22), P(r[0] - 0.02, .74, .22), P(r[0] - 0.02, .74, -.22), { color: '#dfe5ea', noSnow: true });
    // cabin
    const [c0, c1, t0, t1, belt, roof] = K.cab, wb = K.w - 0.05, wt = K.w - 0.24, GL = { color: '#262e37', noSnow: true }, GS = { color: '#262e37', noSnow: !snow };
    b.quad(P(c1, belt, wb), P(c1, belt, -wb), P(t1, roof, -wt), P(t1, roof, wt), GS); b.quad(P(c0, belt, -wb), P(c0, belt, wb), P(t0, roof, wt), P(t0, roof, -wt), GS);
    b.quad(P(t0, roof, wt), P(t1, roof, wt), P(t1, roof, -wt), P(t0, roof, -wt), o);
    for (const s of [1, -1]) {
      side(s, [[c0, belt, wb], [c1, belt, wb], [t1, roof, wt], [t0, roof, wt]], GL);
      const mid = (c0 + c1) / 2 - 0.1, mt = (t0 + t1) / 2 - 0.05, k = 0.012; // pillars
      for (const [a, c, u, v] of [[c0, c0 + 0.24, t0, t0 + 0.16], [mid, mid + 0.09, mt, mt + 0.09], [c1 - 0.1, c1, t1 - 0.08, t1]]) side(s, [[a, belt, wb + k], [c, belt, wb + k], [v, roof, wt + k], [u, roof, wt + k]], { ...o, noSnow: true });
      for (const l of K.ax) { // wheels
        const R = K.r, w = K.w + 0.01, pt = (a, rr, ww) => P(l + Math.cos(a) * rr, R - 0.02 + Math.sin(a) * rr, s * ww), N = 8;
        for (let i = 0; i < N; i++) {
          const a = i / N * 6.2832, c = (i + 1) / N * 6.2832, f = (p, q, t, m) => s > 0 ? b.tri(p, q, t, m) : b.tri(p, t, q, m);
          f(pt(0, 0, w), pt(a, R, w), pt(c, R, w), DK); f(pt(0, 0, w + 0.012), pt(a, R * .58, w + 0.012), pt(c, R * .58, w + 0.012), { color: '#8d9196', noSnow: true });
          if (i < 4) f(pt(0, 0, w - 0.006), pt(i / 4 * 3.1416, R + .08, w - 0.006), pt((i + 1) / 4 * 3.1416, R + .08, w - 0.006), DK);
        }
      }
    }
    if (snow) { // slabs left on the roof, bonnet, boot or truck bed
      const slab = (l0, l1, y0, y1, w, h) => { const q = (l, v, s) => P(l, v, s), a = l0 + 0.1, c = l1 - 0.1, i = w - 0.1, k = [[l0, y0, -w], [l1, y1, -w], [l1, y1, w], [l0, y0, w]].map(p => q(...p)), t = [[a, y0 + h, -i], [c, y1 + h, -i], [c, y1 + h, i], [a, y0 + h, i]].map(p => q(...p)); b.quad(t[3], t[2], t[1], t[0], SNOW); for (let j = 0; j < 4; j++) b.quad(t[j], t[(j + 1) % 4], k[(j + 1) % 4], k[j], SNOW); };
      slab(t0 + 0.02, t1 - 0.02, roof, roof, wt - 0.02, snow); slab(c1 + 0.05, e[0] - 0.2, B[3][2], e[2] + 0.12, K.w - 0.14, snow * 0.6);
      if (kind === 'sedan') slab(r[0] + 0.08, c0 + 0.12, 1.0, 1.0, K.w - 0.12, snow * 0.7); if (kind === 'truck') slab(r[0] + 0.1, c0 - 0.08, 1.12, 1.12, K.w - 0.1, 0.12 + snow * 0.5);
    }
    solid(boxRing(x, z, d, e[0], K.w), Math.min(gf, gr) - 0.5, g0 + roof);
  }

  // ------------------------------------------------------------------------------------------ small furniture
  function hydrant(x, z) {
    const y = H(x, z) - 0.05, o = { color: '#b8262b', noSnow: true };
    b.cylinder({ x, y, z, r: 0.12, h: 0.55, seg: 6, ...o }); b.cylinder({ x, y: y + 0.55, z, r: 0.15, rTop: 0.05, h: 0.2, seg: 6, color: '#b8262b' }); limb([x - 0.2, y + 0.42, z], [x + 0.2, y + 0.42, z], 0.06, 0.06, 5, o, true);
    for (let i = 0; i < 4; i++) b.cylinder({ x: x + 0.14, y: y + 0.4 + i * 0.48, z, r: 0.018, h: 0.48, seg: 3, color: i % 2 ? '#f4f4f4' : '#d5372c', noSnow: true }); // striped plough marker
  }
  function planter(x, z) {
    const y = H(x, z) - 0.05; b.cylinder({ x, y, z, r: 0.38, rTop: 0.55, h: 0.62, seg: 10, color: '#a58d72', noSnow: true, capTop: false }); b.cylinder({ x, y: y + 0.6, z, r: 0.57, h: 0.07, seg: 10, color: '#b19a80' });
    b.cylinder({ x, y: y + 0.66, z, r: 0.5, rTop: 0.16, h: 0.26, seg: 9, ...SNOW });
    for (let i = 0; i < 3; i++) b.cylinder({ x, y: y + 0.8 + i * 0.3, z, r: 0.32 - i * 0.09, rTop: 0.03, h: 0.42, seg: 6, capTop: false, color: '#2f4a3c' });
    solid(boxRing(x, z, [1, 0], 0.45, 0.45), y - 0.5, y + 1.0);
  }
  function bench(x, z, n, wood = false) { // sitter faces n
    const y = H(x, z), L = right(n), v = (u, k, f) => [x + L[0] * u + n[0] * f, y + k, z + L[1] * u + n[1] * f], fr = { color: wood ? '#7b7f82' : '#6e2028', noSnow: true }, m = { color: wood ? '#b9b2a2' : '#1b1e20' };
    const slab = (a, c) => { b.quad(v(-.85, ...a), v(.85, ...a), v(.85, ...c), v(-.85, ...c), m); b.quad(v(.85, ...a), v(-.85, ...a), v(-.85, ...c), v(.85, ...c), { ...m, noSnow: true }); };
    slab([0.45, 0.25], [0.43, -0.2]); slab([0.48, -0.22], [0.9, -0.36]);
    for (const u of [-.87, .87]) { limb(v(u, 0, .28), v(u, .62, .24), .035, .035, 4, fr); limb(v(u, .62, .24), v(u, .64, -.26), .035, .035, 4, fr); limb(v(u, 0, -.3), v(u, .9, -.36), .035, .035, 4, fr); }
    const q = [v(-.8, .46, .22), v(.8, .46, .22), v(.75, .62, .12), v(-.75, .62, .12), v(.75, .64, -.2), v(-.75, .64, -.2)]; b.quad(q[0], q[1], q[2], q[3], SNOW); b.quad(q[3], q[2], q[4], q[5], SNOW);
  }
  function bin(x, z) { const y = H(x, z); b.cylinder({ x, y, z, r: 0.27, h: 0.85, seg: 8, color: '#1d3a2b', noSnow: true }); b.cylinder({ x, y: y + 0.85, z, r: 0.29, rTop: 0.14, h: 0.2, seg: 8, color: '#1d3a2b' }); }
  function rack(x, z) { const y = H(x, z); for (const o of [-0.5, 0.1, 0.7]) { limb([x + o, y, z - .3], [x + o, y + .8, z - .3], .03, .03, 4, IRON); limb([x + o, y + .8, z - .3], [x + o, y + .8, z + .3], .03, .03, 4, IRON); limb([x + o, y + .8, z + .3], [x + o, y, z + .3], .03, .03, 4, IRON); } }
  function mailbox(x, z) { const y = H(x, z), o = { color: '#1d3f78', noSnow: true }; b.box({ x, y: y + 0.15, z, w: 0.55, h: 0.85, d: 0.55, ...o }); b.geometry(new THREE.CylinderGeometry(0.275, 0.275, 0.55, 8, 1, false, 0, Math.PI).rotateZ(Math.PI / 2), { color: '#1d3f78' }, new THREE.Matrix4().makeTranslation(x, y + 1.0, z)); for (const s of [-.2, .2]) b.box({ x: x + s, y, z, w: 0.06, h: 0.16, d: 0.45, ...o }); }

  // ------------------------------------------------------------------------------------------ Shelden Avenue, block by block
  const W = [-1, 0], E = [1, 0], N = [0, -1], SO = [0, 1], nz = NC - 0.5, sz = SC + 0.5;
  for (let i = 0; i < CROSS.length - 1; i++) {
    const k0 = CROSS[i], k1 = CROSS[i + 1], a = Math.max(k0.x + 8, ...k0.w.map(w => w + 3)), c = Math.min(k1.x - 8, ...k1.w.filter(w => w < k1.x).map(w => w - 3), EAST - 6), n = Math.max(2, Math.round((c - a) / 32));
    for (const side of [-1, 1]) {
      const z = side < 0 ? nz : sz, cz = side < 0 ? NC + 1.12 : SC - 1.12;
      for (let j = 0; j <= n; j++) {
        const x = a + (c - a) * j / n; if (Math.abs(x + 1245) < 4) continue;
        twin(x, z, side < 0 ? SO : [0, 1], (i * 3 + j + (side > 0)) % 3 === 0 ? 'wreath' : (i + j + (side > 0)) % 3 === 1 ? 'flake' : null, j === 0 ? k0.n : j === n && k1.x < -1200 ? k1.n : null);
        if (j === n) continue;
        const g = (c - a) / n; // things between two lamps, on the kerb strip
        const p = (f) => x + g * f;
        if (Math.abs(p(0.25) + 1245) > 4 && j % 2 === (side > 0 ? 0 : 1)) planter(p(0.25), z + side * 0.05);
        if (j % 3 === (side > 0 ? 1 : 0)) bench(p(0.5), z + side * 0.05, [0, side]);
        if (j === (side > 0 ? n - 1 : 0)) hydrant(p(side > 0 ? 0.8 : 0.13), z);
        if (j === (side > 0 ? 0 : n - 1)) bin(p(side > 0 ? 0.08 : 0.9), z);
        if (j === 1 && i % 2 === (side > 0 ? 0 : 1)) rack(p(0.72), z);
      }
      // parked cars, all pointing west with the traffic
      for (let x = a + 6.2; x < c - 5.4; x += 6.7) {
        if (Math.abs(x + 1245) < 7 || rnd() < 0.45) continue;
        const kind = pick(['suv', 'suv', 'sedan', 'hatch', 'truck', 'sedan', 'suv']);
        car(x + (rnd() - 0.5) * 0.5, cz + (rnd() - 0.5) * 0.14, W, kind, pick(PAINT), rnd() < 0.62 ? 0.07 + rnd() * 0.17 : 0);
        drape(rect(x - 3.35, x - 3.25, side < 0 ? NC : SC - 2.1, side < 0 ? NC + 2.1 : SC), WHITE, 0.05);
      }
      heap(a + 0.4, side < 0 ? NC + 0.35 : SC - 0.35, 2.1, 0.95, 0.75); if (k1.x < -1200) heap(c + 0.4, side < 0 ? NC + 0.35 : SC - 0.35, 1.8, 0.85, 0.6);
    }
  }
  // signs at the corners. Shelden runs one way west.
  for (const k of CROSS) {
    if (k.x > -1200) continue;
    if (k.s) assembly(k.x + (k.x < -1900 ? 4.6 : -5.4), NC - 0.35, SO, 2.75, [ONEWAY(-1)]);                                    // read from the side street, looking north
    if (k.k) assembly(k.x + 5.4, SC + 0.35, N, 2.75, [ONEWAY(1)]);                                      // looking south
    assembly(k.x + 6.6, NC - 0.42, W, 2.95, [DNE, ...(k.k ? [ONEWAY(1)] : [])]);                       // looking the wrong way up Shelden
  }
  // by the Ambassador: WEST 26 straight on, NORTH 41 right; and the clearance diamond opposite
  const shield = (key, o, w = 0.6) => [w, 0.6, key, o];
  assembly(-1874.4, NC - 0.42, E, 3.6, [[0.6, 0.3, 'west', plateO('WEST')], shield('m26', M26), [0.6, 0.38, 'up', dirO(0)]]);
  assembly(-1874.4, NC - 1.05 + 0.02, E, 3.6, [[0.6, 0.3, 'north', plateO('NORTH')], shield('us41', US41), [0.6, 0.38, 'rt', dirO(Math.PI / 2)]]);
  assembly(-1890, SC + 0.42, E, 3.7, [[1.05, 1.05, 'dia', { bg: blank, draw: (c, w, h) => { c.fillStyle = '#e9b41c'; c.beginPath(); c.moveTo(w / 2, 1); c.lineTo(w - 1, h / 2); c.lineTo(w / 2, h - 1); c.lineTo(1, h / 2); c.fill(); c.strokeStyle = '#111'; c.lineWidth = h * .02; c.beginPath(); c.moveTo(w / 2, h * .06); c.lineTo(w * .94, h / 2); c.lineTo(w / 2, h * .94); c.lineTo(w * .06, h / 2); c.closePath(); c.stroke(); T(c, '14-0', w / 2, h * .51, h * .27); } }, 45], [0.75, 0.26, 'onb', { bg: '#e9b41c', border: '#111', fg: '#111', text: 'ON BRIDGE' }]]);
  assembly(-1908, SC + 0.42, E, 3.3, [[0.6, 0.3, 'jct', plateO('JCT')], shield('m26', M26)]);
  // two mailboxes outside the Douglass House
  mailbox(-1481.6, SC + 0.55); mailbox(-1482.5, SC + 0.55);

  // ------------------------------------------------------------------------------------------ signals at Isle Royale Street
  {
    const Y = { color: '#e3a512', noSnow: true }, ix = -1465.2, PW = [ix - 7.4, NC - 0.45], PS = [ix - 7.4, SC + 0.45], PE = [ix + 7.4, NC - 0.45], PF = [ix + 7.4, SC + 0.45], hy = Math.max(H(...PW), H(...PS), H(...PE), H(...PF)) + 7.2;
    for (const p of [PW, PS, PE, PF]) {
      const y = H(...p) - 0.3; b.cylinder({ x: p[0], y, z: p[1], r: 0.15, rTop: 0.1, h: hy + 1.3 - y, seg: 8, ...GREY });
      const s = p[1] < -308 ? 1 : -1; b.box({ x: p[0], y: y + 2.7, z: p[1] + s * 0.26, w: 0.3, h: 0.34, d: 0.24, color: '#1a1c1f' }); // walk signal
      for (const q of [-1, 1]) b.box({ x: p[0] + q * 0.155, y: y + 2.78, z: p[1] + s * 0.26, w: 0.01, h: 0.17, d: 0.14, color: '#ff8a2a', emit: 0.9, noSnow: true });
    }
    const wire = (p, q, sag = 0.35) => { const f = (t) => [p[0] + (q[0] - p[0]) * t, hy + 0.6 - sag * 4 * t * (1 - t), p[1] + (q[1] - p[1]) * t]; for (let i = 0; i < 6; i++) limb(f(i / 6), f((i + 1) / 6), 0.018, 0.018, 3, IRON); return f; };
    const head = (c, n, on) => { // yellow three-lens head hanging from the wire, facing n
      const t = right(n); limb(c, [c[0], c[1] - 0.3, c[2]], 0.02, 0.02, 4, GREY); const y = c[1] - 1.35;
      b.prism(boxRing(c[0], c[2], n, 0.13, 0.17), y, y + 1.05, { ...Y, noSnow: false, bottom: true });
      ['#1f9d55', '#e2a21a', '#d62c25'].forEach((col, i) => {
        const yy = y + 0.19 + i * 0.335, P = Array.from({ length: 8 }, (_, j) => { const a = j / 8 * 6.2832; return [c[0] + n[0] * 0.14 + t[0] * Math.cos(a) * 0.115, yy + Math.sin(a) * 0.115, c[2] + n[1] * 0.14 + t[1] * Math.cos(a) * 0.115]; });
        const o = i === on ? { color: col, emit: 1, noSnow: true } : { color: ['#12331f', '#40300e', '#3d1210'][i], noSnow: true }; for (let j = 1; j < 7; j++) b.tri(P[0], P[j], P[j + 1], o);
        const v = (s, k) => [c[0] + n[0] * (0.13 + k) + t[0] * s, yy + 0.14, c[2] + n[1] * (0.13 + k) + t[1] * s]; b.quad(v(-.13, 0), v(-.13, .2), v(.13, .2), v(.13, 0), Y); b.quad(v(-.13, 0), v(.13, 0), v(.13, .2), v(-.13, .2), Y); // visor
      });
    };
    const west = wire(PS, PW), north = wire(PW, PE), south = wire(PF, PS);
    head(west(0.36), E, 0); head(west(0.64), E, 0); head(north(0.3), SO, 2); head(north(0.72), SO, 2); head(south(0.5), N, 2); wire(PF, PE);
    const c = north(0.51); limb(c, [c[0], c[1] - 0.35, c[2]], 0.02, 0.02, 4, GREY); b.box({ x: c[0], y: c[1] - 1.0, z: c[2], w: 0.72, h: 0.68, d: 0.3, bottom: true, ...Y });
    face(c[0], c[1] - 0.66, c[2] + 0.16, SO, 0.6, 0.56, 'owbox', { bg: '#f4f3ec', draw: (g, w, h) => { T(g, 'ONE', w / 2, h * .22, h * .27); T(g, 'WAY', w / 2, h * .5, h * .27); arrow(g, w / 2, h * .8, h * .26, -Math.PI / 2, '#111'); } });
  }

  // ------------------------------------------------------------------------------------------ Montezuma Avenue: utility poles and shields
  {
    const wood = { color: '#6b5a49', noSnow: true }, tops = [];
    let s = 12;
    for (let i = 1, acc = 0; i < MZ.length; i++) {
      const [ax, az] = MZ[i - 1], [bx, bz] = MZ[i], L = Math.hypot(bx - ax, bz - az), d = [(bx - ax) / L, (bz - az) / L];
      while (s < acc + L) {
        const t = s - acc; let done = false;
        for (const o of [5.2, 5.6, 9.4, 10.2]) for (const j of [0, 3, -3, 6, -6]) { // north side, wherever there is room
          if (done) break; const x = ax + d[0] * (t + j) + d[1] * o, z = az + d[1] * (t + j) - d[0] * o;
          if (!clear(x, z, 1.1) || !offPaving(x, z, 0.25)) continue; done = true;
          const y = H(x, z); limb([x, y - 0.5, z], [x, y + 10.2, z], 0.17, 0.11, 6, wood, true);
          const n = [-d[1], d[0]], X = [x + n[0] * 0.95, z + n[1] * 0.95], Xb = [x - n[0] * 0.95, z - n[1] * 0.95]; limb([X[0], y + 9.5, X[1]], [Xb[0], y + 9.5, Xb[1]], 0.07, 0.07, 4, wood, true);
          const arm = [x + n[0] * 2.6, y + 8.3, z + n[1] * 2.6]; limb([x, y + 7.6, z], arm, 0.045, 0.035, 4, GREY); limb([arm[0], arm[1], arm[2]], [arm[0] + n[0] * 0.6, arm[1] - 0.02, arm[2] + n[1] * 0.6], 0.11, 0.09, 5, GREY, true);
          limb([arm[0] + n[0] * 0.12, arm[1] - 0.1, arm[2] + n[1] * 0.12], [arm[0] + n[0] * 0.45, arm[1] - 0.1, arm[2] + n[1] * 0.45], 0.07, 0.06, 5, GLOBE, true);
          if (tops.length % 3 === 1) b.cylinder({ x: x - n[0] * 0.33, y: y + 7.9, z: z - n[1] * 0.33, r: 0.22, h: 0.8, seg: 7, color: '#9a9ea1' });
          tops.push([[X[0], y + 9.62, X[1]], [Xb[0], y + 9.62, Xb[1]], [x, y + 7.1, z]]);
        }
        s += 42;
      }
      acc += L;
    }
    for (let i = 1; i < tops.length; i++) if (Math.hypot(tops[i][0][0] - tops[i - 1][0][0], tops[i][0][2] - tops[i - 1][0][2]) < 100) for (let k = 0; k < 3; k++) {
      const p = tops[i - 1][k], q = tops[i][k], f = (t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t - 0.9 * 4 * t * (1 - t) * 0.6, p[2] + (q[2] - p[2]) * t];
      for (let j = 0; j < 4; j++) limb(f(j / 4), f((j + 1) / 4), 0.014, 0.014, 3, IRON);
    }
    const south41 = [[0.6, 0.3, 'south', plateO('SOUTH')], shield('us41', US41)];
    for (const [x, z] of [[-1957.5, -223.0 + 1.0], [-1600, -221.0], [-1215, -247.0]]) for (const o of [0, 0.6, 1.2, 1.8, 2.6]) if (offPaving(x, z + o, 0.2) && clear(x, z + o, 0.6)) { assembly(x, z + o, W, 3.4, south41); break; }
    // Montezuma runs one way east: read from the hill streets, looking north or south
    for (const x of [-1844.6, -1750.9, -1653, -1560, -1466.2]) for (const o of [5.0, 5.4, 8.8, 9.6]) if (offPaving(x - 5.6, -227.8 - o, 0.15) && clear(x - 5.6, -227.8 - o, 0.5)) { assembly(x - 5.6, -227.8 - o, SO, 2.8, [ONEWAY(1), [0.9, 0.22, 'mz', { res: 220, bg: '#1d5b3c', fg: '#fff', text: 'MONTEZUMA AVE' }]]); break; }
  }

  // ------------------------------------------------------------------------------------------ College Avenue lanterns
  {
    let s = 10; const put = [];
    for (let i = 1, acc = 0; i < CO.length; i++) {
      const [ax, az] = CO[i - 1], [bx, bz] = CO[i], L = Math.hypot(bx - ax, bz - az), d = [(bx - ax) / L, (bz - az) / L];
      while (s < acc + L) {
        for (const sd of [-1, 1]) for (const o of [7.4, 8.0, 9.2, 10]) {
          const x = ax + d[0] * (s - acc) - d[1] * o * sd, z = az + d[1] * (s - acc) + d[0] * o * sd;
          if (sd < 0 && x > -1002) break; // the campus lamps already line the north walk from here on
          if (offPaving(x, z, 0.1) && clear(x, z, 0.8)) { lantern(x, z, put.length % 2 ? '#1c3a2e' : INK); put.push([x, z]); break; }
        }
        s += 36;
      }
      acc += L;
    }
    for (const [x, z] of [[-1155.2, -290], [-1155.2, -271], [-1131, -284.5], [-1133, -269.5], [-1118, -274], [-1099, -266.5]]) if (offPaving(x, z, 0.05)) lantern(x, z);
    assembly(-1064, -254.2, W, 3.3, [[0.6, 0.3, 'south', plateO('SOUTH')], shield('us41', US41)]);
  }

  // ------------------------------------------------------------------------------------------ figures
  const BRONZE = { color: '#4a4038' }, GREEN = { color: '#5f7f72' };
  {
    // The Miner: stepping off a boulder toward campus, lunch pail in the left hand, pick in the right, lamp on his hat
    const x = -1110, z = -267, y = Math.max(...[-1.4, 0, 1.4].flatMap(a => [-1, 1].map(c => H(x + a, z + c)))) + 0.25, rock = new THREE.IcosahedronGeometry(1, 1), p = rock.attributes.position;
    for (let i = 0; i < p.count; i++) { const a = p.getX(i), c = p.getY(i), d = p.getZ(i), k = 1 + 0.13 * Math.sin(a * 4.3 + d * 3.1) + 0.08 * Math.sin(c * 6 + a * 2); p.setXYZ(i, a * k * 1.75, Math.min(c > 0 ? c * k : c * k * 2.2, 0.86), d * k * 1.15); }
    b.geometry(rock, { color: '#7b5a4f' }, new THREE.Matrix4().makeTranslation(x, y + 0.55, z));
    const P = frame(x, y + 1.38, z, E), o = BRONZE, d = { ...BRONZE, noSnow: true };
    for (const [s, hx, kx, ky, fx, fy] of [[-0.13, 0, 0.3, 0.5, 0.42, 0.06], [0.13, 0, -0.08, 0.5, -0.4, 0.1]]) { limb(P(hx, .95, s), P(kx, ky, s), .125, .095, 7, d); limb(P(kx, ky, s), P(fx, fy, s), .1, .075, 7, d); limb(P(fx - .08, fy - .02, s), P(fx + .22, fy - .04, s), .075, .055, 6, d, true); }
    limb(P(-.02, .82, 0), P(.02, 1.2, 0), .25, .21, 8, d); limb(P(.02, 1.2, 0), P(.03, 1.5, 0), .21, .25, 8, d); limb(P(.03, 1.5, 0), P(.03, 1.6, 0), .25, .09, 8, o); limb(P(.03, 1.58, 0), P(.04, 1.68, 0), .07, .07, 6, d);
    const hd = P(.06, 1.78, 0); ball(...hd, .12, d, 8, 6); const hat = P(.04, 1.83, 0); b.cylinder({ x: hat[0], y: hat[1], z: hat[2], r: .2, h: .025, seg: 10, ...o }); b.cylinder({ x: hat[0], y: hat[1] + .02, z: hat[2], r: .135, rTop: .07, h: .14, seg: 8, ...o }); limb(P(.13, 1.93, 0), P(.22, 1.95, 0), .035, .06, 7, d, true);
    limb(P(.03, 1.5, -.25), P(-.1, 1.2, -.34), .075, .065, 6, d); limb(P(-.1, 1.2, -.34), P(-.02, .92, -.36), .06, .05, 6, d); limb(P(.03, 1.5, .25), P(-.05, 1.2, .34), .075, .065, 6, d); limb(P(-.05, 1.2, .34), P(.1, .95, .36), .06, .05, 6, d);
    limb(P(-.02, .82, -.36), P(-.02, .5, -.36), .11, .12, 8, d, true); limb(P(-.02, .92, -.45), P(-.02, .82, -.47), .012, .012, 3, d); limb(P(.1, 1.0, .37), P(.22, .5, .4), .025, .025, 5, d); limb(P(.0, .47, .4), P(.46, .56, .4), .02, .045, 4, d);
    wreath(...P(.27, 1.3, 0), E, .2, 9);
    solid(boxRing(x, z, E, 1.5, 1.0), y - 1, y + 1.4);
  }
  {
    // WELCOME TO HISTORIC DOWNTOWN HOUGHTON: brick wall and three flagpoles on Franklin Square, facing east
    const x = -1141, z = -281, n = [0.96, 0.28], t = right(n), y = H(x, z), ring = boxRing(x, z, n, 0.3, 4.2);
    b.prism(ring, y - 1, y + 1.45, { color: '#7c4436' }); b.prism(boxRing(x, z, n, 0.38, 4.3), y + 1.45, y + 1.57, { color: '#b9b2a4' }); b.prism(boxRing(x, z, n, 0.12, 2.9), y + 1.57, y + 2.55, { color: '#d9d6cc' });
    face(x + n[0] * 0.14, y + 2.06, z + n[1] * 0.14, n, 5.6, 0.86, 'welcome', { res: 78, bg: '#eeece4', fg: '#1c2b26', border: '#33524a', text: 'Welcome to Historic\nDOWNTOWN HOUGHTON', scale: [.6, 1] });
    solid(ring, y - 1, y + 2.5);
    [['#b22234', 1], ['#1f4a8a', 1], ['#1b1b1b', 1]].forEach(([c], i) => {
      const u = (i - 1) * 2.4, px = x - n[0] * 2.2 + t[0] * u, pz = z - n[1] * 2.2 + t[1] * u, py = H(px, pz); b.cylinder({ x: px, y: py - .3, z: pz, r: .06, rTop: .035, h: 8.3, seg: 6, color: '#d5d8da', noSnow: true }); ball(px, py + 8.05, pz, .08, { color: '#c9a23a', noSnow: true }, 5, 4);
      const q = (l, v) => [px + l * 0.9, py + v, pz + l * 0.35 + Math.sin(l * 3) * 0.08], S3 = 4;
      for (let j = 0; j < S3; j++) { const l0 = j / S3 * 1.7, l1 = (j + 1) / S3 * 1.7, bars = i === 0 ? [['#f2f2f2', 6.85, 7.15], ['#b22234', 7.15, 7.45], ['#f2f2f2', 7.45, 7.65], [j < 2 ? '#26386b' : '#b22234', 7.65, 7.9], ['#b22234', 6.7, 6.85]] : [[c, 6.8, 7.9]]; for (const [cc, v0, v1] of bars) for (const r of [0, 1]) { const a = [q(l0, v0), q(l1, v0), q(l1, v1), q(l0, v1)]; if (r) a.reverse(); b.quad(...a, { color: cc, noSnow: true }); } }
    });
  }
  {
    // Houghton County Veterans Memorial: bronze soldier with shouldered rifle on a granite die, name wall, benches, field gun
    const x = -1973, z = -249.9, y = H(x, z) - 0.1, gr = { color: '#a9adab' };
    b.box({ x, y: y - .5, z, w: 1.9, h: .8, d: 1.9, ...gr }); b.box({ x, y: y + .3, z, w: 1.45, h: .35, d: 1.45, ...gr });
    for (const [h0, h1, a, c] of [[.65, .85, .66, .54], [.85, 2.15, .53, .47], [2.15, 2.35, .5, .62], [2.35, 2.5, .62, .62], [2.5, 2.62, .42, .42]]) { const lo = boxRing(x, z, E, a, a), hi = boxRing(x, z, E, c, c); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; b.quad([lo[i][0], y + h0, lo[i][1]], [hi[i][0], y + h1, hi[i][1]], [hi[j][0], y + h1, hi[j][1]], [lo[j][0], y + h0, lo[j][1]], gr); b.quad([lo[j][0], y + h0, lo[j][1]], [hi[j][0], y + h1, hi[j][1]], [hi[i][0], y + h1, hi[i][1]], [lo[i][0], y + h0, lo[i][1]], gr); } b.cap(hi, y + h1, gr); }
    face(x, y + 1.5, z - .54, N, .7, .6, 'vets', { res: 200, bg: '#a9adab', fg: '#50565a', text: 'IN MEMORY OF\nHOUGHTON COUNTY\nSOLDIERS', weight: 600 });
    const d = [-0.92, -0.39], P = frame(x, y + 2.62, z, d), o = { ...GREEN, noSnow: true };
    limb(P(0, .95, -.1), P(.16, .5, -.1), .12, .09, 6, o); limb(P(.16, .5, -.1), P(.2, .05, -.1), .09, .07, 6, o); limb(P(0, .95, .1), P(-.12, .5, .1), .12, .09, 6, o); limb(P(-.12, .5, .1), P(-.34, .07, .1), .09, .07, 6, o); limb(P(.12, .04, -.1), P(.4, .04, -.1), .07, .05, 5, o, true); limb(P(-.4, .06, .1), P(-.14, .04, .1), .06, .05, 5, o, true);
    limb(P(0, .7, 0), P(0, 1.1, 0), .27, .19, 8, o); limb(P(0, 1.1, 0), P(.01, 1.42, 0), .19, .23, 8, o); limb(P(.01, 1.42, 0), P(.01, 1.52, 0), .23, .08, 8, GREEN); ball(...P(.02, 1.66, 0), .115, o, 7, 5); limb(P(.0, 1.7, 0), P(.03, 1.83, 0), .125, .1, 7, GREEN, true); limb(P(.1, 1.71, 0), P(.2, 1.7, 0), .08, .06, 5, o, true);
    limb(P(0, 1.42, -.24), P(-.04, 1.12, -.3), .07, .06, 5, o); limb(P(-.04, 1.12, -.3), P(.1, .85, -.28), .06, .05, 5, o); limb(P(0, 1.42, .24), P(.0, 1.12, .3), .07, .06, 5, o); limb(P(0, 1.12, .3), P(.26, 1.22, .22), .06, .05, 5, o); limb(P(.32, 1.12, .22), P(-.62, 1.92, .18), .035, .018, 5, o, true);
    solid(boxRing(x, z, E, .95, .95), y - 1, y + 2.6);
    // brick name wall with round service medallions, just up the slope
    const wx = -1973, wz = -245.4, wy = H(wx, wz), wr = boxRing(wx, wz, [0, -1], 0.2, 4.2); b.prism(wr, wy - 1.5, wy + 1.35, { color: '#5b3a32' }); b.prism(boxRing(wx, wz, [0, -1], .27, 4.27), wy + 1.35, wy + 1.47, { color: '#a7a39a' }); solid(wr, wy - 1.5, wy + 1.4);
    for (let i = 0; i < 5; i++) face(wx - 3 + i * 1.5, wy + .8, wz - .23, N, .6, .6, 'medal', { bg: blank, draw: (c, w, h) => { for (const [r, col] of [[.49, '#b08d3c'], [.4, '#3a3226'], [.36, '#b08d3c'], [.2, '#7c6128']]) { c.fillStyle = col; c.beginPath(); c.arc(w / 2, h / 2, w * r, 0, 7); c.fill(); } } }, 12);
    bench(x - 2.4, z + .2, N, true); bench(x + 2.4, z - .1, N, true);
    // field gun on its trail
    const gx = -1983.5, gz = -246.2, gy = H(gx, gz), g = frame(gx, gy, gz, [-0.7, -0.71]), od = { color: '#4b5540' }, od2 = { ...od, noSnow: true };
    for (const s of [-.75, .75]) { limb(g(0, .55, s - .08), g(0, .55, s + .08), .55, .55, 12, od2, true); limb(g(0, .55, s - .1), g(0, .55, s + .1), .3, .3, 8, { color: '#363d2f', noSnow: true }, true); }
    limb(g(0, .55, -.75), g(0, .55, .75), .07, .07, 6, od2); limb(g(-.6, .95, 0), g(.5, 1.12, 0), .13, .12, 8, od, true); limb(g(.5, 1.12, 0), g(2.0, 1.36, 0), .075, .06, 8, od, true); limb(g(-.3, .75, 0), g(1.0, .97, 0), .08, .08, 6, od, true);
    for (const s of [-1, 1]) { limb(g(0, .5, s * .15), g(-2.2, .12, s * .7), .08, .06, 5, od, true); const q = [g(.2, .55, s * .62), g(.2, .55, s * .16), g(.05, 1.35, s * .16), g(.05, 1.35, s * .62)]; b.quad(...q, od2); b.quad(...q.reverse(), od2); }
    solid(boxRing(gx, gz, [-0.7, -0.71], 1.2, .85), gy - 1, gy + 1.3);
    face(-1965.5, H(-1965.5, -251.2) + 1.15, -251.2, N, .8, .9, 'vpark', { res: 180, bg: '#23423c', border: '#c9a23a', fg: '#f0dfae', text: 'Historic Houghton\nVETERANS\nMEMORIAL PARK', scale: [.7, 1, .8], font: 'Georgia, serif' }); for (const s of [-.42, .42]) post(-1965.5 + s, H(-1965.5, -251.2) - .3, -251.17, .04, 2.0, IRON, 5);
  }
  {
    // town clock beside the street east of the old Subway
    const x = -1280, z = NC - 0.55, y = H(x, z) - .1; if (clear(x, z, .5)) {
      b.box({ x, y, z, w: .5, h: .9, d: .5, ...IRON }); b.cylinder({ x, y: y + .9, z, r: .13, rTop: .08, h: 2.7, seg: 8, ...IRON }); limb([x - .17, y + 4.05, z], [x + .17, y + 4.05, z], .56, .56, 14, IRON, true); b.cylinder({ x, y: y + 4.55, z, r: .3, rTop: .02, h: .4, seg: 6, color: INK });
      for (const n of [E, W]) face(x + n[0] * .17, y + 4.05, z, n, .98, .98, 'clock', { res: 180, bg: blank, draw: (c, w, h) => { c.fillStyle = '#f7f4e6'; c.beginPath(); c.arc(w / 2, h / 2, w * .49, 0, 7); c.fill(); c.strokeStyle = '#111'; for (let i = 0; i < 12; i++) { const a = i / 6 * Math.PI; c.lineWidth = i % 3 ? 3 : 7; c.beginPath(); c.moveTo(w / 2 + Math.cos(a) * w * .36, h / 2 + Math.sin(a) * h * .36); c.lineTo(w / 2 + Math.cos(a) * w * .45, h / 2 + Math.sin(a) * h * .45); c.stroke(); } for (const [a, r, l] of [[-2.2, .25, 9], [.55, .38, 6]]) { c.lineWidth = l; c.beginPath(); c.moveTo(w / 2, h / 2); c.lineTo(w / 2 + Math.cos(a) * w * r, h / 2 + Math.sin(a) * h * r); c.stroke(); } } }, 14);
    }
  }

  // ------------------------------------------------------------------------------------------ finish
  const out = S.finish('downtown-street');
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pp, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(pn, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(pu, 2));
  const glow = new Float32Array(pp.length / 3);
  for (let i = 0; i < glow.length; i++) for (const [x, z] of pools) { const d = Math.hypot(pp[3 * i] - x, pp[3 * i + 2] - z); if (d < 13) glow[i] += Math.pow(1 - d / 13, 1.6); }
  geo.setAttribute('glow', new THREE.BufferAttribute(glow, 1));
  const mat = kit.signMaterial(pavingTexture(), { emissive: 0.2 });
  if (mat.fragmentShader.includes('t.rgb * uEm * uNight') && mat.vertexShader.includes('vUv = uv;')) { // lamplight pools; without the match the paving just glows evenly
    mat.vertexShader = mat.vertexShader.replace('void main()', 'attribute float glow; varying float vGlow;\nvoid main()').replace('vUv = uv;', 'vUv = uv; vGlow = glow;');
    mat.fragmentShader = mat.fragmentShader.replace('void main()', 'varying float vGlow;\nvoid main()').replace('t.rgb * uEm * uNight', 't.rgb * (uEm + vGlow * vec3(1.35, 0.92, 0.5)) * uNight');
  } mat.polygonOffset = true; mat.polygonOffsetFactor = -2; mat.polygonOffsetUnits = -4;
  const pave = new THREE.Mesh(geo, mat); pave.receiveShadow = true; pave.matrixAutoUpdate = false; out.object.add(pave);
  return { object: out.object, colliders, spots: {} };
}
