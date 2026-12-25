// Shared lighting: one uniform object, one GLSL vocabulary, one world material.
// Every surface ends in shadeAndFog(); nobody adds their own lights.
import * as THREE from 'three';

export const U = {
  uSunDir: { value: new THREE.Vector3(0.3, 0.3, 0.9).normalize() },
  uSunTint: { value: new THREE.Color(1, 0.95, 0.88) },
  uShadeMul: { value: new THREE.Color(0.4, 0.5, 0.75) },
  uBounce: { value: new THREE.Color(0.08, 0.08, 0.1) },
  uCamPos: { value: new THREE.Vector3() },
  uHorizon: { value: new THREE.Color(0.8, 0.85, 0.92) },
  uHorizonSun: { value: new THREE.Color(1, 0.9, 0.8) },
  uSkyTop: { value: new THREE.Color(0.3, 0.45, 0.7) },
  uSkyMid: { value: new THREE.Color(0.6, 0.7, 0.85) },
  uSunColor: { value: new THREE.Color(1, 0.9, 0.7) },
  uFog: { value: new THREE.Vector4(0.0006, 0.0002, 1 / 40, 0.94) },
  uFogDesat: { value: 0.2 },
  uNight: { value: 0 },
  uTime: { value: 0 },
  uSnow: { value: new THREE.Color('#f6f8fc') },
  uGlass: { value: new THREE.Color('#3b4552') },
  uNoise: { value: null },
  uExposure: { value: 1.0 },
};

// 256x256 tiling value-noise texture (R: fine, G: mid, B: coarse, A: white noise). Read in shaders instead of sin-hashes.
export function makeNoiseTexture() {
  const N = 256, data = new Uint8Array(N * N * 4);
  const rnd = mulberry(1234);
  const lattice = (cells) => {
    const g = new Float32Array(cells * cells).map(() => rnd());
    return (x, y) => {
      const fx = x * cells / N, fy = y * cells / N;
      const ix = Math.floor(fx), iy = Math.floor(fy);
      const tx = fx - ix, ty = fy - iy;
      const sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
      const at = (i, j) => g[((j % cells + cells) % cells) * cells + ((i % cells + cells) % cells)];
      return (at(ix, iy) * (1 - sx) + at(ix + 1, iy) * sx) * (1 - sy) + (at(ix, iy + 1) * (1 - sx) + at(ix + 1, iy + 1) * sx) * sy;
    };
  };
  const a = lattice(64), b = lattice(16), c = lattice(4), d = lattice(32);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = (y * N + x) * 4;
    data[i] = (a(x, y) * 0.6 + d(x, y) * 0.4) * 255;
    data[i + 1] = (b(x, y) * 0.7 + a(x, y) * 0.3) * 255;
    data[i + 2] = c(x, y) * 255;
    data[i + 3] = rnd() * 255;
  }
  const t = new THREE.DataTexture(data, N, N, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true; t.needsUpdate = true;
  U.uNoise.value = t;
  return t;
}

export function mulberry(a) {
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const GLSL_COMMON = /* glsl */`
uniform vec3 uSunDir, uSunTint, uShadeMul, uBounce, uCamPos, uHorizon, uHorizonSun, uSunColor, uSnow, uGlass;
uniform vec4 uFog;
uniform float uFogDesat, uNight, uTime, uExposure;
uniform sampler2D uNoise;

float luma(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }

vec3 horizonColor(vec3 dir) {
  vec2 a = normalize(dir.xz + 1e-5), b = normalize(uSunDir.xz + 1e-5);
  float toSun = pow(max(dot(a, b), 0.0), 4.0);
  return mix(uHorizon, uHorizonSun, toSun);
}

vec3 twoTone(vec3 albedo, vec3 n, float shadow) {
  float ndl = dot(n, uSunDir);
  float lit = smoothstep(-0.03, 0.10, ndl) * shadow;
  float wall = 1.0 - abs(n.y);
  vec3 sun = albedo * uSunTint;
  vec3 form = albedo * mix(uShadeMul, vec3(0.80, 0.82, 0.90), 0.55) + albedo * uBounce * wall;
  vec3 castSh = albedo * uShadeMul + albedo * uBounce * wall * 0.5;
  vec3 shade = ndl < 0.0 ? form : castSh;
  float cap = 0.62 * luma(sun) / max(luma(shade), 1e-4);
  shade *= min(1.0, cap);
  sun *= mix(1.0, mix(0.84, 1.0, clamp(ndl * 2.0, 0.0, 1.0)), wall);
  return mix(shade, sun, lit);
}

vec3 applyFog(vec3 col, vec3 wp) {
  vec3 v = wp - uCamPos;
  float d = max(length(v), 1e-3);
  float fd = 1.0 - exp(-uFog.x * d);
  float k = uFog.z, dy = v.y;
  float c0 = exp(-k * max(uCamPos.y, -50.0));
  float hInt = abs(dy) > 0.05 ? (c0 - exp(-k * max(wp.y, -50.0))) / (k * dy) * d : c0 * d;
  float fh = 1.0 - exp(-uFog.y * max(hInt, 0.0));
  float f = min(1.0 - (1.0 - fd) * (1.0 - fh), uFog.w);
  vec3 grey = vec3(dot(col, vec3(0.299, 0.587, 0.114)));
  col = mix(col, grey, uFogDesat * f);
  return mix(col, horizonColor(v / d), f);
}

// Soft-shoulder tone curve.
vec3 tone(vec3 c) {
  c *= uExposure;
  vec3 x = max(c, 0.0);
  return x / (1.0 + 0.18 * x * x) * 1.06;
}

// Accumulated snow on faces that point up. amount 0..1.
vec3 snowCover(vec3 albedo, vec3 n, vec3 wp, float amount) {
  float nz = texture2D(uNoise, wp.xz * 0.07).r;
  float s = smoothstep(0.45 + nz * 0.25, 0.75 + nz * 0.15, n.y) * amount;
  return mix(albedo, uSnow * (0.96 + 0.04 * nz), s);
}

// Glints in sunlit snow.
float sparkle(vec3 wp, vec3 n, float lit) {
  vec3 v = normalize(uCamPos - wp);
  float w = texture2D(uNoise, wp.xz * 1.7 + v.xz * 0.35).a;
  return smoothstep(0.985, 1.0, w) * lit * smoothstep(60.0, 5.0, length(uCamPos - wp)) * (1.0 - uNight);
}
`;

export const SHADOW_FRAG = /* glsl */`
float sunShadow() {
  float sh = 1.0;
  #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
    DirectionalLightShadow s = directionalLightShadows[0];
    sh = getShadow(directionalShadowMap[0], s.shadowMapSize, s.shadowIntensity, s.shadowBias, s.shadowRadius, vDirectionalShadowCoord[0]);
  #endif
  return sh;
}
`;

// Vertex chunk shared by world meshes: computes worldPosition/transformedNormal for shadows and passes world data.
const VERT_HEAD = /* glsl */`
#include <common>
#include <shadowmap_pars_vertex>
varying vec3 vWorld;
varying vec3 vN;
`;
const VERT_BODY = /* glsl */`
  #include <beginnormal_vertex>
  #include <begin_vertex>
  #include <defaultnormal_vertex>
  vec4 worldPosition = vec4(transformed, 1.0);
  #ifdef USE_INSTANCING
    worldPosition = instanceMatrix * worldPosition;
  #endif
  worldPosition = modelMatrix * worldPosition;
  vWorld = worldPosition.xyz;
  mat3 nm = mat3(modelMatrix);
  #ifdef USE_INSTANCING
    nm = nm * mat3(instanceMatrix);
  #endif
  vN = normalize(nm * objectNormal);
  gl_Position = projectionMatrix * viewMatrix * worldPosition;
  #include <shadowmap_vertex>
`;

function lightUniforms(extra = {}) {
  const u = THREE.UniformsUtils.clone(THREE.UniformsLib.lights);
  Object.assign(u, U, extra);   // shared objects by reference
  return u;
}

// The one material for buildings and landmarks.
// Attributes: color (vec3 linear albedo), aWin (floorH, winW, spacing, winH frac), aUV2 (u along wall, v above wall base), emit, noSnow.
export function makeWorldMaterial({ side = THREE.FrontSide } = {}) {
  return new THREE.ShaderMaterial({
    lights: true,
    side,
    uniforms: lightUniforms(),
    vertexShader: VERT_HEAD + /* glsl */`
      attribute vec3 color;
      attribute vec4 aWin;
      attribute vec2 aUV2;
      attribute float emit;
      attribute float noSnow;
      varying vec3 vCol; varying vec4 vWin; varying vec2 vUV2; varying float vEmit; varying float vNoSnow;
      void main() {
        vCol = color; vWin = aWin; vUV2 = aUV2; vEmit = emit; vNoSnow = noSnow;
        ${VERT_BODY}
      }`,
    fragmentShader: /* glsl */`
      #include <common>
      #include <packing>
      #include <lights_pars_begin>
      #include <shadowmap_pars_fragment>
      ${GLSL_COMMON}
      ${SHADOW_FRAG}
      varying vec3 vWorld; varying vec3 vN;
      varying vec3 vCol; varying vec4 vWin; varying vec2 vUV2; varying float vEmit; varying float vNoSnow;
      uint ihash(uint x) { x ^= x >> 16; x *= 0x7feb352du; x ^= x >> 15; x *= 0x846ca68bu; x ^= x >> 16; return x; }
      void main() {
        vec3 n = normalize(vN);
        if (!gl_FrontFacing) n = -n;
        vec3 albedo = vCol;
        vec3 emission = vec3(0.0);
        float glassy = 0.0;
        if (vWin.x > 0.0 && abs(n.y) < 0.35) {
          float floorH = vWin.x, ww = vWin.y, sp = vWin.z, wh = vWin.w;
          float fu = vUV2.x / sp, fv = vUV2.y / floorH;
          float cu = fract(fu) - 0.5, cv = fract(fv) - 0.5;
          float hw = 0.5 * ww / sp, hh = 0.5 * wh;
          // anti-aliased window mask
          float aw = fwidth(fu) * 1.2, av = fwidth(fv) * 1.2;
          float m = (1.0 - smoothstep(hw - aw, hw + aw, abs(cu))) * (1.0 - smoothstep(hh - av, hh + av, abs(cv - 0.04)));
          m *= step(0.9, vUV2.y) * step(0.0, vUV2.x);
          // ledge line under each window row
          float ledge = 1.0 - smoothstep(0.0, av * 2.0, abs(cv + hh + 0.03));
          albedo *= 1.0 - 0.12 * ledge;
          uint id = ihash(uint(floor(fu) + 4096.0) * 1973u + uint(floor(fv) + 64.0) * 9277u + uint(floor(vWorld.x * 0.1) + 999.0) * 26699u);
          float r = float(id & 1023u) / 1023.0;
          vec3 gl = uGlass * (0.85 + 0.3 * r);
          albedo = mix(albedo, gl, m);
          glassy = m;
          float on = step(0.42, r) * uNight;
          emission += m * on * vec3(1.0, 0.70, 0.38) * (0.55 + 0.6 * float((id >> 10) & 255u) / 255.0);
        }
        // plinth / base course darkening
        if (vWin.x > 0.0 && abs(n.y) < 0.35) albedo *= mix(0.8, 1.0, smoothstep(0.55, 0.75, vUV2.y));
        albedo = snowCover(albedo, n, vWorld, 1.0 - vNoSnow);
        float sh = sunShadow();
        vec3 col = twoTone(albedo, n, sh);
        // glass picks up a little sky
        col += glassy * horizonColor(reflect(normalize(vWorld - uCamPos), n)) * 0.08 * (1.0 - uNight);
        col = applyFog(col, vWorld);
        // dark glass with emit is a lit room behind a window: warm at night, whatever the glass colour
        float pane = 1.0 - smoothstep(0.10, 0.16, luma(vCol));
        emission += pane * step(0.01, vEmit) * vEmit * uNight * vec3(1.0, 0.70, 0.38) * 1.3;
        col += (emission + vCol * vEmit * vec3(1.0, 0.75, 0.45) * (0.25 + 1.2 * uNight)) * (1.0 - 0.6 * smoothstep(300.0, 1500.0, length(vWorld - uCamPos)));
        gl_FragColor = vec4(tone(col), 1.0);
        #include <colorspace_fragment>
      }`,
  });
}

// Simple albedo-only instanced material (trees, props). Per-instance colour via instanceColor.
export function makePropMaterial({ snow = 1.0, color = '#ffffff', emissive = null } = {}) {
  const mat = new THREE.ShaderMaterial({
    lights: true,
    uniforms: lightUniforms({ uColor: { value: new THREE.Color(color) }, uSnowAmt: { value: snow }, uEmissive: { value: new THREE.Color(emissive || '#000000') } }),
    vertexShader: VERT_HEAD + /* glsl */`
      varying vec3 vCol;
      #ifdef USE_VCOLOR
      attribute vec3 color;
      #endif
      void main() {
        vCol = vec3(1.0);
        #ifdef USE_VCOLOR
          vCol = color;
        #endif
        #ifdef USE_INSTANCING_COLOR
          vCol *= instanceColor;
        #endif
        ${VERT_BODY}
      }`,
    fragmentShader: /* glsl */`
      #include <common>
      #include <packing>
      #include <lights_pars_begin>
      #include <shadowmap_pars_fragment>
      ${GLSL_COMMON}
      ${SHADOW_FRAG}
      uniform vec3 uColor, uEmissive; uniform float uSnowAmt;
      varying vec3 vWorld; varying vec3 vN; varying vec3 vCol;
      void main() {
        vec3 n = normalize(vN);
        if (!gl_FrontFacing) n = -n;
        vec3 albedo = uColor * vCol;
        albedo = snowCover(albedo, n, vWorld, uSnowAmt);
        vec3 col = twoTone(albedo, n, sunShadow());
        col = applyFog(col, vWorld) + uEmissive * (0.4 + uNight);
        gl_FragColor = vec4(tone(col), 1.0);
        #include <colorspace_fragment>
      }`,
  });
  return mat;
}

// Textured sign material (canvas textures for signs, plaques, cutouts). Alpha-tested.
export function makeSignMaterial(tex, { snow = 0.0, emissive = 0.0 } = {}) {
  return new THREE.ShaderMaterial({
    lights: true,
    side: THREE.DoubleSide,
    uniforms: lightUniforms({ uMap: { value: tex }, uSnowAmt: { value: snow }, uEm: { value: emissive } }),
    vertexShader: VERT_HEAD + /* glsl */`
      varying vec2 vUv;
      void main() { vUv = uv; ${VERT_BODY} }`,
    fragmentShader: /* glsl */`
      #include <common>
      #include <packing>
      #include <lights_pars_begin>
      #include <shadowmap_pars_fragment>
      ${GLSL_COMMON}
      ${SHADOW_FRAG}
      uniform sampler2D uMap; uniform float uSnowAmt, uEm;
      varying vec3 vWorld; varying vec3 vN; varying vec2 vUv;
      void main() {
        vec4 t = texture2D(uMap, vUv);
        if (t.a < 0.5) discard;
        vec3 n = normalize(vN);
        if (!gl_FrontFacing) n = -n;
        vec3 col = twoTone(t.rgb, n, sunShadow());
        col = mix(col, t.rgb, 0.25);
        col = applyFog(col, vWorld) + t.rgb * uEm * uNight;
        gl_FragColor = vec4(tone(col), 1.0);
        #include <colorspace_fragment>
      }`,
  });
}

// Convert an sRGB hex to a linear THREE.Color.
export function lin(hex) { return new THREE.Color(hex); }
