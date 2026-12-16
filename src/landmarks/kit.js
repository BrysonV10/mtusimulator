// The landmark kit: everything a landmark builder needs, so each landmark is one small file.
//
// A landmark module (src/landmarks/<name>.js) exports:
//   export const meta = { id: 'me-em', name: 'ME-EM', replaces: ['129965016'] };   // OSM building ids it replaces
//   export function build(kit) { ...; return { object, colliders, spots } }
//
// kit (see makeKit below):
//   kit.THREE                three.js
//   kit.footprint(id)        the OSM footprint ring [[x,z],...] in local metres (+x east, +z south), or null
//   kit.building(id)         the baked record { id, n, h, p (pad = median ground on the outline), lo (lowest ground), lv, ring }
//   kit.heightAt(x, z)       terrain height (metres; the Husky statue base is y = 0)
//   kit.builder()            new GeoBuilder (src/geom.js): box, prism, walls, cap, cylinder, geometry, quad, tri
//   kit.mesh(builder)        one Mesh with the shared world material (casts and receives shadows)
//   kit.offsetRing(ring, d)  grow (+) or shrink (-) a ring
//   kit.obb(ring)            oriented box { c:[x,z], u:[ux,uz] long axis, v, hu, hv half extents }
//   kit.PAL                  shared palette hexes (DESIGN.md)
//   kit.textTexture(w,h,fn)  canvas texture for signs; kit.signMaterial(tex) for a lit, fogged textured plane
//   kit.material             the shared world material (do not create your own lit materials)
//
// Style options accepted by every builder call:
//   color: '#hex' (sRGB)   win: { floorH, w, spacing, h }  procedural windows on vertical faces (h = fraction of floor)
//   emit: 0..1 warm glow (lamps, lit signs)   noSnow: true to keep a face free of snow (undersides, dark glass)
//
// Colliders: [{ ring, bottom, top }] 2D prisms. Players walk on 'top' when above it and are blocked below it.
// If you return none, the footprint is used with the building height. Spots: named points, e.g. { roofCenter: [x,y,z] }.
import * as THREE from 'three';
import { GeoBuilder, offsetRing } from '../geom.js';
import { obb } from '../ground.js';
import { makeSignMaterial } from '../shading.js';
import { textTexture } from '../play.js';

export const PAL = {
  snow: '#f6f8fc', brick: '#8e4c3a', concrete: '#b4aca0', tanBrick: '#b58f68', glass: '#3b4552', warm: '#ffc27a',
  gold: '#ffcd00', black: '#111111', spruce: '#2f4a3c', trim: '#e8e4da', roofDark: '#4b4f57', metal: '#8a8d92',
};

export function makeKit(game) {
  return {
    THREE,
    game,
    PAL,
    material: game.material,
    heightAt: (x, z) => game.terrain.heightAt(x, z),
    building: (id) => game.buildings.byId.get(String(id)) || null,
    footprint: (id) => game.buildings.byId.get(String(id))?.ring || null,
    builder: () => new GeoBuilder(),
    mesh: (b) => {
      const m = new THREE.Mesh(b.build(), game.material);
      m.castShadow = true; m.receiveShadow = true; m.matrixAutoUpdate = false;
      return m;
    },
    offsetRing, obb,
    textTexture,
    signMaterial: (tex, o) => makeSignMaterial(tex, o),
  };
}
