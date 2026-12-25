<img src="assets/icon.svg" width="64" height="64" alt="">

# Snowbound

A walkable, 1:1 Michigan Tech campus in the depths of a Houghton winter, in the browser. Throw snowballs at
students (they throw back), build snow statues, slide on the broomball rinks, take the ME-EM elevator to the roof
and jump off, knock down the Wildcat cutouts that have invaded campus, and visit the Husky.

Unofficial fan project, not affiliated with or endorsed by Michigan Technological University.

## Run it

```sh
node server/server.mjs 8080     # game + multiplayer (npm start); Node 18+, no packages needed
# open http://127.0.0.1:8080/ in two windows, or share your LAN address
python3 tools/serve.py 8080     # static only: single player, no other people
```

Multiplayer: the server names every player (shown at the top left, and over their heads for everyone else), relays
positions at 10 Hz, relays throws so everyone sees each snowball, and relays hits ("Players hit" counter). Your own
browser decides when your snowball hits someone. `?offline` plays alone even on the multiplayer server;
`?server=wss://host/ws` points the page at another server. The server holds nothing on disk.

No build step: plain ES modules with three.js r170 vendored in `vendor/`.

URL switches: `?play` skips the title, `?hour=17.2` sets the clock, `?x=..&z=..&yaw=..` sets the spawn point.

## Controls

| Desktop | Phone | |
|---|---|---|
| WASD, Shift | left-thumb stick (push past the rim to run) | walk, run |
| Mouse (click to lock) | drag on the right | look |
| Click | THROW | throw a snowball at the crosshair |
| Space | JUMP | jump |
| C | SLIDE | belly-slide (best on the rinks) |
| B, 1-8, click, Z | BUILD, PLACE, UNDO | build snow statues (saved in your browser) |
| E | USE | ME-EM elevator (at the main entrance), the roof slingshot to Mont Ripley, lifts and the shuttle back |
| E or K on Mont Ripley, then A/D, W, S, Space | USE, then stick | click into skis; carve, tuck, snowplow, hop |
| M / T / H / Esc | MAP / II | map, +2 hours, help, pause |

## Places to start

`?play&x=-1440&z=-309&yaw=1.57` downtown at the Douglass House · `?play&x=-1660&z=-165&yaw=-2.46` the courthouse ·
`?play&x=-800&z=-212&yaw=1.57` College Avenue · `?play&x=1255&z=971&yaw=-2.3` US-41 near Sandpiper Drive

## Layout

- `DESIGN.md`: the brief: bounds, landmarks, art direction, mechanics.
- `tools/bake.py`: OSM extract + elevation tiles to `data/world.json.gz` and `data/height.bin.gz`
  (`.venv/bin/python tools/bake.py`, needs numpy and pillow; raw inputs in `data/raw/`, not committed; reference photos and their sources too, in `data/raw/photos/`).
- `src/main.js` boot, loop, menus, debug handles (`window.dbg`); `src/shading.js` shared two-tone lighting and fog;
  `src/terrain.js`, `src/ground.js` (painted land cover), `src/buildings.js` (procedural buildings, snowbanks),
  `src/trees.js`, `src/sky.js` (time of day, snowfall), `src/player.js`, `src/character.js`, `src/play.js`
  (snowballs, students, statues, Wildcats, rinks), `src/hole.js`, `src/hud.js`, `src/landmarks/*.js`.
- `server/server.mjs`: static files + WebSocket multiplayer (names, positions, throws, hits); `src/net.js` its client.
- `tools/shot.mjs`: headless snapshot, bench and console check (`npm i` once, then `node tools/shot.mjs --help`-style
  flags; see the top of the file).

## Credits and licences

- Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL. The baked
  `data/world.json.gz` is a derivative database and is also under the ODbL.
- Elevation: AWS Terrain Tiles (Mapzen terrarium format; USGS 3DEP in the United States, public domain).
- three.js (MIT). Font: Archivo (SIL OFL) via Google Fonts.
- Sounds are synthesized in the browser. No photos, textures or third-party models are shipped; landmarks were
  modelled by hand from reference photos.
