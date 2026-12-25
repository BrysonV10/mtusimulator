// A bundled-up Tech student: parka, beanie with pompom, scarf, snow pants, boots, mittens.
// Limbs are separate pivots so the walk can be driven by distance travelled.
import * as THREE from 'three';
import { GeoBuilder } from './geom.js';

export const LOOKS = {
  parka: ['#111214', '#ffcd00', '#b3302a', '#2c4f7c', '#3f6b4a', '#e8e4da', '#7b4fa0'],
  hat: ['#ffcd00', '#111214', '#e8e4da', '#b3302a', '#2c4f7c', '#ff7a2f'],
  skin: ['#f1d2bd', '#d9ae8e', '#b58361', '#8c5a3c', '#5e3b26'],
  pants: ['#1d2026', '#3a3f47', '#2c3b55', '#5a4636'],
  scarf: ['#ffcd00', '#111214', '#b3302a', '#e8e4da', '#3f6b4a'],
};
export const DEFAULT_LOOK = { parka: 0, hat: 0, skin: 1, pants: 0, scarf: 0 };

function part(fn) { const g = new GeoBuilder(); fn(g); return g.build(); }

export function makeCharacter(material, look = DEFAULT_LOOK) {
  const L = (k) => LOOKS[k][look[k] ?? 0];
  const root = new THREE.Group();
  const body = new THREE.Group(); root.add(body);   // tilts for slides
  const parka = L('parka'), skin = L('skin'), pants = L('pants'), hat = L('hat'), scarf = L('scarf');
  const o = { noSnow: true };
  const trim = parka === '#111214' ? '#ffcd00' : '#2a2a2e';
  // torso
  const torso = new THREE.Mesh(part(g => {
    g.cylinder({ y: 0.88, r: 0.25, rTop: 0.23, h: 0.55, seg: 10, color: parka, ...o });
    g.cylinder({ y: 0.80, r: 0.27, rTop: 0.25, h: 0.1, seg: 10, color: parka, ...o });
    g.cylinder({ y: 1.0, r: 0.255, rTop: 0.255, h: 0.04, seg: 10, color: trim, ...o });
    g.cylinder({ y: 1.38, r: 0.18, rTop: 0.14, h: 0.14, seg: 10, color: scarf, ...o });
    // zipper stripe
    g.box({ x: 0, z: -0.245, y: 0.84, w: 0.04, h: 0.56, d: 0.02, color: trim, ...o });
    // hood bunched at the back
    g.cylinder({ x: 0, z: 0.13, y: 1.36, r: 0.17, rTop: 0.08, h: 0.16, seg: 8, color: parka, ...o });
  }), material);
  body.add(torso);
  // head
  const head = new THREE.Group(); head.position.set(0, 1.5, 0); body.add(head);
  head.add(new THREE.Mesh(part(g => {
    const s = new THREE.IcosahedronGeometry(0.15, 1);
    g.geometry(s, { color: skin, ...o }, new THREE.Matrix4().makeTranslation(0, 0.06, 0));
    // beanie + fold + pompom
    g.cylinder({ y: 0.08, r: 0.162, rTop: 0.12, h: 0.16, seg: 10, color: hat, ...o });
    g.cylinder({ y: 0.06, r: 0.168, rTop: 0.168, h: 0.06, seg: 10, color: hat === '#111214' ? '#ffcd00' : '#111214', ...o });
    g.geometry(new THREE.IcosahedronGeometry(0.06, 0), { color: hat === '#ffcd00' ? '#111214' : '#f2f2f2', ...o }, new THREE.Matrix4().makeTranslation(0, 0.27, 0));
    // eyes and rosy nose (facing -z)
    g.box({ x: -0.05, z: -0.142, y: 0.07, w: 0.03, h: 0.03, d: 0.01, color: '#1a1a1a', ...o });
    g.box({ x: 0.05, z: -0.142, y: 0.07, w: 0.03, h: 0.03, d: 0.01, color: '#1a1a1a', ...o });
    g.box({ x: 0, z: -0.15, y: 0.02, w: 0.035, h: 0.035, d: 0.03, color: '#d9826f', ...o });
  }), material));
  // arms: pivot at the shoulder
  const mkArm = (side) => {
    const piv = new THREE.Group(); piv.position.set(side * 0.29, 1.33, 0);
    piv.add(new THREE.Mesh(part(g => {
      g.cylinder({ y: -0.52, r: 0.075, rTop: 0.095, h: 0.52, seg: 7, color: parka, ...o });
      g.cylinder({ y: -0.56, r: 0.08, rTop: 0.08, h: 0.05, seg: 7, color: trim, ...o });
      g.geometry(new THREE.IcosahedronGeometry(0.075, 0), { color: '#2a2a2e', ...o }, new THREE.Matrix4().makeTranslation(0, -0.62, 0));
    }), material));
    body.add(piv); return piv;
  };
  const mkLeg = (side) => {
    const piv = new THREE.Group(); piv.position.set(side * 0.12, 0.86, 0);
    piv.add(new THREE.Mesh(part(g => {
      g.cylinder({ y: -0.74, r: 0.085, rTop: 0.11, h: 0.74, seg: 7, color: pants, ...o });
      g.box({ x: 0, z: -0.04, y: -0.86, w: 0.17, h: 0.16, d: 0.3, color: '#3b2a20', ...o });
      g.box({ x: 0, z: -0.04, y: -0.73, w: 0.18, h: 0.04, d: 0.24, color: '#d8cfc0', ...o });
    }), material));
    body.add(piv); return piv;
  };
  const armL = mkArm(-1), armR = mkArm(1), legL = mkLeg(-1), legR = mkLeg(1);
  // beer can in the right mitten, hidden until a chug (axis along the arm, top toward the shoulder)
  const can = new THREE.Mesh(part(g => {
    g.cylinder({ y: -0.07, r: 0.045, rTop: 0.045, h: 0.14, seg: 10, color: '#c9a227', ...o });
    g.cylinder({ y: -0.035, r: 0.0455, rTop: 0.0455, h: 0.04, seg: 10, color: '#8c1d18', capTop: false, ...o });
    g.cylinder({ y: 0.0, r: 0.045, rTop: 0.036, h: 0.015, seg: 10, color: '#d8d8dc', ...o });
  }), material);
  can.position.set(0, -0.55, -0.085); can.visible = false;
  armR.add(can);
  root.traverse(m => { if (m.isMesh) { m.castShadow = true; } });
  return { root, body, head, armL, armR, legL, legR, can };
}

// Pose from step phase (radians, advanced by distance) and a 0..1 gait amount.
export function poseCharacter(c, phase, gait, opts = {}) {
  const sw = Math.sin(phase) * 0.7 * gait;
  c.legL.rotation.x = sw; c.legR.rotation.x = -sw;
  c.armL.rotation.x = -sw * 0.8; c.armR.rotation.x = sw * 0.8;
  c.armL.rotation.z = -0.12; c.armR.rotation.z = 0.12;
  c.body.position.y = Math.abs(Math.cos(phase)) * 0.05 * gait;
  c.body.rotation.x = 0; c.body.position.z = 0;
  if (opts.throw > 0) {
    const t = opts.throw; // 1 -> 0
    c.armR.rotation.x = t > 0.6 ? -2.6 * (1 - (t - 0.6) / 0.4) - 0.2 : -2.8 + (1 - t / 0.6) * 3.6;
  }
  if (opts.air) { c.legL.rotation.x = 0.5; c.legR.rotation.x = -0.3; c.armL.rotation.z = -1.1; c.armR.rotation.z = 1.1; }
  if (opts.slide) { c.body.rotation.x = -1.35; c.body.position.y = 0.25; c.body.position.z = -0.2; c.armL.rotation.x = -2.9; c.armR.rotation.x = -2.9; c.legL.rotation.x = 0.1; c.legR.rotation.x = -0.1; }
  if (opts.build) { c.armL.rotation.x = -1.0; c.armR.rotation.x = -1.0; }
  c.head.rotation.x = 0; c.armR.rotation.y = 0;
  if (c.can) c.can.visible = opts.chug > 0;
  if (opts.chug > 0) poseChug(c, opts.chug);
}

// Chug: raise the can to the mouth, tip it up while the head goes back with a few gulps, then lower and wipe.
// u runs 0..1 over the chug.
export function poseChug(c, u) {
  const ss = THREE.MathUtils.smoothstep;
  const raise = ss(u, 0, 0.14) * (1 - ss(u, 0.86, 1));
  const tip = ss(u, 0.14, 0.82);
  const gulp = u > 0.16 && u < 0.84 ? Math.max(0, Math.sin(u * Math.PI * 2 * 6)) : 0;
  const lerp = (a, b, k) => a + (b - a) * k;
  c.armR.rotation.x = lerp(c.armR.rotation.x, CHUG_POSE.armX0 + (CHUG_POSE.armX1 - CHUG_POSE.armX0) * tip - gulp * 0.06, raise);
  c.armR.rotation.z = lerp(c.armR.rotation.z, CHUG_POSE.armZ, raise);
  c.armR.rotation.y = CHUG_POSE.armY * raise;
  c.head.rotation.x = (CHUG_POSE.head0 + (CHUG_POSE.head1 - CHUG_POSE.head0) * tip + gulp * 0.05) * raise;
  c.body.rotation.x += CHUG_POSE.lean * tip * raise;
  // free arm out a little for balance
  c.armL.rotation.z = lerp(c.armL.rotation.z, -0.45, raise);
}
export const CHUG_POSE = { armX0: 1.8, armX1: 2.4, armZ: -0.55, armY: 0, head0: 0.15, head1: 0.6, lean: 0.12 };
