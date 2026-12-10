// Sleek 3-Column Transparent Arcade HUD Renderer (182px left/right wings -> 64.6% open 3D stage):
// Zero text overflow, outer-rim Heat Gauge pointer (never crosses 2.5X digits), bottom slim
// non-blocking callout ribbon (100% unobstructed flippers & drain), and luxury Match Debrief.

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

function drawGlassPanel(ctx, x, y, w, h, accentColor) {
  ctx.save();
  const grad = ctx.createLinearGradient(x, y, x, y + h);
  grad.addColorStop(0, 'rgba(7, 11, 22, 0.80)');
  grad.addColorStop(0.55, 'rgba(5, 9, 18, 0.74)');
  grad.addColorStop(1, 'rgba(4, 7, 15, 0.82)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 11);
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = `${accentColor}aa`;
  ctx.stroke();

  ctx.fillStyle = accentColor;
  ctx.globalAlpha = 0.65;
  ctx.fillRect(x + 14, y + 1, w - 28, 2);
  ctx.restore();
}

function drawSegmentedBar(ctx, x, y, w, h, ratio, color) {
  const segs = 10;
  const gap = 2.2;
  const sw = (w - gap * (segs - 1)) / segs;
  const lit = Math.round(Math.max(0, Math.min(1, ratio)) * segs);
  for (let i = 0; i < segs; i += 1) {
    ctx.fillStyle = i < lit ? color : 'rgba(20, 32, 56, 0.78)';
    ctx.beginPath();
    ctx.roundRect(x + i * (sw + gap), y, sw, h, 1.8);
    ctx.fill();
  }
}

function drawButton(ctx, id, x, y, w, h, label, primary, accent, hover, outButtons, fontSize = 10.5) {
  const hovered = hover.x >= x && hover.x <= x + w && hover.y >= y && hover.y <= y + h;
  outButtons.push({ id, x, y, w, h });
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 6);
  if (primary) {
    ctx.fillStyle = hovered ? '#fff1b5' : accent;
    ctx.shadowColor = accent;
    ctx.shadowBlur = hovered ? 14 : 7;
  } else {
    ctx.fillStyle = hovered ? 'rgba(42, 62, 102, 0.92)' : 'rgba(18, 28, 48, 0.86)';
  }
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.lineWidth = 1.4;
  ctx.strokeStyle = primary ? '#ffffff' : hovered ? '#ffffff' : `${accent}bb`;
  ctx.stroke();

  ctx.font = `900 ${fontSize}px ${UI_FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = primary ? '#140c02' : '#eef5ff';
  ctx.fillText(label, x + w * 0.5, y + h * 0.5 + 0.5);
  ctx.restore();
}

function drawLeftTelemetry(ctx, state, mode) {
  const x = 10;
  const y = 10;
  const w = 182;
  const h = 620;
  const rules = state.rules;
  const mult = getMultiplier(rules);

  drawGlassPanel(ctx, x, y, w, h, mode.hudAccent);
  ctx.save();

  ctx.font = `900 13px ${UI_FONT}`;
  ctx.textAlign = 'left';
  ctx.fillStyle = mode.hudAccent;
  ctx.fillText('HELIOS FOUNDRY 3D', x + 11, y + 24);

  ctx.fillStyle = `${mode.hudAccent}26`;
  ctx.strokeStyle = mode.hudAccent;
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.roundRect(x + 11, y + 33, w - 22, 19, 4);
  ctx.fill();
  ctx.stroke();
  ctx.font = `800 9px ${UI_FONT}`;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(mode.label, x + w * 0.5, y + 46);

  ctx.font = `800 9px ${UI_FONT}`;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#8fa9d0';
  ctx.fillText('SCORE', x + 11, y + 71);
  ctx.textAlign = 'right';
  ctx.fillText(`HI ${state.bestScore.toLocaleString('en-US')}`, x + w - 11, y + 71);

  const scoreStr = rules.score.toLocaleString('en-US');
  ctx.font = `900 ${scoreStr.length > 9 ? 21 : 25}px ${UI_FONT}`;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffffff';
  ctx.shadowColor = mode.hudAccent;
  ctx.shadowBlur = 10;
  ctx.fillText(scoreStr, x + 11, y + 99);
  ctx.shadowBlur = 0;

  // BALL | MULT | COMBO
  const pillY = y + 112;
  const pillW = (w - 30) / 3;
  [
    ['BALL', `${state.ballNumber}/${state.ballsTotal}`, '#ffffff'],
    ['MULT', `${mult}X`, mode.hudAccent],
    ['COMBO', `x${Math.max(1, rules.comboCount || rules.maxCombo)}`, mode.hudSecondary],
  ].forEach(([k, v, col], i) => {
    const px = x + 11 + i * (pillW + 4);
    ctx.fillStyle = 'rgba(12, 20, 38, 0.85)';
    ctx.strokeStyle = 'rgba(120, 150, 200, 0.28)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(px, pillY, pillW, 38, 6);
    ctx.fill();
    ctx.stroke();
    ctx.font = `800 8px ${UI_FONT}`;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#8ba5cb';
    ctx.fillText(k, px + pillW * 0.5, pillY + 13);
    ctx.font = `900 13.5px ${UI_FONT}`;
    ctx.fillStyle = col;
    ctx.fillText(v, px + pillW * 0.5, pillY + 30);
  });

  // Foundry Missions
  const misTop = y + 172;
  ctx.font = `900 10px ${UI_FONT}`;
  ctx.textAlign = 'left';
  ctx.fillStyle = mode.hudAccent;
  ctx.fillText('FOUNDRY MISSIONS', x + 11, misTop);

  [
    ['SOLAR BUMPERS', Math.min(1, rules.bumperHits / rules.bumperMissionTarget), rules.bumperMissionDone ? 'LIT' : `${rules.bumperHits}/${rules.bumperMissionTarget}`, '#ff4d42'],
    ['DROP BANK', rules.dropBankClears > 0 ? 1 : state.dropTargetsDown.filter(Boolean).length / 3, rules.dropBankClears > 0 ? `${rules.dropBankClears}X` : `${state.dropTargetsDown.filter(Boolean).length}/3`, '#ff8832'],
    ['SKY-RAMPS', Math.min(1, rules.rampShots / 3), `${rules.rampShots} SHOTS`, mode.hudSecondary],
    ['MULTIBALL', rules.multiballActive ? 1 : rules.lockedBalls / 3, rules.multiballActive ? 'ACTIVE' : `${rules.lockedBalls}/3`, mode.hudAccent],
  ].forEach(([name, ratio, val, col], i) => {
    const ry = misTop + 17 + i * 44;
    ctx.font = `800 9.5px ${UI_FONT}`;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#d8e6fa';
    ctx.fillText(name, x + 11, ry + 6);
    ctx.textAlign = 'right';
    ctx.fillStyle = col;
    ctx.fillText(val, x + w - 11, ry + 6);
    drawSegmentedBar(ctx, x + 11, ry + 13, w - 22, 9, ratio, col);
  });

  // Vault Locks L1 / L2 / L3
  const lockTop = y + 370;
  ctx.font = `900 10px ${UI_FONT}`;
  ctx.textAlign = 'left';
  ctx.fillStyle = mode.hudSecondary;
  ctx.fillText('VAULT LOCKS', x + 11, lockTop);

  for (let i = 0; i < 3; i += 1) {
    const ox = x + 36 + i * 55;
    const oy = lockTop + 28;
    const lit = rules.multiballActive || rules.lockedBalls > i;
    const orbCol = rules.multiballActive ? '#ff4ad8' : '#2cf2ff';
    ctx.beginPath();
    ctx.arc(ox, oy, 14, 0, Math.PI * 2);
    ctx.fillStyle = lit ? orbCol : 'rgba(14, 24, 44, 0.9)';
    if (lit) {
      ctx.shadowColor = orbCol;
      ctx.shadowBlur = 11;
    }
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = lit ? '#ffffff' : '#3d547c';
    ctx.stroke();

    ctx.font = `900 10px ${UI_FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = lit ? '#08111c' : '#8ea7cc';
    ctx.fillText(`L${i + 1}`, ox, oy + 0.5);
  }
  ctx.textBaseline = 'alphabetic';

  // Keep-It-Alive Defense Strip
  const kiaTop = y + 448;
  ctx.font = `900 10px ${UI_FONT}`;
  ctx.textAlign = 'left';
  ctx.fillStyle = mode.hudAccent;
  ctx.fillText('KEEP-IT-ALIVE', x + 11, kiaTop);

  const saveOn = state.ballSaveTimer > 0 && !state.tilted;
  [
    ['BALL SAVE', saveOn ? `${Math.ceil(state.ballSaveTimer)}S LIT` : 'OFF', saveOn ? '#2ee68a' : '#586d8f'],
    ['KICKBACK', state.kickbackLit ? 'ARMED' : 'USED', state.kickbackLit ? '#2cf2ff' : '#586d8f'],
    ['TILT BOB', `${rules.tiltWarnings}/${TILT_WARNING_LIMIT}`, state.tilted ? '#ff3c2e' : rules.tiltWarnings > 0 ? '#ff9d2e' : '#2ee68a'],
  ].forEach(([label, status, col], i) => {
    const ry = kiaTop + 15 + i * 34;
    ctx.fillStyle = 'rgba(12, 20, 38, 0.85)';
    ctx.strokeStyle = `${col}66`;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.roundRect(x + 11, ry, w - 22, 26, 6);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(x + 23, ry + 13, 4.2, 0, Math.PI * 2);
    ctx.fillStyle = col;
    ctx.fill();

    ctx.font = `800 9.5px ${UI_FONT}`;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#d2e2fa';
    ctx.fillText(label, x + 33, ry + 16.5);

    ctx.textAlign = 'right';
    ctx.fillStyle = col;
    ctx.fillText(status, x + w - 18, ry + 16.5);
  });

  ctx.font = `700 8.8px ${UI_FONT}`;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#8fa8cf';
  ctx.fillText('Z / Flip · SPACE Plunge · SHIFT Nudge', x + w * 0.5, y + h - 14);
  ctx.restore();
}

function drawHeatRiskArcGauge(ctx, cx, cy, r, heat, mode) {
  ctx.save();
  // Semicircular dark track
  ctx.lineWidth = 12;
  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(18, 28, 48, 0.92)';
  ctx.beginPath();
  ctx.arc(cx, cy, r, Math.PI, Math.PI * 2);
  ctx.stroke();

  // Risk-Reward arc gradient (Emerald -> Gold -> Orange -> Lava Red)
  const grad = ctx.createLinearGradient(cx - r, cy, cx + r, cy);
  grad.addColorStop(0, '#2be88a');
  grad.addColorStop(0.45, '#ffd84c');
  grad.addColorStop(0.75, '#ff7a22');
  grad.addColorStop(1, '#ff2c24');

  const endAngle = Math.PI + Math.max(0.06, Math.min(1, heat)) * Math.PI;
  ctx.strokeStyle = grad;
  ctx.shadowColor = heat >= HEAT_OVERDRIVE_THRESHOLD ? '#ff541e' : '#ffbd45';
  ctx.shadowBlur = 10;
  ctx.beginPath();
  ctx.arc(cx, cy, r, Math.PI, endAngle);
  ctx.stroke();
  ctx.shadowBlur = 0;

  // Outer-rim glowing pointer tick (NEVER crosses or overlaps the center 2.5X digits!)
  const pOutX = cx + Math.cos(endAngle) * (r + 9);
  const pOutY = cy + Math.sin(endAngle) * (r + 9);
  const pInX = cx + Math.cos(endAngle) * (r - 9);
  const pInY = cy + Math.sin(endAngle) * (r - 9);
  ctx.beginPath();
  ctx.moveTo(pInX, pInY);
  ctx.lineTo(pOutX, pOutY);
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#ffffff';
  ctx.stroke();

  // Clean unobstructed digital multiplier & heat % center readout
  const hMult = getHeatMultiplier(heat);
  ctx.font = `900 22px ${UI_FONT}`;
  ctx.textAlign = 'center';
  ctx.fillStyle = heat >= HEAT_OVERDRIVE_THRESHOLD ? '#ff7c32' : '#ffe078';
  ctx.fillText(`${hMult.toFixed(1)}X`, cx, cy - 10);

  ctx.font = `800 9.5px ${UI_FONT}`;
  ctx.fillStyle = '#b4c9e8';
  ctx.fillText(`HEAT ${Math.round(heat * 100)}%`, cx, cy + 12);
  ctx.restore();
}

function drawRightTelemetry(ctx, state, mode, hover, audioMuted, isPaused, outButtons) {
  const x = 832;
  const y = 10;
  const w = 182;
  const h = 620;
  const rules = state.rules;

  drawGlassPanel(ctx, x, y, w, h, mode.hudAccent);
  ctx.save();

  ctx.font = `900 11px ${UI_FONT}`;
  ctx.textAlign = 'left';
  ctx.fillStyle = mode.hudAccent;
  ctx.fillText('BANK vs SURGE', x + 11, y + 23);

  ctx.font = `800 9px ${UI_FONT}`;
  ctx.textAlign = 'right';
  ctx.fillStyle = rules.overdriveActive ? '#ff6a26' : '#2be88a';
  ctx.fillText(rules.overdriveActive ? 'OVERDRIVE!' : 'SAFE HEAT', x + w - 11, y + 23);

  // Unbanked Forge Pot Plaque
  ctx.fillStyle = 'rgba(14, 21, 38, 0.9)';
  ctx.strokeStyle = rules.unbankedPot > 0 ? mode.hudAccent : '#2f4368';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.roundRect(x + 11, y + 34, w - 22, 54, 8);
  ctx.fill();
  ctx.stroke();

  ctx.font = `800 8.5px ${UI_FONT}`;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#9db5d8';
  ctx.fillText('UNBANKED FORGE POT', x + w * 0.5, y + 49);

  ctx.font = `900 20px ${UI_FONT}`;
  ctx.fillStyle = rules.unbankedPot > 0 ? '#ffe066' : '#6c82a6';
  ctx.fillText(`+${rules.unbankedPot.toLocaleString('en-US')}`, x + w * 0.5, y + 76);

  // Semicircular Heat Risk Gauge with outer pointer (zero text overlap!)
  drawHeatRiskArcGauge(ctx, x + w * 0.5, y + 168, 56, rules.heat, mode);

  const canBank = rules.unbankedPot >= 5000 && !state.tilted;
  drawButton(
    ctx,
    'bank_pot',
    x + 11,
    y + 194,
    w - 22,
    30,
    canBank ? `BANK POT (B) · ${(rules.unbankedPot * getHeatMultiplier(rules.heat) / 1000).toFixed(0)}K` : 'BUILD FORGE POT',
    canBank,
    mode.hudAccent,
    hover,
    outButtons,
    9.5
  );

  // Clean 2-line centered caption strictly inside card bounds (ZERO overflow!)
  ctx.font = `700 8.5px ${UI_FONT}`;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#92abc9';
  ctx.fillText('70%+ Heat = 4X Overdrive', x + w * 0.5, y + 238);
  ctx.fillText('Drain unbanked = Pot lost', x + w * 0.5, y + 250);

  // Lit Shots · Payouts Dynamic Board
  const litTop = y + 276;
  ctx.font = `900 10px ${UI_FONT}`;
  ctx.textAlign = 'left';
  ctx.fillStyle = mode.hudSecondary;
  ctx.fillText('LIT SHOTS · PAYOUTS', x + 11, litTop);

  const mult = getMultiplier(rules);
  [
    ['SPIRAL RAMP', `${Math.round(18 * mult)}K`, true, mode.hudSecondary],
    ['SKY-BRIDGE', `${Math.round(20 * mult)}K`, true, mode.hudAccent],
    ['VAULT BANK', rules.lockLit ? 'LOCK + BANK' : 'MYSTERY', rules.lockLit, '#2cf2ff'],
    ['JACKPOT', rules.multiballActive ? `${Math.round(rules.jackpotValue / 1000)}K LIT!` : 'LOCK 3 BALLS', rules.multiballActive, '#ff4ad8'],
    ['DROP BANK', '+1X MULT', true, '#ff8832'],
  ].forEach(([name, pay, lit, col], i) => {
    const ry = litTop + 14 + i * 36;
    ctx.fillStyle = lit ? 'rgba(18, 28, 52, 0.88)' : 'rgba(10, 16, 30, 0.72)';
    ctx.strokeStyle = lit ? `${col}88` : 'rgba(65, 86, 120, 0.35)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.roundRect(x + 11, ry, w - 22, 29, 6);
    ctx.fill();
    ctx.stroke();

    ctx.font = `800 9px ${UI_FONT}`;
    ctx.textAlign = 'left';
    ctx.fillStyle = lit ? '#edf4ff' : '#7b92b5';
    ctx.fillText(name, x + 18, ry + 18);

    ctx.textAlign = 'right';
    ctx.fillStyle = lit ? col : '#6980a3';
    ctx.fillText(pay, x + w - 18, ry + 18);
  });

  // Camera Switcher & Hardware Controls Footer
  const preset = CAMERA_PRESETS[state.cameraIndex] ?? CAMERA_PRESETS[0];
  drawButton(ctx, 'cycle_camera', x + 11, y + h - 102, w - 22, 30, `${preset.label}: ${preset.subtitle} (C)`, false, mode.hudSecondary, hover, outButtons, 9.2);

  const halfW = (w - 28) * 0.5;
  drawButton(ctx, 'toggle_mute', x + 11, y + h - 64, halfW, 26, audioMuted ? 'MUTED (M)' : 'AUDIO (M)', false, mode.hudAccent, hover, outButtons, 9);
  drawButton(ctx, 'toggle_pause', x + 17 + halfW, y + h - 64, halfW, 26, isPaused ? 'PLAY (P)' : 'PAUSE (P)', false, mode.hudAccent, hover, outButtons, 9);
  drawButton(ctx, 'restart', x + 11, y + h - 32, w - 22, 24, 'NEW GAME (R)', false, '#ff6d4c', hover, outButtons, 9);

  ctx.restore();
}

/**
 * Slim bottom-bezel floating callout ribbon tucked cleanly beneath the lockdown bar (y=600..630)
 * so both 3D flippers, drain, slingshots, and towering 3D backbox remain 100% UNOBSTRUCTED!
 */
function drawBottomCalloutRibbon(ctx, state) {
  const co = state.effects.callout;
  if (co.timer <= 0 || !co.title) return;
  const alpha = Math.min(1, co.timer * 2.2);
  const cx = LOGICAL_WIDTH * 0.5;
  const cy = 615;
  const line = co.subtitle ? `${co.title}  ·  ${co.subtitle}` : co.title;

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = `900 13.5px ${UI_FONT}`;
  const tw = Math.min(540, Math.max(260, ctx.measureText(line).width + 44));
  ctx.fillStyle = 'rgba(6, 10, 22, 0.88)';
  ctx.strokeStyle = co.color;
  ctx.lineWidth = 1.8;
  ctx.shadowColor = co.color;
  ctx.shadowBlur = 12;
  ctx.beginPath();
  ctx.roundRect(cx - tw * 0.5, cy - 15, tw, 30, 8);
  ctx.fill();
  ctx.stroke();
  ctx.shadowBlur = 0;

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = co.color;
  ctx.fillText(line, cx, cy + 0.5);
  ctx.restore();
}

function drawTitleModal(ctx, state, mode, hover, outButtons) {
  const w = 436;
  const h = 296;
  const x = (LOGICAL_WIDTH - w) * 0.5;
  const y = 172;
  drawGlassPanel(ctx, x, y, w, h, mode.hudAccent);

  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = `900 34px ${UI_FONT}`;
  ctx.fillStyle = '#ffe078';
  ctx.shadowColor = mode.hudAccent;
  ctx.shadowBlur = 16;
  ctx.fillText('HELIOS FOUNDRY 3D', x + w * 0.5, y + 58);
  ctx.shadowBlur = 0;

  ctx.font = `800 11.5px ${UI_FONT}`;
  ctx.fillStyle = '#6cf7e0';
  ctx.fillText('TRUE WEBGL 3D PINBALL · 480HZ SWEPT CCD · BANK vs SURGE', x + w * 0.5, y + 86);

  ctx.font = `700 12px ${UI_FONT}`;
  ctx.fillStyle = '#dae7fa';
  ctx.fillText('Push Heat past 70% for 4X OVERDRIVE or press B to BANK.', x + w * 0.5, y + 124);
  ctx.fillText('Lock 3 Balls in the Vault for Cyan/Magenta 3-Ball Multiball!', x + w * 0.5, y + 146);

  if (state.bestScore > 0) {
    ctx.font = `900 14px ${UI_FONT}`;
    ctx.fillStyle = '#ffd65c';
    ctx.fillText(`HIGH SCORE: ${state.bestScore.toLocaleString('en-US')}`, x + w * 0.5, y + 180);
  }

  drawButton(ctx, 'start_game', x + 76, y + 202, 284, 46, 'LAUNCH 3D PINBALL (SPACE)', true, mode.hudAccent, hover, outButtons, 14);
  ctx.font = `700 10px ${UI_FONT}`;
  ctx.fillStyle = '#9ab2d6';
  ctx.fillText('Z / Left & / / Right Flippers · Space Plunger · C Camera · B Bank', x + w * 0.5, y + 274);
  ctx.restore();
}

function drawPauseModal(ctx, mode, hover, outButtons) {
  const w = 336;
  const h = 238;
  const x = (LOGICAL_WIDTH - w) * 0.5;
  const y = (LOGICAL_HEIGHT - h) * 0.5;
  ctx.save();
  ctx.fillStyle = 'rgba(4, 7, 15, 0.54)';
  ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
  drawGlassPanel(ctx, x, y, w, h, mode.hudAccent);

  ctx.font = `900 28px ${UI_FONT}`;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe078';
  ctx.fillText('PAUSED', x + w * 0.5, y + 52);

  drawButton(ctx, 'resume_game', x + 48, y + 82, 240, 40, 'RESUME PLAY', true, mode.hudAccent, hover, outButtons, 13);
  drawButton(ctx, 'cycle_camera', x + 48, y + 132, 240, 36, 'SWITCH 3D CAMERA (C)', false, mode.hudSecondary, hover, outButtons, 12);
  drawButton(ctx, 'restart', x + 48, y + 178, 240, 36, 'NEW GAME', false, '#ff6d4c', hover, outButtons, 12);
  ctx.restore();
}

function drawMatchDebriefModal(ctx, state, mode, hover, outButtons) {
  const rules = state.rules;
  const w = 608;
  const h = 508;
  const x = (LOGICAL_WIDTH - w) * 0.5;
  const y = (LOGICAL_HEIGHT - h) * 0.5;

  ctx.save();
  ctx.fillStyle = 'rgba(4, 7, 16, 0.58)';
  ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

  drawGlassPanel(ctx, x, y, w, h, mode.hudAccent);

  ctx.textAlign = 'center';
  ctx.font = `900 36px ${UI_FONT}`;
  ctx.fillStyle = '#ffe078';
  ctx.shadowColor = mode.hudAccent;
  ctx.shadowBlur = 14;
  ctx.fillText('MATCH DEBRIEF', x + w * 0.5, y + 48);
  ctx.shadowBlur = 0;

  if (state.isNewBest) {
    ctx.fillStyle = mode.hudAccent;
    ctx.beginPath();
    ctx.roundRect(x + w * 0.5 - 108, y + 60, 216, 26, 6);
    ctx.fill();
    ctx.font = `900 12.5px ${UI_FONT}`;
    ctx.fillStyle = '#180f03';
    ctx.fillText('NEW FOUNDRY RECORD!', x + w * 0.5, y + 77);
  }

  ctx.fillStyle = 'rgba(9, 15, 30, 0.94)';
  ctx.strokeStyle = mode.hudAccent;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x + 26, y + 96, w - 52, 82, 10);
  ctx.fill();
  ctx.stroke();

  ctx.font = `800 11px ${UI_FONT}`;
  ctx.fillStyle = '#9cb4d9';
  ctx.fillText('FINAL SCORE', x + w * 0.5, y + 116);

  ctx.font = `900 46px ${UI_FONT}`;
  ctx.fillStyle = '#fff0a8';
  ctx.fillText(rules.score.toLocaleString('en-US'), x + w * 0.5, y + 162);

  const bodyY = y + 194;
  const leftW = 298;
  const rightX = x + 26 + leftW + 14;
  const rightW = w - 52 - leftW - 14;

  ctx.fillStyle = 'rgba(11, 18, 35, 0.90)';
  ctx.strokeStyle = '#2d436e';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.roundRect(x + 26, bodyY, leftW, 222, 10);
  ctx.fill();
  ctx.stroke();

  ctx.font = `900 12px ${UI_FONT}`;
  ctx.textAlign = 'left';
  ctx.fillStyle = mode.hudAccent;
  ctx.fillText('BONUS BREAKDOWN', x + 42, bodyY + 24);

  [
    ['BUMPER HITS', `${rules.bumperHits}`, '#ff5c44'],
    ['SKY-RAMP SHOTS', `${rules.rampShots}`, '#2be8c8'],
    ['VAULT BANKS', `${rules.vaultBanks} (${Math.round(rules.totalBanked / 1000)}K)`, '#ffe066'],
    ['JACKPOTS SCORED', `${rules.jackpotsScored}`, '#ff5ce0'],
    ['MAX COMBO & MULT', `x${Math.max(1, rules.maxCombo)} · ${getMultiplier(rules)}X`, '#3cf2ff'],
    ['PEAK FORGE HEAT', `${Math.round(rules.peakHeat * 100)}%`, '#ff8432'],
  ].forEach(([label, val, col], i) => {
    const ry = bodyY + 46 + i * 29;
    ctx.font = `700 11px ${UI_FONT}`;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#b4c9e8';
    ctx.fillText(label, x + 42, ry + 8);
    ctx.font = `900 13px ${UI_FONT}`;
    ctx.textAlign = 'right';
    ctx.fillStyle = col;
    ctx.fillText(val, x + 26 + leftW - 16, ry + 8);
    if (i < 5) {
      ctx.fillStyle = 'rgba(100, 130, 180, 0.16)';
      ctx.fillRect(x + 42, ry + 17, leftW - 32, 1);
    }
  });

  ctx.fillStyle = 'rgba(11, 18, 35, 0.90)';
  ctx.strokeStyle = '#2d436e';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.roundRect(rightX, bodyY, rightW, 222, 10);
  ctx.fill();
  ctx.stroke();

  ctx.font = `900 12px ${UI_FONT}`;
  ctx.textAlign = 'left';
  ctx.fillStyle = mode.hudSecondary;
  ctx.fillText('HALL OF FAME', rightX + 16, bodyY + 24);

  const merged = [
    ...state.hallOfFame.map((e) => ({ ...e, isCurrent: false })),
    { tag: 'YOU', score: rules.score, mode: `${getMultiplier(rules)}X`, isCurrent: true },
  ]
    .sort((a, b) => b.score - a.score)
    .slice(0, 4);

  const medals = ['#ffd65c', '#dce6f5', '#e09152', '#7a94bd'];
  merged.forEach((row, i) => {
    const ry = bodyY + 42 + i * 42;
    ctx.fillStyle = row.isCurrent ? 'rgba(255, 198, 72, 0.18)' : 'rgba(18, 28, 50, 0.72)';
    ctx.strokeStyle = row.isCurrent ? mode.hudAccent : 'rgba(80, 110, 155, 0.28)';
    ctx.lineWidth = row.isCurrent ? 1.6 : 1;
    ctx.beginPath();
    ctx.roundRect(rightX + 12, ry, rightW - 24, 35, 7);
    ctx.fill();
    ctx.stroke();

    ctx.font = `900 13px ${UI_FONT}`;
    ctx.textAlign = 'left';
    ctx.fillStyle = medals[i];
    ctx.fillText(`#${i + 1} ${row.tag}`, rightX + 22, ry + 22);

    ctx.textAlign = 'right';
    ctx.fillStyle = row.isCurrent ? '#ffffff' : '#d2e2fa';
    ctx.fillText(row.score.toLocaleString('en-US'), rightX + rightW - 20, ry + 22);
  });

  const btnY = y + h - 68;
  drawButton(ctx, 'restart', x + 26, btnY, 270, 44, 'PLAY AGAIN (SPACE)', true, mode.hudAccent, hover, outButtons, 13.5);
  drawButton(ctx, 'cycle_camera', x + w - 296, btnY, 270, 44, 'SWITCH 3D CAMERA (C)', false, mode.hudSecondary, hover, outButtons, 12.5);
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

    drawLeftTelemetry(ctx, state, mode);
    drawRightTelemetry(ctx, state, mode, hover, Boolean(options.audioMuted), screen === 'paused', buttons);
    drawBottomCalloutRibbon(ctx, state);

    if (screen === 'title') drawTitleModal(ctx, state, mode, hover, buttons);
    else if (screen === 'paused') drawPauseModal(ctx, mode, hover, buttons);
    else if (screen === 'gameover') drawMatchDebriefModal(ctx, state, mode, hover, buttons);

    return buttons;
  }

  return { draw };
}
