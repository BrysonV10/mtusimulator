# SNOWBOUND: a Michigan Tech snow day

A walkable 1:1 Michigan Technological University campus in Houghton, MI, in the depths of winter.
Unofficial fan project. Not affiliated with or endorsed by Michigan Tech.

## Campus and bounds

- **Campus:** Michigan Technological University, Houghton, Michigan.
- **Origin (0, 0, 0):** the Husky statue in Husky Plaza, between the Van Pelt Library and the MUB
  (OSM node 2317531121), `LAT0 = 47.1190711`, `LON0 = -88.5475539`. Ground at the statue is y = 0.
- **Projection:** equirectangular, +x east, +z south, metres. `KX = 111320·cos(LAT0)`, `KZ = 110574`.
- **Core (walkable, painted ground):** x −1050 … 1150, z −650 … 1150 (about 2.2 × 1.8 km). Covers Townsend Dr from
  the fraternity houses west of Admin to Prince's Point and East Hall in the east, and the SDC, Sherman Field and
  Gates Tennis Center in the south.
- **Downtown Houghton (walkable):** x −2350 … −1050, z −560 … 150. The lift bridge ramps, Shelden Ave, Montezuma Ave,
  Lakeshore Dr and the hill up to the courthouse, joining the core along College Ave.
- **US-41 east (walkable):** x 1150 … 1790, z 780 … 1340, out to Sandpiper Drive and its cutoff.
- Each region is its own painted ground patch (`REGIONS` in `tools/bake.py`, `world.regions` in the pack).
- **Terrain (outer):** AWS Terrain Tiles (USGS 3DEP-derived) at z15, resampled to a 4 m grid. Portage Lake sits at
  ~183.3 m, about 27 m below the statue, so the campus slopes down to the waterfront.
- **OSM extract:** `api.openstreetmap.org/api/0.6/map` for lon −88.5620 … −88.5300, lat 47.1100 … 47.1250
  (Overpass was overloaded at bake time), plus `map-west.osm` (−88.5790 … −88.5600, 47.1080 … 47.1260) and `map-se.osm`
  (−88.5335 … −88.5170, 47.1020 … 47.1130).

## Most important places, most important first (the user's list)

| # | Name (user) | OSM | Notes |
|---|---|---|---|
| 1 | ME-EM | way 129965016, R L Smith ME-EM Building, 11 levels | Tallest on campus. Players can take it to the roof and **jump off**. |
| 2 | EERC | way 627609903, Electrical Energy Resources Center, 8 levels | |
| 3 | M&M | relation 16369087, Minerals and Materials Engineering Building | |
| 4 | HSTEM | way 1206698318, H-STEM, 3 levels, opened 2024 | |
| 5 | Library | way 129970111, J R Van Pelt Library | Husky Plaza and the statue are in front of it. |
| 6 | SDC | way 129995535, Student Development Complex | |
| 7 | Dorm halls (incl. East Hall) | Wadsworth 129969083, Douglass Houghton 130051884, West McNair rel 1753306, East McNair 129969079, Hillside Place 129995534, East Hall 1308038361 | |
| 8 | Admin | way 129965005, Administration Building, 5 levels | |
| 9 | Prince's Point | way 454567409 (park), fire pits 4511150935 + East | On the Portage Lake shore, east of campus. |
| 10 | The Wellness Center hole | landuse=construction way 1567163152, "Chang K Park Center For Student Wellness", opening 2027-09 | The user's joke: a **massive hole** next to Admin. |

Everything else is procedural from OSM footprints.

## Downtown and US-41

| Module (`src/landmarks/`) | Covers |
|---|---|
| `shelden-west` | Shelden 100-300 blocks, the bridge end, Roy's, Copper Range Depot |
| `shelden-mid` | Shelden 326-500 blocks, Continental Fire Co., Carnegie Museum, Suomi, library |
| `shelden-east` | Douglass House, Shelden-Dee, the Vault, City Center, Lakeshore Center |
| `montezuma` | Montezuma's south side, the courthouse, the hill churches |
| `college-ave` | College Ave houses and Greek houses to campus, Shelden 700-800 blocks, Dee Stadium |
| `us41-east` | US-41 from campus to Sandpiper Drive |
| `downtown-street` | lamps, signals, signs, parked cars, brick on Shelden, statues |

They share `storefront.js` (shells, windows, shopfronts, cornices, one sign atlas per module). Each file's header says which
buildings follow photos and which are inferred. Downtown banks stay low: the city hauls the snow away.

## Look and feel

User's words, verbatim:

> "make it feel like peak Houghton winter - lots and lots of snow, but sidewalks clean."

My reading:

- **Snow everywhere that is not a path.** Deep snow on lawns and roofs, white-capped trees, and huge plowed
  snowbanks along roads, walks and parking lots, the way Houghton actually looks in February. The Keweenaw gets
  roughly 200+ inches a season, and the banks should look like it.
- **Sidewalks clean:** paths cut cleanly through the snow, with dry grey concrete, salt-white edges and crisp bank
  walls either side. Roads plowed to dark wet asphalt with tire tracks.
- **Light:** low December sun (the noon sun reaches only ~19-20° at 47° N), long blue shadows, a pale lake-effect
  sky. Light snow is always falling. Afternoons go gold early and it is dark by five, when warm windows and
  sodium-orange lamps take over.
- **Mood:** cold, bright, cozy. Blue shade against warm light.

Palette (sRGB):

| Use | Hex |
|---|---|
| Snow, lit | `#f6f8fc` |
| Snow, shade multiplier target | `#9fb3da` |
| Snowbank dirty base | `#c9ccd2` |
| Sidewalk concrete (clean, dry) | `#9a9ea3`, salt edges `#c4c6c6` |
| Plowed asphalt | `#55595f`, tire-packed snow `#b9bec7` |
| Lake ice | `#d6e2ec`, wind-scoured patches `#a9bfd0` |
| Brick (Admin, DHH, older halls) | `#8e4c3a` |
| Brown-red brick (ME-EM) | `#90604b` |
| Red-brown brick (EERC, Chem Sci) | `#94573f` |
| Tan brick (Wadsworth) | `#b58f68` |
| Orange-red brick, cream bands (M&M) | `#a5553c` |
| Window glass, day | `#3b4552` |
| Warm windows, night | `#ffc27a` |
| Spruce / pine | `#2f4a3c` |
| Bare birch / maple trunks | `#6a5d53`, birch `#ddd6cc` |
| School accent (Husky gold) | `#ffcd00` with black `#111111` |
| Rival (the Wildcats' green) | `#0b6b3a` with gold `#f2c230` |

## What the player does (the user's words)

> "walk around campus, throw snowballs at each other, make snow statues, slide around the broomball rinks, and
> jump off the top of the ME-EM"

- **Walk:** third-person, with sprint. Paths are cleared. Snowbanks can be climbed. Deep snow slows you down.
- **Snowballs:** throw with an arc. Students wander campus and throw back. Snowballs leave splats.
  *Real multiplayer (other people) needs a small server. The first cut uses AI students; multiplayer is phase 2.*
- **Snow statues:** a build mode that packs and stacks snow pieces (balls of three sizes, plus a carrot,
  coal and stick arms) where you aim. Statues are saved in the browser.
- **Broomball rinks:** the Black, Gold and Silver rinks (OSM ways 837161711, 1238952229, 1238952230) are ice. You keep
  your momentum and slide, and a belly-slide sends you skidding.
- **ME-EM jump:** an elevator door at the ME-EM base takes you to the roof. Jump off and land in deep snow, which
  leaves a crater and shows your hang time.

## The things only Tech has

> "We have the *anatomically correct* husky statue by the library, northern michigan sucks so a funny poke at them
> would be great"

- **The Husky statue** in Husky Plaza, modelled faithfully, including the anatomy, plus a plaque that says so.
- **The NMU poke:** green-and-gold cardboard "Wildcat" cutouts have invaded campus. Knock them all down with
  snowballs. A road sign at the east edge points to Marquette, with commentary. No real NMU logos are used.

## Devices

- Desktop first, phones too ("phones too i guess"): touch stick on the left, drag-look on the right, big
  buttons for throw, jump and build.

## Host

- Not decided. Runs locally with `tools/serve.py`. Any static host works later (GitHub Pages, Cloudflare Pages,
  Netlify).

## Credits

- Map data (c) OpenStreetMap contributors, ODbL. The baked `data/world.json.gz` is a derivative database under the
  ODbL.
- Elevation: AWS Terrain Tiles (Mapzen terrarium; USGS 3DEP in the US, public domain).
