// Portage Lake Lift Bridge (Houghton-Hancock Lift Bridge), 1959: a double-deck vertical-lift bridge carrying
// US-41 / M-26 over the Portage Canal. 1,310 ft (400 m) overall, 180 ft (55 m) towers, ~260 ft lift span.
// A National Historic Civil Engineering Landmark (ASCE).
//
// Plan from OSM: way 1132360755 (man_made=bridge, the lift span and towers, z -483 .. -575) and the US-41 road
// bridge ways (221552319 / 1234013533 / 348028892 / 221552320) from the Houghton abutment at about (-1982, -336)
// to the Hancock abutment at about (-2045, -727). The two carriageways run ~9 m apart; sidewalks
// (1132370086/87/88/89) ride ~12-13 m either side of the centreline.
//
// Look (Wikimedia Commons photos, summer and winter): cream/ivory steel towers with four built-up legs, the outer
// leg raked outward, big X bracing in three stages, black counterweight guides, a cream counterweight block high
// up when the span is down, and a boxy machinery house on top with a row of five small square windows and red
// aviation lights on the corners; the operating ropes sag between the two tower tops. The trusses and bents are
// painted a mid "bridge blue". In winter the lift span is lowered all the way: the upper (road) deck lines up with
// the approaches and the deep Warren truss with the lower deck hangs just above the ice (snowmobile trail).
// Next to each tower is a fixed deck-truss span on concrete piers, then plate-girder approach spans on X-braced
// steel bents. Concrete median barrier, tan steel railings on the sidewalks, cobra-head street lamps.
// The lake is frozen at y = -26.72; Houghton is south (+z), Hancock north (-z).

export const meta = { id: 'lift-bridge', name: 'Portage Lake Lift Bridge', replaces: [] };

const TAG = 'lift-bridge';
const C = {
  blue: '#4580c4', blueDark: '#2b5a8c', cream: '#ece0ba', house: '#f0e8d0', guide: '#26292d',
  asphalt: '#55595f', walk: '#9a9ea3', concrete: '#b4aca0', pier: '#a39e95', rail: '#b9aa96',
  red: '#ff3a1c', lamp: '#ffd9a0', pole: '#9aa0a6', deckUnder: '#5f6f80',
};

// ---- plan frame: t along the bridge (0 = Houghton abutment, northward), o across (+ = east), y up
const A = [-1982, -336.5], B = [-2045, -727];
const LEN = Math.hypot(B[0] - A[0], B[1] - A[1]);
const D = [(B[0] - A[0]) / LEN, (B[1] - A[1]) / LEN];
const S = [-D[1], D[0]];                       // perpendicular (points east-ish)
const S_EAST = S[0] > 0 ? 1 : -1;
const W = (t, o) => [A[0] + D[0] * t + S[0] * o * S_EAST, A[1] + D[1] * t + S[1] * o * S_EAST];

// centre of the lift span: OSM outline centre projected on the axis
const TC = ((-2014.5 - A[0]) * D[0] + (-529.5 - A[1]) * D[1]);

const LAKE = -26.72;
const Y0 = -15.0;                // road on the lift span / deck trusses (~11.7 m above the ice)
const HW_ROAD = 8.2;             // curb half width (4 lanes + median)
const HW_WALK = 11.5;            // outer edge of the sidewalks
const HW_TRUSS = 9.5;            // truss / girder lines
const TOWER_O = 12.6;            // tower leg lines
const TOWER_TOP = 28.3;          // 55 m above the ice
const HOUSE_Y = 19.6;
const SPAN_HALF = 44;            // lift span ends (inside the towers)
const TOW_IN = 34, TOW_OUT = 46, TOW_BASE = 52;   // tower faces from TC (outer leg rakes out to TOW_BASE)
const DT_LEN = 44;               // fixed deck-truss spans next to the towers
const LIFT_BOT = -25.45;         // underside of the lowered lift span (~1.2 m above the ice)

export function build(kit) {
  const { THREE } = kit;
  const b = kit.builder();
  const colliders = [];
  const H = (x, z) => kit.heightAt(x, z);

  // ---- vertical profile: ramps from the abutments to the level centre section
  const yH = H(...W(0, 0)) + 0.12, yN = H(...W(LEN, 0)) + 0.12;
  const tL0 = TC - TOW_OUT - DT_LEN - 2, tL1 = TC + TOW_OUT + DT_LEN + 2;   // level between these
  const ease = (u) => u * u * (3 - 2 * u);
  const deckY = (t) => {
    if (t <= tL0) return yH + (Y0 - yH) * ease(Math.max(0, t) / tL0);
    if (t >= tL1) return Y0 + (yN - Y0) * ease(Math.min(1, (t - tL1) / (LEN - tL1)));
    return Y0;
  };

  // ---- helpers ------------------------------------------------------------------------------------------
  const P = (t, o, y) => { const w = W(t, o); return [w[0], y, w[1]]; };
  const sub = (a, c) => [a[0] - c[0], a[1] - c[1], a[2] - c[2]];
  const cross = (a, c) => [a[1] * c[2] - a[2] * c[1], a[2] * c[0] - a[0] * c[2], a[0] * c[1] - a[1] * c[0]];
  const dot = (a, c) => a[0] * c[0] + a[1] * c[1] + a[2] * c[2];
  const norm = (a) => { const L = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / L, a[1] / L, a[2] / L]; };
  // quad with its normal turned toward `out`
  const quadOut = (p0, p1, p2, p3, out, o) => {
    const n = cross(sub(p1, p0), sub(p2, p0));
    if (dot(n, out) >= 0) b.quad(p0, p1, p2, p3, o); else b.quad(p0, p3, p2, p1, o);
  };
  // square-ish beam between two world points; w across (horizontal), h the other way
  const beamW = (p, q, w, h, o, caps = false) => {
    const a = norm(sub(q, p));
    let side = Math.abs(a[1]) > 0.98 ? [S[0], 0, S[1]] : norm(cross(a, [0, 1, 0]));
    const up = norm(cross(side, a));
    const hw = w / 2, hh = h / 2;
    const off = (c, sx, sy) => [c[0] + side[0] * sx * hw + up[0] * sy * hh, c[1] + side[1] * sx * hw + up[1] * sy * hh, c[2] + side[2] * sx * hw + up[2] * sy * hh];
    const k = [[1, 1], [-1, 1], [-1, -1], [1, -1]];
    for (let i = 0; i < 4; i++) {
      const [sx0, sy0] = k[i], [sx1, sy1] = k[(i + 1) % 4];
      const outDir = [side[0] * (sx0 + sx1) + up[0] * (sy0 + sy1), side[1] * (sx0 + sx1) + up[1] * (sy0 + sy1), side[2] * (sx0 + sx1) + up[2] * (sy0 + sy1)];
      quadOut(off(p, sx0, sy0), off(q, sx0, sy0), off(q, sx1, sy1), off(p, sx1, sy1), outDir, o);
    }
    if (caps) {
      quadOut(off(q, 1, 1), off(q, -1, 1), off(q, -1, -1), off(q, 1, -1), a, o);
      quadOut(off(p, 1, 1), off(p, -1, 1), off(p, -1, -1), off(p, 1, -1), [-a[0], -a[1], -a[2]], o);
    }
  };
  const beam = (t0, o0, y0, t1, o1, y1, w, h, o, caps) => beamW(P(t0, o0, y0), P(t1, o1, y1), w, h, o, caps);
  // box aligned with the bridge frame: t0..t1, o0..o1, y0..y1
  const fbox = (t0, t1, o0, o1, y0, y1, o = {}) => {
    const ring = [W(t0, o0), W(t1, o0), W(t1, o1), W(t0, o1)];
    b.prism(ring, y0, y1, { ...o, bottom: o.bottom ?? false });
    return ring;
  };
  const ringF = (t0, t1, o0, o1) => [W(t0, o0), W(t1, o0), W(t1, o1), W(t0, o1)];
  const col = (ring, bottom, top) => colliders.push({ ring, bottom, top, tag: TAG });

  // ---- stations along the deck ------------------------------------------------------------------------
  const st = new Set([0, LEN]);
  for (let t = 0; t < tL0; t += 4) st.add(t);
  for (let t = tL1; t < LEN; t += 4) st.add(t);
  for (let t = tL0; t < tL1; t += 11) st.add(+t.toFixed(3));
  st.add(tL0); st.add(tL1);
  const stations = [...st].filter(t => t >= 0 && t <= LEN).sort((a, c) => a - c);

  // ---- road deck, sidewalks, barriers, railings ----------------------------------------------------------
  const road = { color: C.asphalt, noSnow: true };
  for (let i = 0; i < stations.length - 1; i++) {
    const t0 = stations[i], t1 = stations[i + 1];
    const y0 = deckY(t0), y1 = deckY(t1);
    // road surface (one quad across)
    quadOut(P(t0, -HW_ROAD, y0), P(t1, -HW_ROAD, y1), P(t1, HW_ROAD, y1), P(t0, HW_ROAD, y0), [0, 1, 0], road);
    // lane stripes (thin light lines)
    for (const o of [-4.0, 4.0]) quadOut(P(t0, o - 0.07, y0 + 0.01), P(t1, o - 0.07, y1 + 0.01), P(t1, o + 0.07, y1 + 0.01), P(t0, o + 0.07, y0 + 0.01), [0, 1, 0], { color: '#c9ccd0', noSnow: true });
    // deck slab underside and fascia
    quadOut(P(t0, -HW_WALK - 0.2, y0 - 0.55), P(t1, -HW_WALK - 0.2, y1 - 0.55), P(t1, HW_WALK + 0.2, y1 - 0.55), P(t0, HW_WALK + 0.2, y0 - 0.55), [0, -1, 0], { color: C.deckUnder, noSnow: true });
    for (const sgn of [-1, 1]) {
      const oe = sgn * (HW_WALK + 0.2), oc = sgn * HW_ROAD, ow = sgn * HW_WALK;
      const out = [S[0] * sgn * S_EAST, 0, S[1] * sgn * S_EAST];
      // fascia (blue edge girder)
      quadOut(P(t0, oe, y0 - 0.55), P(t1, oe, y1 - 0.55), P(t1, oe, y1 + 0.25), P(t0, oe, y0 + 0.25), out, { color: C.blue });
      // sidewalk top and curb face
      quadOut(P(t0, oc, y0 + 0.2), P(t1, oc, y1 + 0.2), P(t1, oe, y1 + 0.25), P(t0, oe, y0 + 0.25), [0, 1, 0], { color: C.walk, noSnow: true });
      quadOut(P(t0, oc, y0), P(t1, oc, y1), P(t1, oc, y1 + 0.2), P(t0, oc, y0 + 0.2), [-out[0], 0, -out[2]], { color: C.concrete, noSnow: true });
      // low concrete barrier between road and walk (inner) with a tan rail on top
      const ob = sgn * (HW_ROAD + 0.35);
      beam(t0, ob, y0 + 0.2 + 0.35, t1, ob, y1 + 0.2 + 0.35, 0.4, 0.7, { color: C.concrete });
      beam(t0, ob, y0 + 1.0, t1, ob, y1 + 1.0, 0.12, 0.12, { color: C.rail });
      // outer railing: two rails
      const orl = sgn * (HW_WALK - 0.1);
      beam(t0, orl, y0 + 1.15, t1, orl, y1 + 1.15, 0.14, 0.16, { color: C.rail });
      beam(t0, orl, y0 + 0.65, t1, orl, y1 + 0.65, 0.08, 0.1, { color: C.rail });
      beam(t0, orl, y0 + 0.36, t1, orl, y1 + 0.36, 0.2, 0.22, { color: C.rail });
      // colliders: sidewalk strip and railing
      const ym = Math.max(y0, y1);
      col(ringF(t0, t1, Math.min(oc, sgn * (HW_WALK - 0.25)), Math.max(oc, sgn * (HW_WALK - 0.25))), ym - 1.3, ym + 0.22);
      col(ringF(t0, t1, Math.min(sgn * (HW_WALK - 0.25), oe), Math.max(sgn * (HW_WALK - 0.25), oe)), ym - 1.3, ym + 1.25);
      col(ringF(t0, t1, Math.min(sgn * HW_ROAD, sgn * (HW_ROAD + 0.55)), Math.max(sgn * HW_ROAD, sgn * (HW_ROAD + 0.55))), ym - 1.3, ym + 1.0);
    }
    // median barrier
    beam(t0, 0, y0 + 0.4, t1, 0, y1 + 0.4, 0.6, 0.8, { color: C.concrete });
    col(ringF(t0, t1, -HW_ROAD, HW_ROAD), Math.max(y0, y1) - 1.3, Math.max(y0, y1));
  }
  // railing posts every 2.5 m
  for (let t = 1; t < LEN - 0.5; t += 2.5) {
    const y = deckY(t);
    for (const sgn of [-1, 1]) {
      beam(t, sgn * (HW_WALK - 0.1), y + 0.22, t, sgn * (HW_WALK - 0.1), y + 1.24, 0.16, 0.16, { color: C.rail });
    }
  }

  // ---- street lamps (cobra heads on both sidewalks, staggered) -----------------------------------------
  for (let t = 14, k = 0; t < LEN - 8; t += 30, k++) {
    if (Math.abs(t - (TC - 40)) < 9 || Math.abs(t - (TC + 40)) < 9) continue;   // not inside the towers
    const sgn = k % 2 ? 1 : -1, y = deckY(t), o = sgn * (HW_WALK - 0.45);
    beam(t, o, y + 0.2, t, o, y + 10, 0.24, 0.24, { color: C.pole });
    beam(t, o, y + 10, t, o - sgn * 2.4, y + 10.25, 0.14, 0.14, { color: C.pole });
    fbox(t - 0.35, t + 0.35, o - sgn * 2.4 - 0.3, o - sgn * 3.2 - 0.3, y + 10.05, y + 10.3, { color: C.pole });
    fbox(t - 0.3, t + 0.3, o - sgn * 2.4 - 0.32, o - sgn * 3.2 - 0.28, y + 9.9, y + 10.05, { color: C.lamp, emit: 1, noSnow: true });
    // the lit lens underneath (glows at night)
    b.cap(ringF(t - 0.3, t + 0.3, o - sgn * 2.4 - 0.32, o - sgn * 3.2 - 0.28), y + 9.94, { down: true, color: C.lamp, emit: 1, noSnow: true });
    col(ringF(t - 0.2, t + 0.2, o - 0.2, o + 0.2), y - 1, y + 10);
  }

  // ---- substructure: girder approaches on steel bents ---------------------------------------------------
  const iceOrGround = (t, o) => { const g = H(...W(t, o)); return Math.max(g, LAKE - 0.2); };
  const girders = [-HW_TRUSS, -3.2, 3.2, HW_TRUSS];
  const bentAt = (t, yTop) => {
    const capH = 1.1;
    // cap beam across, two raked columns, X bracing
    fbox(t - 0.6, t + 0.6, -HW_TRUSS - 1.2, HW_TRUSS + 1.2, yTop - capH, yTop, { color: C.blue });
    const gL = iceOrGround(t, -HW_TRUSS) - 1.0, gR = iceOrGround(t, HW_TRUSS) - 1.0;
    const yc = yTop - capH;
    beam(t, -HW_TRUSS + 0.3, yc, t, -HW_TRUSS - 0.9, gL, 0.9, 0.9, { color: C.blue });
    beam(t, HW_TRUSS - 0.3, yc, t, HW_TRUSS + 0.9, gR, 0.9, 0.9, { color: C.blue });
    if (yc - Math.max(gL, gR) > 4) {
      const ym = (yc + Math.max(gL, gR) + 1) / 2;
      beam(t, -HW_TRUSS + 0.4, yc - 0.5, t, HW_TRUSS + 0.4, ym, 0.3, 0.3, { color: C.blue });
      beam(t, HW_TRUSS - 0.4, yc - 0.5, t, -HW_TRUSS - 0.4, ym, 0.3, 0.3, { color: C.blue });
      beam(t, -HW_TRUSS + 0.2, ym, t, HW_TRUSS - 0.2, ym, 0.3, 0.4, { color: C.blue });
    }
    // concrete footings (snow-capped) where the columns meet ice/ground
    for (const sgn of [-1, 1]) {
      const g = sgn < 0 ? gL : gR;
      fbox(t - 1.2, t + 1.2, sgn * (HW_TRUSS + 0.9) - 1.3, sgn * (HW_TRUSS + 0.9) + 1.3, g - 1.0, g + 1.9, { color: C.pier });
      col(ringF(t - 1.2, t + 1.2, sgn * (HW_TRUSS + 0.9) - 1.3, sgn * (HW_TRUSS + 0.9) + 1.3), g - 2, yc);
    }
  };
  const girderSpan = (t0, t1) => {
    for (const o of girders) {
      const y0 = deckY(t0), y1 = deckY(t1);
      beam(t0, o, y0 - 0.55 - 0.8, t1, o, y1 - 0.55 - 0.8, 0.5, 1.6, { color: C.blue });
    }
  };
  // Houghton approach
  const tHdt = TC - TOW_OUT - DT_LEN;            // start of the Houghton deck truss
  const nH = 5, dH = tHdt / nH;
  for (let i = 0; i < nH; i++) girderSpan(i * dH, (i + 1) * dH);
  for (let i = 1; i < nH; i++) bentAt(i * dH, deckY(i * dH) - 0.55 - 1.6);
  // Hancock approach
  const tNdt = TC + TOW_OUT + DT_LEN;
  const nN = 5, dN = (LEN - tNdt) / nN;
  for (let i = 0; i < nN; i++) girderSpan(tNdt + i * dN, tNdt + (i + 1) * dN);
  for (let i = 1; i < nN; i++) bentAt(tNdt + i * dN, deckY(tNdt + i * dN) - 0.55 - 1.6);

  // abutments (concrete, buried) at both ends
  for (const [t0, t1] of [[-2.5, 0.6], [LEN - 0.6, LEN + 2.5]]) {
    const tm = (t0 + t1) / 2, y = deckY(Math.min(LEN, Math.max(0, tm)));
    const g = Math.min(H(...W(tm, -HW_WALK)), H(...W(tm, HW_WALK)), H(...W(tm, 0)));
    fbox(t0, t1, -HW_WALK - 0.4, HW_WALK + 0.4, g - 2, y - 0.05, { color: C.concrete, roofColor: C.walk, noSnow: true });
    col(ringF(t0, t1, -HW_WALK - 0.4, HW_WALK + 0.4), g - 2, y);
  }

  // ---- fixed deck-truss spans (Warren with verticals) on concrete piers ---------------------------------
  const DT_DEPTH = 5.6;
  const deckTruss = (t0, t1) => {
    const yTop = Y0 - 0.6, yBot = yTop - DT_DEPTH, n = 8, pl = (t1 - t0) / n;
    for (const sgn of [-1, 1]) {
      const o = sgn * HW_TRUSS;
      beam(t0, o, yTop - 0.4, t1, o, yTop - 0.4, 0.7, 0.8, { color: C.blue });
      beam(t0, o, yBot + 0.4, t1, o, yBot + 0.4, 0.7, 0.8, { color: C.blue });
      for (let k = 0; k <= n; k++) {
        const t = t0 + k * pl;
        beam(t, o, yBot + 0.8, t, o, yTop - 0.8, 0.5, 0.45, { color: C.blue });
        if (k < n) {
          const up = k % 2 === 0;
          beam(t, o, up ? yBot + 0.6 : yTop - 0.6, t + pl, o, up ? yTop - 0.6 : yBot + 0.6, 0.55, 0.5, { color: C.blue });
        }
      }
    }
    // floor beams / lateral struts at the panel points (bottom)
    for (let k = 0; k <= n; k += 2) beam(t0 + k * pl, -HW_TRUSS, yBot + 0.5, t0 + k * pl, HW_TRUSS, yBot + 0.5, 0.35, 0.5, { color: C.blueDark });
    // stringers under the slab
    for (const o of [-3.2, 3.2]) beam(t0, o, yTop - 0.4, t1, o, yTop - 0.4, 0.4, 0.8, { color: C.blueDark });
    // truss planes block the walk on the ice
    for (const sgn of [-1, 1]) col(ringF(t0, t1, sgn * HW_TRUSS - 0.4, sgn * HW_TRUSS + 0.4), LAKE - 3, yTop - 0.2);
    return yBot;
  };
  const pier = (t, half, yTop) => {
    const yb = LAKE - 2.5;
    fbox(t - half, t + half, -HW_TRUSS - 2.2, HW_TRUSS + 2.2, yb, yTop, { color: C.pier });
    // pointed ice breaker noses (upstream/downstream are across the axis: noses point along o)
    for (const sgn of [-1, 1]) {
      const o0 = sgn * (HW_TRUSS + 2.2), o1 = sgn * (HW_TRUSS + 4.4);
      const ring = [W(t - half, o0), W(t, o1), W(t + half, o0)];
      b.prism(sgn > 0 ? ring : ring.slice().reverse(), yb, LAKE + 1.4, { color: C.pier });
    }
    col(ringF(t - half, t + half, -HW_TRUSS - 4.4, HW_TRUSS + 4.4), yb, yTop);
  };
  for (const [t0, t1] of [[tHdt, TC - TOW_OUT], [TC + TOW_OUT, tNdt]]) {
    const yBot = deckTruss(t0, t1);
    const outerT = t0 < TC ? t0 : t1;
    pier(outerT, 1.5, LAKE + 1.6);
    // blue steel pedestal columns from the pier up to the truss shoes
    for (const sgn of [-1, 1]) beam(outerT, sgn * HW_TRUSS, LAKE + 1.6, outerT, sgn * HW_TRUSS, yBot + 0.2, 1.0, 1.4, { color: C.blue });
    beam(outerT, -HW_TRUSS, (LAKE + yBot) / 2 + 1, outerT, HW_TRUSS, (LAKE + yBot) / 2 + 1, 0.5, 0.6, { color: C.blue });
    // short steel pedestal posts from pier to truss bottom are hidden in the pier top
  }

  // ---- the lift span (lowered winter position) ----------------------------------------------------------
  {
    const t0 = TC - SPAN_HALF, t1 = TC + SPAN_HALF, n = 11, pl = (t1 - t0) / n;
    const yTop = Y0 - 0.6, yBot = LIFT_BOT;
    for (const sgn of [-1, 1]) {
      const o = sgn * HW_TRUSS;
      beam(t0, o, yTop - 0.5, t1, o, yTop - 0.5, 0.9, 1.0, { color: C.blue });
      beam(t0, o, yBot + 0.55, t1, o, yBot + 0.55, 0.9, 1.1, { color: C.blue });
      for (let k = 0; k <= n; k++) {
        const t = t0 + k * pl;
        beam(t, o, yBot + 1.1, t, o, yTop - 1.0, 0.65, 0.6, { color: C.blue });
        if (k < n) {
          // Warren diagonals, mirrored about the centre (V pattern like the photos)
          const left = t + pl <= TC + 0.01;
          const fromTop = left ? (k % 2 === 0) : ((n - 1 - k) % 2 === 0);
          beam(t, o, fromTop ? yTop - 0.8 : yBot + 0.9, t + pl, o, fromTop ? yBot + 0.9 : yTop - 0.8, 0.7, 0.6, { color: C.blue });
        }
      }
      // end posts inside the towers (span hangs from the counterweight ropes here)
      beam(t0 - 0.4, o, yBot, t0 - 0.4, o, yTop, 1.1, 1.1, { color: C.blue });
      beam(t1 + 0.4, o, yBot, t1 + 0.4, o, yTop, 1.1, 1.1, { color: C.blue });
      col(ringF(t0, t1, o - 0.5, o + 0.5), LAKE - 3, yTop - 0.2);
    }
    // stringers under the road deck
    for (const o of [-4.8, 0, 4.8]) beam(t0, o, yTop - 0.4, t1, o, yTop - 0.4, 0.45, 0.8, { color: C.blueDark });
    // lower deck (old rail deck, snowmobile trail in winter): slab, edge curbs, floor beams
    const yLD = yBot + 1.35;
    const ld = fbox(t0, t1, -HW_TRUSS + 0.45, HW_TRUSS - 0.45, yLD - 0.35, yLD, { color: C.walk });
    b.cap(ld, yLD - 0.35, { down: true, color: C.deckUnder, noSnow: true });
    for (let k = 0; k <= n; k++) beam(t0 + k * pl, -HW_TRUSS, yBot + 0.6, t0 + k * pl, HW_TRUSS, yBot + 0.6, 0.4, 0.7, { color: C.blueDark });
    col(ld, yBot, yLD);
    // portal struts at the top of each panel point under the road deck (cross frames)
    for (let k = 1; k < n; k += 2) {
      const t = t0 + k * pl;
      beam(t, -HW_TRUSS, yTop - 1.2, t, HW_TRUSS, yTop - 1.2, 0.35, 0.5, { color: C.blueDark });
    }
  }

  // ---- towers -------------------------------------------------------------------------------------------
  const towerO = { color: C.cream, emit: 0.16 };
  const tower = (dir) => {
    // dir = -1 Houghton tower, +1 Hancock tower
    const tin = TC + dir * TOW_IN, tout = TC + dir * TOW_OUT, tbase = TC + dir * TOW_BASE;
    const yb = LIFT_BOT - 0.05, yt = HOUSE_Y;
    // outer leg rake: t at height y
    const tOutAt = (y) => tbase + (tout - tbase) * (y - yb) / (yt - yb);
    // concrete tower pier
    const pt0 = Math.min(tin, tbase) - (dir < 0 ? 1.5 : 0.5), pt1 = Math.max(tin, tbase) + (dir < 0 ? 0.5 : 1.5);
    const yp = LAKE - 2.5;
    fbox(pt0, pt1, -TOWER_O - 2.2, TOWER_O + 2.2, yp, yb, { color: C.pier });
    for (const sgn of [-1, 1]) {
      const o0 = sgn * (TOWER_O + 2.2), o1 = sgn * (TOWER_O + 5);
      const ring = [W(pt0, o0), W((pt0 + pt1) / 2, o1), W(pt1, o0)];
      b.prism(sgn > 0 ? ring : ring.slice().reverse(), yp, LAKE + 1.4, { color: C.pier });
    }
    col(ringF(pt0, pt1, -TOWER_O - 5, TOWER_O + 5), yp, yb);
    const legW = 1.15;
    for (const sgn of [-1, 1]) {
      const o = sgn * TOWER_O;
      // legs: inner vertical, outer raked
      beam(tin, o, yb, tin, o, yt + 0.3, legW, legW, towerO, true);
      beam(tbase, o, yb, tout, o, yt + 0.3, legW, legW, towerO, true);
      // side-face bracing (t-y plane): struts and X in three stages
      const lv = [yb + 0.6, Y0 - 1.2, Y0 + 11, Y0 + 24, yt];
      for (const y of lv) beam(tin, o, y, tOutAt(y), o, y, 0.7, 0.8, towerO);
      for (let i = 0; i < lv.length - 1; i++) {
        const ya = lv[i], yc = lv[i + 1];
        beam(tin, o, ya, tOutAt(yc), o, yc, 0.55, 0.5, towerO);
        beam(tOutAt(ya), o, ya, tin, o, yc, 0.55, 0.5, towerO);
      }
      // black counterweight guides on the inner face of each tower column pair
      beam(tin - dir * 1.0, sgn * (TOWER_O - 0.9), Y0 + 0.5, tin - dir * 1.0, sgn * (TOWER_O - 0.9), yt, 0.45, 0.45, { color: C.guide });
      beam(tOutAt(Y0 + 6) + dir * 0.9, sgn * (TOWER_O - 0.9), Y0 + 6, tout + dir * 0.9, sgn * (TOWER_O - 0.9), yt, 0.45, 0.45, { color: C.guide });
      // ladders/stair cages on the outer legs read as a slim box
      beam(tOutAt(Y0) + dir * 1.0, o + sgn * 0.9, Y0 + 0.5, tout + dir * 1.0, o + sgn * 0.9, yt, 0.6, 0.9, { color: C.cream });
      // leg colliders: at the deck/walk band and at the ice band
      col(ringF(tin - 0.6, tin + 0.6, o - 0.6, o + 0.6), LAKE - 3, TOWER_TOP);
      const tOd = tOutAt(Y0 + 1), tOi = tOutAt(LAKE + 1);
      col(ringF(tOd - 0.7, tOd + 0.7, o - 0.6, o + 0.6), Y0 - 3, Y0 + 6);
      col(ringF(tOi - 0.7, tOi + 0.7, o - 0.6, o + 0.6), LAKE - 3, LAKE + 6);
    }
    // end faces (o-y planes) above the road clearance: portal strut and X bracing
    const yPortal = Y0 + 9.5;
    for (const [t, tt] of [[tin, tin], [tout, tout]]) {
      const ya = t === tin ? yPortal : yPortal, isOut = t !== tin;
      const tA = isOut ? tOutAt(ya) : t, tB = isOut ? tOutAt(yt) : t;
      beam(tA, -TOWER_O, ya, tA, TOWER_O, ya, 0.8, 1.2, towerO);
      const ym = (ya + yt) / 2, tM = isOut ? tOutAt(ym) : t;
      beam(tM, -TOWER_O, ym, tM, TOWER_O, ym, 0.6, 0.7, towerO);
      beam(tA, -TOWER_O, ya, tM, TOWER_O, ym, 0.5, 0.5, towerO);
      beam(tA, TOWER_O, ya, tM, -TOWER_O, ym, 0.5, 0.5, towerO);
      beam(tM, -TOWER_O, ym, tB, TOWER_O, yt, 0.5, 0.5, towerO);
      beam(tM, TOWER_O, ym, tB, -TOWER_O, yt, 0.5, 0.5, towerO);
      void tt;
      // lower struts under the deck (between the piers' legs)
      const yl = Y0 - 1.2, tl = isOut ? tOutAt(yl) : t;
      beam(tl, -TOWER_O, yl, tl, TOWER_O, yl, 0.6, 0.8, towerO);
      const yl2 = LIFT_BOT + 0.6, tl2 = isOut ? tOutAt(yl2) : t;
      beam(tl2, -TOWER_O, yl2, tl2, TOWER_O, yl2, 0.6, 0.8, towerO);
    }
    // counterweight: high up (span is down), a big cream block between the legs
    const tcw0 = Math.min(tin, tout) + 1.6, tcw1 = Math.max(tin, tout) - 1.6;
    fbox(tcw0, tcw1, -TOWER_O + 1.7, TOWER_O - 1.7, Y0 + 26.5, yt - 1.2, { color: '#ddd5b8', emit: 0.12 });
    // machinery house: box with five small windows on the road-facing ends, roof slab, small parapet rail
    const th0 = Math.min(tin, tout) - 0.6, th1 = Math.max(tin, tout) + 0.6;
    const hw = TOWER_O + 1.0;
    const top = TOWER_TOP;
    const hr = ringF(th0, th1, -hw, hw);
    b.walls(hr, yt, top - 0.9, { color: C.house, emit: 0.14, vBase: top - 0.9 - 4.0 - 0.6, win: { floorH: 4.0, w: 1.15, spacing: (2 * hw) / 5, h: 0.32 } });
    b.cap(hr, yt, { down: true, color: '#b9b29c', noSnow: true });
    // rounded upper edge: a chamfer band, then the roof
    const hr2 = ringF(th0 + 0.45, th1 - 0.45, -hw + 0.45, hw - 0.45);
    const hrLow = hr;
    for (let i = 0; i < 4; i++) {
      const a0 = hrLow[i], a1 = hrLow[(i + 1) % 4], c0 = hr2[i], c1 = hr2[(i + 1) % 4];
      const mid = [(a0[0] + a1[0]) / 2 - W(TC + dir * 40, 0)[0], 0, (a0[1] + a1[1]) / 2 - W(TC + dir * 40, 0)[1]];
      quadOut([a0[0], top - 0.9, a0[1]], [a1[0], top - 0.9, a1[1]], [c1[0], top, c1[1]], [c0[0], top, c0[1]], [mid[0], 0.6, mid[2]], { color: C.house });
    }
    b.cap(hr2, top, { color: C.house });
    col(hr, yt, top);
    // roof rail and red aviation lights on the corners
    for (const [tq, oq] of [[th0 + 0.9, -hw + 0.9], [th0 + 0.9, hw - 0.9], [th1 - 0.9, -hw + 0.9], [th1 - 0.9, hw - 0.9]]) {
      beam(tq, oq, top, tq, oq, top + 1.1, 0.12, 0.12, { color: C.pole });
      fbox(tq - 0.45, tq + 0.45, oq - 0.45, oq + 0.45, top + 1.1, top + 1.9, { color: C.red, emit: 1, noSnow: true });
    }
    for (const sgn of [-1, 1]) beam(th0 + 0.9, sgn * (hw - 0.9), top + 1.0, th1 - 0.9, sgn * (hw - 0.9), top + 1.0, 0.07, 0.07, { color: C.pole });
    for (const tq of [th0 + 0.9, th1 - 0.9]) beam(tq, -hw + 0.9, top + 1.0, tq, hw - 0.9, top + 1.0, 0.07, 0.07, { color: C.pole });
    // antenna mast
    beam(TC + dir * 40, 0, top, TC + dir * 40, 0, top + 4.5, 0.12, 0.12, { color: C.pole });
    // floodlights on the tower struts just above the deck (warm glow, lighting the tower at night)
    for (const sgn of [-1, 1]) {
      const tq = (tin + tOutAt(Y0 - 1.2)) / 2;
      fbox(tq - 0.4, tq + 0.4, sgn * TOWER_O - 0.4, sgn * TOWER_O + 0.4, Y0 - 0.6, Y0 + 0.1, { color: C.lamp, emit: 1, noSnow: true });
    }
  };
  tower(-1); tower(1);

  // ---- operating ropes sagging between the tower tops (two pairs) --------------------------------------
  {
    const tA = TC - TOW_IN + 0.5, tB = TC + TOW_IN - 0.5, yA = HOUSE_Y + 0.8, sag = 7.5, n = 12;
    for (const o of [-8.5, -7.9, 7.9, 8.5]) {
      for (let i = 0; i < n; i++) {
        const u0 = i / n, u1 = (i + 1) / n;
        const y0 = yA - sag * 4 * u0 * (1 - u0), y1 = yA - sag * 4 * u1 * (1 - u1);
        beam(tA + (tB - tA) * u0, o, y0, tA + (tB - tA) * u1, o, y1, 0.14, 0.14, { color: C.guide, noSnow: true });
      }
    }
  }

  const mesh = kit.mesh(b);
  const group = new THREE.Group();
  group.add(mesh);

  const vp = W(TC - TOW_OUT - DT_LEN - 18, -HW_WALK + 1.2);
  const spots = {
    liftBridge: [+vp[0].toFixed(2), +(deckY(TC - TOW_OUT - DT_LEN - 18) + 0.25).toFixed(2), +vp[1].toFixed(2)],
    liftBridgeView: [-1940, +(H(-1940, -372) + 0.05).toFixed(2), -372],
  };
  return { object: group, colliders, spots };
}
