// Mission engine, BANK vs SURGE Risk-Reward Forge Pot & Heat Gauge (Overdrive),
// 3-Ball Multiball & Jackpots, per-mechanic Score Ledger, Mastery Rank & Foundry Workshop.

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
    scoreByMechanic: { ramps: 0, vault: 0, bumpers: 0, banks: 0, targets: 0, jackpots: 0 },
    unbankedPot: 0,
    totalBanked: 0,
    vaultBanks: 0,
    heat: 0.14,
    peakHeat: 0.14,
    overdriveActive: false,
    overdriveTriggers: 0,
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
    bossShieldsBroken: 0,
    bossKills: 0,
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

export function computeMasteryRank(score) {
  if (score >= 2500000) return { grade: 'S', title: 'GRAND ARTIFICER', color: '#ffe066' };
  if (score >= 1400000) return { grade: 'A', title: 'SOLAR FORGEMASTER', color: '#2af0d4' };
  if (score >= 650000) return { grade: 'B', title: 'CRUCIBLE SMITH', color: '#ff8a34' };
  return { grade: 'C', title: 'FOUNDRY APPRENTICE', color: '#9eb8de' };
}

export function computeRunIngots(rules) {
  return Math.max(2, Math.floor(rules.score / 250000) + rules.vaultBanks + rules.jackpotsScored * 2 + (rules.bossKills || 0) * 3);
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
    rules.overdriveTriggers += 1;
    showDmdBanner(rules, 'OVERDRIVE 4X!', 'PRESS B OR VAULT TO BANK', 2.4, 'orange');
    return true;
  }
  return false;
}

export function bankForgePot(rules, addCallout, payoutBoost = 1.0) {
  if (rules.unbankedPot < 5000) return 0;
  const hMult = getHeatMultiplier(rules.heat);
  const payout = Math.round(rules.unbankedPot * hMult * payoutBoost);
  rules.score += payout;
  rules.scoreByMechanic.banks += payout;
  rules.totalBanked += payout;
  rules.vaultBanks += 1;
  rules.unbankedPot = 0;
  rules.heat = Math.max(0.10, rules.heat * 0.42);
  rules.overdriveActive = rules.heat >= HEAT_OVERDRIVE_THRESHOLD;
  showDmdBanner(rules, 'CRUCIBLE BANKED!', `+${payout.toLocaleString()} (${hMult.toFixed(1)}X)`, 2.2, 'gold');
  if (addCallout) addCallout('CRUCIBLE BANKED!', `+${payout.toLocaleString()}`, '#ffe066');
  return payout;
}

export function awardPoints(rules, basePoints, useMultiplier = true, bucket = 'targets') {
  const mult = useMultiplier ? getMultiplier(rules) : 1;
  const odBoost = rules.overdriveActive ? 1.5 : 1.0;
  const total = Math.round(basePoints * mult * odBoost);
  rules.score += total;
  if (rules.scoreByMechanic[bucket] !== undefined) rules.scoreByMechanic[bucket] += total;
  return total;
}

export function advanceMultiplier(rules) {
  if (rules.multiplierIndex < MULTIPLIER_STEPS.length - 1) {
    rules.multiplierIndex += 1;
    const next = getMultiplier(rules);
    showDmdBanner(rules, `BONUS ${next}X!`, 'FOUNDRY MULTIPLIER UP', 1.8, 'gold');
    return next;
  }
  const bonus = awardPoints(rules, 30000, false, 'targets');
  showDmdBanner(rules, 'MAX 8X BONUS', `+${bonus.toLocaleString()}`, 1.7, 'gold');
  return getMultiplier(rules);
}

export function registerCombo(rules, label) {
  rules.comboCount = rules.comboTimer > 0 ? rules.comboCount + 1 : 1;
  rules.comboTimer = COMBO_WINDOW;
  if (rules.comboCount > rules.maxCombo) rules.maxCombo = rules.comboCount;
  if (rules.comboCount >= 2) {
    const bonus = awardPoints(rules, 7500 * rules.comboCount, true, 'ramps');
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
  const pts = awardPoints(rules, base, true, 'bumpers');
  const triggeredOD = addForgeHeatAndPot(rules, base * 0.75, 0.055);
  if (triggeredOD) addCallout('OVERDRIVE IGNITED!', 'HEAT 4.0X RISK SURGE', '#ff7b2e');

  if (!rules.bumperMissionDone && rules.bumperHits >= rules.bumperMissionTarget) {
    rules.bumperMissionDone = true;
    rules.lockLit = true;
    const bonus = awardPoints(rules, 28000, true, 'bumpers');
    showDmdBanner(rules, 'ASTROLABE LIT!', `VAULT LOCK +${bonus.toLocaleString()}`, 2.2, 'gold');
    addCallout('ASTROLABE LIT!', `+${bonus.toLocaleString()}`, '#ffe066');
  } else if (rules.bumperHits % 10 === 0) {
    const frenzy = awardPoints(rules, 24000, true, 'bumpers');
    showDmdBanner(rules, 'TESLA FRENZY!', `+${frenzy.toLocaleString()}`, 1.9, 'orange');
    addCallout('TESLA FRENZY!', `+${frenzy.toLocaleString()}`, '#ff9438');
  }
  return pts;
}

export function handleRampScore(state, ramp, addCallout) {
  const rules = state.rules;
  const boost = state.workshopMods ? state.workshopMods.payoutBoost : 1.0;
  rules.rampShots += 1;
  rules.jackpotValue = Math.min(600000, rules.jackpotValue + 20000);
  addForgeHeatAndPot(rules, 22000, 0.14);

  if (rules.multiballActive && rules.superJackpotReady) {
    rules.jackpotsScored += 1;
    rules.superJackpotReady = false;
    rules.multiballJackpotReady = true;
    const pts = awardPoints(rules, Math.round(SCORES.superJackpotBase * boost), true, 'jackpots');
    showDmdBanner(rules, 'SUPER JACKPOT!', `+${pts.toLocaleString()}`, 2.8, 'cyan');
    addCallout('SUPER JACKPOT!', `+${pts.toLocaleString()}`, '#38f4ff');
    return 'super_jackpot';
  }
  if (rules.multiballActive && rules.multiballJackpotReady) {
    rules.jackpotsScored += 1;
    rules.superJackpotReady = true;
    const pts = awardPoints(rules, Math.round(rules.jackpotValue * boost), true, 'jackpots');
    showDmdBanner(rules, 'JACKPOT!', `+${pts.toLocaleString()}`, 2.4, 'cyan');
    addCallout('JACKPOT!', `+${pts.toLocaleString()}`, '#ff66e0');
    return 'jackpot';
  }

  const pts = awardPoints(rules, Math.round((SCORES.rampBase + rules.rampShots * 3000) * boost), true, 'ramps');
  registerCombo(rules, 'SKY-RAMP COMBO');
  addCallout(ramp.name, `+${pts.toLocaleString()}`, '#ffd65c');
  if (rules.rampShots === 3) {
    rules.lockLit = true;
    showDmdBanner(rules, 'SKY-RAMP MASTER!', 'VAULT LOCK READY', 2.1, 'cyan');
  }
  return 'ramp';
}

export function handleBossShieldBreak(state, shieldIdx, addCallout) {
  const rules = state.rules;
  const boss = state.boss;
  if (!boss || !boss.shields[shieldIdx]) return 0;
  boss.shields[shieldIdx] = false;
  boss.hp = boss.shields.filter(Boolean).length;
  boss.hitFlash = 1.0;
  rules.bossShieldsBroken += 1;
  const pts = awardPoints(rules, SCORES.bossShield, true, 'vault');
  addForgeHeatAndPot(rules, 24000, 0.12);
  const rem = boss.hp;
  if (rem === 0) {
    showDmdBanner(rules, 'SHIELDS DOWN!', 'STRIKE TITAN CORE!', 2.4, 'orange');
    if (addCallout) addCallout('ALL SHIELDS SHATTERED!', 'STRIKE TITAN CORE FOR +250K!', '#ff8a28');
  } else {
    showDmdBanner(rules, `SHIELD BROKEN! ${rem}/5`, `+${pts.toLocaleString()}`, 2.0, 'gold');
    if (addCallout) addCallout('CRIT HIT · SHIELD BROKEN!', `TITAN HP ${rem}/5 · +${pts.toLocaleString()}`, '#ffe066');
  }
  return pts;
}

export function handleBossCoreStrike(state, addCallout) {
  const rules = state.rules;
  const boss = state.boss;
  if (!boss) return { killed: false, pts: 0 };
  boss.hitFlash = 1.0;
  const rem = boss.shields.filter(Boolean).length;
  if (rem <= 1) {
    boss.shields.fill(false);
    boss.hp = 0;
    boss.kills += 1;
    boss.respawnTimer = 8.5;
    rules.bossKills += 1;
    rules.jackpotsScored += 1;
    rules.lockLit = true;
    const pts = awardPoints(rules, SCORES.bossKillJackpot, true, 'jackpots');
    addForgeHeatAndPot(rules, 60000, 0.22);
    showDmdBanner(rules, 'TITAN DEFEATED!', `BOSS JACKPOT +${pts.toLocaleString()}`, 3.0, 'cyan');
    if (addCallout) addCallout('SOLAR TITAN DEFEATED!', `BOSS KILL JACKPOT +${pts.toLocaleString()}`, '#38f6ff');
    return { killed: true, pts };
  }
  const pts = awardPoints(rules, SCORES.bossCoreHit, true, 'vault');
  addForgeHeatAndPot(rules, 18000, 0.10);
  showDmdBanner(rules, 'TITAN CORE HIT!', `+${pts.toLocaleString()}`, 1.9, 'orange');
  if (addCallout) addCallout('TITAN REACTOR HIT!', `+${pts.toLocaleString()}`, '#ff9438');
  return { killed: false, pts };
}

export function handleVaultCaptureRules(state, spawnMultiballFn, addCallout) {
  const rules = state.rules;
  const boost = state.workshopMods ? state.workshopMods.payoutBoost : 1.0;
  if (rules.unbankedPot >= 10000) bankForgePot(rules, addCallout, boost);

  if (rules.multiballActive) {
    const pts = awardPoints(rules, 40000, true, 'vault');
    showDmdBanner(rules, 'CRUCIBLE SURGE!', `+${pts.toLocaleString()}`, 1.9, 'cyan');
    return 'surge';
  }
  if (rules.lockLit) {
    rules.lockedBalls += 1;
    const pts = awardPoints(rules, SCORES.lockVault, true, 'vault');
    if (rules.lockedBalls >= 3) {
      rules.lockedBalls = 0;
      rules.lockLit = false;
      rules.multiballActive = true;
      rules.multiballJackpotReady = true;
      rules.superJackpotReady = true;
      state.ballSaveTimer = Math.max(state.ballSaveTimer, MULTIBALL_SAVE_DURATION);
      const mbPts = awardPoints(rules, SCORES.multiballStart, true, 'vault');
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
  const pts = awardPoints(rules, 15000, true, 'vault');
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

  const coolScale = state.workshopMods ? state.workshopMods.coolScale : 1.0;
  if (rules.heat > 0.12 && !rules.multiballActive) {
    rules.heat = Math.max(0.12, rules.heat - HEAT_COOL_RATE * coolScale * dt);
    rules.overdriveActive = rules.heat >= HEAT_OVERDRIVE_THRESHOLD;
  }

  const accel = -28 * rules.tiltSwing - 3.2 * rules.tiltSwingVel;
  rules.tiltSwingVel += accel * dt;
  rules.tiltSwing += rules.tiltSwingVel * dt;
  if (!state.tilted && rules.tiltLevel > 0) {
    rules.tiltLevel = Math.max(0, rules.tiltLevel - TILT_DECAY_RATE * dt);
  }
}
