// Snowbound multiplayer server: serves the game files and a WebSocket at /ws. No dependencies.
// Usage: node server/server.mjs [port]   (PORT env also works; default 8080)
//
// The server names every player (people never type their own), relays positions at 10 Hz, relays snowball throws
// so everyone sees them fly, and relays hits. The thrower's client decides a hit (what you see is what you get);
// the server only checks that the target exists and limits how fast anyone can claim hits.
import http from 'node:http';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORT = +(process.argv[2] || process.env.PORT || 8080);
const MAX_PLAYERS = 64;
const TICK_MS = 100;

// ---------------------------------------------------------------------------------------------- names
const ADJ = ['Frosty', 'Sleepy', 'Brave', 'Soggy', 'Toasty', 'Snowy', 'Icy', 'Mighty', 'Fuzzy', 'Sneaky', 'Jolly',
  'Chilly', 'Speedy', 'Grumpy', 'Cozy', 'Wobbly', 'Dizzy', 'Lucky', 'Rowdy', 'Sly', 'Bold', 'Plucky', 'Shivering',
  'Caffeinated', 'Sunny', 'Stormy', 'Slushy', 'Polar', 'Gritty', 'Copper', 'Golden', 'Midnight'];
const NOUN = ['Husky', 'Engineer', 'Yooper', 'Pasty', 'Snowplow', 'Moose', 'Loon', 'Otter', 'Walleye', 'Lake Effect',
  'Icicle', 'Snowdrift', 'Copper Miner', 'Broomballer', 'Skier', 'Thimbleberry', 'Lift Bridge', 'Snowshoe', 'Toboggan',
  'Wolverine', 'Beaver', 'Porcupine', 'Chickadee', 'Blizzard', 'Snow Angel', 'Hockey Puck', 'Mitten', 'Snowball'];
const pick = (a) => a[crypto.randomInt(a.length)];
function makeName() {
  for (let i = 0; i < 50; i++) {
    const n = `${pick(ADJ)} ${pick(NOUN)}`;
    if (![...players.values()].some(p => p.name === n)) return n;
  }
  return `${pick(ADJ)} ${pick(NOUN)} ${crypto.randomInt(10, 100)}`;
}

// ---------------------------------------------------------------------------------------------- static files
const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css',
  '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml',
  '.gz': 'application/octet-stream', '.bin': 'application/octet-stream', '.woff2': 'font/woff2', '.ico': 'image/x-icon',
};
const server = http.createServer((req, res) => {
  let rel;
  try { rel = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch { res.writeHead(400).end(); return; }
  if (rel.endsWith('/')) rel += 'index.html';
  // the repo's mp.json says "no multiplayer" (static hosts, tools/serve.py); this server says yes
  if (rel === '/mp.json') { res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }).end(JSON.stringify({ multiplayer: true, online: players.size })); return; }
  const file = path.join(ROOT, rel);
  // only files inside the project, never dotfiles, the server itself or node_modules
  if (!file.startsWith(ROOT + path.sep) || rel.split('/').some(s => s.startsWith('.')) || /^\/(server|node_modules)\//.test(rel)) {
    res.writeHead(404).end('not found'); return;
  }
  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) { res.writeHead(404).end('not found'); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream', 'Content-Length': st.size, 'Cache-Control': 'no-store' });
    if (req.method === 'HEAD') res.end(); else fs.createReadStream(file).pipe(res);
  });
});

// ---------------------------------------------------------------------------------------------- websocket (RFC 6455, text frames only)
const GUID = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11';
function frame(op, payload) {
  const n = payload.length;
  const head = n < 126 ? Buffer.from([0x80 | op, n]) : n < 65536 ? Buffer.from([0x80 | op, 126, n >> 8, n & 255]) : null;
  if (!head) { const h = Buffer.alloc(10); h[0] = 0x80 | op; h[1] = 127; h.writeBigUInt64BE(BigInt(n), 2); return Buffer.concat([h, payload]); }
  return Buffer.concat([head, payload]);
}
class Conn {
  constructor(sock) {
    this.sock = sock; this.buf = Buffer.alloc(0); this.open = true;
    sock.setNoDelay(true);
    sock.on('data', (d) => this.onData(d));
    sock.on('close', () => this.close());
    sock.on('error', () => this.close());
  }
  send(obj) { if (this.open) this.sock.write(frame(1, Buffer.from(typeof obj === 'string' ? obj : JSON.stringify(obj)))); }
  close(code = 1000) {
    if (!this.open) return;
    this.open = false;
    try { this.sock.end(frame(8, Buffer.from([code >> 8, code & 255]))); } catch {}
    this.onclose?.();
  }
  onData(d) {
    this.buf = Buffer.concat([this.buf, d]);
    if (this.buf.length > 1 << 16) { this.close(1009); return; }
    while (this.buf.length >= 2) {
      const b0 = this.buf[0], b1 = this.buf[1], op = b0 & 15, masked = b1 & 128;
      let len = b1 & 127, off = 2;
      if (len === 126) { if (this.buf.length < 4) return; len = this.buf.readUInt16BE(2); off = 4; }
      else if (len === 127) { this.close(1009); return; }
      if (!masked || !(b0 & 128)) { this.close(1002); return; } // clients must mask; no fragmentation
      if (this.buf.length < off + 4 + len) return;
      const mask = this.buf.subarray(off, off + 4), data = Buffer.from(this.buf.subarray(off + 4, off + 4 + len));
      for (let i = 0; i < len; i++) data[i] ^= mask[i & 3];
      this.buf = this.buf.subarray(off + 4 + len);
      if (op === 1) this.onmessage?.(data.toString('utf8'));
      else if (op === 8) { this.close(); return; }
      else if (op === 9) this.sock.write(frame(10, data));
    }
  }
}

// ---------------------------------------------------------------------------------------------- game state
const players = new Map(); // id -> player
let nextId = 1;
const num = (v, lo, hi) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : 0);
const r2 = (v) => Math.round(v * 100) / 100;
const cleanLook = (l) => {
  const o = {};
  if (l && typeof l === 'object') for (const k of ['parka', 'hat', 'skin', 'pants', 'scarf']) o[k] = Math.floor(num(l[k], 0, 9));
  return o;
};
const pub = (p) => ({ id: p.id, name: p.name, look: p.look, hits: p.hits });
function broadcast(obj, except) {
  const s = JSON.stringify(obj);
  for (const p of players.values()) if (p !== except) p.conn.send(s);
}

server.on('upgrade', (req, sock) => {
  const key = req.headers['sec-websocket-key'];
  if (new URL(req.url, 'http://x').pathname !== '/ws' || !key || req.headers.upgrade?.toLowerCase() !== 'websocket') { sock.destroy(); return; }
  if (players.size >= MAX_PLAYERS) { sock.end('HTTP/1.1 503 Service Unavailable\r\n\r\n'); return; }
  const accept = crypto.createHash('sha1').update(key + GUID).digest('base64');
  sock.write(`HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${accept}\r\n\r\n`);
  const conn = new Conn(sock);
  const p = { id: nextId++, name: makeName(), look: {}, s: null, conn, hits: 0, seen: Date.now(), budget: 0, hitBudget: 0, lastThrow: 0 };
  players.set(p.id, p);
  conn.send({ t: 'welcome', id: p.id, name: p.name, players: [...players.values()].filter(q => q !== p).map(pub) });
  broadcast({ t: 'join', ...pub(p) }, p);
  log(`+ ${p.name} (#${p.id}), ${players.size} online`);

  conn.onclose = () => {
    if (!players.delete(p.id)) return;
    broadcast({ t: 'leave', id: p.id });
    log(`- ${p.name} (#${p.id}), ${players.size} online`);
  };
  conn.onmessage = (txt) => {
    p.seen = Date.now();
    if (++p.budget > 40) return; // per tick; a client sends ~1-3
    let m; try { m = JSON.parse(txt); } catch { return; }
    if (!m || typeof m !== 'object') return;
    switch (m.t) {
      case 's': // state: position, yaw, step phase, gait, flags, in-play
        p.s = [r2(num(m.x, -1e4, 1e4)), r2(num(m.y, -500, 2000)), r2(num(m.z, -1e4, 1e4)), r2(num(m.yaw, -100, 100)),
          r2(num(m.ph, -1e6, 1e6) % 1000), r2(num(m.g, 0, 1)), Math.floor(num(m.f, 0, 255)), m.on ? 1 : 0];
        break;
      case 'look':
        p.look = cleanLook(m.look);
        broadcast({ t: 'look', id: p.id, look: p.look }, p);
        break;
      case 'ball': { // a throw: start and velocity, relayed so everyone sees it fly
        const now = Date.now();
        if (now - p.lastThrow < 200) return;
        p.lastThrow = now;
        const v = [num(m.vx, -60, 60), num(m.vy, -60, 60), num(m.vz, -60, 60)];
        broadcast({ t: 'ball', id: p.id, x: r2(num(m.x, -1e4, 1e4)), y: r2(num(m.y, -500, 2000)), z: r2(num(m.z, -1e4, 1e4)), vx: r2(v[0]), vy: r2(v[1]), vz: r2(v[2]) }, p);
        break;
      }
      case 'hit': { // the thrower says its ball hit `target`
        const q = players.get(m.target);
        if (!q || q === p || ++p.hitBudget > 3 || !p.s || !q.s) return;
        // the target has to be within a long throw of the thrower
        if (Math.hypot(p.s[0] - q.s[0], p.s[2] - q.s[2]) > 120) return;
        p.hits++;
        broadcast({ t: 'hit', by: p.id, target: q.id, hits: p.hits });
        break;
      }
    }
  };
});

// 10 Hz snapshot of everyone in play; drop silent connections
setInterval(() => {
  const now = Date.now();
  for (const p of players.values()) {
    p.budget = 0;
    if (now - p.seen > 20000) p.conn.close(1001);
  }
  if (players.size < 2) return;
  const snap = [];
  for (const p of players.values()) if (p.s) snap.push([p.id, ...p.s]);
  broadcast({ t: 'snap', p: snap });
}, TICK_MS);
setInterval(() => { for (const p of players.values()) p.hitBudget = 0; }, 1000);

function log(s) { console.log(`${new Date().toISOString().slice(11, 19)} ${s}`); }

server.listen(PORT, '0.0.0.0', () => log(`Snowbound on http://127.0.0.1:${PORT}/  (multiplayer at /ws)`));
