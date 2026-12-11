# HELIOS FOUNDRY: SOLAR TITAN · 3-Flipper Cathedral Edition

[![make.fun · best-pinball-game-20261208-1600](https://make.fun/badge/best-pinball-game-20261208-1600.svg)](https://make.fun/bounty/best-pinball-game-20261208-1600?utm_source=github&utm_medium=readme&utm_campaign=best-pinball-game-20261208-1600)
[![rank](https://make.fun/badge/best-pinball-game-20261208-1600/raihanfaridburmanfahreza-code/helios-foundry-pinball/rank.svg)](https://make.fun/bounty/best-pinball-game-20261208-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-pinball-game-20261208-1600)
[![reward](https://make.fun/badge/best-pinball-game-20261208-1600/raihanfaridburmanfahreza-code/helios-foundry-pinball/reward.svg)](https://make.fun/bounty/best-pinball-game-20261208-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-pinball-game-20261208-1600)

An original, 100% offline **True 3D WebGL2 3-Flipper Cathedral Pinball Game** built with locally vendored Three.js (`game/vendor/three.min.js`), a 100% authored custom 2-pass WebGL2 HDR Bloom pipeline, an elevated Upper Glass Gantry Deck with a working 3rd Upper Mini-Flipper, a sculpted pop-up 3D **Solar Titan Boss** with 5 destructible orbiting hexagonal shield plates, a 240-frame `0.4x SLOW-MO` Instant Replay engine, a layered liquid molten Crucible pour, 480Hz swept-CCD physics, persistent Foundry Workshop upgrades, and procedural Web Audio API sound effects (zero external assets, zero CDN dependencies, zero network requests). Built for make.fun's [Make the best pinball game](https://make.fun/bounty/best-pinball-game-20261208-1600) bounty.

## Features
- **Custom WebGL2 2-Pass HDR Bloom Pipeline (`game/src/bloom3d.js`)**: 100% authored post-processing pipeline over `THREE.WebGLRenderTarget` (`HalfFloatType` with automatic fallback, soft-knee bright-pass extraction, 2-iteration separable 9-tap H/V Gaussian blur, and ACES Filmic additive composite) giving electric cyan, molten gold, and magenta-crimson light halos without washing out the DMD or HUD.
- **Elevated Upper Glass Gantry Deck & Working 3rd Upper Mini-Flipper (`game/src/tableGeometry.js`, `game/src/physics480.js`, `game/src/scene3d.js`)**: Smoked obsidian-glass brass-girder upper playfield deck hosting a fully functional 3rd Brass-Inlaid Mini-Flipper (480Hz swept-CCD physics) positioned for cross-shot Boss strikes, Sky-Ramp feeds, and 3-Ball Vault Locks.
- **Sculpted Pop-Up 3D Boss ("THE SOLAR TITAN") + 5 Orbiting Hex Shields (`game/src/scene3d.js`, `game/src/rules.js`)**: Art-Deco mechanical colossus (tapered obsidian-brass helmet with crescent visor and sunburst halo crown, rounded dark-brass knight pauldrons, glowing chest reactor core, 5 destructible orbiting hexagonal shield plates, and diegetic HP Bar) emerging through the 8 opening brass iris petals of the Solar Astrolabe Core. Shatter all shields and strike the core for a `+250,000` Boss Kill Jackpot.
- **Real-Time Ring-Buffer `0.4x SLOW-MO` Instant Replay (`game/src/replay.js`)**: Continuously records 240 frames (4 seconds at 60Hz) of ball coordinates, all 3 flipper angles, Boss shields, lighting, and impact events; press `R` anytime for cinematic slow-motion playback complete with a glowing 3D trajectory arc ribbon, impact starburst, and frame scrubber.
- **Layered Liquid Molten Crucible Pour & Bespoke 3D Hero Toys**: Upper-deck tilting Crucible pouring an organic curving white-hot & fiery magma stream with animated splash ripples, falling droplets, and flying sparks; crystal-clear elevated **3-Ball Glass & Brass Vault Lock Tube**; ribbed copper **Tesla-Coil Bumpers**; **Brass Piston-Anvil Slingshots**; twin elevated metallic **Sky-Ramps (`SPIRAL` & `SKY-BRIDGE`)**; retractable **Center Pop-Up MAG-POST (`[E]`)**; `H-E-L-I-O-S` rollover bank; sculpted **Solar Gyro Crown Topper**; and grounded Art-Deco Foundry Cathedral arches.
- **Master 3-Column Foundry Ledger + `B1–B3` Drain Map + Interactive Workshop (`game/src/hudRenderer.js`)**: Post-run dashboard featuring a 6-system **Score By Mechanic** chart, **Mastery Rank** (`S · GRAND ARTIFICER`), Hall of Fame, warm ivory **Foundry Ingots & Medals** ledger, clickable **Foundry Workshop** (4 persistent gameplay upgrades: *Overclocked Coils*, *Thermal Core Shield*, *Twin-Arc Multiplier*, *Magnetic Post Assist*), and a **10-Zone Vector Table Blueprint** overlaid with real **B1–B3 Ball Drain Map** paths.

## Controls
- `Z` / `Left Arrow` / `A` / Left Click: Left Brass Flipper (shifts top `H-E-L` rollovers left)
- `/` / `Right Arrow` / `D` / Right Click: Right Brass Flipper + 3rd Upper Gantry Flipper (shifts `H-E-L` right)
- `U` / `Right Shift` / `]`: Dedicated 3rd Upper Glass Gantry Mini-Flipper
- Hold & Release `Space` / `Down Arrow` / `S`: Pull and launch 3D brass spring plunger
- `R`: Toggle `0.4x SLOW-MO` Instant Replay with 3D trajectory arc
- `B`: Tilt Liquid Crucible & Bank unbanked Forge Pot into the Vault (`BANK vs SURGE`)
- `E`: Raise Center Pop-Up Cyan Heat Shield Drain Post (`MAG-POST`)
- `C`: Cycle 5 3D Cameras (`CAM 3D` / `CAM 3/4` / `CAM HERO` / `REPLAY` / `MACRO TOP`)
- `Shift` / `Up Arrow` / `W`: Nudge table (`TILT 0/3`)
- `H`: Rules · `M`: Audio · `P` / `Esc`: Pause · `N`: New Game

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
