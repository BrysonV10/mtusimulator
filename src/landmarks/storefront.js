// Main-street building kit for downtown Houghton (not a landmark itself): block shells, street fronts, windows,
// storefronts, cornices, awnings and a shared sign atlas, so each block file only describes what the photos show.
//
//   const S = makeStreet(kit);                       // one per module: one geometry mesh + one sign mesh
//   const h = S.shell(id, { h: 10.5, wall, side, roof, parapet: 0.8, front: 'S' });    // walls, roof, collider
//   const F = S.front(id, 'S');                      // the street face looking south (N/S/E/W or a unit vector [x, z])
//   F.windows({ n: 4, y: 4.6, w: 1.1, h: 2.0, arch: 0.25, sill, lintel });
//   F.storefront({ y: 0, h: 3.2, doors: [0.5] });
//   F.cornice({ y: 9.6, h: 0.9, depth: 0.5, color, brackets: 9 });
//   F.sign({ text: 'SWIFT HARDWARE', y: 3.4, w: 6, h: 0.7, bg: '#123', fg: '#fff' });
//   return S.finish('shelden-mid');                  // { object, colliders, spots }
//
// Front coordinates: u = metres from the LEFT end as seen from the street, y = metres above the sidewalk datum
// (F.y0, the ground in the middle of the front), out = metres toward the street. F.L is the front's length.
// Fronts may be cut into parts for buildings that share one OSM footprint: S.front(id, 'S').part(u0, u1).
import { ringSign } from '../geom.js';

const DIRS = { N: [0, -1], S: [0, 1], E: [1, 0], W: [-1, 0] };
const GLASS = '#3b4552';

export function makeStreet(kit, { atlas = 1024 } = {}) {
  const { THREE } = kit;
  const b = kit.builder(), colliders = [], spots = { downtownDoors: [] };

  // ---- sign atlas: every sign in the module shares one canvas, one texture and one mesh
  const cv = document.createElement('canvas'); cv.width = cv.height = atlas;
  const cx = cv.getContext('2d'); let ax = 0, ay = 0, row = 0;
  const sp = [], sn = [], su = [], sc = [];
  function atlasCell(w, h, draw) {
    w = Math.min(atlas, Math.ceil(w)); h = Math.ceil(h);
    if (ax + w > atlas) { ax = 0; ay += row + 2; row = 0; }
    if (ay + h > atlas) { console.warn('storefront: sign atlas full'); return null; }
    cx.save(); cx.beginPath(); cx.rect(ax, ay, w, h); cx.clip(); cx.translate(ax, ay); draw(cx, w, h); cx.restore();
    const r = [ax / atlas, ay / atlas, (ax + w) / atlas, (ay + h) / atlas];
    ax += w + 2; row = Math.max(row, h); return r;
  }
  // corners: bottom-left, bottom-right, top-right, top-left as read by the viewer
  function signQuad(c, r) {
    const uv = [[r[0], r[3]], [r[2], r[3]], [r[2], r[1]], [r[0], r[1]]];
    const A = new THREE.Vector3(...c[0]), n = new THREE.Vector3(...c[1]).sub(A).cross(new THREE.Vector3(...c[3]).sub(A)).normalize();
    for (const i of [0, 1, 2, 0, 2, 3]) { sp.push(...c[i]); sn.push(n.x, n.y, n.z); su.push(uv[i][0], 1 - uv[i][1]); sc.push(1, 1, 1); }
  }
  // Text drawn to fit. lines split on \n; first line may be larger via o.scale = [1, 0.6].
  function textCell(w, h, o) {
    const res = o.res ?? Math.min(96, 460 / w, 200 / h * 1.2);
    return atlasCell(w * res, h * res, (c, W, H) => {
      c.fillStyle = o.bg ?? '#1d2430'; c.fillRect(0, 0, W, H);
      if (o.border) { c.strokeStyle = o.border; c.lineWidth = Math.max(2, H * 0.05); c.strokeRect(c.lineWidth, c.lineWidth, W - 2 * c.lineWidth, H - 2 * c.lineWidth); }
      if (o.draw) { o.draw(c, W, H); return; }
      const L = String(o.text).split('\n'), sc = L.map((_, i) => o.scale?.[i] ?? 1), tot = sc.reduce((a, x) => a + x, 0);
      c.fillStyle = o.fg ?? '#f4f1e8'; c.textAlign = 'center'; c.textBaseline = 'middle';
      let y = H * 0.08;
      L.forEach((t, i) => {
        const lh = H * 0.84 * sc[i] / tot; let px = lh * 0.86;
        const font = (p) => `${o.weight ?? 800} ${p}px ${o.font ?? 'Archivo, Arial, sans-serif'}`;
        c.font = font(px); const m = c.measureText(t).width; if (m > W * 0.92) { px *= W * 0.92 / m; c.font = font(px); }
        c.fillText(t, W / 2, y + lh / 2 + px * 0.04); y += lh;
      });
    });
  }

  // quad wound so that it faces n
  function Q(p0, p1, p2, p3, n, o, uv) {
    const ux = p1[0] - p0[0], uy = p1[1] - p0[1], uz = p1[2] - p0[2], vx = p2[0] - p0[0], vy = p2[1] - p0[1], vz = p2[2] - p0[2];
    const d = (uy * vz - uz * vy) * n[0] + (uz * vx - ux * vz) * n[1] + (ux * vy - uy * vx) * n[2];
    if (d >= 0) b.quad(p0, p1, p2, p3, o, uv); else b.quad(p0, p3, p2, p1, o, uv && [uv[0], uv[3], uv[2], uv[1]]);
  }

  class Front {
    constructor(A, B, n, y0) {              // A = left end, B = right end as seen from the street
      this.A = A; this.B = B; this.n = n; this.y0 = y0;
      this.L = Math.hypot(B[0] - A[0], B[1] - A[1]); this.t = [(B[0] - A[0]) / this.L, (B[1] - A[1]) / this.L];
    }
    P(u, out = 0) { return [this.A[0] + this.t[0] * u + this.n[0] * out, this.A[1] + this.t[1] * u + this.n[1] * out]; }
    ground(u, out = 0.6) { return kit.heightAt(...this.P(u, out)) - this.y0; }
    part(u0, u1, y0 = null) { const f = new Front(this.P(u0), this.P(u1), this.n, 0); f.y0 = y0 ?? kit.heightAt(...f.P(f.L / 2, 0.6)); return f; }
    _v(u, y, out) { const p = this.P(u, out); return [p[0], this.y0 + y, p[1]]; }
    // flat panel facing the street
    panel(u0, u1, y0, y1, out, o) { Q(this._v(u0, y0, out), this._v(u1, y0, out), this._v(u1, y1, out), this._v(u0, y1, out), [this.n[0], 0, this.n[1]], o, [[u0, y0], [u1, y0], [u1, y1], [u0, y1]]); }
    // projecting block between out0 (back, hidden) and out1: front, sides, top, bottom
    box(u0, u1, y0, y1, out0, out1, o) {
      const v = (u, y, k) => this._v(u, y, k), T = this.t, N = [this.n[0], 0, this.n[1]];
      this.panel(u0, u1, y0, y1, out1, o);
      Q(v(u0, y0, out0), v(u0, y0, out1), v(u0, y1, out1), v(u0, y1, out0), [-T[0], 0, -T[1]], o);
      Q(v(u1, y0, out0), v(u1, y0, out1), v(u1, y1, out1), v(u1, y1, out0), [T[0], 0, T[1]], o);
      Q(v(u0, y1, out0), v(u1, y1, out0), v(u1, y1, out1), v(u0, y1, out1), [0, 1, 0], o);
      Q(v(u0, y0, out0), v(u1, y0, out0), v(u1, y0, out1), v(u0, y0, out1), [0, -1, 0], { ...o, noSnow: true }); void N;
    }
    // One window centred at u, sill at y. arch: rise of a segmental/round head (w / 2 = round). mull: [cols, rows].
    window(u, y, w, h, { arch = 0, glass = GLASS, frame = '#e6e0d2', fw = 0.09, sill, lintel, hood, mull = [1, 2], emit, out = 0 } = {}) {
      // some rooms are lit after dark, some are not (stable per window)
      emit ??= (Math.abs(Math.sin((this.A[0] + u) * 12.9898 + (this.A[1] + y) * 78.233)) * 43758.5453) % 1 < 0.45 ? 0.55 : 0.02;
      const g = { color: glass, noSnow: true, emit }, f = { color: frame, noSnow: true };
      const u0 = u - w / 2, u1 = u + w / 2, y1 = y + h - arch;
      this.panel(u0 - fw, u1 + fw, y - fw, y1 + (arch ? 0 : fw), out + 0.03, f);
      this.panel(u0, u1, y, y1, out + 0.05, g);
      const fan = (ww, a, off, o) => {
        const N = 6, c = this._v(u, y1, out + off), pt = (i) => { const k = -1 + 2 * i / N; return this._v(u + ww / 2 * k, y1 + a * Math.sqrt(Math.max(0, 1 - k * k)), out + off); };
        for (let i = 0; i < N; i++) Q(c, pt(i), pt(i + 1), pt(i + 1), [this.n[0], 0, this.n[1]], o);
      };
      if (arch) { if (hood) fan(w + 0.5, arch + 0.28, 0.02, { color: hood, noSnow: true }); fan(w + 2 * fw, arch + fw, 0.035, f); fan(w, arch, 0.055, g); }
      for (let i = 1; i < mull[0]; i++) { const m = u0 + w * i / mull[0]; this.panel(m - 0.03, m + 0.03, y, y1, out + 0.065, f); }
      for (let i = 1; i < mull[1]; i++) { const m = y + (y1 - y) * i / mull[1]; this.panel(u0, u1, m - 0.035, m + 0.035, out + 0.065, f); }
      if (sill) this.box(u0 - 0.15, u1 + 0.15, y - 0.24, y - 0.06, out, out + 0.16, { color: sill });
      if (lintel) this.box(u0 - 0.15, u1 + 0.15, y1 + 0.06, y1 + 0.34, out, out + 0.1, { color: lintel });
    }
    // n windows evenly spaced between u0 and u1 (one per bay), or at explicit positions us: [..]
    windows({ n = 3, u0 = 0, u1 = this.L, us, y, w = 1.1, h = 1.9, ...o }) {
      const at = us ?? Array.from({ length: n }, (_, i) => u0 + (u1 - u0) * (i + 0.5) / n);
      for (const u of at) this.window(u, y, w, h, o);
    }
    // Glazed shopfront. doors: positions as fractions 0..1 of the span; recessed doors read as darker, lit bays.
    storefront({ u0 = 0.3, u1 = this.L - 0.3, y = 0, h = 3.0, bulk = 0.55, bulkColor = '#4a3b32', frame = '#2b2e33', glass = '#46525f', transom = 0.6, transomColor, pane = 1.8, doors = [0.5], doorColor = '#2b2e33', emit = 0.35, out = 0 } = {}) {
      const lo = Math.min(y, this.ground(u0), this.ground(u1)) - 0.3, f = { color: frame, noSnow: true };
      this.panel(u0, u1, lo, y + h, out + 0.03, f);
      const ds = doors.map(d => u0 + (u1 - u0) * d), hit = (a, c) => ds.some(d => c > d - 0.62 && a < d + 0.62);
      const n = Math.max(1, Math.round((u1 - u0) / pane)), top = y + h - (transom || 0) - 0.1;
      this.panel(u0 + 0.06, u1 - 0.06, lo, y + bulk, out + 0.05, { color: bulkColor, noSnow: true });
      for (let i = 0; i < n; i++) {
        const a = u0 + (u1 - u0) * i / n + 0.06, c = u0 + (u1 - u0) * (i + 1) / n - 0.06;
        if (!hit(a, c)) this.panel(a, c, y + bulk + 0.05, top, out + 0.055, { color: glass, noSnow: true, emit });
        else { // keep the glass either side of a door
          const d = ds.find(q => c > q - 0.62 && a < q + 0.62);
          if (d - 0.66 - a > 0.25) this.panel(a, d - 0.66, y + bulk + 0.05, top, out + 0.055, { color: glass, noSnow: true, emit });
          if (c - d - 0.66 > 0.25) this.panel(d + 0.66, c, y + bulk + 0.05, top, out + 0.055, { color: glass, noSnow: true, emit });
        }
        if (transom) this.panel(a, c, y + h - transom, y + h - 0.08, out + 0.055, { color: transomColor ?? glass, noSnow: true, emit: transomColor ? 0 : emit });
      }
      for (const d of ds) this.door(d, { y, color: doorColor, out: out + 0.03, glass, emit });
    }
    door(u, { y = 0, w = 1.0, h = 2.2, color = '#2b2e33', glass = '#46525f', emit = 0.4, out = 0, double = false } = {}) {
      const W = double ? w * 2 : w, g = Math.min(y, this.ground(u));
      this.panel(u - W / 2 - 0.08, u + W / 2 + 0.08, g - 0.2, y + h + 0.08, out + 0.04, { color, noSnow: true });
      for (const [a, c] of double ? [[u - w + 0.12, u - 0.12], [u + 0.12, u + w - 0.12]] : [[u - w / 2 + 0.14, u + w / 2 - 0.14]])
        this.panel(a, c, y + 0.45, y + h - 0.15, out + 0.055, { color: glass, noSnow: true, emit });
      if (y - g > 0.12) this.box(u - W / 2 - 0.3, u + W / 2 + 0.3, g - 0.3, y, 0, 0.9, { color: '#a3a5a6' });
      spots.downtownDoors.push(this.P(u, 1.2));
    }
    // Projecting cornice with a stepped profile; brackets: count; dentils: spacing in metres.
    cornice({ u0 = 0, u1 = this.L, y, h = 0.8, depth = 0.45, color = '#d8d0bf', brackets = 0, dentils = 0, bracketColor }) {
      this.box(u0, u1, y, y + h * 0.45, 0, depth * 0.4, { color });
      this.box(u0, u1, y + h * 0.45, y + h * 0.78, 0, depth * 0.75, { color });
      this.box(u0, u1, y + h * 0.78, y + h, 0, depth, { color });
      for (let i = 0; i < brackets; i++) { const u = u0 + 0.2 + (u1 - u0 - 0.4) * i / Math.max(1, brackets - 1); this.box(u - 0.1, u + 0.1, y - h * 0.35, y + h * 0.78, 0, depth * 0.7, { color: bracketColor ?? color }); }
      if (dentils) for (let u = u0 + dentils / 2; u < u1; u += dentils) this.box(u - dentils * 0.27, u + dentils * 0.27, y + h * 0.18, y + h * 0.45, 0, depth * 0.6, { color });
    }
    band(y, h, color, out = 0.08, u0 = 0, u1 = this.L) { this.box(u0, u1, y, y + h, 0, out, { color }); }
    pilaster(u, w, y0, y1, color, out = 0.14) { this.box(u - w / 2, u + w / 2, y0, y1, 0, out, { color }); }
    // Extra parapet wall standing on the roof edge: steps = [[u0, u1, yTop], ...], or a gable with peak: { u0, u1, y0, y1 }
    parapet(steps, y, color, th = 0.35) { for (const [a, c, t] of steps) this._slab([[a, y], [c, y], [c, t], [a, t]], -th, 0, { color }); }
    pediment({ u0, u1, y0, y1, color, th = 0.35, out = 0 }) { this._slab([[u0, y0], [u1, y0], [(u0 + u1) / 2, y1]], out - th, out, { color }); }
    // extruded polygon in the front plane, pts = [[u, y], ...] convex
    _slab(pts, o0, o1, o) {
      const n = [this.n[0], 0, this.n[1]], m = [-n[0], 0, -n[2]], c = [pts.reduce((s, p) => s + p[0], 0) / pts.length, pts.reduce((s, p) => s + p[1], 0) / pts.length];
      for (let i = 1; i < pts.length - 1; i++) {
        const t = [pts[0], pts[i], pts[i + 1]];
        Q(...t.map(p => this._v(p[0], p[1], o1)), this._v(pts[i + 1][0], pts[i + 1][1], o1), n, o);
        Q(...t.map(p => this._v(p[0], p[1], o0)), this._v(pts[i + 1][0], pts[i + 1][1], o0), m, o);
      }
      pts.forEach((p, i) => {
        const q = pts[(i + 1) % pts.length]; let du = q[1] - p[1], dy = -(q[0] - p[0]);
        if (du * ((p[0] + q[0]) / 2 - c[0]) + dy * ((p[1] + q[1]) / 2 - c[1]) < 0) { du = -du; dy = -dy; }
        Q(this._v(p[0], p[1], o0), this._v(q[0], q[1], o0), this._v(q[0], q[1], o1), this._v(p[0], p[1], o1), [this.t[0] * du, dy, this.t[1] * du], o);
      });
    }
    // Sloped cloth awning. y = top, drop = height lost, depth = reach over the sidewalk.
    awning({ u0 = 0.2, u1 = this.L - 0.2, y = 3.1, drop = 0.7, depth = 1.2, valance = 0.25, color = '#2f4a3c', stripe }) {
      const n = stripe ? Math.max(2, Math.round((u1 - u0) / 0.6)) : 1;
      for (let i = 0; i < n; i++) {
        const a = u0 + (u1 - u0) * i / n, c = u0 + (u1 - u0) * (i + 1) / n, o = { color: stripe && i % 2 ? stripe : color, noSnow: false };
        const up = [this.n[0] * drop, depth, this.n[1] * drop];
        Q(this._v(a, y, 0), this._v(c, y, 0), this._v(c, y - drop, depth), this._v(a, y - drop, depth), up, o);
        Q(this._v(a, y - 0.03, 0), this._v(c, y - 0.03, 0), this._v(c, y - drop - 0.03, depth), this._v(a, y - drop - 0.03, depth), up.map(v => -v), { ...o, noSnow: true });
        this.panel(a, c, y - drop - valance, y - drop, depth, { ...o, noSnow: true });
      }
      for (const [u, s] of [[u0, -1], [u1, 1]]) Q(this._v(u, y, 0), this._v(u, y - drop, 0), this._v(u, y - drop, depth), this._v(u, y, 0), [this.t[0] * s, 0, this.t[1] * s], { color, noSnow: true });
    }
    // Flat metal marquee / canopy slab
    canopy({ u0 = 0, u1 = this.L, y = 3.2, h = 0.35, depth = 1.6, color = '#6d6f72', lit = false }) { this.box(u0, u1, y, y + h, 0, depth, { color }); if (lit) Q(this._v(u0, y - 0.01, 0), this._v(u1, y - 0.01, 0), this._v(u1, y - 0.01, depth), this._v(u0, y - 0.01, depth), [0, -1, 0], { color: '#ffe2b0', emit: 0.8, noSnow: true }); }
    // Sign on the wall, centred at u (default middle). y = bottom edge. o: text, bg, fg, font, weight, border, scale, draw(ctx, W, H)
    sign({ u = this.L / 2, y, w, h, out = 0.12, edge = '#2b2e33', ...o }) {
      const r = textCell(w, h, o); if (!r) return;
      this.box(u - w / 2, u + w / 2, y, y + h, 0, out, { color: edge });
      signQuad([[u - w / 2, y], [u + w / 2, y], [u + w / 2, y + h], [u - w / 2, y + h]].map(([a, c]) => this._v(a, c, out + 0.02)), r);
    }
    // Blade sign sticking out over the sidewalk, readable from both sides
    blade({ u = this.L / 2, y, w = 0.9, h = 1.2, gap = 0.25, th = 0.14, edge = '#2b2e33', ...o }) {
      const r = textCell(w, h, o); if (!r) return;
      this.box(u - th / 2, u + th / 2, y, y + h, gap, gap + w, { color: edge });
      this.box(u - 0.03, u + 0.03, y + h * 0.85, y + h * 0.85 + 0.06, 0, gap, { color: edge });
      const v = (k, yy, s) => this._v(u + s * (th / 2 + 0.02), yy, k);
      signQuad([v(gap, y, -1), v(gap + w, y, -1), v(gap + w, y + h, -1), v(gap, y + h, -1)], r);
      signQuad([v(gap + w, y, 1), v(gap, y, 1), v(gap, y + h, 1), v(gap + w, y + h, 1)], r);
    }
  }

  // The street face of a footprint: every edge facing dir, joined into one straight front at its foremost line.
  function front(idOrRing, dir) {
    const ring = Array.isArray(idOrRing) ? idOrRing : kit.footprint(idOrRing); if (!ring) throw new Error('no footprint ' + idOrRing);
    const d = Array.isArray(dir) ? dir : DIRS[dir], s = ringSign(ring) > 0 ? 1 : -1;
    let best = null;
    for (let i = 0; i < ring.length; i++) {
      const p = ring[i], q = ring[(i + 1) % ring.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]); if (L < 0.8) continue;
      const n = [(q[1] - p[1]) / L * s, -(q[0] - p[0]) / L * s], f = n[0] * d[0] + n[1] * d[1];
      if (f > 0.8 && (!best || L * f > best.k)) best = { k: L * f, n, p, q };
    }
    if (!best) throw new Error(`no ${dir} front on ${idOrRing}`);
    const n = best.n, t = [n[1], -n[0]];          // left to right for someone facing the wall
    let a = Infinity, c = -Infinity; const o = best.p[0] * n[0] + best.p[1] * n[1];
    for (let i = 0; i < ring.length; i++) {
      const p = ring[i], q = ring[(i + 1) % ring.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
      if (((q[1] - p[1]) * n[0] - (q[0] - p[0]) * n[1]) / L * s < 0.9) continue;
      if (Math.abs(p[0] * n[0] + p[1] * n[1] - o) > 0.8) continue;
      for (const r of [p, q]) { const u = r[0] * t[0] + r[1] * t[1]; a = Math.min(a, u); c = Math.max(c, u); }
    }
    const at = (u) => [t[0] * u + n[0] * o, t[1] * u + n[1] * o];
    const f = new Front(at(a), at(c), n, 0); f.y0 = kit.heightAt(...f.P(f.L / 2, 0.6)); return f;
  }

  // Walls, roof and collider for one footprint (or a ring you cut yourself). h = roof height above the front sidewalk.
  // Returns { y0, top }. win: procedural windows on every wall (use for sides and backs nobody studies).
  function shell(idOrRing, { h, front: dir = 'S', wall, side, roof = '#8d8a84', parapet = 0.6, win = null, tag }) {
    const ring = Array.isArray(idOrRing) ? idOrRing : kit.footprint(idOrRing); if (!ring) throw new Error('no footprint ' + idOrRing);
    const F = front(ring, dir), y0 = F.y0, top = y0 + h;
    const lo = Math.min(...ring.map(p => kit.heightAt(p[0], p[1]))) - 1.5, s = ringSign(ring) > 0 ? 1 : -1;
    for (let i = 0; i < ring.length; i++) {
      const p = ring[i], q = ring[(i + 1) % ring.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]); if (L < 0.05) continue;
      const n = [(q[1] - p[1]) / L * s, -(q[0] - p[0]) / L * s], isF = n[0] * F.n[0] + n[1] * F.n[1] > 0.8;
      const nw = win && !isF ? Math.max(1, Math.round(L / (win.spacing ?? 3))) * (win.spacing ?? 3) : L;
      Q([p[0], lo, p[1]], [q[0], lo, q[1]], [q[0], top + parapet, q[1]], [p[0], top + parapet, p[1]], [n[0], 0, n[1]],
        { color: isF ? wall : side ?? wall, win: isF ? null : win }, [[i * 1000, lo - y0], [i * 1000 + nw, lo - y0], [i * 1000 + nw, h + parapet], [i * 1000, h + parapet]]);
    }
    if (parapet > 0) b.walls(ring, top, top + parapet, { color: side ?? wall, inward: true });
    b.cap(ring, top, { color: roof });
    colliders.push({ ring, bottom: lo, top, tag: tag ?? (Array.isArray(idOrRing) ? undefined : String(idOrRing)) });
    return { y0, top };
  }

  function finish(name, extraSpots = {}) {
    const g = new THREE.Group(); g.name = name;
    if (b.triangleCount) g.add(kit.mesh(b));
    if (sp.length) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(sn, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(su, 2)); geo.setAttribute('color', new THREE.Float32BufferAttribute(sc, 3));
      const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
      const m = new THREE.Mesh(geo, kit.signMaterial(tex, { emissive: 0.25 })); m.matrixAutoUpdate = false; g.add(m);
    }
    // main.js merges spots from all modules by key, so doors carry the module name
    const { downtownDoors, ...rest } = spots;
    return { object: g, colliders, spots: { ...rest, [name.replace(/-/g, '_') + 'Doors']: downtownDoors, ...extraSpots } };
  }

  return { b, kit, colliders, spots, front, shell, Q, signQuad, textCell, finish };
}
