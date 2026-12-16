// Fisher Hall (OSM way 129969080), dedicated 7 Oct 1964: Physics and Mathematical Sciences.
//
// Two parts in one footprint (photos: Tech Alum 2014 "The iconic facade" and "Looking at Fisher 135, the rest of the
// building, and the Dow in the background"):
//  - North wing: a long three-storey (plus basement) slab along the campus walk. Its long faces are a 1960s
//    curtain wall: slim projecting white aluminium fins at a tight ~1.5 m rhythm, each floor a band of dark glass
//    over a milky frosted spandrel, under a plain white fascia. The end walls are solid cream panels with one
//    narrow vertical glazed stair slot.
//  - South wing: the lecture halls (Fisher 135, the largest on campus, and two more). A windowless orange-red brick
//    box with a pale coping, facing Townsend Drive, with a single service door.
//  - A low glazed link joins the two, with entrances in the notches either side.
// Everything is laid out in (u, v): u along the building's long axis (20 deg north of east... i.e. ENE in +z-south
// space), v across it toward Townsend Drive.

export const meta = { id: 'fisher', name: 'Fisher Hall', replaces: ['129969080'] };

const ID = '129969080';

const C = {
  frost: '#d3d8d7', fin: '#eef0ee', fascia: '#e9ebe8', endPanel: '#d8cfbc', slot: '#3b4552',
  brick: '#a9593d', brickDark: '#944d35', coping: '#d9d5cc', roof: '#8e9095', link: '#e2e4e2',
  door: '#5b7186', doorGlass: '#5e6c78', soffit: '#cfd2d2', mech: '#b9b6ae', step: '#a3a5a6', lamp: '#ffe2b0',
};

export function build(kit) {
  const rec = kit.building(ID);
  const F = kit.footprint(ID);
  if (!rec || !F || F.length !== 16) return null;
  const pad = rec.p;                                  // -2.97
  const sink = Math.min(rec.lo, pad) - 1.5;
  const b = kit.builder();

  // ---- local frame from the footprint's long north face (F10 -> F11)
  const ex = F[11][0] - F[10][0], ez = F[11][1] - F[10][1], eL = Math.hypot(ex, ez);
  const U = [ex / eL, ez / eL];                       // long axis (ENE)
  const V = [-U[1], U[0]];                            // across, toward Townsend Drive (SSE)
  const O = F[10];
  const toUV = (p) => [(p[0] - O[0]) * U[0] + (p[1] - O[1]) * U[1], (p[0] - O[0]) * V[0] + (p[1] - O[1]) * V[1]];
  const P = (u, v) => [O[0] + U[0] * u + V[0] * v, O[1] + U[1] * u + V[1] * v];
  const dir = (du, dv) => [U[0] * du + V[0] * dv, U[1] * du + V[1] * dv];
  const rotY = Math.atan2(-U[1], U[0]);
  const rect = (u0, v0, u1, v1) => [P(u0, v0), P(u1, v0), P(u1, v1), P(u0, v1)];
  const boxUV = (u, v, w, d, y, h, o) => { const c = P(u, v); b.box({ x: c[0], z: c[1], y, w, d, h, rotY, ...o }); };

  // key footprint coordinates in (u, v)
  const uv = F.map(toUV);
  const uW = uv[10][0], uE = uv[15][0];               // north wing west / east ends
  const vSouth = (uv[0][1] + uv[9][1]) / 2;         // south face of the north wing (~22 m)
  const lu0 = uv[5][0], lu1 = uv[4][0], lv0 = (uv[6][1] + uv[3][1]) / 2, lv1 = (uv[4][1] + uv[5][1]) / 2; // lecture wing
  const ku0 = uv[8][0], ku1 = uv[1][0];               // link between them
  const rx0 = uv[11][0], rx1 = uv[13][0], rDep = uv[12][1]; // north entrance recess

  // quad on a vertical plane a->c (ground points), facing outward normal n; uv for windows
  function wall(a, c, y0, y1, n, o, vBase = y0, u0 = 0) {
    const L = Math.hypot(c[0] - a[0], c[1] - a[1]); if (L < 1e-3) return;
    let p0 = [a[0], y0, a[1]], p1 = [c[0], y0, c[1]], p2 = [c[0], y1, c[1]], p3 = [a[0], y1, a[1]];
    let t = [[u0, y0 - vBase], [u0 + L, y0 - vBase], [u0 + L, y1 - vBase], [u0, y1 - vBase]];
    const dx = c[0] - a[0], dz = c[1] - a[1];
    if (-dz * n[0] + dx * n[1] < 0) { [p0, p1, p2, p3] = [p1, p0, p3, p2]; t = [t[1], t[0], t[3], t[2]]; }
    b.quad(p0, p1, p2, p3, o, t);
  }

  // =========================================================== north wing
  const FL = 3.95;                                    // storey height
  const yTop = pad + 3 * FL;                          // top of curtain wall  (pad + 11.85)
  const yFas = pad + 12.75;                           // top of fascia / roof
  const yRoof = yFas - 0.05;
  // ring in (u, v), clockwise along the outline, with the north entrance recess
  const NW = [[uW, vSouth], [uW, 0], [rx0, 0], [rx0, rDep], [rx1, rDep], [rx1, 0], [uE, 0], [uE, vSouth]];
  const NWring = NW.map(([u, v]) => P(u, v));

  // curtain wall + fins along each long edge, cream panels on the ends
  const curtain = { color: C.frost, noSnow: true };
  let uOff = 0;
  for (let i = 0; i < NW.length; i++) {
    const A = NW[i], B = NW[(i + 1) % NW.length];
    const du = B[0] - A[0], dv = B[1] - A[1], L = Math.hypot(du, dv);
    if (L < 0.5) continue;
    // outward normal in (u, v) for this clockwise-in-(u,v) ring: left of travel
    const nuv = [dv / L, -du / L];
    const n = dir(nuv[0], nuv[1]);
    const a = P(A[0], A[1]), c = P(B[0], B[1]);
    const isEnd = Math.abs(du) < 0.01 && L > 15;      // the two short end walls
    const isRecessSide = Math.abs(du) < 0.01 && L < 15;
    if (isEnd) {
      wall(a, c, sink, yTop, n, { color: C.endPanel });
      // panel joints: shallow pilasters every ~3.7 m
      const nj = Math.round(L / 3.7);
      for (let k = 1; k < nj; k++) {
        const t = k / nj, q = [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t];
        if (Math.abs(t - 0.5) < 0.12) continue;
        b.box({ x: q[0] + n[0] * 0.04, z: q[1] + n[1] * 0.04, y: sink, w: 0.12, d: 0.12, h: yTop - sink, rotY, color: '#cbc2ae' });
      }
      // vertical glazed stair slot in the middle
      const m0 = [a[0] + (c[0] - a[0]) * 0.46 + n[0] * 0.04, a[1] + (c[1] - a[1]) * 0.46 + n[1] * 0.04];
      const m1 = [a[0] + (c[0] - a[0]) * 0.54 + n[0] * 0.04, a[1] + (c[1] - a[1]) * 0.54 + n[1] * 0.04];
      wall(m0, m1, pad + 0.4, yTop - 0.6, n, { color: C.slot, noSnow: true, emit: 0.35 });
      continue;
    }
    if (isRecessSide) { wall(a, c, sink, yTop, n, { color: C.endPanel }); continue; }
    // long curtain-wall face: windows centred between fins
    const nW = Math.max(1, Math.round(L / 1.52)), sp = L / nW;
    wall(a, c, sink, yTop, n, { ...curtain, win: { floorH: FL, w: sp - 0.08, spacing: sp, h: 0.56 } }, pad - 0.55, uOff);
    uOff += 1000;
    // projecting fins (skip on the recess back wall: that is the glazed entrance)
    if (L < 8) continue;
    for (let k = 0; k <= nW; k++) {
      const t = k / nW, q = [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t];
      const d = 0.36;
      // 4 sides + top as a thin box
      b.box({ x: q[0] + n[0] * d / 2, z: q[1] + n[1] * d / 2, y: pad - 0.3, w: 0.13, d, h: yTop - pad + 0.3,
        rotY: Math.atan2(-(c[1] - a[1]), c[0] - a[0]), color: C.fin, noSnow: true });
    }
    // sill / louvre ledges at each floor line (shallow, between fins)
    for (let f = 1; f <= 2; f++) {
      const y = pad + f * FL - 0.25;
      const a2 = [a[0] + n[0] * 0.02, a[1] + n[1] * 0.02], c2 = [c[0] + n[0] * 0.02, c[1] + n[1] * 0.02];
      wall(a2, c2, y, y + 0.42, n, { color: '#aeb3b4', noSnow: true });
    }
  }
  // dark base course below the curtain wall
  b.walls(kit.offsetRing(NWring, 0.05), sink, pad - 0.3, { color: '#7f8384' });
  // white fascia band all round, then the flat roof
  const fas = kit.offsetRing(NWring, 0.45);
  b.walls(fas, yTop, yFas, { color: C.fascia });
  b.cap(fas, yTop, { down: true, color: C.soffit, noSnow: true, holes: [NWring.slice().reverse()] });
  b.cap(fas, yRoof, { color: C.roof });
  // low parapet lip so the roof edge reads under snow
  b.walls(kit.offsetRing(NWring, 0.3), yRoof, yFas + 0.25, { color: C.fascia, inward: true });
  // rooftop penthouse and units (inferred, no photo of the roof)
  boxUV(uW + 30, vSouth * 0.5, 14, 7, yRoof, 3.0, { color: C.endPanel, win: null });
  boxUV(uW + 62, vSouth * 0.45, 5, 3, yRoof, 1.6, { color: C.mech });
  boxUV(uE - 8, vSouth * 0.55, 4, 2.6, yRoof, 1.3, { color: C.mech });

  // north entrance in the recess: glazed doors, a slab canopy with lit soffit, steps
  {
    const a = P(rx0, rDep - 0.06), c = P(rx1, rDep - 0.06), n = dir(0, -1);
    wall(a, c, pad, pad + 3.0, n, { color: C.doorGlass, emit: 0.5, noSnow: true, win: { floorH: 3.2, w: 1.05, spacing: 1.22, h: 0.86 } }, pad - 0.1, 50);
    const cu0 = rx0 - 1.2, cu1 = rx1 + 1.2, cv0 = rDep, cv1 = -3.2, y = pad + 3.35;
    const r = rect(cu0, cv1, cu1, cv0);
    b.walls(r, y, y + 0.4, { color: C.fascia });
    b.cap(r, y + 0.4, { color: C.fascia });
    b.cap(r, y - 0.005, { down: true, color: '#e8e2d4', emit: 0.8, noSnow: true });
    boxUV((rx0 + rx1) / 2, -1.6, rx1 - rx0 + 2.6, 3.4, pad - 0.6, 0.62, { color: C.step, noSnow: true });
  }

  // =========================================================== glazed link
  const yLink = pad + 4.6;
  {
    const r = rect(ku0, vSouth - 0.5, ku1, lv0 + 0.5);
    b.walls(r, sink, yLink - 0.7, { color: C.link, win: { floorH: 4.6, w: 1.32, spacing: 1.5, h: 0.78 } , vBase: pad - 0.4 });
    b.walls(kit.offsetRing(r, 0.15), yLink - 0.7, yLink, { color: C.fascia });
    b.cap(kit.offsetRing(r, 0.15), yLink, { color: C.roof });
    // entrances on both sides (west faces the walk from Rekhi, east the lot)
    for (const [uu, s] of [[ku0, -1], [ku1, 1]]) {
      const n = dir(s, 0);
      const vm = (vSouth + lv0) / 2;
      const a = P(uu + s * 0.06, vm - 1.6), c = P(uu + s * 0.06, vm + 1.6);
      wall(a, c, pad, pad + 2.8, n, { color: C.doorGlass, emit: 0.55, noSnow: true, win: { floorH: 3.0, w: 1.4, spacing: 1.6, h: 0.86 } }, pad - 0.1, 60);
      const cr = rect(uu, vm - 2.4, uu + s * 2.6, vm + 2.4);
      const y = pad + 3.1;
      b.walls(cr, y, y + 0.32, { color: C.fascia });
      b.cap(cr, y + 0.32, { color: C.fascia });
      b.cap(cr, y - 0.005, { down: true, color: '#e8e2d4', emit: 0.8, noSnow: true });
    }
  }

  // =========================================================== lecture-hall wing (Fisher 135, 139, ...)
  const yBrick = pad + 8.0, yCop = pad + 8.3;
  {
    const r = rect(lu0, lv0, lu1, lv1);
    b.walls(r, sink, yBrick, { color: C.brick });
    // pale precast coping
    const cr = kit.offsetRing(r, 0.12);
    b.walls(cr, yBrick, yCop, { color: C.coping });
    b.cap(cr, yBrick, { down: true, color: C.coping, noSnow: true, holes: [r.slice().reverse()] });
    b.cap(cr, yCop - 0.05, { color: C.roof });
    b.walls(kit.offsetRing(r, 0.0), yCop - 0.05, yCop + 0.2, { color: C.coping, inward: true });
    // brick plinth course and a slightly proud east block (the photo shows a vertical joint about a third in)
    b.walls(kit.offsetRing(r, 0.06), sink, pad + 0.5, { color: C.brickDark });
    const jx = lu1 - (lu1 - lu0) * 0.34;
    const pr = rect(jx, lv1 - 0.3, lu1 + 0.0, lv1 + 0.22);
    b.walls(pr, sink, yBrick, { color: C.brick });
    // the blue service door toward Townsend Drive, with a lamp over it
    const du = lu0 + (lu1 - lu0) * 0.46;
    const g = kit.heightAt(...P(du, lv1 + 1));
    const n = dir(0, 1);
    wall(P(du - 0.95, lv1 + 0.05), P(du + 0.95, lv1 + 0.05), g, g + 2.35, n, { color: C.door, noSnow: true });
    wall(P(du - 0.03, lv1 + 0.07), P(du + 0.03, lv1 + 0.07), g, g + 2.35, n, { color: '#3b4a57', noSnow: true });
    boxUV(du, lv1 + 0.18, 0.35, 0.3, g + 2.6, 0.4, { color: C.lamp, emit: 1, noSnow: true });
    // roof plant over the halls
    boxUV(lu0 + 18, (lv0 + lv1) / 2, 6, 4, yCop - 0.05, 1.8, { color: C.mech });
    boxUV(lu0 + 36, (lv0 + lv1) / 2 - 3, 3.5, 2.5, yCop - 0.05, 1.2, { color: C.mech });
  }

  const mesh = kit.mesh(b);
  const group = new kit.THREE.Group();
  group.add(mesh);

  const colliders = [
    { ring: NWring, bottom: sink, top: yFas, tag: ID },
    { ring: rect(ku0, vSouth - 0.5, ku1, lv0 + 0.5), bottom: sink, top: yLink, tag: ID },
    { ring: rect(lu0, lv0, lu1, lv1), bottom: sink, top: yCop, tag: ID },
  ];
  const rc = P((uW + uE) / 2, vSouth / 2);
  return { object: group, colliders, spots: { fisherRoof: [rc[0], yRoof, rc[1]] } };
}
