// SNOWBOUND: boot, world assembly, game loop, menus and debug handles.
import * as THREE from 'three';
import { loadPack, undm, pointIn } from './data.js';
import { U, makeNoiseTexture, makeWorldMaterial, makePropMaterial } from './shading.js';
import { Terrain } from './terrain.js';
import { paintRegions } from './ground.js';
import { Buildings, Snowbanks } from './buildings.js';
import { Trees } from './trees.js';
import { Sky, Snowfall } from './sky.js';
import { Input, Player } from './player.js';
import { Snowballs, Students, Statues, Wildcats, PIECES, buildRinks, buildLamps, ballistic } from './play.js';
import { Hud } from './hud.js';
import { Drinking } from './drink.js';
import { LOOKS, DEFAULT_LOOK, makeCharacter, poseCharacter } from './character.js';
import { LANDMARKS } from './landmarks/index.js';
import { makeKit } from './landmarks/kit.js';
import { Sfx } from './sfx.js';
import { buildHole } from './hole.js';
import { Slingshot } from './slingshot.js';
import { Skis } from './ski.js';
import { Net } from './net.js';

const $ = (id) => document.getElementById(id);
const store = {
  get(k, d) { try { const v = localStorage.getItem('snowbound.' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem('snowbound.' + k, JSON.stringify(v)); } catch { /* private mode */ } },
};
const params = new URLSearchParams(location.search);
const IS_TOUCH = matchMedia('(pointer: coarse)').matches;

const PRESETS = {
  low: { dpr: IS_TOUCH ? 1.5 : 1, maxPx: 1.0e6, shadow: 1024, snow: 0.4, ground: 2048 },
  medium: { dpr: 2, maxPx: 2.3e6, shadow: 2048, snow: 0.7, ground: IS_TOUCH ? 2048 : 4096 },
  high: { dpr: 2, maxPx: IS_TOUCH ? 2.0e6 : 3.7e6, shadow: IS_TOUCH ? 2048 : 4096, snow: 1, ground: IS_TOUCH ? 2048 : 4096 },
};

class Game {
  constructor() {
    this.settings = Object.assign({ quality: 'auto', hour: 14.5, clock: true, weather: 0.5, sens: 1, invertY: false, volume: 0.6 }, store.get('settings', {}));
    this.look = Object.assign({}, DEFAULT_LOOK, store.get('look', {}));
    // first visit: a random outfit, so a campus full of new players does not look like one person
    if (!store.get('look', null)) { for (const k of Object.keys(LOOKS)) this.look[k] = Math.floor(Math.random() * LOOKS[k].length); store.set('look', this.look); }
    this.stats = Object.assign({ hits: 0, players: 0, bestDrop: 0, bestAir: 0, cats: 0 }, store.get('stats', {}));
    this.state = 'loading';
    this.rinks = [];
    this.hour = +(params.get('hour') ?? this.settings.hour);
  }

  progress(p, msg) {
    const bar = $('bar'); if (bar) bar.style.width = (p * 100).toFixed(1) + '%';
    if (msg) $('load-msg').textContent = msg;
  }

  async boot() {
    const canvas = $('game');
    const gl = canvas.getContext('webgl2', { antialias: true, powerPreference: 'high-performance', stencil: false });
    if (!gl) throw new Error('This needs WebGL 2, and your browser or device does not offer it.');
    this.renderer = new THREE.WebGLRenderer({ canvas, context: gl, antialias: true });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.setClearColor(0xdfe7f0);
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); $('ctx-lost').classList.add('show'); });

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(55, innerWidth / innerHeight, 0.25, 6000);
    makeNoiseTexture();

    // data
    const slow = setTimeout(() => $('load-slow').classList.add('show'), 12000);
    const { world, height } = await loadPack((p) => this.progress(p * 0.7, 'Downloading the Keweenaw…'));
    this.world = world;
    await this.frame();
    this.progress(0.72, 'Shoveling sidewalks…');
    this.terrain = new Terrain(height, world);
    this.preset = this.pickPreset();
    this.grounds = paintRegions(world, this.preset.ground);
    this.ground = this.grounds[0];    // the campus core
    // a 1/2-res copy of each patch for "am I on a cleared path?" lookups
    for (const p of this.grounds) {
      p.pw = p.canvas.width >> 1; p.ph = p.canvas.height >> 1;
      const pc = document.createElement('canvas'); pc.width = p.pw; pc.height = p.ph;
      const c = pc.getContext('2d'); c.drawImage(p.canvas, 0, 0, p.pw, p.ph);
      p.data = c.getImageData(0, 0, p.pw, p.ph).data;
    }
    const terr = this.terrain.buildMeshes(this.grounds);
    this.scene.add(terr);
    await this.frame();

    this.progress(0.78, 'Raising buildings…');
    this.material = makeWorldMaterial();
    this.propSnow = makePropMaterial({ color: '#f4f7fc', snow: 0 });
    this.buildings = new Buildings(world, this.terrain, this.material);
    // landmarks: load modules first so we know which procedural buildings they replace
    const mods = [];
    for (const name of LANDMARKS) {
      try { mods.push({ name, mod: await import(`./landmarks/${name}.js`) }); }
      catch (e) { console.warn('landmark failed to load', name, e); }
    }
    const replaced = new Set();
    for (const { mod } of mods) for (const id of mod.meta?.replaces || []) replaced.add(String(id));
    this.scene.add(this.buildings.build(replaced));
    await this.frame();


    this.progress(0.88, 'Planting spruces…');
    this.trees = new Trees(world, this.terrain, this.buildings);
    this.scene.add(this.trees.group);

    this.sky = new Sky(); this.scene.add(this.sky.mesh);
    this.snowfall = new Snowfall(9000); this.scene.add(this.snowfall.points);
    this.sun = new THREE.DirectionalLight(0xffffff, 1);
    this.sun.castShadow = true;
    this.setShadowSize(this.preset.shadow);
    this.scene.add(this.sun); this.scene.add(this.sun.target);
    await this.frame();

    this.progress(0.9, 'Carving landmarks…');
    const kit = makeKit(this);
    this.spots = {};
    this.landmarkInfo = [];
    for (const { name, mod } of mods) {
      const t0 = performance.now();
      try {
        const res = mod.build?.(kit);
        if (!res) continue;
        if (res.object) { res.object.name = 'landmark:' + name; this.scene.add(res.object); }
        const ids = mod.meta?.replaces || [];
        if (res.colliders?.length) for (const c of res.colliders) this.buildings.addCollider(c.ring, c.bottom, c.top, c.tag ?? ids[0] ?? name);
        else for (const id of ids) { const b = this.buildings.byId.get(String(id)); if (b) this.buildings.addCollider(b.ring, b.lo - 1.5, b.p + b.h, id); }
        Object.assign(this.spots, res.spots || {});
        let tris = 0, calls = 0; res.object?.traverse(o => { if (o.isMesh) { calls++; tris += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; } });
        this.landmarkInfo.push({ name, tris: Math.round(tris), calls, ms: +(performance.now() - t0).toFixed(1) });
      } catch (e) { console.error('landmark failed to build', name, e); }
    }
    // procedural replacements for landmarks that did not supply their own collider still need one
    for (const id of replaced) if (!this.buildings.colliders.some(c => String(c.tag) === String(id))) {
      const b = this.buildings.byId.get(id); if (b) this.buildings.addCollider(b.ring, b.lo - 1.5, b.p + b.h, id);
    }
    await this.frame();

    this.progress(0.92, 'Plowing snowbanks…');
    this.banks = new Snowbanks(world, this.terrain, this.material, this.doorPoints());
    this.bankMeshes = this.banks.build(); this.scene.add(this.bankMeshes);
    await this.frame();

    this.progress(0.93, 'Recruiting snowball throwers…');
    buildRinks(this); this.lamps = buildLamps(this);
    try { this.hole = buildHole(this); } catch (e) { console.error('hole failed', e); }
    this.snowballs = new Snowballs(this);
    this.input = new Input(canvas);
    this.input.sens = this.settings.sens; this.input.invertY = this.settings.invertY;
    this.sfxEngine = new Sfx(); this.sfxEngine.volume = this.settings.volume;
    this.player = new Player({
      terrain: this.terrain, buildings: this.buildings, banks: this.banks, trees: this.trees, material: this.material,
      scene: this.scene, look: this.look,
      isOnPath: (x, z) => this.isOnPath(x, z),
      rinkAt: (x, z) => !!this.rinkAt(x, z),
      extraSupport: (x, z, maxY) => {
        let best = null; const r = this.rinkAt(x, z); if (r && r.y + 0.02 <= maxY) best = r.y + 0.02;
        const s = this.statues?.supportAt(x, z, maxY); if (s != null && (best == null || s > best)) best = s;
        return best;
      },
      onBigLanding: (p, drop, air) => this.onBigLanding(p, drop, air),
      sfx: (n) => this.sfx(n),
    });
    this.students = new Students(this, IS_TOUCH ? 22 : 34);
    this.wildcats = new Wildcats(this, 12);
    this.statues = new Statues(this);
    this.hud = new Hud(this, this.grounds);
    this.drinking = new Drinking(this);
    this.setupMeem();
    this.setupHusky();
    try { this.slingshot = new Slingshot(this); } catch (e) { console.error('slingshot failed', e); }
    try { this.skis = new Skis(this); } catch (e) { console.error('skis failed', e); }
    try { this.net = new Net(this); } catch (e) { console.error('multiplayer failed', e); }
    const sp = this.spawnPoint();
    this.player.teleport(sp[0], sp[1]);
    this.player.camYaw = sp[2]; this.player.yaw = sp[2];

    this.applySettings();
    this.resize(); addEventListener('resize', () => this.resize());
    this.bindUI();
    this.installDebug();
    clearTimeout(slow);
    this.progress(0.97, 'First light…');
    this.clock = new THREE.Clock();
    this.renderOnce(0.016);
    this.progress(1);
    $('loading').classList.add('done'); setTimeout(() => { $('loading').style.display = 'none'; }, 900);
    this.toTitle();
    if (params.has('play')) this.play();
    this.loop();
  }

  frame() { return new Promise(r => requestAnimationFrame(() => r())); }

  pickPreset() {
    const q = this.settings.quality === 'auto' ? (IS_TOUCH ? 'medium' : 'high') : this.settings.quality;
    this.qualityName = q;
    return PRESETS[q];
  }
  setShadowSize(s) {
    const sh = this.sun.shadow;
    sh.mapSize.set(s, s);
    const R = 90;
    Object.assign(sh.camera, { left: -R, right: R, top: R, bottom: -R, near: 1, far: 900 });
    sh.camera.updateProjectionMatrix();
    sh.bias = -0.0004; sh.normalBias = 0.06; sh.radius = 1.5;
    if (sh.map) { sh.map.dispose(); sh.map = null; }
    this.shadowR = R; this.shadowSize = s;
  }

  // Where walks meet buildings (and doors that landmarks name): snowbanks leave a gap there.
  doorPoints() {
    const pts = [], tmp = [];
    for (const [k, v] of Object.entries(this.spots)) if (/door/i.test(k) && Array.isArray(v)) pts.push([v[0], v[2]]);
    for (const [k, v] of Object.entries(this.spots)) if (k === 'doors' || k.endsWith('Doors')) for (const d of v) pts.push([d[0], d[d.length - 1]]);
    for (const r of this.world.roads) {
      if (r.k !== 'walk' && r.k !== 'steps') continue;
      for (const i of [0, r.p.length - 2]) {
        const x = r.p[i] / 10, z = r.p[i + 1] / 10;
        for (const c of this.buildings.near(x, z, tmp)) {
          if (x < c.minx - 3 || x > c.maxx + 3 || z < c.minz - 3 || z > c.maxz + 3) continue;
          if (edgeDist(c.ring, x, z) < 3) { pts.push([x, z]); break; }
        }
      }
    }
    return pts;
  }

  isOnPath(x, z) {
    for (const { rect: [x0, z0, x1, z1], pw, ph, data: d } of this.grounds) {
      const i = Math.floor((x - x0) / (x1 - x0) * pw), j = Math.floor((z - z0) / (z1 - z0) * ph);
      if (i < 0 || j < 0 || i >= pw || j >= ph) continue;
      const o = (j * pw + i) * 4;
      return d[o] + d[o + 1] + d[o + 2] < 600;
    }
    return false;
  }
  blockedAt(x, z) {
    const tmp = [];
    for (const c of this.buildings.near(x, z, tmp)) if (pointIn(c.ring, x, z)) return true;
    return !!this.rinkAt(x, z) || this.terrain.heightAt(x, z) < this.world.lake + 0.4;
  }
  rinkAt(x, z) {
    for (const r of this.rinks) if (pointIn(r.ring, x, z)) return r;
    return null;
  }

  spawnPoint() {
    // in Husky Plaza, looking at the statue and the library
    const h = this.world.poi.husky || [0, 0];
    if (params.has('x')) return [+params.get('x'), +params.get('z'), +(params.get('yaw') ?? 0)];
    return [h[0] + 9, h[1] + 13, Math.atan2(9, 13)];
  }

  // ---------------------------------------------------------------- ME-EM elevator and the jump
  setupMeem() {
    const id = '129965016';
    const b = this.buildings.byId.get(id);
    if (!b) return;
    const tops = this.buildings.colliders.filter(c => String(c.tag) === id).map(c => c.top);
    const roofY = this.spots.meemRoof?.[1] ?? Math.max(...tops, b.p + b.h);
    // door: footprint edge midpoint nearest Husky Plaza, unless the landmark gave one
    let door = this.spots.meemDoor;
    if (!door) {
      let best = null;
      for (let i = 0; i < b.ring.length; i++) {
        const p = b.ring[i], q = b.ring[(i + 1) % b.ring.length];
        const m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
        const L = Math.hypot(q[0] - p[0], q[1] - p[1]); if (L < 6) continue;
        const d = Math.hypot(m[0] - 0, m[1] - 0);
        if (!best || d < best.d) { const nx = (q[1] - p[1]) / L, nz = -(q[0] - p[0]) / L; best = { d, m, nx, nz }; }
      }
      // step outside along the outward normal
      const inside = pointIn(b.ring, best.m[0] + best.nx * 2, best.m[1] + best.nz * 2);
      const s = inside ? -1 : 1;
      door = [best.m[0] + best.nx * 2.2 * s, this.terrain.heightAt(best.m[0], best.m[1]), best.m[1] + best.nz * 2.2 * s];
    }
    let roof = this.spots.meemRoof;
    if (!roof) {
      const cx = b.ring.reduce((s, p) => s + p[0], 0) / b.ring.length, cz = b.ring.reduce((s, p) => s + p[1], 0) / b.ring.length;
      roof = [cx, roofY, cz];
    }
    this.meem = { door: new THREE.Vector3(...door), roof: new THREE.Vector3(...roof), roofY };
    // a lit sign by the door
    const tex = (() => {
      const cv = document.createElement('canvas'); cv.width = 512; cv.height = 256; const c = cv.getContext('2d');
      c.fillStyle = '#111214'; c.fillRect(0, 0, 512, 256); c.strokeStyle = '#ffcd00'; c.lineWidth = 14; c.strokeRect(10, 10, 492, 236);
      c.fillStyle = '#ffcd00'; c.font = '900 76px Archivo, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText('▲ ROOF', 256, 100); c.font = '700 38px Archivo, sans-serif'; c.fillStyle = '#f4f6fb'; c.fillText('ME-EM · 13 floors up', 256, 186);
      const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
    })();
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.8), new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide, fog: false }));
    sign.position.set(door[0], door[1] + 2.6, door[2]);
    sign.lookAt(new THREE.Vector3(0, door[1] + 2.6, 0).setX(door[0] + (door[0] - roof[0])).setZ(door[2] + (door[2] - roof[2])));
    sign.name = 'meem-sign';
    this.scene.add(sign);
  }

  setupHusky() {
    const h = this.world.poi.husky; if (!h) return;
    this.husky = new THREE.Vector3(h[0], this.terrain.heightAt(h[0], h[1]), h[1]);
  }

  onBigLanding(p, drop, air) {
    this.snowballs.splat(p.clone().setY(this.terrain.heightAt(p.x, p.z) + this.banks.snowAt(p.x, p.z)), new THREE.Vector3(0, 1, 0), 5);
    const best = drop > this.stats.bestDrop;
    this.stats.bestDrop = Math.max(this.stats.bestDrop, drop); this.stats.bestAir = Math.max(this.stats.bestAir, air);
    store.set('stats', this.stats);
    if (this.slingLanding) {
      const s = this.slingLanding; this.slingLanding = null;
      this.hud.banner('Welcome to Mont Ripley', `${Math.round(s.dist).toLocaleString()} m across the canal · ${s.air.toFixed(1)} s in the air · press E to click into skis`, 6000);
    } else this.hud.banner('SPLOOF!', `${drop.toFixed(1)} m drop · ${air.toFixed(2)} s of hang time${best ? ' · personal best' : ''}`, 4200);
    this.sfx('sploof');
    this.shake = 0.6;
  }

  onWildcat(n, total) {
    this.stats.cats = Math.max(this.stats.cats, n); store.set('stats', this.stats);
    this.updateCounters();
    if (n === total) this.hud.banner('Campus secured', 'Every Wildcat sent back down US-41. Marquette is that way.', 6000);
    else this.hud.toast(`Wildcat down! ${n} / ${total}`);
  }

  saveStats() { store.set('stats', this.stats); }
  score(kind) { if (kind === 'student') { this.stats.hits++; store.set('stats', this.stats); this.updateCounters(); } }
  updateCounters() {
    $('c-hits').textContent = this.stats.hits;
    $('c-players').textContent = this.stats.players;
    $('c-cats').textContent = `${this.wildcats.downCount} / ${this.wildcats.count}`;
  }

  say(student, text) {
    // reuse the student's bubble if one is already up: replacing it would orphan the old element on screen forever
    if (student.bubble) { student.bubble.el.textContent = text; student.bubble.t = 1.8; return; }
    const el = document.createElement('div'); el.className = 'bubble'; el.textContent = text;
    $('bubbles').appendChild(el);
    student.bubble = { el, t: 1.8 };
  }

  hitTest(p, owner) {
    if (owner !== 'player') {
      const P = this.player.pos; const dx = p.x - P.x, dz = p.z - P.z, dy = p.y - P.y;
      // another person's ball stops on you; the splat on screen comes when the server confirms their hit
      if (dy > 0 && dy < 1.8 && dx * dx + dz * dz < 0.4 * 0.4) return { normal: new THREE.Vector3(dx, 0.3, dz).normalize(), onHit: owner?.remote ? () => {} : () => this.playerHit() };
    }
    return this.net?.hitTest(p, owner) || this.students.hitTest(p, owner) || this.wildcats.hitTest(p) || this.statues.hitTest(p);
  }
  playerHit() {
    const s = $('splat'); s.classList.remove('show'); void s.offsetWidth;
    s.style.setProperty('--x', (20 + Math.random() * 60) + '%'); s.style.setProperty('--y', (20 + Math.random() * 50) + '%');
    s.classList.add('show'); this.sfx('hit');
  }

  sfx(name, pos) {
    if (!this.sfxEngine) return;
    let vol = 1;
    if (pos && this.player) vol = Math.max(0, 1 - pos.distanceTo(this.player.pos) / 40);
    if (vol > 0.02) this.sfxEngine.play(name, vol);
  }

  // ---------------------------------------------------------------- UI
  toTitle() {
    this.state = 'title';
    this.drinking?.reset();
    document.body.dataset.state = 'title';
    this.input.enabled = false;
    document.exitPointerLock?.();
    // flyover over the landmarks in turn
    const pts = [];
    const add = (id, r = 70, h = 40) => { const b = this.buildings.byId.get(id); if (b) { const cx = b.ring.reduce((s, p) => s + p[0], 0) / b.ring.length, cz = b.ring.reduce((s, p) => s + p[1], 0) / b.ring.length; pts.push({ c: new THREE.Vector3(cx, b.p + b.h * 0.5, cz), r, h }); } };
    add('129965016', 95, 45); if (this.husky) pts.push({ c: this.husky.clone().setY(this.husky.y + 3), r: 24, h: 8 });
    add('129970111', 70, 25); add('129965005', 65, 22); add('129969083', 120, 50); add('129995535', 140, 55); add('627609903', 80, 35);
    this.fly = { pts, i: 0, t: 0 };
  }
  play() {
    if (this.state === 'play') return;
    this.state = 'play'; document.body.dataset.state = 'play';
    this.input.enabled = true;
    this.sfxEngine.unlock();
    this.player.char.root.visible = true;
    if (!IS_TOUCH) $('game').requestPointerLock?.()?.catch?.(() => {});
    this.updateCounters();
    if (!store.get('seenHelp', false)) { $('help').classList.add('show'); store.set('seenHelp', true); }
  }
  pause() {
    if (this.state !== 'play') return;
    this.state = 'paused'; document.body.dataset.state = 'paused';
    this.input.enabled = false; document.exitPointerLock?.();
  }

  bindUI() {
    $('btn-play').onclick = () => this.play();
    $('btn-resume').onclick = () => this.play();
    $('btn-custom').onclick = () => this.openCustomize();
    $('btn-settings').onclick = () => this.openPanel('settings');
    $('btn-settings2').onclick = () => this.openPanel('settings');
    $('btn-title').onclick = () => { this.closePanels(); this.toTitle(); };
    document.querySelectorAll('[data-close]').forEach(b => b.onclick = () => this.closePanels());
    $('ctx-reload').onclick = () => { store.set('settings', { ...this.settings, quality: 'low' }); location.reload(); };
    document.addEventListener('pointerlockchange', () => {
      if (!document.pointerLockElement && this.state === 'play' && !IS_TOUCH && !this.mapOpen) this.pause();
    });
    addEventListener('keydown', e => {
      if (e.code === 'Escape' && this.state === 'paused' && !document.querySelector('.panel.show')) this.play();
      if (e.code === 'KeyH' && this.state === 'play') $('help').classList.toggle('show');
    });
    // settings
    const q = $('set-quality'), hr = $('set-hour'), ck = $('set-clock'), wt = $('set-weather'), se = $('set-sens'), iv = $('set-invert'), vo = $('set-volume');
    q.value = this.settings.quality; hr.value = this.hour; ck.checked = this.settings.clock; wt.value = this.settings.weather;
    se.value = this.settings.sens; iv.checked = this.settings.invertY; vo.value = this.settings.volume;
    const save = () => {
      const oldQ = this.settings.quality;
      Object.assign(this.settings, { quality: q.value, hour: +hr.value, clock: ck.checked, weather: +wt.value, sens: +se.value, invertY: iv.checked, volume: +vo.value });
      this.hour = +hr.value;
      store.set('settings', this.settings);
      if (oldQ !== q.value) { this.preset = this.pickPreset(); this.setShadowSize(this.preset.shadow); }
      this.applySettings();
    };
    [q, hr, ck, wt, se, iv, vo].forEach(el => el.oninput = save);
    // touch buttons
    const tb = (id, code) => { const el = $(id); if (!el) return; el.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); this.input.hold(code, true); }); el.addEventListener('pointerup', () => this.input.hold(code, false)); el.addEventListener('pointercancel', () => this.input.hold(code, false)); };
    tb('t-jump', 'Space'); tb('t-throw', 'Throw'); tb('t-build', 'KeyB'); tb('t-slide', 'Slide'); tb('t-use', 'KeyE'); tb('t-map', 'KeyM'); tb('t-pause', 'Pause'); tb('t-drink', 'Drink');
    // build palette
    const pal = $('palette');
    pal.innerHTML = PIECES.map((p, i) => `<button data-i="${i}"><b>${i + 1}</b>${p.label}</button>`).join('');
    pal.querySelectorAll('button').forEach(b => b.addEventListener('pointerdown', e => { e.stopPropagation(); this.statues.sel = +b.dataset.i; }));
    $('t-place').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); this.input.press('Place'); });
    $('t-undo').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); this.input.press('KeyZ'); });
  }
  applySettings() {
    this.input.sens = this.settings.sens; this.input.invertY = this.settings.invertY;
    this.sfxEngine.volume = this.settings.volume;
    this.snowfall.setAmount(this.preset.snow * (0.25 + this.settings.weather * 0.9));
    this.renderScale = 1;
    this.resize();
  }
  openPanel(id) { this.closePanels(); $(id).classList.add('show'); }
  closePanels() {
    document.querySelectorAll('.panel.show').forEach(p => p.classList.remove('show'));
    if (this.customizing) { this.customizing = false; this.player.setLook(this.look); }
  }
  openCustomize() {
    this.openPanel('customize'); this.customizing = true;
    const box = $('custom-rows');
    const label = { parka: 'Parka', hat: 'Beanie', skin: 'Skin', pants: 'Snow pants', scarf: 'Scarf' };
    box.innerHTML = Object.keys(LOOKS).map(k => `<div class="row"><span>${label[k]}</span><div class="sw">${LOOKS[k].map((c, i) => `<button data-k="${k}" data-i="${i}" style="--c:${c}" class="${this.look[k] === i ? 'on' : ''}"></button>`).join('')}</div></div>`).join('');
    box.querySelectorAll('button').forEach(b => b.onclick = () => {
      this.look[b.dataset.k] = +b.dataset.i; store.set('look', this.look); this.player.setLook(this.look); this.net?.sendLook();
      box.querySelectorAll(`button[data-k="${b.dataset.k}"]`).forEach(x => x.classList.toggle('on', x === b));
    });
  }

  resize() {
    const p = this.preset; if (!p) return;
    const w = innerWidth, h = innerHeight;
    let dpr = Math.min(devicePixelRatio || 1, p.dpr) * (this.renderScale || 1);
    if (w * h * dpr * dpr > p.maxPx) dpr = Math.sqrt(p.maxPx / (w * h));
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
    this.snowfall.mat.uniforms.uPx.value = h * dpr / 900;
  }

  // ---------------------------------------------------------------- loop
  loop() {
    const tick = () => {
      requestAnimationFrame(tick);
      const dt = Math.min(0.05, this.clock.getDelta());
      this.step(dt);
    };
    requestAnimationFrame(tick);
  }

  step(dt) {
    const t0 = performance.now();
    U.uTime.value += dt;
    if (this.settings.clock && this.state !== 'loading') this.hour = (this.hour + dt / 60 * (24 / 48)) % 24; // a day lasts 48 minutes
    const sky = this.sky.setTime(this.hour, this.settings.weather);
    const inp = this.input;

    if (this.state === 'play') this.updatePlay(dt);
    else if (this.state === 'title') this.updateTitle(dt);
    else if (this.customizing) this.updateCustomizeCam(dt);
    this.drinking?.filter(this.state === 'play' || this.state === 'paused');

    // NPCs and props run everywhere so the title flyover is alive
    this.students.update(dt, this.player);
    this.net?.update(dt);
    this.snowballs.update(dt);
    this.wildcats.update(dt);
    // speech bubbles
    for (const s of this.students.list) if (s.bubble) {
      s.bubble.t -= dt;
      const v = s.pos.clone().setY(s.pos.y + 2.2).project(this.camera);
      const el = s.bubble.el;
      if (s.bubble.t <= 0 || v.z > 1) { el.remove(); s.bubble = null; continue; }
      el.style.transform = `translate(${(v.x * 0.5 + 0.5) * innerWidth}px, ${(-v.y * 0.5 + 0.5) * innerHeight}px) translate(-50%, -100%)`;
      el.style.opacity = Math.min(1, s.bubble.t * 2);
    }

    // shadows follow the camera focus, snapped to texels
    const focus = this.state === 'play' || this.customizing ? this.player.pos : this.camFocus || this.player.pos;
    const sd = U.uSunDir.value;
    const texel = this.shadowR * 2 / this.shadowSize;
    const fx = Math.round(focus.x / texel) * texel, fz = Math.round(focus.z / texel) * texel;
    this.sun.target.position.set(fx, focus.y, fz);
    this.sun.position.set(fx + sd.x * 400, focus.y + sd.y * 400, fz + sd.z * 400);
    this.sun.shadow.intensity = THREE.MathUtils.smoothstep(sky.sun.y, 0.0, 0.08) * (1 - sky.night * 0.6);
    if (!this.flying) this.trees.update(focus);
    // snowbank chunks are knee high: past 900 m the haze has them
    for (const m of this.bankMeshes.children) { const c = m.geometry.boundingSphere; m.visible = Math.hypot(c.center.x - this.camera.position.x, c.center.z - this.camera.position.z) - c.radius < 900; }
    U.uCamPos.value.copy(this.camera.position);
    inp.endFrame();
    this.renderer.render(this.scene, this.camera);
    this.frameMs = performance.now() - t0;
    this.autoQuality(dt);
  }

  updatePlay(dt) {
    const inp = this.input, P = this.player;
    if (inp.was('Pause')) { this.pause(); return; }
    // blacked out: nothing happens until you come to
    if (this.drinking.update(dt, inp)) { P.updateCamera(this.camera, dt); this.hud.prompt(null); return; }
    // modes
    if (inp.was('KeyB')) { this.building = !this.building; $('palette-wrap').classList.toggle('show', this.building); document.body.classList.toggle('building', this.building); }
    if (inp.was('KeyM')) this.toggleMap();
    if (inp.was('KeyT')) { this.hour = (this.hour + 2) % 24; this.hud.toast(`It is now ${fmtHour(this.hour)}`); }
    const sling = this.slingshot && !this.building ? this.slingshot.update(dt, inp) : { prompt: null, flying: false };
    this.flying = sling.flying;
    const ski = this.skis && !this.building && !sling.flying && !(sling.prompt && !this.skis.on) ? this.skis.update(dt, inp) : { prompt: null, active: false };
    if (!sling.flying && !ski.active) P.update(dt, inp, { build: this.building });
    // throwing
    if (!this.building && !sling.flying && !ski.active && (inp.was('Mouse0') || inp.was('Throw')) && P.throwT <= 0.25) {
      P.throwT = 1;
      setTimeout(() => {
        const from = P.pos.clone().add(new THREE.Vector3(0, 1.75, 0));
        const right = new THREE.Vector3(Math.cos(P.camYaw), 0, -Math.sin(P.camYaw));
        from.addScaledVector(right, 0.25);
        const target = this.crosshairTarget();
        const v = ballistic(from, target, 22);
        this.snowballs.throw(from, v.clone().normalize(), v.length(), 'player');
        this.net?.sendThrow(from, v);
        this.sfx('throw');
      }, 120);
    }
    this.statues.update(this.camera, inp, this.building);
    if (this.building && this._palSel !== this.statues.sel) { this._palSel = this.statues.sel; document.querySelectorAll('#palette button').forEach((b, i) => b.classList.toggle('on', i === this.statues.sel)); }
    // elevator
    let prompt = null;
    if (this.meem && !sling.flying && !sling.prompt && !ski.active && !ski.prompt) {
      const dDoor = P.pos.distanceTo(this.meem.door);
      const onRoof = P.pos.y > this.meem.roofY - 1 && Math.hypot(P.pos.x - this.meem.roof.x, P.pos.z - this.meem.roof.z) < 40;
      if (dDoor < 4) prompt = IS_TOUCH ? 'Tap USE: elevator to the ME-EM roof' : 'Press E: elevator to the ME-EM roof';
      if (onRoof && Math.hypot(P.pos.x - this.meem.roof.x, P.pos.z - this.meem.roof.z) < 4) prompt = IS_TOUCH ? 'Tap USE: ride back down' : 'Press E: ride back down (or just jump)';
      if (inp.was('KeyE') && dDoor < 4) this.fadeTeleport(this.meem.roof, P.camYaw, 'ME-EM roof', 'Pick an edge, or take the slingshot. The snow is deep. Probably.');
      else if (inp.was('KeyE') && onRoof && Math.hypot(P.pos.x - this.meem.roof.x, P.pos.z - this.meem.roof.z) < 4) this.fadeTeleport(this.meem.door, P.camYaw, 'Ground floor', '');
    }
    if (sling.prompt) prompt = sling.prompt;
    else if (ski.prompt) prompt = ski.prompt;
    if (this.husky && P.pos.distanceTo(this.husky) < 4.5) prompt = prompt || 'The Husky · est. 2014 · Anatomically correct. Yes, really.';
    this.hud.prompt(this.building ? null : prompt);
    // camera
    P.updateCamera(this.camera, dt);
    this.drinking.applyCamera(this.camera);
    if (this.shake > 0) { this.shake -= dt; this.camera.position.y += (Math.random() - 0.5) * this.shake * 0.4; this.camera.position.x += (Math.random() - 0.5) * this.shake * 0.3; }
    this.hud.update(performance.now(), P, P.camYaw);
    if (this.mapOpen) this.hud.drawFullMap(P);
  }

  // Where the crosshair points: march the camera ray until it meets a target, the ground or a building.
  crosshairTarget() {
    const o = this.camera.position.clone(), d = new THREE.Vector3(); this.camera.getWorldDirection(d);
    const p = new THREE.Vector3(), tmp = [];
    const start = Math.max(0.5, o.distanceTo(this.player.pos) - 0.5);
    for (let s = start; s < 90; s += 0.3) {
      p.copy(o).addScaledVector(d, s);
      if (this.students.hitTest(p, 'player') || this.wildcats.hitTest(p) || this.net?.hitTest(p, 'aim')) return p.clone();
      if (p.y < this.terrain.heightAt(p.x, p.z) + this.banks.snowAt(p.x, p.z)) return p.clone();
      for (const c of this.buildings.near(p.x, p.z, tmp)) if (p.y < c.top && p.y > c.bottom && pointIn(c.ring, p.x, p.z)) return p.clone();
    }
    return o.addScaledVector(d, 60);
  }

  toggleMap() {
    this.mapOpen = !this.mapOpen;
    $('fullmap').classList.toggle('show', this.mapOpen);
  }

  fadeTeleport(to, yaw, title, sub) {
    const f = $('fade'); f.classList.add('show');
    this.player.frozen = true;
    this.sfx('ding');
    setTimeout(() => {
      this.player.teleport(to.x, to.z, to.y + 0.05);
      this.player.camYaw = yaw;
      f.classList.remove('show'); this.player.frozen = false;
      if (title) this.hud.banner(title, sub);
    }, 700);
  }

  updateTitle(dt) {
    const f = this.fly; if (!f || !f.pts.length) return;
    f.t += dt;
    const D = 9;
    if (f.t > D) { f.t = 0; f.i = (f.i + 1) % f.pts.length; }
    const p = f.pts[f.i];
    const a = f.i * 1.7 + f.t * 0.09;
    const k = f.t / D;
    this.camera.position.set(p.c.x + Math.sin(a) * p.r, p.c.y + p.h * (1 - 0.25 * k), p.c.z + Math.cos(a) * p.r);
    this.camera.lookAt(p.c);
    this.camFocus = p.c;
    this.player.char.root.visible = true;
    this.player.update(0, this.input);
    const fade = $('title-fade'); if (fade) fade.style.opacity = f.t < 0.6 ? 1 - f.t / 0.6 : f.t > D - 0.6 ? (f.t - (D - 0.6)) / 0.6 : 0;
  }
  updateCustomizeCam(dt) {
    const P = this.player;
    const a = P.yaw + Math.PI + Math.sin(performance.now() * 0.0004) * 0.5;
    this.camera.position.set(P.pos.x - Math.sin(a) * 3.2, P.pos.y + 1.4, P.pos.z - Math.cos(a) * 3.2);
    this.camera.lookAt(P.pos.x, P.pos.y + 1.0, P.pos.z);
    poseCharacter(P.char, performance.now() * 0.002, 0.15, {});
  }

  autoQuality(dt) {
    if (this.settings.quality !== 'auto' || this.state !== 'play') return;
    this.fpsAcc = (this.fpsAcc || 0) + dt; this.fpsN = (this.fpsN || 0) + 1;
    if (this.fpsAcc < 2) return;
    const avg = this.fpsAcc / this.fpsN; this.fpsAcc = 0; this.fpsN = 0;
    const old = this.renderScale || 1;
    if (avg > 1 / 50) this.renderScale = Math.max(0.55, old - 0.1);
    else if (avg < 1 / 58 && old < 1) this.renderScale = Math.min(1, old + 0.05);
    if (this.renderScale !== old) this.resize();
  }

  renderOnce(dt) { this.step(dt); }

  // ---------------------------------------------------------------- debug handles
  installDebug() {
    const g = this;
    window.dbg = {
      game: g, THREE,
      tp(x, z, yaw) { g.player.teleport(x, z); if (yaw != null) g.player.camYaw = yaw; return g.player.pos; },
      look(yaw, pitch = 0.15, dist) { g.player.camYaw = yaw; g.player.camPitch = pitch; if (dist) g.player.camDist = dist; },
      cam(x, y, z, tx, ty, tz) { g.state = 'debugcam'; g.camera.position.set(x, y, z); g.camera.lookAt(tx, ty, tz); g.camFocus = new THREE.Vector3(tx, ty, tz); },
      time(h) { g.hour = h; g.settings.clock = false; },
      play() { g.play(); g.state = 'play'; },
      step(n = 1, dt = 1 / 60) { for (let i = 0; i < n; i++) g.step(dt); },
      layers() { return g.scene.children.map(c => c.name || c.type); },
      toggle(name, on) { g.scene.traverse(o => { if (o.name === name || o.name?.startsWith(name)) o.visible = on ?? !o.visible; }); },
      bench(n = 60) {
        const r = g.renderer, gl = r.getContext(), px = new Uint8Array(4);
        g.renderer.render(g.scene, g.camera); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
        const t0 = performance.now();
        for (let i = 0; i < n; i++) g.renderer.render(g.scene, g.camera);
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
        const ms = (performance.now() - t0) / n;
        return { ms: +ms.toFixed(2), calls: r.info.render.calls, tris: r.info.render.triangles, glError: gl.getError(), px: r.getPixelRatio() * innerWidth * r.getPixelRatio() * innerHeight };
      },
      landmarks() { return g.landmarkInfo; },
      spots() { return g.spots; },
      where() { const p = g.player.pos; return { x: +p.x.toFixed(1), y: +p.y.toFixed(1), z: +p.z.toFixed(1), yaw: +g.player.camYaw.toFixed(2), place: g.hud.placeAt(p.x, p.z)?.n }; },
      building(id) { return g.buildings.byId.get(String(id)); },
      // orbit camera around a building: angle in degrees from south (0 = looking north at the south face)
      view(id, dist = 80, height = 20, angleDeg = 0) {
        const b = g.buildings.byId.get(String(id)); if (!b) return null;
        const cx = b.ring.reduce((s, p) => s + p[0], 0) / b.ring.length, cz = b.ring.reduce((s, p) => s + p[1], 0) / b.ring.length;
        const a = angleDeg * Math.PI / 180;
        const x = cx + Math.sin(a) * dist, z = cz + Math.cos(a) * dist;
        const y = Math.max(g.terrain.heightAt(x, z) + 1.7, b.p + height);
        dbg.cam(x, y, z, cx, b.p + Math.min(b.h * 0.4, height), cz);
        return { cx: +cx.toFixed(1), cz: +cz.toFixed(1), pad: b.p, h: b.h };
      },
      // stand a person at (x, z) looking toward (tx, tz) at eye height
      eye(x, z, tx, tz, up = 0) {
        const y = g.terrain.heightAt(x, z) + 1.65;
        dbg.cam(x, y, z, tx, y + up, tz);
      },
    };
  }
}

function edgeDist(R, x, z) {
  let best = 1e9;
  for (let i = 0, j = R.length - 1; i < R.length; j = i++) {
    const ax = R[j][0], az = R[j][1], dx = R[i][0] - ax, dz = R[i][1] - az, L2 = dx * dx + dz * dz || 1e-9;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2));
    best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t));
  }
  return best;
}

function fmtHour(h) { const hh = Math.floor(h), mm = Math.floor((h - hh) * 60); const ap = hh >= 12 ? 'PM' : 'AM'; return `${((hh + 11) % 12) + 1}:${String(mm).padStart(2, '0')} ${ap}`; }

const game = new Game();
window.__game = game;
game.boot().catch(e => {
  console.error(e);
  const el = $('load-err'); el.textContent = 'Something went wrong while building campus: ' + (e?.message || e); el.classList.add('show');
});
