// The Bernard Family Clock Tower (OSM node 5640010950, amenity=clock, support=tower, faces=4, display=analog).
//
// Alumni Way gift of William J. Bernard Jr. ('69) and Ilene Bernard, groundbreaking April 2018, dedicated 2 Aug 2018,
// on the lawn circle between the Memorial Union and the R.L. Smith (ME-EM) Building. mtu.edu news: "nearly 37 feet
// tall on a three-and-a-half-foot base" of concrete and salvaged Jacobsville sandstone from the original heating
// plant; "each face of the eight-foot square tower has a four-foot diameter clock"; a 37-inch cast bronze bell; the
// design "reminiscent of railroad trestles ... with a nod to the Portage Lift Bridge".
// Look (mtu.edu clock-tower webcam still and dedication photos):
//  - four slim charcoal steel corner posts; between them, on every face, copper-coloured steel trestle work: an inner
//    copper frame, a tall arch under the clock box framing the bell, a lattice band of X bracing, a second arch below
//    it with another lattice band, then open to the base;
//  - a charcoal clock box with a white face, black bezel and black hands on each side;
//  - a copper pyramid roof with a deep overhang;
//  - the base: a rounded (stadium) planter of red sandstone courses with a pale concrete cap, standing on a wider
//    concrete step, in an oval brick-paver plaza ringed by granite benches and dark bollards.
// Hands: two extra meshes (hour, minute) whose vertices are rewritten from game.hour once per in-game minute in
// onBeforeRender, so the clock keeps time without any hook in main.js. spots.clockTower.setTime(h) does it manually.

export const meta = { id: 'clocktower', name: 'Bernard Family Clock Tower', replaces: [] };

const NODE = [-164.0, -42.0];         // OSM node 5640010950 projected
const PLAZA = 'r16257676';            // OSM plaza area around it

const C = {
  post: '#3a3e44', box: '#363a40', copper: '#c0834f', roof: '#b9784a', face: '#f6f3ea', ink: '#141414',
  stone: ['#a5553e', '#b3654a', '#9b4d39'], cap: '#cdc8bf', step: '#b9b4ab', plaque: '#6b5432', bell: '#7a5a26',
  granite: '#8f9295', bollard: '#34373b', lamp: '#ffe2b0',
};

export function build(kit) {
  const THREE = kit.THREE;
  const b = kit.builder();
  const [cx, cz] = NODE;

  // axes: the plaza's long axis (falls back to east-west)
  let U = [1, 0];
  const area = kit.game?.world?.areas?.find(a => a.id === PLAZA);
  if (area) {
    const ring = []; for (let i = 0; i < area.r.length; i += 2) ring.push([area.r[i] / 10, area.r[i + 1] / 10]);
    const o = kit.obb(ring); if (o?.u) U = [o.u[0], o.u[1]];
  }
  const V = [-U[1], U[0]];
  const rotY = Math.atan2(-U[1], U[0]);
  const P = (u, v) => [cx + U[0] * u + V[0] * v, cz + U[1] * u + V[1] * v];
  const W = (u, y, v) => { const p = P(u, v); return [p[0], y, p[1]]; };

  // stadium ring (length along u, width along v)
  const stadium = (len, wid, seg = 8) => {
    const r = wid / 2, a = Math.max(0, len / 2 - r), out = [];
    for (let i = 0; i <= seg; i++) { const t = -Math.PI / 2 + i / seg * Math.PI; out.push(P(a + Math.cos(t) * r, Math.sin(t) * r)); }
    for (let i = 0; i <= seg; i++) { const t = Math.PI / 2 + i / seg * Math.PI; out.push(P(-a + Math.cos(t) * r, Math.sin(t) * r)); }
    return out;
  };

  // ground
  const stepRing = stadium(5.4, 3.6);
  const g0 = kit.heightAt(cx, cz);
  let gLo = g0, gHi = g0;
  for (const [x, z] of stepRing) { const h = kit.heightAt(x, z); gLo = Math.min(gLo, h); gHi = Math.max(gHi, h); }
  const sink = gLo - 0.8;
  const G = gHi;                          // design datum: highest ground under the step

  // ================================================================ base
  const yStep = G + 0.22;
  b.prism(stepRing, sink, yStep, { color: C.step });
  const planter = stadium(4.5, 2.8);
  const yCourse = [yStep, yStep + 0.24, yStep + 0.48, yStep + 0.72];
  for (let i = 0; i < 3; i++) b.walls(planter, yCourse[i], yCourse[i + 1], { color: C.stone[i] });
  const yCap = yCourse[3] + 0.09;
  const capRing = kit.offsetRing(planter, 0.06), capIn = kit.offsetRing(planter, -0.3);
  b.walls(capRing, yCourse[3], yCap, { color: C.cap });
  b.cap(capRing, yCap, { color: C.cap, holes: [capIn.slice().reverse()] });
  b.walls(capIn, yCap - 0.12, yCap, { color: C.cap, inward: true });
  b.cap(capIn, yCap - 0.12, { color: '#7a6a58' });                                       // bed (snow settles)
  // bronze plaque on both long faces
  for (const s of [-1, 1]) {
    const p = P(0, s * 1.42);
    b.box({ x: p[0], z: p[1], y: yStep + 0.3, w: 0.62, d: 0.04, h: 0.38, rotY, color: C.plaque, noSnow: true });
  }

  // ================================================================ tower
  const half = 1.22;                     // 8 ft square
  const postW = 0.3;
  const yPost0 = yCap - 0.12;
  const yBox0 = yPost0 + 7.35;           // clock box bottom
  const yBox1 = yBox0 + 1.72;
  const yHub = (yBox0 + yBox1) / 2;
  const pc = half - postW / 2;
  for (const su of [-1, 1]) for (const sv of [-1, 1]) {
    const p = P(su * pc, sv * pc);
    b.box({ x: p[0], z: p[1], y: yPost0, w: postW, d: postW, h: yBox0 - yPost0, rotY, color: C.post, noSnow: true });
    // copper inner frame column
    const q = P(su * (half - postW - 0.07), sv * (half - postW - 0.07));
    b.box({ x: q[0], z: q[1], y: yPost0, w: 0.14, d: 0.14, h: yBox0 - yPost0, rotY, color: C.copper, noSnow: true });
  }
  // clock box with a band below and a cornice above
  const c0 = P(0, 0);
  b.box({ x: c0[0], z: c0[1], y: yBox0 - 0.1, w: 2 * half + 0.1, d: 2 * half + 0.1, h: 0.12, rotY, color: C.post, bottom: true });
  b.box({ x: c0[0], z: c0[1], y: yBox0, w: 2 * half, d: 2 * half, h: yBox1 - yBox0, rotY, color: C.box, noSnow: true });
  b.box({ x: c0[0], z: c0[1], y: yBox1, w: 2 * half + 0.24, d: 2 * half + 0.24, h: 0.16, rotY, color: C.post, bottom: true });
  // copper pyramid roof with overhang, and a finial
  const yEave = yBox1 + 0.16, yPeak = yEave + 1.35, ro = half + 0.42;
  const eave = [P(-ro, -ro), P(ro, -ro), P(ro, ro), P(-ro, ro)];
  for (let i = 0; i < 4; i++) {
    const a = eave[i], c = eave[(i + 1) % 4];
    face3([a[0], yEave, a[1]], [c[0], yEave, c[1]], [c0[0], yPeak, c0[1]], { color: C.roof }, true);
  }
  b.cap(eave, yEave, { color: C.post, down: true, noSnow: true });
  b.cylinder({ x: c0[0], z: c0[1], y: yPeak - 0.1, r: 0.09, rTop: 0.02, h: 0.7, seg: 6, color: C.roof, noSnow: true });

  // ---- per-face work: trestle bars, clock face
  // a face: outward normal n (unit [x,z]), right r (as seen from outside) = up x n
  const faces = [[U[0], U[1]], [V[0], V[1]], [-U[0], -U[1]], [-V[0], -V[1]]];
  const _m = new THREE.Matrix4(), _e = new THREE.Vector3(), _p = new THREE.Vector3(), _n = new THREE.Vector3();
  // bar between face coords (s0,y0) -> (s1,y1) at plane offset d
  const bar = (n, r, d, s0, y0, s1, y1, w = 0.1, depth = 0.07) => {
    const L = Math.hypot(s1 - s0, y1 - y0); if (L < 1e-3) return;
    const ms = (s0 + s1) / 2, my = (y0 + y1) / 2;
    _e.set(r[0] * (s1 - s0) / L, (y1 - y0) / L, r[1] * (s1 - s0) / L);
    _n.set(n[0], 0, n[1]);
    _p.crossVectors(_n, _e);
    _m.makeBasis(_e, _p, _n).setPosition(cx + n[0] * d + r[0] * ms, my, cz + n[1] * d + r[1] * ms);
    b.geometry(new THREE.BoxGeometry(L + w * 0.6, w, depth), { color: C.copper, noSnow: true }, _m);
  };
  const sIn = half - postW - 0.07;       // copper frame line
  const dPlane = half - 0.12;            // bars sit just inside the post faces
  for (const n of faces) {
    const r = [n[1], -n[0]];
    // upper arch under the clock box, framing the bell
    const arch = (spring, rise, segs = 10) => {
      let prev = null;
      for (let i = 0; i <= segs; i++) {
        const t = i / segs * Math.PI;
        const pt = [Math.cos(t) * sIn, spring + Math.sin(t) * rise];
        if (prev) bar(n, r, dPlane, prev[0], prev[1], pt[0], pt[1], 0.11);
        prev = pt;
      }
    };
    const yA = yBox0 - 0.12 - 1.45;      // upper arch springing
    arch(yA, 1.33);
    // lattice band 1 under it
    const yL1 = yA - 0.62;
    bar(n, r, dPlane, -sIn, yA, sIn, yA, 0.1);
    bar(n, r, dPlane, -sIn, yL1, sIn, yL1, 0.1);
    for (const sx of [-1, 1]) {
      bar(n, r, dPlane, sx * sIn, yL1, 0, yA, 0.07);
      bar(n, r, dPlane, sx * sIn, yA, 0, yL1, 0.07);
      bar(n, r, dPlane, sx * sIn * 0.5, yL1, sx * sIn * 0.5, yA, 0.06);
    }
    // lower arch and second lattice band
    const yB = yL1 - 1.0;
    arch(yB, 0.9, 8);
    const yL2 = yB - 0.6;
    bar(n, r, dPlane, -sIn, yB, sIn, yB, 0.1);
    bar(n, r, dPlane, -sIn, yL2, sIn, yL2, 0.1);
    for (const sx of [-1, 1]) { bar(n, r, dPlane, sx * sIn, yL2, 0, yB, 0.07); bar(n, r, dPlane, sx * sIn, yB, 0, yL2, 0.07); }
    bar(n, r, dPlane, 0, yL2, 0, yB, 0.06);
    // low rail just above the planter
    bar(n, r, dPlane, -sIn, yPost0 + 0.55, sIn, yPost0 + 0.55, 0.1);

    // clock face: white disc (soft glow at night), black bezel, 12 ticks, hub
    const F = (a, yy, off) => [cx + n[0] * (half + off) + r[0] * a, yy, cz + n[1] * (half + off) + r[1] * a];
    const R = 0.61, SEG = 20;
    for (let i = 0; i < SEG; i++) {
      const t0 = i / SEG * Math.PI * 2, t1 = (i + 1) / SEG * Math.PI * 2;
      face3(F(0, yHub, 0.02), F(Math.cos(t0) * R, yHub + Math.sin(t0) * R, 0.02), F(Math.cos(t1) * R, yHub + Math.sin(t1) * R, 0.02),
        { color: C.face, emit: 0.55, noSnow: true }, false, n);
      const ro2 = R + 0.07;
      face4(F(Math.cos(t0) * R, yHub + Math.sin(t0) * R, 0.035), F(Math.cos(t1) * R, yHub + Math.sin(t1) * R, 0.035),
        F(Math.cos(t1) * ro2, yHub + Math.sin(t1) * ro2, 0.035), F(Math.cos(t0) * ro2, yHub + Math.sin(t0) * ro2, 0.035), { color: C.ink, noSnow: true }, n);
    }
    for (let k = 0; k < 12; k++) {
      const t = k / 12 * Math.PI * 2, ca = Math.cos(t), sa = Math.sin(t), tx = -sa, ty = ca;
      const r0 = k % 3 === 0 ? 0.43 : 0.49, r1 = 0.57, w = k % 3 === 0 ? 0.035 : 0.02;
      face4(F(ca * r0 - tx * w, yHub + sa * r0 - ty * w, 0.03), F(ca * r1 - tx * w, yHub + sa * r1 - ty * w, 0.03),
        F(ca * r1 + tx * w, yHub + sa * r1 + ty * w, 0.03), F(ca * r0 + tx * w, yHub + sa * r0 + ty * w, 0.03), { color: C.ink, noSnow: true }, n);
    }
  }
  // bell (37 in cast bronze) hanging in the upper arch, with its yoke
  {
    const yTop = yBox0 - 0.3;
    const prof = [[0.001, 0], [0.47, 0], [0.45, 0.07], [0.36, 0.25], [0.27, 0.55], [0.25, 0.72], [0.15, 0.8], [0.001, 0.82]]
      .map(([rr, yy]) => new THREE.Vector2(rr, yy));
    const geo = new THREE.LatheGeometry(prof, 12);
    const m = new THREE.Matrix4().makeTranslation(c0[0], yTop - 0.82, c0[1]);
    b.geometry(geo, { color: C.bell, noSnow: true }, m);
    b.box({ x: c0[0], z: c0[1], y: yTop, w: 2 * sIn, d: 0.14, h: 0.16, rotY, color: C.post, noSnow: true });
  }

  // ================================================================ plaza furniture
  const colliders = [];
  const benches = (kit.game?.world?.poi?.benches || []).filter(p => Math.hypot(p[0] - cx, p[1] - cz) < 9);
  for (const [x, z] of benches) {
    const a = Math.atan2(z - cz, x - cx), t = [-Math.sin(a), Math.cos(a)];
    const rot = Math.atan2(-t[1], t[0]);
    const y = kit.heightAt(x, z);
    for (const s of [-0.65, 0.65]) b.box({ x: x + t[0] * s, z: z + t[1] * s, y: y - 0.3, w: 0.28, d: 0.4, h: 0.72, rotY: rot, color: C.granite });
    b.box({ x, z, y: y + 0.42, w: 1.9, d: 0.5, h: 0.1, rotY: rot, color: C.granite, bottom: true });
    const ring = [[-0.95, -0.25], [0.95, -0.25], [0.95, 0.25], [-0.95, 0.25]].map(([uu, vv]) => [x + t[0] * uu + Math.cos(a) * vv, z + t[1] * uu + Math.sin(a) * vv]);
    colliders.push({ ring, bottom: y - 1, top: y + 0.52, tag: 'clocktower' });
  }
  // dark bollard lights between the benches
  const ang = benches.map(([x, z]) => ({ a: Math.atan2(z - cz, x - cx), d: Math.hypot(x - cx, z - cz) })).sort((p, q) => p.a - q.a);
  for (let i = 0; i < ang.length; i++) {
    const p = ang[i], q = ang[(i + 1) % ang.length];
    let da = q.a - p.a; if (da <= 0) da += Math.PI * 2;
    const a = p.a + da / 2, d = (p.d + q.d) / 2 + 0.3;
    const x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d, y = kit.heightAt(x, z);
    b.cylinder({ x, z, y: y - 0.3, r: 0.1, h: 1.1, seg: 8, color: C.bollard, noSnow: true, capTop: false });
    b.cylinder({ x, z, y: y + 0.8, r: 0.102, h: 0.08, seg: 8, color: C.lamp, emit: 1, noSnow: true, capTop: false });
    b.cylinder({ x, z, y: y + 0.88, r: 0.1, h: 0.06, seg: 8, color: C.bollard });
  }

  const mesh = kit.mesh(b);
  const group = new THREE.Group();
  group.add(mesh);

  // ================================================================ hands (2 meshes: hour, minute)
  const HANDS = [
    { len: 0.36, tail: 0.08, w: 0.045, off: 0.06 },   // hour
    { len: 0.53, tail: 0.1, w: 0.03, off: 0.08 },     // minute
  ];
  const handMeshes = HANDS.map((H) => {
    const hb = kit.builder();
    for (let f = 0; f < 4; f++) for (let k = 0; k < 2; k++) hb.tri([0, 0, f], [1, 0, f], [0, 1, f], { color: C.ink, noSnow: true });
    const m = kit.mesh(hb);
    m.castShadow = false;
    m.geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(c0[0], yHub, c0[1]), 2.5);
    m.frustumCulled = true;
    return m;
  });
  const setTime = (hour) => {
    const hh = ((hour % 24) + 24) % 24;
    const angs = [(hh % 12) / 12 * Math.PI * 2, (hh % 1) * Math.PI * 2];
    for (let k = 0; k < 2; k++) {
      const H = HANDS[k], th = angs[k], ct = Math.cos(th), st = Math.sin(th);
      const arr = handMeshes[k].geometry.attributes.position.array;
      let o = 0;
      for (const n of faces) {
        const r = [n[1], -n[0]];
        // hand outline in its own frame (x across, y along), CCW as seen from outside: tail, right, tip, left
        const pts = [[0, -H.tail], [H.w, 0], [0, H.len], [-H.w, 0]].map(([x, y]) => {
          const a = x * ct + y * st, v = -x * st + y * ct;
          return [cx + n[0] * (half + H.off) + r[0] * a, yHub + v, cz + n[1] * (half + H.off) + r[1] * a];
        });
        for (const i of [0, 1, 2, 0, 2, 3]) { arr[o++] = pts[i][0]; arr[o++] = pts[i][1]; arr[o++] = pts[i][2]; }
      }
      const nor = handMeshes[k].geometry.attributes.normal.array;
      let q = 0;
      for (const n of faces) for (let i = 0; i < 6; i++) { nor[q++] = n[0]; nor[q++] = 0; nor[q++] = n[1]; }
      handMeshes[k].geometry.attributes.position.needsUpdate = true;
      handMeshes[k].geometry.attributes.normal.needsUpdate = true;
    }
  };
  let shown = -1;
  const game = kit.game;
  const tick = () => {
    const h = game?.hour ?? 12;
    const key = Math.floor(h * 60);
    if (key !== shown) { shown = key; setTime(h); }
  };
  tick();
  for (const m of handMeshes) { m.onBeforeRender = tick; group.add(m); }

  // ================================================================ colliders
  colliders.push({ ring: stepRing, bottom: sink, top: yStep, tag: 'clocktower' });
  colliders.push({ ring: planter, bottom: sink, top: yCap, tag: 'clocktower' });
  colliders.push({ ring: [P(-half, -half), P(half, -half), P(half, half), P(-half, half)], bottom: sink, top: yPeak, tag: 'clocktower' });

  return {
    object: group,
    colliders,
    spots: {
      clockTower: { hands: handMeshes, axisY: yHub, center: [c0[0], yHub, c0[1]], setTime },
      clockTowerTop: [c0[0], yPeak, c0[1]],
    },
  };

  // triangle / quad helpers that orient themselves: toward n (face-local) or, for roofs, away from the tower axis
  function face3(p0, p1, p2, o, outward = false, n = null) {
    const ax = p1[0] - p0[0], ay = p1[1] - p0[1], az = p1[2] - p0[2], bx = p2[0] - p0[0], by = p2[1] - p0[1], bz = p2[2] - p0[2];
    const nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx;
    let ok;
    if (n) ok = nx * n[0] + nz * n[1] > 0;
    else { const mx = (p0[0] + p1[0] + p2[0]) / 3 - cx, mz = (p0[2] + p1[2] + p2[2]) / 3 - cz; ok = (nx * mx + nz * mz > 0) === outward; }
    if (ok) b.tri(p0, p1, p2, o); else b.tri(p0, p2, p1, o);
  }
  function face4(p0, p1, p2, p3, o, n) { face3(p0, p1, p2, o, false, n); face3(p0, p2, p3, o, false, n); }
}
