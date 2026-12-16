// The Chang K Park Center for Student Wellness, currently a hole. Fence, sign, excavator, a lonely porta-john.
import * as THREE from 'three';
import { GeoBuilder, offsetRing } from './geom.js';
import { undm } from './data.js';
import { textTexture, roundRect } from './play.js';
import { makeSignMaterial } from './shading.js';
import { obb } from './ground.js';

export function buildHole(game) {
  const area = game.world.areas.find(a => a.id === '1567163152');
  if (!area) return null;
  const T = game.terrain;
  const ring = undm(area.r);
  const fence = offsetRing(ring, 1.6);
  const gb = new GeoBuilder();
  const group = new THREE.Group(); group.name = 'hole';

  // fence: posts every 3 m, a green privacy screen, a gap on the longest side as the "gate"
  let longest = 0, gateI = 0;
  for (let i = 0; i < fence.length; i++) { const a = fence[i], b = fence[(i + 1) % fence.length]; const L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L > longest) { longest = L; gateI = i; } }
  for (let i = 0; i < fence.length; i++) {
    const a = fence[i], b = fence[(i + 1) % fence.length];
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.5) continue;
    const ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L;
    const n = Math.ceil(L / 3);
    for (let k = 0; k < n; k++) {
      const t0 = k / n, t1 = (k + 1) / n;
      if (i === gateI && t0 > 0.4 && t1 < 0.65) continue;   // gate gap
      const p0 = [a[0] + (b[0] - a[0]) * t0, a[1] + (b[1] - a[1]) * t0], p1 = [a[0] + (b[0] - a[0]) * t1, a[1] + (b[1] - a[1]) * t1];
      const y0 = T.heightAt(p0[0], p0[1]), y1 = T.heightAt(p1[0], p1[1]);
      gb.cylinder({ x: p0[0], z: p0[1], y: y0 - 0.4, r: 0.04, h: 2.3, seg: 4, color: '#7d8187', noSnow: true });
      // screen panel, both sides
      const q = [[p0[0], y0 + 0.1, p0[1]], [p1[0], y1 + 0.1, p1[1]], [p1[0], y1 + 1.85, p1[1]], [p0[0], y0 + 1.85, p0[1]]];
      gb.quad(q[0], q[1], q[2], q[3], { color: '#2f5a44', noSnow: true });
      gb.quad(q[0], q[3], q[2], q[1], { color: '#2f5a44', noSnow: true });
      // thin collider so you cannot walk through the screen
      const nx = -uz * 0.12, nz = ux * 0.12;
      game.buildings.addCollider([[p0[0] - nx, p0[1] - nz], [p1[0] - nx, p1[1] - nz], [p1[0] + nx, p1[1] + nz], [p0[0] + nx, p0[1] + nz]], Math.min(y0, y1) - 1, Math.max(y0, y1) + 1.9, 'hole-fence');
    }
  }

  // excavator at the bottom, mid-dig
  const o = obb(ring);
  const cx = o.c[0] + o.u[0] * o.hu * 0.25, cz = o.c[1] + o.u[1] * o.hu * 0.25;
  const by = T.heightAt(cx, cz);
  const rot = Math.atan2(o.u[0], o.u[1]);
  const ex = new GeoBuilder();
  const Y = '#f2b318', D = '#2b2b2e';
  ex.box({ x: 0, y: 0, z: 0, w: 2.6, h: 0.8, d: 4.2, color: D, noSnow: true });          // tracks
  ex.box({ x: 0, y: 0.8, z: 0.2, w: 2.4, h: 1.1, d: 3.0, color: Y });                      // body
  ex.box({ x: -0.55, y: 1.9, z: -0.4, w: 1.1, h: 1.3, d: 1.3, color: Y });                 // cab
  ex.box({ x: -0.55, y: 2.0, z: -1.06, w: 0.95, h: 0.9, d: 0.04, color: '#3b4552', noSnow: true }); // cab glass
  ex.box({ x: 0, y: 1.9, z: 1.2, w: 2.2, h: 0.5, d: 0.9, color: Y });                      // counterweight
  // boom and stick (rotated boxes via geometry)
  const boom = new THREE.BoxGeometry(0.5, 0.6, 4.6); boom.translate(0, 0, -2.3); boom.rotateX(0.55); boom.translate(0.55, 2.3, -0.9);
  ex.geometry(boom, { color: Y });
  const stick = new THREE.BoxGeometry(0.4, 0.45, 3.2); stick.translate(0, 0, -1.6); stick.rotateX(-0.9); stick.translate(0.55, 4.6, -4.7);
  ex.geometry(stick, { color: Y });
  const bucket = new THREE.BoxGeometry(1.1, 0.9, 0.8); bucket.translate(0.55, 2.2, -6.6);
  ex.geometry(bucket, { color: D, noSnow: true });
  const exGeo = ex.build();
  exGeo.rotateY(rot); exGeo.translate(cx, by, cz);
  const exMesh = new THREE.Mesh(exGeo, game.material); exMesh.castShadow = true; exMesh.receiveShadow = true;
  group.add(exMesh);
  game.buildings.addCollider(rotRing([[-1.3, -2.1], [1.3, -2.1], [1.3, 2.1], [-1.3, 2.1]], rot, cx, cz), by - 0.5, by + 1.9, 'excavator');

  // porta-john at the rim near the gate
  const g0 = fence[gateI], g1 = fence[(gateI + 1) % fence.length];
  const px = g0[0] + (g1[0] - g0[0]) * 0.3, pz = g0[1] + (g1[1] - g0[1]) * 0.3;
  const nrmx = -(g1[1] - g0[1]), nrmz = g1[0] - g0[0], nl = Math.hypot(nrmx, nrmz);
  const sx = px + nrmx / nl * 2.5 * outwardSign(fence), sz = pz + nrmz / nl * 2.5 * outwardSign(fence);
  const py = T.heightAt(sx, sz);
  gb.box({ x: sx, z: sz, y: py, w: 1.1, h: 2.3, d: 1.1, color: '#2f6cb0', rotY: rot });
  gb.box({ x: sx, z: sz, y: py + 2.3, w: 1.2, h: 0.12, d: 1.2, color: '#e8ebef', rotY: rot });
  game.buildings.addCollider(rotRing([[-0.55, -0.55], [0.55, -0.55], [0.55, 0.55], [-0.55, 0.55]], rot, sx, sz), py - 0.5, py + 2.42, 'porta-john');

  const fenceMesh = new THREE.Mesh(gb.build(), game.material); fenceMesh.castShadow = true; fenceMesh.receiveShadow = true;
  group.add(fenceMesh);

  // the sign, on the fence by the gate, facing out
  const tex = textTexture(1024, 640, (c, w, h) => {
    c.fillStyle = '#f4f1e6'; roundRect(c, 8, 8, w - 16, h - 16, 26); c.fill();
    c.fillStyle = '#111214'; c.fillRect(8, 8, w - 16, 150);
    c.fillStyle = '#ffcd00'; c.font = '900 60px Archivo, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText('FUTURE HOME OF THE', w / 2, 84);
    c.fillStyle = '#111214'; c.font = '800 54px Archivo, sans-serif';
    c.fillText('Chang K Park Center', w / 2, 230); c.fillText('for Student Wellness', w / 2, 296);
    c.font = '700 40px Archivo, sans-serif'; c.globalAlpha = 0.7;
    c.fillText('Opening fall 2027', w / 2, 380);
    c.globalAlpha = 1; c.fillStyle = '#b3302a'; c.font = '900 50px Archivo, sans-serif';
    c.fillText('CURRENT STATUS: HOLE', w / 2, 480);
    c.fillStyle = '#111214'; c.globalAlpha = 0.6; c.font = '600 32px Archivo, sans-serif';
    c.fillText('Please do not jump in. (You will jump in.)', w / 2, 560);
  });
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 2.0), makeSignMaterial(tex, { emissive: 0.1 }));
  const gx = g0[0] + (g1[0] - g0[0]) * 0.3, gz = g0[1] + (g1[1] - g0[1]) * 0.3;
  const os = outwardSign(fence);
  sign.position.set(gx + nrmx / nl * 0.2 * os, T.heightAt(gx, gz) + 1.15, gz + nrmz / nl * 0.2 * os);
  sign.lookAt(sign.position.x + nrmx * os, sign.position.y, sign.position.z + nrmz * os);
  sign.castShadow = true;
  group.add(sign);
  game.scene.add(group);
  return { center: new THREE.Vector3(o.c[0], by, o.c[1]) };
}

function rotRing(r, a, x, z) {
  const c = Math.cos(a), s = Math.sin(a);
  return r.map(([px, pz]) => [x + px * c + pz * s, z - px * s + pz * c]);
}
function outwardSign(ring) {
  // +1 if (-dz, dx) points outward for this ring's winding
  let s = 0; for (let i = 0; i < ring.length; i++) { const a = ring[i], b = ring[(i + 1) % ring.length]; s += a[0] * b[1] - b[0] * a[1]; }
  return s > 0 ? -1 : 1;
}
