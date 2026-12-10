# HELIOS FOUNDRY 3D · Full-Bleed True WebGL Widebody Pinball

[![make.fun · best-pinball-game-20261208-1600](https://make.fun/badge/best-pinball-game-20261208-1600.svg)](https://make.fun/bounty/best-pinball-game-20261208-1600?utm_source=github&utm_medium=readme&utm_campaign=best-pinball-game-20261208-1600)
[![rank](https://make.fun/badge/best-pinball-game-20261208-1600/raihanfaridburmanfahreza-code/helios-foundry-pinball/rank.svg)](https://make.fun/bounty/best-pinball-game-20261208-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-pinball-game-20261208-1600)
[![reward](https://make.fun/badge/best-pinball-game-20261208-1600/raihanfaridburmanfahreza-code/helios-foundry-pinball/reward.svg)](https://make.fun/bounty/best-pinball-game-20261208-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-pinball-game-20261208-1600)

An original, 100% offline **Full-Bleed True 3D WebGL widebody arcade pinball game** built with locally vendored Three.js (`game/vendor/three.min.js`), 14 modular ES source files, 480Hz swept-CCD physics, and procedural Web Audio API sound effects (zero external assets, zero CDN dependencies, zero network requests). Built for make.fun's [Make the best pinball game](https://make.fun/bounty/best-pinball-game-20261208-1600) bounty.

## Features
- **Full-Bleed Super-Widebody 3D Cabinet & Living Art-Deco Foundry Hall (`game/src/scene3d.js`, `game/src/textures3d.js`, `game/src/lighting3d.js`)**: Wide-perspective 3D widebody cabinet with illuminated Art-Deco diamond chevron rail friezes, towering physical 3D backbox with sunlit translight, stereo speakers, ultra-bright chunky amber/cyan **3D LED DMD**, sculpted **3D Solar Gyro Crown Topper** (sunburst blades + counter-rotating brass gimbal rings + molten plasma core), twin shoulder plasma sconces, vaulted 3D foundry gantry arches, 4 dark-gunmetal Art-Deco floor lanterns, and rising molten embers.
- **High-Contrast Pitch-Obsidian Playfield, Rotating Solar Reactor Core & Pop-Up `MAG-POST`**: Wet-lacquered dark obsidian playfield with backlit acrylic inserts (`H-E-L-I-O-S` rollover bank, `L1-L3` vault locks, `2X-8X` multipliers, `SAVE`), a recessed **3D Rotating Solar Reactor Core** centerpiece displaying live multipliers, 3 **Chrome/Brass Turbine Pop Bumpers** with real-time PointLights, twin metallic wireform **Sky-Ramps** with animated chase LEDs and backlit 3D entrance marquees (`SPIRAL` & `SKY-BRIDGE`), glowing neon drop/standup targets, dark gold-trimmed slingshots, brass helical plunger, and a retractable **Center Pop-Up Cyan Heat Shield Drain Post (`[E]`)**.
- **3 Full-Bleed Camera Angles (`C`) & 3 Dramatic HDR Lighting Modes**: Switch live between **CAM 3D** (Full Arcade), **CAM 3/4** (Dramatic Angled Close-Up), and **CAM HERO** (Low Multiball Angle) with real-time world lighting shifts across **Classic Forge** (Molten Gold & Cyan), **Overdrive 4X** (Volcanic Crimson-Orange Furnace), and **3-Ball Multiball** (Electric Cyan & Neon Magenta Plasma Storm).
- **Compact Floating Glass HUD, Diegetic Target Badges & `BANK vs SURGE` Risk-Reward (`game/src/rules.js`, `game/src/hudRenderer.js`)**: Unobstructed upper-corner floating glass telemetry cards + slim bottom micro-docks (`NEW / LAUNCH / POST [E]` and `CAM / SFX / RULES`), 3D-projected diegetic in-world target badges, semicircular **Heat Risk Gauge** (`1.5X` to `4.0X Overdrive`), `BANK POT [B]`, Keep-It-Alive defense grid, and framed Match Debrief with Hall of Fame over the illuminated 3D cabinet.
- **480Hz Swept-CCD Physics & Procedural Web Audio (`game/src/physics480.js`, `game/src/audio.js`)**: 8x sub-stepped (`1/480s`) swept-segment continuous collision detection preventing tunneling, live-catch flipper cradle damping, lever-arm velocity transfer, Center Post elastic deflection, elevated 3D ramp splines, multi-ball collisions, and synthesized arcade solenoid/chime/fanfare audio.

## Controls
- `Z` / `Left Arrow` / `A` / Left Click: Left Flipper (shifts top `H-E-L` rollover lamps left)
- `/` / `Right Arrow` / `D` / Right Click: Right Flipper (shifts top `H-E-L` rollover lamps right)
- Hold & Release `Space` / `Down Arrow` / `S`: Pull and launch 3D brass spring plunger
- `B`: Bank unbanked Forge Pot into the Vault (`BANK vs SURGE`)
- `E`: Activate Center Pop-Up Cyan Heat Shield Drain Post (`MAG-POST`)
- `C`: Switch 3D Camera Angle (`CAM 3D` / `CAM 3/4` / `CAM HERO`)
- `Shift` / `Up Arrow` / `W`: Nudge table (`TILT 0/3`)
- `H`: Rules · `M`: Audio · `P` / `Esc`: Pause · `R`: New Game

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
