// Prince's Point Campus Park: the low wooded point on the Portage Lake shore at the east end of campus (OSM way
// 454567409, beach way 129989831), in deep winter. The baked terrain (4 m grid, smoothed) puts most of the point at
// lake level, so the ice shader would paint it as lake: a snow skin lifts the point just above the ice and tapers into
// it at the shoreline. Red-sandstone / basalt riprap lines the shore west of the sandy spit (as in Michigan Tech's
// 2026 magazine photo), two stone fire rings burn on the spit with log seats, a trodden path leads in from the
// Waterfront Trail, the black "Prince's Point Campus Park Access Path" sign stands at the top of the access path, and a
// few ice-fishing shanties sit out on the frozen lake.
//
// Draw calls: 1 world mesh + 1 flickering flame mesh + 1 sign plane.
import { undm, pointIn } from '../data.js';

export const meta = { id: 'princes-point', name: "Prince's Point", replaces: [] };

// tiny deterministic RNG so the riprap is the same every load
function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

function segDist(px, pz, a, b) {
  const dx = b[0] - a[0], dz = b[1] - a[1], L2 = dx * dx + dz * dz || 1;
  const t = Math.max(0, Math.min(1, ((px - a[0]) * dx + (pz - a[1]) * dz) / L2));
  return Math.hypot(px - a[0] - t * dx, pz - a[1] - t * dz);
}
function ringDist(r, x, z) { let d = Infinity; for (let i = 0; i < r.length; i++) d = Math.min(d, segDist(x, z, r[i], r[(i + 1) % r.length])); return d; }
const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export function build(kit) {
  const { THREE } = kit;
  const world = kit.game.world;
  const L = world.lake ?? -26.72;
  const area = world.areas.find(a => a.id === '454567409');
  if (!area) return null;
  const park = undm(area.r);
  const beachA = world.areas.find(a => a.id === '129989831');
  const beach = beachA ? undm(beachA.r) : null;
  const T = (x, z) => kit.heightAt(x, z);
  const rand = rng(454567409);

  const inRegion = (x, z) => pointIn(park, x, z) || (beach && pointIn(beach, x, z));
  const edgeDist = (x, z) => Math.max(pointIn(park, x, z) ? ringDist(park, x, z) : 0, beach && pointIn(beach, x, z) ? ringDist(beach, x, z) : 0);
  // ground of the point: the terrain, or a low snow-covered spit just above the ice that rises inland
  const padH = (x, z) => {
    const t = T(x, z);
    if (!inRegion(x, z)) return t < L + 0.3 ? t - 0.1 : t + 0.12;
    return Math.max(t + 0.12, L + 0.08 + 0.45 * smooth(0, 9, edgeDist(x, z)));
  };
  const groundY = (x, z) => Math.max(T(x, z), inRegion(x, z) ? padH(x, z) : T(x, z));

  const b = kit.builder();
  const colliders = [];

  // ---------------------------------------------------------------- snow skin over the point (2 m grid, ragged shore)
  {
    const G = 2;
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (const p of park.concat(beach || [])) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]); }
    x0 = Math.floor(x0 / G) * G - G; z0 = Math.floor(z0 / G) * G - G;
    const nx = Math.ceil((x1 - x0) / G) + 2, nz = Math.ceil((z1 - z0) / G) + 2;
    const H = new Float32Array((nx + 1) * (nz + 1)), TT = new Float32Array((nx + 1) * (nz + 1));
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
      const x = x0 + i * G, z = z0 + j * G;
      H[j * (nx + 1) + i] = padH(x, z); TT[j * (nx + 1) + i] = T(x, z);
    }
    const st = { color: '#f2f5fa' };
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const cx = x0 + (i + 0.5) * G, cz = z0 + (j + 0.5) * G;
      if (!inRegion(cx, cz)) continue;
      const k = [j * (nx + 1) + i, j * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i];
      if (Math.min(TT[k[0]], TT[k[1]], TT[k[2]], TT[k[3]]) > L + 0.6) continue; // terrain already shows land here
      const P = (n, di, dj) => [x0 + (i + di) * G, H[k[n]], z0 + (j + dj) * G];
      // counter-clockwise from above (+y): (x,z) -> (x,z+G) -> (x+G,z+G) -> (x+G,z)
      b.quad(P(0, 0, 0), P(3, 0, 1), P(2, 1, 1), P(1, 1, 0), st);
    }
  }

  // ---------------------------------------------------------------- riprap along the lake-side shore (not the beach)
  const rock = new THREE.IcosahedronGeometry(1, 0), slab = new THREE.BoxGeometry(1, 1, 1);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S = new THREE.Vector3(), V = new THREE.Vector3();
  const rockCols = ['#6a5149', '#7d5a4a', '#5c5652', '#74706a', '#8b6250', '#4f4b48'];
  const addRock = (x, y, z, s, sy = 0.7, col) => {
    E.set(rand() * 6.28, rand() * 6.28, rand() * 6.28); Q.setFromEuler(E);
    S.set(s * (0.9 + rand() * 0.5), s * sy, s * (0.8 + rand() * 0.4));
    M.compose(V.set(x, y, z), Q, S);
    b.geometry(rock, { color: col || rockCols[Math.floor(rand() * rockCols.length)] }, M);
  };
  {
    const n = park.length;
    for (let i = 0; i < n; i++) {
      const a = park[i], c = park[(i + 1) % n];
      const len = Math.hypot(c[0] - a[0], c[1] - a[1]); if (len < 0.5) continue;
      const ux = (c[0] - a[0]) / len, uz = (c[1] - a[1]) / len;
      for (let s = 0.6; s < len; s += 1.25 + rand() * 0.6) {
        const px = a[0] + ux * s, pz = a[1] + uz * s;
        // outward = the side that is lake; skip land edges and the sandy spit
        let ox = -uz, oz = ux; if (pointIn(park, px + ox * 2, pz + oz * 2)) { ox = -ox; oz = -oz; }
        if (T(px + ox * 4, pz + oz * 4) > L + 0.35) continue;
        if (beach && (pointIn(beach, px, pz) || ringDist(beach, px, pz) < 3)) continue;
        const off = (rand() - 0.3) * 1.6, sz = 0.45 + rand() * 0.6;
        addRock(px + ox * off, L - 0.12 + sz * 0.25, pz + oz * off, sz);
        if (rand() < 0.45) addRock(px + ox * (off + 1.1), L - 0.15 + sz * 0.1, pz + oz * (off + 1.1), sz * 0.7);
      }
    }
  }

  // ---------------------------------------------------------------- fire pits
  const pits = (world.poi.firepits || []).slice(0, 2);
  const flames = kit.builder();
  const flameInfo = []; // per flame cone: [x, baseY, z, vertex range]
  const logGeo = new THREE.CylinderGeometry(1, 1, 1, 7, 1);
  const addLog = (x, y, z, r, len, yaw, pitch, o) => {
    E.set(0, yaw, Math.PI / 2 + pitch, 'YXZ'); Q.setFromEuler(E);
    M.compose(V.set(x, y, z), Q, S.set(r, len, r));
    b.geometry(logGeo, o, M);
  };
  const disc = (x, z, r, seg, dy, o, rimDy = dy) => {
    const c = [x, groundY(x, z) + dy, z];
    for (let i = 0; i < seg; i++) {
      const a0 = i / seg * Math.PI * 2, a1 = (i + 1) / seg * Math.PI * 2;
      const p0 = [x + Math.cos(a0) * r, 0, z + Math.sin(a0) * r], p1 = [x + Math.cos(a1) * r, 0, z + Math.sin(a1) * r];
      p0[1] = groundY(p0[0], p0[2]) + rimDy; p1[1] = groundY(p1[0], p1[2]) + rimDy;
      b.tri(c, p1, p0, o);
    }
  };
  const seatCols = ['#5b4636', '#4d3b2e', '#665040'];
  pits.forEach(([px, pz], pi) => {
    const gy = groundY(px, pz);
    disc(px, pz, 3.4, 16, 0.035, { color: '#d3d8df', noSnow: true }, -0.06);   // trodden snow
    disc(px, pz, 0.8, 10, 0.08, { color: '#2b2522', noSnow: true });   // ash bed
    // stone ring
    for (let i = 0; i < 11; i++) {
      const a = i / 11 * Math.PI * 2 + rand() * 0.2;
      addRock(px + Math.cos(a) * 0.95, gy + 0.08, pz + Math.sin(a) * 0.95, 0.2 + rand() * 0.06, 0.75, ['#5e5a57', '#6f6a66', '#7a5546'][i % 3]);
    }
    // glowing embers + teepee of logs
    b.cylinder({ x: px, y: gy + 0.08, z: pz, r: 0.5, rTop: 0.05, h: 0.16, seg: 8, color: '#ff5a18', emit: 1, noSnow: true });
    for (let i = 0; i < 5; i++) {
      const a = i / 5 * Math.PI * 2 + pi;
      const ex = Math.cos(a), ez = Math.sin(a);
      // centre of a 0.95 m log leaning in at ~55 degrees
      E.set(0, 0, 0);
      const dir = new THREE.Vector3(-ex * Math.cos(0.96), Math.sin(0.96), -ez * Math.cos(0.96));
      Q.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
      M.compose(V.set(px + ex * 0.36, gy + 0.08 + 0.3, pz + ez * 0.36), Q, S.set(0.06, 0.75, 0.06));
      b.geometry(logGeo, { color: i % 2 ? '#3d2a1f' : '#6b3a1e', emit: i % 2 ? 0.2 : 0.7, noSnow: true }, M);
    }
    // flames: a cluster of tall 5-sided cones, lit warm, flickered each frame
    const fl = [[0, 0, 0.34, 1.25, '#ff8a26'], [0.2, 0.1, 0.2, 0.9, '#ffb547'], [-0.18, 0.14, 0.2, 0.8, '#ff6a1c'], [0.04, -0.2, 0.18, 0.85, '#ffc861'], [-0.1, -0.08, 0.16, 1.0, '#ff9a30'], [0.02, 0.03, 0.15, 1.55, '#ffe39a']];
    for (const [dx, dz, r, h, col] of fl) {
      const v0 = flames.vertexCount;
      flames.cylinder({ x: px + dx, y: gy + 0.12, z: pz + dz, r, rTop: 0, h, seg: 5, color: col, emit: 1, noSnow: true, capTop: false });
      flameInfo.push({ x: px + dx, y: gy + 0.12, z: pz + dz, v0, v1: flames.vertexCount, ph: rand() * 6.28, h });
    }
    // log seats around the fire, leaving the lake side open
    const toLake = Math.atan2(pz - 210, px - 760);
    for (let i = 0; i < 4; i++) {
      const a = toLake + Math.PI * (0.45 + i * 0.37) + (rand() - 0.5) * 0.2;
      const sx = px + Math.cos(a) * 2.5, sz = pz + Math.sin(a) * 2.5, sy = groundY(sx, sz);
      const len = 1.8 + rand() * 0.6, yaw = -a + Math.PI / 2;
      addLog(sx, sy + 0.2, sz, 0.22, len, -(a + Math.PI / 2), 0, { color: seatCols[i % 3] });
      const ux = Math.cos(a + Math.PI / 2) * len / 2, uz = Math.sin(a + Math.PI / 2) * len / 2, wx = Math.cos(a) * 0.24, wz = Math.sin(a) * 0.24;
      colliders.push({ ring: [[sx - ux - wx, sz - uz - wz], [sx + ux - wx, sz + uz - wz], [sx + ux + wx, sz + uz + wz], [sx - ux + wx, sz - uz + wz]], bottom: sy - 0.5, top: sy + 0.42, tag: 'princes-point' });
      void yaw;
    }
  });

  // trodden path from the Waterfront Trail out to both fire rings
  if (pits.length) {
    const pts = [[720.5, 219.5]].concat(pits.length > 1 ? [[pits[1][0] - 2.5, pits[1][1] + 1.5], pits[1], [pits[0][0] - 2, pits[0][1] - 2.5], pits[0]] : [pits[0]]);
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], c = pts[i + 1], len = Math.hypot(c[0] - a[0], c[1] - a[1]);
      const n = Math.max(1, Math.ceil(len / 2)), wx = -(c[1] - a[1]) / len * 0.6, wz = (c[0] - a[0]) / len * 0.6;
      for (let k = 0; k < n; k++) {
        const t0 = k / n, t1 = (k + 1) / n;
        const A = [a[0] + (c[0] - a[0]) * t0, a[1] + (c[1] - a[1]) * t0], B = [a[0] + (c[0] - a[0]) * t1, a[1] + (c[1] - a[1]) * t1];
        const P = (p, s) => { const x = p[0] + wx * s, z = p[1] + wz * s; return [x, groundY(x, z) + 0.04, z]; };
        const p0 = P(A, -1), p1 = P(B, -1), p2 = P(B, 1), p3 = P(A, 1);
        // pick the winding that faces up
        const ny = (p1[2] - p0[2]) * (p3[0] - p0[0]) - (p1[0] - p0[0]) * (p3[2] - p0[2]);
        if (ny > 0) b.quad(p0, p1, p2, p3, { color: '#c6cbd3', noSnow: true }); else b.quad(p0, p3, p2, p1, { color: '#c6cbd3', noSnow: true });
      }
    }
  }

  // ---------------------------------------------------------------- shove ice: tilted slabs piled along the spit's waterline
  if (beach) {
    const n = beach.length;
    for (let i = 0; i < n; i++) {
      const a = beach[i], c = beach[(i + 1) % n];
      const len = Math.hypot(c[0] - a[0], c[1] - a[1]); if (len < 0.5) continue;
      const ux = (c[0] - a[0]) / len, uz = (c[1] - a[1]) / len;
      for (let s = 0.8; s < len; s += 1.4 + rand() * 1.2) {
        const px = a[0] + ux * s, pz = a[1] + uz * s;
        let ox = -uz, oz = ux; if (inRegion(px + ox * 2, pz + oz * 2)) { ox = -ox; oz = -oz; }
        if (T(px + ox * 4, pz + oz * 4) > L + 0.35 || pointIn(park, px + ox * 1.5, pz + oz * 1.5) && !pointIn(beach, px + ox * 1.5, pz + oz * 1.5)) continue;
        const w = 0.8 + rand() * 1.0, d = 0.6 + rand() * 0.7;
        E.set((rand() - 0.5) * 0.9, Math.atan2(ux, uz) + (rand() - 0.5) * 0.8, (rand() - 0.5) * 0.9); Q.setFromEuler(E);
        M.compose(V.set(px + ox * 0.6, L + 0.05, pz + oz * 0.6), Q, S.set(w, 0.18, d));
        b.geometry(slab, { color: rand() < 0.5 ? '#cfe0ec' : '#b7cddd' }, M);
      }
    }
  }

  // ---------------------------------------------------------------- driftwood stump on the spit (from the photo)
  {
    const x = 750.5, z = 236, y = groundY(x, z);
    b.cylinder({ x, y: y - 0.3, z, r: 0.28, rTop: 0.2, h: 1.3, seg: 7, color: '#6e6258' });
    addLog(x + 0.35, y + 1.05, z, 0.1, 0.9, 0.6, 0.6, { color: '#6e6258' });
    colliders.push({ ring: [[x - 0.3, z - 0.3], [x + 0.3, z - 0.3], [x + 0.3, z + 0.3], [x - 0.3, z + 0.3]], bottom: y - 1, top: y + 1.0, tag: 'princes-point' });
  }

  // ---------------------------------------------------------------- ice-fishing shanties out on the frozen lake
  const shanties = [[781, 214, 0.5, '#b8352b'], [803, 190, 0.35, '#8c5a9e'], [818, 226, -0.2, '#2f5d8a'], [785, 168, 0.9, '#d9a52b'], [836, 205, 0.1, '#3d6b45']];
  for (const [x, z, rot, col] of shanties) {
    if (T(x, z) > L + 0.2) continue;
    const y = Math.min(T(x, z), L);
    const c = Math.cos(rot), s = Math.sin(rot);
    const at = (lx, lz) => [x + lx * c + lz * s, z - lx * s + lz * c];
    const W = 1.8, D = 2.4, Hh = 1.9, base = y + 0.18;
    // runners
    for (const lx of [-0.7, 0.7]) { const p = at(lx, 0); b.box({ x: p[0], z: p[1], y: y - 0.05, w: 0.12, h: 0.23, d: D + 0.5, rotY: rot, color: '#3a3532' }); }
    // body (plywood) with a corner trim band
    b.box({ x, z, y: base, w: W, h: Hh, d: D, rotY: rot, color: col, cap: false });
    b.box({ x, z, y: base, w: W + 0.06, h: 0.12, d: D + 0.06, rotY: rot, color: '#e8e4da' });
    // gable roof along the long axis, small overhang
    const ov = 0.18, ridge = base + Hh + 0.55, eave = base + Hh - 0.05;
    const R = (lx, ly, lz) => { const p = at(lx, lz); return [p[0], ly, p[1]]; };
    const hw = W / 2 + ov, hd = D / 2 + ov;
    const ro = { color: '#4b4f57' };
    b.quad(R(-hw, eave, -hd), R(-hw, eave, hd), R(0, ridge, hd), R(0, ridge, -hd), ro);
    b.quad(R(hw, eave, hd), R(hw, eave, -hd), R(0, ridge, -hd), R(0, ridge, hd), ro);
    b.quad(R(-hw, eave - 0.01, -hd), R(0, ridge - 0.01, -hd), R(0, ridge - 0.01, hd), R(-hw, eave - 0.01, hd), { ...ro, noSnow: true });
    b.quad(R(hw, eave - 0.01, hd), R(0, ridge - 0.01, hd), R(0, ridge - 0.01, -hd), R(hw, eave - 0.01, -hd), { ...ro, noSnow: true });
    // gable ends
    const gw = W / 2;
    b.tri(R(-gw, base + Hh, D / 2), R(gw, base + Hh, D / 2), R(0, ridge - 0.02, D / 2), { color: col });
    b.tri(R(gw, base + Hh, -D / 2), R(-gw, base + Hh, -D / 2), R(0, ridge - 0.02, -D / 2), { color: col });
    // door on the +z end, a small lit window on a long side, a stovepipe
    const dp = at(0.25, D / 2 + 0.02); b.box({ x: dp[0], z: dp[1], y: base + 0.05, w: 0.7, h: 1.6, d: 0.04, rotY: rot, color: '#2e2a27', cap: false });
    const wp = at(W / 2 + 0.02, 0.2); b.box({ x: wp[0], z: wp[1], y: base + 1.05, w: 0.04, h: 0.4, d: 0.5, rotY: rot, color: '#ffc27a', emit: 0.9, cap: false });
    const sp = at(-0.45, -0.6); b.cylinder({ x: sp[0], z: sp[1], y: base + Hh, r: 0.07, h: 1.05, seg: 6, color: '#2b2b2b' });
    colliders.push({ ring: [at(-W / 2, -D / 2), at(W / 2, -D / 2), at(W / 2, D / 2), at(-W / 2, D / 2)], bottom: y - 1, top: ridge, tag: 'princes-point' });
    // an auger hole and a bucket beside the door
    const hp = at(1.3, D / 2 + 0.9); b.cylinder({ x: hp[0], z: hp[1], y: y + 0.02, r: 0.18, h: 0.01, seg: 8, color: '#26313b', noSnow: true });
    const bp = at(-0.9, D / 2 + 0.6); b.cylinder({ x: bp[0], z: bp[1], y, r: 0.16, rTop: 0.19, h: 0.4, seg: 8, color: '#e8742a' });
  }

  // ---------------------------------------------------------------- access-path sign (black board, white serif caps)
  const signP = [627.2, 214.6], signY = T(...signP);
  const facing = Math.atan2(-1, 1.15); // faces the walker coming up from East Hall (towards -x, +z)
  const fx = Math.sin(facing), fz = Math.cos(facing); // sign normal in x/z
  b.box({ x: signP[0], z: signP[1], y: signY - 0.4, w: 0.1, h: 1.95, d: 0.1, rotY: facing, color: '#a08c70' });
  b.box({ x: signP[0] + fx * 0.07, z: signP[1] + fz * 0.07, y: signY + 1.1, w: 1.05, h: 0.55, d: 0.04, rotY: facing, color: '#1c1f22' });
  colliders.push({ ring: [[signP[0] - 0.1, signP[1] - 0.1], [signP[0] + 0.1, signP[1] - 0.1], [signP[0] + 0.1, signP[1] + 0.1], [signP[0] - 0.1, signP[1] + 0.1]], bottom: signY - 1, top: signY + 1.7, tag: 'princes-point' });

  const group = new THREE.Group();
  group.add(kit.mesh(b));

  const tex = kit.textTexture(512, 256, (c, w, h) => {
    c.fillStyle = '#1c1f22'; c.fillRect(0, 0, w, h);
    c.strokeStyle = '#e9e6df'; c.lineWidth = 5; c.strokeRect(9, 9, w - 18, h - 18);
    c.fillStyle = '#f1eee8'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = '600 50px Georgia, "Times New Roman", serif';
    ["PRINCE'S POINT", 'CAMPUS PARK', 'ACCESS PATH'].forEach((t, i) => c.fillText(t, w / 2, 62 + i * 66));
  });
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.5), kit.signMaterial(tex));
  sign.position.set(signP[0] + fx * 0.095, signY + 1.375, signP[1] + fz * 0.095);
  sign.rotation.y = facing;
  sign.castShadow = true; sign.receiveShadow = true;
  sign.updateMatrix(); sign.matrixAutoUpdate = false;
  group.add(sign);

  // flames: own small mesh so the cones can flicker without touching the big one
  if (flameInfo.length) {
    const fm = kit.mesh(flames);
    fm.castShadow = false;
    const pos = fm.geometry.attributes.position, base = pos.array.slice();
    fm.onBeforeRender = () => {
      const t = performance.now() / 1000, a = pos.array;
      for (const f of flameInfo) {
        const k = 0.82 + 0.18 * Math.sin(t * 9.3 + f.ph) + 0.08 * Math.sin(t * 23.1 + f.ph * 2);
        const sw = 0.06 * Math.sin(t * 5.7 + f.ph);
        for (let v = f.v0; v < f.v1; v++) {
          const yb = base[v * 3 + 1] - f.y;
          if (yb > 0.01) { a[v * 3 + 1] = f.y + yb * k; a[v * 3] = base[v * 3] + sw * yb; }
        }
      }
      pos.needsUpdate = true;
    };
    fm.frustumCulled = true;
    group.add(fm);
  }

  const spot = pits.length ? (() => { const [px, pz] = pits[0]; const sx = px - 3.4, sz = pz + 1.2; return [+sx.toFixed(1), +(groundY(sx, sz) + 0.05).toFixed(2), +sz.toFixed(1)]; })() : null;
  return { object: group, colliders, spots: spot ? { princesPoint: spot } : {} };
}
