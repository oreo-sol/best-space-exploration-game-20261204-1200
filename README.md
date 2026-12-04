# STARLIGHT CARTOGRAPHER — THE VERMILION REACH

[![make.fun bounty](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/oreo-sol/best-space-exploration-game-20261204-1200/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/oreo-sol/best-space-exploration-game-20261204-1200/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)

A complete space exploration game for the [make.fun bounty](https://make.fun/bounty/best-space-exploration-game-20261204-1200): pilot the survey skiff **Kestrel** through the uncharted Vermilion Reach, chart five worlds, mind your fuel, recover the lost probe from the derelict VSS Meridian, map the Vermilion Veil anomaly — and bring the log home.

## Play

Serve `game/` with any static server (`node serve.ts`, then open http://localhost:8080) and play in desktop Chrome. No network requests, no assets but code — all art is drawn on canvas and all sound is synthesized with WebAudio.

- **WASD / arrows** — thrust and turn (thrust you can see, drift you can feel)
- **S** — brake · **SPACE** — scan a nearby world · **E** — dock at a station
- **M** — star chart · **click** — plot an autopilot course to a point or a world

## The expedition

- **Fuel + time make a route a decision**: thrust burns fuel, the mission clock counts down, refuel only at Halcyon Anchorage.
- **Discoveries change the next move**: every scan pays credits and fills the discovery log; helium-3 scooped at the ringed gas giant Aurelion.
- **Three mission stages**: chart three worlds → recover the lost probe → map the anomaly and return to base. Refit between stages with credits: auxiliary tank, long-range scanner, ion drive tune.
- **Hazards**: an asteroid belt that costs hull, and the sector star's flare zone.
- **Win** by completing all three stages and docking home with a full log. **Lose** on hull 0, fuel 0 adrift, or a spent mission clock.

## Source layout

| File | Job |
| --- | --- |
| `game/src/main.js` | Game loop and screens (title, flight, refit, complete, game over) |
| `game/src/config.js` | Tuning numbers, the six worlds, mission stages, upgrades |
| `game/src/world.js` | Sector generation — starfield, nebulae, star, asteroid belt |
| `game/src/ship.js` | The Kestrel — thrust physics, fuel, hull, docking, refuel |
| `game/src/scan.js` | Scanner — lock, hold, discovery; helium-3 scooping |
| `game/src/log.js` | Discovery log with mission-clock timestamps |
| `game/src/hud.js` | Instrument panel — gauges, resources, clock, log, minimap |
| `game/src/audio.js` | WebAudio synth — thrust hum, scan ping, discovery chime, pad |
| `game/src/render.js` | Canvas drawing — space, worlds, belt, ship, scan ring |
| `game/src/shots.js` | `?shot=` preset states for the screenshots |
| `game/src/input.js` | Keyboard, mouse, autopilot steering |

Screenshots in `screenshots/` are real renders of the game's own code (`?shot=` presets): the exploration cover first, then title, discovery and mission-complete views.
