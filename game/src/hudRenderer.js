// Compact Floating Glass Corner HUD Renderer (100% Full-Bleed 3D Stage — zero full-height
// sidebars! Upper corner cards stop at y=354 leaving lower 45% wide open for widebody cabinet
// & Tesla Arc Pylons; thin bottom micro-docks; diegetic in-world target badge; framed Debrief).

import {
  CAMERA_PRESETS,
  HEAT_OVERDRIVE_THRESHOLD,
  LIGHTING_MODES,
  LOGICAL_HEIGHT,
  LOGICAL_WIDTH,
  TILT_WARNING_LIMIT,
} from './config.js';
import { getHeatMultiplier, getMultiplier } from './rules.js';

const UI_FONT = '"Segoe UI", Arial, sans-serif';

function drawGlassCard(ctx, x, y, w, h, accentColor, alpha = 0.76) {
  ctx.save();
  ctx.fillStyle = `rgba(6, 10, 20, ${alpha})`;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 9);
  ctx.fill();
  ctx.lineWidth = 1.25;
  ctx.strokeStyle = `${accentColor}99`;
  ctx.stroke();

  ctx.fillStyle = accentColor;
  ctx.globalAlpha = 0.65;
  ctx.fillRect(x + 12, y + 1, w - 24, 1.8);
  ctx.restore();
}

function drawPillButton(ctx, id, x, y, w, h, label, primary, accent, hover, outButtons, fontSize = 9.5) {
  const hovered = hover.x >= x && hover.x <= x + w && hover.y >= y && hover.y <= y + h;
  outButtons.push({ id, x, y, w, h });
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 6);
  if (primary) {
    ctx.fillStyle = hovered ? '#fff4be' : accent;
    ctx.shadowColor = accent;
    ctx.shadowBlur = hovered ? 12 : 6;
  } else {
    ctx.fillStyle = hovered ? 'rgba(34, 52, 86, 0.92)' : 'rgba(10, 16, 30, 0.84)';
  }
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.lineWidth = 1.25;
  ctx.strokeStyle = primary ? '#ffffff' : hovered ? '#ffffff' : `${accent}aa`;
  ctx.stroke();

  ctx.font = `900 ${fontSize}px ${UI_FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = primary ? '#120a02' : '#eef5ff';
  ctx.fillText(label, x + w * 0.5, y + h * 0.5 + 0.5);
  ctx.restore();
}

function drawTopLeftCards(ctx, state, mode) {
  const x = 12;
  const w = 186;
  const rules = state.rules;
  const mult = getMultiplier(rules);

  // Card 1: Score + Clean Mode Pill (ZERO text overlap!) + Compact 3-Col Stat Row (y = 10..124)
  drawGlassCard(ctx, x, 10, w, 114, mode.hudAccent);
  ctx.save();
  ctx.font = `900 10.5px ${UI_FONT}`;
  ctx.textAlign = 'left';
  ctx.fillStyle = mode.hudAccent;
  ctx.fillText('HELIOS FOUNDRY', x + 9, 26);

  // Crisp bordered compact mode pill right-aligned (never collides with title!)
  const badge = mode.shortBadge || 'CLASSIC';
  const bW = 64;
  ctx.fillStyle = `${mode.hudAccent}24`;
  ctx.strokeStyle = `${mode.hudAccent}cc`;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(x + w - bW - 8, 16, bW, 15, 4);
  ctx.fill();
  ctx.stroke();
  ctx.font = `900 7.5px ${UI_FONT}`;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(badge, x + w - bW * 0.5 - 8, 26.2);

  const scoreStr = rules.score.toLocaleString('en-US');
  ctx.font = `900 ${scoreStr.length > 9 ? 21 : 25}px ${UI_FONT}`;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffffff';
  ctx.shadowColor = mode.hudAccent;
  ctx.shadowBlur = 10;
  ctx.fillText(scoreStr, x + 9, 56);
  ctx.shadowBlur = 0;

  ctx.font = `700 8.5px Consolas, "Courier New", monospace`;
  ctx.fillStyle = '#92acd2';
  ctx.fillText(`HI ${state.bestScore.toLocaleString('en-US')}`, x + 9, 72);

  const pillW = (w - 28) / 3;
  [
    ['BALL', `${state.ballNumber}/${state.ballsTotal}`, '#ffffff'],
    ['MULT', `${mult}X`, mode.hudAccent],
    ['COMBO', `x${Math.max(1, rules.comboCount || rules.maxCombo)}`, mode.hudSecondary],
  ].forEach(([k, v, col], i) => {
    const px = x + 10 + i * (pillW + 4);
    ctx.fillStyle = 'rgba(12, 20, 38, 0.85)';
    ctx.strokeStyle = 'rgba(120, 155, 210, 0.28)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(px, 81, pillW, 34, 5);
    ctx.fill();
    ctx.stroke();
    ctx.font = `800 7.5px ${UI_FONT}`;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#8fa9cf';
    ctx.fillText(k, px + pillW * 0.5, 92);
    ctx.font = `900 12.5px ${UI_FONT}`;
    ctx.fillStyle = col;
    ctx.fillText(v, px + pillW * 0.5, 108);
  });

  // Card 2: Compact Single-Line Missions + Vault Locks (y = 132..258)
  drawGlassCard(ctx, x, 132, w, 126, mode.hudSecondary);
  ctx.font = `900 9.5px ${UI_FONT}`;
  ctx.textAlign = 'left';
  ctx.fillStyle = mode.hudAccent;
  ctx.fillText('FOUNDRY MISSIONS', x + 10, 148);

  [
    ['TURBINE BUMPERS', rules.bumperMissionDone ? 'LIT' : `${rules.bumperHits}/${rules.bumperMissionTarget}`, '#ff4c40', rules.bumperMissionDone],
    ['DROP BANK', rules.dropBankClears > 0 ? `${rules.dropBankClears}X` : `${state.dropTargetsDown.filter(Boolean).length}/3`, '#ff8830', rules.dropBankClears > 0],
    ['SKY-RAMPS', `${rules.rampShots} SHOTS`, mode.hudSecondary, rules.rampShots >= 3],
    ['3-BALL VAULT', rules.multiballActive ? 'ACTIVE' : `${rules.lockedBalls}/3`, mode.hudAccent, rules.multiballActive],
  ].forEach(([name, val, col, done], i) => {
    const ry = 166 + i * 16.5;
    ctx.beginPath();
    ctx.arc(x + 15, ry - 3, 3.2, 0, Math.PI * 2);
    ctx.fillStyle = done ? '#36f49e' : col;
    ctx.fill();
    ctx.font = `800 8.8px ${UI_FONT}`;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#d8e6fb';
    ctx.fillText(name, x + 23, ry);
    ctx.textAlign = 'right';
    ctx.fillStyle = col;
    ctx.fillText(val, x + w - 10, ry);
  });

  // Compact Vault Locks Row L1 / L2 / L3
  ctx.font = `900 8.5px ${UI_FONT}`;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#92acd2';
  ctx.fillText('LOCKS', x + 10, 241);
  for (let i = 0; i < 3; i += 1) {
    const ox = x + 72 + i * 44;
    const oy = 238;
    const lit = rules.multiballActive || rules.lockedBalls > i;
    const orbCol = rules.multiballActive ? '#ff42dc' : '#2cf4ff';
    ctx.beginPath();
    ctx.arc(ox, oy, 10.5, 0, Math.PI * 2);
    ctx.fillStyle = lit ? orbCol : 'rgba(14, 24, 44, 0.9)';
    if (lit) {
      ctx.shadowColor = orbCol;
      ctx.shadowBlur = 9;
    }
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.lineWidth = 1.4;
    ctx.strokeStyle = lit ? '#ffffff' : '#3d5680';
    ctx.stroke();
    ctx.font = `900 8.5px ${UI_FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = lit ? '#061018' : '#8ea8cc';
    ctx.fillText(`L${i + 1}`, ox, oy + 0.5);
  }
  ctx.textBaseline = 'alphabetic';

  // Card 3: Compact 2x2 Keep-It-Alive Defense Grid (y = 266..350 — STOPS AT 55% HEIGHT!)
  drawGlassCard(ctx, x, 266, w, 84, mode.hudAccent);
  ctx.font = `900 9px ${UI_FONT}`;
  ctx.textAlign = 'left';
  ctx.fillStyle = mode.hudAccent;
  ctx.fillText('KEEP IT ALIVE', x + 10, 281);

  const saveOn = state.ballSaveTimer > 0 && !state.tilted;
  const postOn = state.centerPost && state.centerPost.active && !state.tilted;
  const cellW = (w - 24) * 0.5;
  [
    ['SAVE', saveOn ? `${Math.ceil(state.ballSaveTimer)}S` : 'OFF', saveOn ? '#2ef496' : '#586d8f'],
    ['POST [E]', postOn ? `${Math.ceil(state.centerPost.timer)}S` : 'RDY', postOn ? '#2cf4ff' : '#8ca6cc'],
    ['KICK', state.kickbackLit ? 'ARMED' : 'USED', state.kickbackLit ? '#2cf4ff' : '#586d8f'],
    ['TILT', `${rules.tiltWarnings}/${TILT_WARNING_LIMIT}`, state.tilted ? '#ff382c' : rules.tiltWarnings > 0 ? '#ff982c' : '#2ef496'],
  ].forEach(([lbl, st, col], idx) => {
    const colIdx = idx % 2;
    const rowIdx = Math.floor(idx / 2);
    const rx = x + 10 + colIdx * (cellW + 4);
    const ry = 289 + rowIdx * 27;
    ctx.fillStyle = 'rgba(12, 20, 38, 0.86)';
    ctx.strokeStyle = `${col}77`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(rx, ry, cellW, 22, 5);
    ctx.fill();
    ctx.stroke();
    ctx.font = `800 8px ${UI_FONT}`;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#c8daf6';
    ctx.fillText(lbl, rx + 6, ry + 14);
    ctx.textAlign = 'right';
    ctx.fillStyle = col;
    ctx.fillText(st, rx + cellW - 6, ry + 14);
  });
  ctx.restore();
}

function drawCompactHeatArc(ctx, cx, cy, r, heat) {
  ctx.save();
  ctx.lineWidth = 9.5;
  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(16, 26, 46, 0.92)';
  ctx.beginPath();
  ctx.arc(cx, cy, r, Math.PI, Math.PI * 2);
  ctx.stroke();

  const grad = ctx.createLinearGradient(cx - r, cy, cx + r, cy);
  grad.addColorStop(0, '#2be88a');
  grad.addColorStop(0.45, '#ffd84c');
  grad.addColorStop(0.76, '#ff7a22');
  grad.addColorStop(1, '#ff2620');

  const endAngle = Math.PI + Math.max(0.06, Math.min(1, heat)) * Math.PI;
  ctx.strokeStyle = grad;
  ctx.shadowColor = heat >= HEAT_OVERDRIVE_THRESHOLD ? '#ff4c18' : '#ffbd45';
  ctx.shadowBlur = 9;
  ctx.beginPath();
  ctx.arc(cx, cy, r, Math.PI, endAngle);
  ctx.stroke();
  ctx.shadowBlur = 0;

  // Outer-rim glowing pointer tick (never overlaps center digits!)
  ctx.beginPath();
  ctx.moveTo(cx + Math.cos(endAngle) * (r - 7), cy + Math.sin(endAngle) * (r - 7));
  ctx.lineTo(cx + Math.cos(endAngle) * (r + 7), cy + Math.sin(endAngle) * (r + 7));
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = '#ffffff';
  ctx.stroke();

  const hMult = getHeatMultiplier(heat);
  ctx.font = `900 18px ${UI_FONT}`;
  ctx.textAlign = 'center';
  ctx.fillStyle = heat >= HEAT_OVERDRIVE_THRESHOLD ? '#ff7c32' : '#ffe27c';
  ctx.fillText(`${hMult.toFixed(1)}X`, cx, cy - 8);
  ctx.font = `800 8.5px ${UI_FONT}`;
  ctx.fillStyle = '#b4c9e8';
  ctx.fillText(`HEAT ${Math.round(heat * 100)}%`, cx, cy + 7);
  ctx.restore();
}

function drawTopRightCards(ctx, state, mode, hover, outButtons) {
  const x = 826;
  const w = 186;
  const rules = state.rules;

  // Card 1: BANK vs SURGE Pot + Compact Heat Arc + Bank CTA (y = 10..176)
  drawGlassCard(ctx, x, 10, w, 166, mode.hudAccent);
  ctx.save();
  ctx.font = `900 10px ${UI_FONT}`;
  ctx.textAlign = 'left';
  ctx.fillStyle = mode.hudAccent;
  ctx.fillText('BANK vs SURGE', x + 10, 26);

  ctx.font = `800 8.5px ${UI_FONT}`;
  ctx.textAlign = 'right';
  ctx.fillStyle = rules.overdriveActive ? '#ff6a24' : '#2ef08e';
  ctx.fillText(rules.overdriveActive ? 'OVERDRIVE!' : 'SAFE HEAT', x + w - 10, 26);

  ctx.font = `800 8px ${UI_FONT}`;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#92acd2';
  ctx.fillText('UNBANKED FORGE POT', x + w * 0.5, 42);

  ctx.font = `900 20px ${UI_FONT}`;
  ctx.fillStyle = rules.unbankedPot > 0 ? '#ffe066' : '#6c82a6';
  ctx.fillText(`+${rules.unbankedPot.toLocaleString('en-US')}`, x + w * 0.5, 64);

  drawCompactHeatArc(ctx, x + w * 0.5, 118, 41, rules.heat);

  const canBank = rules.unbankedPot >= 5000 && !state.tilted;
  const payK = Math.round((rules.unbankedPot * getHeatMultiplier(rules.heat)) / 1000);
  drawPillButton(
    ctx,
    'bank_pot',
    x + 10,
    136,
    w - 20,
    28,
    canBank ? `BANK POT [B] · ${payK}K` : 'BUILD FORGE POT',
    canBank,
    mode.hudAccent,
    hover,
    outButtons,
    9.2
  );

  // Card 2: Lit Shots Payouts + H-E-L-I-O-S Lamp Bank (y = 184..350 — STOPS AT 55% HEIGHT!)
  drawGlassCard(ctx, x, 184, w, 166, mode.hudSecondary);
  ctx.font = `900 9.5px ${UI_FONT}`;
  ctx.textAlign = 'left';
  ctx.fillStyle = mode.hudSecondary;
  ctx.fillText('LIT SHOTS · PAYOUTS', x + 10, 200);

  const mult = getMultiplier(rules);
  [
    ['SPIRAL RAMP', `${Math.round(18 * mult)}K`, true, mode.hudSecondary],
    ['SKY-BRIDGE', `${Math.round(20 * mult)}K`, true, mode.hudAccent],
    ['VAULT BANK', rules.lockLit ? 'LOCK+BANK' : 'MYSTERY', rules.lockLit, '#2cf4ff'],
    ['JACKPOT', rules.multiballActive ? `${Math.round(rules.jackpotValue / 1000)}K!` : 'LOCK 3', rules.multiballActive, '#ff4ad8'],
  ].forEach(([name, pay, lit, col], i) => {
    const ry = 210 + i * 23;
    ctx.fillStyle = lit ? 'rgba(16, 26, 48, 0.88)' : 'rgba(10, 16, 30, 0.65)';
    ctx.strokeStyle = lit ? `${col}77` : 'rgba(65, 86, 120, 0.32)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(x + 10, ry, w - 20, 19, 4);
    ctx.fill();
    ctx.stroke();
    ctx.font = `800 8.5px ${UI_FONT}`;
    ctx.textAlign = 'left';
    ctx.fillStyle = lit ? '#edf4ff' : '#7b92b5';
    ctx.fillText(name, x + 16, ry + 12.5);
    ctx.textAlign = 'right';
    ctx.fillStyle = lit ? col : '#6980a3';
    ctx.fillText(pay, x + w - 16, ry + 12.5);
  });

  // H-E-L-I-O-S 6-letter solar rollover lamp strip
  const letters = ['H', 'E', 'L', 'I', 'O', 'S'];
  const bw = (w - 20 - 15) / 6;
  letters.forEach((ch, i) => {
    const lx = x + 10 + i * (bw + 3);
    const ly = 307;
    const lit = Boolean(state.rolloverLit[i]);
    ctx.fillStyle = lit ? mode.hudAccent : 'rgba(12, 20, 38, 0.9)';
    ctx.strokeStyle = lit ? '#ffffff' : 'rgba(100, 130, 175, 0.4)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(lx, ly, bw, 20, 4);
    ctx.fill();
    ctx.stroke();
    ctx.font = `900 10px ${UI_FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = lit ? '#140a02' : '#809ac2';
    ctx.fillText(ch, lx + bw * 0.5, ly + 10.5);
  });
  ctx.textBaseline = 'alphabetic';

  const preset = CAMERA_PRESETS[state.cameraIndex] ?? CAMERA_PRESETS[0];
  ctx.font = `800 8px ${UI_FONT}`;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#9db6db';
  ctx.fillText(`${preset.label}: ${preset.subtitle} · [C]`, x + w * 0.5, 342);
  ctx.restore();
}

function drawBottomMicroDocks(ctx, state, mode, hover, audioMuted, outButtons) {
  const y = 602;
  const h = 28;
  const postOn = state.centerPost && state.centerPost.active && !state.tilted;

  // Bottom-Left Micro-Dock: [NEW] [LAUNCH] [POST ON]
  drawPillButton(ctx, 'restart', 12, y, 52, h, 'NEW', false, '#ff7252', hover, outButtons, 9);
  drawPillButton(ctx, 'quick_launch', 68, y, 62, h, 'LAUNCH', false, mode.hudAccent, hover, outButtons, 9);
  drawPillButton(ctx, 'toggle_post', 134, y, 68, h, postOn ? 'POST ON' : 'POST [E]', postOn, '#2cf4ff', hover, outButtons, 8.8);

  // Bottom-Right Micro-Dock: [CAM] [SFX] [RULES]
  const preset = CAMERA_PRESETS[state.cameraIndex] ?? CAMERA_PRESETS[0];
  drawPillButton(ctx, 'cycle_camera', 822, y, 66, h, preset.label, false, mode.hudSecondary, hover, outButtons, 9);
  drawPillButton(ctx, 'toggle_mute', 892, y, 58, h, audioMuted ? 'MUTED' : 'SFX ON', false, mode.hudAccent, hover, outButtons, 8.8);
  drawPillButton(ctx, 'toggle_rules', 954, y, 58, h, 'RULES', false, '#9ab6e0', hover, outButtons, 8.8);
}

/**
 * Diegetic in-world floating target badge anchored cleanly in 3D space over active playfield targets
 * (replaces the old bottom apron banner so drain, flippers & apron stay 100% unobstructed!).
 */
function drawDiegeticBadge(ctx, state, projectPoint) {
  const cue = state.effects.diegeticCue;
  if (!cue || !cue.label || !projectPoint) return;
  const pt = projectPoint(cue.px, cue.py, cue.pz);
  if (!pt || !pt.visible) return;

  // Clamp cleanly inside central open 3D playfield band (never colliding with corner cards or backbox!)
  const cx = Math.max(290, Math.min(734, pt.x));
  const cy = Math.max(216, Math.min(430, pt.y));

  ctx.save();
  ctx.font = `900 10.5px ${UI_FONT}`;
  const tw = Math.max(138, ctx.measureText(cue.label).width + 30);
  ctx.fillStyle = 'rgba(6, 10, 22, 0.84)';
  ctx.strokeStyle = cue.color;
  ctx.lineWidth = 1.6;
  ctx.shadowColor = cue.color;
  ctx.shadowBlur = 11;
  ctx.beginPath();
  ctx.roundRect(cx - tw * 0.5, cy - 12, tw, 24, 12);
  ctx.fill();
  ctx.stroke();
  ctx.shadowBlur = 0;

  ctx.beginPath();
  ctx.arc(cx - tw * 0.5 + 11, cy, 3.6, 0, Math.PI * 2);
  ctx.fillStyle = cue.color;
  ctx.fill();

  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(cue.label, cx - tw * 0.5 + 20, cy + 0.5);
  ctx.restore();
}

function drawTitleModal(ctx, state, mode, hover, outButtons) {
  const w = 446;
  const h = 276;
  const x = (LOGICAL_WIDTH - w) * 0.5;
  const y = 218;
  drawGlassCard(ctx, x, y, w, h, mode.hudAccent, 0.86);

  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = `900 33px ${UI_FONT}`;
  ctx.fillStyle = '#ffe27c';
  ctx.shadowColor = mode.hudAccent;
  ctx.shadowBlur = 16;
  ctx.fillText('HELIOS FOUNDRY 3D', x + w * 0.5, y + 50);
  ctx.shadowBlur = 0;

  ctx.font = `800 11px ${UI_FONT}`;
  ctx.fillStyle = '#6cf8e6';
  ctx.fillText('FULL-BLEED WEBGL 3D · 480HZ CCD · BANK vs SURGE · MAG-POST', x + w * 0.5, y + 76);

  ctx.font = `700 12px ${UI_FONT}`;
  ctx.fillStyle = '#dce8fb';
  ctx.fillText('Push Heat past 70% for 4X OVERDRIVE or press [B] to BANK.', x + w * 0.5, y + 112);
  ctx.fillText('Raise the Cyan Heat Shield [E] · Lock 3 Balls for Multiball!', x + w * 0.5, y + 134);

  if (state.bestScore > 0) {
    ctx.font = `900 13.5px ${UI_FONT}`;
    ctx.fillStyle = '#ffd85c';
    ctx.fillText(`HIGH SCORE: ${state.bestScore.toLocaleString('en-US')}`, x + w * 0.5, y + 166);
  }

  drawPillButton(ctx, 'start_game', x + 78, y + 186, 290, 44, 'LAUNCH 3D PINBALL (SPACE)', true, mode.hudAccent, hover, outButtons, 13.5);
  ctx.font = `700 9.5px ${UI_FONT}`;
  ctx.fillStyle = '#9ab2d6';
  ctx.fillText('Z / Left & / / Right Flippers · Space Plunge · E Post · B Bank · C Cam', x + w * 0.5, y + 252);
  ctx.restore();
}

function drawRulesModal(ctx, mode, hover, outButtons) {
  const w = 460;
  const h = 304;
  const x = (LOGICAL_WIDTH - w) * 0.5;
  const y = 210;
  drawGlassCard(ctx, x, y, w, h, mode.hudSecondary, 0.90);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = `900 22px ${UI_FONT}`;
  ctx.fillStyle = '#ffe27c';
  ctx.fillText('FOUNDRY RULES & CONTROLS', x + w * 0.5, y + 36);

  const lines = [
    'Z / Left & / / Right : Flippers & Shift H-E-L Rollovers',
    'SPACE / S : Pull & Release 3D Brass Spring Plunger',
    'B : BANK Unbanked Forge Pot into Vault (1.5X - 4.0X Heat)',
    'E : Raise Cyan Heat Shield Center Post (Blocks Center Drain)',
    'C : Cycle 3D Camera (CAM 3D / CAM 3/4 / CAM HERO)',
    'SHIFT / W : Nudge Table (3 Warnings = Tilt, Pot Lost)',
    'LOCK 3 BALLS in Reactor Vault -> 3-BALL MULTIBALL & JACKPOT!',
  ];
  ctx.textAlign = 'left';
  ctx.font = `700 11.5px ${UI_FONT}`;
  lines.forEach((ln, i) => {
    ctx.fillStyle = i >= 2 && i <= 3 ? '#ffe078' : '#d6e4fa';
    ctx.fillText(ln, x + 26, y + 72 + i * 24);
  });
  drawPillButton(ctx, 'toggle_rules', x + 135, y + h - 50, 190, 34, 'CLOSE RULES (H)', true, mode.hudSecondary, hover, outButtons, 11.5);
  ctx.restore();
}

function drawPauseModal(ctx, mode, hover, outButtons) {
  const w = 328;
  const h = 230;
  const x = (LOGICAL_WIDTH - w) * 0.5;
  const y = 224;
  drawGlassCard(ctx, x, y, w, h, mode.hudAccent, 0.88);
  ctx.save();
  ctx.font = `900 26px ${UI_FONT}`;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe078';
  ctx.fillText('PAUSED', x + w * 0.5, y + 48);
  drawPillButton(ctx, 'resume_game', x + 44, y + 76, 240, 38, 'RESUME PLAY', true, mode.hudAccent, hover, outButtons, 12.5);
  drawPillButton(ctx, 'cycle_camera', x + 44, y + 124, 240, 34, 'SWITCH 3D CAMERA (C)', false, mode.hudSecondary, hover, outButtons, 11.5);
  drawPillButton(ctx, 'restart', x + 44, y + 168, 240, 34, 'NEW GAME (R)', false, '#ff6d4c', hover, outButtons, 11.5);
  ctx.restore();
}

/**
 * Framed Luxury Match Debrief strictly positioned inside the playfield corridor (y=204..592)
 * with ZERO dark backdrop curtain — keeping the ENTIRE illuminated 3D Backbox, Solar Gyro Crown
 * Topper, blazing Final-Score DMD, Shoulder Sconces & widebody golden rails 100% VISIBLE!
 */
function drawMatchDebriefModal(ctx, state, mode, hover, outButtons) {
  const rules = state.rules;
  const w = 556;
  const h = 386;
  const x = (LOGICAL_WIDTH - w) * 0.5;
  const y = 206;

  ctx.save();
  drawGlassCard(ctx, x, y, w, h, mode.hudAccent, 0.88);

  ctx.textAlign = 'center';
  ctx.font = `900 28px ${UI_FONT}`;
  ctx.fillStyle = '#ffe27c';
  ctx.shadowColor = mode.hudAccent;
  ctx.shadowBlur = 12;
  ctx.fillText('MATCH DEBRIEF', x + w * 0.5, y + 36);
  ctx.shadowBlur = 0;

  if (state.isNewBest) {
    ctx.fillStyle = mode.hudAccent;
    ctx.beginPath();
    ctx.roundRect(x + w * 0.5 - 94, y + 44, 188, 20, 5);
    ctx.fill();
    ctx.font = `900 10.5px ${UI_FONT}`;
    ctx.fillStyle = '#180e02';
    ctx.fillText('NEW FOUNDRY RECORD!', x + w * 0.5, y + 57.5);
  }

  ctx.fillStyle = 'rgba(8, 14, 28, 0.94)';
  ctx.strokeStyle = mode.hudAccent;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.roundRect(x + 20, y + 72, w - 40, 62, 8);
  ctx.fill();
  ctx.stroke();

  ctx.font = `800 9.5px ${UI_FONT}`;
  ctx.fillStyle = '#9cb4d9';
  ctx.fillText('FINAL SCORE', x + w * 0.5, y + 88);

  ctx.font = `900 36px ${UI_FONT}`;
  ctx.fillStyle = '#fff2aa';
  ctx.fillText(rules.score.toLocaleString('en-US'), x + w * 0.5, y + 122);

  const bodyY = y + 144;
  const leftW = 264;
  const rightX = x + 20 + leftW + 12;
  const rightW = w - 40 - leftW - 12;

  ctx.fillStyle = 'rgba(10, 16, 32, 0.90)';
  ctx.strokeStyle = '#2d4470';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(x + 20, bodyY, leftW, 174, 8);
  ctx.fill();
  ctx.stroke();

  ctx.font = `900 10.5px ${UI_FONT}`;
  ctx.textAlign = 'left';
  ctx.fillStyle = mode.hudAccent;
  ctx.fillText('BONUS BREAKDOWN', x + 32, bodyY + 19);

  [
    ['TURBINE HITS', `${rules.bumperHits}`, '#ff5c44'],
    ['SKY-RAMP SHOTS', `${rules.rampShots}`, '#2af0d4'],
    ['VAULT BANKS', `${rules.vaultBanks} (${Math.round(rules.totalBanked / 1000)}K)`, '#ffe066'],
    ['JACKPOTS SCORED', `${rules.jackpotsScored}`, '#ff5ce0'],
    ['MAX COMBO & MULT', `x${Math.max(1, rules.maxCombo)} · ${getMultiplier(rules)}X`, '#3cf4ff'],
    ['PEAK FORGE HEAT', `${Math.round(rules.peakHeat * 100)}%`, '#ff8432'],
  ].forEach(([label, val, col], i) => {
    const ry = bodyY + 38 + i * 22.5;
    ctx.font = `700 9.8px ${UI_FONT}`;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#b4c9e8';
    ctx.fillText(label, x + 32, ry + 6);
    ctx.font = `900 11.5px ${UI_FONT}`;
    ctx.textAlign = 'right';
    ctx.fillStyle = col;
    ctx.fillText(val, x + 20 + leftW - 12, ry + 6);
  });

  ctx.fillStyle = 'rgba(10, 16, 32, 0.90)';
  ctx.strokeStyle = '#2d4470';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(rightX, bodyY, rightW, 174, 8);
  ctx.fill();
  ctx.stroke();

  ctx.font = `900 10.5px ${UI_FONT}`;
  ctx.textAlign = 'left';
  ctx.fillStyle = mode.hudSecondary;
  ctx.fillText('HALL OF FAME', rightX + 12, bodyY + 19);

  const merged = [
    ...state.hallOfFame.map((e) => ({ ...e, isCurrent: false })),
    { tag: 'YOU', score: rules.score, mode: `${getMultiplier(rules)}X`, isCurrent: true },
  ]
    .sort((a, b) => b.score - a.score)
    .slice(0, 4);

  const medals = ['#ffd65c', '#dce6f5', '#e09152', '#7a94bd'];
  merged.forEach((row, i) => {
    const ry = bodyY + 32 + i * 33;
    ctx.fillStyle = row.isCurrent ? 'rgba(255, 198, 72, 0.22)' : 'rgba(18, 28, 50, 0.72)';
    ctx.strokeStyle = row.isCurrent ? mode.hudAccent : 'rgba(80, 110, 155, 0.28)';
    ctx.lineWidth = row.isCurrent ? 1.5 : 1;
    ctx.beginPath();
    ctx.roundRect(rightX + 10, ry, rightW - 20, 27, 6);
    ctx.fill();
    ctx.stroke();

    ctx.font = `900 11.5px ${UI_FONT}`;
    ctx.textAlign = 'left';
    ctx.fillStyle = medals[i];
    ctx.fillText(`#${i + 1} ${row.tag}`, rightX + 18, ry + 17);
    ctx.textAlign = 'right';
    ctx.fillStyle = row.isCurrent ? '#ffffff' : '#d2e2fa';
    ctx.fillText(row.score.toLocaleString('en-US'), rightX + rightW - 16, ry + 17);
  });

  const btnY = y + h - 52;
  drawPillButton(ctx, 'restart', x + 20, btnY, 252, 36, 'PLAY AGAIN (SPACE)', true, mode.hudAccent, hover, outButtons, 12.5);
  drawPillButton(ctx, 'cycle_camera', x + w - 272, btnY, 252, 36, 'SWITCH 3D CAMERA (C)', false, mode.hudSecondary, hover, outButtons, 11.5);
  ctx.restore();
}

export function createHudRenderer(hudCanvas) {
  const ctx = hudCanvas.getContext('2d');
  let pixelW = 0;
  let pixelH = 0;

  function draw(state, screen, options = {}) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cssW = Math.max(1, hudCanvas.clientWidth || LOGICAL_WIDTH);
    const cssH = Math.max(1, hudCanvas.clientHeight || LOGICAL_HEIGHT);
    const nextW = Math.round(cssW * dpr);
    const nextH = Math.round(cssH * dpr);
    if (nextW !== pixelW || nextH !== pixelH) {
      pixelW = nextW;
      pixelH = nextH;
      hudCanvas.width = nextW;
      hudCanvas.height = nextH;
    }

    ctx.setTransform((cssW / LOGICAL_WIDTH) * dpr, 0, 0, (cssH / LOGICAL_HEIGHT) * dpr, 0, 0);
    ctx.clearRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

    const mode = LIGHTING_MODES[state.lightingMode] ?? LIGHTING_MODES.classic;
    const hover = options.hover ?? { x: -1, y: -1 };
    const buttons = [];

    drawTopLeftCards(ctx, state, mode);
    drawTopRightCards(ctx, state, mode, hover, buttons);
    drawBottomMicroDocks(ctx, state, mode, hover, Boolean(options.audioMuted), buttons);

    if (screen === 'play' && !options.showRules) {
      drawDiegeticBadge(ctx, state, options.projectPoint);
    }

    if (options.showRules) drawRulesModal(ctx, mode, hover, buttons);
    else if (screen === 'title') drawTitleModal(ctx, state, mode, hover, buttons);
    else if (screen === 'paused') drawPauseModal(ctx, mode, hover, buttons);
    else if (screen === 'gameover') drawMatchDebriefModal(ctx, state, mode, hover, buttons);

    return buttons;
  }

  return { draw };
}
