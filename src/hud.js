// HUD: painted minimap (one canvas, blitted rotated each frame), full map, place names and banners, prompts.
import { undm, pointIn, ringArea } from './data.js';

const IMPORTANT = new Map([
  ['R L Smith Mechanical Engineering-Engineering Mechanics Building', 'ME-EM'],
  ['Electrical Energy Resources Center', 'EERC'],
  ['Minerals and Materials Engineering Building', 'M&M'],
  ['H-STEM', 'H-STEM'],
  ['J R Van Pelt Library', 'Van Pelt Library'],
  ['Student Development Complex', 'Student Development Complex'],
  ['Administration Building', 'Administration Building'],
  ['Wadsworth Hall', 'Wadsworth Hall'],
  ['Douglass Houghton Hall', 'Douglass Houghton Hall'],
  ['East Hall', 'East Hall'],
  ['West McNair Hall', 'McNair Hall'],
  ['East McNair Hall', 'McNair Hall'],
  ['Hillside Place', 'Hillside Place'],
  ["Prince's Point", "Prince's Point"],
  ['Husky Plaza', 'Husky Plaza'],
  ['Walker Lawn', 'Walker Lawn'],
  ['Black Rink', 'Black Rink'], ['Gold Rink', 'Gold Rink'], ['Silver Rink', 'Silver Rink'],
  ['Chang K Park Center For Student Wellness', 'The Hole'],
  ['Memorial Union Building', 'the MUB'],
  ['Sherman Field', 'Sherman Field'],
  ['Houghton County Courthouse', 'Houghton County Courthouse'],
  ['Douglass House', 'Douglass House'],
  ['Continental Fire Company Building', 'Continental Fire Co.'],
  ['The Vault Hotel Houghton', 'The Vault Hotel'],
  ['Trinity Episcopal Church', 'Trinity Episcopal Church'],
  ['Michigan Tech Lakeshore Center', 'Lakeshore Center'],
  ['Gateway Apartments', 'Gateway Apartments'],
  ['John J MacInnes Student Ice Arena', 'MacInnes Ice Arena'],
]);
const SUBTITLES = {
  'The Hole': 'Future Chang K Park Center for Student Wellness · opening 2027 (allegedly)',
  'ME-EM': 'Elevator to the roof at the main entrance',
  'Husky Plaza': 'Say hi to the Husky',
  "Prince's Point": 'Portage Lake, frozen solid',
  'Black Rink': 'Broomball · press C to belly-slide', 'Gold Rink': 'Broomball · press C to belly-slide', 'Silver Rink': 'Broomball · press C to belly-slide',
};

export class Hud {
  constructor(game, grounds) {
    this.game = game;
    this.el = (id) => document.getElementById(id);
    // the map spans every painted region; ground between them is plain snow
    const R = grounds.map(p => p.rect);
    const x0 = Math.min(...R.map(r => r[0])), z0 = Math.min(...R.map(r => r[1])), x1 = Math.max(...R.map(r => r[2])), z1 = Math.max(...R.map(r => r[3]));
    this.rect = [x0, z0, x1, z1];
    // the map canvas: ground downscaled + buildings
    const W = 2600, H = Math.round(W * (z1 - z0) / (x1 - x0));
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const c = cv.getContext('2d');
    const sx = W / (x1 - x0), sz = H / (z1 - z0);
    c.fillStyle = '#f4f7fc'; c.fillRect(0, 0, W, H);
    for (const { canvas, rect: r } of grounds) c.drawImage(canvas, (r[0] - x0) * sx, (r[1] - z0) * sz, (r[2] - r[0]) * sx, (r[3] - r[1]) * sz);
    c.fillStyle = 'rgba(244,247,252,0.25)'; c.fillRect(0, 0, W, H);
    for (const b of game.buildings.list) {
      c.beginPath(); b.ring.forEach(([x, z], i) => i ? c.lineTo((x - x0) * sx, (z - z0) * sz) : c.moveTo((x - x0) * sx, (z - z0) * sz)); c.closePath();
      c.fillStyle = IMPORTANT.has(b.n) ? '#1f2633' : '#56606e'; c.fill();
    }
    this.mapCanvas = cv; this.msx = sx; this.msz = sz;
    // full map with labels
    this.full = this.el('fullmap-canvas');
    if (this.full) {
      this.full.width = W; this.full.height = H;
      const f = this.full.getContext('2d'); f.drawImage(cv, 0, 0);
      f.font = '700 22px Archivo, sans-serif'; f.textAlign = 'center';
      const done = new Set(), boxes = [], order = [...IMPORTANT.keys()];
      for (const n of game.world.names.filter(n => IMPORTANT.has(n.n)).sort((a, b) => order.indexOf(a.n) - order.indexOf(b.n))) {
        const label = IMPORTANT.get(n.n); if (!label || done.has(label)) continue; done.add(label);
        const r = undm(n.r); const cx = r.reduce((s, p) => s + p[0], 0) / r.length, cz = r.reduce((s, p) => s + p[1], 0) / r.length;
        // most important first; a label that would cover another is left off
        const lw = f.measureText(label).width / 2, lx = (cx - x0) * sx, ly = (cz - z0) * sz;
        if (boxes.some(([a, b, w]) => Math.abs(a - lx) < w + lw && Math.abs(b - ly) < 22)) continue;
        boxes.push([lx, ly, lw]);
        f.lineWidth = 5; f.strokeStyle = 'rgba(244,247,252,0.9)'; f.strokeText(label, (cx - x0) * sx, (cz - z0) * sz);
        f.fillStyle = '#10151f'; f.fillText(label, (cx - x0) * sx, (cz - z0) * sz);
      }
    }
    this.mini = this.el('minimap'); this.mctx = this.mini?.getContext('2d');
    // place-name lookup grid (25 m)
    this.names = game.world.names.map(n => { const r = undm(n.r); return { n: n.n, ring: r, area: Math.abs(ringArea(r)), k: n.k }; });
    this.grid = new Map();
    for (const n of this.names) {
      const xs = n.ring.map(p => p[0]), zs = n.ring.map(p => p[1]);
      for (let i = Math.floor(Math.min(...xs) / 25); i <= Math.floor(Math.max(...xs) / 25); i++)
        for (let j = Math.floor(Math.min(...zs) / 25); j <= Math.floor(Math.max(...zs) / 25); j++) {
          const k = i * 10000 + j; let a = this.grid.get(k); if (!a) this.grid.set(k, a = []); a.push(n);
        }
    }
    this.place = null; this.placeT = 0; this.bannerT = 0; this.lastBanner = '';
    this.lastPlaceCheck = 0;
  }

  placeAt(x, z, buf = { best: null }) {
    buf.best = null;
    const a = this.grid.get(Math.floor(x / 25) * 10000 + Math.floor(z / 25));
    if (a) for (const n of a) if ((!buf.best || n.area < buf.best.area) && pointIn(n.ring, x, z)) buf.best = n;
    return buf.best;
  }

  banner(title, sub = '', ms = 3200) {
    const b = this.el('banner'); if (!b) return;
    b.querySelector('.t').textContent = title; b.querySelector('.s').textContent = sub;
    b.classList.remove('show'); void b.offsetWidth; b.classList.add('show');
    clearTimeout(this._bt); this._bt = setTimeout(() => b.classList.remove('show'), ms);
  }
  toast(msg, ms = 2200) {
    const t = this.el('toast'); if (!t) return;
    t.textContent = msg; t.classList.add('show');
    clearTimeout(this._tt); this._tt = setTimeout(() => t.classList.remove('show'), ms);
  }
  prompt(msg) {
    const p = this.el('prompt'); if (!p) return;
    if (msg) { p.textContent = msg; p.classList.add('show'); } else p.classList.remove('show');
  }

  update(now, player, camYaw) {
    // place names, 4x a second
    if (now - this.lastPlaceCheck > 250) {
      this.lastPlaceCheck = now;
      const p = this.placeAt(player.pos.x, player.pos.z);
      const label = p ? (IMPORTANT.get(p.n) || p.n) : null;
      const el = this.el('place');
      if (el) el.textContent = label || (player.pos.x < -1050 ? 'Downtown Houghton' : player.pos.x > 1150 ? 'US-41' : 'Michigan Tech');
      if (label && IMPORTANT.has(p.n) && label !== this.lastBanner) {
        this.banner(label, SUBTITLES[label] || '');
      }
      this.lastBanner = label && IMPORTANT.has(p?.n) ? label : (label ? this.lastBanner : '');
      if (!label) this.lastBanner = '';
    }
    // minimap blit
    const m = this.mctx; if (!m) return;
    const S = this.mini.width, R = S / 2;
    m.save();
    m.clearRect(0, 0, S, S);
    m.beginPath(); m.arc(R, R, R - 2, 0, Math.PI * 2); m.clip();
    m.fillStyle = '#f4f7fc'; m.fillRect(0, 0, S, S);
    m.translate(R, R);
    m.rotate(camYaw);
    const scale = 1.6; // map pixels per screen pixel inverse
    const mx = (player.pos.x - this.rect[0]) * this.msx, mz = (player.pos.z - this.rect[1]) * this.msz;
    m.scale(scale, scale);
    m.drawImage(this.mapCanvas, -mx, -mz);
    m.restore();
    // arrow (player facing relative to camera)
    m.save(); m.translate(R, R); m.rotate(camYaw - player.yaw);
    m.fillStyle = '#ffcd00'; m.strokeStyle = '#10151f'; m.lineWidth = 2;
    m.beginPath(); m.moveTo(0, -9); m.lineTo(6.5, 7); m.lineTo(0, 3.5); m.lineTo(-6.5, 7); m.closePath(); m.fill(); m.stroke();
    m.restore();
    // north tick
    m.save(); m.translate(R, R); m.rotate(camYaw);
    m.fillStyle = '#10151f'; m.font = '800 11px Archivo, sans-serif'; m.textAlign = 'center'; m.textBaseline = 'middle';
    m.fillText('N', 0, -R + 11);
    m.restore();
  }

  drawFullMap(player) {
    const f = this.full?.getContext('2d'); if (!f) return;
    // redraw the base, then the player marker
    if (!this._fullBase) { this._fullBase = document.createElement('canvas'); this._fullBase.width = this.full.width; this._fullBase.height = this.full.height; this._fullBase.getContext('2d').drawImage(this.full, 0, 0); }
    f.drawImage(this._fullBase, 0, 0);
    const x = (player.pos.x - this.rect[0]) * this.msx, z = (player.pos.z - this.rect[1]) * this.msz;
    f.save(); f.translate(x, z); f.rotate(-player.yaw);
    f.fillStyle = '#ffcd00'; f.strokeStyle = '#10151f'; f.lineWidth = 2.5;
    f.beginPath(); f.moveTo(0, -12); f.lineTo(8, 9); f.lineTo(0, 4); f.lineTo(-8, 9); f.closePath(); f.fill(); f.stroke();
    f.restore();
  }
}
