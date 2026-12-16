// Sky dome, the time-of-day table for a Houghton December, real sun position, and falling snow.
import * as THREE from 'three';
import { U, GLSL_COMMON } from './shading.js';

const LAT = 47.119, LON = -88.548;

// Keyframes by local clock hour (EST). Colours sRGB hex; multipliers linear.
const KEYS = [
  { h: 0, top: '#08112a', mid: '#152446', hor: '#26385c', horSun: '#2c3d62', sun: [0.30, 0.36, 0.52], shade: [0.17, 0.21, 0.34], bounce: [0.03, 0.03, 0.05], fog: 0.0011, night: 1 },
  { h: 6.6, top: '#0b1530', mid: '#1b2a4e', hor: '#33456c', horSun: '#3b4970', sun: [0.30, 0.36, 0.52], shade: [0.17, 0.21, 0.34], bounce: [0.03, 0.03, 0.05], fog: 0.0011, night: 1 },
  { h: 7.6, top: '#2a3d66', mid: '#5e6f96', hor: '#a9abc6', horSun: '#d9a9a0', sun: [0.55, 0.55, 0.68], shade: [0.33, 0.38, 0.56], bounce: [0.05, 0.05, 0.07], fog: 0.0009, night: 0.55 },
  { h: 8.5, top: '#4a6a9e', mid: '#9fb0cf', hor: '#e7cfc2', horSun: '#ffb27a', sun: [1.10, 0.74, 0.52], shade: [0.36, 0.47, 0.70], bounce: [0.08, 0.06, 0.05], fog: 0.0008, night: 0.1 },
  { h: 10, top: '#5d86bf', mid: '#a9c0de', hor: '#dfe7f0', horSun: '#f7e9d6', sun: [1.12, 1.00, 0.86], shade: [0.38, 0.52, 0.76], bounce: [0.09, 0.08, 0.07], fog: 0.0007, night: 0 },
  { h: 12.8, top: '#6a93c9', mid: '#b4c8e2', hor: '#e6edf5', horSun: '#fbf1e2', sun: [1.15, 1.06, 0.95], shade: [0.40, 0.55, 0.79], bounce: [0.10, 0.09, 0.08], fog: 0.0006, night: 0 },
  { h: 14.8, top: '#6489c0', mid: '#b2c3dc', hor: '#ebe8ec', horSun: '#fde6cc', sun: [1.15, 0.98, 0.80], shade: [0.39, 0.53, 0.77], bounce: [0.10, 0.08, 0.06], fog: 0.0006, night: 0 },
  { h: 16.0, top: '#5a78ad', mid: '#b2b6cc', hor: '#e9d9cc', horSun: '#ffbf85', sun: [1.18, 0.82, 0.55], shade: [0.37, 0.48, 0.73], bounce: [0.10, 0.07, 0.05], fog: 0.0005, night: 0 },
  { h: 16.9, top: '#3c5286', mid: '#9c8fae', hor: '#f2a27f', horSun: '#ff8a4a', sun: [0.98, 0.56, 0.36], shade: [0.36, 0.38, 0.62], bounce: [0.09, 0.05, 0.04], fog: 0.0008, night: 0.15 },
  { h: 17.6, top: '#1d2c55', mid: '#4a5582', hor: '#9a8aa6', horSun: '#c98a86', sun: [0.48, 0.46, 0.62], shade: [0.28, 0.31, 0.50], bounce: [0.05, 0.04, 0.05], fog: 0.0009, night: 0.6 },
  { h: 18.6, top: '#0b1530', mid: '#1b2a4e', hor: '#33456c', horSun: '#3b4970', sun: [0.30, 0.36, 0.52], shade: [0.17, 0.21, 0.34], bounce: [0.03, 0.03, 0.05], fog: 0.0011, night: 1 },
  { h: 24, top: '#08112a', mid: '#152446', hor: '#26385c', horSun: '#2c3d62', sun: [0.30, 0.36, 0.52], shade: [0.17, 0.21, 0.34], bounce: [0.03, 0.03, 0.05], fog: 0.0011, night: 1 },
].map(k => ({ ...k, top: new THREE.Color(k.top), mid: new THREE.Color(k.mid), hor: new THREE.Color(k.hor), horSun: new THREE.Color(k.horSun) }));

// Solar elevation/azimuth for Houghton on a mid-December day at local clock hour h (EST).
export function sunDirection(h, out = new THREE.Vector3(), doy = 349) {
  const rad = Math.PI / 180;
  const decl = -23.44 * Math.cos(2 * Math.PI / 365 * (doy + 10)) * rad;
  const solar = h + (LON + 75) / 15 + 4.6 / 60;
  const H = 15 * (solar - 12) * rad, phi = LAT * rad;
  const sinEl = Math.sin(phi) * Math.sin(decl) + Math.cos(phi) * Math.cos(decl) * Math.cos(H);
  const el = Math.asin(sinEl);
  const az = Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(phi) - Math.tan(decl) * Math.cos(phi)) + Math.PI;
  return out.set(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el));
}

export class Sky {
  constructor() {
    const geo = new THREE.SphereGeometry(4500, 32, 16);
    this.mat = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false,
      uniforms: Object.assign({ uSkyTop: U.uSkyTop, uSkyMid: U.uSkyMid, uCloud: { value: 0.5 } }, U),
      vertexShader: /* glsl */`
        varying vec3 vDir;
        void main() {
          vDir = position;
          vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          gl_Position = p.xyww;
        }`,
      fragmentShader: /* glsl */`
        uniform vec3 uSkyTop, uSkyMid; uniform float uCloud;
        ${GLSL_COMMON}
        varying vec3 vDir;
        void main() {
          vec3 d = normalize(vDir);
          float h = clamp(d.y, -0.2, 1.0);
          vec3 hor = horizonColor(d);
          vec3 sky = h < 0.16 ? mix(hor, uSkyMid, smoothstep(0.0, 0.16, h)) : mix(uSkyMid, uSkyTop, smoothstep(0.16, 0.8, h));
          float away = 0.5 - 0.5 * dot(normalize(d.xz + 1e-4), normalize(uSunDir.xz + 1e-4));
          sky *= 1.0 - 0.1 * away * smoothstep(0.0, 0.5, h);
          // painted lake-effect cloud bands
          vec2 cuv = d.xz / max(d.y + 0.12, 0.05) * 0.18 + vec2(uTime * 0.0025, uTime * 0.001);
          float c = texture2D(uNoise, cuv * 0.35).b * 0.6 + texture2D(uNoise, cuv * 1.1).g * 0.4;
          float cov = smoothstep(0.62 - uCloud * 0.35, 0.95 - uCloud * 0.3, c) * smoothstep(-0.02, 0.18, d.y);
          vec3 cloudLit = mix(hor, vec3(1.0), 0.55) * (1.0 - 0.7 * uNight) + uSunColor * 0.12 * (1.0 - uNight);
          vec3 cloudShade = mix(uSkyMid, hor, 0.5) * 0.86;
          vec3 cloud = mix(cloudShade, cloudLit, smoothstep(0.55, 0.9, texture2D(uNoise, cuv * 0.9 + 0.1).r));
          float cs = max(dot(d, uSunDir), 0.0);
          sky += uSunColor * (0.22 * pow(cs, 8.0) + 0.35 * pow(cs, 64.0)) * (1.0 - uNight);
          sky += uSunColor * smoothstep(0.9993, 0.9996, cs) * 3.0 * (1.0 - uNight) * (1.0 - cov);
          sky = mix(sky, cloud, cov * 0.85);
          // stars
          float st = smoothstep(0.996, 1.0, texture2D(uNoise, d.xz / (d.y + 0.3) * 2.0).a) * uNight * smoothstep(0.05, 0.3, d.y) * (1.0 - cov);
          sky += vec3(st);
          gl_FragColor = vec4(tone(sky), 1.0);
          #include <colorspace_fragment>
        }`,
    });
    this.mesh = new THREE.Mesh(geo, this.mat);
    this.mesh.frustumCulled = false; this.mesh.renderOrder = -10;
    this.mesh.name = 'sky';
    this.sunDir = new THREE.Vector3();
  }

  // hour: local clock. weather 0..1 (snowfall / overcast). Writes every shared uniform.
  setTime(hour, weather = 0.5) {
    hour = ((hour % 24) + 24) % 24;
    let i = 0; while (i < KEYS.length - 2 && KEYS[i + 1].h <= hour) i++;
    const a = KEYS[i], b = KEYS[i + 1];
    const t = THREE.MathUtils.smoothstep(hour, a.h, b.h);
    const L = (k) => a[k].clone().lerp(b[k], t);
    const V = (k) => a[k].map((v, j) => v + (b[k][j] - v) * t);
    U.uSkyTop.value.copy(L('top')); U.uSkyMid.value.copy(L('mid'));
    U.uHorizon.value.copy(L('hor')); U.uHorizonSun.value.copy(L('horSun'));
    const night = a.night + (b.night - a.night) * t;
    U.uNight.value = night;
    const sun = sunDirection(hour, this.sunDir);
    // at night a moon stands in for the sun so the shading model still has a key light
    if (sun.y < 0.03) {
      const moon = sunDirection((hour + 12) % 24, new THREE.Vector3());
      moon.y = Math.max(moon.y, 0.35); moon.normalize();
      const k = THREE.MathUtils.smoothstep(sun.y, 0.03, -0.08);
      sun.lerp(moon, k).normalize();
      if (sun.y < 0.05) { sun.y = 0.05; sun.normalize(); }
    }
    U.uSunDir.value.copy(sun);
    // overcast weather flattens the light: tint toward the shade, a hazier sky
    const st = V('sun'), sh = V('shade'), bo = V('bounce');
    const w = weather * 0.45;
    U.uSunTint.value.setRGB(st[0] * (1 - w) + sh[0] * 1.5 * w, st[1] * (1 - w) + sh[1] * 1.5 * w, st[2] * (1 - w) + sh[2] * 1.5 * w);
    U.uShadeMul.value.setRGB(sh[0] * (1 + w * 0.3), sh[1] * (1 + w * 0.3), sh[2] * (1 + w * 0.2));
    U.uBounce.value.setRGB(...bo);
    U.uSunColor.value.setRGB(st[0] * 0.8, st[1] * 0.72, st[2] * 0.6);
    const fog = a.fog + (b.fog - a.fog) * t;
    U.uFog.value.set(fog * 0.75 * (1 + weather * 0.8), 0.00018 * (1 + weather * 0.6), 1 / 45, 0.93);
    U.uFogDesat.value = 0.18;
    this.mat.uniforms.uCloud.value = 0.35 + weather * 0.6;
    U.uExposure.value = 1.0;
    return { night, sun };
  }
}

// Falling snow: a box of flakes that wraps around the camera, positions computed on the GPU.
export class Snowfall {
  constructor(count = 9000) {
    const geo = new THREE.BufferGeometry();
    const p = new Float32Array(count * 3), r = new Float32Array(count);
    for (let i = 0; i < count; i++) { p[i * 3] = Math.random(); p[i * 3 + 1] = Math.random(); p[i * 3 + 2] = Math.random(); r[i] = Math.random(); }
    geo.setAttribute('position', new THREE.BufferAttribute(p, 3));
    geo.setAttribute('aRand', new THREE.BufferAttribute(r, 1));
    this.max = count;
    this.mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: { uTime: U.uTime, uCamPos: U.uCamPos, uBox: { value: new THREE.Vector3(70, 36, 70) }, uWind: { value: new THREE.Vector2(1.2, 0.5) },
        uPx: { value: 1 }, uSunTint: U.uSunTint, uShadeMul: U.uShadeMul, uNight: U.uNight, uHorizon: U.uHorizon },
      vertexShader: /* glsl */`
        uniform float uTime, uPx; uniform vec3 uCamPos, uBox; uniform vec2 uWind;
        attribute float aRand;
        varying float vA;
        void main() {
          float fall = 1.0 + aRand * 0.8;
          vec3 p = position * uBox;
          p.y -= uTime * fall;
          p.x += uTime * uWind.x + sin(uTime * (0.6 + aRand) + aRand * 40.0) * 0.6;
          p.z += uTime * uWind.y + cos(uTime * (0.5 + aRand) + aRand * 20.0) * 0.6;
          vec3 base = uCamPos - uBox * 0.5;
          p = mod(p - base, uBox) + base;
          vec4 mv = viewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mv;
          float d = -mv.z;
          gl_PointSize = clamp((0.05 + 0.04 * aRand) * uPx * 600.0 / max(d, 0.5), 1.0, 14.0);
          vA = smoothstep(0.5, 2.5, d) * (1.0 - smoothstep(25.0, 34.0, d));
        }`,
      fragmentShader: /* glsl */`
        uniform vec3 uSunTint, uShadeMul, uHorizon; uniform float uNight;
        varying float vA;
        void main() {
          vec2 c = gl_PointCoord - 0.5;
          float a = smoothstep(0.5, 0.2, length(c)) * vA;
          vec3 col = mix(vec3(1.0) * mix(uShadeMul, uSunTint, 0.6) * 1.1, uHorizon, 0.2);
          gl_FragColor = vec4(col, a * 0.9);
          #include <colorspace_fragment>
        }`,
    });
    this.points = new THREE.Points(geo, this.mat);
    this.points.frustumCulled = false; this.points.name = 'snowfall';
    this.points.renderOrder = 10;
  }
  setAmount(a) { this.points.geometry.setDrawRange(0, Math.floor(this.max * a)); this.points.visible = a > 0.01; }
}
