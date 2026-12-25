// Multiplayer: other people on campus. Talks to server/server.mjs over a WebSocket at /ws.
// The server names you (shown in the HUD), relays everyone's position at 10 Hz, relays throws so you see other
// people's snowballs fly, and relays hits. Your client decides when your snowball hits someone.
// Runs fine without a server: it just stays offline (served by tools/serve.py, or ?offline).
import * as THREE from 'three';
import { makeCharacter, poseCharacter } from './character.js';

const SEND_MS = 100;
const DELAY = 0.15;          // render others this far in the past (s), so there are two snapshots to blend
const TAG_RANGE = 90;        // name tags beyond this many metres are hidden
const $ = (id) => document.getElementById(id);

export class Net {
  constructor(game) {
    this.game = game;
    this.remotes = new Map();
    this.id = 0; this.name = null; this.online = false;
    this.retry = 1000;
    this.tags = $('nametags');
    const q = new URLSearchParams(location.search);
    if (q.has('offline')) { this.setStatus('offline'); return; }
    setInterval(() => this.sendState(), SEND_MS);
    if (q.get('server')) { this.url = q.get('server'); this.connect(); return; }
    // only the multiplayer server answers mp.json with multiplayer: true; a static host serves the repo's 'false'
    this.url = `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`;
    fetch('mp.json', { cache: 'no-store' }).then(r => r.json()).then(j => { if (j.multiplayer) this.connect(); else this.setStatus('offline'); })
      .catch(() => this.setStatus('offline'));
  }

  connect() {
    let ws;
    try { ws = new WebSocket(this.url); } catch { this.setStatus('offline'); return; }
    this.ws = ws;
    this.setStatus('connecting');
    ws.onopen = () => { this.retry = 1000; };
    ws.onmessage = (e) => { let m; try { m = JSON.parse(e.data); } catch { return; } this.onMessage(m); };
    ws.onclose = () => {
      const was = this.online;
      this.online = false; this.ws = null;
      for (const id of [...this.remotes.keys()]) this.remove(id);
      this.setStatus('offline');
      if (was) this.game.hud.toast('Lost the multiplayer server. Reconnecting…');
      setTimeout(() => this.connect(), this.retry);
      this.retry = Math.min(this.retry * 2, 30000);
    };
  }
  send(obj) { if (this.ws && this.ws.readyState === 1) this.ws.send(JSON.stringify(obj)); }

  setStatus(s) {
    const el = $('me-name'); if (!el) return;
    if (s === 'online') el.textContent = this.name;
    else el.textContent = s === 'connecting' ? 'joining…' : 'offline';
    $('me').classList.toggle('off', s !== 'online');
    this.updateCount();
  }
  updateCount() {
    const el = $('me-count'); if (!el) return;
    const n = this.remotes.size;
    el.textContent = this.online ? (n ? `${n} other${n === 1 ? '' : 's'} online` : 'nobody else online') : '';
  }

  onMessage(m) {
    const g = this.game;
    switch (m.t) {
      case 'welcome':
        this.id = m.id; this.name = m.name; this.online = true;
        for (const p of m.players) this.add(p);
        this.setStatus('online');
        this.sendLook();
        if (g.state === 'play') g.hud.toast(`You are ${this.name}`);
        break;
      case 'join':
        this.add(m);
        if (g.state === 'play') g.hud.toast(`${m.name} is on campus`);
        break;
      case 'leave': {
        const r = this.remotes.get(m.id);
        if (r && g.state === 'play') g.hud.toast(`${r.name} went inside to warm up`);
        this.remove(m.id);
        break;
      }
      case 'look': {
        const r = this.remotes.get(m.id);
        if (r) { r.look = m.look; this.rebuild(r); }
        break;
      }
      case 'snap': {
        const now = performance.now() / 1000;
        for (const s of m.p) {
          const r = this.remotes.get(s[0]);
          if (!r) continue;
          r.buf.push({ t: now, x: s[1], y: s[2], z: s[3], yaw: s[4], ph: s[5], g: s[6], f: s[7], on: s[8] });
          if (r.buf.length > 20) r.buf.shift();
        }
        break;
      }
      case 'ball': {
        const r = this.remotes.get(m.id);
        if (!r) break;
        r.throwT = 1;
        const v = new THREE.Vector3(m.vx, m.vy, m.vz), sp = v.length();
        if (sp > 0) g.snowballs.throw(new THREE.Vector3(m.x, m.y, m.z), v.divideScalar(sp), sp, r.owner);
        break;
      }
      case 'hit': {
        const by = m.by === this.id ? null : this.remotes.get(m.by);
        const target = m.target === this.id ? null : this.remotes.get(m.target);
        if (by) by.hits = m.hits;
        if (m.target === this.id) {
          g.playerHit();
          if (by) g.hud.toast(`${by.name} got you!`);
        } else if (target) {
          target.hitT = 0.4;
          if (m.by === this.id) {
            g.stats.players = (g.stats.players || 0) + 1;
            g.saveStats?.();
            g.updateCounters();
            g.hud.toast(`Direct hit on ${target.name}!`);
          }
        }
        break;
      }
    }
    if (m.t === 'join' || m.t === 'leave') this.updateCount();
  }

  add(p) {
    if (p.id === this.id || this.remotes.has(p.id)) return;
    const tag = document.createElement('div'); tag.className = 'nametag'; tag.textContent = p.name;
    this.tags?.appendChild(tag);
    const r = { id: p.id, name: p.name, look: p.look || {}, hits: p.hits || 0, buf: [], char: null, tag, throwT: 0, hitT: 0,
      pos: new THREE.Vector3(), yaw: 0, visible: false, owner: { remote: p.id } };
    this.rebuild(r);
    this.remotes.set(p.id, r);
  }
  rebuild(r) {
    const g = this.game;
    if (r.char) { g.scene.remove(r.char.root); r.char.root.traverse(m => m.geometry?.dispose()); }
    r.char = makeCharacter(g.material, { ...r.look });
    r.char.root.visible = false;
    g.scene.add(r.char.root);
  }
  remove(id) {
    const r = this.remotes.get(id); if (!r) return;
    this.game.scene.remove(r.char.root); r.char.root.traverse(m => m.geometry?.dispose());
    r.tag.remove();
    this.remotes.delete(id);
    this.updateCount();
  }

  sendLook() { this.send({ t: 'look', look: this.game.look }); }
  sendState() {
    if (!this.online) return;
    const g = this.game, P = g.player;
    if (!P) return;
    const skiing = g.skis?.on;
    const f = (!P.grounded ? 1 : 0) | (P.slideT > 0 ? 2 : 0) | (g.building ? 4 : 0) | (skiing ? 8 : 0) | (g.flying ? 16 : 0) | (P.chugU > 0 ? 32 : 0);
    this.send({ t: 's', x: P.pos.x, y: P.pos.y, z: P.pos.z, yaw: P.yaw, ph: P.phase, g: P.gait, f, on: g.state === 'play' || g.state === 'paused' });
  }
  sendThrow(from, v) { this.send({ t: 'ball', x: from.x, y: from.y, z: from.z, vx: v.x, vy: v.y, vz: v.z }); }

  // A snowball at p: does it hit someone else? Only your own balls can score; theirs just splat on bodies.
  hitTest(p, owner) {
    for (const r of this.remotes.values()) {
      if (!r.visible || owner === r.owner) continue;
      const dx = p.x - r.pos.x, dz = p.z - r.pos.z, dy = p.y - r.pos.y;
      if (dy > 0 && dy < 1.85 && dx * dx + dz * dz < 0.4 * 0.4) {
        return { normal: new THREE.Vector3(dx, 0.2, dz).normalize(), onHit: () => {
          r.hitT = 0.4;
          if (owner === 'player') this.send({ t: 'hit', target: r.id });
          this.game.sfx('hit', r.pos);
        } };
      }
    }
    return null;
  }

  update(dt) {
    const now = performance.now() / 1000 - DELAY;
    const cam = this.game.camera, me = this.game.player.pos;
    const v = new THREE.Vector3();
    for (const r of this.remotes.values()) {
      const b = r.buf;
      // drop snapshots we have moved past, keeping one before 'now'
      while (b.length > 2 && b[1].t <= now) b.shift();
      if (!b.length) { r.char.root.visible = r.visible = false; r.tag.style.display = 'none'; continue; }
      const a = b[0], c = b[1] || a;
      const k = c === a ? 1 : Math.max(0, Math.min(1, (now - a.t) / (c.t - a.t)));
      const jump = Math.hypot(c.x - a.x, c.z - a.z) > 30; // teleports (elevator, shuttle, slingshot hand-off) snap
      const s = jump ? (k < 0.5 ? a : c) : null;
      r.pos.set(s ? s.x : a.x + (c.x - a.x) * k, s ? s.y : a.y + (c.y - a.y) * k, s ? s.z : a.z + (c.z - a.z) * k);
      let dy = c.yaw - a.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
      r.yaw = a.yaw + dy * k;
      const ph = a.ph + (c.ph - a.ph) * k, gait = a.g + (c.g - a.g) * k, f = c.f;
      r.visible = !!c.on;
      const ch = r.char;
      ch.root.visible = r.visible;
      if (r.throwT > 0) r.throwT = Math.max(0, r.throwT - dt * 2.2);
      if (r.hitT > 0) r.hitT -= dt;
      if (r.visible) {
        ch.root.position.copy(r.pos);
        ch.root.rotation.set(0, r.yaw, 0);
        if ((f & 32) && !r.chugging) r.chugT = 1.6;
        r.chugging = !!(f & 32);
        if (r.chugT > 0) r.chugT = Math.max(0, r.chugT - dt);
        poseCharacter(ch, ph, gait, { throw: r.throwT, air: (f & 1) && !(f & 8), slide: !!(f & 2), build: !!(f & 4), chug: r.chugT > 0 ? 1 - r.chugT / 1.6 : 0 });
        if (f & 8) { ch.body.rotation.x = 0.25; ch.body.position.y = -0.18; ch.legL.rotation.x = 0.4; ch.legR.rotation.x = 0.4; }
        if (r.hitT > 0) ch.body.rotation.x -= 0.3;
      }
      // name tag over the head
      const d = r.pos.distanceTo(me);
      v.copy(r.pos); v.y += 2.15; v.project(cam);
      if (!r.visible || v.z > 1 || d > TAG_RANGE || this.game.state !== 'play') { r.tag.style.display = 'none'; continue; }
      r.tag.style.display = '';
      r.tag.style.transform = `translate(${(v.x * 0.5 + 0.5) * innerWidth}px, ${(-v.y * 0.5 + 0.5) * innerHeight}px) translate(-50%, -100%)`;
      r.tag.style.opacity = d < 40 ? 1 : Math.max(0.35, 1 - (d - 40) / 60);
    }
  }
}
