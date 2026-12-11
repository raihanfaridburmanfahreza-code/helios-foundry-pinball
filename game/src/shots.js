// Deterministic live-simulation V4 Endgame screenshot stager for all 4 showcase scenes:
//   ?shot=cover      -> CAM 3D Full-Bleed Cover (Classic Gold/Cyan, Astrolabe + Crucible + 2-Ball Tube + 2 Active Balls, ZERO blocking pill!)
//   ?shot=overdrive  -> HUD-FREE MACRO LOW (Brass Flippers snapping, Piston Slings, Molten Grates, MAG-POST, Open Astrolabe 4.0X Lava!)
//   ?shot=multiball  -> HUD-FREE MACRO TOP (Open Astrolabe Cyan/Magenta, Tilting Crucible Pour, Tesla Bumpers, 3-Ball Tube, 3 Balls + JACKPOT DMD!)
//   ?shot=gameover   -> Full-Bleed 3-Column Foundry Ledger + Warm Ivory Medals + Interactive Workshop + 10-Zone Table Blueprint!

import { FRAME_STEP } from './config.js';
import { showDmdBanner } from './rules.js';

function autopilot(state, stepIndex) {
  let leftFlipper = false;
  let rightFlipper = false;
  let plungerHold = false;
  for (const b of state.balls) {
    if (!b.active) continue;
    if (b.inShooter) {
      plungerHold = stepIndex % 55 < 42;
      continue;
    }
    if (b.rampId !== null) continue;
    if (b.y > 725 && b.y < 845 && b.vy > -120) {
      if (b.x >= 132 && b.x <= 246) leftFlipper = true;
      if (b.x > 242 && b.x <= 362) rightFlipper = true;
    }
  }
  return { leftFlipper, rightFlipper, plungerHold, nudgeX: 0, nudgeY: 0 };
}

function advance(world, steps) {
  for (let i = 0; i < steps; i += 1) {
    world.step(FRAME_STEP, autopilot(world.state, i));
  }
}

function shootRamp(world, ball, rampIndex) {
  const r = world.state.geometry.ramps[rampIndex];
  ball.x = r.entryX;
  ball.y = r.entryY + 14;
  ball.vx = rampIndex === 0 ? -90 : 90;
  ball.vy = -820;
  ball.inShooter = false;
  ball.rampCooldown = 0;
  ball.trail = [];
}

function shootBumper(world, ball, idx, fromRight = false) {
  const b = world.state.geometry.bumpers[idx];
  ball.x = b.x + (fromRight ? 26 : -26);
  ball.y = b.y + b.r + 24;
  ball.vx = fromRight ? -215 : 215;
  ball.vy = -700;
  ball.inShooter = false;
  ball.trail = [];
}

export function stageShot(name, world) {
  const key = String(name || 'cover').toLowerCase();

  if (key === 'cover') {
    // Shot 1 (HERO COVER): CAM 3D Bigger Full-Bleed Classic Gold/Cyan + ZERO floating tooltip pill!
    world.reset(false);
    world.cycleCamera(0);
    world.state.bestScore = 3842600;
    advance(world, 75);

    const ballA = world.state.balls[0];
    if (ballA) {
      world.state.ballNumber = 2;
      world.state.rolloverLit = [true, true, false, true, true, false];
      world.state.dropTargetsDown = [false, false, false];
      world.state.standupLit = [true, true, false];
      world.state.rules.multiplierIndex = 3; // 4X
      world.state.rules.bumperHits = 7;
      world.state.rules.rampShots = 3;
      world.state.rules.comboCount = 4;
      world.state.rules.maxCombo = 4;
      world.state.rules.lockedBalls = 2; // Shows 2 gleaming chrome balls physically inside the Glass Vault Tube!
      world.state.rules.unbankedPot = 86500;
      world.state.rules.heat = 0.58;
      world.state.rules.overdriveActive = false;
      world.state.rules.score = 1284500;
      world.state.effects.rings.length = 0;
      world.state.effects.sparks.length = 0;

      const ballB = { ...ballA, x: 300, y: 766, z: 0, vx: -145, vy: -860, inShooter: false, rampId: null, trail: [] };
      world.state.balls.push(ballB);
      shootRamp(world, ballA, 0);
      for (let i = 0; i < 14; i += 1) {
        world.step(FRAME_STEP, { leftFlipper: false, rightFlipper: i >= 5, plungerHold: false, nudgeX: 0, nudgeY: 0 });
      }
      const sp = world.state.geometry.ramps[0].spline;
      const apexIdx = Math.min(sp.length - 2, 20);
      ballA.active = true;
      ballA.rampId = 0;
      ballA.x = sp[apexIdx].x;
      ballA.y = sp[apexIdx].y;
      ballA.z = sp[apexIdx].z;
      ballA.trail = [];
      for (let k = 0; k < 18; k += 1) {
        const pt = sp[Math.max(0, apexIdx - k)];
        ballA.trail.push({ x: pt.x, y: pt.y, z: pt.z });
      }
      world.state.dropTargetsDown = [false, false, false];
      world.state.centerPost = { active: true, timer: 10, cooldown: 0, raised: 1, flash: 0.85 };
      world.state.astrolabeOpen = 0.55;
      world.state.crucibleTilt = 0.34;
      world.state.bumperFlashes[0] = 0.78;
      world.state.bumperFlashes[2] = 0.96;
      world.state.rampFlashes[0] = 1.0;
      world.addRing(245, 336, 18, 0x00e8ff, 104, 0.45);
      world.addSparks(ballA.x, ballA.y, ballA.z + 8, 0x00f4ff, 18);
      world.addSparks(245, 108, 34, 0xffd25a, 14);
      world.state.lightingMode = 'classic';
      showDmdBanner(world.state.rules, 'SKY-RAMP X4!', 'BANK 216K READY', 2.6, 'gold');
    }
    return { screen: 'play' };
  }

  if (key === 'overdrive') {
    // Shot 2 (HUD-FREE MACRO LOW): Low 3/4 Action Macro on Brass-Inlaid Flippers, Piston Slingshots,
    // Molten Floor Grates, Center MAG-POST, chrome ball snapping + OPEN Astrolabe Core in Volcanic Overdrive 4.0X!
    world.reset(false);
    world.cycleCamera(3); // MACRO LOW (HUD-FREE!)
    world.state.bestScore = 3842600;
    advance(world, 65);

    const ball = world.state.balls[0];
    if (ball) {
      world.state.ballNumber = 2;
      world.state.rolloverLit = [true, true, true, true, true, true];
      world.state.dropTargetsDown = [false, false, false];
      world.state.standupLit = [true, true, true];
      world.state.rules.multiplierIndex = 4; // 6X
      world.state.rules.lockedBalls = 2;
      world.state.rules.unbankedPot = 194000;
      world.state.rules.heat = 0.94;
      world.state.rules.peakHeat = 0.94;
      world.state.rules.overdriveActive = true;
      world.state.rules.score = 1946800;
      world.state.effects.rings.length = 0;
      world.state.effects.sparks.length = 0;

      // Launch ball violently off the snapping Right Brass-Inlaid Flipper directly past the glowing MAG-POST toward the open Astrolabe!
      ball.x = 292;
      ball.y = 772;
      ball.z = 0;
      ball.vx = -220;
      ball.vy = -940;
      ball.inShooter = false;
      ball.rampId = null;
      ball.trail = [];
      for (let i = 0; i < 10; i += 1) {
        world.step(FRAME_STEP, { leftFlipper: false, rightFlipper: true, plungerHold: false, nudgeX: 0, nudgeY: 0 });
      }
      world.state.centerPost = { active: true, timer: 11, cooldown: 0, raised: 1, flash: 0.95 };
      world.state.astrolabeOpen = 1.0; // Brass iris petals flung WIDE OPEN exposing molten lava pit!
      world.state.crucibleTilt = 0.56;
      world.state.slingFlashes = [0.65, 0.95];
      world.state.bumperFlashes = [0.8, 0.7, 0.95];
      world.state.rampFlashes = [0.85, 0.9];
      world.addRing(245, 505, 14, 0xff5a0c, 128, 0.45);
      world.addSparks(ball.x, ball.y, 12, 0xffd244, 24);
      world.addSparks(245, 505, 22, 0xff5a0c, 22);
      world.state.lightingMode = 'overdrive';
      world.state.effects.macroStrip = 'BRASS FLIPPER SNAPS 56° IN 32 ms · 80g STEEL BALL · 4.2 m/s LAUNCH · ASTROLABE IRIS 4.0X OVERDRIVE';
      showDmdBanner(world.state.rules, 'OVERDRIVE 4X!', 'MOLTEN CORE OPEN', 2.8, 'orange');
    }
    return { screen: 'play' };
  }

  if (key === 'multiball') {
    // Shot 3 (HUD-FREE MACRO TOP): Upper-Deck Mechanical Toy & Ramp Macro showcasing Open Astrolabe Core
    // crackling Cyan/Magenta, Tilting Crucible pouring plasma, 3 Tesla-Coil Bumpers, 3-Ball Glass Vault Tube & 3 Chrome Balls!
    world.reset(false);
    world.cycleCamera(4); // MACRO TOP (HUD-FREE!)
    world.state.bestScore = 3842600;
    advance(world, 70);

    const primary = world.state.balls[0];
    if (primary) {
      world.state.ballNumber = 2;
      world.state.rolloverLit = [true, true, true, true, true, true];
      world.state.dropTargetsDown = [false, false, false];
      world.state.standupLit = [true, true, true];
      world.state.rules.multiplierIndex = 5; // 8X
      world.state.rules.lockedBalls = 2;
      world.state.rules.lockLit = true;
      world.state.rules.unbankedPot = 165000;
      world.state.rules.heat = 0.86;
      world.state.rules.score = 2688900;

      primary.x = world.state.geometry.lockVault.x;
      primary.y = world.state.geometry.lockVault.y + 8;
      primary.vx = 0;
      primary.vy = -120;
      primary.inShooter = false;
      primary.vaultCooldown = 0;
      advance(world, 12);
      world.state.effects.rings.length = 0;
      world.state.effects.sparks.length = 0;

      const balls = world.state.balls.filter((b) => b.active);
      if (balls[0]) {
        balls[0].vaultTimer = 0;
        shootRamp(world, balls[0], 1);
      }
      if (balls[1]) shootBumper(world, balls[1], 0, true);
      if (balls[2]) shootRamp(world, balls[2], 0);

      for (let i = 0; i < 15; i += 1) {
        world.step(FRAME_STEP, { leftFlipper: false, rightFlipper: false, plungerHold: false, nudgeX: 0, nudgeY: 0 });
      }
      // Position all 3 blazing chrome balls clearly inside the Macro Upper Toy frame!
      const spR = world.state.geometry.ramps[1].spline;
      const spL = world.state.geometry.ramps[0].spline;
      if (balls[0]) {
        const idx = 22;
        balls[0].rampId = 1; balls[0].x = spR[idx].x; balls[0].y = spR[idx].y; balls[0].z = spR[idx].z;
        balls[0].trail = Array.from({ length: 14 }, (_, k) => spR[Math.max(0, idx - k)]);
      }
      if (balls[2]) {
        const idx = 18;
        balls[2].rampId = 0; balls[2].x = spL[idx].x; balls[2].y = spL[idx].y; balls[2].z = spL[idx].z;
        balls[2].trail = Array.from({ length: 14 }, (_, k) => spL[Math.max(0, idx - k)]);
      }
      world.state.astrolabeOpen = 1.0;
      world.state.crucibleTilt = 0.62; // Crucible tilting forward pouring luminous plasma!
      world.state.bumperFlashes = [1.0, 0.92, 0.96];
      world.state.rampFlashes = [1.0, 1.0];
      world.addRing(192, 244, 18, 0xff22dc, 108, 0.48);
      world.addRing(245, 336, 18, 0x00f4ff, 118, 0.48);
      world.addSparks(245, 92, 46, 0x38f6ff, 22);
      world.addSparks(245, 336, 22, 0xff32dc, 20);
      world.state.lightingMode = 'multiball';
      world.state.effects.macroStrip = 'CRUCIBLE POUR +280K · 3-BALL GLASS VAULT TUBE · 26.4 u/s SKY-BRIDGE · TESLA TURBINE OVERLOAD';
      showDmdBanner(world.state.rules, 'JACKPOT!', '3-BALL MULTIBALL', 3.0, 'cyan');
    }
    return { screen: 'play' };
  }

  // Shot 4: Full-Bleed 3-Column Foundry Ledger + Warm Ivory Medals + Interactive Workshop + 10-Zone Blueprint!
  world.reset(false);
  world.cycleCamera(0);
  world.state.bestScore = 2640000;
  advance(world, 60);
  world.state.ballNumber = 3;
  world.state.rolloverLit = [true, true, true, true, true, true];
  world.state.rules.score = 3842600;
  world.state.rules.scoreByMechanic = {
    ramps: 842000,
    vault: 516000,
    bumpers: 488600,
    banks: 912000,
    targets: 264000,
    jackpots: 820000,
  };
  world.state.bestScore = 3842600;
  world.state.isNewBest = true;
  world.state.rules.bumperHits = 44;
  world.state.rules.rampShots = 11;
  world.state.rules.vaultBanks = 4;
  world.state.rules.totalBanked = 912000;
  world.state.rules.overdriveTriggers = 3;
  world.state.rules.jackpotsScored = 4;
  world.state.rules.maxCombo = 7;
  world.state.rules.multiplierIndex = 5; // 8X
  world.state.rules.peakHeat = 0.96;
  world.state.rules.heat = 0.36;
  world.state.rules.unbankedPot = 0;
  world.state.rules.bumperMissionDone = true;
  world.state.runIngotsEarned = 14;
  world.state.forgeIngots = 16;
  world.state.workshopOwned = { coils: true, shield: false, twin_arc: false, mag_post: false };
  world.state.balls = [];
  world.state.lightingMode = 'classic';
  showDmdBanner(world.state.rules, 'GRAND ARTIFICER', '3,842,600', 5.0, 'gold');
  return { screen: 'gameover' };
}
