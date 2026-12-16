// Skiing on Mont Ripley. Click in with E (or K) anywhere on the hill; A/D carve, W tucks, S snowplows, Space hops.
// Gravity pulls you down the fall line of the real terrain, the edges grip so you go where the skis point, and you
// leave the ground wherever it falls away faster than you do. Trees and lift towers end runs. The lifts take you up.
import * as THREE from 'three';
import { makePropMaterial } from './shading.js';
import { poseCharacter } from './character.js';
import { DETAIL } from './terrain.js';

const IS_TOUCH = matchMedia('(pointer: coarse)').matches;
const G = 18;               // the game's gravity (snappier than 9.8, same as walking)
const SLOPE_G = 9.8;        // gravity along the slope: real, so speeds feel right
const MU = 0.05;            // ski-on-snow friction
const MAX_SPEED = 32;
const CELL = 8;
const CRASH_LINES = ['Yard sale!', 'Tree well. Classic.', 'That tree was there first.', 'The ski patrol saw that.', 'Somewhere, a Wildcat is laughing.'];

export class Skis {
  constructor(game) {
    this.game = game;
    const s = game.spots;
    this.area = DETAIL[0];
    // tree trunks, hashed
    this.grid = new Map();
    const t = s.ripleyTrees || [];
    for (let i = 0; i < t.length; i += 2) {
      const k = cellKey(t[i], t[i + 1]);
      let a = this.grid.get(k); if (!a) this.grid.set(k, a = []);
      a.push(t[i], t[i + 1]);
    }
    this.lifts = (s.ripleyLifts || []).map(l => {
      const T = game.terrain;
      const [bx, bz] = l.bottom, [tx, tz] = l.top;
      const d = Math.hypot(tx - bx, tz - bz), ux = (tx - bx) / d, uz = (tz - bz) / d;
      // board just beside the bottom terminal; get off a few metres past the top one, facing downhill
      const board = new THREE.Vector3(bx - ux * 6, 0, bz - uz * 6); board.y = T.heightAt(board.x, board.z);
      const off = new THREE.Vector3(tx + uz * 9 - ux * 4, 0, tz - ux * 9 - uz * 4); off.y = T.heightAt(off.x, off.z);
      return { ...l, board, off, downYaw: Math.atan2(ux, uz) };
    });
    this.on = false; this.heading = 0; this.vy = 0; this.air = 0; this.crashT = 0; this.steer = 0; this.top = 0;
    this.buildMesh();
  }

  buildMesh() {
    const c = this.game.player.char;
    const ski = makePropMaterial({ snow: 0, color: '#ffcd00' }), dark = makePropMaterial({ snow: 0, color: '#17181b' });
    const g = new THREE.Group(); g.name = 'skis';
    for (const sx of [-0.13, 0.13]) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.035, 1.75), ski); b.position.set(sx, 0.02, -0.12);
      const tip = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.03, 0.22), ski); tip.position.set(sx, 0.07, -1.05); tip.rotation.x = 0.5;
      const binding = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, 0.3), dark); binding.position.set(sx, 0.06, 0);
      g.add(b, tip, binding);
    }
    // poles ride in the hands
    this.poles = [];
    for (const arm of [c.armL, c.armR]) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.2, 4).translate(0, -0.6, 0), dark);
      p.position.set(0, -0.62, 0); p.rotation.x = 0.5;
      arm.add(p); p.visible = false; this.poles.push(p);
    }
    g.visible = false; c.root.add(g); this.mesh = g;
  }

  onHill(p) { const [x0, z0, x1, z1] = this.area; return p.x > x0 && p.x < x1 && p.z > z0 && p.z < z1; }

  setOn(on) {
    const g = this.game, P = g.player;
    this.on = on; this.mesh.visible = on; for (const p of this.poles) p.visible = on;
    const c = P.char; c.root.rotation.set(0, P.yaw, 0); c.body.rotation.z = 0;
    if (on) {
      this.heading = P.yaw; this.vy = 0; this.air = 0; this.crashT = 0; this.top = 0;
      const sp = Math.hypot(P.vel.x, P.vel.z); P.vel.set(-Math.sin(this.heading) * sp, 0, -Math.cos(this.heading) * sp);
      P.grounded = true;
      g.hud.toast(IS_TOUCH ? 'Skis on. Stick: steer · up: tuck · down: brake · USE: skis off' : 'Skis on. A/D carve · W tuck · S brake · Space hop · E skis off');
    } else {
      P.vel.multiplyScalar(0.2); P.lastGroundY = P.pos.y; P.speed = 0;
    }
    g.sfx('pack');
  }

  // Called from Game.updatePlay after the slingshot. Returns { prompt, active }.
  update(dt, inp) {
    const g = this.game, P = g.player, p = P.pos;
    const hill = this.onHill(p);
    if (!hill && this.on) this.setOn(false);
    // lifts: board from the bottom terminal, on skis or not
    let prompt = null;
    if (hill && P.grounded && this.crashT <= 0) {
      for (const l of this.lifts) {
        if (Math.hypot(p.x - l.board.x, p.z - l.board.z) < 7) {
          prompt = (IS_TOUCH ? 'Tap USE: ride the ' : 'Press E: ride the ') + l.name;
          if (inp.was('KeyE')) {
            const wasOn = this.on;
            g.fadeTeleport(l.off, l.downYaw + Math.PI, l.name, l.kind === 'tbar' ? 'You survived the T-Bar. Respect.' : 'Bar up. Point them downhill.');
            setTimeout(() => { if (wasOn) { this.heading = l.downYaw + Math.PI; P.vel.set(0, 0, 0); this.vy = 0; } }, 720);
            return { prompt: null, active: this.on };
          }
          break;
        }
      }
    }
    if (!this.on) {
      if (hill && !prompt && P.grounded) {
        prompt = IS_TOUCH ? 'Tap USE: click into skis' : 'Press E: click into skis';
        if (inp.was('KeyE') || inp.was('KeyK')) this.setOn(true);
      }
      return { prompt, active: false };
    }
    if ((inp.was('KeyK') || (inp.was('KeyE') && !prompt)) && P.grounded) { this.setOn(false); return { prompt: null, active: false }; }
    if (P.frozen) { this.pose(dt, 0, false, false); return { prompt: null, active: true }; }
    this.physics(dt, inp);
    return { prompt: prompt || (this.crashT > 0 ? null : `${Math.round(this.speedKmh || 0)} km/h`), active: true };
  }

  physics(dt, inp) {
    const g = this.game, P = g.player, p = P.pos, T = g.terrain;
    // look (Player.update is skipped while skiing)
    P.camYaw -= inp.dx * 0.0024; P.camPitch = THREE.MathUtils.clamp(P.camPitch + inp.dy * 0.0022, -0.9, 1.25);
    if (inp.wheel) P.camDist = THREE.MathUtils.clamp(P.camDist + inp.wheel * 0.6, 2.2, 12);

    if (this.crashT > 0) {
      this.crashT -= dt;
      P.vel.multiplyScalar(Math.max(0, 1 - 3 * dt));
      p.x += P.vel.x * dt; p.z += P.vel.z * dt; p.y = P.groundAt(p.x, p.z, p.y + 0.6);
      const c = P.char; c.root.position.copy(p); c.root.rotation.set(-1.45 * Math.min(1, (1.8 - this.crashT) * 4), this.heading, 0.4);
      poseCharacter(c, 0, 0, { air: true });
      if (this.crashT <= 0) { c.root.rotation.set(0, this.heading, 0); P.vel.set(0, 0, 0); }
      return;
    }

    // controls
    let steer = 0, tuck = false, brake = false;
    if (inp.down('KeyA') || inp.down('ArrowLeft')) steer -= 1;
    if (inp.down('KeyD') || inp.down('ArrowRight')) steer += 1;
    if (inp.down('KeyW') || inp.down('ArrowUp')) tuck = true;
    if (inp.down('KeyS') || inp.down('ArrowDown')) brake = true;
    if (inp.stick.active) { steer += inp.stick.x; if (inp.stick.y < -0.5) tuck = true; if (inp.stick.y > 0.5) brake = true; }
    steer = THREE.MathUtils.clamp(steer, -1, 1);
    this.steer += (steer - this.steer) * Math.min(1, dt * 8);

    const grounded = P.grounded;
    const v = P.vel;
    let speed = Math.hypot(v.x, v.z);
    // carve: turn faster when slow, a bit tighter when braking (skidding)
    const rate = (brake ? 2.4 : 1.9) / (1 + speed * 0.02);
    if (grounded) this.heading -= this.steer * rate * dt;
    else this.heading -= this.steer * 0.8 * dt;
    const fx = -Math.sin(this.heading), fz = -Math.cos(this.heading); // forward
    const rx = -fz, rz = fx;                                           // right

    if (grounded) {
      const n = T.normalAt(p.x, p.z, tmpN);
      v.x += SLOPE_G * n.x * dt; v.z += SLOPE_G * n.z * dt;
      let f = v.x * fx + v.z * fz, lat = v.x * rx + v.z * rz;
      // edges grip: sideways speed bleeds off; carving hands part of it back to the running speed
      // (energy-bounded: at most 85% of the shed sideways energy goes into running speed, never more)
      const lat2 = lat * Math.exp(-(brake ? 3.5 : 7.5) * dt);
      if (f > 0) f = Math.sqrt(f * f + (brake ? 0.3 : 0.85) * (lat * lat - lat2 * lat2));
      lat = lat2;
      // drag
      const air = (tuck ? 0.004 : 0.008) * f * Math.abs(f);
      const fric = MU * SLOPE_G + (brake ? 4.2 + 0.03 * f * f : 0);
      const dec = (air + Math.sign(f) * fric) * dt;
      f = Math.abs(dec) > Math.abs(f) ? 0 : f - dec;
      // skate on the flat
      if (tuck && f < 5.5) f += 2.6 * dt;
      f = THREE.MathUtils.clamp(f, -6, MAX_SPEED);
      v.x = fx * f + rx * lat; v.z = fz * f + rz * lat;
      if (inp.was('Space') || inp.was('Jump')) { this.vy = 5.2; P.grounded = false; this.air = 0; this.top = p.y; g.sfx('throw'); }
    } else {
      v.x *= 1 - 0.002 * dt; v.z *= 1 - 0.002 * dt;
    }
    speed = Math.hypot(v.x, v.z);

    // move and collide
    const ox = p.x, oz = p.z;
    p.x += v.x * dt; p.z += v.z * dt;
    const bx = p.x, bz = p.z;
    P.collide(p);
    const pushed = Math.hypot(p.x - bx, p.z - bz);
    if ((pushed > 0.02 && speed > 9) || this.hitTree(p.x, p.z, speed)) { this.crash(speed); return; }

    // ground: stick to it unless it falls away faster than a ballistic path would
    const gy = P.groundAt(p.x, p.z, Math.max(p.y, P.lastGroundY) + 0.4);
    if (P.grounded) {
      const ballistic = p.y + this.vy * dt - 0.5 * G * dt * dt;
      if (gy < ballistic - 0.06 && speed > 6) {
        P.grounded = false; this.air = 0; this.top = p.y;
        this.vy -= G * dt; p.y = ballistic;
      } else {
        this.vy = THREE.MathUtils.clamp((gy - p.y) / dt, -40, 40); p.y = gy;
        P.lastGroundY = gy;
      }
    } else {
      this.vy -= G * dt; p.y += this.vy * dt; this.air += dt; this.top = Math.max(this.top, p.y);
      if (p.y <= gy) {
        const hard = this.vy < -17;
        p.y = gy; P.grounded = true; P.lastGroundY = gy;
        const drop = this.top - gy;
        if (hard && drop > 6) { this.crash(speed, 'Landed it. Mostly on your face.'); return; }
        if (this.air > 0.7) { g.hud.toast(`${this.air.toFixed(1)} s of air · ${drop.toFixed(1)} m`); g.sfx('thud'); }
        this.vy = 0;
      }
    }

    P.speed = speed;
    this.speedKmh = speed * 3.6;
    // camera swings round behind the skis unless you're looking around
    let d = this.heading - P.camYaw; d = Math.atan2(Math.sin(d), Math.cos(d));
    if (Math.abs(inp.dx) < 0.5) P.camYaw += d * Math.min(1, dt * (speed > 3 ? 2.2 : 0.6));
    P.camPitch += ((tuck ? 0.16 : 0.22) - P.camPitch) * Math.min(1, dt * 0.8);
    this.pose(dt, speed, tuck, brake);
    if (brake && !this.braking && speed > 4) g.sfx('slide');
    this.braking = brake;
  }

  hitTree(x, z, speed) {
    const cx = Math.floor(x / CELL), cz = Math.floor(z / CELL);
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
      const a = this.grid.get((cx + i) * 100003 + (cz + j)); if (!a) continue;
      for (let k = 0; k < a.length; k += 2) {
        const d = Math.hypot(x - a[k], z - a[k + 1]);
        if (d < 0.75) {
          if (speed > 5) return true;
          // slow: just nudge out
          const P = this.game.player.pos; P.x = a[k] + (x - a[k]) / (d || 1) * 0.75; P.z = a[k + 1] + (z - a[k + 1]) / (d || 1) * 0.75;
        }
      }
    }
    return false;
  }

  crash(speed, line) {
    const g = this.game;
    this.crashT = 1.8; this.vy = 0;
    g.player.vel.multiplyScalar(-0.15);
    g.player.grounded = true;
    g.hud.banner(line || CRASH_LINES[(Math.random() * CRASH_LINES.length) | 0], `${Math.round(speed * 3.6)} km/h`, 2600);
    g.sfx('sploof'); g.shake = 0.4;
  }

  pose(dt, speed, tuck, brake) {
    const P = this.game.player, c = P.char;
    P.yaw = this.heading;
    c.root.position.copy(P.pos);
    c.root.rotation.set(0, this.heading, -this.steer * Math.min(0.35, speed * 0.02));
    poseCharacter(c, 0, 0, { air: !P.grounded && this.air > 0.25 });
    if (P.grounded || this.air <= 0.25) {
      const k = tuck ? 1 : 0.4;
      c.body.rotation.x = -0.55 * k; c.body.position.y = -0.18 * k; c.body.position.z = 0.1 * k;
      c.legL.rotation.x = c.legR.rotation.x = 0.45 * k;
      c.armL.rotation.x = c.armR.rotation.x = tuck ? -1.1 : -0.5;
      c.legL.rotation.z = brake ? 0.22 : 0; c.legR.rotation.z = brake ? -0.22 : 0;
    }
  }
}

const tmpN = new THREE.Vector3();
function cellKey(x, z) { return Math.floor(x / CELL) * 100003 + Math.floor(z / CELL); }
