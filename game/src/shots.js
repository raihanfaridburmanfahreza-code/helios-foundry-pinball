// Deterministic live-simulation screenshot stager for all 4 showcase scenes:
//   ?shot=cover      -> CAM 3D Full Arcade (Molten Gold & Emerald, full backbox, dual-ball action)
//   ?shot=overdrive  -> CAM 3/4 Dramatic Close-Up (Lava Orange Overdrive 4.0X bumper collision)
//   ?shot=multiball  -> CAM HERO Low Multiball Angle (Cyan/Magenta 3-ball ramps + Jackpot)
//   ?shot=gameover   -> CAM 3D + luxury Match Debrief modal & Hall of Fame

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
    // Shot 1 (HERO COVER): CAM 3D Full Arcade — Full glowing Backbox + Glossy Midnight-Navy Deck
    // + 2 gleaming mirror-chrome pinballs (one soaring Left Sky-Ramp, one rocketing off active Right Flipper!)
    world.reset(false);
    world.cycleCamera(0);
    world.state.bestScore = 2184750;
    advance(world, 75);

    const ballA = world.state.balls[0];
    if (ballA) {
      world.state.ballNumber = 2;
      world.state.rolloverLit = [true, true, false];
      world.state.dropTargetsDown = [true, false, true];
      world.state.standupLit = [true, true, false];
      world.state.rules.multiplierIndex = 3; // 4X
      world.state.rules.bumperHits = 7;
      world.state.rules.rampShots = 3;
      world.state.rules.comboCount = 4;
      world.state.rules.maxCombo = 4;
      world.state.rules.lockedBalls = 2;
      world.state.rules.unbankedPot = 86500;
      world.state.rules.heat = 0.56;
      world.state.rules.overdriveActive = false;
      world.state.rules.score = 842500;
      world.state.effects.rings.length = 0;
      world.state.effects.sparks.length = 0;

      // Spawn a 2nd live chrome ball right above the snapping Right Flipper for unforgettable cover energy!
      const ballB = {
        ...ballA,
        x: 294,
        y: 774,
        z: 0,
        vx: -115,
        vy: -760,
        inShooter: false,
        rampId: null,
        trail: [],
      };
      world.state.balls.push(ballB);

      // Ball A climbs the gleaming Left Spiral Sky-Ramp while Ball B shoots upward off raised Right Flipper!
      shootRamp(world, ballA, 0);
      for (let i = 0; i < 16; i += 1) {
        world.step(FRAME_STEP, { leftFlipper: false, rightFlipper: i >= 6, plungerHold: false, nudgeX: 0, nudgeY: 0 });
      }
      world.state.bumperFlashes[0] = 0.72;
      world.state.bumperFlashes[2] = 0.92;
      world.state.rampFlashes[0] = 0.95;
      world.addRing(245, 336, 18, 0x00e5ff, 110, 0.45);
      world.addSparks(245, 336, 20, 0xffd25a, 20);
      world.state.lightingMode = 'classic';
      world.addCallout('SPIRAL SKY-RAMP!', 'COMBO X4 · +72,000', '#ffe078', 2.4);
      showDmdBanner(world.state.rules, 'SKY-RAMP X4!', 'VAULT LOCK READY', 2.6, 'gold');
    }
    return { screen: 'play' };
  }

  if (key === 'overdrive') {
    // Shot 2: CAM 3/4 Dramatic Angled Close-Up — Overdrive Lava Orange & Amber Glow
    world.reset(false);
    world.cycleCamera(1);
    world.state.bestScore = 2184750;
    advance(world, 70);

    const ball = world.state.balls[0];
    if (ball) {
      world.state.ballNumber = 2;
      world.state.rolloverLit = [true, true, true];
      world.state.dropTargetsDown = [true, true, false];
      world.state.standupLit = [true, true, false];
      world.state.rules.multiplierIndex = 4; // 6X
      world.state.rules.bumperHits = 14;
      world.state.rules.bumperMissionDone = true;
      world.state.rules.dropBankClears = 2;
      world.state.rules.rampShots = 4;
      world.state.rules.comboCount = 5;
      world.state.rules.maxCombo = 5;
      world.state.rules.lockedBalls = 2;
      world.state.rules.unbankedPot = 194000;
      world.state.rules.heat = 0.88;
      world.state.rules.peakHeat = 0.88;
      world.state.rules.overdriveActive = true;
      world.state.rules.score = 1246800;
      world.state.effects.rings.length = 0;
      world.state.effects.sparks.length = 0;

      shootBumper(world, ball, 2, false);
      for (let i = 0; i < 8; i += 1) {
        world.step(FRAME_STEP, { leftFlipper: i >= 2, rightFlipper: false, plungerHold: false, nudgeX: 0, nudgeY: 0 });
      }
      world.state.bumperFlashes[0] = 0.9;
      world.state.bumperFlashes[2] = 1.0;
      world.addRing(245, 336, 18, 0xff7020, 118, 0.44);
      world.addRing(192, 244, 18, 0xffe048, 96, 0.44);
      world.addSparks(245, 336, 22, 0xff8028, 24);
      world.state.lightingMode = 'overdrive';
      world.addCallout('OVERDRIVE 4.0X!', 'BUMPER FRENZY +66,000', '#ff8030', 2.4);
      showDmdBanner(world.state.rules, 'OVERDRIVE 4X!', 'PRESS B TO BANK 776K', 2.8, 'orange');
    }
    return { screen: 'play' };
  }

  if (key === 'multiball') {
    // Shot 3: CAM HERO Low Multiball Angle — Electric Cyan & Neon Magenta 3-Ball Chaos
    world.reset(false);
    world.cycleCamera(2);
    world.state.bestScore = 2184750;
    advance(world, 75);

    const primary = world.state.balls[0];
    if (primary) {
      world.state.ballNumber = 2;
      world.state.rolloverLit = [true, true, false];
      world.state.dropTargetsDown = [true, true, false];
      world.state.standupLit = [true, true, true];
      world.state.rules.multiplierIndex = 4; // 6X
      world.state.rules.bumperHits = 18;
      world.state.rules.bumperMissionDone = true;
      world.state.rules.dropBankClears = 2;
      world.state.rules.rampShots = 6;
      world.state.rules.jackpotsScored = 2;
      world.state.rules.comboCount = 6;
      world.state.rules.maxCombo = 6;
      world.state.rules.lockedBalls = 2;
      world.state.rules.lockLit = true;
      world.state.rules.unbankedPot = 148000;
      world.state.rules.heat = 0.78;
      world.state.rules.peakHeat = 0.86;
      world.state.rules.score = 1588900;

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
      if (balls[1]) {
        shootBumper(world, balls[1], 0, true);
      }
      if (balls[2]) {
        balls[2].x = 290;
        balls[2].y = 776;
        balls[2].vx = -120;
        balls[2].vy = -780;
        balls[2].inShooter = false;
        balls[2].trail = [];
      }

      for (let i = 0; i < 16; i += 1) {
        world.step(FRAME_STEP, { leftFlipper: false, rightFlipper: i >= 6, plungerHold: false, nudgeX: 0, nudgeY: 0 });
      }
      world.state.bumperFlashes[0] = 0.95;
      world.state.bumperFlashes[1] = 0.85;
      world.state.rampFlashes[1] = 1.0;
      world.addRing(192, 244, 18, 0xff32cc, 114, 0.48);
      world.addRing(245, 336, 18, 0x00f0ff, 126, 0.48);
      world.addSparks(434, 160, 56, 0x00f0ff, 22);
      world.state.lightingMode = 'multiball';
      world.state.rules.unbankedPot = 165000;
      world.addCallout('JACKPOT! +280,000', '3-BALL MULTIBALL · SUPER JP LIT', '#38f4ff', 2.8);
      showDmdBanner(world.state.rules, 'JACKPOT!', '3-BALL MULTIBALL', 3.0, 'cyan');
    }
    return { screen: 'play' };
  }

  // Shot 4: Luxury Match Debrief & Hall of Fame over full illuminated 3D Cabinet
  world.reset(false);
  world.cycleCamera(0);
  world.state.bestScore = 1825000;
  advance(world, 60);
  world.state.ballNumber = 3;
  world.state.rules.score = 2184750;
  world.state.bestScore = 2184750;
  world.state.isNewBest = true;
  world.state.rules.bumperHits = 44;
  world.state.rules.rampShots = 11;
  world.state.rules.vaultBanks = 4;
  world.state.rules.totalBanked = 684000;
  world.state.rules.jackpotsScored = 4;
  world.state.rules.maxCombo = 7;
  world.state.rules.multiplierIndex = 5; // 8X
  world.state.rules.peakHeat = 0.94;
  world.state.rules.heat = 0.32;
  world.state.rules.unbankedPot = 0;
  world.state.rules.bumperMissionDone = true;
  world.state.balls = [];
  world.state.effects.callout.timer = 0;
  world.state.lightingMode = 'classic';
  showDmdBanner(world.state.rules, 'MATCH DEBRIEF', 'NEW RECORD 2,184,750', 5.0, 'gold');
  return { screen: 'gameover' };
}
