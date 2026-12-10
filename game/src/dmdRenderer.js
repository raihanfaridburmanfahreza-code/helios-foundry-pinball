// Authentic Dot-Matrix Display (DMD) LED Scoreboard, Backglass Segmented-LED Mission Matrix,
// Multiplier Ladder, Mechanical Tilt Pendulum Gauge, and Compact Hardware Control Strip.

import { MULTIPLIER_STEPS, TILT_WARNING_LIMIT } from './config.js';
import { CONSOLE_VIEW } from './projection.js';
import { getMultiplier } from './rules.js';

const UI_FONT = '"Segoe UI", Arial, sans-serif';

// Compact 5x7 LED bitmap glyphs (5-bit rows packed as hex strings to keep dossier lean)
const FONT_ROWS = {
  '0': 'e11131519110e', '1': '40c040404040e', '2': 'e11010608101f', '3': '1e01010e01011e',
  '4': '2060a121f0202', '5': '1f101e0101110e', '6': 'e101e1111110e', '7': '1f010204080808',
  '8': 'e11110e11110e', '9': 'e11110f01020c', A: 'e11111f111111', B: '1e11111e11111e',
  C: 'f10101010100f', D: '1e11111111111e', E: '1f10101e10101f', F: '1f10101e101010',
  G: 'f10101711110e', H: '1111111f111111', I: 'e04040404040e', J: '702020212120c',
  K: '11121418141211', L: '1010101010101f', M: '111b1515111111', N: '11191513111111',
  O: 'e11111111110e', P: '1e11111e101010', Q: 'e11111115120d', R: '1e11111e141211',
  S: 'f10100e01011e', T: '1f040404040404', U: '1111111111110e', V: '11111111110a04',
  W: '11111115151b11', X: '11110a040a1111', Y: '11110a04040404', Z: '1f01020408101f',
  '!': '4040404040004', '+': '004041f040400', '-': '000001f000000', '/': '1020204080810',
  ',': '0000000040408', '.': '0000000000606', ':': '0040400040400', ' ': '0000000000000',
};

function decodeGlyph(ch) {
  const raw = FONT_ROWS[ch] ?? FONT_ROWS[' '];
  const padded = raw.length === 13 ? `0${raw}` : raw;
  const rows = new Array(7);
  for (let i = 0; i < 7; i += 1) {
    rows[i] = Number.parseInt(padded.slice(i * 2, i * 2 + 2), 16);
  }
  return rows;
}

const GLYPH_CACHE = Object.create(null);

function drawDmdText(ctx, text, centerX, topY, pitch, color, glowColor) {
  const upper = String(text).toUpperCase();
  const charStep = 6 * pitch;
  const totalWidth = upper.length * charStep - pitch;
  const startX = centerX - totalWidth * 0.5;
  const dotR = pitch * 0.42;

  ctx.save();
  ctx.fillStyle = color;
  ctx.shadowColor = glowColor;
  ctx.shadowBlur = pitch * 2.1;
  ctx.beginPath();
  for (let c = 0; c < upper.length; c += 1) {
    const ch = upper[c];
    const rows = GLYPH_CACHE[ch] ?? (GLYPH_CACHE[ch] = decodeGlyph(ch));
    const gx = startX + c * charStep;
    for (let row = 0; row < 7; row += 1) {
      const bits = rows[row];
      if (bits === 0) continue;
      for (let col = 0; col < 5; col += 1) {
        if (bits & (16 >> col)) {
          const dx = gx + col * pitch + dotR;
          const dy = topY + row * pitch + dotR;
          ctx.moveTo(dx + dotR, dy);
          ctx.arc(dx, dy, dotR, 0, Math.PI * 2);
        }
      }
    }
  }
  ctx.fill();
  ctx.restore();
}

function drawDmdPanel(ctx, state, x, y, w, h) {
  const pal = state.table.palette;
  const rules = state.rules;
  const banner = rules.dmdBanner;
  const mult = getMultiplier(rules);

  ctx.save();
  ctx.fillStyle = pal.dmdBg;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 8);
  ctx.fill();
  ctx.lineWidth = 2.4;
  ctx.strokeStyle = pal.brassMid;
  ctx.stroke();

  // Physical unlit LED diffuser dot matrix background
  ctx.fillStyle = pal.dmdDim;
  ctx.beginPath();
  for (let gx = x + 7; gx < x + w - 5; gx += 6) {
    for (let gy = y + 7; gy < y + h - 5; gy += 6) {
      ctx.moveTo(gx + 1.35, gy);
      ctx.arc(gx, gy, 1.35, 0, Math.PI * 2);
    }
  }
  ctx.fill();

  const cx = x + w * 0.5;
  const showBanner = banner.timer > 0 && banner.title.length > 0;
  const scoreStr = rules.score.toLocaleString('en-US');

  if (showBanner) {
    const bannerColor =
      banner.accent === 'red' ? '#ff5847' : banner.accent === 'cyan' ? '#4ff0ff' : pal.dmdBright;
    const bannerGlow =
      banner.accent === 'red' ? '#ff3322' : banner.accent === 'cyan' ? '#16c8ff' : pal.dmdPrimary;

    // Animated LED marquee border dots along top rail
    const dotPhase = Math.floor(state.time * 12);
    ctx.fillStyle = bannerColor;
    for (let i = 0; i < 20; i += 1) {
      if ((i + dotPhase) % 2 !== 0) continue;
      const bx = x + 12 + (i / 19) * (w - 24);
      ctx.beginPath();
      ctx.arc(bx, y + 9, 2, 0, Math.PI * 2);
      ctx.fill();
    }

    const titlePitch = banner.title.length > 12 ? 2.8 : 3.5;
    drawDmdText(ctx, banner.title, cx, y + 18, titlePitch, bannerColor, bannerGlow);
    if (banner.subtitle) {
      const subPitch = banner.subtitle.length > 16 ? 2.0 : 2.3;
      drawDmdText(ctx, banner.subtitle, cx, y + 50, subPitch, pal.dmdPrimary, pal.dmdPrimary);
    }
    const scorePitch = scoreStr.length > 9 ? 3.2 : 3.8;
    drawDmdText(ctx, scoreStr, cx, y + 74, scorePitch, pal.dmdBright, pal.dmdPrimary);
  } else {
    const topLabel = rules.multiballActive
      ? '3-BALL MULTIBALL'
      : rules.comboCount >= 2
        ? `COMBO X${rules.comboCount}`
        : state.table.name;
    drawDmdText(ctx, topLabel, cx, y + 14, 2.2, pal.dmdPrimary, pal.dmdPrimary);

    const scorePitch = scoreStr.length > 9 ? 3.9 : 4.6;
    drawDmdText(ctx, scoreStr, cx, y + 40, scorePitch, pal.dmdBright, pal.dmdPrimary);
  }

  // Persistent LED footer bar: ALWAYS displays BALL X/3 and MULT YX cleanly!
  ctx.fillStyle = `${pal.dmdPrimary}55`;
  ctx.fillRect(x + 12, y + h - 29, w - 24, 1.4);
  drawDmdText(ctx, `BALL ${state.ballNumber}/${state.ballsTotal}`, x + 66, y + h - 22, 2.2, pal.dmdPrimary, pal.dmdPrimary);
  drawDmdText(ctx, `MULT ${mult}X`, x + w - 62, y + h - 22, 2.2, pal.dmdBright, pal.dmdPrimary);

  // Subtle top glass reflection
  const sheen = ctx.createLinearGradient(x, y, x, y + h * 0.4);
  sheen.addColorStop(0, 'rgba(255, 255, 255, 0.08)');
  sheen.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = sheen;
  ctx.beginPath();
  ctx.roundRect(x + 2, y + 2, w - 4, h * 0.4, 6);
  ctx.fill();
  ctx.restore();
}

function drawSegmentedLedBar(ctx, x, y, w, h, ratio, color) {
  const segCount = 10;
  const gap = 3;
  const segW = (w - gap * (segCount - 1)) / segCount;
  const litCount = Math.round(ratio * segCount);
  for (let i = 0; i < segCount; i += 1) {
    const sx = x + i * (segW + gap);
    const isLit = i < litCount;
    ctx.fillStyle = isLit ? color : '#0c1528';
    ctx.beginPath();
    ctx.roundRect(sx, y, segW, h, 2);
    ctx.fill();
    if (!isLit) {
      ctx.strokeStyle = 'rgba(72, 95, 138, 0.35)';
      ctx.lineWidth = 0.8;
      ctx.stroke();
    }
  }
}

function drawBackglassMissions(ctx, state, x, y, w, h) {
  const pal = state.table.palette;
  const rules = state.rules;
  const mult = getMultiplier(rules);

  ctx.save();
  const bg = ctx.createLinearGradient(x, y, x, y + h);
  bg.addColorStop(0, '#121c36');
  bg.addColorStop(0.55, '#0c1428');
  bg.addColorStop(1, '#080e1e');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 8);
  ctx.fill();
  ctx.lineWidth = 1.8;
  ctx.strokeStyle = `${pal.brassMid}aa`;
  ctx.stroke();

  // Backbox Table Nameplate & High Score
  ctx.font = `900 13px ${UI_FONT}`;
  ctx.textAlign = 'left';
  ctx.fillStyle = pal.brassBright;
  ctx.fillText(state.table.name, x + 12, y + 23);

  ctx.font = `800 10.5px ${UI_FONT}`;
  ctx.textAlign = 'right';
  ctx.fillStyle = '#9bb5dc';
  ctx.fillText(`HI ${state.bestScore.toLocaleString('en-US')}`, x + w - 12, y + 22);

  // Brass divider rule
  ctx.fillStyle = `${pal.brassMid}55`;
  ctx.fillRect(x + 12, y + 32, w - 24, 1.2);

  // 3 Physical Reactor Lock LED Sockets (all 3 glow gold/cyan during Multiball!)
  const lockY = y + 58;
  ctx.font = `800 10.5px ${UI_FONT}`;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#b4c9e8';
  ctx.fillText('REACTOR LOCK', x + 12, lockY + 4);

  for (let i = 0; i < 3; i += 1) {
    const ox = x + w - 92 + i * 36;
    const isLit = rules.multiballActive || rules.lockedBalls > i;
    const isReady = !rules.multiballActive && rules.lockLit && rules.lockedBalls === i;
    const orbCol = rules.multiballActive ? '#ffe055' : '#3be8ff';
    ctx.beginPath();
    ctx.arc(ox, lockY, 12, 0, Math.PI * 2);
    ctx.fillStyle = isLit ? orbCol : isReady ? '#274263' : '#0d1527';
    if (isLit) {
      ctx.shadowColor = orbCol;
      ctx.shadowBlur = 12;
    }
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = isLit ? '#ffffff' : isReady ? '#3be8ff' : '#384b6e';
    ctx.stroke();

    ctx.font = `900 10px ${UI_FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = isLit ? '#09121a' : '#8ea7cc';
    ctx.fillText(`${i + 1}`, ox, lockY + 0.5);
  }
  ctx.textBaseline = 'alphabetic';

  // 4 Original Mission Rows with Segmented Physical LED Bars
  const missions = [
    {
      label: state.table.missionNames.bumpers,
      ratio: Math.min(1, rules.bumperHits / rules.bumperMissionTarget),
      detail: rules.bumperMissionDone ? 'LIT' : `${rules.bumperHits}/${rules.bumperMissionTarget}`,
      color: pal.bumperPrimary,
      done: rules.bumperMissionDone,
    },
    {
      label: state.table.missionNames.drops,
      ratio: rules.dropBankClears > 0 ? 1 : state.dropTargetsDown.filter(Boolean).length / 3,
      detail: rules.dropBankClears > 0 ? `${rules.dropBankClears}X` : `${state.dropTargetsDown.filter(Boolean).length}/3`,
      color: pal.dropColor,
      done: rules.dropBankClears > 0,
    },
    {
      label: state.table.missionNames.ramps,
      ratio: Math.min(1, rules.rampShots / 3),
      detail: `${rules.rampShots} SHOTS`,
      color: pal.rampLeft,
      done: rules.rampShots >= 3,
    },
    {
      label: state.table.missionNames.multiball,
      ratio: rules.multiballActive ? 1 : rules.lockedBalls / 3,
      detail: rules.multiballActive ? 'ACTIVE!' : `${rules.lockedBalls}/3`,
      color: '#ffd24c',
      done: rules.multiballActive || rules.jackpotsScored > 0,
    },
  ];

  const rowStartY = y + 92;
  const rowGap = 44;
  for (let i = 0; i < missions.length; i += 1) {
    const m = missions[i];
    const ry = rowStartY + i * rowGap;

    ctx.beginPath();
    ctx.arc(x + 19, ry + 6, 4.8, 0, Math.PI * 2);
    ctx.fillStyle = m.done ? m.color : '#17233c';
    if (m.done) {
      ctx.shadowColor = m.color;
      ctx.shadowBlur = 9;
    }
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = m.done ? '#ffffff' : '#4a5f85';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.font = `800 11px ${UI_FONT}`;
    ctx.textAlign = 'left';
    ctx.fillStyle = m.done ? '#ffffff' : '#c6d6ee';
    ctx.fillText(m.label, x + 31, ry + 10);

    ctx.font = `800 10.5px ${UI_FONT}`;
    ctx.textAlign = 'right';
    ctx.fillStyle = m.done ? m.color : '#8da5ca';
    ctx.fillText(m.detail, x + w - 12, ry + 10);

    drawSegmentedLedBar(ctx, x + 31, ry + 17, w - 43, 9, m.ratio, m.color);
  }

  // Multiplier Ladder Bar (2X 3X 4X 6X 8X)
  const ladY = y + h - 62;
  const steps = MULTIPLIER_STEPS.slice(1);
  const cellW = (w - 24 - (steps.length - 1) * 5) / steps.length;
  for (let i = 0; i < steps.length; i += 1) {
    const val = steps[i];
    const cx = x + 12 + i * (cellW + 5);
    const lit = mult >= val;
    ctx.fillStyle = lit ? pal.artGold : '#10192e';
    if (lit) {
      ctx.shadowColor = pal.artGold;
      ctx.shadowBlur = 8;
    }
    ctx.beginPath();
    ctx.roundRect(cx, ladY, cellW, 22, 4);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = lit ? '#fff5cf' : '#2d3f63';
    ctx.stroke();

    ctx.font = `900 11px ${UI_FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = lit ? '#160e03' : '#7189b0';
    ctx.fillText(`${val}X`, cx + cellW * 0.5, ladY + 11.5);
  }
  ctx.textBaseline = 'alphabetic';

  // Bottom Live Jackpot & Combo Readout Strip
  const footY = y + h - 14;
  const isSuper = rules.multiballActive && rules.superJackpotReady;
  const jpVal = isSuper ? 250 : Math.round(rules.jackpotValue / 1000);
  ctx.font = `900 11px ${UI_FONT}`;
  ctx.textAlign = 'left';
  ctx.fillStyle = rules.multiballActive ? '#ffe066' : '#95aed4';
  ctx.fillText(`${isSuper ? 'SUPER JP' : 'JACKPOT'} ${jpVal}K`, x + 12, footY);

  ctx.textAlign = 'right';
  ctx.fillStyle = rules.maxCombo >= 2 ? '#4ff0ff' : '#95aed4';
  ctx.fillText(`MAX COMBO x${Math.max(1, rules.maxCombo)}`, x + w - 12, footY);
  ctx.restore();
}

function drawApronControlsFooter(ctx, state, x, y, w, h, hover, audioMuted, isPaused) {
  const pal = state.table.palette;
  const rules = state.rules;
  const buttons = [];

  ctx.save();
  ctx.fillStyle = '#0c1222';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 8);
  ctx.fill();
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = `${pal.brassMid}88`;
  ctx.stroke();

  // Left: Compact Mechanical Tilt Pendulum Bob
  const pendX = x + 36;
  const pendTopY = y + 12;
  const pendLen = 28;
  const bobAngle = Math.max(-0.6, Math.min(0.6, rules.tiltSwing * 0.12));
  const bobX = pendX + Math.sin(bobAngle) * pendLen;
  const bobY = pendTopY + Math.cos(bobAngle) * pendLen;

  ctx.beginPath();
  ctx.arc(pendX, pendTopY + pendLen - 3, 16, 0, Math.PI * 2);
  ctx.strokeStyle = state.tilted ? '#ff3d2e' : rules.tiltWarnings > 0 ? '#ff9d2e' : `${pal.brassMid}88`;
  ctx.lineWidth = 1.8;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(pendX, pendTopY);
  ctx.lineTo(bobX, bobY);
  ctx.lineWidth = 1.8;
  ctx.strokeStyle = '#d8e3f2';
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(bobX, bobY, 5.2, 0, Math.PI * 2);
  ctx.fillStyle = state.tilted ? '#ff3d2e' : pal.brassBright;
  ctx.fill();

  for (let i = 0; i < TILT_WARNING_LIMIT; i += 1) {
    const lx = pendX - 11 + i * 11;
    const ly = y + 63;
    ctx.beginPath();
    ctx.arc(lx, ly, 3.2, 0, Math.PI * 2);
    ctx.fillStyle = rules.tiltWarnings > i ? '#ff4433' : '#1b2438';
    ctx.fill();
    ctx.strokeStyle = '#4e5f7d';
    ctx.lineWidth = 0.9;
    ctx.stroke();
  }

  // Right: Clean 2-Row Compact Keybind Reference
  const pairs = [
    ['Z /', 'FLIPPERS'],
    ['SPACE', 'PLUNGER'],
    ['SHIFT', 'NUDGE'],
  ];
  for (let i = 0; i < pairs.length; i += 1) {
    const ky = y + 14 + i * 19;
    ctx.fillStyle = '#19243d';
    ctx.strokeStyle = `${pal.brassMid}aa`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(x + 76, ky - 2, 52, 15, 3);
    ctx.fill();
    ctx.stroke();

    ctx.font = `900 9px ${UI_FONT}`;
    ctx.textAlign = 'center';
    ctx.fillStyle = pal.brassBright;
    ctx.fillText(pairs[i][0], x + 102, ky + 9);

    ctx.font = `700 10px ${UI_FONT}`;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#c8d8f0';
    ctx.fillText(pairs[i][1], x + 136, ky + 9);
  }

  // Bottom single-row beveled hardware buttons
  const specs = [
    { id: 'switch_table', label: 'TABLE' },
    { id: 'toggle_mute', label: audioMuted ? 'MUTE' : 'AUDIO' },
    { id: 'toggle_pause', label: isPaused ? 'PLAY' : 'PAUSE' },
    { id: 'restart', label: 'RESET' },
  ];
  const btnY = y + h - 32;
  const btnH = 24;
  const gap = 6;
  const btnW = (w - 20 - gap * (specs.length - 1)) / specs.length;

  for (let i = 0; i < specs.length; i += 1) {
    const bx = x + 10 + i * (btnW + gap);
    const hovered = hover.x >= bx && hover.x <= bx + btnW && hover.y >= btnY && hover.y <= btnY + btnH;
    buttons.push({ id: specs[i].id, x: bx, y: btnY, w: btnW, h: btnH });

    ctx.fillStyle = hovered ? pal.brassMid : '#18243d';
    ctx.beginPath();
    ctx.roundRect(bx, btnY, btnW, btnH, 5);
    ctx.fill();
    ctx.lineWidth = 1.3;
    ctx.strokeStyle = hovered ? '#ffffff' : pal.brassMid;
    ctx.stroke();

    ctx.font = `900 9.5px ${UI_FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = hovered ? '#120d04' : '#e5effd';
    ctx.fillText(specs[i].label, bx + btnW * 0.5, btnY + btnH * 0.5 + 0.5);
  }
  ctx.restore();
  return buttons;
}

export function drawRightConsole(ctx, state, hover, audioMuted, isPaused) {
  const pal = state.table.palette;
  const { x, y, width, height } = CONSOLE_VIEW;

  ctx.save();
  const boxGrad = ctx.createLinearGradient(x, y, x + width, y + height);
  boxGrad.addColorStop(0, '#182238');
  boxGrad.addColorStop(0.5, '#101728');
  boxGrad.addColorStop(1, '#0a0f1c');
  ctx.fillStyle = boxGrad;
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, 12);
  ctx.fill();
  ctx.lineWidth = 2.6;
  ctx.strokeStyle = pal.brassMid;
  ctx.stroke();

  const innerX = x + 10;
  const innerW = width - 20;

  drawDmdPanel(ctx, state, innerX, y + 10, innerW, 138);
  drawBackglassMissions(ctx, state, innerX, y + 156, innerW, 330);
  const buttons = drawApronControlsFooter(ctx, state, innerX, y + 494, innerW, 108, hover, audioMuted, isPaused);

  ctx.restore();
  return buttons;
}
