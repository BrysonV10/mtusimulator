// Tiny synthesized sound effects (no audio files): filtered noise bursts and a couple of tones.
export class Sfx {
  constructor() { this.ctx = null; this.volume = 0.6; }
  unlock() {
    if (this.ctx) { this.ctx.resume?.(); return; }
    try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { this.ctx = null; return; }
    const sr = this.ctx.sampleRate, n = sr * 1.5;
    this.noise = this.ctx.createBuffer(1, n, sr);
    const d = this.noise.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  }
  burst(dur, freq, q, gain, type = 'lowpass', sweep = 0) {
    const c = this.ctx, t = c.currentTime;
    const src = c.createBufferSource(); src.buffer = this.noise;
    const f = c.createBiquadFilter(); f.type = type; f.frequency.setValueAtTime(freq, t); f.Q.value = q;
    if (sweep) f.frequency.exponentialRampToValueAtTime(Math.max(40, freq * sweep), t + dur);
    const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    src.connect(f).connect(g).connect(c.destination); src.start(t, Math.random()); src.stop(t + dur + 0.05);
  }
  tone(freq, dur, gain, type = 'sine', t0 = 0) {
    const c = this.ctx, t = c.currentTime + t0;
    const o = c.createOscillator(); o.type = type; o.frequency.value = freq;
    const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0005, t + dur);
    o.connect(g).connect(c.destination); o.start(t); o.stop(t + dur + 0.05);
  }
  play(name, vol = 1) {
    if (!this.ctx || this.volume <= 0) return;
    const v = vol * this.volume;
    switch (name) {
      case 'throw': this.burst(0.18, 1800, 0.8, 0.25 * v, 'bandpass', 0.4); break;
      case 'thud': this.burst(0.16, 900, 1, 0.5 * v, 'lowpass', 0.3); break;
      case 'hit': this.burst(0.2, 1200, 1, 0.7 * v, 'lowpass', 0.3); break;
      case 'pack': this.burst(0.22, 600, 2, 0.6 * v, 'lowpass', 0.5); break;
      case 'knock': this.burst(0.25, 400, 3, 0.8 * v, 'lowpass', 0.4); this.tone(140, 0.25, 0.3 * v, 'triangle'); break;
      case 'slide': this.burst(0.9, 3000, 0.6, 0.18 * v, 'highpass', 0.5); break;
      case 'sploof': this.burst(0.9, 500, 0.7, 1.0 * v, 'lowpass', 0.15); break;
      case 'stretch': this.burst(1.1, 220, 4, 0.35 * v, 'bandpass', 2.2); this.tone(70, 1.1, 0.12 * v, 'sawtooth'); break;
      case 'twang': this.tone(96, 0.7, 0.4 * v, 'sawtooth'); this.tone(48, 0.9, 0.3 * v, 'triangle'); this.burst(0.35, 2400, 0.7, 0.6 * v, 'bandpass', 0.3); break;
      case 'wind': this.burst(4.5, 700, 0.5, 0.35 * v, 'bandpass', 0.35); break;
      case 'gulp': for (let i = 0; i < 4; i++) this.tone(150 + i * 12, 0.16, 0.35 * v, 'sine', i * 0.28); this.burst(1.1, 700, 2, 0.12 * v, 'bandpass', 0.6); break;
      case 'ding': this.tone(880, 0.6, 0.18 * v); this.tone(1320, 0.8, 0.12 * v, 'sine', 0.12); break;
    }
  }
}
