// Authoritative 3D pinball world controller connecting 480Hz swept-CCD physics,
// BANK vs SURGE Risk-Reward rules, 3D shockwave/spark events, camera modes, and Hall of Fame.

import {
  BALL_RADIUS,
  BALL_SAVE_DURATION,
  BALLS_PER_GAME,
  BOSS_SHIELD_COUNT,
  CAMERA_PRESETS,
  LIGHTING_MODES,
  NUDGE_COOLDOWN,
  PHYSICS_SUBSTEPS,
  PLUNGER_CHARGE_RATE,
  POST_COOLDOWN,
  POST_DURATION,
  SCORES,
  SUBSTEP_DT,
  WORKSHOP_UPGRADES,
} from './config.js';
import { buildTableGeometry } from './tableGeometry.js';
import { stepSweptPhysics480 } from './physics480.js';
import {
  addForgeHeatAndPot,
  advanceMultiplier,
  applyNudgeTilt,
  awardPoints,
  bankForgePot,
  computeRunIngots,
  createRulesState,
  getActiveLightingMode,
  handleBossCoreStrike,
  handleBossShieldBreak,
  handleBumperScore,
  handleRampScore,
  handleVaultCaptureRules,
  registerCombo,
  showDmdBanner,
  stepRulesTimers,
} from './rules.js';
import { createReplayEngine } from './replay.js';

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
    stallTimer: 0,
    trail: [],
  };
}

export function createWorld(rng, audio) {
  const geometry = buildTableGeometry();
  const replay = createReplayEngine();
  let replaySnap = null;
  let savedCamIndex = 0;

  const state = {
    geometry,
    rng,
    time: 0,
    cameraIndex: 0,
    lightingMode: 'classic',
    ballNumber: 1,
    ballsTotal: BALLS_PER_GAME,
    balls: [],
    flippers: geometry.flippers.map((fl) => ({
      angle: fl.restAngle,
      omega: 0,
      pressed: false,
      prevPressed: false,
    })),
    plunger: { pull: 0, charging: false, justReleased: 0, releasePower: 0 },
    bumperFlashes: geometry.bumpers.map(() => 0),
    slingFlashes: geometry.slingshots.map(() => 0),
    dropTargetsDown: geometry.dropTargets.map(() => false),
    standupLit: geometry.standupTargets.map(() => false),
    standupCooldowns: geometry.standupTargets.map(() => 0),
    rolloverLit: geometry.rollovers.map(() => false),
    rolloverCooldowns: geometry.rollovers.map(() => 0),
    rampFlashes: geometry.ramps.map(() => 0),
    spinner: { angle: 0, omega: 0 },
    centerPost: { active: true, timer: POST_DURATION, cooldown: 0, raised: 1, flash: 0 },
    astrolabeOpen: 0.15,
    crucibleTilt: 0,
    cruciblePourTimer: 0,
    boss: {
      active: true,
      pop: 0.78,
      hp: BOSS_SHIELD_COUNT,
      maxHp: BOSS_SHIELD_COUNT,
      shields: Array.from({ length: BOSS_SHIELD_COUNT }, () => true),
      shieldAngle: 0.25,
      hitFlash: 0,
      kills: 0,
      respawnTimer: 0,
    },
    drainPoints: [],
    replayStatus: { active: false, frame: 0, total: 240, speed: 0.4, impact: null },
    replayArc: [],
    kickbackLit: true,
    kickbackFlash: 0,
    ballSaveTimer: 0,
    tilted: false,
    nudgeCooldown: 0,
    cameraShake: { x: 0, y: 0, mag: 0 },
    effects: {
      rings: [],
      sparks: [],
      callout: { title: '', subtitle: '', color: '#ffe066', timer: 0 },
      macroStrip: '',
    },
    rules: createRulesState(),
    forgeIngots: 12,
    runIngotsEarned: 0,
    workshopOwned: { coils: false, shield: false, twin_arc: false, mag_post: false },
    workshopMods: { flipperBoost: 1.0, saveBonus: 0, coolScale: 1.0, payoutBoost: 1.0, postBonus: 0, postCdReduction: 0 },
    bestScore: 0,
    isNewBest: false,
    hallOfFame: [
      { tag: 'SOL', score: 1825000, mode: 'OVERDRIVE' },
      { tag: 'VLT', score: 1340500, mode: 'MULTIBALL' },
      { tag: 'ARC', score: 920000, mode: 'CLASSIC' },
    ],
  };

  function addShake(amount) {
    state.cameraShake.mag = Math.min(0.45, Math.max(state.cameraShake.mag, amount));
  }

  function addRing(x, y, z, hexColor, endR = 96, duration = 0.45) {
    state.effects.rings.push({ x, y, z, color: hexColor, age: 0, duration, startR: 26, endR });
  }

  function addSparks(x, y, z, hexColor, count = 14) {
    for (let i = 0; i < count; i += 1) {
      const a = rng.next() * Math.PI * 2;
      const spd = 120 + rng.next() * 340;
      state.effects.sparks.push({
        x,
        y,
        z,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        vz: 75 + rng.next() * 145,
        color: hexColor,
        age: 0,
        life: 0.34 + rng.next() * 0.32,
      });
    }
  }

  function addCallout(title, subtitle = '', color = '#ffe066', duration = 1.6) {
    state.effects.callout.title = title;
    state.effects.callout.subtitle = subtitle;
    state.effects.callout.color = color;
    state.effects.callout.timer = duration;
  }

  function refreshWorkshopMods() {
    const o = state.workshopOwned;
    state.workshopMods = {
      flipperBoost: o.coils ? 1.12 : 1.0,
      saveBonus: o.shield ? 5.0 : 0,
      coolScale: o.shield ? 0.75 : 1.0,
      payoutBoost: o.twin_arc ? 1.20 : 1.0,
      postBonus: o.mag_post ? 6.0 : 0,
      postCdReduction: o.mag_post ? 2.0 : 0,
    };
  }

  function purchaseUpgrade(id) {
    const upg = WORKSHOP_UPGRADES.find((u) => u.id === id);
    if (!upg || state.workshopOwned[id] || state.forgeIngots < upg.cost) return false;
    state.forgeIngots -= upg.cost;
    state.workshopOwned[id] = true;
    refreshWorkshopMods();
    audio.playVaultBank();
    return true;
  }

  function spawnShooterBall() {
    const p = geometry.plunger;
    state.balls.push(createBall(p.ballSpawnX, p.ballSpawnY, 0, 0, true));
    state.ballSaveTimer = BALL_SAVE_DURATION + state.workshopMods.saveBonus;
    state.centerPost = { active: true, timer: POST_DURATION + state.workshopMods.postBonus, cooldown: 0, raised: 1, flash: 0.6 };
    state.rules.skillShotTimer = 6.0;
    state.tilted = false;
    state.rules.tiltWarnings = 0;
    state.rules.tiltLevel = 0;
  }

  function triggerCenterPost() {
    if (state.tilted) return false;
    const cp = state.centerPost;
    const dur = POST_DURATION + state.workshopMods.postBonus;
    if (cp.active) {
      cp.timer = Math.max(cp.timer, dur * 0.6);
      cp.flash = 1;
      return true;
    }
    if (cp.cooldown > 0) return false;
    cp.active = true;
    cp.timer = dur;
    cp.flash = 1;
    addRing(geometry.centerPost.x, geometry.centerPost.y, 12, 0x00f0ff, 76, 0.40);
    addSparks(geometry.centerPost.x, geometry.centerPost.y, 14, 0x2af0d4, 12);
    showDmdBanner(state.rules, 'HEAT SHIELD ON!', 'CENTER POST RAISED', 1.7, 'cyan');
    audio.playRollover(true);
    return true;
  }

  function triggerQuickLaunch() {
    for (const b of state.balls) {
      if (b.active && b.inShooter) {
        state.plunger.releasePower = 0.88;
        state.plunger.justReleased = 1;
        state.plunger.pull = 0;
        return true;
      }
    }
    return false;
  }

  function spawnMultiballExtraBalls() {
    const lv = geometry.lockVault;
    const b1 = createBall(lv.x + 14, lv.y + 8, 250, 440, false);
    b1.vaultCooldown = 1.6;
    const b2 = createBall(geometry.centerX + 46, 188, -190, 320, false);
    b2.vaultCooldown = 1.6;
    state.balls.push(b1, b2);
    addRing(lv.x, lv.y, 16, 0x00f0ff, 150, 0.65);
    addSparks(lv.x, lv.y, 16, 0xff4ad8, 24);
    addShake(0.35);
    audio.playMultiball();
  }

  function cycleCamera(index = null) {
    if (typeof index === 'number') {
      state.cameraIndex = ((index % CAMERA_PRESETS.length) + CAMERA_PRESETS.length) % CAMERA_PRESETS.length;
    } else {
      state.cameraIndex = (state.cameraIndex + 1) % CAMERA_PRESETS.length;
    }
    return CAMERA_PRESETS[state.cameraIndex];
  }

  function triggerManualBank() {
    if (state.tilted) return 0;
    const paid = bankForgePot(state.rules, addCallout, state.workshopMods.payoutBoost);
    if (paid > 0) {
      state.cruciblePourTimer = 2.2;
      addRing(geometry.lockVault.x, geometry.lockVault.y, 14, 0xffd24c, 130, 0.52);
      addSparks(geometry.centerX, 92, 42, 0xffc844, 24);
      addShake(0.22);
      audio.playVaultBank();
    }
    return paid;
  }

  function reset(keepBest = true) {
    if (!keepBest) state.bestScore = 0;
    state.isNewBest = false;
    state.time = 0;
    state.ballNumber = 1;
    state.balls = [];
    state.plunger = { pull: 0, charging: false, justReleased: 0, releasePower: 0 };
    state.bumperFlashes.fill(0);
    state.slingFlashes.fill(0);
    state.dropTargetsDown.fill(false);
    state.standupLit.fill(false);
    state.standupCooldowns.fill(0);
    state.rolloverLit.fill(false);
    state.rolloverCooldowns.fill(0);
    state.rampFlashes.fill(0);
    state.spinner = { angle: 0, omega: 0 };
    refreshWorkshopMods();
    state.centerPost = { active: true, timer: POST_DURATION + state.workshopMods.postBonus, cooldown: 0, raised: 1, flash: 0 };
    state.astrolabeOpen = 0.18;
    state.crucibleTilt = 0;
    state.cruciblePourTimer = 0;
    state.boss = {
      active: true,
      pop: 0.78,
      hp: BOSS_SHIELD_COUNT,
      maxHp: BOSS_SHIELD_COUNT,
      shields: Array.from({ length: BOSS_SHIELD_COUNT }, () => true),
      shieldAngle: 0.25,
      hitFlash: 0,
      kills: 0,
      respawnTimer: 0,
    };
    state.drainPoints = [];
    replay.clear();
    replaySnap = null;
    state.replayStatus = replay.getStatus();
    state.replayArc = [];
    state.runIngotsEarned = 0;
    state.kickbackLit = true;
    state.kickbackFlash = 0;
    state.tilted = false;
    state.nudgeCooldown = 0;
    state.cameraShake = { x: 0, y: 0, mag: 0 };
    state.effects.rings.length = 0;
    state.effects.sparks.length = 0;
    state.effects.callout.timer = 0;
    state.rules = createRulesState();
    state.lightingMode = 'classic';
    for (let i = 0; i < state.flippers.length; i += 1) {
      state.flippers[i].angle = geometry.flippers[i].restAngle;
      state.flippers[i].omega = 0;
      state.flippers[i].pressed = false;
      state.flippers[i].prevPressed = false;
    }
    spawnShooterBall();
    showDmdBanner(state.rules, 'HELIOS FOUNDRY', 'HOLD SPACE TO LAUNCH', 2.4, 'gold');
  }

  function rotateRollovers(dir) {
    const r = state.rolloverLit;
    if (dir < 0) [r[0], r[1], r[2]] = [r[1], r[2], r[0]];
    else [r[0], r[1], r[2]] = [r[2], r[0], r[1]];
  }

  function applyNudge(dirX, dirY) {
    if (state.nudgeCooldown > 0) return;
    state.nudgeCooldown = NUDGE_COOLDOWN;
    const res = applyNudgeTilt(state, dirX);
    addShake(res === 'tilted' ? 0.42 : 0.24);
    audio.playNudge(res === 'tilted');
    if (res !== 'tilted') {
      for (const b of state.balls) {
        if (!b.active || b.inShooter || b.rampId !== null) continue;
        b.vx += dirX * 150 + (rng.next() - 0.5) * 45;
        b.vy += dirY * 140 - 80;
      }
    }
  }

  function step(dt, controls) {
    let events = EVENT_NONE;
    state.time += dt;
    if (state.nudgeCooldown > 0) state.nudgeCooldown = Math.max(0, state.nudgeCooldown - dt);

    for (let i = 0; i < state.bumperFlashes.length; i += 1) state.bumperFlashes[i] = Math.max(0, state.bumperFlashes[i] - dt * 3.6);
    for (let i = 0; i < state.slingFlashes.length; i += 1) state.slingFlashes[i] = Math.max(0, state.slingFlashes[i] - dt * 4.4);
    for (let i = 0; i < state.rampFlashes.length; i += 1) state.rampFlashes[i] = Math.max(0, state.rampFlashes[i] - dt * 2.2);
    for (let i = 0; i < state.rolloverCooldowns.length; i += 1) state.rolloverCooldowns[i] = Math.max(0, state.rolloverCooldowns[i] - dt);
    for (let i = 0; i < state.standupCooldowns.length; i += 1) state.standupCooldowns[i] = Math.max(0, state.standupCooldowns[i] - dt);
    state.kickbackFlash = Math.max(0, state.kickbackFlash - dt * 3.0);

    // Center Pop-Up Heat Shield Post timer & smooth mechanical elevation
    const cp = state.centerPost;
    cp.flash = Math.max(0, cp.flash - dt * 3.2);
    if (cp.active) {
      cp.timer = Math.max(0, cp.timer - dt);
      if (cp.timer === 0 || state.tilted) {
        cp.active = false;
        cp.cooldown = Math.max(2, POST_COOLDOWN - state.workshopMods.postCdReduction);
      }
    } else if (cp.cooldown > 0) {
      cp.cooldown = Math.max(0, cp.cooldown - dt);
    }
    const targetRaise = cp.active && !state.tilted ? 1 : 0;
    cp.raised += (targetRaise - cp.raised) * Math.min(1, dt * 14);

    if (!state.tilted) {
      if (controls.leftFlipper && !state.flippers[0].prevPressed) {
        audio.playFlipper(true);
        rotateRollovers(-1);
      } else if (!controls.leftFlipper && state.flippers[0].prevPressed) {
        audio.playFlipper(false);
      }
      if (controls.rightFlipper && !state.flippers[1].prevPressed) {
        audio.playFlipper(true);
        rotateRollovers(1);
      } else if (!controls.rightFlipper && state.flippers[1].prevPressed) {
        audio.playFlipper(false);
      }
      state.flippers[0].prevPressed = controls.leftFlipper;
      state.flippers[1].prevPressed = controls.rightFlipper;
      if (state.flippers[2]) {
        const upHeld = Boolean(controls.upperFlipper || controls.rightFlipper);
        if (upHeld && !state.flippers[2].prevPressed && !controls.rightFlipper) audio.playFlipper(true);
        state.flippers[2].prevPressed = upHeld;
      }
    }

    if (controls.nudgeX !== 0 || controls.nudgeY !== 0) applyNudge(controls.nudgeX, controls.nudgeY);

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

    const modeCfg = LIGHTING_MODES[state.lightingMode];
    const callbacks = {
      onPlungerLaunch(pwr) {
        audio.playPlunger(pwr);
        addSparks(geometry.plunger.laneX, geometry.plunger.restY - 22, 8, 0xffd25a, 10);
      },
      onBumperHit(bumper) {
        state.bumperFlashes[bumper.id] = 1;
        const col = modeCfg.bumperColors[bumper.id % modeCfg.bumperColors.length];
        handleBumperScore(state, bumper, addCallout);
        addRing(bumper.x, bumper.y, 18, col, 105, 0.40);
        addSparks(bumper.x, bumper.y, 20, col, 16);
        addShake(0.16);
        audio.playBumper(state.rules.bumperHits);
        events |= EVENT_SCORE;
      },
      onSlingshotHit(sling, hx, hy) {
        state.slingFlashes[sling.id === 'left' ? 0 : 1] = 1;
        awardPoints(state.rules, SCORES.slingshot, true);
        addForgeHeatAndPot(state.rules, 1800, 0.025);
        addSparks(hx, hy, 10, modeCfg.accentColor, 10);
        addShake(0.10);
        audio.playSlingshot();
        events |= EVENT_SCORE;
      },
      onDropTargetHit(idx, hx, hy) {
        state.dropTargetsDown[idx] = true;
        awardPoints(state.rules, SCORES.dropTarget, true);
        addForgeHeatAndPot(state.rules, 6500, 0.06);
        addSparks(hx, hy, 12, 0xff7026, 12);
        const allDown = state.dropTargetsDown.every(Boolean);
        if (allDown) {
          state.rules.dropBankClears += 1;
          state.kickbackLit = true;
          state.centerPost.active = true;
          state.centerPost.timer = POST_DURATION;
          state.centerPost.cooldown = 0;
          state.rules.lockLit = true;
          const pts = awardPoints(state.rules, SCORES.dropBankClear, true);
          advanceMultiplier(state.rules);
          addCallout('DROP BANK CLEAR!', `+${pts.toLocaleString()} · KICKBACK LIT`, '#ff9447');
          state.dropTargetsDown.fill(false);
          addShake(0.22);
        }
        audio.playDropTarget(allDown);
        events |= EVENT_SCORE;
      },
      onStandupTargetHit(idx, hx, hy) {
        state.standupLit[idx] = true;
        awardPoints(state.rules, SCORES.standupTarget, true);
        addForgeHeatAndPot(state.rules, 5000, 0.05);
        addSparks(hx, hy, 12, 0x2be8b8, 10);
        const allLit = state.standupLit.every(Boolean);
        if (allLit) {
          state.rules.lockLit = true;
          const pts = awardPoints(state.rules, SCORES.standupBankClear, true);
          showDmdBanner(state.rules, 'VAULT LOCK LIT!', `+${pts.toLocaleString()}`, 2.0, 'cyan');
          addCallout('VAULT LOCK LIT!', `+${pts.toLocaleString()}`, '#2be8b8');
          state.standupLit.fill(false);
        }
        audio.playDropTarget(allLit);
        events |= EVENT_SCORE;
      },
      onRolloverHit(idx, rx, ry) {
        const wasLit = state.rolloverLit[idx];
        state.rolloverLit[idx] = true;
        awardPoints(state.rules, SCORES.rollover, true);
        if (state.rules.skillShotTimer > 0 && idx === 1) {
          state.rules.skillShotTimer = 0;
          const sPts = awardPoints(state.rules, SCORES.skillShot, true);
          addForgeHeatAndPot(state.rules, 25000, 0.14);
          showDmdBanner(state.rules, 'SKILL SHOT!', `+${sPts.toLocaleString()}`, 2.2, 'gold');
          addCallout('SKILL SHOT!', `+${sPts.toLocaleString()}`, '#ffe066');
          addRing(rx, ry, 10, 0xffe066, 110, 0.45);
        }
        const upperDone = state.rolloverLit[0] && state.rolloverLit[1] && state.rolloverLit[2];
        const allHelios = state.rolloverLit.every(Boolean);
        if (allHelios && !wasLit) {
          const hPts = awardPoints(state.rules, SCORES.heliosComplete, true);
          advanceMultiplier(state.rules);
          state.centerPost.active = true;
          state.centerPost.timer = POST_DURATION;
          state.centerPost.cooldown = 0;
          showDmdBanner(state.rules, 'H-E-L-I-O-S LIT!', `SOLAR SURGE +${hPts.toLocaleString()}`, 2.4, 'gold');
          addCallout('H-E-L-I-O-S COMPLETE!', `+${hPts.toLocaleString()} · POST ARMED`, '#ffe066');
          state.rolloverLit.fill(false);
        } else if (idx < 3 && upperDone && !wasLit) {
          awardPoints(state.rules, SCORES.rolloverSweep, true);
          advanceMultiplier(state.rules);
          state.rolloverLit[0] = false;
          state.rolloverLit[1] = false;
          state.rolloverLit[2] = false;
        }
        audio.playRollover(allHelios || (idx < 3 && upperDone));
        events |= EVENT_SCORE;
      },
      onCenterPostSave(px, py) {
        state.centerPost.flash = 1;
        awardPoints(state.rules, SCORES.postSave, true);
        addRing(px, py, 10, 0x00f0ff, 68, 0.34);
        addSparks(px, py, 12, 0x00f0ff, 12);
        audio.playSlingshot();
        events |= EVENT_SCORE;
      },
      onBossShieldHit(shieldIdx, sx, sy) {
        handleBossShieldBreak(state, shieldIdx, addCallout);
        addRing(sx, sy, 28, 0xffe066, 118, 0.48);
        addSparks(sx, sy, 32, 0xffd244, 24);
        addShake(0.28);
        replay.markImpact(sx, sy, 32, 'CRIT HIT · SHIELD BROKEN!', '#ffe066');
        audio.playBumper(state.rules.bossShieldsBroken + 4);
        events |= EVENT_SCORE;
      },
      onBossCoreHit(bx, by) {
        const res = handleBossCoreStrike(state, addCallout);
        addRing(bx, by, 34, res.killed ? 0x38f6ff : 0xff6e24, res.killed ? 175 : 126, 0.56);
        addSparks(bx, by, 38, res.killed ? 0x38f6ff : 0xff8c28, res.killed ? 34 : 22);
        addShake(res.killed ? 0.42 : 0.28);
        replay.markImpact(bx, by, 38, res.killed ? 'TITAN DEFEATED! +250K' : 'TITAN CORE CRIT!', res.killed ? '#38f6ff' : '#ff8c28');
        if (res.killed) {
          state.cruciblePourTimer = 3.0;
          audio.playJackpot();
        } else {
          audio.playVaultBank();
        }
        events |= EVENT_SCORE;
      },
      onSpinnerPulse(sx, sy) {
        state.rules.spinnerTicks += 1;
        awardPoints(state.rules, SCORES.spinnerTurn, true);
        addForgeHeatAndPot(state.rules, 900, 0.008);
        if (state.rules.spinnerTicks % 3 === 0) addSparks(sx, sy, 14, 0xffdf8c, 4);
        audio.playSpinner();
        events |= EVENT_SCORE;
      },
      onOrbitShot(id, ox, oy) {
        state.rules.orbitShots += 1;
        const pts = awardPoints(state.rules, SCORES.orbitLoop, true);
        addForgeHeatAndPot(state.rules, 14000, 0.10);
        registerCombo(state.rules, 'ORBIT LOOP');
        addRing(ox, oy, 12, 0x2be8b8, 86, 0.36);
        addCallout('ORBIT LOOP!', `+${pts.toLocaleString()}`, '#2be8b8');
        audio.playRollover(true);
        events |= EVENT_SCORE;
      },
      onRampEnter(ramp, ball) {
        const idx = ramp.id === 'left' ? 0 : 1;
        state.rampFlashes[idx] = 1;
        addRing(ball.x, ball.y, 12, idx === 0 ? modeCfg.rampLeft : modeCfg.rampRight, 84, 0.36);
      },
      onRampApex(ramp, ball) {
        const idx = ramp.id === 'left' ? 0 : 1;
        state.rampFlashes[idx] = 1;
        addSparks(ball.x, ball.y, ball.z, idx === 0 ? modeCfg.rampLeft : modeCfg.rampRight, 16);
      },
      onRampComplete(ramp, ball) {
        const idx = ramp.id === 'left' ? 0 : 1;
        state.rampFlashes[idx] = 1;
        const kind = handleRampScore(state, ramp, addCallout);
        if (kind === 'jackpot' || kind === 'super_jackpot') {
          addRing(ball.x, ball.y, 16, 0x00f0ff, 160, 0.62);
          addSparks(ball.x, ball.y, 16, 0xff4ad8, 26);
          addShake(0.32);
          audio.playJackpot();
        } else {
          addRing(ball.x, ball.y, 10, modeCfg.rampRight, 90, 0.40);
          audio.playRamp();
        }
        events |= EVENT_SCORE;
      },
      onVaultCapture(ball) {
        const kind = handleVaultCaptureRules(state, spawnMultiballExtraBalls, addCallout);
        addRing(ball.x, ball.y, 14, 0x2cf2ff, 110, 0.48);
        addSparks(ball.x, ball.y, 14, 0xffe066, 18);
        if (kind === 'multiball') events |= EVENT_MULTIBALL;
        else audio.playVaultBank();
        events |= EVENT_SCORE;
      },
      onVaultEject(vx, vy) {
        addSparks(vx, vy, 10, 0xffe066, 12);
        audio.playSlingshot();
      },
      onKickbackFire(kx, ky) {
        state.kickbackLit = false;
        state.kickbackFlash = 1;
        const pts = awardPoints(state.rules, SCORES.kickbackSave, true);
        showDmdBanner(state.rules, 'LASER KICKBACK!', `BALL SAVED +${pts.toLocaleString()}`, 1.8, 'cyan');
        addRing(kx, ky, 10, 0x2cf2ff, 82, 0.36);
        addSparks(kx, ky, 10, 0x2cf2ff, 14);
        audio.playSlingshot();
      },
      onBallDrain(ball) {
        const remaining = state.balls.filter((b) => b.active).length;
        if (state.ballSaveTimer > 0 && !state.tilted) {
          const saved = createBall(geometry.lockVault.x, geometry.lockVault.y, 185, 480, false);
          saved.vaultCooldown = 1.4;
          state.balls.push(saved);
          showDmdBanner(state.rules, 'BALL SAVED!', 'SHOOT AGAIN ACTIVE', 1.8, 'gold');
          addRing(geometry.ballSaveInsert.x, geometry.ballSaveInsert.y, 6, 0xff4c3b, 92, 0.44);
          audio.playDrain(true);
          return;
        }
        if (ball) {
          const prev = ball.trail[5] || ball.trail[ball.trail.length - 1] || { x: ball.x, y: ball.y - 110 };
          state.drainPoints.push({
            ball: state.ballNumber,
            x: Math.max(24, Math.min(470, ball.x)),
            y: Math.min(874, ball.y),
            prevX: Math.max(24, Math.min(470, prev.x)),
            prevY: Math.max(580, Math.min(820, prev.y)),
          });
        }
        if (remaining > 0) {
          if (remaining === 1 && state.rules.multiballActive) {
            state.rules.multiballActive = false;
            state.rules.multiballJackpotReady = false;
            state.rules.superJackpotReady = false;
            showDmdBanner(state.rules, 'MULTIBALL END', 'LOCK REOPENED', 1.7, 'gold');
          }
          audio.playDrain(false);
          return;
        }

        // Last ball drained: any unbanked pot burns off (risk-reward consequence!)
        audio.playDrain(false);
        events |= EVENT_BALL_LOST;
        state.rules.unbankedPot = 0;
        state.rules.heat = 0.14;
        state.rules.overdriveActive = false;

        if (state.ballNumber < state.ballsTotal) {
          state.ballNumber += 1;
          state.rules.multiplierIndex = 0;
          state.rules.comboCount = 0;
          state.rules.comboTimer = 0;
          state.rules.multiballActive = false;
          state.kickbackLit = true;
          state.balls = [];
          spawnShooterBall();
          showDmdBanner(state.rules, `BALL ${state.ballNumber} OF ${state.ballsTotal}`, 'PULL SPACE TO LAUNCH', 2.1, 'gold');
        } else {
          state.balls = [];
          state.runIngotsEarned = computeRunIngots(state.rules);
          state.forgeIngots += state.runIngotsEarned;
          if (state.rules.score > state.bestScore) {
            state.bestScore = state.rules.score;
            state.isNewBest = true;
          }
          showDmdBanner(state.rules, 'FOUNDRY LEDGER', 'NEW HIGH SCORE!', 5.0, 'gold');
          events |= EVENT_GAME_OVER;
        }
      },
    };

    for (let s = 0; s < PHYSICS_SUBSTEPS; s += 1) {
      stepSweptPhysics480(state, geometry, controls, SUBSTEP_DT, callbacks);
    }

    for (const ball of state.balls) {
      if (!ball.active) continue;
      ball.trail.unshift({ x: ball.x, y: ball.y, z: ball.z });
      if (ball.trail.length > 18) ball.trail.length = 18;
    }
    if (state.balls.length > 5) state.balls = state.balls.filter((b) => b.active);

    stepRulesTimers(state, dt);
    state.lightingMode = getActiveLightingMode(state.rules);

    // Animate 3D Solar Astrolabe Iris Petals, Pop-Up Solar Titan Boss & Tilting Molten Crucible!
    const targetOpen = state.rules.multiballActive ? 1.0 : state.rules.overdriveActive ? 0.94 : state.boss.pop > 0.4 ? 0.72 : 0.25;
    state.astrolabeOpen += (targetOpen - state.astrolabeOpen) * Math.min(1, dt * 4.5);

    const boss = state.boss;
    boss.hitFlash = Math.max(0, boss.hitFlash - dt * 3.8);
    if (boss.respawnTimer > 0) {
      boss.respawnTimer = Math.max(0, boss.respawnTimer - dt);
      boss.pop += (0.0 - boss.pop) * Math.min(1, dt * 5.0);
      if (boss.respawnTimer === 0) {
        boss.shields.fill(true);
        boss.hp = boss.maxHp;
        boss.active = true;
      }
    } else {
      const targetPop = state.rules.overdriveActive || state.rules.multiballActive ? 1.0 : 0.78;
      boss.pop += (targetPop - boss.pop) * Math.min(1, dt * 4.0);
      boss.shieldAngle += dt * (1.15 + state.rules.heat * 1.45 + (state.rules.multiballActive ? 0.9 : 0));
    }

    if (state.cruciblePourTimer > 0) state.cruciblePourTimer = Math.max(0, state.cruciblePourTimer - dt);
    const pouring = state.cruciblePourTimer > 0 || state.rules.overdriveActive || state.rules.multiballActive;
    const targetTilt = pouring ? 0.54 : 0.06;
    state.crucibleTilt += (targetTilt - state.crucibleTilt) * Math.min(1, dt * 5.0);
    if (pouring && rng.next() < 0.38) {
      addSparks(geometry.centerX, 94, 44, state.lightingMode === 'multiball' ? 0x38f6ff : 0xffbe3c, 1);
    }

    // Advance 3D visual rings, sparks & callout timers
    for (let i = state.effects.rings.length - 1; i >= 0; i -= 1) {
      state.effects.rings[i].age += dt;
      if (state.effects.rings[i].age >= state.effects.rings[i].duration) state.effects.rings.splice(i, 1);
    }
    for (let i = state.effects.sparks.length - 1; i >= 0; i -= 1) {
      const sp = state.effects.sparks[i];
      sp.age += dt;
      if (sp.age >= sp.life) {
        state.effects.sparks.splice(i, 1);
        continue;
      }
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      sp.z = Math.max(0, sp.z + sp.vz * dt);
      sp.vz -= 340 * dt;
    }
    if (state.effects.callout.timer > 0) {
      state.effects.callout.timer = Math.max(0, state.effects.callout.timer - dt);
    }

    if (state.cameraShake.mag > 0.004) {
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

    replay.record(state);
    state.replayStatus = replay.getStatus();
    return events;
  }

  function toggleReplay() {
    if (replay.isPlaying()) {
      replay.stop();
      replaySnap = null;
      state.cameraIndex = savedCamIndex;
      state.replayStatus = replay.getStatus();
      state.replayArc = [];
      return false;
    }
    if (!replay.start()) return false;
    savedCamIndex = state.cameraIndex;
    state.cameraIndex = 3; // Cinematic 0.4x Boss Replay Camera!
    replaySnap = replay.stepPlayback(0);
    state.replayStatus = replay.getStatus();
    state.replayArc = replay.getArcPoints();
    return true;
  }

  function stopReplay() {
    if (!replay.isPlaying()) return;
    replay.stop();
    replaySnap = null;
    state.cameraIndex = savedCamIndex;
    state.replayStatus = replay.getStatus();
    state.replayArc = [];
  }

  function stepReplay(dt) {
    if (!replay.isPlaying()) return;
    replaySnap = replay.stepPlayback(dt);
    state.replayStatus = replay.getStatus();
    state.replayArc = replay.getArcPoints();
  }

  function getRenderState() {
    if (!replay.isPlaying()) return state;
    const st = replay.getStatus();
    const arc = replay.getArcPoints();
    if (!replaySnap) {
      return { ...state, replayStatus: st, replayArc: arc };
    }
    return {
      ...state,
      time: replaySnap.time,
      lightingMode: replaySnap.lightingMode,
      crucibleTilt: replaySnap.crucibleTilt,
      astrolabeOpen: replaySnap.astrolabeOpen,
      flippers: replaySnap.flippers,
      balls: replaySnap.balls,
      boss: replaySnap.boss ? { ...state.boss, ...replaySnap.boss } : state.boss,
      bumperFlashes: replaySnap.bumperFlashes,
      rampFlashes: replaySnap.rampFlashes,
      replayStatus: st,
      replayArc: arc,
    };
  }

  return {
    state,
    replay,
    reset,
    step,
    toggleReplay,
    stopReplay,
    stepReplay,
    isReplaying: () => replay.isPlaying(),
    getRenderState,
    cycleCamera,
    triggerManualBank,
    triggerCenterPost,
    triggerQuickLaunch,
    purchaseUpgrade,
    refreshWorkshopMods,
    addRing,
    addSparks,
    addCallout,
    addShake,
  };
}
