// Drinking: F chugs a beer. Drinks wear off one at a time; 6+ makes the view wobble, 12 blacks you out
// for a minute and you wake up somewhere random on campus.
export const WOBBLE_AT = 6;
export const BLACKOUT_AT = 12;
const WEAR_OFF = 75;       // seconds for one drink to wear off
const CHUG = 1.6;          // seconds to finish a beer (cooldown between drinks)
const BLACKOUT = 60;       // seconds of black screen

export class Drinking {
  constructor(game) {
    this.g = game;
    this.level = 0;        // drinks in the system
    this.wearT = 0;        // time until the oldest drink wears off
    this.chugT = 0;
    this.blackoutT = 0;
    this.t = 0;
    this.wobble = 0;       // smoothed 0..1 effect strength
    this.el = document.getElementById('blackout');
    this.countEl = document.getElementById('c-beers');
  }

  get blackedOut() { return this.blackoutT > 0; }

  drink() {
    const g = this.g;
    if (this.chugT > 0 || this.blackedOut || g.flying || g.building) return;
    this.chugT = CHUG;
    if (this.level === 0) this.wearT = WEAR_OFF;
    const n = ++this.level;
    g.sfx('gulp');
    if (n >= BLACKOUT_AT) { this.pendingBlackout = true; return; } // finish the can, then lights out
    const lines = { [WOBBLE_AT]: 'The ground is getting opinions.', 9: 'Walking is now a group project.', 11: 'One more would be a mistake.' };
    if (n === WOBBLE_AT) g.hud.banner('Feeling it', lines[n]);
    else g.hud.toast(lines[n] ? `Beer ${n} · ${lines[n]}` : `Beer ${n} down`);
  }

  startBlackout() {
    this.pendingBlackout = false;
    this.g.player.chugU = 0;
    if (this.g.player.char.can) this.g.player.char.can.visible = false;
    this.blackoutT = BLACKOUT;
    this.g.player.frozen = true;
    this.g.player.vel.set(0, 0, 0);
    this.el?.classList.add('show');
  }

  endBlackout() {
    const g = this.g, P = g.player;
    this.blackoutT = 0;
    this.level = WOBBLE_AT - 1; this.wearT = WEAR_OFF; // still rough, but not wobbling
    this.wobble = 0;
    if (g.skis?.on) g.skis.setOn(false);
    const spot = this.randomSpot();
    P.teleport(spot[0], spot[1]);
    P.camYaw = P.yaw = Math.random() * Math.PI * 2;
    P.frozen = false;
    this.el?.classList.remove('show');
    const place = g.hud.placeAt?.(spot[0], spot[1]);
    g.hud.banner('You wake up…', place?.n ? `…somewhere near ${place.n}. No idea how.` : '…somewhere on campus. No idea how.', 5000);
  }

  // A random walkable point on campus: prefer paths, never inside buildings, rinks or the canal.
  randomSpot() {
    const g = this.g, [x0, z0, x1, z1] = g.ground.rect;
    // keep away from the very edge of the mapped area
    const mx = (x1 - x0) * 0.08, mz = (z1 - z0) * 0.08;
    const pick = () => [x0 + mx + Math.random() * (x1 - x0 - 2 * mx), z0 + mz + Math.random() * (z1 - z0 - 2 * mz)];
    for (let i = 0; i < 400; i++) { const p = pick(); if (g.isOnPath(p[0], p[1]) && !g.blockedAt(p[0], p[1])) return p; }
    for (let i = 0; i < 400; i++) { const p = pick(); if (!g.blockedAt(p[0], p[1])) return p; }
    const sp = g.spawnPoint(); return [sp[0], sp[1]];
  }

  // Called every frame during play. Returns true while blacked out (the rest of play should pause).
  update(dt, inp) {
    this.t += dt;
    if (this.blackedOut) {
      this.blackoutT -= dt;
      const s = Math.ceil(Math.max(0, this.blackoutT));
      const sub = this.el?.querySelector('.s'); if (sub) sub.textContent = `${s}s`;
      if (this.blackoutT <= 0) this.endBlackout();
      return this.blackedOut;
    }
    if (this.chugT > 0) this.chugT = Math.max(0, this.chugT - dt);
    this.g.player.chugU = this.chugT > 0 ? 1 - this.chugT / CHUG : 0;
    if (this.pendingBlackout && this.chugT <= 0) { this.startBlackout(); return true; }
    if (inp.was('KeyF') || inp.was('Drink')) this.drink();
    if (this.level > 0 && (this.wearT -= dt) <= 0) {
      this.level--; this.wearT = WEAR_OFF;
      if (this.level === WOBBLE_AT - 1) this.g.hud.toast('Sobering up. The ground holds still again.');
    }
    // wobble ramps from 0 at 6 drinks to full at 11
    const target = this.level >= WOBBLE_AT ? (this.level - WOBBLE_AT + 1) / (BLACKOUT_AT - WOBBLE_AT) : 0;
    this.wobble += (target - this.wobble) * Math.min(1, dt * 1.5);
    if (this.countEl) this.countEl.textContent = this.level;
    return false;
  }

  // Sway the camera after the player has placed it. Also nudges walking sideways via player.drunkSway.
  applyCamera(camera) {
    const w = this.wobble, t = this.t, P = this.g.player;
    P.drunkSway = w * (Math.sin(t * 0.9) * 0.6 + Math.sin(t * 2.3 + 1) * 0.25);
    if (w < 0.001) return;
    camera.position.x += Math.sin(t * 0.7) * 0.25 * w;
    camera.position.y += Math.sin(t * 1.3 + 2) * 0.12 * w;
    camera.rotateZ(Math.sin(t * 0.8) * 0.09 * w + Math.sin(t * 2.1) * 0.025 * w);
    camera.rotateX(Math.sin(t * 1.1 + 0.5) * 0.03 * w);
  }

  // Screen-space smear, applied to the canvas (cleared outside play).
  filter(active) {
    const w = active ? this.wobble : 0;
    const css = w > 0.01 ? `blur(${(w * 1.4).toFixed(2)}px) saturate(${(1 + w * 0.35).toFixed(2)}) hue-rotate(${(Math.sin(this.t * 0.6) * 10 * w).toFixed(1)}deg)` : '';
    if (css !== this._css) { this._css = css; this.g.renderer.domElement.style.filter = css; }
  }

  reset() {
    this.level = 0; this.wobble = 0; this.chugT = 0; this.pendingBlackout = false; this.g.player.chugU = 0;
    if (this.blackedOut) { this.blackoutT = 0; this.g.player.frozen = false; this.el?.classList.remove('show'); }
  }
}
