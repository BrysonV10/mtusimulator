// Terrain: one height function (bilinear on the baked 4 m grid, the same interpolation the mesh uses along its
// grid lines), a detailed core mesh in tiles and a coarse outer ring. Snow and ice are painted in the shader.
import * as THREE from 'three';
import { U, GLSL_COMMON, SHADOW_FRAG } from './shading.js';

// Off-campus areas with full-resolution ground, [x0, z0, x1, z1] in world metres: Mont Ripley (the slingshot lands
// there) and the Houghton end of the Portage Lake Lift Bridge across to Hancock.
export const DETAIL = [
  [-1340, -1640, -560, -860], // Mont Ripley ski hill, lodge at about (-950, -920)
  [-2160, -760, -1860, -300], // Portage Lake Lift Bridge, OSM way 1132360755, centre about (-2015, -525)
];

export class Terrain {
  constructor(height, world) {
    this.g = height; // {x0,z0,nx,nz,step,h}
    this.lake = world.lake;
    this.core = world.core;
  }
  heightAt(x, z) {
    const g = this.g;
    let fx = (x - g.x0) / g.step, fz = (z - g.z0) / g.step;
    fx = Math.min(Math.max(fx, 0), g.nx - 1.001); fz = Math.min(Math.max(fz, 0), g.nz - 1.001);
    const j = fx | 0, i = fz | 0, tx = fx - j, tz = fz - i;
    const h = g.h, o = i * g.nx + j;
    // match the mesh's triangulation (diagonal from (i,j) to (i+1,j+1))
    const a = h[o], b = h[o + 1], c = h[o + g.nx], d = h[o + g.nx + 1];
    if (tx >= tz) return a + (b - a) * tx + (d - b) * tz;
    return a + (d - c) * tx + (c - a) * tz;
  }
  normalAt(x, z, out = new THREE.Vector3()) {
    const e = 1.5;
    return out.set(this.heightAt(x - e, z) - this.heightAt(x + e, z), 2 * e, this.heightAt(x, z - e) - this.heightAt(x, z + e)).normalize();
  }
  get bounds() { const g = this.g; return [g.x0, g.z0, g.x0 + (g.nx - 1) * g.step, g.z0 + (g.nz - 1) * g.step]; }

  // grounds: painted patches [{ tex, rect }], see paintRegions()
  buildMeshes(grounds) {
    const g = this.g;
    const mat = makeTerrainMaterial(grounds, this.lake);
    const group = new THREE.Group(); group.name = 'terrain';
    // detailed regions at native resolution, in tiles of TILE cells: the campus core plus the off-campus
    // landmarks people can reach (DETAIL). Cell ranges are snapped to the coarse step so the outer ring meets them.
    const TILE = 64, S = 4;
    const snapDown = (v) => Math.floor(v / S) * S, snapUp = (v) => Math.ceil(v / S) * S;
    const nPaint = grounds.length;
    this.detailCells = [...grounds.map(p => p.rect), ...DETAIL].map(([x0, z0, x1, z1], k) => {
      const pad = k < nPaint ? 60 : 0;
      return [
        Math.max(0, snapDown(Math.floor((z0 - pad - g.z0) / g.step))), Math.min(g.nz - 1, snapUp(Math.ceil((z1 + pad - g.z0) / g.step))),
        Math.max(0, snapDown(Math.floor((x0 - pad - g.x0) / g.step))), Math.min(g.nx - 1, snapUp(Math.ceil((x1 + pad - g.x0) / g.step))),
      ];
    });
    this.coreCells = this.detailCells[0];
    for (const [r, [ci0, ci1, cj0, cj1]] of this.detailCells.entries()) {
      for (let i0 = ci0; i0 < ci1; i0 += TILE) for (let j0 = cj0; j0 < cj1; j0 += TILE) {
        const geo = this._grid(i0, Math.min(i0 + TILE, ci1), j0, Math.min(j0 + TILE, cj1), 1, this.detailCells.slice(0, r));
        if (!geo) continue;
        const m = new THREE.Mesh(geo, mat);
        m.receiveShadow = true; m.matrixAutoUpdate = false;
        group.add(m);
      }
    }
    // outer: coarse grid (every 4th sample) over everything, skipping cells inside a detailed region
    for (let i0 = 0; i0 < g.nz - 1; i0 += TILE * S) for (let j0 = 0; j0 < g.nx - 1; j0 += TILE * S) {
      const geo = this._grid(i0, Math.min(i0 + TILE * S, g.nz - 1), j0, Math.min(j0 + TILE * S, g.nx - 1), S, this.detailCells, 0.4);
      if (!geo) continue;
      const m = new THREE.Mesh(geo, mat); m.matrixAutoUpdate = false; m.receiveShadow = true;
      group.add(m);
    }
    return group;
  }

  // skip: cell ranges already covered by another mesh; drop: metres to sink this one below them
  _grid(i0, i1, j0, j1, S, skip = [], drop = 0) {
    const g = this.g;
    const ni = Math.floor((i1 - i0) / S), nj = Math.floor((j1 - j0) / S);
    if (ni < 1 || nj < 1) return null;
    const pos = new Float32Array((ni + 1) * (nj + 1) * 3), nor = new Float32Array(pos.length);
    const v = new THREE.Vector3();
    for (let a = 0; a <= ni; a++) for (let b = 0; b <= nj; b++) {
      const i = Math.min(i0 + a * S, g.nz - 1), j = Math.min(j0 + b * S, g.nx - 1);
      const x = g.x0 + j * g.step, z = g.z0 + i * g.step;
      const o = (a * (nj + 1) + b) * 3;
      pos[o] = x; pos[o + 1] = g.h[i * g.nx + j] - drop; pos[o + 2] = z;
      this.normalAt(x, z, v); nor[o] = v.x; nor[o + 1] = v.y; nor[o + 2] = v.z;
    }
    const idx = [];
    for (let a = 0; a < ni; a++) for (let b = 0; b < nj; b++) {
      if (skip.length) {
        const i = i0 + a * S, j = j0 + b * S;
        if (skip.some(([ci0, ci1, cj0, cj1]) => i >= ci0 && i + S <= ci1 && j >= cj0 && j + S <= cj1)) continue;
      }
      const p = a * (nj + 1) + b, q = p + nj + 1;
      // diagonal p -> q+1 (matches heightAt)
      idx.push(p, q, q + 1, p, q + 1, p + 1);
    }
    if (!idx.length) return null;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    geo.setIndex(idx);
    geo.computeBoundingSphere();
    return geo;
  }
}

function makeTerrainMaterial(grounds, lake) {
  const N = grounds.length;
  const u = THREE.UniformsUtils.clone(THREE.UniformsLib.lights);
  Object.assign(u, U, { uGround: { value: grounds.map(p => p.tex) }, uRect: { value: grounds.map(p => new THREE.Vector4(...p.rect)) }, uLake: { value: lake } });
  return new THREE.ShaderMaterial({
    lights: true,
    uniforms: u,
    vertexShader: /* glsl */`
      #include <common>
      #include <shadowmap_pars_vertex>
      varying vec3 vWorld; varying vec3 vN;
      void main() {
        #include <beginnormal_vertex>
        #include <begin_vertex>
        #include <defaultnormal_vertex>
        vec4 worldPosition = modelMatrix * vec4(transformed, 1.0);
        vWorld = worldPosition.xyz; vN = normal;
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
      uniform sampler2D uGround[${N}]; uniform vec4 uRect[${N}]; uniform float uLake;
      varying vec3 vWorld; varying vec3 vN;
      void main() {
        vec3 n = normalize(vN);
        // painted patches do not overlap, so at most one is inside (sampled outside any branch: mipmaps need derivatives)
        float inside = 0.0; vec3 gcol = vec3(0.0); vec2 uv; float in1;
${grounds.map((_, i) => `        uv = (vWorld.xz - uRect[${i}].xy) / (uRect[${i}].zw - uRect[${i}].xy);
        in1 = step(0.0, uv.x) * step(uv.x, 1.0) * step(0.0, uv.y) * step(uv.y, 1.0);
        gcol = mix(gcol, texture2D(uGround[${i}], uv).rgb, in1); inside = max(inside, in1);`).join('\n')}
        vec4 nz = texture2D(uNoise, vWorld.xz * 0.013);
        vec4 nf = texture2D(uNoise, vWorld.xz * 0.21);
        // snow everywhere by default, faint wind-blown ripples
        vec3 snow = uSnow * (0.94 + 0.05 * nz.b + 0.03 * nf.r);
        snow *= 1.0 - 0.035 * smoothstep(0.45, 0.6, texture2D(uNoise, vec2(vWorld.x * 0.05 + vWorld.z * 0.02, vWorld.z * 0.4)).r);
        vec3 albedo = snow;
        float painted = 0.0;
        if (inside > 0.5) {
          albedo = gcol * (0.97 + 0.06 * nf.r);
          painted = 1.0 - smoothstep(0.6, 0.78, luma(gcol)); // 0 snow, 1 cleared surface
        } else {
          // outside the core: forest-dark hills under snow
          float forest = smoothstep(0.45, 0.62, nz.g) * smoothstep(0.0, 4.0, vWorld.y - uLake);
          albedo = mix(albedo, vec3(0.42, 0.47, 0.5), forest * 0.45 * (0.6 + 0.4 * nf.r));
        }
        // frozen lake: snow-covered ice with wind-scoured grey-blue patches
        float lakeMask = 1.0 - smoothstep(uLake + 0.05, uLake + 0.35, vWorld.y);
        vec3 ice = mix(vec3(0.80, 0.86, 0.92), vec3(0.52, 0.64, 0.75), smoothstep(0.5, 0.7, nz.g) * (0.5 + 0.5 * nf.r));
        ice = mix(ice, uSnow * 0.97, smoothstep(0.35, 0.55, nz.r) * 0.6);
        albedo = mix(albedo, ice, lakeMask);
        // steep ground sheds a little snow (darker, bluer)
        albedo *= mix(1.0, 0.82, smoothstep(0.86, 0.6, n.y) * (1.0 - painted));
        float sh = sunShadow();
        vec3 col = twoTone(albedo, n, sh);
        float lit = smoothstep(-0.03, 0.1, dot(n, uSunDir)) * sh;
        col += uSunColor * sparkle(vWorld, n, lit) * 1.8 * (1.0 - painted);
        col = applyFog(col, vWorld);
        gl_FragColor = vec4(tone(col), 1.0);
        #include <colorspace_fragment>
      }`,
  });
}
