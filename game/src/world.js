// Authoritative pinball game world: owns balls, table geometry, physics sub-stepping,
// mission state, plunger spring mechanics, camera micro-shake, and game-over statistics.

import {
  BALL_RADIUS,
  BALL_SAVE_DURATION,
  BALLS_PER_GAME,
  NUDGE_COOLDOWN,
  PHYSICS_SUBSTEPS,
  PLUNGER_CHARGE_RATE,
  SCORES,
  SUBSTEP_DT,
  TABLES,
} from './config.js';
import { buildTableGeometry } from './tableGeometry.js';
import { stepPhysicsSubstep } from './physics.js';
import {
  advanceMultiplier,
  applyNudgeTilt,
  awardPoints,
  createRulesState,
  handleBumperScore,
  handleDropTargetCleared,
  handleRampScore,
  handleStandupBankCleared,
  handleVaultCaptureRules,
  registerComboHit,
  showDmdBanner,
  stepRulesTimers,
} from './rules.js';
import { createParticleSystem } from './particles.js';

export const EVENT_NONE = 0;
export const EVENT_SCORE = 1;
export const EVENT_BALL_LOST = 2;
export const EVENT_GAME_OVER = 4;
export const EVENT_MULTIBALL = 8;

function createBall(x, y, vx = 0, vy = 0, inShooter = true) {
  return {
    x,
    y,
    z: 0,
    vx,
    vy,
    r: BALL_RADIUS,
    active: true,
    inShooter,
    rampId: null,
    rampDist: 0,
    rampSpeed: 0,
    rampApexHit: false,
    rampCooldown: 0,
    vaultTimer: 0,
    vaultCooldown: 0,
    orbitCooldown: 0,
    flipperSoundCooldown: 0,
    stallTimer: 0,
    trail: [],
  };
}

export function createWorld(rng, audio) {
  const geometry = buildTableGeometry();
  const particles = createParticleSystem();
  let tableIndex = 0;

  const state = {
    tableIndex: 0,
    table: TABLES[0],
    geometry,
    particles,
    rng,
    time: 0,
    ballNumber: 1,
    ballsTotal: BALLS_PER_GAME,
    balls: [],
    flippers: geometry.flippers.map((fl) => ({
      angle: fl.restAngle,
      omega: 0,
      pressed: false,
      prevPressed: false,
    })),
    plunger: {
      pull: 0,
      charging: false,
      justReleased: 0,
      releasePower: 0,
    },
    bumperFlashes: geometry.bumpers.map(() => 0),
    slingFlashes: geometry.slingshots.map(() => 0),
    dropTargetsDown: geometry.dropTargets.map(() => false),
    standupLit: geometry.standupTargets.map(() => false),
    standupCooldowns: geometry.standupTargets.map(() => 0),
    rolloverLit: geometry.rollovers.map(() => false),
    rolloverCooldowns: geometry.rollovers.map(() => 0),
    rampFlashes: geometry.ramps.map(() => 0),
    spinner: { angle: 0, omega: 0 },
    kickbackLit: true,
    kickbackFlash: 0,
    ballSaveTimer: 0,
    tilted: false,
    nudgeCooldown: 0,
    cameraShake: { x: 0, y: 0, mag: 0 },
    rules: createRulesState(),
    bestScore: 0,
    isNewBest: false,
  };

  function addShake(amount) {
    state.cameraShake.mag = Math.min(11, Math.max(state.cameraShake.mag, amount));
  }

  function spawnShooterBall() {
    const p = geometry.plunger;
    state.balls.push(createBall(p.ballSpawnX, p.ballSpawnY, 0, 0, true));
    state.ballSaveTimer = BALL_SAVE_DURATION;
    state.rules.skillShotTimer = 6.0;
    state.tilted = false;
    state.rules.tiltWarnings = 0;
    state.rules.tiltLevel = 0;
  }

  function spawnMultiballExtraBalls() {
    const lv = geometry.lockVault;
    const extraA = createBall(lv.x + 12, lv.y + 8, 250, 440, false);
    extraA.vaultCooldown = 1.6;
    const extraB = createBall(geometry.centerX + 44, 190, -180, 320, false);
    extraB.vaultCooldown = 1.6;
    state.balls.push(extraA, extraB);
    particles.emitJackpotBurst(lv.x, lv.y, 16, rng);
    addShake(8);
    audio.playMultiballFanfare();
  }

  function selectTable(nextIndex) {
    tableIndex = ((nextIndex % TABLES.length) + TABLES.length) % TABLES.length;
    state.tableIndex = tableIndex;
    state.table = TABLES[tableIndex];
    audio.setRootHz(state.table.audioRootHz);
  }

  function reset(keepBest = true) {
    if (!keepBest) state.bestScore = 0;
    state.isNewBest = false;
    state.time = 0;
    state.ballNumber = 1;
    state.balls = [];
    state.plunger.pull = 0;
    state.plunger.charging = false;
    state.plunger.justReleased = 0;
    state.plunger.releasePower = 0;
    state.bumperFlashes.fill(0);
    state.slingFlashes.fill(0);
    state.dropTargetsDown.fill(false);
    state.standupLit.fill(false);
    state.standupCooldowns.fill(0);
    state.rolloverLit.fill(false);
    state.rolloverCooldowns.fill(0);
    state.rampFlashes.fill(0);
    state.spinner.angle = 0;
    state.spinner.omega = 0;
    state.kickbackLit = true;
    state.kickbackFlash = 0;
    state.tilted = false;
    state.nudgeCooldown = 0;
    state.cameraShake.x = 0;
    state.cameraShake.y = 0;
    state.cameraShake.mag = 0;
    state.rules = createRulesState();
    for (let i = 0; i < state.flippers.length; i += 1) {
      state.flippers[i].angle = geometry.flippers[i].restAngle;
      state.flippers[i].omega = 0;
      state.flippers[i].pressed = false;
      state.flippers[i].prevPressed = false;
    }
    particles.clear();
    spawnShooterBall();
    showDmdBanner(state.rules, state.table.name, 'PULL SPACE TO LAUNCH', 2.4, 'gold');
  }

  function rotateRollovers(direction) {
    const arr = state.rolloverLit;
    if (direction < 0) {
      const first = arr[0];
      arr[0] = arr[1];
      arr[1] = arr[2];
      arr[2] = first;
    } else {
      const last = arr[2];
      arr[2] = arr[1];
      arr[1] = arr[0];
      arr[0] = last;
    }
  }

  function applyNudge(dirX, dirY) {
    if (state.nudgeCooldown > 0) return;
    state.nudgeCooldown = NUDGE_COOLDOWN;
    const outcome = applyNudgeTilt(state, dirX, dirY);
    addShake(outcome === 'tilted' ? 10 : 6);
    audio.playNudge(outcome === 'tilted');
    if (outcome !== 'tilted') {
      for (const ball of state.balls) {
        if (!ball.active || ball.inShooter || ball.rampId !== null) continue;
        ball.vx += dirX * 145 + (rng.next() - 0.5) * 45;
        ball.vy += dirY * 135 - 75;
      }
    }
  }

  function step(dt, controls) {
    let events = EVENT_NONE;
    state.time += dt;
    if (state.nudgeCooldown > 0) state.nudgeCooldown = Math.max(0, state.nudgeCooldown - dt);

    // Decay visual lamp flashes & target cooldowns
    for (let i = 0; i < state.bumperFlashes.length; i += 1) {
      state.bumperFlashes[i] = Math.max(0, state.bumperFlashes[i] - dt * 3.8);
    }
    for (let i = 0; i < state.slingFlashes.length; i += 1) {
      state.slingFlashes[i] = Math.max(0, state.slingFlashes[i] - dt * 4.5);
    }
    for (let i = 0; i < state.rampFlashes.length; i += 1) {
      state.rampFlashes[i] = Math.max(0, state.rampFlashes[i] - dt * 2.2);
    }
    for (let i = 0; i < state.rolloverCooldowns.length; i += 1) {
      state.rolloverCooldowns[i] = Math.max(0, state.rolloverCooldowns[i] - dt);
    }
    for (let i = 0; i < state.standupCooldowns.length; i += 1) {
      state.standupCooldowns[i] = Math.max(0, state.standupCooldowns[i] - dt);
    }
    state.kickbackFlash = Math.max(0, state.kickbackFlash - dt * 3.0);

    // Flipper press edges trigger authentic solenoid sound and rollover lane shifting
    if (!state.tilted) {
      const leftNow = controls.leftFlipper;
      const rightNow = controls.rightFlipper;
      if (leftNow && !state.flippers[0].prevPressed) {
        audio.playFlipper(true);
        rotateRollovers(-1);
      } else if (!leftNow && state.flippers[0].prevPressed) {
        audio.playFlipper(false);
      }
      if (rightNow && !state.flippers[1].prevPressed) {
        audio.playFlipper(true);
        rotateRollovers(1);
      } else if (!rightNow && state.flippers[1].prevPressed) {
        audio.playFlipper(false);
      }
      state.flippers[0].prevPressed = leftNow;
      state.flippers[1].prevPressed = rightNow;
    }

    // Physical table nudge
    if (controls.nudgeX !== 0 || controls.nudgeY !== 0) {
      applyNudge(controls.nudgeX, controls.nudgeY);
    }

    // Spring plunger pull-back and snap release
    if (controls.plungerHold) {
      state.plunger.charging = true;
      state.plunger.pull = Math.min(1, state.plunger.pull + PLUNGER_CHARGE_RATE * dt);
    } else if (state.plunger.charging) {
      state.plunger.charging = false;
      state.plunger.releasePower = Math.max(0.28, state.plunger.pull);
      state.plunger.justReleased = 1;
      state.plunger.pull = 0;
    } else {
      state.plunger.pull = Math.max(0, state.plunger.pull - dt * 8);
    }

    const callbacks = {
      onPlungerLaunch(power) {
        audio.playPlunger(power);
        particles.addSparks(geometry.plunger.laneX, geometry.plunger.restY - 24, 6, '#ffd26a', 10, rng, 60, 220);
      },
      onBumperHit(bumper) {
        state.bumperFlashes[bumper.id] = 1;
        const pal = state.table.palette;
        const col =
          bumper.colorRole === 'primary'
            ? pal.bumperPrimary
            : bumper.colorRole === 'secondary'
              ? pal.bumperSecondary
              : pal.bumperCore;
        handleBumperScore(state, bumper, particles.addPopup);
        particles.emitBumperImpact(bumper.x, bumper.y, col, rng);
        addShake(3.6);
        audio.playBumper(state.rules.bumperHits);
        events |= EVENT_SCORE;
      },
      onSlingshotHit(sling, hx, hy) {
        const idx = sling.id === 'left' ? 0 : 1;
        state.slingFlashes[idx] = 1;
        const pts = awardPoints(state.rules, SCORES.slingshot, true);
        particles.addSparks(hx, hy, 8, state.table.palette.slingColor, 9, rng, 100, 290);
        particles.addPopup(hx, hy - 14, `+${pts.toLocaleString()}`, state.table.palette.slingColor, 0.85);
        addShake(2.4);
        audio.playSlingshot();
        events |= EVENT_SCORE;
      },
      onDropTargetHit(idx, hx, hy) {
        state.dropTargetsDown[idx] = true;
        const pts = awardPoints(state.rules, SCORES.dropTarget, true);
        particles.addSparks(hx, hy, 10, state.table.palette.dropColor, 11, rng, 90, 280);
        particles.addPopup(hx + 18, hy - 12, `+${pts.toLocaleString()}`, state.table.palette.dropColor, 0.92);
        const allDown = state.dropTargetsDown.every(Boolean);
        if (allDown) {
          handleDropTargetCleared(state, hx, hy, particles.addPopup);
          state.dropTargetsDown.fill(false);
          particles.triggerFlash(state.table.palette.dropColor, 0.2);
          addShake(4.5);
        }
        audio.playDropTarget(allDown);
        events |= EVENT_SCORE;
      },
      onStandupTargetHit(idx, hx, hy) {
        state.standupLit[idx] = true;
        const pts = awardPoints(state.rules, SCORES.standupTarget, true);
        particles.addSparks(hx, hy, 10, state.table.palette.standupColor, 9, rng, 80, 240);
        particles.addPopup(hx - 20, hy - 12, `+${pts.toLocaleString()}`, state.table.palette.standupColor, 0.9);
        const allLit = state.standupLit.every(Boolean);
        if (allLit) {
          handleStandupBankCleared(state, hx, hy, particles.addPopup);
          state.standupLit.fill(false);
          particles.triggerFlash(state.table.palette.standupColor, 0.18);
        }
        audio.playDropTarget(allLit);
        events |= EVENT_SCORE;
      },
      onRolloverHit(idx, rx, ry) {
        const wasLit = state.rolloverLit[idx];
        state.rolloverLit[idx] = true;
        let pts = awardPoints(state.rules, SCORES.rollover, true);
        if (state.rules.skillShotTimer > 0 && idx === 1) {
          state.rules.skillShotTimer = 0;
          const skillPts = awardPoints(state.rules, SCORES.skillShot, true);
          showDmdBanner(state.rules, 'SKILL SHOT!', `+${skillPts.toLocaleString()}`, 2.1, 'gold');
          particles.emitJackpotBurst(rx, ry, 10, rng);
          pts += skillPts;
        }
        particles.addPopup(rx, ry - 14, `+${pts.toLocaleString()}`, '#ffe89c', 0.88);
        const allLit = state.rolloverLit.every(Boolean);
        if (allLit && !wasLit) {
          awardPoints(state.rules, SCORES.rolloverSweep, true);
          advanceMultiplier(state.rules, state.table);
          state.rolloverLit.fill(false);
        }
        audio.playRollover(allLit);
        events |= EVENT_SCORE;
      },
      onSpinnerPulse(sx, sy) {
        state.rules.spinnerTicks += 1;
        awardPoints(state.rules, SCORES.spinnerTurn, true);
        if (state.rules.spinnerTicks % 3 === 0) {
          particles.addSparks(sx, sy, 12, '#ffdf8c', 4, rng, 60, 170);
        }
        audio.playSpinner();
        events |= EVENT_SCORE;
      },
      onOrbitShot(id, ox, oy) {
        state.rules.orbitShots += 1;
        const pts = awardPoints(state.rules, SCORES.orbitLoop, true);
        particles.addPopup(ox, oy, `ORBIT +${pts.toLocaleString()}`, '#58f2c2', 1.02);
        registerComboHit(state.rules, 'ORBIT COMBO', ox, oy, particles.addPopup);
        audio.playRollover(true);
        events |= EVENT_SCORE;
      },
      onRampEnter(ramp, ball) {
        const idx = ramp.id === 'left' ? 0 : 1;
        state.rampFlashes[idx] = 1;
        particles.addRing(ball.x, ball.y, 8, idx === 0 ? state.table.palette.rampLeft : state.table.palette.rampRight, 14, 62, 0.34, 3.5);
      },
      onRampApex(ramp, ball) {
        const idx = ramp.id === 'left' ? 0 : 1;
        state.rampFlashes[idx] = 1;
        const col = idx === 0 ? state.table.palette.rampLeft : state.table.palette.rampRight;
        particles.addSparks(ball.x, ball.y, ball.z, col, 14, rng, 110, 320);
      },
      onRampComplete(ramp, ball) {
        const idx = ramp.id === 'left' ? 0 : 1;
        state.rampFlashes[idx] = 1;
        const kind = handleRampScore(state, ramp, ball, particles.addPopup);
        if (kind === 'jackpot' || kind === 'super_jackpot') {
          particles.emitJackpotBurst(ball.x, ball.y, 14, rng);
          addShake(7.5);
          audio.playJackpot();
        } else {
          particles.addRing(ball.x, ball.y, 6, '#3be8ff', 14, 72, 0.38, 3.5);
          audio.playRampComplete();
        }
        events |= EVENT_SCORE;
      },
      onVaultCapture(ball) {
        const kind = handleVaultCaptureRules(state, ball, spawnMultiballExtraBalls, particles.addPopup);
        particles.addRing(ball.x, ball.y, 10, '#3be8ff', 14, 84, 0.48, 4);
        particles.addSparks(ball.x, ball.y, 10, '#ffdf8c', 16, rng, 100, 320);
        if (kind === 'multiball') {
          events |= EVENT_MULTIBALL;
        } else {
          audio.playRollover(true);
        }
        events |= EVENT_SCORE;
      },
      onVaultEject(vx, vy) {
        particles.addSparks(vx, vy, 8, '#ffe078', 12, rng, 120, 290);
        audio.playSlingshot();
      },
      onKickbackFire(kx, ky) {
        state.kickbackLit = false;
        state.kickbackFlash = 1;
        const pts = awardPoints(state.rules, SCORES.kickbackSave, true);
        showDmdBanner(state.rules, 'LASER KICKBACK!', `BALL SAVED +${pts.toLocaleString()}`, 1.8, 'cyan');
        particles.addRing(kx, ky, 8, '#3be8ff', 12, 74, 0.38, 4);
        particles.addSparks(kx, ky, 8, '#3be8ff', 16, rng, 120, 360);
        addShake(4.2);
        audio.playSlingshot();
      },
      onBallDrain() {
        const remaining = state.balls.filter((b) => b.active).length;
        if (state.ballSaveTimer > 0 && !state.tilted) {
          // Ball Save immediately returns the drained ball from shooter or vault
          const savedBall = createBall(geometry.lockVault.x, geometry.lockVault.y, 180, 480, false);
          savedBall.vaultCooldown = 1.4;
          state.balls.push(savedBall);
          showDmdBanner(state.rules, 'BALL SAVED!', 'SHOOT AGAIN ACTIVE', 1.8, 'gold');
          particles.addRing(geometry.ballSaveInsert.x, geometry.ballSaveInsert.y, 4, '#ff5947', 14, 78, 0.45, 4);
          audio.playDrain(true);
          return;
        }
        if (remaining > 0) {
          if (remaining === 1 && state.rules.multiballActive) {
            state.rules.multiballActive = false;
            state.rules.multiballJackpotReady = false;
            state.rules.superJackpotReady = false;
            showDmdBanner(state.rules, 'MULTIBALL END', 'LOCK REOPENED', 1.7, 'cyan');
          }
          audio.playDrain(false);
          return;
        }

        // Last active ball drained
        audio.playDrain(false);
        events |= EVENT_BALL_LOST;
        if (state.ballNumber < state.ballsTotal) {
          state.ballNumber += 1;
          state.rules.multiplierIndex = 0;
          state.rules.comboCount = 0;
          state.rules.comboTimer = 0;
          state.rules.multiballActive = false;
          state.kickbackLit = true;
          state.balls = [];
          spawnShooterBall();
          showDmdBanner(state.rules, `BALL ${state.ballNumber} OF ${state.ballsTotal}`, 'READY TO LAUNCH', 2.1, 'gold');
        } else {
          state.balls = [];
          if (state.rules.score > state.bestScore) {
            state.bestScore = state.rules.score;
            state.isNewBest = true;
          }
          showDmdBanner(state.rules, 'GAME OVER', state.rules.score.toLocaleString(), 5.0, 'red');
          events |= EVENT_GAME_OVER;
        }
      },
    };

    for (let s = 0; s < PHYSICS_SUBSTEPS; s += 1) {
      stepPhysicsSubstep(state, geometry, controls, SUBSTEP_DT, callbacks);
    }

    // Record crisp specular motion trails for every active chrome steel ball
    for (const ball of state.balls) {
      if (!ball.active) continue;
      ball.trail.unshift({ x: ball.x, y: ball.y, z: ball.z, spd: Math.hypot(ball.vx, ball.vy) });
      if (ball.trail.length > 14) ball.trail.length = 14;
    }

    // Prune inactive balls cleanly
    if (state.balls.length > 4) {
      state.balls = state.balls.filter((b) => b.active);
    }

    // Update rules timers, particles, and decaying camera micro-shake
    stepRulesTimers(state, dt);
    particles.step(dt);

    if (state.cameraShake.mag > 0.05) {
      state.cameraShake.x = (rng.next() * 2 - 1) * state.cameraShake.mag;
      state.cameraShake.y = (rng.next() * 2 - 1) * state.cameraShake.mag;
      state.cameraShake.mag *= Math.exp(-15 * dt);
    } else {
      state.cameraShake.x = 0;
      state.cameraShake.y = 0;
      state.cameraShake.mag = 0;
    }

    if (state.rules.score > state.bestScore) {
      state.bestScore = state.rules.score;
      state.isNewBest = true;
    }

    return events;
  }

  return {
    state,
    reset,
    selectTable,
    step,
    spawnMultiballExtraBalls,
    addShake,
  };
}
