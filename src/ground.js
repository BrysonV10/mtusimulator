// Paints land cover into one big canvas in the campus palette: snow, plowed roads, clean sidewalks, rinks, the hole.
// The same canvas is downscaled for the minimap.
import * as THREE from 'three';
import { undm } from './data.js';
import { mulberry } from './shading.js';

const HOLE = '1567163152'; // other construction sites are plowed-over lots in winter

export const PAL = {
  snow: '#f4f7fc', snowShadow: '#e6ecf5', woodsSnow: '#e9edf2',
  asphalt: '#5a5f66', asphaltPacked: '#8b9099', tire: '#4a4e55', slush: '#a9aeb6',
  concrete: '#a3a7ac', salt: '#c9cbcb', steps: '#8e9399',
  plaza: '#9e8c82', plazaJoint: '#8b7a71',
  ice: '#c9dce8', iceLine: '#f0f6fa', rinkRed: '#c8463c', rinkBlue: '#3f6fb0',
  dirt: '#6d5a49', dirtDark: '#4f4136', mud: '#837061',
  parkingPacked: '#9095a0',
};

// One canvas per region in world.regions (campus core first, then downtown and US-41 east), each with its own size.
export function paintRegions(world, size) {
  return world.regions.map((rect, i) => paintGround(world, { rect, size: i === 0 ? size : i === 1 ? Math.round(size * 0.75) : size >> 1 }));
}

export function paintGround(world, { size = 4096, rect = world.core } = {}) {
  const [x0, z0, x1, z1] = rect;
  const W = size, H = Math.round(size * (z1 - z0) / (x1 - x0));
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const ctx = cv.getContext('2d');
  const sx = W / (x1 - x0), sz = H / (z1 - z0);
  const px = (x) => (x - x0) * sx, pz = (z) => (z - z0) * sz;
  const rnd = mulberry(42);

  const poly = (ring) => {
    ctx.beginPath();
    ring.forEach(([x, z], i) => i ? ctx.lineTo(px(x), pz(z)) : ctx.moveTo(px(x), pz(z)));
    ctx.closePath();
  };
  const line = (pts) => {
    ctx.beginPath();
    pts.forEach(([x, z], i) => i ? ctx.lineTo(px(x), pz(z)) : ctx.moveTo(px(x), pz(z)));
  };

  // 1. snow base with macro variation
  ctx.fillStyle = PAL.snow; ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 900; i++) {
    const x = rnd() * W, y = rnd() * H, r = (20 + rnd() * 80) * sx;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    const c = rnd() < 0.5 ? '230,236,246' : '252,253,255';
    g.addColorStop(0, `rgba(${c},0.35)`); g.addColorStop(1, `rgba(${c},0)`);
    ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  const near = (pts) => {
    let a = Infinity, b = -Infinity, c = Infinity, d = -Infinity;
    for (const [x, z] of pts) { a = Math.min(a, x); b = Math.max(b, x); c = Math.min(c, z); d = Math.max(d, z); }
    return b > x0 - 20 && a < x1 + 20 && d > z0 - 20 && c < z1 + 20;
  };
  const areas = world.areas.map(a => ({ ...a, ring: undm(a.r) })).filter(a => near(a.ring));
  // 2. woods: slightly greyer snow with litter dots
  for (const a of areas.filter(a => a.k === 'wood' || a.k === 'scrub')) {
    poly(a.ring); ctx.fillStyle = PAL.woodsSnow; ctx.fill();
  }
  // 3. parking lots: plowed and packed
  for (const a of areas.filter(a => a.k === 'parking' || (a.k === 'construction' && a.id !== HOLE))) {
    poly(a.ring); ctx.fillStyle = PAL.parkingPacked; ctx.fill();
    ctx.save(); poly(a.ring); ctx.clip();
    // tire streaks
    const xs = a.ring.map(p => p[0]), zs = a.ring.map(p => p[1]);
    const mnx = Math.min(...xs), mxx = Math.max(...xs), mnz = Math.min(...zs), mxz = Math.max(...zs);
    ctx.lineWidth = Math.max(1, 0.35 * sx);
    for (let i = 0; i < (mxx - mnx) * (mxz - mnz) / 40; i++) {
      const x = mnx + rnd() * (mxx - mnx), z = mnz + rnd() * (mxz - mnz), a2 = rnd() * Math.PI, L = 4 + rnd() * 10;
      ctx.strokeStyle = rnd() < 0.6 ? 'rgba(70,75,82,0.35)' : 'rgba(200,205,212,0.4)';
      ctx.beginPath(); ctx.moveTo(px(x), pz(z)); ctx.lineTo(px(x + Math.cos(a2) * L), pz(z + Math.sin(a2) * L)); ctx.stroke();
    }
    ctx.restore();
  }
  // 4. the Wellness Center hole: raw dirt with snow patches
  for (const a of areas.filter(a => a.id === HOLE)) {
    poly(a.ring); ctx.fillStyle = PAL.dirt; ctx.fill();
    ctx.save(); poly(a.ring); ctx.clip();
    const xs = a.ring.map(p => p[0]), zs = a.ring.map(p => p[1]);
    for (let i = 0; i < 400; i++) {
      const x = Math.min(...xs) + rnd() * (Math.max(...xs) - Math.min(...xs)), z = Math.min(...zs) + rnd() * (Math.max(...zs) - Math.min(...zs));
      ctx.fillStyle = rnd() < 0.45 ? 'rgba(240,244,250,0.85)' : rnd() < 0.5 ? PAL.dirtDark : PAL.mud;
      ctx.beginPath(); ctx.ellipse(px(x), pz(z), (0.8 + rnd() * 3) * sx, (0.6 + rnd() * 2) * sz, rnd() * 3, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
  // 5. plazas (Husky Plaza pavers)
  for (const a of areas.filter(a => a.k === 'plaza')) {
    poly(a.ring); ctx.fillStyle = PAL.plaza; ctx.fill();
  }
  // 6. roads: plowed asphalt, packed centre, tire tracks
  const roads = world.roads.map(r => ({ ...r, pts: undm(r.p) })).filter(r => near(r.pts));
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const r of roads.filter(r => r.a)) { line(r.pts); ctx.strokeStyle = PAL.concrete; ctx.lineWidth = 7 * sx; ctx.stroke(); }
  for (const r of roads.filter(r => r.k === 'road')) {
    line(r.pts); ctx.strokeStyle = PAL.slush; ctx.lineWidth = (r.w + 0.8) * sx; ctx.stroke();
  }
  for (const r of roads.filter(r => r.k === 'road')) {
    line(r.pts); ctx.strokeStyle = PAL.asphalt; ctx.lineWidth = r.w * sx; ctx.stroke();
  }
  for (const r of roads.filter(r => r.k === 'road' && r.w >= 7)) {
    line(r.pts); ctx.strokeStyle = 'rgba(150,156,166,0.55)'; ctx.lineWidth = 0.9 * sx; ctx.stroke();  // packed centre ridge
    for (const off of [-0.27, 0.27]) {
      ctx.save(); ctx.strokeStyle = PAL.tire; ctx.lineWidth = 0.9 * sx;
      line(offsetLine(r.pts, r.w * off)); ctx.stroke(); ctx.restore();
    }
  }
  // 7. sidewalks: clean dry concrete, salty edges
  for (const r of roads.filter(r => r.k === 'walk' || r.k === 'steps' || r.k === 'trail')) {
    line(r.pts); ctx.strokeStyle = PAL.salt; ctx.lineWidth = (r.w + 0.5) * sx; ctx.stroke();
  }
  for (const r of roads.filter(r => r.k === 'walk' || r.k === 'steps' || r.k === 'trail')) {
    line(r.pts);
    ctx.strokeStyle = r.k === 'steps' ? PAL.steps : r.k === 'trail' ? '#b7bcc4' : PAL.concrete;
    ctx.lineWidth = r.w * sx; ctx.stroke();
  }
  // expansion joints on walks
  ctx.strokeStyle = 'rgba(120,124,130,0.22)'; ctx.lineWidth = Math.max(1, 0.06 * sx);
  for (const r of roads.filter(r => r.k === 'walk')) {
    let acc = 0;
    for (let i = 1; i < r.pts.length; i++) {
      const [ax, az] = r.pts[i - 1], [bx, bz] = r.pts[i];
      const L = Math.hypot(bx - ax, bz - az); if (L < 0.01) continue;
      const nx = -(bz - az) / L, nz = (bx - ax) / L;
      for (let d = (1.8 - acc % 1.8); d < L; d += 1.8) {
        const cx = ax + (bx - ax) * d / L, cz = az + (bz - az) * d / L;
        ctx.beginPath(); ctx.moveTo(px(cx - nx * r.w / 2), pz(cz - nz * r.w / 2)); ctx.lineTo(px(cx + nx * r.w / 2), pz(cz + nz * r.w / 2)); ctx.stroke();
      }
      acc += L;
    }
  }
  // 8. broomball rinks: flooded ice
  for (const a of areas.filter(a => a.k === 'rink')) {
    poly(a.ring); ctx.fillStyle = PAL.ice; ctx.fill();
    ctx.save(); poly(a.ring); ctx.clip();
    const xs = a.ring.map(p => p[0]), zs = a.ring.map(p => p[1]);
    const mnx = Math.min(...xs), mxx = Math.max(...xs), mnz = Math.min(...zs), mxz = Math.max(...zs);
    for (let i = 0; i < 260; i++) {
      const x = mnx + rnd() * (mxx - mnx), z = mnz + rnd() * (mxz - mnz), a2 = rnd() * Math.PI * 2, L = 2 + rnd() * 9;
      ctx.strokeStyle = `rgba(245,250,255,${0.25 + rnd() * 0.4})`; ctx.lineWidth = Math.max(1, 0.1 * sx);
      ctx.beginPath(); ctx.moveTo(px(x), pz(z)); ctx.quadraticCurveTo(px(x + Math.cos(a2) * L * 0.5 + 1), pz(z + Math.sin(a2) * L * 0.5), px(x + Math.cos(a2) * L), pz(z + Math.sin(a2) * L)); ctx.stroke();
    }
    // centre line across the long axis
    const ob = obb(a.ring);
    const [cx, cz] = ob.c, [ux, uz] = ob.u, [vx, vz] = ob.v;
    const L = ob.hu, Wd = ob.hv;
    const seg = (t, col, w) => { ctx.strokeStyle = col; ctx.lineWidth = w * sx; ctx.beginPath(); ctx.moveTo(px(cx + ux * t - vx * Wd), pz(cz + uz * t - vz * Wd)); ctx.lineTo(px(cx + ux * t + vx * Wd), pz(cz + uz * t + vz * Wd)); ctx.stroke(); };
    seg(0, PAL.rinkRed, 0.35); seg(-L * 0.33, PAL.rinkBlue, 0.35); seg(L * 0.33, PAL.rinkBlue, 0.35);
    ctx.strokeStyle = PAL.rinkRed; ctx.lineWidth = 0.15 * sx;
    ctx.beginPath(); ctx.arc(px(cx), pz(cz), 4.5 * sx, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.flipY = false;
  tex.anisotropy = 8;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  return { canvas: cv, tex, rect: [x0, z0, x1, z1] };
}

function offsetLine(pts, d) {
  return pts.map((p, i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [p[0] - (b[1] - a[1]) / L * d, p[1] + (b[0] - a[0]) / L * d];
  });
}

// Oriented bounding box of a ring: centre, unit axes, half extents (u is the long axis).
export function obb(ring) {
  let best = null;
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length];
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.5) continue;
    const u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], v = [-u[1], u[0]];
    let mnu = Infinity, mxu = -Infinity, mnv = Infinity, mxv = -Infinity;
    for (const p of ring) { const pu = p[0] * u[0] + p[1] * u[1], pv = p[0] * v[0] + p[1] * v[1]; mnu = Math.min(mnu, pu); mxu = Math.max(mxu, pu); mnv = Math.min(mnv, pv); mxv = Math.max(mxv, pv); }
    const area = (mxu - mnu) * (mxv - mnv);
    if (!best || area < best.area) best = { area, u, v, mnu, mxu, mnv, mxv };
  }
  const { u, v, mnu, mxu, mnv, mxv } = best;
  const cu = (mnu + mxu) / 2, cv = (mnv + mxv) / 2;
  let o = { c: [u[0] * cu + v[0] * cv, u[1] * cu + v[1] * cv], u, v, hu: (mxu - mnu) / 2, hv: (mxv - mnv) / 2 };
  if (o.hv > o.hu) o = { c: o.c, u: v, v: [-u[0], -u[1]], hu: o.hv, hv: o.hu };
  return o;
}
