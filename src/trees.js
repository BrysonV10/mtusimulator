// Trees: snow-laden spruce and pine, bare maples and birches. Instanced, two tiers:
// near (detailed, casts shadows, rebuilt every 25 m of travel) and far (one static cheap mesh that collapses
// itself near the camera in the vertex shader).
import * as THREE from 'three';
import { GeoBuilder } from './geom.js';
import { U, GLSL_COMMON, SHADOW_FRAG, mulberry } from './shading.js';

const NEAR = 150;

function spruce(rnd) {
  const g = new GeoBuilder();
  g.cylinder({ r: 0.22, rTop: 0.12, h: 2.2, seg: 5, color: '#4a3a30', noSnow: true, capTop: false });
  const tiers = 5;
  for (let i = 0; i < tiers; i++) {
    const t = i / tiers;
    const y = 1.2 + t * 7.2, r = 2.6 * (1 - t * 0.78), h = 3.0 - t * 1.1;
    // dark needles below, snow sits on the upward slope via the shader
    g.cylinder({ y, r, rTop: 0.05, h, seg: 8, color: i % 2 ? '#2b4337' : '#2f4a3c', capTop: false, capBottom: true });
  }
  return g;
}
function pine(rnd) {
  const g = new GeoBuilder();
  g.cylinder({ r: 0.25, rTop: 0.14, h: 8, seg: 5, color: '#6b4b3a', noSnow: true, capTop: false });
  const blob = new THREE.IcosahedronGeometry(1, 0);
  const m = new THREE.Matrix4();
  const spots = [[0, 9.2, 0, 2.4], [1.5, 7.8, 0.6, 1.8], [-1.3, 8.2, -0.8, 1.9], [0.4, 10.6, -0.3, 1.6], [-0.6, 7.0, 1.2, 1.5]];
  for (const [x, y, z, s] of spots) {
    m.compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, x, 0)), new THREE.Vector3(s, s * 0.6, s));
    g.geometry(blob, { color: '#2e4636' }, m);
  }
  return g;
}
function bare(rnd, birch) {
  const g = new GeoBuilder();
  const bark = birch ? '#ddd6cc' : '#5e524a';
  const branch = (x, y, z, dx, dy, dz, r, depth) => {
    const L = Math.hypot(dx, dy, dz);
    const cyl = new THREE.CylinderGeometry(r * 0.6, r, L, 4, 1, true);
    cyl.translate(0, L / 2, 0);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(dx, dy, dz).normalize());
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(1, 1, 1));
    g.geometry(cyl, { color: bark }, m);
    if (depth > 0) {
      const ex = x + dx, ey = y + dy, ez = z + dz;
      const n = depth > 1 ? 3 : 2;
      for (let i = 0; i < n; i++) {
        const a = rnd() * Math.PI * 2, spread = 0.55 + rnd() * 0.35;
        const len = L * (0.6 + rnd() * 0.15);
        branch(ex, ey, ez, Math.cos(a) * spread * len, len * (0.75 + rnd() * 0.2), Math.sin(a) * spread * len, r * 0.6, depth - 1);
      }
    }
  };
  branch(0, 0, 0, 0, birch ? 5 : 4.2, 0, birch ? 0.18 : 0.3, 3);
  return g;
}

function farGeo(kind) {
  const g = new GeoBuilder();
  if (kind <= 1) {
    g.cylinder({ y: 0.8, r: 2.3, rTop: 0.1, h: kind === 1 ? 10.5 : 9.2, seg: 6, color: '#2f4a3c', capTop: false });
  } else {
    // bare crowns read as a soft grey-brown haze at distance
    const ico = new THREE.IcosahedronGeometry(1, 0);
    const m = new THREE.Matrix4().compose(new THREE.Vector3(0, 6.5, 0), new THREE.Quaternion(), new THREE.Vector3(3.6, 3.4, 3.6));
    g.geometry(ico, { color: kind === 3 ? '#a09a93' : '#7a6f68', noSnow: true }, m);
    g.cylinder({ r: 0.25, h: 4, seg: 3, color: '#5e524a', capTop: false, noSnow: true });
  }
  return g.build();
}

function treeMaterial(isFar) {
  const u = THREE.UniformsUtils.clone(THREE.UniformsLib.lights);
  Object.assign(u, U, { uNearR: { value: NEAR }, uFocus: { value: new THREE.Vector3() } });
  return new THREE.ShaderMaterial({
    lights: true, uniforms: u,
    defines: isFar ? { FAR: 1 } : {},
    vertexShader: /* glsl */`
      #include <common>
      #include <shadowmap_pars_vertex>
      attribute vec3 color; attribute float noSnow;
      uniform float uNearR; uniform vec3 uFocus;
      varying vec3 vWorld; varying vec3 vN; varying vec3 vCol; varying float vNoSnow; varying float vH;
      void main() {
        vCol = color; vNoSnow = noSnow; vH = position.y;
        #ifdef USE_INSTANCING_COLOR
          vCol *= instanceColor;
        #endif
        #include <beginnormal_vertex>
        #include <begin_vertex>
        #include <defaultnormal_vertex>
        vec3 ipos = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
        vec4 worldPosition = modelMatrix * instanceMatrix * vec4(transformed, 1.0);
        #ifdef FAR
          if (distance(ipos.xz, uFocus.xz) < uNearR) worldPosition = vec4(0.0, -9999.0, 0.0, 1.0);
        #endif
        vWorld = worldPosition.xyz;
        vN = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * objectNormal);
        gl_Position = projectionMatrix * viewMatrix * worldPosition;
        #include <shadowmap_vertex>
      }`,
    fragmentShader: /* glsl */`
      #include <common>
      #include <packing>
      #include <lights_pars_begin>
      #include <shadowmap_pars_fragment>
      ${GLSL_COMMON}
      ${SHADOW_FRAG}
      varying vec3 vWorld; varying vec3 vN; varying vec3 vCol; varying float vNoSnow; varying float vH;
      void main() {
        vec3 n = normalize(vN);
        if (!gl_FrontFacing) n = -n;
        vec3 albedo = vCol;
        // heavy snow load on conifer tiers: anything facing up-ish, with ragged edges
        float nz = texture2D(uNoise, vWorld.xz * 0.9 + vWorld.y * 0.3).r;
        float s = smoothstep(0.15 + nz * 0.35, 0.45 + nz * 0.3, n.y) * (1.0 - vNoSnow);
        albedo = mix(albedo, uSnow, s);
        albedo *= 0.85 + 0.15 * smoothstep(0.0, 8.0, vH);
        vec3 col = twoTone(albedo, n, sunShadow());
        col = applyFog(col, vWorld);
        gl_FragColor = vec4(tone(col), 1.0);
        #include <colorspace_fragment>
      }`,
  });
}

export class Trees {
  constructor(world, terrain, buildings) {
    const t = world.trees;
    this.n = t.length / 4;
    this.x = new Float32Array(this.n); this.z = new Float32Array(this.n); this.y = new Float32Array(this.n);
    this.kind = new Uint8Array(this.n); this.s = new Float32Array(this.n); this.rot = new Float32Array(this.n);
    const rnd = mulberry(99);
    for (let i = 0; i < this.n; i++) {
      this.x[i] = t[i * 4]; this.z[i] = t[i * 4 + 1]; this.kind[i] = t[i * 4 + 2]; this.s[i] = t[i * 4 + 3];
      this.y[i] = terrain.heightAt(this.x[i], this.z[i]) - 0.2; this.rot[i] = rnd() * Math.PI * 2;
    }
    this.terrain = terrain;
    this.lastFocus = new THREE.Vector3(1e9, 0, 0);
    this.group = new THREE.Group(); this.group.name = 'trees';
    const rnd2 = mulberry(5);
    this.nearGeo = [spruce(rnd2).build(), pine(rnd2).build(), bare(rnd2, false).build(), bare(rnd2, true).build()];
    this.nearMat = treeMaterial(false); this.farMat = treeMaterial(true);
    this.far = []; this.near = [];
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), sc = new THREE.Vector3(), col = new THREE.Color();
    for (let k = 0; k < 4; k++) {
      const idx = []; for (let i = 0; i < this.n; i++) if (this.kind[i] === k) idx.push(i);
      const fm = new THREE.InstancedMesh(farGeo(k), this.farMat, Math.max(1, idx.length));
      fm.count = idx.length;
      idx.forEach((i, j) => {
        q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), this.rot[i]);
        m.compose(p.set(this.x[i], this.y[i], this.z[i]), q, sc.setScalar(this.s[i]));
        fm.setMatrixAt(j, m);
        col.setHSL(0, 0, 0.85 + rnd() * 0.3); fm.setColorAt(j, col);
      });
      fm.frustumCulled = false; fm.matrixAutoUpdate = false;
      this.far.push(fm); this.group.add(fm);
      const nm = new THREE.InstancedMesh(this.nearGeo[k], this.nearMat, 4000);
      nm.count = 0; nm.castShadow = true; nm.receiveShadow = true; nm.frustumCulled = false; nm.matrixAutoUpdate = false;
      nm.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(4000 * 3).fill(1), 3);
      this.near.push(nm); this.group.add(nm);
    }
    // spatial cells for colliders (trunks)
    this.cell = 10; this.grid = new Map();
    for (let i = 0; i < this.n; i++) {
      const k = Math.floor(this.x[i] / this.cell) * 100000 + Math.floor(this.z[i] / this.cell);
      let a = this.grid.get(k); if (!a) this.grid.set(k, a = []); a.push(i);
    }
  }

  update(focus) {
    if (focus.distanceToSquared(this.lastFocus) < 25 * 25) return;
    // move the switch radius with the rebuilt set only
    this.lastFocus.copy(focus);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), sc = new THREE.Vector3(), col = new THREE.Color();
    const counts = [0, 0, 0, 0];
    const R2 = NEAR * NEAR;
    const rnd = mulberry(3);
    for (let i = 0; i < this.n; i++) {
      const dx = this.x[i] - focus.x, dz = this.z[i] - focus.z;
      if (dx * dx + dz * dz > R2) continue;
      const k = this.kind[i], nm = this.near[k];
      if (counts[k] >= 4000) continue;
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), this.rot[i]);
      m.compose(p.set(this.x[i], this.y[i], this.z[i]), q, sc.setScalar(this.s[i]));
      nm.setMatrixAt(counts[k], m);
      const v = 0.85 + ((i * 2654435761) >>> 0) / 4294967296 * 0.3;
      nm.instanceColor.setXYZ(counts[k], v, v * (0.97 + 0.06 * ((i * 7) % 5) / 5), v);
      counts[k]++;
    }
    this.near.forEach((nm, k) => { nm.count = counts[k]; nm.instanceMatrix.needsUpdate = true; nm.instanceColor.needsUpdate = true; });
    this.nearMat.uniforms.uNearR.value = NEAR; this.farMat.uniforms.uNearR.value = NEAR;
    // the near set is centred on lastFocus; the far mesh must hide exactly the same trees
    this.farMat.uniforms.uFocus.value.copy(this.lastFocus);
    this.nearMat.uniforms.uFocus.value.copy(this.lastFocus);
    void rnd;
  }

  // trunk collision: push a circle (x,z,r) out of nearby trunks
  collide(pos, r) {
    const cx = Math.floor(pos.x / this.cell), cz = Math.floor(pos.z / this.cell);
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
      const arr = this.grid.get((cx + a) * 100000 + cz + b); if (!arr) continue;
      for (const i of arr) {
        const tr = this.kind[i] <= 1 ? 0.35 : 0.3;
        const dx = pos.x - this.x[i], dz = pos.z - this.z[i], d = Math.hypot(dx, dz), min = r + tr * this.s[i];
        if (d < min && d > 1e-4 && pos.y < this.y[i] + 6) { pos.x += dx / d * (min - d); pos.z += dz / d * (min - d); }
      }
    }
  }
}
