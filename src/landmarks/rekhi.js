// Kanwal and Ann Rekhi Hall (OSM way 129970114), College of Computing, opened 2005, east of the Van Pelt and Opie
// Library.
//
// From photos (MTU events-calendar card, MTU campus-tour "Students walking outside Rekhi Hall", MTU CS banner): the
// north end is a big three-storey drum clad in dark chocolate-brown vertical board-and-batten siding, with rows of
// square white-framed windows on floors 2 and 3. Its ground floor is dark slate-grey square stone tiles with a few
// larger white-framed windows. Where the drum meets the rest of the building on the east, the upper floors are cut
// back into deep dark recesses over a glazed entrance, and the wall turns to light grey panels. A black and gold
// "Kanwal and Ann Rekhi Hall" monument sign stands by the walk at the drum's north-west.
// Inferred (no clear photo): the south body is light grey metal panel with ribbon windows over a slate plinth, the
// south and west doors, and the rooftop penthouse. The enclosed second-floor bridge to the library (rekhi-bridge.js)
// meets the west wall at about (28.7, 90.9); this file only returns that point as spots.rekhiBridgeEnd.

export const meta = { id: 'rekhi', name: 'Kanwal and Ann Rekhi Hall', replaces: ['129970114'] };

const ID = '129970114';
const C = {
  siding: '#4a3c3a', batten: '#33292a', slate: '#3b3e43', slateDk: '#303237', frame: '#eceae4', sill: '#f2f0ea',
  panel: '#c3c6c5', panelDk: '#a9adad', coping: '#8d9194', copingDrum: '#2f2a29', recess: '#23262b',
  glass: '#2d3540', mullion: '#3c4046', canopy: '#b9b6ae', soffit: '#d9d2c4', roof: '#7d7b76', unit: '#a3a5a3',
  signBase: '#2a2b2e', lamp: '#ffe2b0',
};

function sgnRing(r) { let s = 0; for (let i = 0; i < r.length; i++) { const a = r[i], b = r[(i + 1) % r.length]; s += a[0] * b[1] - b[0] * a[1]; } return s; }
function outN(a, b, sg) {
  const ex = b[0] - a[0], ez = b[1] - a[1], L = Math.hypot(ex, ez) || 1, s = sg > 0 ? 1 : -1;
  return [ez / L * s, -ex / L * s];
}
const lerp2 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const add2 = (a, n, d) => [a[0] + n[0] * d, a[1] + n[1] * d];

export function build(kit) {
  const rec = kit.building(ID);
  const F = kit.footprint(ID);
  if (!rec || !F || F.length < 12) return null;
  const pad = rec.p;                                   // -0.58
  const sink = Math.min(rec.lo, pad - 1.7) - 1.5;      // ground drops ~1.7 m along the east wall
  const yF2 = pad + 4.4, yF3 = pad + 8.4;              // floor levels (second floor = bridge level)
  const yBody = pad + 12.9;                            // body roof (parapet top)
  const yDrum = pad + 13.9;                            // drum stands a storey-band higher

  // ---- outline: OSM ring with the faceted north end replaced by a true arc --------------------------------------
  const CX = 48.6, CZ = 63.0, R = 12.3, A0 = 166.3, A1 = 360, NSEG = 16;
  const arc = [];
  for (let i = 0; i <= NSEG; i++) {
    const a = (A0 + (A1 - A0) * i / NSEG) * Math.PI / 180;
    arc.push([CX + Math.cos(a) * R, CZ + Math.sin(a) * R]);
  }
  const ring = [[46.7, 109.5], [25.2, 101.6], ...arc, [55.6, 69.3], [57.7, 71.5], [53.0, 84.4], [51.5, 97.1], [54.9, 98.4], [53.9, 101.1], [50.5, 99.9]];
  const sg = sgnRing(ring);
  const arcStart = 2, arcEnd = 2 + NSEG;             // edges i with arcStart <= i < arcEnd are drum facets

  const b = kit.builder();

  // ---- primitives ------------------------------------------------------------------------------------------------
  // vertical quad a->c facing n, with window uv (u along, v = y - vBase)
  function seg(a, c, y0, y1, n, o, vBase = y0, U = null, u0 = 0) {
    const ex = c[0] - a[0], ez = c[1] - a[1], L = Math.hypot(ex, ez);
    if (L < 1e-3) return;
    U = U ?? L;
    let p0 = [a[0], y0, a[1]], p1 = [c[0], y0, c[1]], p2 = [c[0], y1, c[1]], p3 = [a[0], y1, a[1]];
    let uv = [[u0, y0 - vBase], [u0 + U, y0 - vBase], [u0 + U, y1 - vBase], [u0, y1 - vBase]];
    if (-ez * n[0] + ex * n[1] < 0) { [p0, p1, p2, p3] = [p1, p0, p3, p2]; uv = [uv[1], uv[0], uv[3], uv[2]]; }
    b.quad(p0, p1, p2, p3, o, uv);
  }
  // slab hugging edge a->c: from offset d0 to d1 outward along n, y0..y1. front, top, bottom, two ends.
  function slab(a, c, n, d0, d1, y0, y1, o, { top = true, bottom = true, ends = true, under = null } = {}) {
    const a0 = add2(a, n, d0), c0 = add2(c, n, d0), a1 = add2(a, n, d1), c1 = add2(c, n, d1);
    seg(a1, c1, y0, y1, n, o);
    const t = [c[0] - a[0], c[1] - a[1]], L = Math.hypot(t[0], t[1]) || 1, tn = [t[0] / L, t[1] / L];
    if (ends) { seg(a0, a1, y0, y1, [-tn[0], -tn[1]], o); seg(c1, c0, y0, y1, tn, o); }
    if (top) b.cap([a0, c0, c1, a1], y1, o);
    if (bottom) b.cap([a0, c0, c1, a1], y0, { ...o, ...(under || {}), down: true, noSnow: true });
  }
  // white-framed square window proud of the wall: one quad whose centre shows the procedural glass
  function framedWindow(p, t, n, w, h, yC, d = 0.15) {
    const fw = w + 0.36, fh = h + 0.34;
    const a = [p[0] - t[0] * fw / 2 + n[0] * d, p[1] - t[1] * fw / 2 + n[1] * d];
    const c = [p[0] + t[0] * fw / 2 + n[0] * d, p[1] + t[1] * fw / 2 + n[1] * d];
    // v runs fh..2fh so the window cell (floorH = fh) is centred and above the 0.9 m mask cut-off
    seg(a, c, yC - fh / 2, yC + fh / 2, n, { color: C.frame, win: { floorH: fh, w, spacing: fw, h: h / fh }, noSnow: true }, yC - fh / 2 - fh, fw);
    // sill
    slab(a, c, n, 0, 0.14, yC - fh / 2 - 0.08, yC - fh / 2, { color: C.sill }, { bottom: false });
  }

  // ---- walls ------------------------------------------------------------------------------------------------------
  const BODY_WIN = { floorH: 4.0, w: 2.6, spacing: 3.1, h: 0.42 };
  const edges = [];
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], c = ring[(i + 1) % ring.length];
    const L = Math.hypot(c[0] - a[0], c[1] - a[1]);
    edges.push({ i, a, c, L, n: outN(a, c, sg), t: [(c[0] - a[0]) / L, (c[1] - a[1]) / L], drum: i >= arcStart && i < arcEnd });
  }
  const notch = edges[arcEnd];            // (east end of drum) -> (55.6, 69.3): the entrance / recess face
  for (const e of edges) {
    if (e.drum) {
      const k = e.i - arcStart;
      // slate ground floor, siding above
      seg(e.a, e.c, sink, yF2, e.n, { color: C.slate });
      seg(e.a, e.c, yF2, yDrum - 0.35, e.n, { color: C.siding });
      const mid = lerp2(e.a, e.c, 0.5);
      // battens (the frames stand proud of them, so the windows read as cut into the ribbing)
      const nb = Math.round(e.L / 0.55);
      for (let j = 0; j <= nb; j++) {
        const s = j / nb * e.L;
        if (s < 0.1 || s > e.L - 0.1) continue;
        const p = [e.a[0] + e.t[0] * s, e.a[1] + e.t[1] * s];
        slab(add2(p, e.t, -0.07), add2(p, e.t, 0.07), e.n, 0, 0.11, yF2 + 0.05, yDrum - 0.4, { color: C.batten }, { bottom: false, top: false });
      }
      // two rows of square windows on floors 2 and 3 (not on the last facet, where the recesses are)
      if (k < NSEG - 1) {
        framedWindow(mid, e.t, e.n, 1.45, 1.2, yF2 + 2.1);
        framedWindow(mid, e.t, e.n, 1.45, 1.2, yF3 + 2.1);
      } else {
        // the two deep dark openings where the drum meets Fisher (events-calendar photo): dark void with light
        // grey head and sill slabs standing proud of the ribbing
        const oa = lerp2(e.a, e.c, 0.04), oc = lerp2(e.a, e.c, 0.96);
        for (const y of [yF2 + 1.0, yF3 + 1.0]) {
          seg(add2(oa, e.n, 0.14), add2(oc, e.n, 0.14), y, y + 2.2, e.n, { color: C.recess, noSnow: true });
          slab(oa, oc, e.n, 0, 0.45, y - 0.25, y, { color: C.panel });
          slab(oa, oc, e.n, 0, 0.45, y + 2.2, y + 2.5, { color: C.panel }, { under: { color: '#8c8f90' } });
        }
      }
      // ground floor: a big window on every other facet
      if (k % 2 === 1 && k < NSEG - 1) framedWindow(mid, e.t, e.n, 1.6, 1.5, pad + 1.9);
      // dark top cap band
      slab(e.a, e.c, e.n, -0.02, 0.1, yDrum - 0.35, yDrum, { color: C.copingDrum }, { bottom: false, ends: false });
    } else if (e === notch) {
      // main east entrance: glass at grade, deep dark recesses above (seen in the events-calendar photo)
      seg(e.a, e.c, sink, pad - 0.2, e.n, { color: C.slate });
      const ga = add2(e.a, e.n, -1.2), gc = add2(e.c, e.n, -1.2);
      seg(ga, gc, pad - 0.2, yF2, e.n, { color: C.mullion, emit: 0.4, noSnow: true, win: { floorH: 3.4, w: 1.4, spacing: 1.6, h: 0.94 } }, pad - 3.6, e.L);
      seg(e.a, ga, pad - 0.2, yF2, [-e.t[0], -e.t[1]], { color: C.slate });
      seg(gc, e.c, pad - 0.2, yF2, e.t, { color: C.slate });
      b.cap([e.a, e.c, gc, ga], yF2 - 0.01, { color: C.soffit, down: true, noSnow: true, emit: 0.8 });
      // upper floors: two loggia recesses, light-panel frame
      for (const [y0, y1] of [[yF2, yF3], [yF3, yBody - 0.6]]) {
        const ra = lerp2(e.a, e.c, 0.08), rc = lerp2(e.a, e.c, 0.92);
        const ba = add2(ra, e.n, -2.2), bc = add2(rc, e.n, -2.2);
        seg(e.a, ra, y0, y1, e.n, { color: C.panel }); seg(rc, e.c, y0, y1, e.n, { color: C.panel });
        seg(ra, rc, y1 - 0.7, y1, e.n, { color: C.panel });
        seg(ra, rc, y0, y0 + 0.9, e.n, { color: C.panel });               // spandrel / guard
        seg(ba, bc, y0 + 0.9, y1 - 0.7, e.n, { color: C.recess, noSnow: true, win: { floorH: 3.0, w: 1.6, spacing: 2.2, h: 0.75 } }, y0 - 1.6, Math.hypot(rc[0] - ra[0], rc[1] - ra[1]));
        seg(ra, ba, y0 + 0.9, y1 - 0.7, [-e.t[0], -e.t[1]], { color: C.recess, noSnow: true });
        seg(bc, rc, y0 + 0.9, y1 - 0.7, e.t, { color: C.recess, noSnow: true });
        b.cap([ra, rc, bc, ba], y0 + 0.9, { color: C.recess });
        b.cap([ra, rc, bc, ba], y1 - 0.7, { color: C.recess, down: true, noSnow: true });
      }
      seg(e.a, e.c, yBody - 0.6, yBody, e.n, { color: C.panel });
    } else {
      // light grey panel body over a slate plinth
      seg(e.a, e.c, sink, pad + 0.8, e.n, { color: C.slate });
      if (e.L > 4) seg(e.a, e.c, pad + 0.8, yBody - 0.5, e.n, { color: C.panel, win: BODY_WIN }, pad, Math.max(1, Math.round(e.L / BODY_WIN.spacing)) * BODY_WIN.spacing);
      else seg(e.a, e.c, pad + 0.8, yBody - 0.5, e.n, { color: C.panel });
      // floor-line bands (slab edges) and coping
      if (e.L > 4) for (const y of [yF2, yF3]) slab(e.a, e.c, e.n, 0, 0.12, y - 0.25, y + 0.05, { color: C.panelDk }, { ends: false });
      slab(e.a, e.c, e.n, -0.05, 0.22, yBody - 0.5, yBody, { color: C.coping }, { ends: false });
    }
  }

  // ---- roofs -----------------------------------------------------------------------------------------------------
  b.cap(ring, yBody - 0.15, { color: C.roof });
  const drumPoly = arc.slice();
  b.cap(drumPoly, yDrum - 0.15, { color: C.roof });
  // parapet inner faces for the drum (the chord facing the lower body roof)
  {
    const a = arc[arc.length - 1], c = arc[0];
    const n = outN(a, c, sgnRing(drumPoly));
    seg(a, c, yBody - 0.2, yDrum, n, { color: C.siding });
  }
  // rooftop penthouse + units, aligned with the west wall
  const ax = [(25.2 - 36.7), (101.6 - 65.9)], aL = Math.hypot(ax[0], ax[1]);
  const u = [ax[0] / aL, ax[1] / aL], rotY = Math.atan2(-u[1], u[0]);
  b.box({ x: 41.0, z: 86.0, y: yBody - 0.2, w: 12, d: 7, h: 3.0, rotY, color: C.panel, roofColor: C.roof });
  b.box({ x: 41.0, z: 86.0, y: yBody + 2.8, w: 12.4, d: 7.4, h: 0.3, rotY, color: C.coping, roofColor: C.roof });
  for (const [x, z, w, d, h] of [[37.5, 75.5, 2.4, 1.8, 1.2], [44.5, 98.5, 2.0, 2.0, 1.0], [34, 96, 1.6, 1.4, 0.9], [47, 76, 1.4, 1.4, 0.8]])
    b.box({ x, z, y: yBody - 0.2, w, d, h, rotY, color: C.unit });

  // ---- other entrances (no photo: plain glazed doors under flat canopies) ------------------------------------------
  function doorway(e, t, w, h) {
    const p = lerp2(e.a, e.c, t);
    const a = add2(p, e.t, -w / 2), c = add2(p, e.t, w / 2);
    const ga = add2(a, e.n, 0.06), gc = add2(c, e.n, 0.06);
    seg(ga, gc, pad - 0.2, pad + h, e.n, { color: C.mullion, emit: 0.45, noSnow: true, win: { floorH: h + 0.2, w: 0.95, spacing: 1.1, h: 0.9 } }, pad - 0.2 - (h + 0.2), Math.max(2, Math.round(w / 1.1)) * 1.1);
    // canopy
    const ca = add2(a, e.t, -0.6), cc = add2(c, e.t, 0.6);
    slab(ca, cc, e.n, 0, 2.4, pad + h + 0.5, pad + h + 0.85, { color: C.canopy }, { under: { color: C.soffit, emit: 0.9 } });
    // lamps either side
    for (const q of [add2(a, e.t, -0.9), add2(c, e.t, 0.9)]) {
      const qq = add2(q, e.n, 0.12);
      b.box({ x: qq[0], z: qq[1], y: pad + 2.4, w: 0.28, d: 0.28, h: 0.42, color: C.lamp, emit: 1, noSnow: true });
    }
  }
  doorway(edges[0], 0.5, 3.4, 2.9);                    // south end
  doorway(edges[1], 0.55, 2.4, 2.8);                   // west, under the bridge's line
  // canopy over the main (notch) entrance
  {
    const e = notch;
    slab(e.a, e.c, e.n, -1.2, 1.6, yF2 - 0.05, yF2 + 0.3, { color: C.canopy }, { under: { color: C.soffit, emit: 0.9 } });
    for (const s of [0.12, 0.88]) { const q = add2(lerp2(e.a, e.c, s), e.n, 0.1); b.box({ x: q[0], z: q[1], y: pad + 2.5, w: 0.28, d: 0.28, h: 0.42, color: C.lamp, emit: 1, noSnow: true }); }
    // steps / landing out to the walk (ground falls away to the east)
    const la = add2(e.a, e.n, 0), lc = add2(e.c, e.n, 0);
    slab(la, lc, e.n, -1.2, 1.8, sink + 0.5, pad + 0.05, { color: '#9a9ea3' }, { bottom: false });
  }

  // ---- monument sign (black panel, gold cap, as in the CS banner photo) ---------------------------------------------
  const SX = 33.5, SZ = 53.5, SN = [0.42, -0.91];      // faces north-north-east toward the walk
  const sRot = Math.atan2(SN[0], SN[1]);               // box local +z -> SN
  const sy = kit.heightAt(SX, SZ);
  b.box({ x: SX, z: SZ, y: sy - 0.5, w: 2.8, d: 0.4, h: 2.4, rotY: sRot, color: C.signBase });
  b.box({ x: SX, z: SZ, y: sy + 1.9, w: 2.9, d: 0.46, h: 0.22, rotY: sRot, color: '#ffcd00' });

  const group = new kit.THREE.Group();
  group.add(kit.mesh(b));
  {
    const THREE = kit.THREE;
    const tex = kit.textTexture(1024, 512, (c, w, h) => {
      c.fillStyle = '#16171a'; c.fillRect(0, 0, w, h);
      c.fillStyle = '#ffcd00'; c.fillRect(0, 0, w, 22);
      c.fillStyle = '#f4f2ec'; c.textAlign = 'left'; c.textBaseline = 'middle';
      c.font = 'bold 104px Arial, Helvetica, sans-serif';
      c.fillText('Kanwal and', 70, h * 0.36);
      c.fillText('Ann Rekhi Hall', 70, h * 0.62);
      c.font = '56px Arial, Helvetica, sans-serif'; c.fillStyle = '#ffcd00';
      c.fillText('College of Computing', 70, h * 0.85);
    });
    const mat = kit.signMaterial(tex, { emissive: 0.15 });
    const g = new THREE.PlaneGeometry(2.6, 1.3);
    const front = new THREE.Mesh(g, mat);
    front.position.set(SX + SN[0] * 0.21, sy + 1.15, SZ + SN[1] * 0.21);
    front.rotation.y = sRot;
    front.updateMatrix(); front.matrixAutoUpdate = false;
    group.add(front);
  }

  // ---- colliders + spots -------------------------------------------------------------------------------------------
  const colliders = [
    { ring: ring.map(p => p.slice()), bottom: sink, top: yBody, tag: ID },
    { ring: drumPoly.map(p => p.slice()), bottom: yBody, top: yDrum, tag: ID },
    { ring: [[-1.4, -0.25], [1.4, -0.25], [1.4, 0.25], [-1.4, 0.25]].map(([a, d]) => [SX - SN[1] * a + SN[0] * d, SZ + SN[0] * a + SN[1] * d]), bottom: sy - 0.5, top: sy + 2.1, tag: ID },
  ];
  // bridge meets the west wall (edge 1) where the OSM bridge outline touches it
  const wz = 90.85, wx = 25.2 + (101.6 - wz) / (101.6 - 65.9) * (36.7 - 25.2);
  return {
    object: group,
    colliders,
    spots: {
      rekhiBridgeEnd: [+wx.toFixed(2), +yF2.toFixed(2), wz],
      rekhiDoor: [+(notch.a[0] + notch.c[0]) / 2 + notch.n[0] * 3, pad, (notch.a[1] + notch.c[1]) / 2 + notch.n[1] * 3],
      rekhiRoof: [CX, yDrum, CZ],
    },
  };
}
