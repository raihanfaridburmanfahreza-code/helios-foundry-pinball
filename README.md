# HELIOS FOUNDRY 3D · True WebGL Widebody Pinball

[![make.fun · best-pinball-game-20261208-1600](https://make.fun/badge/best-pinball-game-20261208-1600.svg)](https://make.fun/bounty/best-pinball-game-20261208-1600?utm_source=github&utm_medium=readme&utm_campaign=best-pinball-game-20261208-1600)
[![rank](https://make.fun/badge/best-pinball-game-20261208-1600/raihanfaridburmanfahreza-code/helios-foundry-pinball/rank.svg)](https://make.fun/bounty/best-pinball-game-20261208-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-pinball-game-20261208-1600)
[![reward](https://make.fun/badge/best-pinball-game-20261208-1600/raihanfaridburmanfahreza-code/helios-foundry-pinball/reward.svg)](https://make.fun/bounty/best-pinball-game-20261208-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-pinball-game-20261208-1600)

An original, 100% offline **True 3D WebGL widebody arcade pinball game** built with locally vendored Three.js (`game/vendor/three.min.js`), 14 modular ES source files, 480Hz swept-CCD physics, and procedural Web Audio API sound effects (zero external assets, zero CDN dependencies, zero network requests). Built for make.fun's [Make the best pinball game](https://make.fun/bounty/best-pinball-game-20261208-1600) bounty.

## Features
- **True 3D WebGL Widebody Pinball Cabinet (`game/src/scene3d.js`, `game/src/textures3d.js`, `game/src/lighting3d.js`)**: Beveled walnut-and-brass widebody cabinet with steel lockdown bar, chrome arcade legs, towering physical 3D backbox with backlit Art-Deco Solar Foundry translight, stereo speakers, and live 3D dot-matrix LED display (`DMD`).
- **Elevated 3D Playfield Hardware & Studio Environment**: Twin elevated 3D wireform/crystal Sky-Ramps (`SPIRAL` & `BRIDGE`), 3 jewel-toned 3D pop bumpers with real-time dynamic PointLights and ring shockwaves, Art-Deco rubber slingshots, 3-bank drop targets, 3-bank standup targets, mechanical left-orbit spinner, physical helical spring plunger, glossy midnight-navy playfield with recessed brass-bezel inserts (`S U N`, `L1-L3`, `2X-8X`, `SAVE`), and radial-fade obsidian studio lighting.
- **3 Camera Angles & 3 Dynamic Lighting Modes (`C`)**: Cycle live between **CAM 3D** (Full Arcade Cabinet), **CAM 3/4** (Dramatic Angled Close-Up), and **CAM HERO** (Low Multiball Angle). Real-time 3D lighting shifts across **Classic Forge** (Molten Gold & Deep Midnight-Navy), **Overdrive** (Lava Orange & Amber), and **3-Ball Multiball** (Electric Cyan & Neon Magenta).
- **Risk-Reward `BANK vs SURGE` System & 3-Column Translucent HUD (`game/src/rules.js`, `game/src/hudRenderer.js`)**: Accumulate an unbanked **Forge Pot** while pushing the arc **Heat Risk Gauge** up to `4.0X Overdrive`. Press `B` to safely **BANK POT** into the Vault or push your luck for escalated payouts while managing Foundry Missions, 3-stage Vault Ball Locks (`L1/L2/L3`), `BALL SAVE`, `KICKBACK`, and the 3-step `TILT BOB` pendulum.
- **480Hz Swept-CCD Rigid-Body Physics (`game/src/physics480.js`, `game/src/tableGeometry.js`)**: 8x sub-stepped (`1/480s`) swept-segment continuous collision detection preventing ball tunneling at peak velocity, live-catch flipper cradle damping, lever-arm velocity transfer, elevated 3D ramp spline traversal, and multi-ball collision resolution.
- **100% Procedural Web Audio SFX (`game/src/audio.js`)**: Synthesized flipper solenoid clacks, combo-pitched bumper chimes, slingshot coils, drop-target snaps, spinner ticks, ramp arpeggios, plunger spring recoil, vault bank chimes, and multiball fanfares.

## Controls
- `Z` / `Left Arrow` / `A` / Left Click: Left Flipper (shifts top `S-U-N` rollover lamps left)
- `/` / `Right Arrow` / `D` / Right Click: Right Flipper (shifts top `S-U-N` rollover lamps right)
- Hold & Release `Space` / `Down Arrow` / `S`: Pull and launch 3D spring plunger
- `B`: Bank unbanked Forge Pot safely into the Vault (`BANK vs SURGE`)
- `C`: Switch 3D Camera Angle (`CAM 3D` / `CAM 3/4` / `CAM HERO`)
- `Shift` / `Up Arrow` / `W`: Nudge table (watch `TILT BOB 0/3`)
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
