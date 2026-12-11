// V5 Solar Titan Cathedral HUD Renderer:
// - Floating glass corner HUD + side micro-docks tucked strictly under cards (ZERO contact on bottom brass frame!);
// - HUD-FREE 0.4x Slow-Mo Instant Replay overlay w/ REC pill, Boss HP & bottom frame scrubber;
// - HUD-FREE Upper Deck Macro telemetry strip;
// - Full-Bleed 3-Column "FOUNDRY LEDGER + WARM IVORY MEDALS + INTERACTIVE WORKSHOP + 10-ZONE BLUEPRINT + B1-B3 DRAIN MAP".

import {
  CAMERA_PRESETS,
  HEAT_OVERDRIVE_THRESHOLD,
  LIGHTING_MODES,
  LOGICAL_HEIGHT,
  LOGICAL_WIDTH,
  TILT_WARNING_LIMIT,
  WORKSHOP_UPGRADES,
} from './config.js';
import { computeMasteryRank, getHeatMultiplier, getMultiplier } from './rules.js';

const UI_FONT = '"Segoe UI", Arial, sans-serif';
const MONO_FONT = 'Consolas, "Courier New", monospace';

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
  ctx.globalAlpha = 0.68;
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
  const x = 10;
  const w = 174;
  const rules = state.rules;
  const mult = getMultiplier(rules);

  // Card 1: Score + Crisp Mode Pill + Compact 3-Col Stat Row (y = 10..120)
  drawGlassCard(ctx, x, 10, w, 110, mode.hudAccent);
  ctx.save();
  ctx.font = `900 9.8px ${UI_FONT}`;
  ctx.textAlign = 'left';
  ctx.fillStyle = mode.hudAccent;
  ctx.fillText('HELIOS FOUNDRY', x + 8, 25);

  const badge = mode.shortBadge || 'CLASSIC';
  const bW = 58;
  ctx.fillStyle = `${mode.hudAccent}24`;
  ctx.strokeStyle = `${mode.hudAccent}cc`;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(x + w - bW - 7, 15, bW, 14, 4);
  ctx.fill();
  ctx.stroke();
  ctx.font = `900 7.2px ${UI_FONT}`;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(badge, x + w - bW * 0.5 - 7, 24.5);

  const scoreStr = rules.score.toLocaleString('en-US');
  ctx.font = `900 ${scoreStr.length > 9 ? 20 : 23}px ${UI_FONT}`;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffffff';
  ctx.shadowColor = mode.hudAccent;
  ctx.shadowBlur = 10;
  ctx.fillText(scoreStr, x + 8, 53);
  ctx.shadowBlur = 0;

  ctx.font = `800 8.5px ${UI_FONT}`;
  ctx.fillStyle = '#9db8dc';
  ctx.fillText(`HI ${state.bestScore.toLocaleString('en-US')}`, x + 8, 68);

  const pillW = (w - 24) / 3;
  [
    ['BALL', `${state.ballNumber}/${state.ballsTotal}`, '#ffffff'],
    ['MULT', `${mult}X`, mode.hudAccent],
    ['COMBO', `x${Math.max(1, rules.comboCount || rules.maxCombo)}`, mode.hudSecondary],
  ].forEach(([k, v, col], i) => {
    const px = x + 8 + i * (pillW + 4);
    ctx.fillStyle = 'rgba(12, 20, 38, 0.85)';
    ctx.strokeStyle = 'rgba(120, 155, 210, 0.28)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(px, 78, pillW, 33, 5);
    ctx.fill();
    ctx.stroke();
    ctx.font = `800 7px ${UI_FONT}`;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#8fa9cf';
    ctx.fillText(k, px + pillW * 0.5, 89);
    ctx.font = `900 12px ${UI_FONT}`;
    ctx.fillStyle = col;
    ctx.fillText(v, px + pillW * 0.5, 104);
  });

  // Card 2: Compact Missions + Vault Locks (y = 128..248)
  drawGlassCard(ctx, x, 128, w, 120, mode.hudSecondary);
  ctx.font = `900 9px ${UI_FONT}`;
  ctx.textAlign = 'left';
  ctx.fillStyle = mode.hudAccent;
  ctx.fillText('FOUNDRY MISSIONS', x + 8, 143);

  [
    ['TESLA BUMPERS', rules.bumperMissionDone ? 'LIT' : `${rules.bumperHits}/${rules.bumperMissionTarget}`, '#ff4c40', rules.bumperMissionDone],
    ['SOLAR TITAN', state.boss ? `HP ${state.boss.hp}/${state.boss.maxHp}` : '5/5', '#ff9832', rules.bossKills > 0],
    ['SKY-RAMPS', `${rules.rampShots} SHOTS`, mode.hudSecondary, rules.rampShots >= 3],
    ['VAULT TUBE', rules.multiballActive ? 'ACTIVE' : `${rules.lockedBalls}/3`, mode.hudAccent, rules.multiballActive],
  ].forEach(([name, val, col, done], i) => {
    const ry = 160 + i * 15.5;
    ctx.beginPath();
    ctx.arc(x + 13, ry - 3, 3, 0, Math.PI * 2);
    ctx.fillStyle = done ? '#36f49e' : col;
    ctx.fill();
    ctx.font = `800 8.2px ${UI_FONT}`;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#d8e6fb';
    ctx.fillText(name, x + 20, ry);
    ctx.textAlign = 'right';
    ctx.fillStyle = col;
    ctx.fillText(val, x + w - 8, ry);
  });

  ctx.font = `900 8px ${UI_FONT}`;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#92acd2';
  ctx.fillText('LOCKS', x + 8, 232);
  for (let i = 0; i < 3; i += 1) {
    const ox = x + 66 + i * 42;
    const oy = 229;
    const lit = rules.multiballActive || rules.lockedBalls > i;
    const orbCol = rules.multiballActive ? '#ff42dc' : '#2cf4ff';
    ctx.beginPath();
    ctx.arc(ox, oy, 10, 0, Math.PI * 2);
    ctx.fillStyle = lit ? orbCol : 'rgba(14, 24, 44, 0.9)';
    if (lit) { ctx.shadowColor = orbCol; ctx.shadowBlur = 9; }
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.lineWidth = 1.4;
    ctx.strokeStyle = lit ? '#ffffff' : '#3d5680';
    ctx.stroke();
    ctx.font = `900 8px ${UI_FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = lit ? '#061018' : '#8ea8cc';
    ctx.fillText(`L${i + 1}`, ox, oy + 0.5);
  }
  ctx.textBaseline = 'alphabetic';

  // Card 3: Compact 2x2 Keep-It-Alive Grid (y = 256..338)
  drawGlassCard(ctx, x, 256, w, 82, mode.hudAccent);
  ctx.font = `900 8.5px ${UI_FONT}`;
  ctx.textAlign = 'left';
  ctx.fillStyle = mode.hudAccent;
  ctx.fillText('KEEP IT ALIVE', x + 8, 270);

  const saveOn = state.ballSaveTimer > 0 && !state.tilted;
  const postOn = state.centerPost && state.centerPost.active && !state.tilted;
  const cellW = (w - 20) * 0.5;
  [
    ['SAVE', saveOn ? `${Math.ceil(state.ballSaveTimer)}S` : 'OFF', saveOn ? '#2ef496' : '#586d8f'],
    ['POST [E]', postOn ? `${Math.ceil(state.centerPost.timer)}S` : 'RDY', postOn ? '#2cf4ff' : '#8ca6cc'],
    ['KICK', state.kickbackLit ? 'ARMED' : 'USED', state.kickbackLit ? '#2cf4ff' : '#586d8f'],
    ['TILT', `${rules.tiltWarnings}/${TILT_WARNING_LIMIT}`, state.tilted ? '#ff382c' : rules.tiltWarnings > 0 ? '#ff982c' : '#2ef496'],
  ].forEach(([lbl, st, col], idx) => {
    const rx = x + 8 + (idx % 2) * (cellW + 4);
    const ry = 278 + Math.floor(idx / 2) * 26;
    ctx.fillStyle = 'rgba(12, 20, 38, 0.86)';
    ctx.strokeStyle = `${col}77`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(rx, ry, cellW, 21, 5);
    ctx.fill();
    ctx.stroke();
    ctx.font = `800 7.6px ${UI_FONT}`;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#c8daf6';
    ctx.fillText(lbl, rx + 5, ry + 13.5);
    ctx.textAlign = 'right';
    ctx.fillStyle = col;
    ctx.fillText(st, rx + cellW - 5, ry + 13.5);
  });
  ctx.restore();
}

function drawCompactHeatArc(ctx, cx, cy, r, heat) {
  ctx.save();
  ctx.lineWidth = 9;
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

  ctx.beginPath();
  ctx.moveTo(cx + Math.cos(endAngle) * (r - 7), cy + Math.sin(endAngle) * (r - 7));
  ctx.lineTo(cx + Math.cos(endAngle) * (r + 7), cy + Math.sin(endAngle) * (r + 7));
  ctx.lineWidth = 3.2;
  ctx.strokeStyle = '#ffffff';
  ctx.stroke();

  const hMult = getHeatMultiplier(heat);
  ctx.font = `900 17px ${UI_FONT}`;
  ctx.textAlign = 'center';
  ctx.fillStyle = heat >= HEAT_OVERDRIVE_THRESHOLD ? '#ff7c32' : '#ffe27c';
  ctx.fillText(`${hMult.toFixed(1)}X`, cx, cy - 7);
  ctx.font = `800 8px ${UI_FONT}`;
  ctx.fillStyle = '#b4c9e8';
  ctx.fillText(`HEAT ${Math.round(heat * 100)}%`, cx, cy + 7);
  ctx.restore();
}

function drawTopRightCards(ctx, state, mode, hover, outButtons) {
  const x = 840;
  const w = 174;
  const rules = state.rules;

  drawGlassCard(ctx, x, 10, w, 160, mode.hudAccent);
  ctx.save();
  ctx.font = `900 9.5px ${UI_FONT}`;
  ctx.textAlign = 'left';
  ctx.fillStyle = mode.hudAccent;
  ctx.fillText('BANK vs SURGE', x + 8, 25);
  ctx.font = `800 8px ${UI_FONT}`;
  ctx.textAlign = 'right';
  ctx.fillStyle = rules.overdriveActive ? '#ff6a24' : '#2ef08e';
  ctx.fillText(rules.overdriveActive ? 'OVERDRIVE!' : 'SAFE HEAT', x + w - 8, 25);

  ctx.font = `800 7.6px ${UI_FONT}`;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#92acd2';
  ctx.fillText('UNBANKED FORGE POT', x + w * 0.5, 40);

  ctx.font = `900 19px ${UI_FONT}`;
  ctx.fillStyle = rules.unbankedPot > 0 ? '#ffe066' : '#6c82a6';
  ctx.fillText(`+${rules.unbankedPot.toLocaleString('en-US')}`, x + w * 0.5, 61);

  drawCompactHeatArc(ctx, x + w * 0.5, 112, 39, rules.heat);

  const canBank = rules.unbankedPot >= 5000 && !state.tilted;
  const payK = Math.round((rules.unbankedPot * getHeatMultiplier(rules.heat)) / 1000);
  drawPillButton(
    ctx, 'bank_pot', x + 8, 132, w - 16, 26,
    canBank ? `BANK POT [B] · ${payK}K` : 'BUILD FORGE POT',
    canBank, mode.hudAccent, hover, outButtons, 8.8
  );

  // Card 2: Lit Shots + H-E-L-I-O-S (y = 178..338)
  drawGlassCard(ctx, x, 178, w, 160, mode.hudSecondary);
  ctx.font = `900 9px ${UI_FONT}`;
  ctx.textAlign = 'left';
  ctx.fillStyle = mode.hudSecondary;
  ctx.fillText('LIT SHOTS · PAYOUTS', x + 8, 193);

  const mult = getMultiplier(rules);
  [
    ['SPIRAL RAMP', `${Math.round(18 * mult)}K`, true, mode.hudSecondary],
    ['SKY-BRIDGE', `${Math.round(20 * mult)}K`, true, mode.hudAccent],
    ['CRUCIBLE BANK', rules.lockLit ? 'LOCK+POUR' : 'MYSTERY', rules.lockLit, '#2cf4ff'],
    ['JACKPOT', rules.multiballActive ? `${Math.round(rules.jackpotValue / 1000)}K!` : 'LOCK 3', rules.multiballActive, '#ff4ad8'],
  ].forEach(([name, pay, lit, col], i) => {
    const ry = 202 + i * 22;
    ctx.fillStyle = lit ? 'rgba(16, 26, 48, 0.88)' : 'rgba(10, 16, 30, 0.65)';
    ctx.strokeStyle = lit ? `${col}77` : 'rgba(65, 86, 120, 0.32)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(x + 8, ry, w - 16, 18.5, 4);
    ctx.fill();
    ctx.stroke();
    ctx.font = `800 8px ${UI_FONT}`;
    ctx.textAlign = 'left';
    ctx.fillStyle = lit ? '#edf4ff' : '#7b92b5';
    ctx.fillText(name, x + 13, ry + 12);
    ctx.textAlign = 'right';
    ctx.fillStyle = lit ? col : '#6980a3';
    ctx.fillText(pay, x + w - 13, ry + 12);
  });

  const letters = ['H', 'E', 'L', 'I', 'O', 'S'];
  const bw = (w - 16 - 15) / 6;
  letters.forEach((ch, i) => {
    const lx = x + 8 + i * (bw + 3);
    const ly = 295;
    const lit = Boolean(state.rolloverLit[i]);
    ctx.fillStyle = lit ? mode.hudAccent : 'rgba(12, 20, 38, 0.9)';
    ctx.strokeStyle = lit ? '#ffffff' : 'rgba(100, 130, 175, 0.4)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(lx, ly, bw, 19, 4);
    ctx.fill();
    ctx.stroke();
    ctx.font = `900 9.5px ${UI_FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = lit ? '#140a02' : '#809ac2';
    ctx.fillText(ch, lx + bw * 0.5, ly + 10);
  });
  ctx.textBaseline = 'alphabetic';

  const preset = CAMERA_PRESETS[state.cameraIndex] ?? CAMERA_PRESETS[0];
  ctx.font = `800 7.6px ${UI_FONT}`;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#9db6db';
  ctx.fillText(`${preset.label}: ${preset.subtitle} · [C]`, x + w * 0.5, 329);
  ctx.restore();
}

function drawSideMicroDocks(ctx, state, mode, hover, audioMuted, outButtons) {
  // Tucked cleanly below upper-left & upper-right HUD cards (y=346..398, x<=184 & x>=840):
  // Cabinet walls sit inward at x~200..824 here -> ZERO contact with bottom brass lockdown bar!
  const y1 = 346;
  const y2 = 374;
  const h = 23;
  const postOn = state.centerPost && state.centerPost.active && !state.tilted;
  const repOn = Boolean(state.replayStatus && state.replayStatus.active);

  drawPillButton(ctx, 'restart', 10, y1, 84, h, 'NEW [N]', false, '#ff7252', hover, outButtons, 8.6);
  drawPillButton(ctx, 'quick_launch', 98, y1, 86, h, 'LAUNCH', false, mode.hudAccent, hover, outButtons, 8.6);
  drawPillButton(ctx, 'toggle_post', 10, y2, 84, h, postOn ? 'POST ON' : 'POST [E]', postOn, '#2cf4ff', hover, outButtons, 8.5);
  drawPillButton(ctx, 'toggle_replay', 98, y2, 86, h, repOn ? 'LIVE [R]' : 'REPLAY [R]', repOn, '#ffd84c', hover, outButtons, 8.4);

  const preset = CAMERA_PRESETS[state.cameraIndex] ?? CAMERA_PRESETS[0];
  drawPillButton(ctx, 'cycle_camera', 840, y1, 86, h, preset.label, false, mode.hudSecondary, hover, outButtons, 8.6);
  drawPillButton(ctx, 'toggle_mute', 930, y1, 84, h, audioMuted ? 'MUTED' : 'SFX ON', false, mode.hudAccent, hover, outButtons, 8.5);
  drawPillButton(ctx, 'toggle_rules', 840, y2, 174, h, '3RD FLIPPER · RULES [H]', false, '#9ab6e0', hover, outButtons, 8.4);
}

/**
 * HUD-FREE 0.4x Slow-Mo Instant Replay Overlay & Engineering Macro Telemetry Strip:
 * Keeps 92%+ of the 3D scene completely unobstructed on Shots 2 & 3!
 */
function drawReplayOverlay(ctx, state, mode) {
  const rs = state.replayStatus || { active: true, frame: 184, total: 240, speed: 0.4, impact: null };
  const boss = state.boss || { hp: 2, maxHp: 5 };
  ctx.save();

  // Top-Left Sleek Pulsing REC Pill (x=18, y=16, w=322, h=36)
  drawGlassCard(ctx, 18, 16, 322, 36, '#ff4c32', 0.88);
  ctx.beginPath();
  ctx.arc(36, 34, 6, 0, Math.PI * 2);
  ctx.fillStyle = '#ff3828';
  ctx.shadowColor = '#ff3828';
  ctx.shadowBlur = 12;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.font = `900 12.5px ${MONO_FONT}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fff4d6';
  ctx.fillText('INSTANT REPLAY [R] · 0.4x SLOW-MO', 50, 34.5);

  // Top-Right Compact Boss HP Chip (x=724, y=16, w=282, h=36)
  drawGlassCard(ctx, 724, 16, 282, 36, '#ff9c2a', 0.88);
  ctx.font = `900 11.5px ${UI_FONT}`;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffe27c';
  ctx.fillText('SOLAR TITAN BOSS', 738, 34.5);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ff6a28';
  ctx.fillText(`HP ${boss.hp}/${boss.maxHp} SHIELDS`, 992, 34.5);

  // Crisp In-World Impact Callout Tag cleanly placed at right margin with generous air from gantry & boss!
  if (rs.impact) {
    const bx = 678;
    const by = 186;
    const bw = 282;
    const bh = 46;
    drawGlassCard(ctx, bx, by, bw, bh, '#ffe066', 0.88);
    ctx.textAlign = 'center';
    ctx.font = `900 13.5px ${UI_FONT}`;
    ctx.fillStyle = '#fff088';
    ctx.shadowColor = '#ffaa24';
    ctx.shadowBlur = 12;
    ctx.fillText(rs.impact.label || 'CRIT HIT · SHIELD BROKEN!', bx + bw * 0.5, by + 17);
    ctx.shadowBlur = 0;
    ctx.font = `800 10px ${MONO_FONT}`;
    ctx.fillStyle = '#6cf8ff';
    ctx.fillText('3RD UPPER FLIPPER CROSS-SHOT · +35,000', bx + bw * 0.5, by + 35);
  }

  // Bottom Replay Scrubber & Telemetry Strip (y=588, h=38)
  const w = 888;
  const x = (LOGICAL_WIDTH - w) * 0.5;
  const y = 588;
  drawGlassCard(ctx, x, y, w, 38, mode.hudAccent, 0.88);
  const frac = Math.max(0.05, Math.min(1, rs.frame / Math.max(1, rs.total)));
  ctx.fillStyle = 'rgba(20, 32, 56, 0.92)';
  ctx.beginPath();
  ctx.roundRect(x + 16, y + 7, w - 32, 7, 3);
  ctx.fill();
  ctx.fillStyle = '#ffbf44';
  ctx.beginPath();
  ctx.roundRect(x + 16, y + 7, (w - 32) * frac, 7, 3);
  ctx.fill();
  ctx.font = `900 11.5px ${MONO_FONT}`;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff2c8';
  ctx.fillText(
    state.effects.macroStrip || `INSTANT REPLAY [R] · 0.4x SLOW-MO · FRAME ${rs.frame}/${rs.total} · 3RD FLIPPER BOSS CRIT · HDR BLOOM`,
    LOGICAL_WIDTH * 0.5,
    y + 27
  );
  ctx.restore();
}

function drawMacroTelemetryStrip(ctx, state, mode, preset) {
  if (preset.replay || (state.replayStatus && state.replayStatus.active)) {
    drawReplayOverlay(ctx, state, mode);
    return;
  }
  const text = state.effects.macroStrip || '3-BALL MULTIBALL · UPPER GLASS GANTRY + 3RD FLIPPER · LIQUID CRUCIBLE POUR · 3-BALL VAULT TUBE';

  ctx.save();
  ctx.font = `900 12px ${MONO_FONT}`;
  const tw = Math.min(968, Math.max(620, ctx.measureText(text).width + 44));
  const x = (LOGICAL_WIDTH - tw) * 0.5;
  const y = 594;
  ctx.fillStyle = 'rgba(5, 8, 16, 0.88)';
  ctx.strokeStyle = mode.hudAccent;
  ctx.lineWidth = 1.6;
  ctx.shadowColor = mode.hudAccent;
  ctx.shadowBlur = 10;
  ctx.beginPath();
  ctx.roundRect(x, y, tw, 32, 7);
  ctx.fill();
  ctx.stroke();
  ctx.shadowBlur = 0;

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fff3c4';
  ctx.fillText(text, LOGICAL_WIDTH * 0.5, y + 16.5);
  ctx.restore();
}

function drawTitleModal(ctx, state, mode, hover, outButtons) {
  const w = 456;
  const h = 276;
  const x = (LOGICAL_WIDTH - w) * 0.5;
  const y = 218;
  drawGlassCard(ctx, x, y, w, h, mode.hudAccent, 0.88);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = `900 33px ${UI_FONT}`;
  ctx.fillStyle = '#ffe27c';
  ctx.shadowColor = mode.hudAccent;
  ctx.shadowBlur = 16;
  ctx.fillText('HELIOS FOUNDRY 3D', x + w * 0.5, y + 50);
  ctx.shadowBlur = 0;

  ctx.font = `800 10px ${UI_FONT}`;
  ctx.fillStyle = '#6cf8e6';
  ctx.fillText('3-FLIPPER UPPER GANTRY · SOLAR TITAN BOSS · HDR BLOOM · 0.4x REPLAY', x + w * 0.5, y + 76);

  ctx.font = `700 12px ${UI_FONT}`;
  ctx.fillStyle = '#dce8fb';
  ctx.fillText('Shatter Solar Titan 5 Shields via 3rd Upper Flipper for +250K Jackpot.', x + w * 0.5, y + 112);
  ctx.fillText('Press [R] anytime for 0.4x Slow-Mo Instant Replay · [B] Pour & Bank!', x + w * 0.5, y + 134);

  if (state.bestScore > 0) {
    ctx.font = `900 13.5px ${UI_FONT}`;
    ctx.fillStyle = '#ffd85c';
    ctx.fillText(`HIGH SCORE: ${state.bestScore.toLocaleString('en-US')}`, x + w * 0.5, y + 166);
  }

  drawPillButton(ctx, 'start_game', x + 82, y + 186, 292, 44, 'LAUNCH 3D PINBALL (SPACE)', true, mode.hudAccent, hover, outButtons, 13.5);
  ctx.font = `700 9.5px ${UI_FONT}`;
  ctx.fillStyle = '#9ab2d6';
  ctx.fillText('Z / Left & / / Right (+U 3rd) · Space Plunge · R 0.4x Replay · E Post · B Bank · C Cam', x + w * 0.5, y + 252);
  ctx.restore();
}

function drawRulesModal(ctx, mode, hover, outButtons) {
  const w = 472;
  const h = 308;
  const x = (LOGICAL_WIDTH - w) * 0.5;
  const y = 204;
  drawGlassCard(ctx, x, y, w, h, mode.hudSecondary, 0.92);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = `900 22px ${UI_FONT}`;
  ctx.fillStyle = '#ffe27c';
  ctx.fillText('FOUNDRY RULES & CONTROLS', x + w * 0.5, y + 36);

  const lines = [
    'Z / Left & / / Right (U): 3 Brass Flippers (Twin Lower + Upper Gantry)',
    'SPACE / S : Pull & Release 3D Brass Spring Plunger',
    'R : Toggle 0.4x SLOW-MO Instant Replay w/ 3D Ball Trajectory Arc',
    'B : Tilt Liquid Molten Crucible & BANK Forge Pot (1.5X - 4.0X Heat)',
    'E : Raise Cyan MAG-POST (Center Drain Shield) · C : 5 3D Cameras',
    'SOLAR TITAN BOSS: Break 5 Orbiting Shields -> Strike Core (+250K!)',
    'LOCK 3 BALLS in Glass Vault Tube -> 3-BALL MULTIBALL & WORKSHOP!',
  ];
  ctx.textAlign = 'left';
  ctx.font = `700 11.2px ${UI_FONT}`;
  lines.forEach((ln, i) => {
    ctx.fillStyle = i >= 2 && i <= 3 ? '#ffe078' : '#d6e4fa';
    ctx.fillText(ln, x + 22, y + 72 + i * 24);
  });
  drawPillButton(ctx, 'toggle_rules', x + 141, y + h - 48, 190, 34, 'CLOSE RULES (H)', true, mode.hudSecondary, hover, outButtons, 11.5);
  ctx.restore();
}

function drawPauseModal(ctx, mode, hover, outButtons) {
  const w = 328;
  const h = 230;
  const x = (LOGICAL_WIDTH - w) * 0.5;
  const y = 224;
  drawGlassCard(ctx, x, y, w, h, mode.hudAccent, 0.90);
  ctx.save();
  ctx.font = `900 26px ${UI_FONT}`;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe078';
  ctx.fillText('PAUSED', x + w * 0.5, y + 48);
  drawPillButton(ctx, 'resume_game', x + 44, y + 76, 240, 38, 'RESUME PLAY', true, mode.hudAccent, hover, outButtons, 12.5);
  drawPillButton(ctx, 'cycle_camera', x + 44, y + 124, 240, 34, 'SWITCH 3D CAMERA (C)', false, mode.hudSecondary, hover, outButtons, 11.5);
  drawPillButton(ctx, 'restart', x + 44, y + 168, 240, 34, 'NEW GAME (N)', false, '#ff6d4c', hover, outButtons, 11.5);
  ctx.restore();
}

/**
 * Vector Art-Deco 10-Zone Table Blueprint + B1-B3 Drain Map rendered cleanly in Column 3 of Shot 4!
 */
function drawTableBlueprintSchematic(ctx, x, y, w, h, state) {
  ctx.save();
  // Blueprint dark obsidian drafting grid
  ctx.fillStyle = 'rgba(4, 9, 20, 0.92)';
  ctx.strokeStyle = 'rgba(255, 198, 72, 0.45)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 8);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = 'rgba(42, 240, 212, 0.08)';
  ctx.lineWidth = 1;
  for (let gx = x + 18; gx < x + w; gx += 18) {
    ctx.beginPath(); ctx.moveTo(gx, y + 4); ctx.lineTo(gx, y + h - 4); ctx.stroke();
  }
  for (let gy = y + 18; gy < y + h; gy += 18) {
    ctx.beginPath(); ctx.moveTo(x + 4, gy); ctx.lineTo(x + w - 4, gy); ctx.stroke();
  }

  // Scale playfield (540x900) into blueprint box cleanly
  const pad = 18;
  const sc = Math.min((w - pad * 2) / 540, (h - pad * 2) / 900);
  const ox = x + (w - 540 * sc) * 0.5;
  const oy = y + (h - 900 * sc) * 0.5;
  const mx = (px) => ox + px * sc;
  const my = (py) => oy + py * sc;

  // Widebody cabinet & arch silhouette
  ctx.strokeStyle = '#ffcb52';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(mx(270), my(218), 255 * sc, Math.PI, Math.PI * 2);
  ctx.lineTo(mx(525), my(885));
  ctx.lineTo(mx(15), my(885));
  ctx.closePath();
  ctx.stroke();

  // Shooter divider + Twin Sky-Ramps (Cyan & Gold curves)
  ctx.strokeStyle = 'rgba(255, 203, 82, 0.55)';
  ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.moveTo(mx(484), my(178)); ctx.lineTo(mx(484), my(885)); ctx.stroke();

  ctx.strokeStyle = '#2cf4ff';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(mx(106), my(368));
  ctx.quadraticCurveTo(mx(22), my(120), mx(32), my(528));
  ctx.lineTo(mx(64), my(672));
  ctx.stroke();

  ctx.strokeStyle = '#ffbe38';
  ctx.beginPath();
  ctx.moveTo(mx(382), my(356));
  ctx.quadraticCurveTo(mx(470), my(120), mx(454), my(540));
  ctx.lineTo(mx(426), my(672));
  ctx.stroke();

  // Central Astrolabe Core rings + 3 Tesla Bumpers + Piston Slingshots + Flippers
  ctx.strokeStyle = '#ff8a28';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(mx(245), my(505), 54 * sc, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(mx(245), my(505), 32 * sc, 0, Math.PI * 2); ctx.stroke();

  [[192, 244], [298, 244], [245, 336]].forEach(([bx, by]) => {
    ctx.beginPath(); ctx.arc(mx(bx), my(by), 26 * sc, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 72, 48, 0.35)'; ctx.fill();
    ctx.strokeStyle = '#ff6a40'; ctx.lineWidth = 1.6; ctx.stroke();
  });

  // Flippers (2 Lower + 3rd Upper Glass Gantry) + Center MAG-POST
  ctx.fillStyle = 'rgba(44, 244, 255, 0.18)';
  ctx.strokeStyle = '#38f6ff';
  ctx.lineWidth = 1.6;
  ctx.fillRect(mx(342), my(374), 106 * sc, 112 * sc);
  ctx.strokeRect(mx(342), my(374), 106 * sc, 112 * sc);
  ctx.strokeStyle = '#38f6ff';
  ctx.lineWidth = 3.5;
  ctx.beginPath(); ctx.moveTo(mx(424), my(434)); ctx.lineTo(mx(374), my(462)); ctx.stroke();

  ctx.strokeStyle = '#ff4c3b';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(mx(152), my(788)); ctx.lineTo(mx(218), my(820)); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(mx(338), my(788)); ctx.lineTo(mx(272), my(820)); ctx.stroke();
  ctx.beginPath(); ctx.arc(mx(245), my(822), 12 * sc, 0, Math.PI * 2);
  ctx.fillStyle = '#00f4ff'; ctx.fill();

  // B1-B3 DRAIN MAP OVERLAY (dashed red-amber ball paths + bright glowing B1/B2/B3 markers!)
  const drains = (state && state.drainPoints && state.drainPoints.length > 0)
    ? state.drainPoints.slice(0, 3)
    : [
        { ball: 1, x: 36, y: 822, prevX: 54, prevY: 652 },
        { ball: 2, x: 245, y: 866, prevX: 256, prevY: 716 },
        { ball: 3, x: 454, y: 822, prevX: 432, prevY: 660 },
      ];
  const drainCols = ['#ff3b30', '#ff8c24', '#ff2ed4'];
  drains.forEach((dp, idx) => {
    const col = drainCols[idx % drainCols.length];
    const px0 = mx(dp.prevX ?? dp.x);
    const py0 = my(dp.prevY ?? (dp.y - 120));
    const px1 = mx(dp.x);
    const py1 = my(dp.y);
    ctx.save();
    ctx.setLineDash([4, 3]);
    ctx.strokeStyle = col;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(px0, py0);
    ctx.lineTo(px1, py1);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.arc(px1, py1, 10.5, 0, Math.PI * 2);
    ctx.fillStyle = col;
    ctx.shadowColor = col;
    ctx.shadowBlur = 10;
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();
    ctx.font = `900 8.8px ${UI_FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(`B${dp.ball || (idx + 1)}`, px1, py1 + 0.5);
    ctx.restore();
  });

  // 10 Numbered Gold Blueprint Callout Pins (1..10)
  const pins = [
    [1, 245, 76],   // Liquid Crucible
    [2, 114, 185],  // 3-Ball Vault Tube
    [3, 245, 134],  // H-E-L Rollovers
    [4, 245, 290],  // Tesla Bumpers
    [5, 62, 340],   // Spiral Sky-Ramp
    [6, 404, 412],  // Upper Gantry & 3rd Flipper
    [7, 245, 505],  // Solar Titan Boss
    [8, 52, 492],   // Drop Bank & Spin
    [9, 112, 676],  // Piston Slingshots
    [10, 245, 774], // Flippers & MAG-POST
  ];
  pins.forEach(([num, px, py]) => {
    const cx = mx(px);
    const cy = my(py);
    ctx.beginPath();
    ctx.arc(cx, cy, 8.5, 0, Math.PI * 2);
    ctx.fillStyle = '#ffca44';
    ctx.fill();
    ctx.lineWidth = 1.3;
    ctx.strokeStyle = '#0b101e';
    ctx.stroke();
    ctx.font = `900 8.5px ${UI_FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#0c0802';
    ctx.fillText(String(num), cx, cy + 0.5);
  });
  ctx.restore();
}

/**
 * FULL-BLEED 3-COLUMN "FOUNDRY LEDGER + WARM IVORY MEDALS + INTERACTIVE WORKSHOP + 10-ZONE TABLE BLUEPRINT"!
 */
function drawFoundryLedgerDashboard(ctx, state, mode, hover, outButtons) {
  const rules = state.rules;
  const rank = computeMasteryRank(rules.score);

  ctx.save();
  // Translucent dark backdrop letting the glowing 3D Foundry cabinet peek through the borders
  ctx.fillStyle = 'rgba(4, 7, 15, 0.76)';
  ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

  // TOP HEADER BAR (x=14, y=10, w=996, h=66)
  drawGlassCard(ctx, 14, 10, 996, 66, '#ffbf44', 0.92);

  ctx.textAlign = 'left';
  ctx.font = `900 10px ${UI_FONT}`;
  ctx.fillStyle = '#2af0d4';
  ctx.fillText('HELIOS FOUNDRY 3D · RUN LEDGER', 28, 28);

  ctx.font = `900 32px ${UI_FONT}`;
  ctx.fillStyle = '#fff0a8';
  ctx.shadowColor = '#ffaa24';
  ctx.shadowBlur = 12;
  ctx.fillText(rules.score.toLocaleString('en-US'), 28, 62);
  ctx.shadowBlur = 0;

  // Mastery Rank Badge (S · GRAND ARTIFICER)
  ctx.fillStyle = 'rgba(255, 196, 62, 0.18)';
  ctx.strokeStyle = rank.color;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.roundRect(244, 21, 184, 44, 8);
  ctx.fill();
  ctx.stroke();
  ctx.font = `900 22px ${UI_FONT}`;
  ctx.textAlign = 'center';
  ctx.fillStyle = rank.color;
  ctx.fillText(rank.grade, 266, 51);
  ctx.textAlign = 'left';
  ctx.font = `800 8.5px ${UI_FONT}`;
  ctx.fillStyle = '#a8c0e4';
  ctx.fillText('MASTERY RANK', 286, 36);
  ctx.font = `900 11.5px ${UI_FONT}`;
  ctx.fillStyle = '#ffffff';
  ctx.fillText(rank.title, 286, 54);

  // 3 Compact KPI Chips
  [
    ['TURBINES', `${rules.bumperHits}`, '#ff5c44'],
    ['SKY-RAMPS', `${rules.rampShots}`, '#2af0d4'],
    ['PEAK HEAT', `${Math.round(rules.peakHeat * 100)}%`, '#ff8832'],
  ].forEach(([lbl, val, col], i) => {
    const kx = 442 + i * 116;
    ctx.fillStyle = 'rgba(12, 20, 38, 0.92)';
    ctx.strokeStyle = `${col}88`;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(kx, 21, 108, 44, 7);
    ctx.fill();
    ctx.stroke();
    ctx.font = `800 8px ${UI_FONT}`;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#92acd2';
    ctx.fillText(lbl, kx + 54, 35);
    ctx.font = `900 16px ${UI_FONT}`;
    ctx.fillStyle = col;
    ctx.fillText(val, kx + 54, 56);
  });

  drawPillButton(ctx, 'restart', 804, 21, 192, 44, 'FORGE AGAIN (SPACE)', true, '#ffbf44', hover, outButtons, 13);

  // =========================================================================
  // COLUMN 1 (x=14, w=322): SCORE BY MECHANIC BAR CHART + HALL OF FAME
  // =========================================================================
  drawGlassCard(ctx, 14, 84, 322, 268, '#ffbf44', 0.92);
  ctx.textAlign = 'left';
  ctx.font = `900 13px ${UI_FONT}`;
  ctx.fillStyle = '#ffca52';
  ctx.fillText('SCORE BY MECHANIC', 28, 107);

  const sbm = rules.scoreByMechanic;
  const rows = [
    ['SKY-RAMPS', sbm.ramps, '#2af0d4'],
    ['SOLAR TITAN & VAULT', sbm.vault, '#38f6ff'],
    ['TESLA BUMPERS', sbm.bumpers, '#ff5448'],
    ['FORGE POT BANKS', sbm.banks, '#ffe052'],
    ['DROP & SPINNER', sbm.targets, '#ff9438'],
    ['BOSS & JACKPOTS', sbm.jackpots, '#ff52dc'],
  ];
  const maxVal = Math.max(100000, ...rows.map((r) => r[1]));
  rows.forEach(([name, val, col], i) => {
    const ry = 122 + i * 36.5;
    ctx.font = `900 10.6px ${UI_FONT}`;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#eef5ff';
    ctx.fillText(name, 28, ry + 9);
    ctx.font = `900 11.5px ${MONO_FONT}`;
    ctx.textAlign = 'right';
    ctx.fillStyle = col;
    ctx.fillText(val.toLocaleString('en-US'), 322, ry + 9);

    // Track + Glowing Fill Bar
    ctx.fillStyle = 'rgba(18, 28, 52, 0.94)';
    ctx.beginPath();
    ctx.roundRect(28, ry + 15, 294, 13, 4);
    ctx.fill();
    const fillW = Math.max(10, (val / maxVal) * 294);
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.roundRect(28, ry + 15, fillW, 13, 4);
    ctx.fill();
  });

  // Bottom of Column 1: HALL OF FAME (y=360..628)
  drawGlassCard(ctx, 14, 360, 322, 268, '#2af0d4', 0.92);
  ctx.textAlign = 'left';
  ctx.font = `900 13px ${UI_FONT}`;
  ctx.fillStyle = '#38f6e4';
  ctx.fillText('HALL OF FAME', 28, 383);

  const merged = [
    ...state.hallOfFame.map((e) => ({ ...e, isCurrent: false })),
    { tag: 'YOU', score: rules.score, mode: `${getMultiplier(rules)}X`, isCurrent: true },
  ]
    .sort((a, b) => b.score - a.score)
    .slice(0, 4);
  const medals = ['#ffd65c', '#dce6f5', '#e09152', '#7a94bd'];
  merged.forEach((row, i) => {
    const ry = 394 + i * 47;
    ctx.fillStyle = row.isCurrent ? 'rgba(255, 196, 62, 0.22)' : 'rgba(14, 22, 42, 0.85)';
    ctx.strokeStyle = row.isCurrent ? '#ffbf44' : 'rgba(80, 110, 155, 0.35)';
    ctx.lineWidth = row.isCurrent ? 1.8 : 1;
    ctx.beginPath();
    ctx.roundRect(26, ry, 298, 39, 7);
    ctx.fill();
    ctx.stroke();
    ctx.font = `900 13px ${UI_FONT}`;
    ctx.textAlign = 'left';
    ctx.fillStyle = medals[i];
    ctx.fillText(`#${i + 1}  ${row.tag}`, 38, ry + 24);
    ctx.font = `900 14px ${MONO_FONT}`;
    ctx.textAlign = 'right';
    ctx.fillStyle = row.isCurrent ? '#ffffff' : '#d2e2fa';
    ctx.fillText(row.score.toLocaleString('en-US'), 312, ry + 24);
  });

  ctx.font = `800 9.5px ${UI_FONT}`;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#9db6db';
  ctx.fillText(`VAULT BANKS: ${rules.vaultBanks}  ·  MAX COMBO: x${Math.max(1, rules.maxCombo)}  ·  MULT: ${getMultiplier(rules)}X`, 175, 608);

  // =========================================================================
  // COLUMN 2 (x=348, w=328): WARM IVORY FOUNDRY MEDALS LEDGER + INTERACTIVE WORKSHOP
  // =========================================================================
  // High-Contrast Warm Ivory/Cream Art-Deco Parchment Ledger (y=84..334)
  ctx.save();
  ctx.fillStyle = '#f4ead2';
  ctx.beginPath();
  ctx.roundRect(348, 84, 328, 250, 9);
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#c48d2c';
  ctx.stroke();
  ctx.lineWidth = 1.2;
  ctx.strokeStyle = '#704912';
  ctx.beginPath();
  ctx.roundRect(354, 90, 316, 238, 6);
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.font = `900 13px ${UI_FONT}`;
  ctx.fillStyle = '#241404';
  ctx.fillText('FOUNDRY INGOTS & MEDALS', 364, 112);

  // Ingots Balance Gold Seal
  ctx.fillStyle = '#241404';
  ctx.beginPath();
  ctx.roundRect(558, 96, 102, 22, 5);
  ctx.fill();
  ctx.font = `900 10px ${UI_FONT}`;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe074';
  ctx.fillText(`INGOTS: ${state.forgeIngots}`, 609, 110.5);

  const ledgerItems = [
    ['MOLTEN INGOTS', `x${Math.max(1, state.runIngotsEarned || 14)}`, '#c85a08', 'FORGED'],
    ['ASTROLABE CORES', `x${Math.max(1, rules.vaultBanks)}`, '#0b7892', 'UNLOCKED'],
    ['OVERDRIVE SEALS', `x${Math.max(1, rules.overdriveTriggers || 3)}`, '#b82414', '4.0X HEAT'],
    ['SKY-RAMP CRESTS', `x${Math.max(1, rules.rampShots)}`, '#147a6c', 'ELEVATED'],
    ['TESLA MEDALLIONS', `x${Math.max(1, Math.floor(rules.bumperHits / 8))}`, '#8a4c08', 'OVERLOAD'],
    ['JACKPOT CROWNS', `x${Math.max(1, rules.jackpotsScored)}`, '#8a147c', 'MULTIBALL'],
  ];
  ledgerItems.forEach(([title, count, col, sub], idx) => {
    const colIdx = idx % 2;
    const rowIdx = Math.floor(idx / 2);
    const tx = 364 + colIdx * 150;
    const ty = 128 + rowIdx * 64;
    ctx.fillStyle = '#e8d8b6';
    ctx.strokeStyle = '#b48234';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(tx, ty, 144, 56, 6);
    ctx.fill();
    ctx.stroke();

    // Art-Deco colored medallion emblem circle
    ctx.beginPath();
    ctx.arc(tx + 20, ty + 28, 12, 0, Math.PI * 2);
    ctx.fillStyle = col;
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = '#fff5d6';
    ctx.stroke();
    ctx.font = `900 9.5px ${UI_FONT}`;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(count, tx + 20, ty + 31.5);

    ctx.textAlign = 'left';
    ctx.font = `900 9px ${UI_FONT}`;
    ctx.fillStyle = '#1c1004';
    ctx.fillText(title, tx + 38, ty + 24);
    ctx.font = `800 8px ${UI_FONT}`;
    ctx.fillStyle = '#684718';
    ctx.fillText(sub, tx + 38, ty + 40);
  });
  ctx.restore();

  // Interactive FOUNDRY WORKSHOP Card (y=342..628 — 4 REAL clickable persistent upgrades!)
  drawGlassCard(ctx, 348, 342, 328, 286, '#ffbf44', 0.92);
  ctx.textAlign = 'left';
  ctx.font = `900 13px ${UI_FONT}`;
  ctx.fillStyle = '#ffca52';
  ctx.fillText('FOUNDRY WORKSHOP', 362, 364);
  ctx.font = `800 8.8px ${UI_FONT}`;
  ctx.textAlign = 'right';
  ctx.fillStyle = '#9db6db';
  ctx.fillText('CLICK TO INSTALL', 662, 364);

  WORKSHOP_UPGRADES.forEach((upg, i) => {
    const uy = 376 + i * 61;
    const owned = Boolean(state.workshopOwned[upg.id]);
    const canAfford = !owned && state.forgeIngots >= upg.cost;

    ctx.fillStyle = owned ? 'rgba(26, 56, 46, 0.85)' : 'rgba(13, 21, 40, 0.90)';
    ctx.strokeStyle = owned ? '#36f49e' : canAfford ? `${upg.accent}aa` : 'rgba(80, 100, 138, 0.45)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(360, uy, 304, 53, 7);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.font = `900 10.5px ${UI_FONT}`;
    ctx.fillStyle = owned ? '#58ffba' : upg.accent;
    ctx.fillText(upg.name, 372, uy + 20);
    ctx.font = `700 9px ${UI_FONT}`;
    ctx.fillStyle = '#c8daf4';
    ctx.fillText(upg.desc, 372, uy + 38);

    if (owned) {
      ctx.fillStyle = '#26d884';
      ctx.beginPath();
      ctx.roundRect(574, uy + 13, 80, 26, 5);
      ctx.fill();
      ctx.font = `900 9px ${UI_FONT}`;
      ctx.textAlign = 'center';
      ctx.fillStyle = '#061a10';
      ctx.fillText('INSTALLED', 614, uy + 29);
    } else {
      drawPillButton(
        ctx, `buy_upgrade:${upg.id}`, 574, uy + 13, 80, 26,
        `BUY · ${upg.cost} ING`, canAfford, upg.accent, hover, outButtons, 8.8
      );
    }
  });

  // =========================================================================
  // COLUMN 3 (x=688, w=322): 10-ZONE VECTOR TABLE BLUEPRINT + B1-B3 DRAIN MAP!
  // =========================================================================
  drawGlassCard(ctx, 688, 84, 322, 544, '#2af0d4', 0.93);
  ctx.textAlign = 'left';
  ctx.font = `900 12.8px ${UI_FONT}`;
  ctx.fillStyle = '#38f6e4';
  ctx.fillText('BLUEPRINT + DRAIN MAP', 702, 107);
  ctx.font = `900 9.5px ${UI_FONT}`;
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ff6a44';
  ctx.fillText('B1 · B2 · B3', 996, 107);

  drawTableBlueprintSchematic(ctx, 700, 116, 298, 292, state);

  // Crisp B1-B3 Drain Map Summary Bar right under Blueprint
  ctx.fillStyle = 'rgba(255, 62, 48, 0.16)';
  ctx.strokeStyle = 'rgba(255, 96, 62, 0.72)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(700, 414, 298, 24, 5);
  ctx.fill();
  ctx.stroke();
  ctx.font = `900 9.6px ${MONO_FONT}`;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd2c4';
  ctx.fillText('DRAIN MAP: B1 L-OUT · B2 CENTER · B3 R-OUT', 849, 429.5);

  const zones = [
    '1. Liquid Crucible', '6. 3rd Flip Gantry',
    '2. 3-Ball Vault Tube', '7. Solar Titan Boss',
    '3. H-E-L Rollovers', '8. Drop & Spinner',
    '4. Tesla Bumpers', '9. Piston Slings',
    '5. Spiral Sky-Ramp', '10. Flippers & Post',
  ];
  zones.forEach((label, idx) => {
    const colIdx = idx % 2;
    const rowIdx = Math.floor(idx / 2);
    const lx = 702 + colIdx * 150;
    const ly = 458 + rowIdx * 23.5;
    ctx.font = `900 10.4px ${UI_FONT}`;
    ctx.textAlign = 'left';
    ctx.fillStyle = idx === 1 || idx === 3 || idx === 0 ? '#ffe484' : '#e6f0ff';
    ctx.fillText(label, lx, ly);
  });

  drawPillButton(ctx, 'cycle_camera', 702, 578, 294, 36, 'INSPECT 3D TABLE & REPLAY (C / R)', false, '#2af0d4', hover, outButtons, 10.6);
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
    const preset = CAMERA_PRESETS[state.cameraIndex] ?? CAMERA_PRESETS[0];
    const hover = options.hover ?? { x: -1, y: -1 };
    const buttons = [];

    if (screen === 'gameover') {
      drawFoundryLedgerDashboard(ctx, state, mode, hover, buttons);
      return buttons;
    }

    if ((preset.macro || (state.replayStatus && state.replayStatus.active)) && screen === 'play' && !options.showRules) {
      // 100% HUD-FREE Cinematic Replay / Macro View!
      drawMacroTelemetryStrip(ctx, state, mode, preset);
      return buttons;
    }

    drawTopLeftCards(ctx, state, mode);
    drawTopRightCards(ctx, state, mode, hover, buttons);
    drawSideMicroDocks(ctx, state, mode, hover, Boolean(options.audioMuted), buttons);

    if (options.showRules) drawRulesModal(ctx, mode, hover, buttons);
    else if (screen === 'title') drawTitleModal(ctx, state, mode, hover, buttons);
    else if (screen === 'paused') drawPauseModal(ctx, mode, hover, buttons);

    return buttons;
  }

  return { draw };
}
