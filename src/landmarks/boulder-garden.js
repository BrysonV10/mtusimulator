// The Keweenaw Boulder Garden (Michigan Tech, est. 2010), "in the center of the main campus between Dillman and
// Fisher Halls" (Bill Rose, GSA 2011 handout; mtu.edu Facilities: "southeast of Dillman Hall").
//
// About 40 glacial boulders (1-2 m) trucked in from the Mohawk Sand and Gravel quarry (Ahmeek), chosen so that the
// whole Keweenaw rift is in one place: ~3/4 basalt (vesicular flow tops, ophitic and pegmatitic flow interiors),
// the rest red Copper Harbor conglomerate and Jacobsville-type red sandstone, plus a few pink-grey granitic erratics.
// Look (geo.mtu.edu Boulder_Garden photos, GSA handout cover in snow, mtu.edu grounds card):
//  - upright, rounded, egg- and loaf-shaped boulders standing on end, set singly and in loose groups of 2-4 in mulch
//    beds scattered across an open lawn under a few large trees; no fence, no paving;
//  - colours: mid/dark grey and grey-green basalt, red-brown sandstone and conglomerate, a few pale grey ones;
//  - in winter: thick snow caps on every top, drifts banked against the bases;
//  - since 2026: a black "Keweenaw Boulder Garden / Where Rocks Tell Stories" sign on two black posts with a gold
//    band (Department of Geological and Mining Engineering and Sciences), and a portrait-format tribute sign to
//    Prof. William "Bill" Rose (1944-2025) among the rocks (blogs.mtu.edu/geo, June 2026).
// Plan: the kidney-shaped lawn (OSM landuse=grass way 222812483) east of the round plaza (garden way 1200924888),
// bounded by the plaza ring path to the west, the Dillman walk to the north/east and the central walk past Fisher's
// north entrance to the south. The OSM "Float Copper" rock (node 11142652729, by the library) and the mining-school
// plaque (node 4911284278) are separate monuments ~100 m west and are not part of this garden.

export const meta = { id: 'boulder-garden', name: 'Keweenaw Boulder Garden', replaces: [] };

// OSM way 222812483 (landuse=grass), local metres
const LAWN = [[143.5, 35.2], [150.3, 40.8], [154.7, 47.4], [157.5, 54.9], [158.6, 61.2], [158.4, 65.5], [157.1, 68.6],
  [154.6, 71.8], [149.7, 73.1], [144.6, 72.6], [138.8, 70.7], [130.2, 67.0], [127.1, 63.7], [123.8, 59.2], [121.3, 46.0],
  [124.7, 38.2], [130.3, 34.1]];
const HYDRANT = [125.5, 61.8];        // OSM node 6857978654 (the yellow hydrant seen in the snow photo)

// rock types: base colours (sRGB) with a per-facet jitter amount
const ROCK = {
  basalt: { c: ['#4d504e', '#55585a', '#5f625e', '#474b4a'], j: 0.10 },
  basaltGreen: { c: ['#56594f', '#5f6255', '#4f5448'], j: 0.10 },
  greyAmyg: { c: ['#7d7d78', '#86847d', '#73746f'], j: 0.12 },     // weathered vesicular flow tops, pale grey
  sandstone: { c: ['#86493a', '#8f5241', '#7a4336'], j: 0.09 },     // Jacobsville red
  conglom: { c: ['#6f4136', '#7e4a3c', '#5e3a33', '#8a5a4a'], j: 0.18 },
  granite: { c: ['#9a8378', '#8e7a72', '#a58e82'], j: 0.14 },
};
// weighted mix, ~3/4 basalt by design (GSA handout)
const MIX = ['basalt', 'basalt', 'basalt', 'basaltGreen', 'basaltGreen', 'greyAmyg', 'greyAmyg', 'basalt',
  'sandstone', 'conglom', 'sandstone', 'conglom', 'granite'];

function mulberry(a) {
  return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
function pointIn(R, x, z) {
  let c = false;
  for (let i = 0, j = R.length - 1; i < R.length; j = i++) {
    const [xi, zi] = R[i], [xj, zj] = R[j];
    if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c;
  }
  return c;
}
function edgeDist(R, x, z) {
  let best = 1e9;
  for (let i = 0, j = R.length - 1; i < R.length; j = i++) {
    const ax = R[j][0], az = R[j][1], dx = R[i][0] - ax, dz = R[i][1] - az, L2 = dx * dx + dz * dz || 1e-9;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2));
    best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t));
  }
  return best;
}

export function build(kit) {
  const THREE = kit.THREE;
  const b = kit.builder();
  const rnd = mulberry(1096);          // the rift opened ~1096 Ma
  const colliders = [];

  // trees already standing on the lawn (world.trees: x, z, kind, scale)
  const trees = [];
  const wt = kit.game?.world?.trees || [];
  for (let i = 0; i < wt.length; i += 4) {
    const x = wt[i], z = wt[i + 1];
    if (x > 115 && x < 165 && z > 28 && z < 80) trees.push([x, z]);
  }

  // ---------------------------------------------------------------- layout: beds of 1-4 boulders
  const SIGN = [133.6, 66.2];            // main sign on the lawn edge, facing the central walk
  const TRIB = [140.5, 63.6];            // Bill Rose tribute sign, a few metres in among the rocks
  const placed = [];
  const ok = (x, z, r) => {
    if (!pointIn(LAWN, x, z) || edgeDist(LAWN, x, z) < r + 1.6) return false;
    if (Math.hypot(x - HYDRANT[0], z - HYDRANT[1]) < r + 1.5) return false;
    if (Math.hypot(x - SIGN[0], z - SIGN[1]) < r + 2.2) return false;
    if (Math.hypot(x - TRIB[0], z - TRIB[1]) < r + 2.4) return false;
    if (Math.abs(x - TRIB[0]) < r + 1.3 && z > TRIB[1] && z < TRIB[1] + 9) return false;   // keep its view to the walk open
    for (const [tx, tz] of trees) if (Math.hypot(x - tx, z - tz) < r + 1.1) return false;
    for (const p of placed) if (Math.hypot(x - p.x, z - p.z) < r + p.r + 0.7) return false;
    return true;
  };
  // bed centres spread over the lawn (hand-placed, in the loose scatter the photos show)
  const BEDS = [[129, 43], [137, 40], [145, 43], [127, 53], [135, 50], [143, 52], [151, 53], [133, 59], [141, 61],
    [149, 62], [154, 67], [146, 69], [138, 66], [130, 37]];
  for (const [bx, bz] of BEDS) {
    const n = 1 + Math.floor(rnd() * 3.6);
    for (let k = 0, tries = 0; k < n && tries < 30; tries++) {
      const big = rnd();
      const h = 0.95 + big * 1.15;                          // 0.95 .. 2.1 m above the snow
      const r = 0.45 + rnd() * 0.25 + big * 0.25;           // footprint radius
      const a = rnd() * Math.PI * 2, d = k === 0 ? rnd() * 1.2 : 1.4 + rnd() * 1.8;
      const x = bx + Math.cos(a) * d, z = bz + Math.sin(a) * d;
      if (!ok(x, z, r)) continue;
      placed.push({ x, z, r, h, type: MIX[Math.floor(rnd() * MIX.length)] });
      k++;
    }
  }

  // ---------------------------------------------------------------- boulders
  const ico = new THREE.IcosahedronGeometry(1, 1).toNonIndexed();
  const P0 = ico.attributes.position;
  const v = new THREE.Vector3(), m4 = new THREE.Matrix4(), e = new THREE.Euler(), q = new THREE.Quaternion();
  const col = new THREE.Color(), tmp = new THREE.Color();
  const rndUnit = () => { const t = rnd() * Math.PI * 2, u = rnd() * 2 - 1, s = Math.sqrt(1 - u * u); return [Math.cos(t) * s, u, Math.sin(t) * s]; };

  for (const R of placed) {
    const g = kit.heightAt(R.x, R.z);
    const k1 = rndUnit(), k2 = rndUnit(), k3 = rndUnit(), s1 = rnd() * 6, s2 = rnd() * 6, s3 = rnd() * 6;
    const sx = R.r * (0.95 + rnd() * 0.2), sz = R.r * (0.7 + rnd() * 0.3);
    const top = R.h * (0.85 + rnd() * 0.15);
    const lean = 0.06 + rnd() * 0.12;
    const rotY = rnd() * Math.PI * 2;
    const sink = 0.3;                                         // buried in snow
    e.set((rnd() - 0.5) * lean * 2, rotY, (rnd() - 0.5) * lean * 2);
    q.setFromEuler(e);
    m4.compose(new THREE.Vector3(R.x, g - sink, R.z), q, new THREE.Vector3(1, 1, 1));
    const type = ROCK[R.type];
    const base = type.c[Math.floor(rnd() * type.c.length)];
    // displaced vertex from its unit direction only, so shared corners stay welded
    const disp = (x, y, z, inf = 0) => {
      const n = 0.09 * Math.sin((x * k1[0] + y * k1[1] + z * k1[2]) * 3.1 + s1)
        + 0.07 * Math.sin((x * k2[0] + y * k2[1] + z * k2[2]) * 5.3 + s2)
        + 0.04 * Math.sin((x * k3[0] + y * k3[1] + z * k3[2]) * 8.7 + s3);
      const rr = 1 + n;
      let X = x * rr * sx, Z = z * rr * sz, Y;
      // egg standing on end: full height above, short flat bottom below
      // blunt, glacier-rounded crown: the upper cap is squashed so it holds a snow cap
      const yy = y > 0.62 ? 0.62 + (y - 0.62) * 0.4 : y;
      if (y >= 0) Y = yy * rr * (top + sink - 0.15) / 0.772; else Y = Math.max(y * rr * 0.6, -0.35);
      const t = Math.max(0, Y) / (top + sink);
      X *= 1 - 0.1 * t * t; Z *= 1 - 0.08 * t * t;
      if (inf) { X += x * inf; Z += z * inf; Y += inf * (0.6 + 1.2 * y); }   // cap: a thin shell, thickest on top
      return v.set(X, Y + 0.15, Z).applyMatrix4(m4).toArray();
    };
    let yMax = -1e9;
    const capAt = 0.35 + rnd() * 0.2;          // how far down the cap reaches (wind, sun)
    for (let i = 0; i < P0.count; i += 3) {
      const p = [0, 1, 2].map(j => disp(P0.getX(i + j), P0.getY(i + j), P0.getZ(i + j)));
      for (const pp of p) yMax = Math.max(yMax, pp[1]);
      // per-facet tone: a hash of the facet's direction (speckled conglomerate, mottled basalt)
      const hx = P0.getX(i) + P0.getX(i + 1) * 1.7, hz = P0.getZ(i + 2) * 2.3 - P0.getY(i);
      const h = Math.sin(hx * 12.9898 + hz * 78.233 + s1) * 43758.5453;
      const f = (h - Math.floor(h)) - 0.5;
      tmp.set(base); col.copy(tmp).multiplyScalar(1 + f * type.j * 2.2);
      b.tri(p[0], p[1], p[2], { color: col });
      // snow cap: the crown facets again, puffed up and out a little (the photos show thick pillowy caps)
      const ymin = Math.min(P0.getY(i), P0.getY(i + 1), P0.getY(i + 2));
      if (ymin > capAt) {
        const c = [0, 1, 2].map(j => disp(P0.getX(i + j), P0.getY(i + j), P0.getZ(i + j), 0.07 + 0.04 * R.h));
        b.tri(c[0], c[1], c[2], { color: '#f3f6fb' });
      }
    }
    // drift banked against the base
    const SEG = 9, rIn = R.r * 0.75, rOut = R.r * 1.55 + 0.25;
    const ring = [];
    for (let i = 0; i < SEG; i++) {
      const a = i / SEG * Math.PI * 2 + rotY, ca = Math.cos(a), sa = Math.sin(a);
      const wob = 0.85 + 0.3 * Math.abs(Math.sin(a * 2 + s2));
      const xo = R.x + ca * rOut * wob, zo = R.z + sa * rOut * wob * 0.9;
      ring.push({ i: [R.x + ca * rIn, g + 0.22 + 0.1 * wob, R.z + sa * rIn * 0.85], o: [xo, kit.heightAt(xo, zo) - 0.05, zo] });
    }
    for (let i = 0; i < SEG; i++) {
      const A = ring[i], B = ring[(i + 1) % SEG];
      b.quad(A.o, A.i, B.i, B.o, { color: '#eef2f8' });
    }
    // collider: an 8-point ring a bit inside the base, top at the boulder's top
    const cr = [];
    for (let i = 0; i < 8; i++) {
      const a = i / 8 * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
      cr.push([R.x + (ca * Math.cos(rotY) + sa * Math.sin(rotY)) * sx * 0.85, R.z + (-ca * Math.sin(rotY) + sa * Math.cos(rotY)) * sz * 0.85]);
    }
    R.top = yMax;
    colliders.push({ ring: cr, bottom: g - 1, top: yMax + 0.1, tag: 'boulder-garden' });
  }

  // ---------------------------------------------------------------- signs
  const POST = '#151617', PANEL = '#1b1c1e';
  const sg = { pos: [], uv: [], nor: [] };
  // a sign: centre (x, z), facing direction f (unit [x,z] the text faces), panel w x h, bottom yb above ground,
  // atlas rect [u0, v0, u1, v1] (v from the top of the canvas)
  const sign = (x, z, f, w, h, yb, postTop, rect) => {
    const g = Math.min(kit.heightAt(x, z), kit.heightAt(x + f[1] * w / 2, z - f[0] * w / 2), kit.heightAt(x - f[1] * w / 2, z + f[0] * w / 2));
    const r = [f[1], -f[0]];                                    // right, as seen by the reader facing -f
    const rotY = Math.atan2(-f[1], f[0]) + Math.PI / 2;
    // posts: square steel, just outside the panel
    for (const s of [-1, 1]) {
      const px = x + r[0] * s * (w / 2 + 0.04), pz = z + r[1] * s * (w / 2 + 0.04);
      b.box({ x: px, z: pz, y: g - 0.4, w: 0.07, d: 0.07, h: postTop + 0.4, rotY, color: POST });
    }
    // panel body (back and edges)
    b.box({ x, z, y: g + yb, w, d: 0.03, h, rotY, color: PANEL, noSnow: true });
    b.box({ x, z, y: g + yb + h, w: w + 0.02, d: 0.05, h: 0.015, rotY, color: PANEL });  // top edge collects snow
    // textured face
    const o = 0.018;
    const c = (s, t) => [x + r[0] * s * w / 2 + f[0] * o, g + yb + t * h, z + r[1] * s * w / 2 + f[1] * o];
    const [u0, v0, u1, v1] = rect;
    const P = [c(-1, 0), c(1, 0), c(1, 1), c(-1, 1)];
    const U = [[u0, 1 - v1], [u1, 1 - v1], [u1, 1 - v0], [u0, 1 - v0]];
    for (const i of [0, 1, 2, 0, 2, 3]) { sg.pos.push(...P[i]); sg.uv.push(...U[i]); sg.nor.push(f[0], 0, f[1]); }
    // reader faces the panel: winding must face +f
    colliders.push({ ring: [[x + r[0] * (w / 2 + 0.1) + f[0] * 0.1, z + r[1] * (w / 2 + 0.1) + f[1] * 0.1], [x - r[0] * (w / 2 + 0.1) + f[0] * 0.1, z - r[1] * (w / 2 + 0.1) + f[1] * 0.1],
      [x - r[0] * (w / 2 + 0.1) - f[0] * 0.1, z - r[1] * (w / 2 + 0.1) - f[1] * 0.1], [x + r[0] * (w / 2 + 0.1) - f[0] * 0.1, z + r[1] * (w / 2 + 0.1) - f[1] * 0.1]],
      bottom: g - 1, top: g + postTop, tag: 'boulder-garden' });
  };
  // main sign faces the central walk (toward the south-west, Fisher's entrance side)
  const toWalk = (() => { const dx = 129.4 - SIGN[0] - 1.5, dz = 71.4 - SIGN[1] + 1.0, L = Math.hypot(dx, dz); return [dx / L, dz / L]; })();
  sign(SIGN[0], SIGN[1], toWalk, 1.3, 0.76, 0.92, 1.72, [0, 0, 1, 600 / 1024]);
  // tribute sign among the rocks, facing the walk too, a few metres in
  const trib = TRIB;
  const toWalk2 = (() => { const dx = 140 - trib[0], dz = 75 - trib[1], L = Math.hypot(dx, dz); return [dx / L, dz / L]; })();
  sign(trib[0], trib[1], toWalk2, 0.72, 0.92, 0.55, 1.5, [0, 600 / 1024, 330 / 1024, 1]);

  const tex = kit.textTexture(1024, 1024, (c, W) => {
    c.fillStyle = '#1b1c1e'; c.fillRect(0, 0, 1024, 1024);
    // --- main sign (0..1024 x 0..600)
    c.fillStyle = '#f4f4f2'; c.textBaseline = 'alphabetic';
    c.font = '600 92px "Helvetica Neue", Arial, sans-serif';
    c.fillText('Keweenaw', 58, 150); c.fillText('Boulder Garden', 58, 252);
    c.font = '500 46px "Helvetica Neue", Arial, sans-serif'; c.fillText('Where Rocks Tell Stories', 60, 330);
    c.font = '400 28px "Helvetica Neue", Arial, sans-serif';
    c.fillText('Created by the vision of Professor William “Bill” Rose (1944–2025)', 60, 440);
    c.fillStyle = '#ffcd00'; c.fillRect(40, 482, 944, 74);
    c.fillStyle = '#111111'; c.font = '500 22px "Helvetica Neue", Arial, sans-serif';
    c.fillText('Department of Geological and Mining Engineering and Sciences', 60, 528);
    c.font = '700 20px "Helvetica Neue", Arial, sans-serif'; c.fillText('Michigan', 880, 512); c.fillText('Tech', 880, 534);
    c.fillRect(850, 498, 22, 36);
    // --- tribute sign (0..330 x 600..1024)
    const ox = 0, oy = 600;
    c.fillStyle = '#1b1c1e'; c.fillRect(ox, oy, 330, 424);
    // photo: lake, far shore, sky
    c.fillStyle = '#b9c9d6'; c.fillRect(ox + 22, oy + 18, 286, 70);
    c.fillStyle = '#3d4a3a'; c.fillRect(ox + 22, oy + 70, 286, 18);
    c.fillStyle = '#6f8ea6'; c.fillRect(ox + 22, oy + 88, 286, 40);
    c.fillStyle = '#5b5a52'; c.fillRect(ox + 22, oy + 128, 286, 30);
    c.fillStyle = '#c8c4b6'; c.beginPath(); c.ellipse(ox + 190, oy + 70, 20, 24, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#8d9aa6'; c.fillRect(ox + 165, oy + 96, 52, 62);
    c.fillStyle = '#f2f2ee'; c.font = '700 17px Arial, sans-serif'; c.fillText('Professor William “Bill” Rose (1944–2025)', ox + 22, oy + 184);
    c.fillStyle = '#c9c9c4';
    for (let col2 = 0; col2 < 2; col2++) for (let i = 0; i < 12; i++) c.fillRect(ox + 22 + col2 * 148, oy + 200 + i * 12, 134 - ((i * 37 + col2 * 11) % 30), 5);
    c.fillStyle = '#ffcd00'; c.fillRect(ox + 14, oy + 362, 302, 40);
    c.fillStyle = '#111111'; c.font = '500 11px Arial, sans-serif'; c.fillText('Department of Geological and Mining Engineering and Sciences', ox + 22, oy + 386);
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(sg.pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(sg.nor, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(sg.uv, 2));
  const signs = new THREE.Mesh(geo, kit.signMaterial(tex, { emissive: 0.04 }));
  signs.matrixAutoUpdate = false; signs.receiveShadow = true;

  const group = new THREE.Group();
  group.add(kit.mesh(b));
  group.add(signs);

  const tallest = placed.reduce((a, p) => (p.top > (a?.top ?? -1e9) ? p : a), null);
  const vx = 128.0, vz = 71.0;
  return {
    object: group,
    colliders,
    spots: {
      boulderGarden: [vx, kit.heightAt(vx, vz), vz],
      boulderGardenTop: tallest ? [tallest.x, tallest.top, tallest.z] : undefined,
    },
  };
}
