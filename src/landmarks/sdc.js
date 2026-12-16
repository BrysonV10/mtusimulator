// Student Development Complex (SDC) + John MacInnes Student Ice Arena, Michigan Tech.
// OSM way 129995535 (one footprint for the whole complex). Split into the volumes seen in photos:
//   - north entrance block: two-storey cream precast, ribbon windows, cantilevered upper floor over a glazed
//     arcade with brick piers, "STUDENT DEVELOPMENT COMPLEX" / "HOME OF THE Huskies" letters
//   - tall red-brick boxes with a cream precast fascia: the ice arena (east) and the gyms / multipurpose room
//   - the arena entrance: brick piers carrying a cream gabled canopy "JOHN MacINNES STUDENT ICE ARENA",
//     beside a low brick + cream store wing; the Peter J. Grant Hockey Educational Center glass box (NE)
// One world-material mesh + one sign mesh (all lettering in one canvas atlas) = 2 draw calls.

export const meta = { id: 'sdc', name: 'Student Development Complex', replaces: ['129995535'] };

const ID = '129995535';
const BRICK = '#a2583f', BRICK_D = '#8a4a36', CREAM = '#d8cfbc', CREAM_D = '#c4baa5', ROOF = '#7f7c76';
const FRAME = '#4a4e55', GLASS = '#323b47', DARK_ROOF = '#3d4046';

export function build(kit) {
  const { THREE } = kit;
  const gb = kit.builder();
  const colliders = [];
  const H = (x, z) => kit.heightAt(x, z);

  // ---------------------------------------------------------------- helpers
  const sgnOf = (r) => { let s = 0; for (let i = 0; i < r.length; i++) { const a = r[i], b = r[(i + 1) % r.length]; s += a[0] * b[1] - b[0] * a[1]; } return s > 0 ? 1 : -1; };
  function ground(ring) {
    const hs = [];
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i], b = ring[(i + 1) % ring.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const n = Math.max(1, Math.ceil(L / 4));
      for (let k = 0; k < n; k++) hs.push(H(a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n));
    }
    hs.sort((p, q) => p - q);
    return { g: hs[hs.length >> 1], lo: hs[0] };
  }
  let uAcc = 0;
  // one vertical wall a->b, front face pointing away from the ring interior (sgn = ring winding)
  function edgeWall(a, b, y0, y1, o, sgn, vBase) {
    const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz);
    if (L < 0.05 || y1 - y0 < 0.01) return;
    const sp = o.win?.spacing ?? 3, nW = o.win ? Math.max(1, Math.round(L / sp)) : 1, U = o.win ? nW * sp : L;
    const u = uAcc; uAcc += U + 1000;
    const vb = vBase ?? y0;
    const p0 = [a[0], y0, a[1]], p1 = [b[0], y0, b[1]], p2 = [b[0], y1, b[1]], p3 = [a[0], y1, a[1]];
    const uv = [[u, y0 - vb], [u + U, y0 - vb], [u + U, y1 - vb], [u, y1 - vb]];
    if (sgn > 0) gb.quad(p0, p3, p2, p1, o, [uv[0], uv[3], uv[2], uv[1]]);
    else gb.quad(p0, p1, p2, p3, o, uv);
  }
  // a horizontal band of walls around a ring; skip(i) to leave edge i out
  function band(ring, y0, y1, o, vBase, skip) {
    const s = sgnOf(ring);
    for (let i = 0; i < ring.length; i++) if (!skip?.(i)) edgeWall(ring[i], ring[(i + 1) % ring.length], y0, y1, o, s, vBase);
  }
  // ribbon of windows y0..y1 (one window row centred in the band)
  const ribbon = (ring, y0, y1, frame, w, sp, skip, hf = 0.72) =>
    band(ring, y0, y1, { color: frame, win: { floorH: y1 - y0, w, spacing: sp, h: hf } }, y0 - (y1 - y0), skip);
  // flat roof with a parapet
  function roof(ring, top, color = CREAM, par = 0.7) {
    band(ring, top, top + par, { color });
    const s = sgnOf(ring), inner = ring.slice().reverse();
    for (let i = 0; i < inner.length; i++) edgeWall(inner[i], inner[(i + 1) % inner.length], top, top + par, { color: CREAM_D }, -s);
    gb.cap(ring, top, { color: ROOF });
  }
  // shallow pilasters along the outside of edges (brick reveals)
  function pilasters(ring, y0, y1, spacing, color, skip, depth = 0.3, w = 0.9) {
    const s = sgnOf(ring);
    for (let i = 0; i < ring.length; i++) {
      if (skip?.(i)) continue;
      const a = ring[i], b = ring[(i + 1) % ring.length], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz);
      if (L < spacing * 1.5) continue;
      const ux = dx / L, uz = dz / L, ox = uz * s, oz = -ux * s;
      const n = Math.round(L / spacing);
      for (let k = 1; k < n; k++) {
        const t = k / n * L, cx = a[0] + ux * t + ox * depth / 2, cz = a[1] + uz * t + oz * depth / 2;
        gb.box({ x: cx, z: cz, y: y0, w, h: y1 - y0, d: depth, rotY: Math.atan2(-uz, ux), color });
      }
    }
  }
  function upQuad(a, b, c, d, o, down = false) {
    const ny = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]);
    if ((ny > 0) !== !down) gb.quad(a, d, c, b, o); else gb.quad(a, b, c, d, o);
  }
  function collide(ring, bottom, top) { colliders.push({ ring, bottom, top: top, tag: ID }); }
  // tall brick hall: brick walls, cream precast fascia at the top, pilasters, parapet
  function brickHall(ring, h, fascia, opts = {}) {
    const { g, lo } = ground(ring), base = lo - 1.5, top = g + h;
    if (opts.plain) {
      // plain brick to the roof under a thin dark metal coping (the gym block beside the main entrance, tour photo)
      band(ring, base, top, { color: opts.brick ?? BRICK }, g, opts.skip);
      band(kit.offsetRing(ring, 0.08), top - 0.3, top + 0.05, { color: '#5b5853' }, g, opts.skip);
      if (opts.pil) pilasters(ring, base, top - 0.3, opts.pil, opts.brick ?? BRICK, opts.skip, 0.12, 0.6);
      roof(ring, top, '#5b5853', 0.25);
      collide(ring, base, top + 0.25);
      return { g, lo, base, top };
    }
    band(ring, base, top - fascia, { color: opts.brick ?? BRICK }, g, opts.skip);
    band(ring, top - fascia, top, { color: CREAM }, g, opts.skip);
    // dark reveal line under the fascia
    band(kit.offsetRing(ring, 0.06), top - fascia - 0.25, top - fascia, { color: BRICK_D }, g, opts.skip);
    if (opts.pil) pilasters(ring, base, top - fascia, opts.pil, opts.brick ?? BRICK, opts.skip);
    roof(ring, top);
    collide(ring, base, top + 0.7);
    return { g, lo, base, top };
  }

  // ---------------------------------------------------------------- volumes (rings tile the OSM footprint)
  // A. north entrance block (2 storeys, cream precast)
  const A = [[62.9, 664.6], [62.5, 636.8], [99.4, 637], [99.9, 657.2], [107.4, 664.4], [107.2, 676.3], [97.2, 685.7], [62.9, 685.7]];
  // B. gyms (Wood Gym / SDC gym), two heights
  const B1 = [[28.7, 665.4], [62.9, 664.6], [62.9, 685.7], [97.2, 685.7], [97.1, 700.5], [89.8, 700.5], [89.8, 726], [28.6, 726]];
  const B2 = [[28.6, 726], [89.8, 726], [89.8, 782.7], [28.6, 782.7]];
  // C. pool wing (west), D. multipurpose room (south), E. low west annex
  const C = [[2.8, 728], [2.9, 707.1], [22.9, 707.2], [22.9, 702.7], [28.6, 702.7], [28.6, 782.7], [-3.1, 782.7], [-2.8, 727.9]];
  const D = [[-3.1, 782.7], [51.9, 782.7], [51.8, 815.8], [53.7, 815.8], [54.1, 856.2], [-3.6, 855.9], [-3.4, 823.1], [-3.2, 796.7]];
  const E = [[-22.6, 796.5], [-3.2, 796.7], [-3.4, 823.1], [-22.7, 823]];
  // F. ice arena, G. link to the entrance block, H. Hockey Educational Center (NE), I. store wing south of arena
  const F = [[89.8, 700.5], [167.9, 700.1], [168.2, 760.3], [90.1, 760.7]];
  const G = [[97.1, 694.3], [136.1, 694.6], [136.1, 700.3], [97.1, 700.5]];
  const Hh = [[151.2, 686.5], [159.8, 686.5], [159.9, 688.5], [171.4, 688.4], [171.2, 692.9], [173.8, 695.3], [175.5, 693.7], [178.4, 696], [176.8, 698.1], [179.7, 700.8], [183.4, 700.8], [183.8, 720], [168, 720], [168, 700.2], [151.4, 700.2]];
  const I = [[90.1, 760.7], [152.7, 760.4], [152.9, 765], [129.5, 765.2], [129.4, 776.8], [121.7, 777.1], [118.5, 774.1], [111.6, 781.1], [98.2, 781.4], [98.2, 782.7], [89.8, 782.7]];

  // --- tall brick halls
  const fF = brickHall(F, 16.5, 2.6, { pil: 7.5 });
  brickHall(B1, 14.5, 2.2, { pil: 8, plain: true });
  brickHall(B2, 12.5, 2.0, { pil: 8, brick: '#9c5540' });
  brickHall(D, 13.5, 2.2, { pil: 8 });
  // arena rooftop units
  {
    const cx = 129, cz = 730;
    gb.box({ x: cx - 18, z: cz - 8, y: fF.top, w: 9, h: 2.4, d: 5, color: '#9b978f' });
    gb.box({ x: cx + 14, z: cz + 10, y: fF.top, w: 6, h: 1.8, d: 4, color: '#9b978f' });
    gb.box({ x: cx + 22, z: cz - 14, y: fF.top, w: 4, h: 1.4, d: 4, color: '#9b978f' });
  }

  // --- pool wing: cream, high ribbon windows (natatorium), dark band like the entrance wing
  {
    const { g, lo } = ground(C), base = lo - 1.5, top = g + 9.5;
    band(C, base, g + 4.6, { color: CREAM, win: { floorH: 4.2, w: 2.4, spacing: 4.5, h: 0.4 } }, g);
    band(C, g + 4.6, g + 5.0, { color: '#5a554e' }, g);
    ribbon(C, g + 5.0, g + 7.2, FRAME, 2.6, 2.8);
    band(C, g + 7.2, top, { color: CREAM }, g);
    roof(C, top);
    collide(C, base, top + 0.7);
  }
  // --- low west annex
  {
    const { g, lo } = ground(E), base = lo - 1.5, top = g + 5;
    band(E, base, top, { color: CREAM, win: { floorH: 3.6, w: 1.8, spacing: 3.2, h: 0.45 } }, g);
    roof(E, top);
    collide(E, base, top + 0.7);
  }
  // --- link between the entrance block and the arena
  {
    const { g, lo } = ground(G), base = lo - 1.5, top = g + 7.5;
    band(G, base, g + 3.4, { color: BRICK, win: { floorH: 3.4, w: 2.2, spacing: 3, h: 0.6 } }, g);
    band(G, g + 3.4, top, { color: CREAM }, g);
    roof(G, top);
    collide(G, base, top + 0.7);
  }

  // --- A. entrance block
  let gA;
  {
    const { g, lo } = ground(A); gA = g;
    const base = lo - 1.5, top = g + 10.4, soff = g + 3.8;
    const N = 1;  // index of the north edge [62.5,636.8] -> [99.4,637]
    const notN = (i) => i === N;
    // ground floor: ribbon of shop-front glass on the other faces, under a dark band (photo, left wing)
    band(A, base, g + 0.6, { color: CREAM_D }, g, notN);
    ribbon(A, g + 0.6, g + 3.4, FRAME, 2.6, 2.8, notN, 0.8);
    band(A, g + 3.4, soff, { color: '#5a554e' }, g, notN);
    // upper floor
    band(A, soff, g + 5.35, { color: CREAM }, g);
    ribbon(A, g + 5.35, g + 5.85, FRAME, 1.25, 1.35, null, 0.8);   // short lower lights
    ribbon(A, g + 5.85, g + 7.6, FRAME, 1.25, 1.35, null, 0.86);   // tall upper lights
    band(A, g + 7.6, top, { color: CREAM }, g);
    roof(A, top);
    collide(A, base, top + 0.7);

    // north arcade: glazed wall recessed 3 m under the cantilevered upper floor
    const zf = 637, zr = 640.2, x0 = 62.6, x1 = 99.3;
    edgeWall([x0 + 1.2, zr], [x1 - 1.0, zr], base, g + 0.4, { color: CREAM_D }, 1, g);
    edgeWall([x0 + 1.2, zr], [x1 - 1.0, zr], g + 0.4, soff, { color: '#2e3540', win: { floorH: soff - g - 0.4, w: 2.9, spacing: 3.1, h: 0.86 }, emit: 0.06 }, 1, g + 0.4 - (soff - g - 0.4));
    // end returns (brick) and the soffit (down-facing, warm downlights at night)
    gb.box({ x: x0 + 0.6, z: (zf + zr) / 2, y: base, w: 1.2, h: soff - base, d: zr - zf + 0.2, color: BRICK });
    gb.box({ x: x1 - 0.5, z: (zf + zr) / 2, y: base, w: 1.0, h: soff - base, d: zr - zf + 0.2, color: BRICK });
    gb.quad([x0, soff, zf], [x1, soff, zf], [x1, soff, zr], [x0, soff, zr], { color: '#e9e3d6', noSnow: true, emit: 0.35 });
    // brick piers
    for (const px of [69, 75, 81.5, 88, 94]) gb.box({ x: px, z: zf + 0.75, y: base, w: 1.3, h: soff - base, d: 1.3, color: BRICK });
    // entrance walk slab
    gb.box({ x: (x0 + x1) / 2, z: (zf + zr) / 2 - 0.2, y: g - 0.6, w: x1 - x0 - 2, h: 0.62, d: zr - zf + 0.4, color: '#a3a6aa', noSnow: true });
  }

  // --- H. Peter J. Grant Hockey Educational Center: glass box in a dark steel frame, brick end piers
  let gH;
  {
    const { g, lo } = ground(Hh); gH = g;
    const base = lo - 1.5, top = g + 6.8;
    band(Hh, base, g + 0.4, { color: BRICK_D }, g);
    band(Hh, g + 0.4, g + 5.6, { color: FRAME, win: { floorH: 2.6, w: 2.0, spacing: 2.2, h: 0.9 }, emit: 0.04 }, g - 2.2);
    band(Hh, g + 5.6, top, { color: FRAME }, g);
    roof(Hh, top, FRAME, 0.4);
    collide(Hh, base, top + 0.4);
    for (const [x, z] of [[151.2, 686.5], [183.4, 700.8], [183.8, 720], [171.4, 688.4]]) gb.box({ x, z, y: base, w: 1.6, h: top + 0.6 - base, d: 1.6, color: BRICK });
    // outer frame "beam" in front of the north glass, the way the photo shows a free-standing steel frame
    gb.box({ x: 165.6, z: 687.6, y: g + 5.0, w: 11.5, h: 0.7, d: 0.35, color: FRAME });
  }

  // --- I. store wing south of the arena (University Images): brick base, glass, cream fascia, dark roof edge
  let gI;
  {
    const { g, lo } = ground(I); gI = g;
    const base = lo - 1.5, top = g + 6.4;
    band(I, base, g + 0.6, { color: BRICK }, g);
    band(I, g + 0.6, g + 3.4, { color: BRICK, win: { floorH: 3.4, w: 2.6, spacing: 3.0, h: 0.78 } }, g - 3.4 + 0.6);
    band(I, g + 3.4, top - 0.4, { color: CREAM }, g);
    band(I, top - 0.4, top, { color: DARK_ROOF }, g);
    roof(I, top, DARK_ROOF, 0.3);
    collide(I, base, top + 0.3);
  }

  // --- arena entrance canopy on the arena's south wall (OSM entrance node ~[156, 760])
  const cz0 = 760.3, cz1 = 767.4, cx = 160.4, cw = 8.6;
  {
    const g = Math.min(H(cx, 764), H(cx, 760));
    const base = g - 1.5, y0 = g + 4.0, y1 = g + 5.7, apex = g + 8.0;
    const xa = cx - cw / 2, xb = cx + cw / 2;
    // brick piers
    for (const px of [cx - 3.2, cx + 3.2]) gb.box({ x: px, z: cz1 - 0.9, y: base, w: 1.5, h: y0 - base, d: 1.5, color: BRICK });
    // fascia box
    gb.box({ x: cx, z: (cz0 + cz1) / 2, y: y0, w: cw, h: y1 - y0, d: cz1 - cz0, color: CREAM });
    gb.quad([xa, y0 - 0.01, cz0], [xa, y0 - 0.01, cz1], [xb, y0 - 0.01, cz1], [xb, y0 - 0.01, cz0], { color: '#e9e3d6', noSnow: true, emit: 0.6 });
    // gable front (pediment) facing south, and the pitched roof running back to the arena wall
    gb.tri([xa, y1, cz1], [xb, y1, cz1], [cx, apex, cz1], { color: CREAM });
    const ov = 0.35;
    const L1 = [xa - ov, y1 - 0.15, cz1 + ov], L0 = [xa - ov, y1 - 0.15, cz0], R1 = [xb + ov, y1 - 0.15, cz1 + ov], R0 = [xb + ov, y1 - 0.15, cz0];
    const T1 = [cx, apex + 0.12, cz1 + ov], T0 = [cx, apex + 0.12, cz0];
    upQuad(L1, T1, T0, L0, { color: DARK_ROOF }); upQuad(T1, R1, R0, T0, { color: DARK_ROOF });
    // undersides so the eaves are not see-through
    upQuad(L1, T1, T0, L0, { color: CREAM_D, noSnow: true }, true); upQuad(T1, R1, R0, T0, { color: CREAM_D, noSnow: true }, true);
    // glazed doors in the arena wall behind the canopy
    edgeWall([xa + 0.6, cz0 + 0.05], [xb - 0.6, cz0 + 0.05], g, g + 3.4, { color: '#2e3540', win: { floorH: 3.3, w: 1.6, spacing: 1.85, h: 0.9 }, emit: 0.1 }, -1, g - 3.3 + 0.05);
    gb.box({ x: cx, z: cz1 - 2.8, y: g - 0.6, w: cw + 1, h: 0.62, d: 7, color: '#a3a6aa', noSnow: true });
    colliders.push({ ring: [[xa, cz0], [xb, cz0], [xb, cz1], [xa, cz1]], bottom: y0, top: apex, tag: ID });
  }

  // ---------------------------------------------------------------- lettering (one atlas, one draw call)
  const rows = 6, TW = 2048, RH = 128;
  const tw = [];  // measured text widths (px), so each sign keeps the lettering's true proportions
  const tex = kit.textTexture(TW, rows * RH, (c, w) => {
    c.clearRect(0, 0, w, rows * RH);
    c.textAlign = 'center'; c.textBaseline = 'middle';
    const row = (i, text, font, fill, stroke, track = 0) => {
      c.font = font; c.fillStyle = fill; c.letterSpacing = track + 'px';
      if (stroke) { c.lineWidth = 6; c.strokeStyle = stroke; c.strokeText(text, w / 2, i * RH + RH / 2); }
      c.fillText(text, w / 2, i * RH + RH / 2);
      tw[i] = c.measureText(text).width + 24;
    };
    // the real letters are dark charcoal stand-off capitals in a plain geometric sans, widely tracked
    row(0, 'STUDENT DEVELOPMENT COMPLEX', '700 92px Archivo, Arial, sans-serif', '#3a3b3d', null, 10);
    row(1, 'HOME OF THE', '700 92px Archivo, Arial, sans-serif', '#3a3b3d', null, 10);
    row(2, 'Huskies', 'italic 900 108px Georgia, serif', '#e9b92c', '#151515');
    row(3, 'JOHN MacINNES', 'bold 100px Georgia, serif', '#1c1a18');
    row(4, 'STUDENT ICE ARENA', 'bold 100px Georgia, serif', '#1c1a18');
    row(5, 'HOCKEY EDUCATIONAL CENTER', 'bold 92px Georgia, serif', '#d9dde2');
  });
  const pos = [], nor = [], uv = [];
  // plane centred at (x,y,z), width w, height h, facing direction (nx, nz); uses atlas row r (u0..u1 of the row)
  function sign(r, x, y, z, h, nx, nz) {
    const du = Math.min(1, tw[r] / TW), u0 = 0.5 - du / 2, u1 = 0.5 + du / 2, w = h * du * TW / RH;
    const tx = nz, tz = -nx;  // right-hand direction when looking at the face
    const hw = w / 2, hh = h / 2;
    const P = [[x - tx * hw, y - hh, z - tz * hw], [x + tx * hw, y - hh, z + tz * hw], [x + tx * hw, y + hh, z + tz * hw], [x - tx * hw, y + hh, z - tz * hw]];
    const v0 = 1 - (r + 1) / rows, v1 = 1 - r / rows;
    const UV = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
    for (const k of [0, 1, 2, 0, 2, 3]) { pos.push(...P[k]); nor.push(nx, 0, nz); uv.push(...UV[k]); }
  }
  // text crop helpers (fraction of the row the text occupies, measured for these fonts roughly)
  const fN = -1;  // north facing
  // the north face runs [62.5,636.8] -> [99.4,637]; letters sit 7 cm proud of it
  const zN = (x) => 636.8 + (x - 62.5) * 0.2 / 36.9 - 0.07, nxN = 0.2 / 36.9;
  // positions read off the tour photo: the title runs from near the east end to about two-thirds across;
  // "HOME OF THE" starts a fifth of the way in, with the script logo right after it
  sign(0, 84.0, gA + 9.0, zN(84.0), 1.6, nxN, fN);
  sign(1, 88.6, gA + 4.6, zN(88.6), 1.6, nxN, fN);
  sign(2, 78.9, gA + 4.75, zN(78.9), 2.5, nxN, fN);
  const gC = Math.min(H(cx, 764), H(cx, 760));
  sign(3, cx, gC + 6.15, cz1 + 0.04, 0.62, 0, 1);
  sign(4, cx, gC + 4.85, cz1 + 0.04, 0.8, 0, 1);
  sign(5, 165.6, gH + 5.35, 687.38, 0.55, 0, fN);
  const sg = new THREE.BufferGeometry();
  sg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  sg.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  sg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  const signs = new THREE.Mesh(sg, kit.signMaterial(tex, { emissive: 0.35 }));
  signs.matrixAutoUpdate = false;

  const group = new THREE.Group();
  group.add(kit.mesh(gb), signs);
  void gI;
  return {
    object: group,
    colliders,
    spots: { sdcDoor: [81, gA, 634], sdcArenaDoor: [cx, H(cx, 770), 770], sdcRoof: [129, fF.top + 0.1, 730] },
  };
}
