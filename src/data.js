// Loads the baked data pack with streaming progress and gzip inflation in the browser.
export const LAT0 = 47.1190711, LON0 = -88.5475539;
export const KX = 111320 * Math.cos(LAT0 * Math.PI / 180), KZ = 110574;
export const proj = (lat, lon) => [(lon - LON0) * KX, -(lat - LAT0) * KZ];
export const unproj = (x, z) => [LAT0 - z / KZ, LON0 + x / KX];

async function fetchBytes(url, onBytes) {
  let lastErr;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
      const reader = res.body.getReader();
      const chunks = []; let n = 0;
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        chunks.push(value); n += value.length; onBytes(value.length);
      }
      const out = new Uint8Array(n); let o = 0;
      for (const c of chunks) { out.set(c, o); o += c.length; }
      return out;
    } catch (e) { lastErr = e; await new Promise(r => setTimeout(r, 400 * (attempt + 1))); }
  }
  throw lastErr;
}

async function gunzip(bytes) {
  // Some servers already inflate .gz (Content-Encoding); detect the gzip magic.
  if (bytes[0] !== 0x1f || bytes[1] !== 0x8b) return bytes;
  const ds = new DecompressionStream('gzip');
  const buf = await new Response(new Blob([bytes]).stream().pipeThrough(ds)).arrayBuffer();
  return new Uint8Array(buf);
}

export async function loadPack(onProgress) {
  const man = await (await fetch('data/manifest.json')).json();
  const total = Object.values(man).reduce((a, b) => a + b, 0);
  let got = 0;
  const tick = (n) => { got += n; onProgress(Math.min(1, got / total)); };
  const [w, h] = await Promise.all([fetchBytes('data/world.json.gz', tick), fetchBytes('data/height.bin.gz', tick)]);
  const world = JSON.parse(new TextDecoder().decode(await gunzip(w)));
  const hb = await gunzip(h);
  const dv = new DataView(hb.buffer, hb.byteOffset, hb.byteLength);
  const hl = dv.getUint32(0, true);
  const hdr = JSON.parse(new TextDecoder().decode(hb.subarray(4, 4 + hl)));
  let off = 4 + hl; off += (8 - off % 8) % 8;
  const raw = new Int16Array(hb.buffer.slice(hb.byteOffset + off, hb.byteOffset + off + hdr.nx * hdr.nz * 2));
  const heights = new Float32Array(raw.length);
  for (let i = 0; i < raw.length; i++) heights[i] = raw[i] / 100;
  return { world, height: { ...hdr, h: heights } };
}

export const undm = (f) => { const o = []; for (let i = 0; i < f.length; i += 2) o.push([f[i] / 10, f[i + 1] / 10]); return o; };

export function pointIn(ring, x, z) {
  let c = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [ax, az] = ring[i], [bx, bz] = ring[j];
    if ((az > z) !== (bz > z) && x < (bx - ax) * (z - az) / (bz - az) + ax) c = !c;
  }
  return c;
}

export function ringArea(r) {
  let s = 0;
  for (let i = 0; i < r.length; i++) { const a = r[i], b = r[(i + 1) % r.length]; s += a[0] * b[1] - b[0] * a[1]; }
  return s / 2;
}
