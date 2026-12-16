// Procedural buildings (one facade shader, batched into 250 m chunks), snowbanks and plow piles.
// Also owns the 2D collision index (footprints + roof heights) and the bank height field.
import * as THREE from 'three';
import { GeoBuilder, ringSign } from './geom.js';
import { undm, pointIn } from './data.js';
import { mulberry } from './shading.js';
import { obb } from './ground.js';

// Style table: archetypes plus a few named buildings researched from photos.
const UNI = ['#8e4c3a', '#b58f68', '#b4aca0', '#7a4536', '#c4b8a4', '#a2765a'];
const HOUSE = ['#c9bfa9', '#8d9caa', '#a35b4a', '#e3dccb', '#6f7f71', '#d8c48a', '#b9b2a6', '#7b5a4a', '#e8e4dc'];
const NAMED = {
  'Chemical Sciences & Engineering Building': { wall: '#94573f', win: { floorH: 3.8, w: 1.1, spacing: 2.6, h: 0.62 } },
  'Dow Environmental Sciences and Engineering Building': { wall: '#a8a49c', win: { floorH: 3.9, w: 2.6, spacing: 3.4, h: 0.5 } },
  'Memorial Union Building': { wall: '#9a5a45', win: { floorH: 4.0, w: 2.8, spacing: 3.6, h: 0.5 } },
  'Fisher Hall': { wall: '#a4664f' },
  'Walker Arts and Humanities Center': { wall: '#a8826a', win: { floorH: 4.0, w: 2.6, spacing: 3.4, h: 0.55 } },
  'Rozsa Center for the Performing Arts': { wall: '#8b5b48', win: { floorH: 5, w: 1.2, spacing: 8, h: 0.3 } },
  'Kanwal and Ann Rekhi Hall': { wall: '#a96f55', win: { floorH: 3.8, w: 2.4, spacing: 3.2, h: 0.5 } },
  'U J Noblet Forestry Building': { wall: '#8a5a44' },
  'Grover C Dillman Hall': { wall: '#8e4c3a' },
  'Great Lakes Research Center': { wall: '#9aa3a8', win: { floorH: 4.2, w: 3.0, spacing: 3.4, h: 0.6 } },
  'Academic Office Building': { wall: '#8e4c3a' },
  'Harold Meese Center': { wall: '#a5654c' },
  'Central Heating Plant': { wall: '#8a6650', win: { floorH: 6, w: 1.5, spacing: 6, h: 0.4 } },
  'Advanced Technology Development Complex': { wall: '#a9a39b' },
  'John J MacInnes Student Ice Arena': { wall: '#b0a796' },
};

export const BUILDING_LANDMARK_IDS = new Set();

export function styleFor(b) {
  const rnd = mulberry(hashStr(b.id));
  const named = b.n && NAMED[b.n];
  const house = ['house', 'detached', 'residential', 'semidetached_house', 'apartments', 'church'].includes(b.k);
  const shed = ['garage', 'garages', 'shed', 'roof', 'carport', 'service', 'storage_tank'].includes(b.k);
  let wall = named?.wall || (house ? HOUSE : UNI)[Math.floor(rnd() * (house ? HOUSE.length : UNI.length))];
  if (b.k === 'dormitory') wall = ['#b58f68', '#a8826a', '#9a5a45'][Math.floor(rnd() * 3)];
  if (b.mat === 'brick' && !named) wall = '#9a5a45';
  let win = named?.win || (shed ? null : house ? { floorH: 3.0, w: 1.0, spacing: 3.6, h: 0.42 } : { floorH: 3.7, w: 1.6 + rnd() * 1.0, spacing: 3.0 + rnd() * 0.6, h: 0.42 + rnd() * 0.1 });
  if (b.h < 4) win = null;
  return { wall, win, roof: house ? (rnd() < 0.5 ? '#4b4f57' : '#5b4b45') : '#8d8a84', pitched: house || b.roof === 'gabled' || b.roof === 'hipped' };
}

function hashStr(s) { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }

export class Buildings {
  constructor(world, terrain, material) {
    this.world = world; this.terrain = terrain; this.mat = material;
    this.list = world.buildings.map(b => ({ ...b, ring: undm(b.r) }));
    this.byId = new Map(this.list.map(b => [b.id, b]));
    // collision index: 20 m cells -> collider indices
    this.colliders = []; this.cell = 20; this.grid = new Map();
  }

  addCollider(ring, bottom, top, tag = null) {
    const c = { ring, bottom, top, tag, minx: Infinity, maxx: -Infinity, minz: Infinity, maxz: -Infinity };
    for (const [x, z] of ring) { c.minx = Math.min(c.minx, x); c.maxx = Math.max(c.maxx, x); c.minz = Math.min(c.minz, z); c.maxz = Math.max(c.maxz, z); }
    const id = this.colliders.push(c) - 1;
    for (let i = Math.floor(c.minx / this.cell); i <= Math.floor(c.maxx / this.cell); i++)
      for (let j = Math.floor(c.minz / this.cell); j <= Math.floor(c.maxz / this.cell); j++) {
        const k = i * 100000 + j; let a = this.grid.get(k); if (!a) this.grid.set(k, a = []); a.push(id);
      }
    return c;
  }
  near(x, z, out) {
    out.length = 0;
    const k = Math.floor(x / this.cell) * 100000 + Math.floor(z / this.cell);
    const a = this.grid.get(k); if (a) for (const i of a) out.push(this.colliders[i]);
    return out;
  }

  build(skipIds) {
    const group = new THREE.Group(); group.name = 'buildings';
    const chunks = new Map();
    for (const b of this.list) {
      const top = b.p + b.h;
      if (skipIds.has(b.id)) continue;
      const st = styleFor(b);
      const cx = b.ring.reduce((s, p) => s + p[0], 0) / b.ring.length, cz = b.ring.reduce((s, p) => s + p[1], 0) / b.ring.length;
      const key = Math.floor(cx / 250) + ',' + Math.floor(cz / 250);
      let gb = chunks.get(key); if (!gb) chunks.set(key, gb = new GeoBuilder());
      const base = b.lo - 1.5;
      if (st.pitched && b.ring.length >= 4) {
        const eave = this.addPitched(gb, b, st, base);
        this.addCollider(b.ring, base, eave, b.id);
      } else {
        // parapet: walls rise 0.6 m above the roof, inner face flipped
        gb.walls(b.ring, base, top + 0.6, { color: st.wall, win: st.win, vBase: b.p });
        gb.walls(b.ring, top, top + 0.6, { color: st.wall, inward: true });
        gb.cap(b.ring, top, { color: st.roof });
        // a rooftop box on big buildings
        if (Math.abs(ringSign(b.ring)) > 2 * 900 && b.h > 8) {
          const o = obb(b.ring);
          gb.box({ x: o.c[0], z: o.c[1], y: top, w: Math.min(10, o.hu), h: 2.8, d: Math.min(6, o.hv), rotY: -Math.atan2(o.u[1], o.u[0]), color: '#9b978f' });
        }
        this.addCollider(b.ring, base, top, b.id);
      }
    }
    for (const gb of chunks.values()) {
      const m = new THREE.Mesh(gb.build(), this.mat);
      m.castShadow = true; m.receiveShadow = true; m.matrixAutoUpdate = false;
      group.add(m);
    }
    return group;
  }

  // Gable roof over the footprint's oriented box. Returns the eave height.
  addPitched(gb, b, st, base) {
    const o = obb(b.ring);
    const half = o.hv + 0.45;
    const rise = Math.min(half * Math.tan(36 * Math.PI / 180), Math.max(2, b.h * 0.45));
    const eave = Math.max(b.p + 2.8, b.p + b.h - rise);
    gb.walls(b.ring, base, eave, { color: st.wall, win: st.win, vBase: b.p });
    gb.cap(b.ring, eave, { color: st.wall });
    const [cx, cz] = o.c, [ux, uz] = o.u, [vx, vz] = o.v, L = o.hu + 0.45;
    const P = (u, v, y) => [cx + ux * u + vx * v, y, cz + uz * u + vz * v];
    const y0 = eave - 0.25, y1 = eave + rise;
    const roof = { color: st.roof };
    // two slopes (each face's front side points up/outward)
    const A = P(-L, -half, y0), B = P(L, -half, y0), C = P(L, 0, y1), D = P(-L, 0, y1);
    const E = P(-L, half, y0), F = P(L, half, y0);
    addUpQuad(gb, A, B, C, D, roof); addUpQuad(gb, F, E, D, C, roof);
    // gable ends (wall colour)
    addOut(gb, A, D, E, { color: st.wall }, [cx, cz]); addOut(gb, B, F, C, { color: st.wall }, [cx, cz]);
    // underside so the overhang is not see-through
    addUpQuad(gb, A, E, F, B, { color: st.wall, noSnow: true }, true);
    return eave;
  }
}

function addUpQuad(gb, a, b, c, d, o, down = false) {
  // orient so the normal has positive y (or negative if down)
  const n = triNormalY(a, b, c);
  if ((n > 0) !== !down) gb.quad(a, d, c, b, o); else gb.quad(a, b, c, d, o);
}
function addOut(gb, a, b, c, o, center) {
  const mx = (a[0] + b[0] + c[0]) / 3, mz = (a[2] + b[2] + c[2]) / 3;
  const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
  const nx = uy * vz - uz * vy, nz = ux * vy - uy * vx;
  if (nx * (mx - center[0]) + nz * (mz - center[1]) > 0) gb.tri(a, b, c, o); else gb.tri(a, c, b, o);
}
function triNormalY(a, b, c) {
  const ux = b[0] - a[0], uz = b[2] - a[2], vx = c[0] - a[0], vz = c[2] - a[2];
  return uz * vx - ux * vz;
}

// ------------------------------------------------------------------------------------------------ snowbanks
// Profile shared by geometry and collision: f = |offset| / halfWidth in [0,1].
export const bankProfile = (f) => f >= 1 ? 0 : Math.pow(1 - f * f, 0.8);
export function lump(s, seed) {
  const x = s / 3.7 + seed * 17.3, i = Math.floor(x), t = x - i, u = t * t * (3 - 2 * t);
  const h = (n) => { let v = Math.imul((n + seed * 7919) | 0, 0x27d4eb2d); v ^= v >>> 15; v = Math.imul(v, 0x85ebca6b); v ^= v >>> 13; return (v >>> 0) / 4294967296; };
  return 0.86 + 0.28 * (h(i) * (1 - u) + h(i + 1) * u);
}

export class Snowbanks {
  constructor(world, terrain, material, doors = []) {
    this.terrain = terrain; this.mat = material;
    // gaps at doors: any bank point within 3.5 m of a door ends the run
    const dg = new Map(), DC = 8;
    for (const [x, z] of doors) { const k = Math.floor(x / DC) * 100000 + Math.floor(z / DC); let a = dg.get(k); if (!a) dg.set(k, a = []); a.push([x, z]); }
    const nearDoor = (p) => {
      const cx = Math.floor(p[0] / DC), cz = Math.floor(p[1] / DC);
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const arr = dg.get((cx + a) * 100000 + cz + b); if (arr) for (const d of arr) if (Math.hypot(d[0] - p[0], d[1] - p[1]) < 3.5) return true; }
      return false;
    };
    this.segs = []; this.cell = 8; this.grid = new Map();
    this.piles = world.piles.map(([x, z, r, h]) => ({ x, z, r, h, y: terrain.heightAt(x, z) }));
    // split runs at sharp turns so the inner side of a bank never folds over itself
    this.banks = [];
    world.banks.forEach((b, i) => {
      const pts = []; for (let k = 0; k < b.pts.length; k += 2) pts.push([b.pts[k], b.pts[k + 1]]);
      let run = [pts[0]];
      for (let k = 1; k < pts.length; k++) {
        if (nearDoor(pts[k])) { if (run.length >= 3) this.banks.push({ h: b.h, w: b.w, pts: run, seed: (i * 13 + k) % 997 }); run = []; continue; }
        if (!run.length) { run.push(pts[k]); continue; }
        if (run.length >= 2 && k < pts.length) {
          const a = run[run.length - 2], c = run[run.length - 1], d = pts[k];
          const ang = Math.abs(Math.atan2((c[0] - a[0]) * (d[1] - c[1]) - (c[1] - a[1]) * (d[0] - c[0]), (c[0] - a[0]) * (d[0] - c[0]) + (c[1] - a[1]) * (d[1] - c[1])));
          if (ang > 0.6) { if (run.length >= 3) this.banks.push({ h: b.h, w: b.w, pts: run, seed: (i * 7 + k) % 997 }); run = [c]; }
        }
        run.push(pts[k]);
      }
      if (run.length >= 3) this.banks.push({ h: b.h, w: b.w, pts: run, seed: i % 997 });
    });
    for (const b of this.banks) {
      let s = 0;
      for (let i = 1; i < b.pts.length; i++) {
        const a = b.pts[i - 1], c = b.pts[i];
        const L = Math.hypot(c[0] - a[0], c[1] - a[1]);
        const seg = { ax: a[0], az: a[1], bx: c[0], bz: c[1], L, s0: s, h: b.h, hw: b.w / 2, seed: b.seed, first: i === 1, last: i === b.pts.length - 1 };
        s += L;
        this.segs.push(seg);
        const pad = b.w / 2;
        for (let gx = Math.floor((Math.min(a[0], c[0]) - pad) / this.cell); gx <= Math.floor((Math.max(a[0], c[0]) + pad) / this.cell); gx++)
          for (let gz = Math.floor((Math.min(a[1], c[1]) - pad) / this.cell); gz <= Math.floor((Math.max(a[1], c[1]) + pad) / this.cell); gz++) {
            const k = gx * 100000 + gz; let arr = this.grid.get(k); if (!arr) this.grid.set(k, arr = []); arr.push(seg);
          }
      }
    }
    this.pileGrid = new Map();
    this.piles.forEach(p => {
      for (let gx = Math.floor((p.x - p.r) / this.cell); gx <= Math.floor((p.x + p.r) / this.cell); gx++)
        for (let gz = Math.floor((p.z - p.r) / this.cell); gz <= Math.floor((p.z + p.r) / this.cell); gz++) {
          const k = gx * 100000 + gz; let arr = this.pileGrid.get(k); if (!arr) this.pileGrid.set(k, arr = []); arr.push(p);
        }
    });
  }

  // Height of snow above the terrain at (x, z) from banks and piles.
  snowAt(x, z) {
    const k = Math.floor(x / this.cell) * 100000 + Math.floor(z / this.cell);
    let best = 0;
    const arr = this.grid.get(k);
    if (arr) for (const s of arr) {
      const dx = s.bx - s.ax, dz = s.bz - s.az, L2 = s.L * s.L || 1e-9;
      let t = ((x - s.ax) * dx + (z - s.az) * dz) / L2;
      // rounded ends only at the run ends
      let endFade = 1;
      if (t < 0) { if (!s.first) continue; endFade = Math.max(0, 1 + t * s.L / s.hw); t = 0; }
      if (t > 1) { if (!s.last) continue; endFade = Math.max(0, 1 - (t - 1) * s.L / s.hw); t = 1; }
      const px = s.ax + dx * t, pz = s.az + dz * t;
      const d = Math.hypot(x - px, z - pz);
      const h = s.h * lump(s.s0 + t * s.L, s.seed) * bankProfile(d / s.hw) * endFade;
      if (h > best) best = h;
    }
    const pa = this.pileGrid.get(k);
    if (pa) for (const p of pa) {
      const d = Math.hypot(x - p.x, z - p.z) / p.r;
      if (d < 1) best = Math.max(best, p.h * Math.pow(1 - d * d, 0.6));
    }
    return best;
  }

  build() {
    const group = new THREE.Group(); group.name = 'snowbanks';
    const chunks = new Map();
    const T = this.terrain;
    const offs = [-1, -0.7, -0.35, 0, 0.35, 0.7, 1];
    const dirty = new THREE.Color('#c3c7cf'), clean = new THREE.Color('#f4f7fc');
    const tmp = new THREE.Color();
    for (const b of this.banks) {
      const c = b.pts[Math.floor(b.pts.length / 2)];
      const key = Math.floor(c[0] / 250) + ',' + Math.floor(c[1] / 250);
      let gb = chunks.get(key); if (!gb) chunks.set(key, gb = new GeoBuilder());
      const hw = b.w / 2;
      // rings of cross-section points along the polyline
      const rings = [];
      let s = 0;
      for (let i = 0; i < b.pts.length; i++) {
        const p = b.pts[i], a = b.pts[Math.max(0, i - 1)], q = b.pts[Math.min(b.pts.length - 1, i + 1)];
        if (i > 0) s += Math.hypot(p[0] - a[0], p[1] - a[1]) * 0 + Math.hypot(p[0] - b.pts[i - 1][0], p[1] - b.pts[i - 1][1]);
        const L = Math.hypot(q[0] - a[0], q[1] - a[1]) || 1;
        const nx = -(q[1] - a[1]) / L, nz = (q[0] - a[0]) / L;
        const endF = (i === 0 || i === b.pts.length - 1) ? 0.35 : 1;
        const hh = b.h * lump(s, b.seed) * endF;
        rings.push(offs.map(f => {
          const x = p[0] + nx * f * hw, z = p[1] + nz * f * hw;
          return [x, T.heightAt(x, z) + hh * bankProfile(Math.abs(f)) - (Math.abs(f) === 1 ? 0.15 : 0), z];
        }));
      }
      for (let i = 1; i < rings.length; i++) {
        const r0 = rings[i - 1], r1 = rings[i];
        for (let k = 0; k < offs.length - 1; k++) {
          const edge = Math.abs(offs[k]) === 1 || Math.abs(offs[k + 1]) === 1;
          tmp.copy(clean).lerp(dirty, edge ? 0.55 : 0);
          // keep normals pointing up: order depends on side
          gb.quad(r0[k], r1[k], r1[k + 1], r0[k + 1], { color: tmp });
        }
      }
    }
    // piles: squashed low-poly domes
    const dome = new THREE.IcosahedronGeometry(1, 2);
    const m4 = new THREE.Matrix4();
    for (const p of this.piles) {
      const key = Math.floor(p.x / 250) + ',' + Math.floor(p.z / 250);
      let gb = chunks.get(key); if (!gb) chunks.set(key, gb = new GeoBuilder());
      const g = dome.clone();
      const pos = g.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        let x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
        const d = Math.hypot(x, z);
        // perturb by direction (not vertex index) so shared corners stay welded
        const wob = Math.sin(x * 5.1 + z * 3.7 + p.x) * 0.5 + Math.sin(x * 2.3 - z * 4.1 + p.z) * 0.5;
        y = y < 0 ? -0.3 : Math.pow(Math.max(0, 1 - d * d), 0.6) * (0.92 + 0.12 * wob);
        pos.setXYZ(i, x * p.r * (0.95 + 0.08 * wob), y * p.h, z * p.r * (0.95 + 0.08 * wob));
      }
      m4.makeTranslation(p.x, p.y, p.z);
      gb.geometry(g, { color: '#e9edf3' }, m4);
    }
    for (const gb of chunks.values()) {
      const geo = gb.build();
      fixUp(geo);
      smoothNormals(geo);
      const m = new THREE.Mesh(geo, this.mat);
      m.receiveShadow = true; m.castShadow = true; m.matrixAutoUpdate = false;
      group.add(m);
    }
    return group;
  }
}

// Flip any triangle whose normal points down (banks are open surfaces seen from above).
function fixUp(geo) {
  const p = geo.attributes.position.array, n = geo.attributes.normal.array;
  for (let i = 0; i < p.length; i += 9) {
    if (n[i + 1] < 0) {
      for (let k = 0; k < 3; k++) { const t = p[i + 3 + k]; p[i + 3 + k] = p[i + 6 + k]; p[i + 6 + k] = t; }
      for (let v = 0; v < 3; v++) for (let k = 0; k < 3; k++) n[i + v * 3 + k] *= -1;
    }
  }
}

// Average face normals over vertices that share a position, so banks read as soft drifts, not shards.
function smoothNormals(geo) {
  const p = geo.attributes.position.array, n = geo.attributes.normal.array;
  const acc = new Map();
  const key = (i) => `${Math.round(p[i] * 20)},${Math.round(p[i + 1] * 20)},${Math.round(p[i + 2] * 20)}`;
  for (let i = 0; i < p.length; i += 3) {
    const k = key(i); let a = acc.get(k); if (!a) acc.set(k, a = [0, 0, 0]);
    a[0] += n[i]; a[1] += n[i + 1]; a[2] += n[i + 2];
  }
  for (let i = 0; i < p.length; i += 3) {
    const a = acc.get(key(i)); const L = Math.hypot(a[0], a[1], a[2]) || 1;
    n[i] = a[0] / L; n[i + 1] = a[1] / L; n[i + 2] = a[2] / L;
  }
}

export { pointIn };
