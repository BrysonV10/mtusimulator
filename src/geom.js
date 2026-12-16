// GeoBuilder: accumulates flat-shaded triangles with the world-material attributes, then emits one BufferGeometry.
// Used by procedural buildings, snowbanks and every landmark (via the kit).
//
// Attributes per vertex: position, normal, color (linear), aWin (floorH, winW, spacing, winH frac),
// aUV2 (u along wall, v above wall base), emit (0..1 warm glow), noSnow (1 = never snow-covered).
import * as THREE from 'three';

const _c = new THREE.Color();
const _v = new THREE.Vector3(), _n = new THREE.Vector3(), _a = new THREE.Vector3(), _b = new THREE.Vector3();

export function toLinear(color) {
  if (color instanceof THREE.Color) return color;
  if (Array.isArray(color)) return _c.setRGB(color[0], color[1], color[2]);
  return _c.set(color);
}

export class GeoBuilder {
  constructor() {
    this.pos = []; this.nor = []; this.col = []; this.win = []; this.uv2 = []; this.emi = []; this.nos = [];
  }
  get vertexCount() { return this.pos.length / 3; }
  get triangleCount() { return this.pos.length / 9; }

  _style(o) {
    const c = toLinear(o.color ?? '#cccccc');
    return {
      r: c.r, g: c.g, b: c.b,
      win: o.win ? [o.win.floorH ?? 3.7, o.win.w ?? 1.4, o.win.spacing ?? 3, o.win.h ?? 0.45] : [0, 0, 0, 0],
      emit: o.emit ?? 0, noSnow: o.noSnow ? 1 : 0,
    };
  }

  // One triangle. p: three [x,y,z]. uv: optional three [u,v] for windows. Normal is computed (flat).
  tri(p0, p1, p2, o = {}, uv = null, st = null) {
    const s = st || this._style(o);
    _a.set(p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]);
    _b.set(p2[0] - p0[0], p2[1] - p0[1], p2[2] - p0[2]);
    _n.crossVectors(_a, _b);
    const L = _n.length();
    if (L < 1e-9) return;
    _n.divideScalar(L);
    for (let i = 0; i < 3; i++) {
      const p = i === 0 ? p0 : i === 1 ? p1 : p2;
      this.pos.push(p[0], p[1], p[2]);
      this.nor.push(_n.x, _n.y, _n.z);
      this.col.push(s.r, s.g, s.b);
      this.win.push(s.win[0], s.win[1], s.win[2], s.win[3]);
      if (uv) this.uv2.push(uv[i][0], uv[i][1]); else this.uv2.push(0, 0);
      this.emi.push(s.emit);
      this.nos.push(s.noSnow);
    }
  }

  // Quad p0..p3 counter-clockwise when seen from the front.
  quad(p0, p1, p2, p3, o = {}, uv = null, st = null) {
    const s = st || this._style(o);
    this.tri(p0, p1, p2, o, uv ? [uv[0], uv[1], uv[2]] : null, s);
    this.tri(p0, p2, p3, o, uv ? [uv[0], uv[2], uv[3]] : null, s);
  }

  // Vertical walls along a ring (array of [x,z]), from y0 to y1. Outward normals for a counter-clockwise ring
  // in (x, -z) i.e. positive ringArea() in x/z space. Set o.inward to flip. o.u0 offsets the window u.
  walls(ring, y0, y1, o = {}) {
    const s = this._style(o);
    const n = ring.length;
    let u = o.u0 ?? 0;
    const base = o.vBase ?? y0;   // window v measured from here
    const ccw = ringSign(ring) > 0;
    for (let i = 0; i < n; i++) {
      const a = ring[i], b = ring[(i + 1) % n];
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (L < 1e-4) continue;
      const ya0 = Array.isArray(y0) ? y0[i] : y0, yb0 = Array.isArray(y0) ? y0[(i + 1) % n] : y0;
      const va0 = ya0 - base, vb0 = yb0 - base, v1 = y1 - base;
      // pad u so windows centre on each wall segment
      const nW = o.win ? Math.max(1, Math.round(L / (o.win.spacing ?? 3))) : 1;
      const sp = o.win ? L / nW : 1;
      const ua = 0, ub = o.win ? nW * (o.win.spacing ?? 3) : L;
      let p0 = [a[0], ya0, a[1]], p1 = [b[0], yb0, b[1]], p2 = [b[0], y1, b[1]], p3 = [a[0], y1, a[1]];
      let uv = [[u + ua, va0], [u + ub, vb0], [u + ub, v1], [u + ua, v1]];
      const flip = (ccw ? 1 : -1) * (o.inward ? -1 : 1) < 0;
      if (!flip) this.quad(p0, p3, p2, p1, o, [uv[0], uv[3], uv[2], uv[1]], s);
      else this.quad(p0, p1, p2, p3, o, uv, s);
      u += ub + 1000; // new wall: jump u so per-window random ids differ
      void sp;
    }
  }

  // Flat horizontal polygon cap at height y (face up unless o.down).
  cap(ring, y, o = {}) {
    const s = this._style(o);
    const pts = ring.map(p => new THREE.Vector2(p[0], p[1]));
    let tris;
    try { tris = THREE.ShapeUtils.triangulateShape(pts, o.holes ? o.holes.map(h => h.map(p => new THREE.Vector2(p[0], p[1]))) : []); } catch { return; }
    const all = o.holes ? ring.concat(...o.holes) : ring;
    for (const [i, j, k] of tris) {
      const A = all[i], B = all[j], C = all[k];
      // ensure up-facing
      const cr = (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]);
      const up = !o.down;
      // normal y = -(cross in x/z) for (x,y,z) with y up: n.y = (C.z-A.z)*(B.x-A.x) - (B.z-A.z)*(C.x-A.x) = -cr... computed by tri()
      const pa = [A[0], y, A[1]], pb = [B[0], y, B[1]], pc = [C[0], y, C[1]];
      if ((cr < 0) === up) this.tri(pa, pb, pc, o, null, s); else this.tri(pa, pc, pb, o, null, s);
    }
  }

  // Extruded prism: walls + top cap (+ optional bottom).
  prism(ring, y0, y1, o = {}) {
    this.walls(ring, y0, y1, o);
    if (o.cap !== false) this.cap(ring, y1, { ...o, color: o.roofColor ?? o.color, win: null });
    if (o.bottom) this.cap(ring, Array.isArray(y0) ? Math.min(...y0) : y0, { ...o, down: true, win: null });
  }

  // Axis-aligned (then rotated about Y) box. x,z centre; y bottom.
  box({ x = 0, y = 0, z = 0, w = 1, h = 1, d = 1, rotY = 0, ...o }) {
    const hw = w / 2, hd = d / 2, c = Math.cos(rotY), s = Math.sin(rotY);
    const ring = [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]].map(([px, pz]) => [x + px * c + pz * s, z - px * s + pz * c]);
    this.prism(ring, y, y + h, { ...o, bottom: o.bottom ?? false });
  }

  // Cylinder / frustum along Y. seg sides. rTop defaults to r.
  cylinder({ x = 0, y = 0, z = 0, r = 0.5, rTop, h = 1, seg = 8, capTop = true, capBottom = false, ...o }) {
    const rt = rTop ?? r;
    const s = this._style(o);
    for (let i = 0; i < seg; i++) {
      const a0 = i / seg * Math.PI * 2, a1 = (i + 1) / seg * Math.PI * 2;
      const b0 = [x + Math.cos(a0) * r, y, z + Math.sin(a0) * r], b1 = [x + Math.cos(a1) * r, y, z + Math.sin(a1) * r];
      const t0 = [x + Math.cos(a0) * rt, y + h, z + Math.sin(a0) * rt], t1 = [x + Math.cos(a1) * rt, y + h, z + Math.sin(a1) * rt];
      if (rt > 1e-4) this.quad(b0, t0, t1, b1, o, null, s); else this.tri(b0, t0, b1, o, null, s);
      if (capTop && rt > 1e-4) this.tri([x, y + h, z], t1, t0, o, null, s);
      if (capBottom) this.tri([x, y, z], b0, b1, o, null, s);
    }
  }

  // Any THREE.BufferGeometry, already positioned (apply a matrix first). Flat shaded.
  geometry(geo, o = {}, matrix = null) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    const p = g.attributes.position;
    const s = this._style(o);
    const v0 = new THREE.Vector3(), v1 = new THREE.Vector3(), v2 = new THREE.Vector3();
    for (let i = 0; i < p.count; i += 3) {
      v0.fromBufferAttribute(p, i); v1.fromBufferAttribute(p, i + 1); v2.fromBufferAttribute(p, i + 2);
      if (matrix) { v0.applyMatrix4(matrix); v1.applyMatrix4(matrix); v2.applyMatrix4(matrix); }
      this.tri([v0.x, v0.y, v0.z], [v1.x, v1.y, v1.z], [v2.x, v2.y, v2.z], o, null, s);
    }
  }

  // Append another builder.
  append(other) {
    for (const k of ['pos', 'nor', 'col', 'win', 'uv2', 'emi', 'nos']) for (const v of other[k]) this[k].push(v);
  }

  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setAttribute('aWin', new THREE.Float32BufferAttribute(this.win, 4));
    g.setAttribute('aUV2', new THREE.Float32BufferAttribute(this.uv2, 2));
    g.setAttribute('emit', new THREE.Float32BufferAttribute(this.emi, 1));
    g.setAttribute('noSnow', new THREE.Float32BufferAttribute(this.nos, 1));
    g.computeBoundingSphere(); g.computeBoundingBox();
    return g;
  }
}

// Sign of a ring's area in x/z (positive = counter-clockwise when viewed with +x right, +z down... i.e. clockwise from above).
export function ringSign(r) {
  let s = 0;
  for (let i = 0; i < r.length; i++) { const a = r[i], b = r[(i + 1) % r.length]; s += a[0] * b[1] - b[0] * a[1]; }
  return s;
}

// Inset or outset a ring by d metres (positive = outward). Simple miter offset; fine for building-like shapes.
export function offsetRing(ring, d) {
  const n = ring.length, out = [];
  const sgn = ringSign(ring) > 0 ? 1 : -1;
  for (let i = 0; i < n; i++) {
    const p = ring[(i - 1 + n) % n], c = ring[i], q = ring[(i + 1) % n];
    const e1 = norm2([c[0] - p[0], c[1] - p[1]]), e2 = norm2([q[0] - c[0], q[1] - c[1]]);
    // outward normal for positive-area ring in x/z: (e.z, -e.x)
    const n1 = [e1[1] * sgn, -e1[0] * sgn], n2 = [e2[1] * sgn, -e2[0] * sgn];
    let m = norm2([n1[0] + n2[0], n1[1] + n2[1]]);
    const cos = m[0] * n1[0] + m[1] * n1[1];
    const k = d / Math.max(cos, 0.3);
    out.push([c[0] + m[0] * k, c[1] + m[1] * k]);
  }
  return out;
}

function norm2(v) { const L = Math.hypot(v[0], v[1]) || 1; return [v[0] / L, v[1] / L]; }
