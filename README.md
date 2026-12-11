# HELIOS FOUNDRY 3D · Bespoke Sculpted WebGL Widebody Pinball

[![make.fun · best-pinball-game-20261208-1600](https://make.fun/badge/best-pinball-game-20261208-1600.svg)](https://make.fun/bounty/best-pinball-game-20261208-1600?utm_source=github&utm_medium=readme&utm_campaign=best-pinball-game-20261208-1600)
[![rank](https://make.fun/badge/best-pinball-game-20261208-1600/raihanfaridburmanfahreza-code/helios-foundry-pinball/rank.svg)](https://make.fun/bounty/best-pinball-game-20261208-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-pinball-game-20261208-1600)
[![reward](https://make.fun/badge/best-pinball-game-20261208-1600/raihanfaridburmanfahreza-code/helios-foundry-pinball/reward.svg)](https://make.fun/bounty/best-pinball-game-20261208-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-pinball-game-20261208-1600)

An original, 100% offline **True 3D WebGL widebody arcade pinball game** built with locally vendored Three.js (`game/vendor/three.min.js`), bespoke sculpted 3D mechanical toys, 480Hz swept-CCD physics, persistent Foundry Workshop upgrades, and procedural Web Audio API sound effects (zero external assets, zero CDN dependencies, zero network requests). Built for make.fun's [Make the best pinball game](https://make.fun/bounty/best-pinball-game-20261208-1600) bounty.

## Features
- **Bespoke Sculpted 3D Hero Toys (`game/src/scene3d.js`, `game/src/textures3d.js`, `game/src/lighting3d.js`)**:
  - **3D Multi-Ring Brass Solar Astrolabe Core**: Counter-rotating brass & chrome armillary rings with **8 articulated brass iris petals** that physically open during Vault Lock, Overdrive, and Multiball to expose a blazing molten/plasma crucible core displaying live multipliers (`2X`–`8X`).
  - **Tilting Molten Foundry Crucible Automaton**: Upper-deck riveted brass & iron cauldron on twin trunnion gantries that tilts forward and pours an incandescent molten gold / plasma stream & sparks during `BANK POT`, Overdrive, and Multiball.
  - **Elevated 3-Ball Glass & Brass Vault Lock Tube**: Crystal glass tube framed by 4 brass compression collars physically showcasing 1, 2, or 3 gleaming mirror-chrome steel balls locked inside.
  - **Sculpted Ribbed Brass Tesla-Coil Bumpers, Brass Piston-Anvil Slingshots & Brass-Inlaid Flippers**: Multi-tier copper-wound Tesla induction bumpers with plasma glass cores and lightning finials, reciprocating hydraulic piston slingshots, and brass-spined thermal-lit flippers.
- **Obsidian-Brass Playfield Mural, Molten Floor Grates & Grounded Foundry Cathedral**: Lacquered obsidian playfield with recessed glowing molten lava floor grates, brushed-brass return wireform habtrails, twin elevated metallic Sky-Ramps (`SPIRAL` & `SKY-BRIDGE`) with chase LEDs & backlit 3D marquees, retractable dark-chrome/cyan **Center Pop-Up MAG-POST (`[E]`)**, `H-E-L-I-O-S` rollover bank, illuminated diamond-frieze widebody cabinet, sculpted **Solar Gyro Crown Topper**, ultra-bright **3D LED DMD**, and grounded Art-Deco Foundry Cathedral pillars & vaulted arches.
- **5 Interactive 3D Cameras (`C`) & 3 Dramatic HDR Lighting Modes**: Cycle between **CAM 3D**, **CAM 3/4**, **CAM HERO**, plus 2 HUD-free cinematic macro cameras (**MACRO LOW** & **MACRO TOP**) with an engineering physics telemetry strip. Real-time lighting shifts dramatically across **Classic Forge** (Molten Gold & Cyan), **Overdrive 4X** (Volcanic Crimson-Amber Furnace), and **3-Ball Multiball** (Electric Cyan & Neon Magenta Plasma Storm).
- **3-Column Foundry Ledger + Persistent Interactive Foundry Workshop (`game/src/hudRenderer.js`, `game/src/rules.js`)**: Post-run dashboard featuring a 6-system **Score By Mechanic** bar chart, **Mastery Rank** badge (`S · GRAND ARTIFICER`), Hall of Fame, warm ivory **Foundry Ingots & Medals** ledger, **10-Zone Vector Table Blueprint**, and a live clickable **Foundry Workshop** where earned Forge Ingots unlock 4 permanent gameplay upgrades (*Overclocked Coils*, *Thermal Core Shield*, *Twin-Arc Multiplier*, *Magnetic Post Assist*).
- **480Hz Swept-CCD Physics & Procedural Web Audio (`game/src/physics480.js`, `game/src/audio.js`)**: 8x sub-stepped (`1/480s`) swept-segment continuous collision detection preventing tunneling, live-catch flipper cradle damping, `BANK vs SURGE` Forge Pot & semicircular Heat Risk Gauge, Center Post elastic deflection, elevated 3D ramp splines, multi-ball collisions, and synthesized arcade audio.

## Controls
- `Z` / `Left Arrow` / `A` / Left Click: Left Brass Flipper (shifts top `H-E-L` rollovers left)
- `/` / `Right Arrow` / `D` / Right Click: Right Brass Flipper (shifts top `H-E-L` rollovers right)
- Hold & Release `Space` / `Down Arrow` / `S`: Pull and launch 3D brass spring plunger
- `B`: Tilt Crucible & Bank unbanked Forge Pot into the Vault (`BANK vs SURGE`)
- `E`: Raise Center Pop-Up Cyan Heat Shield Drain Post (`MAG-POST`)
- `C`: Cycle 5 3D Cameras (`CAM 3D` / `CAM 3/4` / `CAM HERO` / `MACRO LOW` / `MACRO TOP`)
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
