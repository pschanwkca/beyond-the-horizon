# 視界之外 · Beyond the Horizon

A physics-based, half sci-fi space exploration game that runs in the browser (Three.js). Year 3385: a wandering black hole is tearing Earth apart. You have three minutes to get a suit, reach the launch site and fly yourself to space, then cross the solar system to Mars.

**Play:** https://pschanwkca.github.io/beyond-the-horizon/

## What's in it (v0.25)

**The story**

1. **Prologue, Earth, 3385.** A ruined masonry street under meteor fire, the spacesuit shop, NASA's east-coast launch site with its rocket garden and countdown clock, the hangar where the RJ-7 rocket pack hangs under a hole in the roof. Then one unbroken climb: out through the roof, over the burning coast of Cape Canaveral, into the cloud, out above it, up to where the sky goes black and the faults open under you. Then the Earth is pulled apart.
2. **Chapter 1, Mars.** The Morning Star's bridge, a weightless flip at the midpoint, orbit, then one unbroken shot from 400 km up, through a sheath of plasma, down along the dry river to Lyra's station on the measured floor of Jezero crater, where Perseverance landed. A reunion cut like a film, then on foot across the plain and into a lava tube. What lives there is met, not hunted: stand still, let it look at you, knock the rhythm back.
3. **Chapter 2, eight relay masts.** Lyra left one on each of eight worlds. Fall from space to the ground on every one of them, walk, listen, find out who is answering.
4. **Epilogue, home.** The Earth that is gone, one morning, from first light to sunrise.

**The worlds.** Each is one unbroken fall from orbit to your boots, on real relief where spacecraft have measured it, under the sky that is really there on that date, with its own gravity, air, sound and way of walking:

| World | Place | What is different |
|---|---|---|
| Moon | Hadley Rille, Apollo 15 | 0.17 g, long bounding steps, no air: the sky is silent |
| Mercury | the terminator, where MESSENGER came down | a Sun three times wider, black sky at noon, the edge of day at walking pace |
| Venus | Phoebe, Venera 13 | 92 bar, 462 °C, you sink through clear orange gloom |
| Io | Loki Patera | a lava lake, sulphur frost, Jupiter filling the sky |
| Europa | Conamara chaos, then the ocean under it | ice blocks, a shaft, and dark water |
| Enceladus | Damascus Sulcus | 0.01 g: a jump lasts most of a minute beside the jets |
| Titan | Huygens' river bed, then Kraken Mare | thick air: you fall slowly, and there is a sea |
| Triton | the Hili plume, south cap | nitrogen geysers under a small blue Neptune |
| Mars | Victoria crater, Opportunity | 0.38 g, dust-coloured sky, blue light round a low Sun |

**Also**

- **The end of the Earth is a calculation, not an animation.** A hundred thousand particles of iron and rock, with their own gravity, pressure and friction, circle a black hole a little closer than a planet can bear (`tools/finale/tde.c`). The crust you see breaking is broken along the plate boundaries the Earth really has.
- **One real sky:** 18,850 catalogue stars and the photographed Milky Way, in their places, behind everything from the launch site to Mars.

- **First person** everywhere (key B, or the button under the clocks): inside the helmet, with breath, scratches and sunlight on the glass.
- **People move the way people move:** walk, jog, run, swim, talk and getting up are recorded human motion, with each foot placed on the real ground under it, up kerbs, stairs and heaps of rubble too. In low gravity the stride turns into a lope.
- **To reuse in another game:** [`kit/`](kit/) and [`kit/character/`](https://pschanwkca.github.io/beyond-the-horizon/kit/character/), the people, their motion, skin, cloth, dirt and light, with notes on how each is done.
- **An original score and sound set**, all grown from one knock on a door. No samples from anywhere.
- **The real Solar System:** take off from whichever launch site has daylight right now and fly to 17 worlds at true size and distance, placed by JPL orbital elements for today's date. 51 files to unlock, with sources.
- **Down to Earth:** fly low over Lower Manhattan (773 real buildings), San Francisco and Mount Fuji, each at three stages of the end.
- **Along the horizon:** a flight through the disc of the hole at the galaxy's centre, with two clocks that drift apart by the real formula.

Desktop: WASD, mouse, Space, Shift, E, B for first person. Phones get on-screen controls and always play in landscape: held upright, the picture turns itself.

## Running it locally

It is a static site with no build step. Serve the folder and open `index.html`:

```
python3 -m http.server 8765
```

Three.js r182 loads from jsDelivr through the import map in `index.html`.

## Layout

| Path | What it is |
|---|---|
| `index.html` | Page, HUD, styles, import map |
| `js/game.js` | Game flow, prologue, checkpoints, HUD |
| `js/city.js`, `js/classic.js` | Earth street |
| `js/rooms.js`, `js/lab.js`, `js/site.js` | Places built and lit offline: the shop, building 07, the launch site and the cape behind it (`js/nasa.js` is the plain fallback); `js/helm.js` is the ship's bridge |
| `js/lights.js` | Many lamps, few real lights: the ones that matter most follow you |
| `js/flight.js`, `js/atmos.js`, `js/coast.js`, `js/cloud.js`, `js/plume.js`, `js/highsky.js` | The climb: the air's own light, the real coast, clouds you fly through, smoke, the sky above it |
| `js/finale.js`, `js/breakup.js`, `js/rift.js` | The break-up of the Earth |
| `tools/rooms/` | The places themselves, in Python: geometry, materials, signs, and the Blender Cycles bake |
| `js/flight.js`, `js/meteors.js`, `js/finale.js` | Ascent, meteors, Earth's destruction |
| `js/ship.js`, `js/voyage.js` | The Morning Star and the trip to Mars |
| `js/mars.js`, `js/explore.js`, `js/cave.js` | Chapter 1: the fall from orbit, landing, the reunion, the station, the lava tube |
| `js/jezero.js`, `js/base.js` | The real ground of Jezero crater, and the station on it |
| `js/creatures.js`, `js/combat.js` | What lives on Mars: how it decides whether you are a friend, and what happens if you strike first |
| `js/journey.js` `js/cruise.js` | One unbroken flight: from space down to the ground by hand and back up, no menu and no black screen |
| `js/world/` | The eight worlds and home. `world.js` runs a visit, `terrain.js` is the ground, `sites.js` the places and their numbers, `play.js` what happens there, `home.js` the epilogue |
| `js/motion.js`, `mdl/motion.bin` | Recorded human motion on the hero's skeleton, low-gravity stride, feet on real ground |
| `js/eye.js` | First person and the helmet glass |
| `js/music.js`, `snd/` | Score, sounds, the ship AI's voice |
| `data/tiles/` | Height maps and seamless ground tiles |
| `kit/` | The parts of this that other games can use, and how |
| `docs/HANDOFF.md` | Everything needed to carry on with the project somewhere else |
| `js/gargantua.js`, `js/flyby.js` | The traced black hole (every scene uses it) and the horizon flight |
| `js/player.js` | The hero: model, suit, animation, movement |
| `js/rock.js`, `js/env.js`, `js/earth.js`, `js/doomsky.js` | Shared rock, lighting, Earth and sky |
| `js/body.js`, `mdl/`, `tools/` | Suit and people: loader, packs, and the scripts that build them (see CREDITS.md) |
| `tex/` | Earth (day, night, clouds) and Mars maps |

Car model: *Car Concept* (Khronos Group, CC BY 4.0), modified. Full list in [CREDITS.md](CREDITS.md).
