// Pinball ruleset, mission engine, multiplier ladder, combo streaks, Reactor Multiball,
// Jackpot/Super Jackpot escalation, Skill Shot, Ball Save, Kickback, and Tilt pendulum.

import {
  COMBO_WINDOW,
  MULTIBALL_SAVE_DURATION,
  MULTIPLIER_STEPS,
  SCORES,
  TILT_DECAY_RATE,
  TILT_WARNING_LIMIT,
} from './config.js';

export function createRulesState() {
  return {
    score: 0,
    multiplierIndex: 0,
    comboCount: 0,
    comboTimer: 0,
    maxCombo: 0,
    bumperHits: 0,
    bumperMissionTarget: 8,
    bumperMissionDone: false,
    dropBankClears: 0,
    rampShots: 0,
    orbitShots: 0,
    spinnerTicks: 0,
    jackpotsScored: 0,
    lockLit: true,
    lockedBalls: 0,
    multiballActive: false,
    multiballJackpotReady: false,
    superJackpotReady: false,
    jackpotValue: SCORES.jackpotBase,
    skillShotTimer: 0,
    tiltLevel: 0,
    tiltWarnings: 0,
    tiltSwing: 0,
    tiltSwingVel: 0,
    dmdBanner: { title: '', subtitle: '', timer: 0, duration: 0, accent: 'gold' },
  };
}

export function getMultiplier(rules) {
  return MULTIPLIER_STEPS[Math.min(rules.multiplierIndex, MULTIPLIER_STEPS.length - 1)];
}

export function showDmdBanner(rules, title, subtitle = '', duration = 2.0, accent = 'gold') {
  rules.dmdBanner.title = title;
  rules.dmdBanner.subtitle = subtitle;
  rules.dmdBanner.timer = duration;
  rules.dmdBanner.duration = duration;
  rules.dmdBanner.accent = accent;
}

export function awardPoints(rules, basePoints, useMultiplier = true) {
  const mult = useMultiplier ? getMultiplier(rules) : 1;
  const total = Math.round(basePoints * mult);
  rules.score += total;
  return total;
}

export function advanceMultiplier(rules, table) {
  if (rules.multiplierIndex < MULTIPLIER_STEPS.length - 1) {
    rules.multiplierIndex += 1;
    const nextMult = getMultiplier(rules);
    showDmdBanner(rules, `BONUS ${nextMult}X!`, table.missionNames.drops, 1.8, 'gold');
    return nextMult;
  }
  const bonus = awardPoints(rules, 25000, false);
  showDmdBanner(rules, 'MAX 8X BONUS', `+${bonus.toLocaleString()}`, 1.7, 'gold');
  return getMultiplier(rules);
}

export function registerComboHit(rules, label, x, y, addPopup) {
  rules.comboCount = rules.comboTimer > 0 ? rules.comboCount + 1 : 1;
  rules.comboTimer = COMBO_WINDOW;
  if (rules.comboCount > rules.maxCombo) rules.maxCombo = rules.comboCount;
  if (rules.comboCount >= 2) {
    const comboBonus = awardPoints(rules, 6000 * rules.comboCount, true);
    showDmdBanner(rules, `${label} x${rules.comboCount}!`, `+${comboBonus.toLocaleString()}`, 1.8, 'cyan');
    addPopup(x, y - 28, `COMBO x${rules.comboCount}`, '#3be8ff', 1.12);
    return comboBonus;
  }
  return 0;
}

export function handleBumperScore(state, bumper, addPopup) {
  const rules = state.rules;
  rules.bumperHits += 1;
  const base = bumper.id === 2 ? SCORES.bumper + 1500 : SCORES.bumper;
  const pts = awardPoints(rules, base, true);
  // Offset score popup cleanly outward away from bumper center so dome labels never collide!
  const outX = bumper.id === 0 ? bumper.x - 42 : bumper.id === 1 ? bumper.x + 42 : bumper.x;
  const outY = bumper.id === 2 ? bumper.y + 48 : bumper.y - 44;
  addPopup(outX, outY, `+${pts.toLocaleString()}`, '#ffd86b', 0.92);

  if (!rules.bumperMissionDone && rules.bumperHits >= rules.bumperMissionTarget) {
    rules.bumperMissionDone = true;
    rules.lockLit = true;
    const bonus = awardPoints(rules, 25000, true);
    showDmdBanner(rules, 'SOLAR CORE LIT!', `LOCK OPEN +${bonus.toLocaleString()}`, 2.2, 'red');
  } else if (rules.bumperHits % 10 === 0) {
    const frenzy = awardPoints(rules, 20000, true);
    showDmdBanner(rules, 'BUMPER FRENZY!', `+${frenzy.toLocaleString()}`, 1.9, 'red');
  }
}

export function handleDropTargetCleared(state, x, y, addPopup) {
  const rules = state.rules;
  rules.dropBankClears += 1;
  state.kickbackLit = true;
  rules.lockLit = true;
  const pts = awardPoints(rules, SCORES.dropBankClear, true);
  advanceMultiplier(rules, state.table);
  addPopup(x + 46, y - 16, `BANK +${pts.toLocaleString()}`, '#ff9447', 1.12);
}

export function handleStandupBankCleared(state, x, y, addPopup) {
  const rules = state.rules;
  rules.lockLit = true;
  const pts = awardPoints(rules, SCORES.standupBankClear, true);
  showDmdBanner(rules, 'REACTOR LOCK LIT!', `+${pts.toLocaleString()}`, 2.1, 'cyan');
  addPopup(x - 46, y - 18, 'LOCK LIT!', '#45f5b2', 1.12);
}

export function handleRampScore(state, ramp, ball, addPopup) {
  const rules = state.rules;
  rules.rampShots += 1;
  rules.jackpotValue = Math.min(500000, rules.jackpotValue + 15000);

  if (rules.multiballActive && rules.superJackpotReady) {
    rules.jackpotsScored += 1;
    rules.superJackpotReady = false;
    rules.multiballJackpotReady = true;
    const pts = awardPoints(rules, SCORES.superJackpotBase, true);
    showDmdBanner(rules, 'SUPER JACKPOT!', `+${pts.toLocaleString()}`, 2.8, 'gold');
    addPopup(245, 495, `SUPER JACKPOT +${pts.toLocaleString()}`, '#ffe066', 1.32);
    return 'super_jackpot';
  }

  if (rules.multiballActive && rules.multiballJackpotReady) {
    rules.jackpotsScored += 1;
    rules.superJackpotReady = true;
    const pts = awardPoints(rules, rules.jackpotValue, true);
    showDmdBanner(rules, 'JACKPOT!', `+${pts.toLocaleString()}`, 2.4, 'gold');
    addPopup(245, 495, `JACKPOT +${pts.toLocaleString()}`, '#ffd34d', 1.25);
    return 'jackpot';
  }

  const pts = awardPoints(rules, SCORES.rampBase + rules.rampShots * 2500, true);
  addPopup(ball.x, ball.y - 26, `${ramp.name} +${pts.toLocaleString()}`, '#4cebff', 1.06);
  registerComboHit(rules, 'RAMP COMBO', ball.x, ball.y, addPopup);

  if (rules.rampShots === 3) {
    rules.lockLit = true;
    showDmdBanner(rules, 'RAMP MASTER!', 'REACTOR LOCK LIT', 2.1, 'cyan');
  }
  return 'ramp';
}

export function handleVaultCaptureRules(state, ball, spawnMultiballFn, addPopup) {
  const rules = state.rules;
  if (rules.multiballActive) {
    const pts = awardPoints(rules, 35000, true);
    showDmdBanner(rules, 'REACTOR SURGE!', `+${pts.toLocaleString()}`, 1.8, 'cyan');
    addPopup(245, 495, `SURGE +${pts.toLocaleString()}`, '#4ff0ff', 1.12);
    return 'surge';
  }

  if (rules.lockLit) {
    rules.lockedBalls += 1;
    const pts = awardPoints(rules, SCORES.lockVault, true);
    if (rules.lockedBalls >= 3) {
      rules.lockedBalls = 0;
      rules.lockLit = false;
      rules.multiballActive = true;
      rules.multiballJackpotReady = true;
      rules.superJackpotReady = true;
      state.ballSaveTimer = Math.max(state.ballSaveTimer, MULTIBALL_SAVE_DURATION);
      const mbPts = awardPoints(rules, SCORES.multiballStart, true);
      showDmdBanner(rules, 'MULTIBALL!', `SUPER JACKPOT +${mbPts.toLocaleString()}`, 3.2, 'gold');
      addPopup(245, 505, '3-BALL MULTIBALL!', '#ffdd55', 1.28);
      spawnMultiballFn();
      return 'multiball';
    }
    showDmdBanner(rules, `BALL LOCK ${rules.lockedBalls}/3`, `+${pts.toLocaleString()}`, 2.2, 'cyan');
    addPopup(245, 495, `LOCK ${rules.lockedBalls}/3`, '#4cebff', 1.15);
    return 'lock';
  }

  rules.lockLit = true;
  const pts = awardPoints(rules, 12000, true);
  showDmdBanner(rules, 'LOCK LIT!', `FOUNDRY BONUS +${pts.toLocaleString()}`, 1.9, 'gold');
  addPopup(245, 495, `LOCK LIT +${pts.toLocaleString()}`, '#ffd666', 1.05);
  return 'mystery';
}

export function applyNudgeTilt(state, dirX) {
  const rules = state.rules;
  if (state.tilted) return 'already_tilted';
  rules.tiltWarnings += 1;
  rules.tiltLevel = Math.min(TILT_WARNING_LIMIT, rules.tiltLevel + 1.0);
  rules.tiltSwingVel += (dirX !== 0 ? dirX : 1) * 9.5;

  if (rules.tiltWarnings >= TILT_WARNING_LIMIT) {
    state.tilted = true;
    rules.comboCount = 0;
    rules.comboTimer = 0;
    showDmdBanner(rules, 'T I L T !', 'FLIPPERS LOCKED', 3.0, 'red');
    return 'tilted';
  }
  showDmdBanner(rules, 'DANGER! WARNING', `TILT ${rules.tiltWarnings}/${TILT_WARNING_LIMIT}`, 1.6, 'red');
  return 'warning';
}

export function stepRulesTimers(state, dt) {
  const rules = state.rules;
  if (rules.comboTimer > 0) {
    rules.comboTimer = Math.max(0, rules.comboTimer - dt);
    if (rules.comboTimer === 0) rules.comboCount = 0;
  }
  if (rules.skillShotTimer > 0) rules.skillShotTimer = Math.max(0, rules.skillShotTimer - dt);
  if (rules.dmdBanner.timer > 0) rules.dmdBanner.timer = Math.max(0, rules.dmdBanner.timer - dt);
  if (state.ballSaveTimer > 0) state.ballSaveTimer = Math.max(0, state.ballSaveTimer - dt);

  const accel = -28 * rules.tiltSwing - 3.2 * rules.tiltSwingVel;
  rules.tiltSwingVel += accel * dt;
  rules.tiltSwing += rules.tiltSwingVel * dt;
  if (!state.tilted && rules.tiltLevel > 0) {
    rules.tiltLevel = Math.max(0, rules.tiltLevel - TILT_DECAY_RATE * dt);
  }
}
