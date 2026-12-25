// Input (keyboard/mouse with pointer lock, touch stick + drag-look), third-person movement and camera.
import * as THREE from 'three';
import { makeCharacter, poseCharacter } from './character.js';
import { pointIn } from './data.js';

export class Input {
  constructor(dom) {
    this.keys = new Set(); this.dx = 0; this.dy = 0; this.locked = false; this.enabled = false;
    this.pressed = new Set();   // edge-triggered this frame
    this.mouseDown = false; this.wheel = 0;
    this.stick = { x: 0, y: 0, active: false, run: false };
    this.sens = 1; this.invertY = false;
    this.touch = matchMedia('(pointer: coarse)').matches;
    addEventListener('keydown', e => {
      if (!this.enabled) return;
      if (e.code === 'Tab') e.preventDefault();
      if (!this.keys.has(e.code)) this.pressed.add(e.code);
      this.keys.add(e.code);
    });
    addEventListener('keyup', e => this.keys.delete(e.code));
    addEventListener('blur', () => this.keys.clear());
    dom.addEventListener('mousedown', e => {
      if (!this.enabled || this.touch) return;
      if (!this.locked) { dom.requestPointerLock?.(); return; }
      if (e.button === 0) { this.mouseDown = true; this.pressed.add('Mouse0'); }
      if (e.button === 2) this.pressed.add('Mouse2');
    });
    addEventListener('mouseup', e => { if (e.button === 0) this.mouseDown = false; });
    dom.addEventListener('contextmenu', e => e.preventDefault());
    addEventListener('wheel', e => { if (this.enabled) this.wheel += Math.sign(e.deltaY); }, { passive: true });
    document.addEventListener('pointerlockchange', () => { this.locked = document.pointerLockElement === dom; });
    addEventListener('mousemove', e => {
      if (!this.locked) return;
      this.dx += e.movementX * this.sens; this.dy += e.movementY * this.sens * (this.invertY ? -1 : 1);
    });
    // touch: left half stick, right half look
    const ids = { stick: null, look: null }; const st = { x0: 0, y0: 0, lx: 0, ly: 0 };
    this.stickEl = document.getElementById('stick'); this.knobEl = document.getElementById('knob');
    dom.addEventListener('pointerdown', e => {
      if (e.pointerType !== 'touch' || !this.enabled) return;
      dom.setPointerCapture(e.pointerId);
      if (e.clientX < innerWidth * 0.45 && ids.stick === null) {
        ids.stick = e.pointerId; st.x0 = e.clientX; st.y0 = e.clientY; this.stick.active = true;
        if (this.stickEl) { this.stickEl.style.display = 'block'; this.stickEl.style.left = e.clientX + 'px'; this.stickEl.style.top = e.clientY + 'px'; }
      } else if (ids.look === null) { ids.look = e.pointerId; st.lx = e.clientX; st.ly = e.clientY; }
    });
    dom.addEventListener('pointermove', e => {
      if (e.pointerId === ids.stick) {
        let x = (e.clientX - st.x0) / 55, y = (e.clientY - st.y0) / 55;
        const L = Math.hypot(x, y); this.stick.run = L > 1.25;
        if (L > 1) { x /= L; y /= L; }
        this.stick.x = x; this.stick.y = y;
        if (this.knobEl) this.knobEl.style.transform = `translate(${x * 40}px, ${y * 40}px)`;
      } else if (e.pointerId === ids.look) {
        this.dx += (e.clientX - st.lx) * 2.2 * this.sens; this.dy += (e.clientY - st.ly) * 2.2 * this.sens * (this.invertY ? -1 : 1);
        st.lx = e.clientX; st.ly = e.clientY;
      }
    });
    const end = e => {
      if (e.pointerId === ids.stick) { ids.stick = null; this.stick.x = this.stick.y = 0; this.stick.active = false; this.stick.run = false; if (this.stickEl) this.stickEl.style.display = 'none'; if (this.knobEl) this.knobEl.style.transform = ''; }
      if (e.pointerId === ids.look) ids.look = null;
    };
    dom.addEventListener('pointerup', end); dom.addEventListener('pointercancel', end);
  }
  press(code) { this.pressed.add(code); }
  hold(code, on) { if (on) { if (!this.keys.has(code)) this.pressed.add(code); this.keys.add(code); } else this.keys.delete(code); }
  was(code) { return this.pressed.has(code); }
  down(code) { return this.keys.has(code); }
  endFrame() { this.pressed.clear(); this.dx = 0; this.dy = 0; this.wheel = 0; }
}

const tmpArr = [];

export class Player {
  constructor(ctx) {
    this.ctx = ctx; // { terrain, buildings, banks, trees, material, scene, camera, isOnPath(x,z), rinkAt(x,z), extraSupport(x,z,y) }
    this.pos = new THREE.Vector3(); this.vel = new THREE.Vector3();
    this.yaw = 0; this.camYaw = 0; this.camPitch = 0.18; this.camDist = 4.6;
    this.grounded = true; this.phase = 0; this.gait = 0; this.throwT = 0; this.slideT = 0;
    this.airStart = null; this.airMaxDrop = 0; this.onIce = false; this.fallFrom = 0; this.lastGroundY = 0;
    this.char = makeCharacter(ctx.material, ctx.look);
    ctx.scene.add(this.char.root);
    this.camPos = new THREE.Vector3(); this.camTarget = new THREE.Vector3();
    this.radius = 0.32; this.frozen = false; this.sinkT = 0;
  }
  setLook(look) {
    this.ctx.scene.remove(this.char.root);
    this.char.root.traverse(m => m.geometry?.dispose());
    this.char = makeCharacter(this.ctx.material, look);
    this.ctx.scene.add(this.char.root);
  }
  teleport(x, z, y = null) {
    this.pos.set(x, y ?? this.groundAt(x, z, this.ctx.terrain.heightAt(x, z) + 1.5), z); this.vel.set(0, 0, 0); this.lastGroundY = this.pos.y;
  }

  // Highest walkable surface under (x, z) at or below y + step.
  groundAt(x, z, y, step = 0.6) {
    const { terrain, buildings, banks } = this.ctx;
    let g = terrain.heightAt(x, z) + banks.snowAt(x, z);
    for (const c of buildings.near(x, z, tmpArr)) {
      if (x < c.minx || x > c.maxx || z < c.minz || z > c.maxz) continue;
      if (c.top <= y + step && c.top > g && pointIn(c.ring, x, z)) g = c.top;
    }
    const extra = this.ctx.extraSupport?.(x, z, y + step);
    if (extra != null && extra > g) g = extra;
    return g;
  }

  update(dt, input, opts = {}) {
    const P = this.pos;
    // look
    this.camYaw -= input.dx * 0.0024; this.camPitch += input.dy * 0.0022;
    this.camPitch = THREE.MathUtils.clamp(this.camPitch, -0.9, 1.25);
    if (input.wheel) this.camDist = THREE.MathUtils.clamp(this.camDist + input.wheel * 0.6, 2.2, 12);

    // intent
    let ix = 0, iz = 0;
    if (!this.frozen) {
      if (input.down('KeyW') || input.down('ArrowUp')) iz -= 1;
      if (input.down('KeyS') || input.down('ArrowDown')) iz += 1;
      if (input.down('KeyA') || input.down('ArrowLeft')) ix -= 1;
      if (input.down('KeyD') || input.down('ArrowRight')) ix += 1;
      if (input.stick.active) { ix += input.stick.x; iz += input.stick.y; }
    }
    const il = Math.hypot(ix, iz); if (il > 1) { ix /= il; iz /= il; }
    const cs = Math.cos(this.camYaw), sn = Math.sin(this.camYaw);
    if (this.drunkSway && (ix || iz)) { ix += this.drunkSway * 0.55; iz += Math.abs(this.drunkSway) * 0.1; const l = Math.hypot(ix, iz); if (l > 1) { ix /= l; iz /= l; } }
    const wx = ix * cs + iz * sn, wz = -ix * sn + iz * cs;
    const sprint = input.down('ShiftLeft') || input.down('ShiftRight') || input.stick.run;
    const onPath = this.ctx.isOnPath(P.x, P.z);
    this.onIce = this.ctx.rinkAt(P.x, P.z) && this.grounded;
    let speed = sprint ? 8.6 : 3.4;
    if (!onPath && !this.onIce) speed *= 0.8;     // deep snow
    // belly slide
    if ((input.was('KeyC') || input.was('Slide')) && this.grounded && this.slideT <= 0 && Math.hypot(this.vel.x, this.vel.z) > 2.5) {
      this.slideT = this.onIce ? 2.6 : 0.9;
      const k = this.onIce ? 1.5 : 1.15; this.vel.x *= k; this.vel.z *= k;
      this.ctx.sfx?.('slide');
    }
    const sliding = this.slideT > 0;
    if (sliding) this.slideT -= dt;
    // horizontal dynamics: ice keeps momentum
    const accel = this.onIce ? 2.2 : this.grounded ? 30 : 6;
    const friction = sliding ? (this.onIce ? 0.12 : 1.6) : this.onIce ? 0.35 : this.grounded ? 12 : 0.3;
    const tx = wx * speed, tz = wz * speed;
    if (!sliding && il > 0.01) {
      const dvx = tx - this.vel.x, dvz = tz - this.vel.z, dl = Math.hypot(dvx, dvz);
      const a = Math.min(dl, accel * dt);
      if (dl > 1e-5) { this.vel.x += dvx / dl * a; this.vel.z += dvz / dl * a; }
    } else {
      const f = Math.max(0, 1 - friction * dt);
      this.vel.x *= f; this.vel.z *= f;
    }
    // jump
    if ((input.was('Space') || input.was('Jump')) && this.grounded && !this.frozen) {
      this.vel.y = 5.6; this.grounded = false; this.slideT = 0;
    }
    // integrate
    this.vel.y -= 18 * dt;
    if (!this.grounded) this.vel.y = Math.max(this.vel.y, -45);
    const ox = P.x, oz = P.z;
    P.x += this.vel.x * dt; P.z += this.vel.z * dt; P.y += this.vel.y * dt;
    // walls
    this.collide(P);
    this.ctx.trees.collide(P, this.radius);
    this.ctx.extraCollide?.(P, this.radius);
    const moved = Math.hypot(P.x - ox, P.z - oz);
    // ground
    const g = this.groundAt(P.x, P.z, Math.max(P.y, this.lastGroundY));
    const wasGrounded = this.grounded;
    if (P.y <= g + (this.grounded ? 0.45 : 0.0) && this.vel.y <= 0.1) {
      if (!wasGrounded) this.land(g);
      P.y = g; this.vel.y = 0; this.grounded = true;
    } else if (P.y > g + 0.45 || this.vel.y > 0.1) {
      if (wasGrounded) { this.airStart = performance.now(); this.fallFrom = P.y; }
      this.grounded = false;
    }
    if (this.grounded) this.lastGroundY = P.y;
    if (P.y < g - 2) P.y = g;  // safety
    // facing and animation
    const hs = Math.hypot(this.vel.x, this.vel.z);
    if (hs > 0.3 && !sliding) {
      const target = Math.atan2(-this.vel.x, -this.vel.z);
      let d = target - this.yaw; d = Math.atan2(Math.sin(d), Math.cos(d));
      this.yaw += d * Math.min(1, dt * 12);
    }
    if (this.throwT > 0) {
      // face the aim while throwing
      let d = this.camYaw - this.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); this.yaw += d * Math.min(1, dt * 20);
      this.throwT = Math.max(0, this.throwT - dt * 2.8);
    }
    this.phase += moved / 0.62 * Math.PI * 0.5 * (this.onIce ? 0.4 : 1);
    this.gait += ((this.grounded && hs > 0.3 && !this.onIce ? Math.min(1, hs / 3) : 0) - this.gait) * Math.min(1, dt * 8);
    const c = this.char;
    c.root.position.copy(P);
    if (this.sinkT > 0) { this.sinkT -= dt; c.root.position.y -= Math.min(1.1, this.sinkT * 1.2); }
    c.root.rotation.y = this.yaw;
    poseCharacter(c, this.phase, this.gait, { throw: this.throwT, air: !this.grounded && P.y - g > 1.2, slide: sliding, build: opts.build, chug: this.chugU || 0 });
    if (this.onIce && !sliding && hs > 0.5) { c.body.rotation.z = Math.sin(performance.now() * 0.004) * 0.12; } else c.body.rotation.z = 0;
    this.speed = hs;
  }

  land(g) {
    const drop = this.fallFrom - g;
    const air = this.airStart ? (performance.now() - this.airStart) / 1000 : 0;
    this.airStart = null;
    if (drop > 6) {
      this.sinkT = 1.0; this.vel.x *= 0.2; this.vel.z *= 0.2;
      this.ctx.onBigLanding?.(this.pos.clone(), drop, air);
    }
  }

  collide(P) {
    const { buildings } = this.ctx;
    const r = this.radius;
    for (let pass = 0; pass < 2; pass++) {
      buildings.near(P.x, P.z, tmpArr);
      for (const c of tmpArr) {
        if (P.y >= c.top - 0.5 || P.y + 1.7 < c.bottom) continue;
        if (P.x < c.minx - r || P.x > c.maxx + r || P.z < c.minz - r || P.z > c.maxz + r) continue;
        const inside = pointIn(c.ring, P.x, P.z);
        // nearest edge
        let best = 1e9, bx = 0, bz = 0;
        const R = c.ring;
        for (let i = 0, j = R.length - 1; i < R.length; j = i++) {
          const ax = R[j][0], az = R[j][1], dx = R[i][0] - ax, dz = R[i][1] - az;
          const L2 = dx * dx + dz * dz || 1e-9;
          const t = Math.max(0, Math.min(1, ((P.x - ax) * dx + (P.z - az) * dz) / L2));
          const qx = ax + dx * t, qz = az + dz * t, d = (P.x - qx) ** 2 + (P.z - qz) ** 2;
          if (d < best) { best = d; bx = qx; bz = qz; }
        }
        best = Math.sqrt(best);
        if (inside) {
          // push out through the nearest edge
          const nx = (bx - P.x) / (best || 1), nz = (bz - P.z) / (best || 1);
          P.x = bx + nx * r; P.z = bz + nz * r;
          this.vel.x *= 0.3; this.vel.z *= 0.3;
        } else if (best < r) {
          const nx = (P.x - bx) / (best || 1), nz = (P.z - bz) / (best || 1);
          P.x = bx + nx * r; P.z = bz + nz * r;
          const vn = this.vel.x * nx + this.vel.z * nz;
          if (vn < 0) { this.vel.x -= vn * nx * (this.onIce ? 1.6 : 1); this.vel.z -= vn * nz * (this.onIce ? 1.6 : 1); }
        }
      }
    }
  }

  updateCamera(camera, dt, opts = {}) {
    const P = this.pos;
    const portrait = innerHeight > innerWidth;
    const baseFov = portrait ? 72 : 55;
    const fov = baseFov + Math.min(8, Math.max(0, this.speed - 4) * 2);
    camera.fov += (fov - camera.fov) * Math.min(1, dt * 4); camera.updateProjectionMatrix();
    const target = this.camTarget.set(P.x, P.y + 1.55 - (this.sinkT > 0 ? 0.6 : 0), P.z);
    // shoulder offset to the right
    const right = new THREE.Vector3(Math.cos(this.camYaw), 0, -Math.sin(this.camYaw));
    target.addScaledVector(right, 0.45);
    const dir = new THREE.Vector3(Math.sin(this.camYaw) * Math.cos(this.camPitch), Math.sin(this.camPitch), Math.cos(this.camYaw) * Math.cos(this.camPitch));
    let dist = this.camDist * (opts.zoom ?? 1);
    // pull in when blocked (sample along the boom)
    const { terrain, buildings } = this.ctx;
    const p = new THREE.Vector3();
    for (let s = 0.6; s <= dist; s += 0.35) {
      p.copy(target).addScaledVector(dir, s);
      let blocked = p.y < terrain.heightAt(p.x, p.z) + 0.3;
      if (!blocked) for (const c of buildings.near(p.x, p.z, tmpArr)) {
        if (p.y < c.top + 0.2 && p.y > c.bottom && p.x > c.minx && p.x < c.maxx && p.z > c.minz && p.z < c.maxz && pointIn(c.ring, p.x, p.z)) { blocked = true; break; }
      }
      if (blocked) { dist = Math.max(0.6, s - 0.4); break; }
    }
    this.camPos.copy(target).addScaledVector(dir, dist);
    camera.position.copy(this.camPos);
    camera.lookAt(target);
  }

  aimDirection(out = new THREE.Vector3()) {
    // throw toward the screen centre: camera forward, lifted a little for an arc
    return out.set(-Math.sin(this.camYaw) * Math.cos(this.camPitch), -Math.sin(this.camPitch) + 0.28, -Math.cos(this.camYaw) * Math.cos(this.camPitch)).normalize();
  }
}
