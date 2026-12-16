// The Mont Ripley Express: a giant slingshot on the ME-EM roof that flings you across the Portage Canal to land on
// Mont Ripley, plus the Tech shuttle at the Ripley lodge that brings you back.
//
// The flight is scripted, not simulated: a parabola from the pouch to the landing spot with a fixed apex, so every
// launch lands in the clear zone the Mont Ripley landmark keeps free. The last few metres are handed back to normal
// player physics so the landing, crater and banner come from the same code as any other big drop.
import * as THREE from 'three';
import { GeoBuilder } from './geom.js';
import { makePropMaterial } from './shading.js';
import { poseCharacter } from './character.js';

const IS_TOUCH = matchMedia('(pointer: coarse)').matches;

const FALLBACK_LANDING = [-1060, -1380];   // Husky Bowl near the top of the Husky Chair, if the landmark gives none
const FALLBACK_SHUTTLE = [-950, -912];      // OSM "Shuttle Stop - Mont Ripley"
const FLIGHT_T = 8.5;                        // seconds in the air
const APEX = 150;                            // metres above the straight line between launch and landing
const PULL_T = 1.1;                          // seconds of pulling back
const PULL = 4.2;                            // metres of stretch

export class Slingshot {
  constructor(game) {
    this.game = game;
    const T = game.terrain;
    // fork on the ME-EM roof's north corner, aimed at the landing spot
    const roofY = game.meem?.roofY ?? 49.6;
    const land = game.spots.ripleyLanding || [FALLBACK_LANDING[0], T.heightAt(...FALLBACK_LANDING), FALLBACK_LANDING[1]];
    this.landing = new THREE.Vector3(land[0], land[1], land[2]);
    const fork = new THREE.Vector3(-131, roofY, -57); // clear of the ME-EM roof units, a few steps from the lift lobby
    const dir = new THREE.Vector3(this.landing.x - fork.x, 0, this.landing.z - fork.z).normalize();
    this.dir = dir; this.yaw = Math.atan2(-dir.x, -dir.z);
    this.fork = fork;
    this.rest = fork.clone().addScaledVector(dir, -2.0); // pouch at rest, just behind the fork
    this.rest.y = roofY + 1.15;
    const side = new THREE.Vector3(-dir.z, 0, dir.x);
    // a Y: trunk to the crotch, then two arms splaying out to the band tips
    this.crotch = fork.clone().setY(roofY + 2.2);
    this.tips = [fork.clone().addScaledVector(side, 2.6).setY(roofY + 7.2), fork.clone().addScaledVector(side, -2.6).setY(roofY + 7.2)];
    this.side = side;
    const shuttle = game.spots.ripleyLodge || [FALLBACK_SHUTTLE[0], 0, FALLBACK_SHUTTLE[1]];
    this.shuttle = new THREE.Vector3(shuttle[0], T.heightAt(shuttle[0], shuttle[2]), shuttle[2]);
    this.state = 'idle'; this.t = 0;
    this.build();
    // the fork's posts block the player
    const r = 0.5, p = fork;
    game.buildings.addCollider([[p.x - r, p.z - r], [p.x + r, p.z - r], [p.x + r, p.z + r], [p.x - r, p.z + r]], roofY - 1, roofY + 2.2, 'slingshot');
  }

  build() {
    const g = this.game, roofY = this.fork.y;
    const b = new GeoBuilder();
    const black = '#17181b', gold = '#ffcd00';
    // base plate and two legs that lean into a Y
    const yaw = Math.atan2(this.dir.x, this.dir.z);
    // concrete footing, ballast blocks, and the Y itself (black with Husky-gold wraps)
    b.box({ x: this.fork.x, y: roofY, z: this.fork.z, w: 2.2, h: 0.5, d: 2.2, rotY: yaw, color: '#9a9b98' });
    for (const s of [1, -1]) {
      const q = this.fork.clone().addScaledVector(this.dir, 1.6).addScaledVector(this.side, s * 1.3);
      b.box({ x: q.x, y: roofY, z: q.z, w: 1.0, h: 0.6, d: 1.0, rotY: yaw, color: '#7d7f80' });
      addBeam(b, q.clone().setY(roofY + 0.55), this.crotch.clone().addScaledVector(this.dir, 0.2).setY(roofY + 1.6), 0.07, '#6b6f76');
    }
    const foot = this.fork.clone().setY(roofY + 0.4);
    addBeam(b, foot, this.crotch.clone().setY(this.crotch.y + 0.3), 0.3, black);
    addBeam(b, foot.clone().setY(roofY + 0.9), foot.clone().setY(roofY + 1.5), 0.33, gold);
    for (const s of [1, -1]) {
      const top = this.tips[s > 0 ? 0 : 1];
      const a = this.crotch.clone();
      addBeam(b, a, top, 0.24, black);
      addBeam(b, a.clone().lerp(top, 0.62), a.clone().lerp(top, 0.74), 0.27, gold);
      addBeam(b, top.clone().addScaledVector(this.dir, -0.3), top.clone().addScaledVector(this.dir, 0.3), 0.3, '#2a2b2e'); // band clamp
    }
    // sign: "MONT RIPLEY EXPRESS"
    const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 300; const c = cv.getContext('2d');
    c.fillStyle = '#111214'; c.fillRect(0, 0, 1024, 300); c.strokeStyle = gold; c.lineWidth = 16; c.strokeRect(12, 12, 1000, 276);
    c.fillStyle = gold; c.font = '900 104px Archivo, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText('MONT RIPLEY EXPRESS', 512, 112);
    c.fillStyle = '#f4f6fb'; c.font = '700 48px Archivo, sans-serif';
    c.fillText('1.6 km · no lift ticket · no refunds', 512, 220);
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 1.35), new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide }));
    sign.position.copy(this.fork).addScaledVector(this.dir, -2.5).addScaledVector(this.side, 5.4).setY(roofY + 2.4);
    sign.lookAt(sign.position.clone().addScaledVector(this.dir, -1).addScaledVector(this.side, 0.6));
    const signPost = new GeoBuilder();
    for (const s of [-1.9, 1.9]) addBeam(signPost, sign.position.clone().addScaledVector(this.side, s).setY(roofY), sign.position.clone().addScaledVector(this.side, s).setY(roofY + 3.0), 0.1, '#6b6f76');
    b.append(signPost);
    // shuttle stop at the Ripley lodge
    const sp = this.shuttle;
    addBeam(b, sp.clone(), sp.clone().setY(sp.y + 2.8), 0.08, '#6b6f76');
    const cv2 = document.createElement('canvas'); cv2.width = 512; cv2.height = 512; const c2 = cv2.getContext('2d');
    c2.fillStyle = '#111214'; c2.fillRect(0, 0, 512, 512); c2.fillStyle = gold; c2.fillRect(0, 0, 512, 120);
    c2.fillStyle = '#111214'; c2.font = '900 76px Archivo, sans-serif'; c2.textAlign = 'center'; c2.textBaseline = 'middle'; c2.fillText('TECH SHUTTLE', 256, 62);
    c2.fillStyle = '#f4f6fb'; c2.font = '800 60px Archivo, sans-serif'; c2.fillText('Mont Ripley', 256, 210); c2.font = '600 44px Archivo, sans-serif';
    c2.fillText('→ Campus', 256, 300); c2.fillStyle = '#aab2c0'; c2.font = '500 34px Archivo, sans-serif'; c2.fillText('(it does not fling you)', 256, 400);
    const t2 = new THREE.CanvasTexture(cv2); t2.colorSpace = THREE.SRGBColorSpace;
    const s2 = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.9), new THREE.MeshBasicMaterial({ map: t2, side: THREE.DoubleSide }));
    // the sign hangs beside its pole (not through it), facing back towards campus
    const ry = Math.atan2(this.game.meem ? this.game.meem.door.x - sp.x : 1, this.game.meem ? this.game.meem.door.z - sp.z : 0);
    s2.rotation.y = ry;
    s2.position.set(sp.x + Math.cos(ry) * 0.62, sp.y + 2.4, sp.z - Math.sin(ry) * 0.62);

    const mesh = new THREE.Mesh(b.build(), g.material); mesh.castShadow = true; mesh.receiveShadow = true; mesh.matrixAutoUpdate = false;
    // the bands and the pouch move, so they get their own small meshes
    const bandMat = makePropMaterial({ snow: 0, color: '#2a1d14' });
    const bandGeo = new THREE.CylinderGeometry(0.09, 0.09, 1, 6, 1, true).translate(0, 0.5, 0);
    this.bands = [new THREE.Mesh(bandGeo, bandMat), new THREE.Mesh(bandGeo, bandMat)];
    this.pouch = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.7, 0.5), makePropMaterial({ snow: 0, color: '#5a3b26' }));
    this.group = new THREE.Group(); this.group.name = 'slingshot';
    this.group.add(mesh, sign, s2, ...this.bands, this.pouch);
    for (const m of [...this.bands, this.pouch]) m.castShadow = true;
    g.scene.add(this.group);
    this.setPouch(this.rest);
  }

  setPouch(p) {
    this.pouch.position.copy(p); this.pouch.rotation.y = Math.atan2(this.dir.x, this.dir.z);
    const up = new THREE.Vector3(0, 1, 0);
    this.tips.forEach((tip, i) => {
      const a = p.clone().addScaledVector(this.side, i === 0 ? 0.5 : -0.5);
      const v = tip.clone().sub(a), L = v.length();
      const band = this.bands[i];
      band.position.copy(a); band.scale.set(1, L, 1);
      band.quaternion.setFromUnitVectors(up, v.normalize());
    });
  }

  // Called from Game.updatePlay before the player update. Returns { prompt, flying }.
  update(dt, inp) {
    const g = this.game, P = g.player;
    const p = P.pos;
    if (this.state === 'idle') {
      let prompt = null;
      const nearPouch = Math.hypot(p.x - this.rest.x, p.z - this.rest.z) < 3.2 && Math.abs(p.y - this.fork.y) < 2;
      if (nearPouch) {
        prompt = IS_TOUCH ? 'Tap USE: Mont Ripley Express (1.6 km, one way)' : 'Press E: Mont Ripley Express (1.6 km, one way)';
        if (inp.was('KeyE')) this.load();
      }
      const nearShuttle = p.distanceTo(this.shuttle) < 4;
      if (nearShuttle) {
        prompt = IS_TOUCH ? 'Tap USE: Tech shuttle back to campus' : 'Press E: Tech shuttle back to campus';
        if (inp.was('KeyE') && g.meem) g.fadeTeleport(g.meem.door, Math.atan2(-g.meem.door.x, -g.meem.door.z), 'Back on campus', 'The shuttle driver did not ask questions.');
      }
      return { prompt, flying: false };
    }
    this.t += dt;
    if (this.state === 'pull') {
      const u = Math.min(1, this.t / PULL_T), e = 1 - (1 - u) * (1 - u);
      const at = this.rest.clone().addScaledVector(this.dir, -PULL * e);
      this.setPouch(at);
      P.pos.set(at.x, at.y - 0.95, at.z);
      P.camYaw += (this.yaw - P.camYaw) * Math.min(1, dt * 6);
      P.camPitch += (0.12 - P.camPitch) * Math.min(1, dt * 6);
      this.pose(0);
      if (u >= 1) this.launch();
      return { prompt: null, flying: true };
    }
    if (this.state === 'fly') {
      // the band snaps back to rest with an overshoot
      const k = Math.min(1, this.t / 0.6);
      const over = Math.sin(k * Math.PI * 3) * (1 - k) * 1.4;
      this.setPouch(this.rest.clone().addScaledVector(this.dir, over));
      const u = Math.min(1, this.t / FLIGHT_T);
      const a = this.start, b = this.landing;
      const x = a.x + (b.x - a.x) * u, z = a.z + (b.z - a.z) * u;
      const y = a.y + (b.y - a.y) * u + 4 * APEX * u * (1 - u);
      const gy = g.terrain.heightAt(x, z);
      P.pos.set(x, Math.max(y, gy + 0.5), z);
      if (this.t < 0.18) P.pos.lerpVectors(this.pulled, P.pos, THREE.MathUtils.smoothstep(this.t, 0, 0.18));
      this.apex = Math.max(this.apex, P.pos.y);
      // camera trails behind and looks slightly down at the hill as you come in
      P.camYaw += (this.yaw - P.camYaw) * Math.min(1, dt * 3);
      P.camPitch += ((u < 0.5 ? 0.3 : 0.5) - P.camPitch) * Math.min(1, dt * 1.5);
      P.camDist += (9 - P.camDist) * Math.min(1, dt * 2);
      P.speed = 14;
      this.pose(this.t);
      if (u > 0.5 && (y - gy < 7 || u >= 1)) this.release(dt);
      return { prompt: null, flying: true };
    }
    return { prompt: null, flying: false };
  }

  pose(t) {
    const P = this.game.player, c = P.char;
    c.root.position.copy(P.pos);
    c.root.rotation.set(0, this.yaw, 0);
    P.yaw = this.yaw;
    if (this.state === 'fly') {
      // superhero for the first half, then flailing
      const flail = THREE.MathUtils.smoothstep(t, FLIGHT_T * 0.45, FLIGHT_T * 0.6);
      c.root.rotation.x = -1.2 * (1 - flail) + Math.sin(t * 9) * 0.25 * flail;
      c.root.rotation.z = Math.sin(t * 6.5) * 0.35 * flail;
    }
    poseCharacter(c, t * 4, 0, { air: this.state === 'fly' });
  }

  load() {
    const g = this.game, P = g.player;
    this.state = 'pull'; this.t = 0;
    P.frozen = true; P.vel.set(0, 0, 0);
    g.sfx('stretch');
    g.hud.banner('Mont Ripley Express', 'Hold on to your hat.', 1600);
  }

  launch() {
    const g = this.game, P = g.player;
    this.state = 'fly'; this.t = 0; this.apex = P.pos.y;
    this.pulled = P.pos.clone();
    this.start = this.fork.clone().setY(this.fork.y + 3.6);
    g.sfx('twang'); g.sfx('wind');
    g.shake = 0.35;
    this.launchedAt = performance.now();
  }

  release() {
    const g = this.game, P = g.player, c = P.char;
    const flightT = this.t;
    this.state = 'idle'; this.t = 0;
    c.root.rotation.set(0, this.yaw, 0);
    P.frozen = false;
    // hand back to normal physics a few metres up, falling, so the regular big-landing path runs
    P.vel.set(this.dir.x * 5, -38, this.dir.z * 5);
    P.grounded = false;
    P.fallFrom = this.apex; P.airStart = this.launchedAt; P.lastGroundY = P.pos.y;
    g.slingLanding = { dist: Math.hypot(this.landing.x - this.start.x, this.landing.z - this.start.z), apex: this.apex, air: flightT + 0.3 };
    this.setPouch(this.rest);
  }
}

// A square beam from a to b.
function addBeam(b, a, c, r, color) {
  const v = c.clone().sub(a), L = v.length();
  const geo = new THREE.BoxGeometry(r * 2, L, r * 2).translate(0, L / 2, 0);
  const m = new THREE.Matrix4().compose(a, new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize()), new THREE.Vector3(1, 1, 1));
  b.geometry(geo, { color }, m);
}
