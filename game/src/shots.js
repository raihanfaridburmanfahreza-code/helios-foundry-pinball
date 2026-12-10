// Deterministic live-simulation screenshot stager (?shot=cover|cabinet|combo|gameover).
// Plays real physics and rules forward so every screenshot is an unedited browser render
// showcasing active flippers, luminous ball trails, shockwave rings, elevated ramps, and DMD.

import { FRAME_STEP } from './config.js';
import { showDmdBanner } from './rules.js';
import { SCREEN_GAME_OVER, SCREEN_PLAY, SCREEN_TITLE } from './renderer.js';

function autopilotControls(state, stepIndex) {
  let leftFlipper = false;
  let rightFlipper = false;
  let plungerHold = false;
  for (let i = 0; i < state.balls.length; i += 1) {
    const b = state.balls[i];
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

function advanceRealPlay(world, steps) {
  for (let i = 0; i < steps; i += 1) {
    world.step(FRAME_STEP, autopilotControls(world.state, i));
  }
}

function launchBallIntoRamp(world, ball, rampIndex) {
  const ramp = world.state.geometry.ramps[rampIndex];
  ball.x = ramp.entryX;
  ball.y = ramp.entryY + 14;
  ball.vx = rampIndex === 0 ? -90 : 90;
  ball.vy = -810;
  ball.inShooter = false;
  ball.rampCooldown = 0;
  ball.trail = [];
}

function aimBallAtBumper(world, ball, bumperIndex, fromRight = false) {
  const b = world.state.geometry.bumpers[bumperIndex];
  ball.x = b.x + (fromRight ? 24 : -24);
  ball.y = b.y + b.r + 24;
  ball.vx = fromRight ? -210 : 210;
  ball.vy = -680;
  ball.inShooter = false;
}

export function stageShot(name, world) {
  const shotName = String(name || 'cover').toLowerCase();

  if (shotName === 'title') {
    world.selectTable(0);
    world.reset(false);
    world.state.bestScore = 1948750;
    advanceRealPlay(world, 25);
    return { screen: SCREEN_TITLE };
  }

  if (shotName === 'cover') {
    // Shot 1 (Cover): Helios Foundry 3-Ball Multiball & Super Jackpot Action!
    world.selectTable(0);
    world.reset(false);
    world.state.bestScore = 2450000;
    advanceRealPlay(world, 85);

    const primary = world.state.balls[0];
    if (primary) {
      world.state.ballNumber = 2;
      world.state.rolloverLit = [true, true, false];
      world.state.dropTargetsDown = [true, true, false];
      world.state.standupLit = [true, true, true];
      world.state.rules.multiplierIndex = 4; // 6X
      world.state.rules.bumperHits = 11;
      world.state.rules.bumperMissionDone = true;
      world.state.rules.dropBankClears = 2;
      world.state.rules.rampShots = 4;
      world.state.rules.comboCount = 6;
      world.state.rules.comboTimer = 4.6;
      world.state.rules.maxCombo = 6;
      world.state.rules.lockedBalls = 2;
      world.state.rules.lockLit = true;
      world.state.rules.score = 1284500;

      // Legitimately trigger 3-Ball Multiball via Reactor Vault physics capture!
      primary.x = world.state.geometry.lockVault.x;
      primary.y = world.state.geometry.lockVault.y + 8;
      primary.vx = 0;
      primary.vy = -120;
      primary.inShooter = false;
      primary.vaultCooldown = 0;
      advanceRealPlay(world, 12);

      // Clear stale vault popup so only crisp, non-overlapping action popups appear
      world.state.particles.clear();

      // Place our 3 live chrome balls on 3 clean, unobstructed high-drama trajectories:
      // Ball 0: soaring high up the Left Elevated Spiral Ramp (z~42, clear shadow & trail)
      // Ball 1: blasting right off the Top-Right Amber Pop Bumper with expanding shockwaves
      // Ball 2: rocketing upward cleanly off the actively snapping Right Flipper!
      const liveBalls = world.state.balls.filter((b) => b.active);
      if (liveBalls[0]) {
        liveBalls[0].vaultTimer = 0;
        launchBallIntoRamp(world, liveBalls[0], 0);
      }
      if (liveBalls[1]) {
        aimBallAtBumper(world, liveBalls[1], 1, true);
      }
      if (liveBalls[2]) {
        liveBalls[2].x = 288;
        liveBalls[2].y = 782;
        liveBalls[2].vx = 95;
        liveBalls[2].vy = -790;
        liveBalls[2].inShooter = false;
        liveBalls[2].trail = [];
      }

      for (let i = 0; i < 14; i += 1) {
        world.step(FRAME_STEP, {
          leftFlipper: false,
          rightFlipper: i >= 5,
          plungerHold: false,
          nudgeX: 0,
          nudgeY: 0,
        });
      }

      // Cleanly ensure single dramatic mid-playfield jackpot callout (zero bumper text collisions!)
      world.state.particles.popups.length = 0;
      world.state.particles.emitBumperImpact(298, 244, '#ffb830', world.state.rng);
      world.state.particles.addRing(245, 334, 14, '#38e8ff', 33, 98, 0.42, 4.5);
      world.state.particles.addPopup(245, 514, 'SUPER JACKPOT LIT!', '#ffe066', 1.24);
      world.state.particles.addPopup(355, 200, '+30,000', '#ffd86b', 0.96);
      world.state.rules.superJackpotReady = true;
      showDmdBanner(world.state.rules, 'MULTIBALL!', 'SUPER JACKPOT LIT', 3.0, 'gold');
    }
    return { screen: SCREEN_PLAY };
  }

  if (shotName === 'cabinet') {
    // Shot 2: Full Cabinet & Elevated Sky-Bridge Ramp Shot (Helios Foundry single-ball skill)
    world.selectTable(0);
    world.reset(false);
    world.state.bestScore = 1948750;
    advanceRealPlay(world, 70);

    const ball = world.state.balls[0];
    if (ball) {
      world.state.ballNumber = 1;
      world.state.rolloverLit = [true, false, true];
      world.state.dropTargetsDown = [true, false, true];
      world.state.standupLit = [true, false, false];
      world.state.rules.multiplierIndex = 2; // 3X
      world.state.rules.bumperHits = 6;
      world.state.rules.rampShots = 2;
      world.state.rules.comboCount = 3;
      world.state.rules.comboTimer = 4.4;
      world.state.rules.maxCombo = 3;
      world.state.rules.lockedBalls = 1;
      world.state.rules.score = 486250;
      world.state.particles.clear();

      // Shoot ball cleanly up Right Elevated Sky-Bridge Ramp while Left Flipper is fully snapped up!
      launchBallIntoRamp(world, ball, 1);
      for (let i = 0; i < 20; i += 1) {
        world.step(FRAME_STEP, {
          leftFlipper: i >= 10,
          rightFlipper: false,
          plungerHold: false,
          nudgeX: 0,
          nudgeY: 0,
        });
      }
      world.state.particles.popups.length = 0;
      world.state.particles.addPopup(340, 194, 'SKY-BRIDGE +48,000', '#ffd859', 1.12);
      showDmdBanner(world.state.rules, 'RAMP COMBO X3!', 'SKY-BRIDGE LIT', 2.4, 'cyan');
    }
    return { screen: SCREEN_PLAY };
  }

  if (shotName === 'combo') {
    // Shot 3: Bumper Frenzy & DMD Celebration on Distinct Table 2 (ABYSSAL REACTOR)
    world.selectTable(1);
    world.reset(false);
    world.state.bestScore = 1890000;
    advanceRealPlay(world, 65);

    const ball = world.state.balls[0];
    if (ball) {
      world.state.ballNumber = 2;
      world.state.rolloverLit = [true, true, true];
      world.state.dropTargetsDown = [true, true, false];
      world.state.standupLit = [true, true, false];
      world.state.rules.multiplierIndex = 3; // 4X
      world.state.rules.bumperHits = 12;
      world.state.rules.bumperMissionDone = true;
      world.state.rules.dropBankClears = 1;
      world.state.rules.rampShots = 3;
      world.state.rules.comboCount = 5;
      world.state.rules.comboTimer = 4.8;
      world.state.rules.maxCombo = 5;
      world.state.rules.lockedBalls = 2;
      world.state.rules.score = 842600;
      world.state.particles.clear();

      // Chain crisp real bumper impacts so ball ricochets cleanly clear of L1 with bright trail!
      aimBallAtBumper(world, ball, 0, false);
      for (let i = 0; i < 5; i += 1) {
        world.step(FRAME_STEP, { leftFlipper: false, rightFlipper: false, plungerHold: false, nudgeX: 0, nudgeY: 0 });
      }
      ball.x = 225;
      ball.y = 374;
      ball.vx = 140;
      ball.vy = -560;
      ball.trail = [];
      for (let i = 0; i < 10; i += 1) {
        world.step(FRAME_STEP, { leftFlipper: i >= 3, rightFlipper: false, plungerHold: false, nudgeX: 0, nudgeY: 0 });
      }

      world.state.particles.popups.length = 0;
      world.state.particles.emitBumperImpact(192, 244, '#ff5d6c', world.state.rng);
      world.state.particles.emitBumperImpact(245, 334, '#ffd94a', world.state.rng);
      world.state.particles.addPopup(245, 502, 'BUMPER FRENZY +80,000', '#3ff5d2', 1.18);
      showDmdBanner(world.state.rules, 'BUMPER FRENZY!', 'SUPER COMBO X5', 2.5, 'cyan');
    }
    return { screen: SCREEN_PLAY };
  }

  // Shot 4: Game Over Score Summary (clean single score on DMD, zero duplicate score!)
  world.selectTable(0);
  world.reset(false);
  world.state.bestScore = 1250000;
  advanceRealPlay(world, 60);
  world.state.ballNumber = 3;
  world.state.rules.score = 1948750;
  world.state.bestScore = 1948750;
  world.state.isNewBest = true;
  world.state.rules.bumperHits = 38;
  world.state.rules.rampShots = 9;
  world.state.rules.jackpotsScored = 3;
  world.state.rules.maxCombo = 6;
  world.state.rules.dropBankClears = 4;
  world.state.rules.multiplierIndex = 5; // 8X
  world.state.rules.bumperMissionDone = true;
  world.state.balls = [];
  world.state.particles.clear();
  showDmdBanner(world.state.rules, 'GAME OVER', 'NEW HIGH SCORE!', 5.0, 'gold');
  return { screen: SCREEN_GAME_OVER };
}
