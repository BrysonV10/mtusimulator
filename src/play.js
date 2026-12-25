// The verbs: snowballs (and splats), students who throw back, snow statues, broomball rinks, the ME-EM elevator
// and jump, the Wildcat cutouts and the Marquette sign.
import * as THREE from 'three';
import { GeoBuilder, offsetRing } from './geom.js';
import { makeSignMaterial, mulberry } from './shading.js';
import { undm, pointIn, ringArea } from './data.js';
import { obb } from './ground.js';
import { LOOKS } from './character.js';

const tmp = [];
const G = 14;

// ------------------------------------------------------------------------------------------- snowballs
export class Snowballs {
  constructor(game) {
    this.game = game;
    this.max = 96;
    this.mesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.11, 1), game.propSnow, this.max);
    this.mesh.count = 0; this.mesh.frustumCulled = false; this.mesh.name = 'snowballs';
    this.balls = [];
    game.scene.add(this.mesh);
    // splats: flat discs on whatever was hit
    this.splatMax = 400; this.splatI = 0;
    const disc = new THREE.CircleGeometry(0.28, 9); disc.rotateX(-Math.PI / 2);
    const pos = disc.attributes.position;
    for (let i = 1; i < pos.count; i++) { const k = 0.7 + ((i * 7919) % 13) / 20; pos.setX(i, pos.getX(i) * k); pos.setZ(i, pos.getZ(i) * k); }
    this.splats = new THREE.InstancedMesh(disc, game.propSnow, this.splatMax);
    this.splats.count = 0; this.splats.frustumCulled = false; this.splats.name = 'splats';
    game.scene.add(this.splats);
    this.m = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.v = new THREE.Vector3(); this.s = new THREE.Vector3();
  }
  throw(from, dir, speed, owner) {
    if (this.balls.length >= this.max) this.balls.shift();
    this.balls.push({ p: from.clone(), v: dir.clone().multiplyScalar(speed), owner, age: 0 });
  }
  splat(p, n, size = 1) {
    this.q.setFromUnitVectors(new THREE.Vector3(0, 1, 0), n);
    this.m.compose(this.v.copy(p).addScaledVector(n, 0.03), this.q, this.s.set(size, 1, size));
    this.splats.setMatrixAt(this.splatI, this.m);
    this.splatI = (this.splatI + 1) % this.splatMax;
    this.splats.count = Math.min(this.splatMax, Math.max(this.splats.count, this.splatI));
    this.splats.instanceMatrix.needsUpdate = true;
  }
  update(dt) {
    const g = this.game;
    const up = new THREE.Vector3(0, 1, 0);
    for (let i = this.balls.length - 1; i >= 0; i--) {
      const b = this.balls[i];
      b.age += dt;
      b.v.y -= G * dt;
      const steps = 3;
      let dead = false;
      for (let s = 0; s < steps && !dead; s++) {
        b.p.addScaledVector(b.v, dt / steps);
        // targets
        const hit = g.hitTest(b.p, b.owner);
        if (hit) { hit.onHit(b); this.splat(b.p, hit.normal || up, 0.6); dead = true; break; }
        // ground and banks
        const gy = g.terrain.heightAt(b.p.x, b.p.z) + g.banks.snowAt(b.p.x, b.p.z);
        if (b.p.y <= gy) { b.p.y = gy; this.splat(b.p, g.terrain.normalAt(b.p.x, b.p.z), 1); dead = true; g.sfx('thud', b.p); break; }
        // buildings
        for (const c of g.buildings.near(b.p.x, b.p.z, tmp)) {
          if (b.p.y < c.top && b.p.y > c.bottom && b.p.x > c.minx && b.p.x < c.maxx && b.p.z > c.minz && b.p.z < c.maxz && pointIn(c.ring, b.p.x, b.p.z)) {
            const n = wallNormal(c, b.p, b.v);
            if (b.p.y > c.top - 0.35) { b.p.y = c.top; this.splat(b.p, up, 1); }
            else { b.p.x += n.x * 0.12; b.p.z += n.z * 0.12; this.splat(b.p, n, 0.9); }
            dead = true; g.sfx('thud', b.p); break;
          }
        }
      }
      if (dead || b.age > 6) this.balls.splice(i, 1);
    }
    this.mesh.count = this.balls.length;
    this.balls.forEach((b, i) => { this.m.makeTranslation(b.p.x, b.p.y, b.p.z); this.mesh.setMatrixAt(i, this.m); });
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}

function wallNormal(c, p, v) {
  let best = 1e9, n = new THREE.Vector3(-v.x, 0, -v.z).normalize();
  const R = c.ring;
  for (let i = 0, j = R.length - 1; i < R.length; j = i++) {
    const ax = R[j][0], az = R[j][1], dx = R[i][0] - ax, dz = R[i][1] - az;
    const L2 = dx * dx + dz * dz || 1e-9;
    const t = Math.max(0, Math.min(1, ((p.x - ax) * dx + (p.z - az) * dz) / L2));
    const d = Math.hypot(p.x - ax - dx * t, p.z - az - dz * t);
    if (d < best) {
      best = d; const L = Math.sqrt(L2);
      n.set(dz / L, 0, -dx / L);
      if (n.x * v.x + n.z * v.z > 0) n.negate();
    }
  }
  return n;
}

// ------------------------------------------------------------------------------------------- students
function studentGeometry(rnd) {
  const g = new GeoBuilder();
  const pick = (k) => LOOKS[k][Math.floor(rnd() * LOOKS[k].length)];
  const parka = pick('parka'), skin = pick('skin'), hat = pick('hat'), pants = pick('pants'), scarf = pick('scarf');
  const o = { noSnow: true };
  g.cylinder({ x: -0.12, r: 0.1, rTop: 0.11, h: 0.86, seg: 6, color: pants, ...o });
  g.cylinder({ x: 0.12, r: 0.1, rTop: 0.11, h: 0.86, seg: 6, color: pants, ...o });
  g.box({ x: -0.12, z: -0.04, y: 0, w: 0.17, h: 0.16, d: 0.3, color: '#3b2a20', ...o });
  g.box({ x: 0.12, z: -0.04, y: 0, w: 0.17, h: 0.16, d: 0.3, color: '#3b2a20', ...o });
  g.cylinder({ y: 0.8, r: 0.27, rTop: 0.23, h: 0.62, seg: 9, color: parka, ...o });
  g.cylinder({ x: -0.3, y: 0.78, r: 0.08, rTop: 0.09, h: 0.55, seg: 6, color: parka, ...o });
  g.cylinder({ x: 0.3, y: 0.78, r: 0.08, rTop: 0.09, h: 0.55, seg: 6, color: parka, ...o });
  g.cylinder({ y: 1.38, r: 0.17, rTop: 0.14, h: 0.13, seg: 8, color: scarf, ...o });
  g.geometry(new THREE.IcosahedronGeometry(0.15, 1), { color: skin, ...o }, new THREE.Matrix4().makeTranslation(0, 1.58, 0));
  g.cylinder({ y: 1.6, r: 0.16, rTop: 0.11, h: 0.17, seg: 8, color: hat, ...o });
  g.geometry(new THREE.IcosahedronGeometry(0.06, 0), { color: '#f2f2f2', ...o }, new THREE.Matrix4().makeTranslation(0, 1.8, 0));
  return g.build();
}

const SHOUTS = ['HEY!', 'oh it is ON', 'my laptop!!', 'not cool, Husky', 'GO TECH!', 'ow', 'you\'re going down', 'I have a midterm!', 'that was ice', 'ok ok truce'];

export class Students {
  constructor(game, count = 34) {
    this.game = game;
    const rnd = mulberry(77);
    const walks = game.world.roads.filter(r => r.k === 'walk').map(r => undm(r.p)).filter(p => {
      const [x, z] = p[0];
      return Math.abs(x) < 700 && z > -400 && z < 800;
    });
    this.list = [];
    for (let i = 0; i < count; i++) {
      const path = walks[Math.floor(rnd() * walks.length)];
      const mesh = new THREE.Mesh(studentGeometry(rnd), game.material);
      mesh.castShadow = true; mesh.name = 'student';
      game.scene.add(mesh);
      const s = { mesh, path, seg: 0, t: rnd(), dir: 1, speed: 1.0 + rnd() * 0.6, pos: new THREE.Vector3(), yaw: 0, angry: 0, cool: 1 + rnd() * 3, bubble: null, hitT: 0, wob: rnd() * 10 };
      this.list.push(s);
    }
  }
  update(dt, player) {
    const g = this.game;
    for (const s of this.list) {
      const P = s.pos;
      if (s.hitT > 0) s.hitT -= dt;
      const toP = player.pos.clone().sub(P); const dP = toP.length();
      if (s.angry > 0 && dP < 30) {
        // face and pelt the player
        s.angry -= dt; s.yaw = Math.atan2(-toP.x, -toP.z);
        s.cool -= dt;
        if (s.cool <= 0 && dP > 2) {
          s.cool = 1.3 + Math.random() * 1.4;
          const from = P.clone().add(new THREE.Vector3(0, 1.6, 0));
          const target = player.pos.clone().add(new THREE.Vector3(0, 1.1, 0)).addScaledVector(player.vel, dP / 18);
          const v = ballistic(from, target, 17 + Math.random() * 3);
          v.x += (Math.random() - 0.5) * 1.2; v.y += (Math.random() - 0.5) * 0.8; v.z += (Math.random() - 0.5) * 1.2;
          g.snowballs.throw(from, v.clone().normalize(), v.length(), s);
        }
      } else {
        s.angry = 0;
        // walk along the path, back and forth
        const p = s.path; let a = p[s.seg], b = p[s.seg + 1];
        if (!b) { s.dir *= -1; s.seg = Math.max(0, p.length - 2); a = p[s.seg]; b = p[s.seg + 1]; }
        const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
        s.t += s.dir * s.speed * dt / L;
        if (s.t > 1) { s.seg++; s.t = 0; if (s.seg >= p.length - 1) { s.seg = p.length - 2; s.t = 1; s.dir = -1; } }
        if (s.t < 0) { s.seg--; s.t = 1; if (s.seg < 0) { s.seg = 0; s.t = 0; s.dir = 1; } }
        a = p[s.seg]; b = p[s.seg + 1];
        const x = a[0] + (b[0] - a[0]) * s.t, z = a[1] + (b[1] - a[1]) * s.t;
        const tx = (b[0] - a[0]) * s.dir, tz = (b[1] - a[1]) * s.dir;
        s.yaw = Math.atan2(-tx, -tz);
        // keep to the right of the path centre
        const nx = -tz / L, nz = tx / L;
        P.set(x + nx * 0.6, 0, z + nz * 0.6);
      }
      P.y = g.terrain.heightAt(P.x, P.z) + g.banks.snowAt(P.x, P.z) * 0;
      s.wob += dt * s.speed * 5;
      const m = s.mesh;
      m.position.copy(P);
      m.position.y += Math.abs(Math.sin(s.wob)) * 0.05;
      m.rotation.set(s.hitT > 0 ? -0.3 : 0, s.yaw, Math.sin(s.wob) * 0.07);
      m.visible = dP < 400;
    }
  }
  hitTest(p, owner) {
    for (const s of this.list) {
      if (s === owner) continue;
      const dx = p.x - s.pos.x, dz = p.z - s.pos.z, dy = p.y - s.pos.y;
      if (dy > 0 && dy < 1.85 && dx * dx + dz * dz < 0.36 * 0.36) {
        return { normal: new THREE.Vector3(dx, 0.2, dz).normalize(), onHit: (b) => {
          s.hitT = 0.4;
          if (b.owner === 'player') { s.angry = 9; s.cool = 0.6 + Math.random() * 0.5; this.game.say(s, SHOUTS[Math.floor(Math.random() * SHOUTS.length)]); this.game.score('student'); }
          this.game.sfx('hit', s.pos);
        } };
      }
    }
    return null;
  }
}

// Initial velocity to hit target from 'from' at roughly speed v (low arc).
export function ballistic(from, to, v) {
  const d = to.clone().sub(from); const h = Math.hypot(d.x, d.z); const y = d.y;
  const v2 = v * v, gg = G;
  const disc = v2 * v2 - gg * (gg * h * h + 2 * y * v2);
  let ang = disc > 0 ? Math.atan((v2 - Math.sqrt(disc)) / (gg * h)) : Math.PI / 4;
  const dir = new THREE.Vector3(d.x / h * Math.cos(ang), Math.sin(ang), d.z / h * Math.cos(ang));
  return dir.multiplyScalar(v);
}

// ------------------------------------------------------------------------------------------- statues
export const PIECES = [
  { id: 'big', label: 'Big ball', r: 0.55 },
  { id: 'mid', label: 'Middle ball', r: 0.4 },
  { id: 'small', label: 'Head', r: 0.28 },
  { id: 'block', label: 'Snow block', r: 0.35 },
  { id: 'carrot', label: 'Carrot', r: 0.05 },
  { id: 'coal', label: 'Coal', r: 0.04 },
  { id: 'stick', label: 'Stick arm', r: 0.04 },
  { id: 'ear', label: 'Husky ear', r: 0.12 },
];

function pieceGeometry(id) {
  const g = new GeoBuilder();
  const snow = { color: '#f4f7fc' };
  if (id === 'big' || id === 'mid' || id === 'small') {
    const r = PIECES.find(p => p.id === id).r;
    g.geometry(new THREE.IcosahedronGeometry(r, 2), snow);
  } else if (id === 'block') {
    g.box({ x: 0, y: -0.25, z: 0, w: 0.7, h: 0.5, d: 0.45, ...snow });
  } else if (id === 'carrot') {
    const c = new THREE.ConeGeometry(0.045, 0.28, 6); c.rotateX(-Math.PI / 2); c.translate(0, 0, -0.12);
    g.geometry(c, { color: '#e8792b', noSnow: true });
  } else if (id === 'coal') {
    g.geometry(new THREE.IcosahedronGeometry(0.045, 0), { color: '#1b1b1d', noSnow: true });
  } else if (id === 'stick') {
    const c = new THREE.CylinderGeometry(0.018, 0.026, 0.75, 4); c.rotateZ(Math.PI / 2.6); c.translate(0.3, 0.12, 0);
    g.geometry(c, { color: '#5a4334', noSnow: true });
    const f = new THREE.CylinderGeometry(0.01, 0.015, 0.2, 3); f.rotateZ(Math.PI / 5); f.translate(0.55, 0.32, 0);
    g.geometry(f, { color: '#5a4334', noSnow: true });
  } else if (id === 'ear') {
    const c = new THREE.ConeGeometry(0.1, 0.24, 4); c.translate(0, 0.12, 0);
    g.geometry(c, { color: '#f4f7fc' });
  }
  return g.build();
}

export class Statues {
  constructor(game) {
    this.game = game; this.pieces = []; this.sel = 0; this.active = false;
    this.geos = Object.fromEntries(PIECES.map(p => [p.id, pieceGeometry(p.id)]));
    this.ghost = new THREE.Mesh(this.geos.big, new THREE.MeshBasicMaterial({ color: 0xffcd00, transparent: true, opacity: 0.45, depthWrite: false }));
    this.ghost.visible = false; game.scene.add(this.ghost);
    this.target = null;
    try { for (const s of JSON.parse(localStorage.getItem('snowbound.statues') || '[]')) this.add(s.t, new THREE.Vector3(s.x, s.y, s.z), s.ry, false); } catch { /* fresh */ }
  }
  save() {
    try { localStorage.setItem('snowbound.statues', JSON.stringify(this.pieces.map(p => ({ t: p.t, x: +p.mesh.position.x.toFixed(2), y: +p.mesh.position.y.toFixed(2), z: +p.mesh.position.z.toFixed(2), ry: +p.mesh.rotation.y.toFixed(2) })))); } catch { /* storage off */ }
  }
  add(t, pos, ry, save = true) {
    const mesh = new THREE.Mesh(this.geos[t], this.game.material);
    mesh.position.copy(pos); mesh.rotation.y = ry; mesh.castShadow = true; mesh.receiveShadow = true; mesh.name = 'statue';
    this.game.scene.add(mesh);
    const def = PIECES.find(p => p.id === t);
    this.pieces.push({ t, mesh, r: def.r });
    if (this.pieces.length > 300) { const old = this.pieces.shift(); this.game.scene.remove(old.mesh); }
    if (save) this.save();
  }
  undo() { const p = this.pieces.pop(); if (p) { this.game.scene.remove(p.mesh); this.save(); } }
  clearAll() { for (const p of this.pieces) this.game.scene.remove(p.mesh); this.pieces = []; this.save(); }

  // March the camera ray to find where a piece would go.
  aim(camera) {
    const g = this.game;
    const o = camera.position.clone(), d = new THREE.Vector3(); camera.getWorldDirection(d);
    const pl = g.player.pos;
    for (let s = 0; s < 14; s += 0.08) {
      const p = o.clone().addScaledVector(d, s);
      if (p.distanceTo(pl) > 7) continue;
      for (const q of this.pieces) {
        const c = q.mesh.position;
        const rr = q.t === 'block' ? 0.4 : q.r;
        const cc = q.t === 'block' ? c.clone().setY(c.y - 0.25) : c;
        if (p.distanceTo(cc) < rr) return { p, n: p.clone().sub(cc).normalize(), on: q };
      }
      const gy = g.terrain.heightAt(p.x, p.z) + g.banks.snowAt(p.x, p.z);
      if (p.y <= gy) return { p: p.setY(gy), n: new THREE.Vector3(0, 1, 0), on: null };
      const roof = g.player.groundAt(p.x, p.z, p.y, 0.2);
      if (p.y <= roof) return { p: p.setY(roof), n: new THREE.Vector3(0, 1, 0), on: null };
    }
    return null;
  }
  update(camera, input, enabled) {
    this.active = enabled;
    this.ghost.visible = false;
    if (!enabled) return;
    if (input.wheel) this.sel = (this.sel + input.wheel + PIECES.length) % PIECES.length;
    for (let i = 0; i < PIECES.length; i++) if (input.was('Digit' + (i + 1))) this.sel = i;
    const def = PIECES[this.sel];
    const hit = this.aim(camera);
    if (!hit) return;
    const pos = hit.p.clone();
    const ry = this.game.player.camYaw;
    if (def.r > 0.2) {
      if (hit.on) {
        // stack along the surface normal, nested a little
        pos.copy(hit.on.mesh.position).addScaledVector(hit.n, (hit.on.t === 'block' ? 0.25 : hit.on.r) + def.r * 0.82);
        if (hit.on.t === 'block') pos.y = hit.on.mesh.position.y + def.r * 0.9;
      } else pos.y += def.id === 'block' ? 0.5 : def.r * 0.8;
    } else {
      // decorations sit in the surface
      pos.addScaledVector(hit.n, def.id === 'coal' ? 0.0 : 0.02);
    }
    this.ghost.geometry = this.geos[def.id];
    this.ghost.position.copy(pos);
    this.ghost.rotation.set(0, ry, 0);
    if (def.id === 'carrot' || def.id === 'stick' || def.id === 'ear') {
      // point along the surface normal
      const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, def.id === 'carrot' ? -1 : 0).add(new THREE.Vector3(def.id === 'stick' ? 1 : 0, def.id === 'ear' ? 1 : 0, 0)).normalize(), hit.n);
      this.ghost.quaternion.copy(q);
    }
    this.ghost.visible = true;
    if (input.was('Mouse0') || input.was('Place')) {
      this.add(def.id, pos, 0, false);
      this.pieces[this.pieces.length - 1].mesh.quaternion.copy(this.ghost.quaternion);
      this.save(); this.game.sfx('pack', pos);
    }
    if (input.was('KeyZ') || input.was('Backspace')) this.undo();
  }
  // statues as support for the player and targets for snowballs
  supportAt(x, z, maxY) {
    let best = null;
    for (const q of this.pieces) {
      if (q.r < 0.2) continue;
      const c = q.mesh.position, dx = x - c.x, dz = z - c.z;
      const rr = q.t === 'block' ? 0.38 : q.r;
      const d2 = dx * dx + dz * dz;
      if (d2 < rr * rr) {
        const top = q.t === 'block' ? c.y : c.y + Math.sqrt(rr * rr - d2);
        if (top <= maxY && (best === null || top > best)) best = top;
      }
    }
    return best;
  }
  hitTest(p) {
    for (const q of this.pieces) {
      if (q.r < 0.2) continue;
      if (p.distanceTo(q.mesh.position) < q.r + 0.08) return { normal: p.clone().sub(q.mesh.position).normalize(), onHit: () => this.game.sfx('thud', p) };
    }
    return null;
  }
}

// ------------------------------------------------------------------------------------------- canvas text helper
export function textTexture(w, h, draw) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const c = cv.getContext('2d'); draw(c, w, h);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

// ------------------------------------------------------------------------------------------- Wildcats + Marquette sign
export class Wildcats {
  constructor(game, count = 12) {
    this.game = game; this.list = [];
    const tex = textTexture(512, 640, (c, w, h) => {
      c.clearRect(0, 0, w, h);
      // cartoon cat head on a body-shaped board; generic, no real logos
      c.fillStyle = '#f2c230';
      const head = () => {
        c.beginPath();
        c.moveTo(70, 300); c.lineTo(95, 70); c.lineTo(190, 170); c.quadraticCurveTo(256, 140, 322, 170);
        c.lineTo(417, 70); c.lineTo(442, 300); c.quadraticCurveTo(452, 470, 256, 500); c.quadraticCurveTo(60, 470, 70, 300); c.closePath();
      };
      c.save(); c.translate(0, 0); head(); c.lineWidth = 34; c.strokeStyle = '#f2c230'; c.stroke(); c.fillStyle = '#0b6b3a'; c.fill(); c.restore();
      // angry eyes
      c.fillStyle = '#f2c230';
      c.beginPath(); c.moveTo(150, 300); c.lineTo(235, 330); c.lineTo(160, 350); c.closePath(); c.fill();
      c.beginPath(); c.moveTo(362, 300); c.lineTo(277, 330); c.lineTo(352, 350); c.closePath(); c.fill();
      c.beginPath(); c.moveTo(230, 395); c.lineTo(282, 395); c.lineTo(256, 425); c.closePath(); c.fill();
      c.strokeStyle = '#f2c230'; c.lineWidth = 6;
      for (const s of [-1, 1]) for (const k of [0, 1, 2]) { c.beginPath(); c.moveTo(256 + s * 70, 420 + k * 14); c.lineTo(256 + s * 190, 400 + k * 30); c.stroke(); }
      // banner
      c.fillStyle = '#0b6b3a'; c.fillRect(40, 520, 432, 100);
      c.strokeStyle = '#f2c230'; c.lineWidth = 8; c.strokeRect(40, 520, 432, 100);
      c.fillStyle = '#f2c230'; c.font = '900 64px Archivo, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText("GO 'CATS", 256, 572);
    });
    const mat = makeSignMaterial(tex);
    const geo = new THREE.PlaneGeometry(1.3, 1.625); geo.translate(0, 0.81 + 0.35, 0);
    const stake = new GeoBuilder(); stake.box({ x: 0, y: -0.3, z: 0.03, w: 0.07, h: 0.7, d: 0.05, color: '#7a5c42', noSnow: true });
    const stakeGeo = stake.build();
    // place on open snow near walks, spread out
    const rnd = mulberry(2024);
    const walks = game.world.roads.filter(r => r.k === 'walk').map(r => undm(r.p));
    let tries = 0;
    while (this.list.length < count && tries++ < 4000) {
      const w = walks[Math.floor(rnd() * walks.length)], k = Math.floor(rnd() * w.length);
      const [x0, z0] = w[k]; const a = rnd() * Math.PI * 2, d = 4 + rnd() * 5;
      const x = x0 + Math.cos(a) * d, z = z0 + Math.sin(a) * d;
      if (Math.abs(x) > 650 || z < -380 || z > 760) continue;
      if (game.isOnPath(x, z) || game.blockedAt(x, z)) continue;
      if (this.list.some(o => Math.hypot(o.x - x, o.z - z) < 90)) continue;
      const grp = new THREE.Group();
      const board = new THREE.Mesh(geo, mat); board.castShadow = true;
      const st = new THREE.Mesh(stakeGeo, game.material);
      const pivot = new THREE.Group(); pivot.add(board); pivot.add(st);
      grp.add(pivot);
      const y = game.terrain.heightAt(x, z) + game.banks.snowAt(x, z) - 0.25;
      grp.position.set(x, y, z);
      grp.rotation.y = Math.atan2(x0 - x, z0 - z) + Math.PI;   // face the walk
      grp.name = 'wildcat';
      game.scene.add(grp);
      this.list.push({ x, z, y, grp, pivot, down: false, fall: 0, yaw: grp.rotation.y });
    }
    this.count = this.list.length;
    // the Marquette sign on US-41, east end of campus
    this.addMarquetteSign();
  }
  get downCount() { return this.list.filter(w => w.down).length; }
  update(dt) {
    for (const w of this.list) {
      if (w.down && w.fall < 1) { w.fall = Math.min(1, w.fall + dt * 3); w.pivot.rotation.x = -Math.PI / 2 * (1 - Math.pow(1 - w.fall, 3)) * 0.97; }
    }
  }
  hitTest(p) {
    for (const w of this.list) {
      if (w.down) continue;
      const dx = p.x - w.x, dz = p.z - w.z, dy = p.y - w.y;
      if (dy > 0.3 && dy < 2.1 && dx * dx + dz * dz < 0.75 * 0.75) {
        const fw = new THREE.Vector3(Math.sin(w.yaw), 0, Math.cos(w.yaw));
        if (Math.abs(dx * fw.x + dz * fw.z) < 0.25) return { normal: fw.clone().multiplyScalar(Math.sign(dx * fw.x + dz * fw.z) || 1), onHit: (b) => {
          if (b.owner !== 'player') return;
          w.down = true; this.game.sfx('knock', p); this.game.onWildcat(this.downCount, this.count);
        } };
      }
    }
    return null;
  }
  addMarquetteSign() {
    const g = this.game;
    // Townsend Dr / US-41 near the east end, off the shoulder
    const road = g.world.roads.filter(r => r.hw === 'trunk').map(r => undm(r.p)).flat().filter(([x, z]) => x > 650 && x < 950).sort((a, b) => b[0] - a[0])[0];
    let x = 880, z = 120;
    if (road) { x = road[0] - 7.7; z = road[1] + 6.4; }   // right shoulder heading east, 10 m off the centreline
    const tex = textTexture(1024, 700, (c, w, h) => {
      c.fillStyle = '#0d6a3d'; roundRect(c, 10, 10, w - 20, 430, 34); c.fill();
      c.strokeStyle = '#ffffff'; c.lineWidth = 12; roundRect(c, 30, 30, w - 60, 390, 24); c.stroke();
      c.fillStyle = '#ffffff'; c.font = '700 120px Archivo, sans-serif'; c.textBaseline = 'middle';
      c.fillText('Marquette', 80, 160); c.textAlign = 'right'; c.fillText('101', w - 80, 160);
      c.font = '600 54px Archivo, sans-serif'; c.textAlign = 'left';
      c.fillText('Northern Michigan Univ.', 80, 300); c.textAlign = 'right'; c.fillText('→', w - 80, 300);
      c.fillStyle = '#f4f1e6'; roundRect(c, 70, 470, w - 140, 210, 18); c.fill();
      c.fillStyle = '#1b1b1d'; c.textAlign = 'center'; c.font = '800 50px Archivo, sans-serif';
      c.fillText('NO SNOW DAYS THERE EITHER,', w / 2, 535);
      c.fillText('JUST WORSE ENGINEERS', w / 2, 610);
    });
    const plane = new THREE.PlaneGeometry(4.2, 2.87); plane.translate(0, 2.6 + 1.43, 0);
    const sign = new THREE.Mesh(plane, makeSignMaterial(tex, { emissive: 0.15 }));
    const posts = new GeoBuilder();
    posts.box({ x: -1.5, y: 0, z: -0.12, w: 0.12, h: 5.5, d: 0.12, color: '#8a8d92' });
    posts.box({ x: 1.5, y: 0, z: -0.12, w: 0.12, h: 5.5, d: 0.12, color: '#8a8d92' });
    posts.box({ x: 0, y: 2.6, z: -0.04, w: 4.2, h: 2.86, d: 0.05, color: '#8a8d92', noSnow: true });   // plain back
    const grp = new THREE.Group(); grp.add(sign); grp.add(new THREE.Mesh(posts.build(), g.material));
    grp.position.set(x, g.terrain.heightAt(x, z) - 0.3, z);
    grp.rotation.y = Math.atan2(-0.64, -0.77);   // readable for people heading east
    grp.traverse(m => { if (m.isMesh) m.castShadow = true; });
    grp.name = 'marquette-sign';
    g.scene.add(grp);
    this.signPos = new THREE.Vector3(x, 0, z);
  }
}

export function roundRect(c, x, y, w, h, r) {
  c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}

// ------------------------------------------------------------------------------------------- broomball rinks
export function buildRinks(game) {
  const gb = new GeoBuilder();
  const rinks = game.world.areas.filter(a => a.k === 'rink').map(a => ({ ...a, ring: undm(a.r) }));
  const lamps = [];
  for (const r of rinks) {
    const T = game.terrain;
    const ring = r.ring;
    const y = Math.max(...ring.map(([x, z]) => T.heightAt(x, z)));
    r.y = y;
    // boards: white, kick plate in rink colour
    const kick = r.n?.startsWith('Gold') ? '#ffcd00' : r.n?.startsWith('Silver') ? '#b9bec5' : '#141416';
    const outer = offsetRing(ring, 0.12);
    const ys = ring.map(([x, z]) => T.heightAt(x, z) - 0.3);
    gb.walls(ring, ys, y + 0.25, { color: kick, inward: true, noSnow: true });
    gb.walls(ring, y + 0.25, y + 1.1, { color: '#eef1f4', inward: true });
    gb.walls(outer, ys, y + 1.1, { color: '#e8ebef' });
    // cap the top rail
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i], b = ring[(i + 1) % ring.length], c = outer[(i + 1) % ring.length], d = outer[i];
      gb.quad([a[0], y + 1.1, a[1]], [d[0], y + 1.1, d[1]], [c[0], y + 1.1, c[1]], [b[0], y + 1.1, b[1]], { color: '#d33b2f' });
    }
    // light poles at the OBB corners
    const o = obb(ring);
    for (const su of [-1, 1]) for (const sv of [-1, 1]) {
      const x = o.c[0] + o.u[0] * (o.hu + 2.2) * su + o.v[0] * (o.hv + 2.2) * sv, z = o.c[1] + o.u[1] * (o.hu + 2.2) * su + o.v[1] * (o.hv + 2.2) * sv;
      const gy = T.heightAt(x, z);
      gb.cylinder({ x, z, y: gy - 0.3, r: 0.12, rTop: 0.09, h: 9.5, seg: 6, color: '#6d7177' });
      gb.box({ x, z, y: gy + 9.1, w: 1.0, h: 0.35, d: 0.6, color: '#fff3d6', emit: 1, noSnow: true });
      lamps.push([x, gy + 9, z]);
    }
    // the ice surface itself: a flat sheet so the rink reads as flooded
    gb.cap(ring, y + 0.02, { color: '#c9dce8', noSnow: true });
  }
  const mesh = new THREE.Mesh(gb.build(), game.material);
  mesh.castShadow = true; mesh.receiveShadow = true; mesh.name = 'rinks';
  game.scene.add(mesh);
  // collision: boards are a thin ring the player cannot pass but can see over; ice is support
  for (const r of rinks) game.rinks.push(r);
  return { rinks, lamps };
}

// ------------------------------------------------------------------------------------------- street lamps along main walks
export function buildLamps(game) {
  const gb = new GeoBuilder();
  const rnd = mulberry(8);
  const walks = game.world.roads.filter(r => (r.k === 'walk' && r.w >= 2.5) || r.hw === 'pedestrian').map(r => undm(r.p));
  const placed = [];
  for (const w of walks) {
    let acc = 14 + rnd() * 10;
    for (let i = 1; i < w.length; i++) {
      const [ax, az] = w[i - 1], [bx, bz] = w[i];
      const L = Math.hypot(bx - ax, bz - az); if (L < 0.1) continue;
      while (acc < L) {
        const t = acc / L, nx = -(bz - az) / L, nz = (bx - ax) / L;
        const x = ax + (bx - ax) * t + nx * 2.0, z = az + (bz - az) * t + nz * 2.0;
        acc += 28 + rnd() * 6;
        if (Math.abs(x) > 1000 || z < -600 || z > 1100) continue;
        if (game.blockedAt(x, z) || placed.some(p => Math.hypot(p[0] - x, p[1] - z) < 16)) continue;
        placed.push([x, z]);
        const y = game.terrain.heightAt(x, z) - 0.2;
        gb.cylinder({ x, z, y, r: 0.07, rTop: 0.05, h: 4.2, seg: 5, color: '#1d1f22', noSnow: true });
        gb.cylinder({ x, z, y: y + 4.1, r: 0.22, rTop: 0.1, h: 0.4, seg: 6, color: '#1d1f22' });
        gb.cylinder({ x, z, y: y + 3.85, r: 0.18, rTop: 0.22, h: 0.26, seg: 6, color: '#ffd9a0', emit: 1, noSnow: true });
      }
      acc -= L;
    }
  }
  const mesh = new THREE.Mesh(gb.build(), game.material);
  mesh.castShadow = false; mesh.name = 'lamps';
  game.scene.add(mesh);
  return placed;
}

export { ringArea };
