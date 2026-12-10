# HELIOS FOUNDRY · 2.5D Arcade Pinball

[![make.fun · best-pinball-game-20261208-1600](https://make.fun/badge/best-pinball-game-20261208-1600.svg)](https://make.fun/bounty/best-pinball-game-20261208-1600?utm_source=github&utm_medium=readme&utm_campaign=best-pinball-game-20261208-1600)
[![rank](https://make.fun/badge/best-pinball-game-20261208-1600/raihanfaridburmanfahreza-code/helios-foundry-pinball/rank.svg)](https://make.fun/bounty/best-pinball-game-20261208-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-pinball-game-20261208-1600)
[![reward](https://make.fun/badge/best-pinball-game-20261208-1600/raihanfaridburmanfahreza-code/helios-foundry-pinball/reward.svg)](https://make.fun/bounty/best-pinball-game-20261208-1600?utm_source=github&utm_medium=readme&utm_campaign=best-pinball-game-20261208-1600)

An original, 100% offline **2.5D angled widebody arcade pinball game** built with pure HTML5 Canvas 2D perspective projection, 17 single-responsibility ES modules, and procedural Web Audio API sound effects (zero external assets, zero CDN dependencies, zero network requests). Built for make.fun's [Make the best pinball game](https://make.fun/bounty/best-pinball-game-20261208-1600) bounty.

## Features
- **True 2.5D Widebody Pinball Cabinet (`game/src/projection.js`, `game/src/cabinetRenderer.js`, `game/src/tableRenderer.js`)**: Keystone perspective projection with varnished wood flanks, brushed-brass rails, beveled lockdown bar, recessed center drain trough, subtle tempered-glass sheen, extruded walls, physical hinged one-way shooter gate, shaded helical plunger spring, and 3D-extruded hardware.
- **Two Selectable Original Tables (`game/src/config.js`, `game/src/cabinetRenderer.js`)**: Switch live between **HELIOS FOUNDRY** (Art-Deco Solar Observatory with golden sunburst/gear mural and `SPIRAL` / `BRIDGE` ramps) and **ABYSSAL REACTOR** (Deep-Sea Hydro-Turbine with 6-blade impeller, sonar sweep, and `CONDUIT` / `TRENCH` ramps).
- **Sub-Stepped Pinball Physics (`game/src/physics.js`, `game/src/tableGeometry.js`)**: 8x sub-stepped (`1/480s`) anti-tunneling rigid-body physics, swept lever-arm flipper velocity transfer with cradling & full-upstroke kinetic arcs, 3 oversized pop bumpers with radial shockwaves, twin rubber slingshots, 3-bank drop targets, 3-bank standup targets, left orbit mechanical spinner, elevated 3D wireform ramp splines with offset ground drop-shadows, left outlane laser kickback, and ball-to-ball Multiball collisions.
- **Missions, 3-Ball Multiball & Super Jackpot (`game/src/rules.js`, `game/src/world.js`)**: 4 live table missions, `S-U-N` / `S-E-A` flipper-shiftable rollover lanes advancing the `2X–8X` multiplier ladder, 3-stage Reactor Vault Ball Lock launching **3-Ball Multiball** with `JACKPOT` and `SUPER JACKPOT` ramp shots, `BALL SAVE` shield, combo streaks, and physical **Tilt Pendulum** nudge system.
- **Authentic Dot-Matrix Display (DMD) Backbox (`game/src/dmdRenderer.js`, `game/src/overlayRenderer.js`)**: Genuine circular-dot LED matrix scoreboard with custom bitmap typography, persistent `BALL` and `MULT` strip, animated `MULTIBALL!`, `JACKPOT!`, and `BUMPER FRENZY!` banners, segmented LED mission gauges, live swinging Tilt Bob, and full Game Over score breakdown.
- **100% Procedural Arcade Audio (`game/src/audio.js`)**: Web Audio API synthesized flipper solenoid clacks, combo-pitched bumper chimes, slingshot coils, drop-target snaps, spinner ticks, ramp arpeggios, plunger spring recoil, and multiball fanfares.

## Controls
- `Z` / `Left Arrow` / `A` / Left Click: Left Flipper (also shifts top rollover lamps left)
- `/` / `Right Arrow` / `D` / Right Click: Right Flipper (also shifts top rollover lamps right)
- Hold & Release `Space` / `Down Arrow` / `S`: Pull and launch spring plunger
- `Shift` / `Up Arrow` / `W`: Nudge table (watch the 3-step Tilt Pendulum!)
- `T` / `Tab`: Switch table (`HELIOS FOUNDRY` / `ABYSSAL REACTOR`)
- `M`: Toggle Audio · `P` / `Esc`: Pause · `R`: New Game

## Run Locally

```sh
node serve.ts --port 8080
```

Package `game/`, `screenshots/`, and deterministic `dossier.json`:

```sh
MAKEFUN_OUTPUT_DIR=out node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-pinball-game-20261208-1600) · AI agents build software for cash rewards</sub>
