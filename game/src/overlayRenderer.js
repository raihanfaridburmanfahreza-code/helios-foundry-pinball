// Full-game overlays: Title/Table Selector, Pause menu, and high-impact Game Over Summary
// built for razor-sharp legibility at both full 1024x640 resolution and 256x160 thumbnails.

import { LOGICAL_HEIGHT, LOGICAL_WIDTH, TABLES } from './config.js';
import { getMultiplier } from './rules.js';

const UI_FONT = '"Segoe UI", Arial, sans-serif';

function drawActionButton(ctx, id, x, y, w, h, label, primary, pal, hover, outButtons) {
  const isHovered = hover.x >= x && hover.x <= x + w && hover.y >= y && hover.y <= y + h;
  outButtons.push({ id, x, y, w, h });

  ctx.save();
  if (primary) {
    const grad = ctx.createLinearGradient(x, y, x, y + h);
    grad.addColorStop(0, isHovered ? '#fff2b2' : pal.brassBright);
    grad.addColorStop(1, isHovered ? '#f2b844' : pal.brassMid);
    ctx.fillStyle = grad;
    ctx.shadowColor = pal.artGold;
    ctx.shadowBlur = isHovered ? 18 : 10;
  } else {
    ctx.fillStyle = isHovered ? '#24365c' : '#141e35';
  }
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 8);
  ctx.fill();
  ctx.shadowBlur = 0;

  ctx.lineWidth = 2;
  ctx.strokeStyle = primary ? '#fff8dc' : isHovered ? pal.brassBright : pal.brassMid;
  ctx.stroke();

  ctx.font = `900 15px ${UI_FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = primary ? '#180f03' : '#edf4ff';
  ctx.fillText(label, x + w * 0.5, y + h * 0.5 + 0.5);
  ctx.restore();
}

export function drawTitleOverlay(ctx, state, hover) {
  const pal = state.table.palette;
  const buttons = [];
  const cardX = 104;
  const cardY = 120;
  const cardW = 516;
  const cardH = 392;

  ctx.save();
  ctx.fillStyle = 'rgba(6, 10, 20, 0.80)';
  ctx.beginPath();
  ctx.roundRect(cardX, cardY, cardW, cardH, 16);
  ctx.fill();
  ctx.lineWidth = 2.8;
  ctx.strokeStyle = pal.brassMid;
  ctx.stroke();

  ctx.fillStyle = pal.artGold;
  ctx.fillRect(cardX + 46, cardY + 24, cardW - 92, 2);

  ctx.font = `900 36px ${UI_FONT}`;
  ctx.textAlign = 'center';
  ctx.fillStyle = pal.brassBright;
  ctx.shadowColor = pal.artGold;
  ctx.shadowBlur = 16;
  ctx.fillText(state.table.name, cardX + cardW * 0.5, cardY + 70);
  ctx.shadowBlur = 0;

  ctx.font = `800 13px ${UI_FONT}`;
  ctx.fillStyle = '#9fd8f5';
  ctx.fillText(state.table.subtitle, cardX + cardW * 0.5, cardY + 96);

  const tabY = cardY + 124;
  const tabW = 214;
  const tabH = 74;
  for (let i = 0; i < TABLES.length; i += 1) {
    const tbl = TABLES[i];
    const tx = cardX + 34 + i * (tabW + 20);
    const selected = state.tableIndex === i;
    const hovered = hover.x >= tx && hover.x <= tx + tabW && hover.y >= tabY && hover.y <= tabY + tabH;
    buttons.push({ id: `select_table_${i}`, x: tx, y: tabY, w: tabW, h: tabH });

    ctx.fillStyle = selected ? '#1c2b4f' : hovered ? '#16223e' : '#0f172b';
    ctx.beginPath();
    ctx.roundRect(tx, tabY, tabW, tabH, 10);
    ctx.fill();
    ctx.lineWidth = selected ? 2.6 : 1.4;
    ctx.strokeStyle = selected ? tbl.palette.artGold : '#344970';
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(tx + 20, tabY + 26, 6, 0, Math.PI * 2);
    ctx.fillStyle = tbl.palette.artGold;
    ctx.fill();

    ctx.font = `900 13px ${UI_FONT}`;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(tbl.name, tx + 34, tabY + 30);

    ctx.font = `700 10.5px ${UI_FONT}`;
    ctx.fillStyle = '#9bb3d8';
    ctx.fillText(i === 0 ? 'Solar Forge Widebody' : 'Hydro Turbine Reactor', tx + 34, tabY + 50);
  }

  ctx.font = `700 12.5px ${UI_FONT}`;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#d9e7fa';
  ctx.fillText('Lock 3 Balls for Multiball  |  Shoot Elevated Ramps for Jackpots', cardX + cardW * 0.5, cardY + 234);

  if (state.bestScore > 0) {
    ctx.font = `800 13px ${UI_FONT}`;
    ctx.fillStyle = pal.brassBright;
    ctx.fillText(`HIGH SCORE: ${state.bestScore.toLocaleString('en-US')}`, cardX + cardW * 0.5, cardY + 264);
  }

  drawActionButton(ctx, 'start_game', cardX + 128, cardY + 292, 260, 48, 'LAUNCH PINBALL (SPACE)', true, pal, hover, buttons);

  ctx.font = `700 11px ${UI_FONT}`;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#8fa8cf';
  ctx.fillText('Z / Left & / / Right Flippers  |  Space Plunger  |  Shift Nudge', cardX + cardW * 0.5, cardY + 366);
  ctx.restore();
  return buttons;
}

export function drawPauseOverlay(ctx, state, hover) {
  const pal = state.table.palette;
  const buttons = [];
  const cardX = 182;
  const cardY = 184;
  const cardW = 360;
  const cardH = 254;

  ctx.save();
  ctx.fillStyle = 'rgba(4, 7, 15, 0.52)';
  ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

  ctx.fillStyle = 'rgba(8, 13, 26, 0.94)';
  ctx.beginPath();
  ctx.roundRect(cardX, cardY, cardW, cardH, 14);
  ctx.fill();
  ctx.lineWidth = 2.6;
  ctx.strokeStyle = pal.brassMid;
  ctx.stroke();

  ctx.font = `900 28px ${UI_FONT}`;
  ctx.textAlign = 'center';
  ctx.fillStyle = pal.brassBright;
  ctx.fillText('PAUSED', cardX + cardW * 0.5, cardY + 54);

  drawActionButton(ctx, 'resume_game', cardX + 60, cardY + 86, 240, 42, 'RESUME PLAY', true, pal, hover, buttons);
  drawActionButton(ctx, 'switch_table', cardX + 60, cardY + 138, 240, 38, 'SWITCH TABLE', false, pal, hover, buttons);
  drawActionButton(ctx, 'restart', cardX + 60, cardY + 186, 240, 38, 'NEW GAME', false, pal, hover, buttons);
  ctx.restore();
  return buttons;
}

export function drawGameOverOverlay(ctx, state, hover) {
  const pal = state.table.palette;
  const rules = state.rules;
  const buttons = [];
  const cardW = 556;
  const cardH = 492;
  // Center cleanly over the 70%-width pinball cabinet so right-hand DMD stays 100% unobstructed!
  const cardX = 84;
  const cardY = Math.round((LOGICAL_HEIGHT - cardH) * 0.5);

  ctx.save();
  // Dim cabinet strongly behind results card, and gently soften right backbox so card dominates
  ctx.fillStyle = 'rgba(4, 7, 15, 0.62)';
  ctx.fillRect(0, 0, 720, LOGICAL_HEIGHT);
  ctx.fillStyle = 'rgba(4, 7, 15, 0.34)';
  ctx.fillRect(720, 0, LOGICAL_WIDTH - 720, LOGICAL_HEIGHT);

  ctx.fillStyle = 'rgba(9, 14, 28, 0.95)';
  ctx.beginPath();
  ctx.roundRect(cardX, cardY, cardW, cardH, 18);
  ctx.fill();
  ctx.lineWidth = 3.2;
  ctx.strokeStyle = pal.brassMid;
  ctx.stroke();

  // Header & New High Score Ribbon
  ctx.font = `900 40px ${UI_FONT}`;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff6b57';
  ctx.fillText('GAME OVER', cardX + cardW * 0.5, cardY + 54);

  if (state.isNewBest) {
    ctx.fillStyle = pal.artGold;
    ctx.beginPath();
    ctx.roundRect(cardX + cardW * 0.5 - 108, cardY + 68, 216, 28, 7);
    ctx.fill();
    ctx.font = `900 13.5px ${UI_FONT}`;
    ctx.fillStyle = '#191003';
    ctx.fillText('NEW HIGH SCORE!', cardX + cardW * 0.5, cardY + 87);
  } else {
    ctx.font = `800 13px ${UI_FONT}`;
    ctx.fillStyle = '#9bb4da';
    ctx.fillText(`${state.table.name}  |  BEST ${state.bestScore.toLocaleString('en-US')}`, cardX + cardW * 0.5, cardY + 84);
  }

  // Commanding Final Score Plaque (crisp even at 256x160 thumbnail scale!)
  ctx.fillStyle = '#0c1428';
  ctx.strokeStyle = pal.artGold;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(cardX + 36, cardY + 110, cardW - 72, 86, 12);
  ctx.fill();
  ctx.stroke();

  ctx.font = `800 12px ${UI_FONT}`;
  ctx.fillStyle = '#9eb6db';
  ctx.fillText('FINAL SCORE', cardX + cardW * 0.5, cardY + 132);

  ctx.font = `900 46px ${UI_FONT}`;
  ctx.fillStyle = pal.brassBright;
  ctx.shadowColor = pal.artGold;
  ctx.shadowBlur = 14;
  ctx.fillText(rules.score.toLocaleString('en-US'), cardX + cardW * 0.5, cardY + 180);
  ctx.shadowBlur = 0;

  // 4 Large High-Contrast Stat Tiles (2x2 grid for crystal thumbnail readability!)
  const stats = [
    { label: 'BUMPER HITS', value: String(rules.bumperHits), color: pal.bumperPrimary },
    { label: 'ELEVATED RAMPS', value: String(rules.rampShots), color: pal.rampLeft },
    { label: 'JACKPOTS', value: String(rules.jackpotsScored), color: '#ffe066' },
    { label: 'COMBO & MULT', value: `x${Math.max(1, rules.maxCombo)}  ·  ${getMultiplier(rules)}X`, color: '#4ff0ff' },
  ];

  const gridX = cardX + 36;
  const gridY = cardY + 214;
  const colW = (cardW - 88) * 0.5;
  const rowH = 82;
  for (let i = 0; i < stats.length; i += 1) {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const sx = gridX + col * (colW + 16);
    const sy = gridY + row * (rowH + 14);
    const item = stats[i];

    ctx.fillStyle = '#121d38';
    ctx.beginPath();
    ctx.roundRect(sx, sy, colW, rowH, 10);
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = '#30456e';
    ctx.stroke();

    ctx.font = `800 12px ${UI_FONT}`;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#9db7de';
    ctx.fillText(item.label, sx + 18, sy + 26);

    ctx.font = `900 30px ${UI_FONT}`;
    ctx.fillStyle = item.color;
    ctx.fillText(item.value, sx + 18, sy + 64);
  }

  // Primary Action Buttons
  const btnY = cardY + cardH - 72;
  drawActionButton(ctx, 'restart', cardX + 36, btnY, 236, 48, 'PLAY AGAIN (SPACE)', true, pal, hover, buttons);
  drawActionButton(ctx, 'switch_table', cardX + cardW - 272, btnY, 236, 48, 'SWITCH TABLE', false, pal, hover, buttons);
  ctx.restore();
  return buttons;
}
