// Mission engine, BANK vs SURGE Risk-Reward Forge Pot & Heat Gauge (Overdrive mode),
// 3-Ball Multiball & Jackpots, Multiplier Ladder (2X-8X), Ball Save, Kickback, Tilt & Hall of Fame.

import {
  COMBO_WINDOW,
  HEAT_COOL_RATE,
  HEAT_MAX,
  HEAT_OVERDRIVE_THRESHOLD,
  MULTIBALL_SAVE_DURATION,
  MULTIPLIER_STEPS,
  SCORES,
  TILT_DECAY_RATE,
  TILT_WARNING_LIMIT,
} from './config.js';

export function createRulesState() {
  return {
    score: 0,
    unbankedPot: 0,
    totalBanked: 0,
    vaultBanks: 0,
    heat: 0.14,
    peakHeat: 0.14,
    overdriveActive: false,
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
    dmdBanner: { title: '', subtitle: '', timer: 0, accent: 'gold' },
  };
}

export function getMultiplier(rules) {
  return MULTIPLIER_STEPS[Math.min(rules.multiplierIndex, MULTIPLIER_STEPS.length - 1)];
}

export function getHeatMultiplier(heat) {
  if (heat >= HEAT_OVERDRIVE_THRESHOLD) return 4.0;
  if (heat >= 0.40) return 2.5;
  return 1.5;
}

export function getActiveLightingMode(rules) {
  if (rules.multiballActive) return 'multiball';
  if (rules.overdriveActive || rules.heat >= HEAT_OVERDRIVE_THRESHOLD) return 'overdrive';
  return 'classic';
}

export function showDmdBanner(rules, title, subtitle = '', duration = 2.1, accent = 'gold') {
  rules.dmdBanner.title = title;
  rules.dmdBanner.subtitle = subtitle;
  rules.dmdBanner.timer = duration;
  rules.dmdBanner.accent = accent;
}

export function addForgeHeatAndPot(rules, potAdd, heatAdd) {
  const prevOverdrive = rules.overdriveActive;
  rules.unbankedPot += Math.round(potAdd);
  rules.heat = Math.min(HEAT_MAX, rules.heat + heatAdd);
  if (rules.heat > rules.peakHeat) rules.peakHeat = rules.heat;
  rules.overdriveActive = rules.heat >= HEAT_OVERDRIVE_THRESHOLD;
  if (!prevOverdrive && rules.overdriveActive && !rules.multiballActive) {
    showDmdBanner(rules, 'OVERDRIVE 4X!', 'PRESS B OR VAULT TO BANK', 2.4, 'orange');
    return true;
  }
  return false;
}

export function bankForgePot(rules, addCallout) {
  if (rules.unbankedPot < 5000) return 0;
  const hMult = getHeatMultiplier(rules.heat);
  const payout = Math.round(rules.unbankedPot * hMult);
  rules.score += payout;
  rules.totalBanked += payout;
  rules.vaultBanks += 1;
  rules.unbankedPot = 0;
  rules.heat = Math.max(0.10, rules.heat * 0.42);
  rules.overdriveActive = rules.heat >= HEAT_OVERDRIVE_THRESHOLD;
  showDmdBanner(rules, 'VAULT BANKED!', `+${payout.toLocaleString()} (${hMult.toFixed(1)}X)`, 2.2, 'gold');
  if (addCallout) addCallout('VAULT BANKED!', `+${payout.toLocaleString()}`, '#ffe066');
  return payout;
}

export function awardPoints(rules, basePoints, useMultiplier = true) {
  const mult = useMultiplier ? getMultiplier(rules) : 1;
  const odBoost = rules.overdriveActive ? 1.5 : 1.0;
  const total = Math.round(basePoints * mult * odBoost);
  rules.score += total;
  return total;
}

export function advanceMultiplier(rules) {
  if (rules.multiplierIndex < MULTIPLIER_STEPS.length - 1) {
    rules.multiplierIndex += 1;
    const next = getMultiplier(rules);
    showDmdBanner(rules, `BONUS ${next}X!`, 'FOUNDRY MULTIPLIER UP', 1.8, 'gold');
    return next;
  }
  const bonus = awardPoints(rules, 30000, false);
  showDmdBanner(rules, 'MAX 8X BONUS', `+${bonus.toLocaleString()}`, 1.7, 'gold');
  return getMultiplier(rules);
}

export function registerCombo(rules, label) {
  rules.comboCount = rules.comboTimer > 0 ? rules.comboCount + 1 : 1;
  rules.comboTimer = COMBO_WINDOW;
  if (rules.comboCount > rules.maxCombo) rules.maxCombo = rules.comboCount;
  if (rules.comboCount >= 2) {
    const bonus = awardPoints(rules, 7500 * rules.comboCount, true);
    addForgeHeatAndPot(rules, 8000 * rules.comboCount, 0.08);
    showDmdBanner(rules, `${label} X${rules.comboCount}!`, `+${bonus.toLocaleString()}`, 1.8, 'cyan');
    return bonus;
  }
  return 0;
}

export function handleBumperScore(state, bumper, addCallout) {
  const rules = state.rules;
  rules.bumperHits += 1;
  const base = bumper.id === 2 ? SCORES.bumper + 1500 : SCORES.bumper;
  const pts = awardPoints(rules, base, true);
  const triggeredOD = addForgeHeatAndPot(rules, base * 0.75, 0.055);
  if (triggeredOD) {
    addCallout('OVERDRIVE IGNITED!', 'HEAT 4.0X RISK SURGE', '#ff7b2e');
  }

  if (!rules.bumperMissionDone && rules.bumperHits >= rules.bumperMissionTarget) {
    rules.bumperMissionDone = true;
    rules.lockLit = true;
    const bonus = awardPoints(rules, 28000, true);
    showDmdBanner(rules, 'SOLAR CORE LIT!', `VAULT LOCK +${bonus.toLocaleString()}`, 2.2, 'gold');
    addCallout('SOLAR CORE LIT!', `+${bonus.toLocaleString()}`, '#ffe066');
  } else if (rules.bumperHits % 10 === 0) {
    const frenzy = awardPoints(rules, 24000, true);
    showDmdBanner(rules, 'BUMPER FRENZY!', `+${frenzy.toLocaleString()}`, 1.9, 'orange');
    addCallout('BUMPER FRENZY!', `+${frenzy.toLocaleString()}`, '#ff9438');
  }
  return pts;
}

export function handleRampScore(state, ramp, addCallout) {
  const rules = state.rules;
  rules.rampShots += 1;
  rules.jackpotValue = Math.min(600000, rules.jackpotValue + 20000);
  addForgeHeatAndPot(rules, 22000, 0.14);

  if (rules.multiballActive && rules.superJackpotReady) {
    rules.jackpotsScored += 1;
    rules.superJackpotReady = false;
    rules.multiballJackpotReady = true;
    const pts = awardPoints(rules, SCORES.superJackpotBase, true);
    showDmdBanner(rules, 'SUPER JACKPOT!', `+${pts.toLocaleString()}`, 2.8, 'cyan');
    addCallout('SUPER JACKPOT!', `+${pts.toLocaleString()}`, '#38f4ff');
    return 'super_jackpot';
  }
  if (rules.multiballActive && rules.multiballJackpotReady) {
    rules.jackpotsScored += 1;
    rules.superJackpotReady = true;
    const pts = awardPoints(rules, rules.jackpotValue, true);
    showDmdBanner(rules, 'JACKPOT!', `+${pts.toLocaleString()}`, 2.4, 'cyan');
    addCallout('JACKPOT!', `+${pts.toLocaleString()}`, '#ff66e0');
    return 'jackpot';
  }

  const pts = awardPoints(rules, SCORES.rampBase + rules.rampShots * 3000, true);
  registerCombo(rules, 'SKY-RAMP COMBO');
  addCallout(ramp.name, `+${pts.toLocaleString()}`, '#ffd65c');
  if (rules.rampShots === 3) {
    rules.lockLit = true;
    showDmdBanner(rules, 'SKY-RAMP MASTER!', 'VAULT LOCK READY', 2.1, 'cyan');
  }
  return 'ramp';
}

export function handleVaultCaptureRules(state, spawnMultiballFn, addCallout) {
  const rules = state.rules;
  // Auto-bank any meaningful Unbanked Forge Pot whenever hitting the Reactor Vault!
  if (rules.unbankedPot >= 10000) {
    bankForgePot(rules, addCallout);
  }
  if (rules.multiballActive) {
    const pts = awardPoints(rules, 40000, true);
    showDmdBanner(rules, 'REACTOR SURGE!', `+${pts.toLocaleString()}`, 1.9, 'cyan');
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
      showDmdBanner(rules, '3-BALL MULTIBALL!', `JACKPOTS LIT +${mbPts.toLocaleString()}`, 3.2, 'cyan');
      addCallout('3-BALL MULTIBALL!', 'SHOOT RAMPS FOR JACKPOT!', '#2cf2ff');
      spawnMultiballFn();
      return 'multiball';
    }
    showDmdBanner(rules, `VAULT LOCK ${rules.lockedBalls}/3`, `+${pts.toLocaleString()}`, 2.1, 'gold');
    addCallout(`VAULT LOCK ${rules.lockedBalls}/3`, `+${pts.toLocaleString()}`, '#38f2ff');
    return 'lock';
  }
  rules.lockLit = true;
  const pts = awardPoints(rules, 15000, true);
  showDmdBanner(rules, 'LOCK LIT!', `FOUNDRY BONUS +${pts.toLocaleString()}`, 1.9, 'gold');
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
    rules.unbankedPot = 0;
    rules.comboCount = 0;
    rules.comboTimer = 0;
    showDmdBanner(rules, 'T I L T !', 'UNBANKED POT LOST', 3.0, 'orange');
    return 'tilted';
  }
  showDmdBanner(rules, 'DANGER! TILT', `WARNING ${rules.tiltWarnings}/${TILT_WARNING_LIMIT}`, 1.6, 'orange');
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

  // Forge Heat cools slowly when idle, keeping BANK vs SURGE tense
  if (rules.heat > 0.12 && !rules.multiballActive) {
    rules.heat = Math.max(0.12, rules.heat - HEAT_COOL_RATE * dt);
    rules.overdriveActive = rules.heat >= HEAT_OVERDRIVE_THRESHOLD;
  }

  const accel = -28 * rules.tiltSwing - 3.2 * rules.tiltSwingVel;
  rules.tiltSwingVel += accel * dt;
  rules.tiltSwing += rules.tiltSwingVel * dt;
  if (!state.tilted && rules.tiltLevel > 0) {
    rules.tiltLevel = Math.max(0, rules.tiltLevel - TILT_DECAY_RATE * dt);
  }
}
