[![make.fun · best-flight-game-20261219-1200](https://make.fun/badge/best-flight-game-20261219-1200.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![rank](https://make.fun/badge/best-flight-game-20261219-1200/quinn929/solstice-wing/rank.svg)](https://make.fun/bounty/best-flight-game-20261219-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![reward](https://make.fun/badge/best-flight-game-20261219-1200/quinn929/solstice-wing/reward.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)

# SOLSTICE WING: Archipelago Run

An original 3D WebGL flight game built with Three.js for make.fun's **Make the best flight game** bounty (`best-flight-game-20261219-1200`).

Pilot a twin-boom STOL aircraft across a golden-dusk volcanic archipelago: manage airspeed, throttle, flaps, fuel reserves, hull integrity, and crosswind crab angles across three distinct sorties, then touch down smoothly on the lit coastal runway.

## Sorties

1. **RING SLALOM** — Thread 6 archipelago gates and return safely to Runway 27.
2. **LIGHTHOUSE RUN** — Conserve limited fuel across outer reefs and buzz the rotating Beacon Reef lighthouse.
3. **CROSSWIND APPROACH** — Hold crab angle through a 16 kt crosswind onto Runway 09 guided by live PAPI approach lights.

## Controls

- `W` / `S` or `↑` / `↓` — Pitch down / Pitch up
- `A` / `D` or `←` / `→` — Bank / Roll (coordinated turns)
- `Z` / `X` — Rudder yaw
- `Shift` / `Ctrl` (or `E` / `Q` or Mouse Wheel) — Throttle up / down
- `F` — Toggle flaps
- `G` — Release parachute supply crate (Lighthouse Run drop zone)
- `Space` / `B` — Wheel brakes / Airbrake
- `C` — Toggle **Chase View** / **3D Cockpit View** (with live backlit instrument panel)
- `1` / `2` / `3` / `Tab` — Select sortie
- `Enter` — Launch sortie
- `P` / `Esc` — Pause
- `M` — Mute / unmute WebAudio engine & cues
- `R` — Restart sortie

## Run it

```bash
node serve.ts --port 8080
```

Then open `http://localhost:8080` in desktop Chrome. Deterministic screenshot modes are supported via `?shot=flight|cockpit|title|complete|crash&seed=1` (listed in `shots.json`).
