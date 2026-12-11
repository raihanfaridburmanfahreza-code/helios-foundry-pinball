// Deterministic live-simulation V5 Solar Titan Cathedral screenshot stager for all 4 showcase scenes:
//   ?shot=cover     -> CAM 3D Full-Bleed Cover (Backbox+DMD, Upper Glass Gantry+3rd Flipper, Solar Titan Boss+5 Shields,
//                      Liquid Crucible Pour, 2 Chrome Balls+HDR Bloom, clean corner HUD + ZERO touch on bottom lockbar!)
//   ?shot=replay    -> HUD-FREE Dramatic Low-Angle 0.4x SLOW-MO REPLAY (3rd Upper Flipper firing ball along golden 3D arc
//                      shattering Solar Titan Shield HP 2/5 + HDR Bloom + ZERO top-edge DMD clipping!)
//   ?shot=multiball -> HUD-FREE Upper Deck & Liquid Crucible Macro (3-Ball Multiball, Upper Glass Gantry+3rd Flipper,
//                      3-Ball Glass Vault Tube, Layered Liquid Magma Pour + Ripples + Sparks, ZERO SPIRAL/VAULT overlap!)
//   ?shot=gameover  -> Master 3-Column Foundry Ledger + Warm Ivory Medals + Interactive Workshop + 10-Zone Blueprint + B1-B3 Drain Map!

import { FRAME_STEP } from './config.js';
import { showDmdBanner } from './rules.js';

function autopilot(state, stepIndex) {
  let leftFlipper = false;
  let rightFlipper = false;
  let upperFlipper = false;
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
    if (b.x > 350 && b.y > 400 && b.y < 475) upperFlipper = true;
  }
  return { leftFlipper, rightFlipper, upperFlipper, plungerHold, nudgeX: 0, nudgeY: 0 };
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
    // Shot 1 (HERO COVER): Full-Bleed CAM 3D Cathedral Showcase — Classic Molten Gold & Cyan HDR Bloom!
    world.reset(false);
    world.cycleCamera(0);
    world.state.bestScore = 4428600;
    advance(world, 72);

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
      world.state.rules.lockedBalls = 2; // 2 gleaming balls physically inside 3-Ball Glass Vault Tube
      world.state.rules.unbankedPot = 94500;
      world.state.rules.heat = 0.62;
      world.state.rules.overdriveActive = false;
      world.state.rules.score = 1486500;
      world.state.effects.rings.length = 0;
      world.state.effects.sparks.length = 0;

      const ballB = { ...ballA, x: 300, y: 760, z: 0, vx: -145, vy: -860, inShooter: false, rampId: null, trail: [] };
      world.state.balls.push(ballB);
      shootRamp(world, ballA, 0);
      for (let i = 0; i < 14; i += 1) {
        world.step(FRAME_STEP, { leftFlipper: false, rightFlipper: i >= 5, upperFlipper: i >= 8, plungerHold: false, nudgeX: 0, nudgeY: 0 });
      }
      const sp = world.state.geometry.ramps[0].spline;
      const apexIdx = Math.min(sp.length - 2, 20);
      ballA.active = true;
      ballA.rampId = 0;
      ballA.x = sp[apexIdx].x;
      ballA.y = sp[apexIdx].y;
      ballA.z = sp[apexIdx].z;
      ballA.trail = Array.from({ length: 18 }, (_, k) => sp[Math.max(0, apexIdx - k)]);

      world.state.dropTargetsDown = [false, false, false];
      world.state.centerPost = { active: true, timer: 10, cooldown: 0, raised: 1, flash: 0.85 };
      world.state.astrolabeOpen = 0.86;
      world.state.crucibleTilt = 0.48; // Active glowing liquid pour cascade!
      world.state.boss = {
        active: true,
        pop: 0.90,
        hp: 5,
        maxHp: 5,
        shields: [true, true, true, true, true],
        shieldAngle: 0.34,
        hitFlash: 0.25,
        kills: 1,
        respawnTimer: 0,
      };
      world.state.bumperFlashes[0] = 0.82;
      world.state.bumperFlashes[2] = 0.96;
      world.state.rampFlashes[0] = 1.0;
      world.addRing(245, 336, 18, 0x00e8ff, 106, 0.45);
      world.addSparks(ballA.x, ballA.y, ballA.z + 8, 0x00f4ff, 18);
      world.addSparks(245, 136, 14, 0xffd25a, 16);
      world.state.lightingMode = 'classic';
      showDmdBanner(world.state.rules, 'SOLAR TITAN!', '3-FLIPPER 4X', 2.6, 'gold');
    }
    return { screen: 'play' };
  }

  if (key === 'replay' || key === 'overdrive') {
    // Shot 2 (HUD-FREE 0.4x SLOW-MO REPLAY): Cinematic Low-Angle Boss Crit!
    // 3rd Upper Flipper firing chrome steel ball along blazing golden 3D arc shattering Solar Titan Shield (HP 2/5)!
    world.reset(false);
    world.cycleCamera(3); // REPLAY BOSS camera (dmdBot = -10.2% -> 100% ZERO top-edge DMD clipping!)
    world.state.bestScore = 4428600;
    advance(world, 60);

    const ball = world.state.balls[0];
    if (ball) {
      world.state.ballNumber = 2;
      world.state.rolloverLit = [true, true, true, true, true, true];
      world.state.dropTargetsDown = [false, false, false];
      world.state.standupLit = [true, true, true];
      world.state.rules.multiplierIndex = 4; // 6X
      world.state.rules.lockedBalls = 2;
      world.state.rules.unbankedPot = 218000;
      world.state.rules.heat = 0.94;
      world.state.rules.peakHeat = 0.94;
      world.state.rules.overdriveActive = true;
      world.state.rules.score = 2194800;
      world.state.effects.rings.length = 0;
      world.state.effects.sparks.length = 0;

      // Snap 3rd Upper Flipper UP cleanly & freeze chrome steel ball at exact Boss Shield Shatter point!
      world.state.flippers[0].angle = world.state.geometry.flippers[0].restAngle;
      world.state.flippers[1].angle = world.state.geometry.flippers[1].activeAngle * 0.96;
      world.state.flippers[1].pressed = true;
      if (world.state.flippers[2]) {
        world.state.flippers[2].angle = world.state.geometry.flippers[2].activeAngle;
        world.state.flippers[2].pressed = true;
        world.state.flippers[2].omega = 28;
      }

      // Dramatic curved golden 3D Replay Arc from 3rd Upper Flipper -> shattering Boss Shield!
      const arcPts = [];
      const p0 = { x: 404, y: 422, z: 24 };
      const p1 = { x: 356, y: 446, z: 34 };
      const p2 = { x: 298, y: 484, z: 30 };
      for (let i = 0; i <= 20; i += 1) {
        const t = i / 20;
        const it = 1 - t;
        arcPts.push({
          x: it * it * p0.x + 2 * it * t * p1.x + t * t * p2.x,
          y: it * it * p0.y + 2 * it * t * p1.y + t * t * p2.y,
          z: it * it * p0.z + 2 * it * t * p1.z + t * t * p2.z,
        });
      }

      ball.active = true;
      ball.inShooter = false;
      ball.rampId = null;
      ball.x = p2.x;
      ball.y = p2.y;
      ball.z = p2.z;
      ball.trail = arcPts.slice().reverse().slice(0, 14);

      world.state.centerPost = { active: true, timer: 11, cooldown: 0, raised: 1, flash: 0.95 };
      world.state.astrolabeOpen = 1.0;
      world.state.crucibleTilt = 0.58;
      world.state.boss = {
        active: true,
        pop: 1.0,
        hp: 2,
        maxHp: 5,
        shields: [true, false, true, false, false], // 2 glowing hex shields remaining, 3 shattered!
        shieldAngle: 0.52,
        hitFlash: 0.85,
        kills: 1,
        respawnTimer: 0,
      };
      world.state.slingFlashes = [0.65, 0.92];
      world.state.bumperFlashes = [0.78, 0.84, 0.98];
      world.state.rampFlashes = [0.88, 0.92];
      world.addRing(p2.x, p2.y, 26, 0xffe066, 134, 0.48);
      world.addRing(245, 505, 16, 0xff5a0c, 128, 0.45);
      world.addSparks(p2.x, p2.y, 32, 0xffe466, 30);
      world.addSparks(245, 505, 36, 0xff5a0c, 22);
      world.state.lightingMode = 'overdrive';
      world.state.effects.macroStrip = 'INSTANT REPLAY [R] · 0.4x SLOW-MO · FRAME 184/240 · 3RD FLIPPER BOSS CRIT · HDR BLOOM';

      world.replay.setShowcaseReplay(
        arcPts,
        { x: p2.x, y: p2.y, z: p2.z, label: 'CRIT HIT · SHIELD BROKEN!', color: '#ffe066' },
        184
      );
      world.state.replayStatus = world.replay.getStatus();
      world.state.replayArc = world.replay.getArcPoints();
    }
    return { screen: 'play' };
  }

  if (key === 'multiball') {
    // Shot 3 (HUD-FREE MACRO TOP): 3-Ball Multiball, Upper Glass Gantry + 3rd Flipper,
    // Layered Liquid Molten Crucible Pour + Ripples + Sparks, 3-Ball Vault Tube, ZERO SPIRAL/VAULT overlap!
    world.reset(false);
    world.cycleCamera(4); // MACRO TOP (HUD-FREE!)
    world.state.bestScore = 4428600;
    advance(world, 68);

    const primary = world.state.balls[0];
    if (primary) {
      world.state.ballNumber = 2;
      world.state.rolloverLit = [true, true, true, true, true, true];
      world.state.dropTargetsDown = [false, false, false];
      world.state.standupLit = [true, true, true];
      world.state.rules.multiplierIndex = 5; // 8X
      world.state.rules.lockedBalls = 2;
      world.state.rules.lockLit = true;
      world.state.rules.unbankedPot = 178000;
      world.state.rules.heat = 0.88;
      world.state.rules.score = 2948900;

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
      if (balls[0]) { balls[0].vaultTimer = 0; shootRamp(world, balls[0], 1); }
      if (balls[1]) shootBumper(world, balls[1], 0, true);
      if (balls[2]) shootRamp(world, balls[2], 0);

      for (let i = 0; i < 14; i += 1) {
        world.step(FRAME_STEP, { leftFlipper: false, rightFlipper: false, upperFlipper: i >= 8, plungerHold: false, nudgeX: 0, nudgeY: 0 });
      }
      const spR = world.state.geometry.ramps[1].spline;
      const spL = world.state.geometry.ramps[0].spline;
      if (balls[0]) {
        const idx = 22;
        balls[0].rampId = 1; balls[0].x = spR[idx].x; balls[0].y = spR[idx].y; balls[0].z = spR[idx].z;
        balls[0].trail = Array.from({ length: 14 }, (_, k) => spR[Math.max(0, idx - k)]);
      }
      if (balls[1]) {
        // Place Ball 2 right on the Upper Glass Gantry approaching the 3rd Upper Flipper!
        balls[1].rampId = null; balls[1].x = 382; balls[1].y = 434; balls[1].z = 26;
        balls[1].trail = Array.from({ length: 10 }, (_, k) => ({ x: 382 + k * 4.5, y: 434 - k * 5.2, z: 26 }));
      }
      if (balls[2]) {
        const idx = 18;
        balls[2].rampId = 0; balls[2].x = spL[idx].x; balls[2].y = spL[idx].y; balls[2].z = spL[idx].z;
        balls[2].trail = Array.from({ length: 14 }, (_, k) => spL[Math.max(0, idx - k)]);
      }
      world.state.astrolabeOpen = 1.0;
      world.state.crucibleTilt = 0.64; // Full curving liquid plasma pour + splash ripples!
      world.state.boss = {
        active: true,
        pop: 0.92,
        hp: 3,
        maxHp: 5,
        shields: [true, true, false, true, false],
        shieldAngle: 0.85,
        hitFlash: 0.3,
        kills: 1,
        respawnTimer: 0,
      };
      world.state.bumperFlashes = [1.0, 0.92, 0.96];
      world.state.rampFlashes = [1.0, 1.0];
      world.addRing(192, 244, 18, 0xff22dc, 108, 0.48);
      world.addRing(245, 198, 12, 0x38f6ff, 92, 0.44);
      world.addSparks(245, 152, 16, 0x38f6ff, 26);
      world.addSparks(245, 336, 22, 0xff32dc, 20);
      world.state.lightingMode = 'multiball';
      world.state.effects.macroStrip = '3-BALL MULTIBALL · UPPER GLASS GANTRY + 3RD FLIPPER · LIQUID CRUCIBLE POUR · 3-BALL VAULT TUBE';
      showDmdBanner(world.state.rules, 'JACKPOT!', '3-BALL MULTIBALL', 3.0, 'cyan');
    }
    return { screen: 'play' };
  }

  // Shot 4: Master 3-Column Foundry Ledger + Warm Ivory Medals + Interactive Workshop + 10-Zone Blueprint + B1-B3 Drain Map!
  world.reset(false);
  world.cycleCamera(0);
  world.state.bestScore = 3120000;
  advance(world, 55);
  world.state.ballNumber = 3;
  world.state.rolloverLit = [true, true, true, true, true, true];
  world.state.rules.score = 4428600;
  world.state.rules.scoreByMechanic = {
    ramps: 912000,
    vault: 684000,
    bumpers: 518600,
    banks: 984000,
    targets: 280000,
    jackpots: 1050000,
  };
  world.state.bestScore = 4428600;
  world.state.isNewBest = true;
  world.state.rules.bumperHits = 48;
  world.state.rules.rampShots = 12;
  world.state.rules.vaultBanks = 5;
  world.state.rules.totalBanked = 984000;
  world.state.rules.overdriveTriggers = 4;
  world.state.rules.jackpotsScored = 5;
  world.state.rules.bossKills = 2;
  world.state.rules.bossShieldsBroken = 10;
  world.state.rules.maxCombo = 8;
  world.state.rules.multiplierIndex = 5; // 8X
  world.state.rules.peakHeat = 0.98;
  world.state.rules.heat = 0.38;
  world.state.rules.unbankedPot = 0;
  world.state.rules.bumperMissionDone = true;
  world.state.runIngotsEarned = 18;
  world.state.forgeIngots = 20;
  world.state.workshopOwned = { coils: true, shield: false, twin_arc: false, mag_post: false };
  world.state.drainPoints = [
    { ball: 1, x: 36, y: 822, prevX: 54, prevY: 652 },
    { ball: 2, x: 245, y: 866, prevX: 256, prevY: 716 },
    { ball: 3, x: 454, y: 822, prevX: 432, prevY: 660 },
  ];
  world.state.balls = [];
  world.state.lightingMode = 'classic';
  showDmdBanner(world.state.rules, 'GRAND ARTIFICER', '4,428,600', 5.0, 'gold');
  return { screen: 'gameover' };
}
