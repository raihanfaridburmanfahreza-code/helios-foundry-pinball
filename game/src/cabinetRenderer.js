// 2.5D pinball cabinet exterior, varnished wood/brass rails, distinct illustrated playfield
// murals (Helios Solar Foundry vs Abyssal Hydro Reactor), glowing inserts, drain & glass glare.

import { LOGICAL_HEIGHT, LOGICAL_WIDTH, MULTIPLIER_STEPS, PLAYFIELD_CENTER_X, TABLE_HEIGHT, TABLE_WIDTH } from './config.js';
import { projectPath, projectPoint } from './projection.js';
import { getMultiplier } from './rules.js';

const UI_FONT = '"Segoe UI", Arial, sans-serif';

function tracePoly(ctx, pts) {
  ctx.beginPath();
  ctx.moveTo(pts[0].sx, pts[0].sy);
  for (let i = 1; i < pts.length; i += 1) ctx.lineTo(pts[i].sx, pts[i].sy);
  ctx.closePath();
}

function drawLitInsert(ctx, x, y, rx, ry, color, lit, label = '', textColor = '#0c1018', pulse = 0) {
  const p = projectPoint(x, y, 0.5);
  const sRx = rx * p.scale;
  const sRy = ry * p.scale * 0.88;
  ctx.save();
  ctx.translate(p.sx, p.sy);

  ctx.beginPath();
  ctx.ellipse(0, 0, sRx + 2.2, sRy + 2.2, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#141b2a';
  ctx.fill();
  ctx.lineWidth = 1.4;
  ctx.strokeStyle = lit ? color : 'rgba(205, 175, 110, 0.42)';
  ctx.stroke();

  if (lit) {
    const g = ctx.createRadialGradient(0, 0, sRx * 0.15, 0, 0, sRx * (1.9 + pulse * 0.35));
    g.addColorStop(0, color);
    g.addColorStop(0.45, `${color}88`);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, sRx * (1.9 + pulse * 0.35), 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.beginPath();
  ctx.ellipse(0, 0, sRx, sRy, 0, 0, Math.PI * 2);
  if (lit) {
    const f = ctx.createRadialGradient(-sRx * 0.2, -sRy * 0.25, 1, 0, 0, sRx);
    f.addColorStop(0, '#ffffff');
    f.addColorStop(0.45, color);
    f.addColorStop(1, color);
    ctx.fillStyle = f;
  } else {
    ctx.fillStyle = 'rgba(15, 24, 44, 0.88)';
  }
  ctx.fill();

  if (label) {
    ctx.font = `900 ${Math.max(8, Math.round(sRy * 1.08))}px ${UI_FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = lit ? textColor : 'rgba(210, 224, 245, 0.5)';
    ctx.fillText(label, 0, 0.5);
  }
  ctx.restore();
}

function drawChevronArrow(ctx, x, y, angle, size, color, intensity) {
  const p = projectPoint(x, y, 1);
  const sc = size * p.scale;
  ctx.save();
  ctx.translate(p.sx, p.sy);
  ctx.rotate(angle + Math.PI * 0.5);
  ctx.beginPath();
  ctx.moveTo(0, -sc);
  ctx.lineTo(sc * 0.8, sc * 0.56);
  ctx.lineTo(0, sc * 0.18);
  ctx.lineTo(-sc * 0.8, sc * 0.56);
  ctx.closePath();

  if (intensity > 0.15) {
    ctx.shadowColor = color;
    ctx.shadowBlur = 13 * intensity;
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.45 + 0.55 * intensity;
  } else {
    ctx.fillStyle = 'rgba(22, 36, 62, 0.84)';
    ctx.globalAlpha = 0.85;
  }
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.lineWidth = 1.4;
  ctx.strokeStyle = intensity > 0.15 ? '#ffffff' : 'rgba(195, 215, 240, 0.35)';
  ctx.stroke();
  ctx.restore();
}

function drawHeliosArtwork(ctx, state) {
  const pal = state.table.palette;
  const cx = PLAYFIELD_CENTER_X;
  const cy = 508;
  const center = projectPoint(cx, cy, 0);

  // Rich Art-Deco sunburst rays across the obsidian-indigo deck
  for (let i = 0; i < 28; i += 1) {
    const a0 = (i / 28) * Math.PI * 2;
    const a1 = ((i + 0.42) / 28) * Math.PI * 2;
    const p1 = projectPoint(cx + Math.cos(a0) * 285, cy + Math.sin(a0) * 310, 0);
    const p2 = projectPoint(cx + Math.cos(a1) * 285, cy + Math.sin(a1) * 310, 0);
    ctx.beginPath();
    ctx.moveTo(center.sx, center.sy);
    ctx.lineTo(p1.sx, p1.sy);
    ctx.lineTo(p2.sx, p2.sy);
    ctx.closePath();
    ctx.fillStyle = i % 2 === 0 ? 'rgba(231, 180, 75, 0.12)' : 'rgba(30, 127, 152, 0.09)';
    ctx.fill();
  }

  // Ornate brass clockwork gear & concentric astrolabe rings
  const rings = [56, 102, 154, 212];
  for (let i = 0; i < rings.length; i += 1) {
    const r = rings[i];
    const pts = [];
    for (let s = 0; s < 44; s += 1) {
      const ang = (s / 44) * Math.PI * 2;
      const tooth = i === 1 && s % 2 === 0 ? 7 : 0;
      pts.push(projectPoint(cx + Math.cos(ang) * (r + tooth), cy + Math.sin(ang) * (r + tooth) * 0.96, 0));
    }
    tracePoly(ctx, pts);
    ctx.lineWidth = i === 1 ? 2.4 : 1.35;
    ctx.strokeStyle = i % 2 === 0 ? `${pal.artGold}62` : `${pal.artCopper}55`;
    ctx.stroke();
  }

  // Geometric Art-Deco Solar Compass Crest
  const crestPts = [];
  for (let i = 0; i < 24; i += 1) {
    const ang = (i / 24) * Math.PI * 2 + state.time * (state.rules.multiballActive ? 0.5 : 0.06);
    const rad = i % 2 === 0 ? 78 : 44;
    crestPts.push(projectPoint(cx + Math.cos(ang) * rad, cy + Math.sin(ang) * rad * 0.94, 0));
  }
  tracePoly(ctx, crestPts);
  ctx.fillStyle = state.rules.multiballActive ? 'rgba(255, 206, 84, 0.22)' : 'rgba(231, 180, 75, 0.13)';
  ctx.fill();
  ctx.lineWidth = 1.8;
  ctx.strokeStyle = `${pal.artGold}a8`;
  ctx.stroke();

  // Inner molten solar core emblem
  const medR = 39 * center.scale;
  const medGrad = ctx.createRadialGradient(center.sx, center.sy, 2, center.sx, center.sy, medR);
  medGrad.addColorStop(0, state.rules.multiballActive ? '#fff1a8' : '#f0bc52');
  medGrad.addColorStop(0.58, 'rgba(201, 111, 50, 0.45)');
  medGrad.addColorStop(1, 'rgba(8, 15, 32, 0.88)');
  ctx.beginPath();
  ctx.ellipse(center.sx, center.sy, medR, medR * 0.88, 0, 0, Math.PI * 2);
  ctx.fillStyle = medGrad;
  ctx.fill();
  ctx.lineWidth = 2.2;
  ctx.strokeStyle = pal.artGold;
  ctx.stroke();

  // Art-Deco upper arch filigree framing the pop bumper cluster
  for (const offset of [0, 14]) {
    const arc = [];
    for (let i = 0; i <= 26; i += 1) {
      const ang = Math.PI * 1.1 + (i / 26) * Math.PI * 0.8;
      arc.push(projectPoint(cx + Math.cos(ang) * (186 + offset), 296 + Math.sin(ang) * (166 + offset), 0));
    }
    ctx.beginPath();
    ctx.moveTo(arc[0].sx, arc[0].sy);
    for (let i = 1; i < arc.length; i += 1) ctx.lineTo(arc[i].sx, arc[i].sy);
    ctx.lineWidth = offset === 0 ? 2.2 : 1.2;
    ctx.strokeStyle = offset === 0 ? `${pal.artGold}68` : `${pal.artCopper}44`;
    ctx.stroke();
  }
}

function drawAbyssalArtwork(ctx, state) {
  const pal = state.table.palette;
  const cx = PLAYFIELD_CENTER_X;
  const cy = 508;
  const center = projectPoint(cx, cy, 0);

  // Subtle deep-sea bioluminescent caustic rings & depth contour waves
  for (let i = 0; i < 5; i += 1) {
    const r = 68 + i * 52;
    const pts = [];
    for (let s = 0; s < 48; s += 1) {
      const ang = (s / 48) * Math.PI * 2;
      const wave = Math.sin(ang * 6 + i * 1.1) * 6;
      pts.push(projectPoint(cx + Math.cos(ang) * (r + wave), cy + Math.sin(ang) * (r + wave) * 0.94, 0));
    }
    tracePoly(ctx, pts);
    ctx.lineWidth = i === 1 ? 2.6 : 1.3;
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(61, 245, 216, 0.22)' : 'rgba(255, 110, 100, 0.14)';
    ctx.stroke();
  }

  // Animated sonar radar sweep cone across the abyssal trench deck
  const sweepA = state.time * 0.9;
  const conePts = [center];
  for (let s = 0; s <= 10; s += 1) {
    const a = sweepA + (s / 10) * 0.65;
    conePts.push(projectPoint(cx + Math.cos(a) * 235, cy + Math.sin(a) * 225, 0));
  }
  tracePoly(ctx, conePts);
  ctx.fillStyle = 'rgba(61, 245, 216, 0.14)';
  ctx.fill();

  // 6-Blade Curved Hydro-Turbine Impeller Core (unmistakably distinct from Helios Sunburst!)
  for (let b = 0; b < 6; b += 1) {
    const baseA = (b / 6) * Math.PI * 2 + state.time * 0.25;
    const blade = [];
    for (let k = 0; k <= 8; k += 1) {
      const f = k / 8;
      const r = 24 + f * 96;
      const a = baseA + f * 0.72;
      blade.push(projectPoint(cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.94, 0));
    }
    for (let k = 8; k >= 0; k -= 1) {
      const f = k / 8;
      const r = 24 + f * 96;
      const a = baseA + f * 0.72 + 0.22 * (1 - f * 0.45);
      blade.push(projectPoint(cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.94, 0));
    }
    tracePoly(ctx, blade);
    ctx.fillStyle = b % 2 === 0 ? 'rgba(61, 245, 216, 0.2)' : 'rgba(44, 147, 171, 0.22)';
    ctx.fill();
    ctx.lineWidth = 1.4;
    ctx.strokeStyle = 'rgba(130, 250, 238, 0.55)';
    ctx.stroke();
  }

  // Riveted Bathysphere Porthole Reactor Hub
  const hubR = 42 * center.scale;
  const hubGrad = ctx.createRadialGradient(center.sx, center.sy, 2, center.sx, center.sy, hubR);
  hubGrad.addColorStop(0, '#c8fff8');
  hubGrad.addColorStop(0.45, '#24c8c0');
  hubGrad.addColorStop(0.85, '#092d3a');
  hubGrad.addColorStop(1, '#04141d');
  ctx.beginPath();
  ctx.ellipse(center.sx, center.sy, hubR, hubR * 0.88, 0, 0, Math.PI * 2);
  ctx.fillStyle = hubGrad;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = pal.brassMid;
  ctx.stroke();

  // Porthole bolts around bathysphere ring
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2;
    const bp = projectPoint(cx + Math.cos(a) * 46, cy + Math.sin(a) * 43, 0);
    ctx.beginPath();
    ctx.arc(bp.sx, bp.sy, 2.4 * bp.scale, 0, Math.PI * 2);
    ctx.fillStyle = '#cdf8ff';
    ctx.fill();
  }
}

function drawPlayfieldArtwork(ctx, state) {
  const pal = state.table.palette;
  ctx.save();
  if (state.table.id === 'helios') {
    drawHeliosArtwork(ctx, state);
  } else {
    drawAbyssalArtwork(ctx, state);
  }

  // Painted playfield title medallion beneath center core
  const titlePt = projectPoint(PLAYFIELD_CENTER_X, 582, 0);
  ctx.font = `900 ${Math.round(17 * titlePt.scale)}px ${UI_FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = `${pal.artGold}d8`;
  ctx.fillText(state.table.name, titlePt.sx, titlePt.sy);
  ctx.restore();
}

function drawPlayfieldInserts(ctx, state) {
  const pal = state.table.palette;
  const rules = state.rules;
  const t = state.time;
  const chase = (offset) => 0.35 + 0.65 * Math.max(0, Math.sin(t * 7.2 - offset));

  // Glowing ramp entry chase chevrons
  for (let rIdx = 0; rIdx < state.geometry.ramps.length; rIdx += 1) {
    const ramp = state.geometry.ramps[rIdx];
    const col = rules.multiballActive ? '#ffe055' : rIdx === 0 ? pal.rampLeft : pal.rampRight;
    const dx = Math.cos(ramp.arrowAngle);
    const dy = Math.sin(ramp.arrowAngle);
    for (let k = 0; k < 3; k += 1) {
      const dist = k * 24;
      const ax = ramp.arrowOrigin.x + dx * dist;
      const ay = ramp.arrowOrigin.y + dy * dist;
      drawChevronArrow(ctx, ax, ay, ramp.arrowAngle, 14, col, Math.max(state.rampFlashes[rIdx], chase(k * 0.9)));
    }
  }

  // Left Orbit Spinner & Reactor Vault guide arrows (clean spacing, zero label overlap!)
  drawChevronArrow(ctx, 34, 412, -Math.PI * 0.5, 13, pal.standupColor, chase(0.4));
  drawChevronArrow(ctx, 146, 272, -2.02, 12, rules.lockLit ? '#3be8ff' : pal.artGold, rules.lockLit ? chase(0) : 0.25);

  // Multiplier Lamp Arc (2X 3X 4X 6X 8X)
  const currentMult = getMultiplier(rules);
  const multValues = MULTIPLIER_STEPS.slice(1);
  for (let i = 0; i < multValues.length; i += 1) {
    const frac = i / (multValues.length - 1) - 0.5;
    const mx = PLAYFIELD_CENTER_X + frac * 176;
    const my = 628 + Math.abs(frac) * 32;
    const lit = currentMult >= multValues[i];
    drawLitInsert(ctx, mx, my, 15.5, 13.5, pal.artGold, lit, `${multValues[i]}X`, '#10141f', lit ? 0.3 : 0);
  }

  // 3 Reactor Lock Lamps (ALL 3 stay vividly lit during Multiball!)
  for (let i = 0; i < 3; i += 1) {
    const lx = PLAYFIELD_CENTER_X + (i - 1) * 44;
    const ly = 452;
    const lit = rules.multiballActive || rules.lockedBalls > i;
    const pulse = rules.multiballActive ? 0.35 + 0.35 * Math.sin(t * 10 + i) : 0.25;
    drawLitInsert(ctx, lx, ly, 15.5, 12.5, rules.multiballActive ? '#ffe055' : '#3be8ff', lit, `L${i + 1}`, '#06141d', lit ? pulse : 0);
  }

  // Upper 3 Rollover Lane Lamps (S-U-N / S-E-A)
  for (let i = 0; i < state.geometry.rollovers.length; i += 1) {
    const ro = state.geometry.rollovers[i];
    drawLitInsert(ctx, ro.x, ro.y, 16, 17, '#ffcf54', state.rolloverLit[i], state.table.rolloverLetters[i], '#181004', state.rolloverLit[i] ? 0.35 : 0);
  }

  // Left Outlane Laser Kickback Chevron Insert (sits cleanly inside outlane, no wall collision!)
  const kbLit = state.kickbackLit || state.kickbackFlash > 0.1;
  drawChevronArrow(ctx, state.geometry.kickback.x, state.geometry.kickback.y - 16, -Math.PI * 0.5, 11.5, '#3be8ff', kbLit ? 0.95 : 0.12);
  drawChevronArrow(ctx, state.geometry.kickback.x, state.geometry.kickback.y + 8, -Math.PI * 0.5, 10.5, '#ffe066', kbLit ? 0.78 : 0.1);

  // Center Drain BALL SAVE / SHOOT AGAIN Pulsing Shield Insert
  const saveActive = state.ballSaveTimer > 0 && !state.tilted;
  const saveBlink = state.ballSaveTimer > 3.5 ? 1 : Math.sin(t * 18) > 0 ? 1 : 0.25;
  const saveLit = saveActive && saveBlink > 0.5;
  drawLitInsert(
    ctx,
    state.geometry.ballSaveInsert.x,
    state.geometry.ballSaveInsert.y,
    29,
    15.5,
    '#ff4c3b',
    saveLit,
    saveActive ? 'SAVE' : 'DRAIN',
    '#ffffff',
    saveLit ? 0.5 : 0
  );
}

export function drawCabinetBase(ctx, state) {
  const pal = state.table.palette;

  // Deep studio arcade backdrop
  const bgGrad = ctx.createRadialGradient(362, 300, 40, 480, 320, 760);
  bgGrad.addColorStop(0, '#16223e');
  bgGrad.addColorStop(0.55, pal.bgOuter);
  bgGrad.addColorStop(1, '#04070e');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

  // Outer 3D Tapered Wooden Cabinet Frame (clean symmetrical shadow, no protruding triangles)
  const tl = projectPoint(-20, -14, 22);
  const tr = projectPoint(TABLE_WIDTH + 20, -14, 22);
  const br = projectPoint(TABLE_WIDTH + 22, TABLE_HEIGHT + 12, 20);
  const bl = projectPoint(-22, TABLE_HEIGHT + 12, 20);

  const baseTL = projectPoint(-28, -10, -4);
  const baseTR = projectPoint(TABLE_WIDTH + 28, -10, -4);
  const baseBR = projectPoint(TABLE_WIDTH + 28, TABLE_HEIGHT + 18, -6);
  const baseBL = projectPoint(-28, TABLE_HEIGHT + 18, -6);

  // Left & Right wood cabinet exterior flanks
  const leftWoodGrad = ctx.createLinearGradient(baseBL.sx, 0, bl.sx + 14, 0);
  leftWoodGrad.addColorStop(0, pal.woodDark);
  leftWoodGrad.addColorStop(0.55, pal.woodMid);
  leftWoodGrad.addColorStop(1, pal.woodHighlight);
  tracePoly(ctx, [baseTL, tl, bl, baseBL]);
  ctx.fillStyle = leftWoodGrad;
  ctx.fill();

  const rightWoodGrad = ctx.createLinearGradient(br.sx - 14, 0, baseBR.sx, 0);
  rightWoodGrad.addColorStop(0, pal.woodHighlight);
  rightWoodGrad.addColorStop(0.45, pal.woodMid);
  rightWoodGrad.addColorStop(1, pal.woodDark);
  tracePoly(ctx, [tr, baseTR, baseBR, br]);
  ctx.fillStyle = rightWoodGrad;
  ctx.fill();

  // Top & outer cabinet trim deck
  tracePoly(ctx, [tl, tr, br, bl]);
  const frameGrad = ctx.createLinearGradient(0, tl.sy, 0, bl.sy);
  frameGrad.addColorStop(0, pal.woodMid);
  frameGrad.addColorStop(0.5, pal.woodDark);
  frameGrad.addColorStop(1, pal.woodMid);
  ctx.fillStyle = frameGrad;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = pal.brassMid;
  ctx.stroke();

  // Recessed Obsidian/Lacquered Interior Playfield Deck
  const deckCorners = projectPath([
    { x: 4, y: 6 },
    { x: TABLE_WIDTH - 4, y: 6 },
    { x: TABLE_WIDTH - 4, y: TABLE_HEIGHT },
    { x: 4, y: TABLE_HEIGHT },
  ], 0);
  tracePoly(ctx, deckCorners);
  const deckGrad = ctx.createLinearGradient(0, deckCorners[0].sy, 0, deckCorners[2].sy);
  deckGrad.addColorStop(0, pal.deckTop);
  deckGrad.addColorStop(0.48, pal.deckMid);
  deckGrad.addColorStop(1, pal.deckBottom);
  ctx.fillStyle = deckGrad;
  ctx.fill();

  // Warm GI inner metallic wall reflections (gives genuine cabinet box depth!)
  const inTL = projectPoint(4, 6, 20);
  const inBL = projectPoint(4, TABLE_HEIGHT, 20);
  tracePoly(ctx, [inTL, deckCorners[0], deckCorners[3], inBL]);
  ctx.fillStyle = state.rules.multiballActive ? 'rgba(255, 210, 100, 0.28)' : 'rgba(255, 224, 155, 0.14)';
  ctx.fill();

  const inTR = projectPoint(TABLE_WIDTH - 4, 6, 20);
  const inBR = projectPoint(TABLE_WIDTH - 4, TABLE_HEIGHT, 20);
  tracePoly(ctx, [deckCorners[1], inTR, inBR, deckCorners[2]]);
  ctx.fillStyle = state.rules.multiballActive ? 'rgba(85, 225, 255, 0.24)' : 'rgba(255, 224, 155, 0.11)';
  ctx.fill();

  ctx.save();
  tracePoly(ctx, deckCorners);
  ctx.clip();

  drawPlayfieldArtwork(ctx, state);
  drawPlayfieldInserts(ctx, state);

  // Dark recessed shooter lane track
  tracePoly(ctx, projectPath([
    { x: 488, y: 178 },
    { x: 530, y: 178 },
    { x: 530, y: 886 },
    { x: 488, y: 886 },
  ], 0));
  ctx.fillStyle = 'rgba(4, 8, 16, 0.68)';
  ctx.fill();

  // Recessed Center Drain Well & Ornate Illustrated Lower Apron Wings
  const drainWell = projectPath([
    { x: 184, y: 856 },
    { x: 306, y: 856 },
    { x: 306, y: 900 },
    { x: 184, y: 900 },
  ], 0);
  tracePoly(ctx, drainWell);
  ctx.fillStyle = '#020408';
  ctx.fill();

  const leftApron = projectPath([
    { x: 4, y: 748 },
    { x: 152, y: 838 },
    { x: 184, y: 900 },
    { x: 4, y: 900 },
  ], 6);
  const rightApron = projectPath([
    { x: 484, y: 748 },
    { x: 338, y: 838 },
    { x: 306, y: 900 },
    { x: 484, y: 900 },
  ], 6);

  for (const apron of [leftApron, rightApron]) {
    tracePoly(ctx, apron);
    const apGrad = ctx.createLinearGradient(apron[0].sx, apron[0].sy, apron[2].sx, apron[2].sy);
    apGrad.addColorStop(0, '#222d46');
    apGrad.addColorStop(0.55, '#131a2c');
    apGrad.addColorStop(1, '#090d18');
    ctx.fillStyle = apGrad;
    ctx.fill();
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = pal.brassMid;
    ctx.stroke();
  }

  // Painted Art-Deco / Bathysphere brass apron emblem stripes + crisp badges
  const stripeL0 = projectPoint(18, 845, 7);
  const stripeL1 = projectPoint(132, 875, 7);
  ctx.strokeStyle = `${pal.artGold}90`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(stripeL0.sx, stripeL0.sy);
  ctx.lineTo(stripeL1.sx, stripeL1.sy);
  ctx.stroke();

  const stripeR0 = projectPoint(470, 845, 7);
  const stripeR1 = projectPoint(356, 875, 7);
  ctx.beginPath();
  ctx.moveTo(stripeR0.sx, stripeR0.sy);
  ctx.lineTo(stripeR1.sx, stripeR1.sy);
  ctx.stroke();

  const apLeft = projectPoint(74, 882, 7);
  ctx.font = `900 ${Math.round(9.5 * apLeft.scale)}px ${UI_FONT}`;
  ctx.textAlign = 'center';
  ctx.fillStyle = pal.brassBright;
  ctx.fillText(state.table.id === 'helios' ? 'HELIOS WIDEBODY' : 'ABYSSAL DEEP DIVE', apLeft.sx, apLeft.sy);

  const apRight = projectPoint(416, 882, 7);
  ctx.fillText(`BALL ${state.ballNumber} OF ${state.ballsTotal}`, apRight.sx, apRight.sy);

  ctx.restore();
}

export function drawCabinetGlassAndRails(ctx, state) {
  const pal = state.table.palette;
  const tl = projectPoint(-18, -12, 22);
  const tr = projectPoint(TABLE_WIDTH + 18, -12, 22);
  const br = projectPoint(TABLE_WIDTH + 20, TABLE_HEIGHT + 12, 20);
  const bl = projectPoint(-20, TABLE_HEIGHT + 12, 20);

  // Subtle diagonal tempered-glass highlight (never dims or muddies obsidian playfield!)
  ctx.save();
  const deckCorners = projectPath([
    { x: 4, y: 6 },
    { x: TABLE_WIDTH - 4, y: 6 },
    { x: TABLE_WIDTH - 4, y: TABLE_HEIGHT },
    { x: 4, y: TABLE_HEIGHT },
  ], 18);
  tracePoly(ctx, deckCorners);
  ctx.clip();

  const glare = ctx.createLinearGradient(tl.sx, tl.sy, br.sx, br.sy);
  glare.addColorStop(0, 'rgba(255, 255, 255, 0.065)');
  glare.addColorStop(0.22, 'rgba(255, 255, 255, 0.01)');
  glare.addColorStop(0.45, 'rgba(180, 225, 255, 0.055)');
  glare.addColorStop(0.54, 'rgba(255, 255, 255, 0)');
  glare.addColorStop(1, 'rgba(0, 0, 0, 0.04)');
  ctx.fillStyle = glare;
  ctx.fillRect(0, 0, 725, LOGICAL_HEIGHT);

  // Localized rail rim-strobe pulse on Multiball / Jackpot (ZERO muddy wash across center!)
  const flash = state.particles.getFlash();
  if (flash.alpha > 0.02 || state.rules.multiballActive) {
    const glowStrength = Math.max(flash.alpha, state.rules.multiballActive ? 0.48 : 0);
    ctx.lineWidth = 14;
    ctx.strokeStyle = flash.alpha > 0.05 ? flash.color : pal.artGold;
    ctx.globalAlpha = glowStrength * 0.42;
    tracePoly(ctx, deckCorners);
    ctx.stroke();
  }
  ctx.restore();

  // Polished brushed-brass side rails along left & right cabinet edges
  ctx.save();
  ctx.lineWidth = 6.5;
  ctx.lineCap = 'round';
  const railGrad = ctx.createLinearGradient(tl.sx, tl.sy, bl.sx, bl.sy);
  railGrad.addColorStop(0, pal.brassDark);
  railGrad.addColorStop(0.32, pal.brassBright);
  railGrad.addColorStop(0.72, pal.brassMid);
  railGrad.addColorStop(1, pal.brassDark);
  ctx.strokeStyle = railGrad;
  ctx.beginPath();
  ctx.moveTo(tl.sx + 4, tl.sy + 2);
  ctx.lineTo(bl.sx + 4, bl.sy - 5);
  ctx.moveTo(tr.sx - 4, tr.sy + 2);
  ctx.lineTo(br.sx - 4, br.sy - 5);
  ctx.stroke();

  // Beveled metallic foreground lockdown bar
  const lockGrad = ctx.createLinearGradient(bl.sx, bl.sy - 8, bl.sx, bl.sy + 14);
  lockGrad.addColorStop(0, pal.brassBright);
  lockGrad.addColorStop(0.28, '#303a50');
  lockGrad.addColorStop(0.75, '#151b28');
  lockGrad.addColorStop(1, '#090c14');
  ctx.fillStyle = lockGrad;
  ctx.beginPath();
  ctx.roundRect(bl.sx - 4, bl.sy - 6, br.sx - bl.sx + 8, 22, 6);
  ctx.fill();
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = pal.brassMid;
  ctx.stroke();

  // Corner brass rivets
  const rivets = [
    { x: tl.sx + 6, y: tl.sy + 6 },
    { x: tr.sx - 6, y: tr.sy + 6 },
    { x: bl.sx + 10, y: bl.sy + 5 },
    { x: br.sx - 10, y: br.sy + 5 },
  ];
  for (const rv of rivets) {
    ctx.beginPath();
    ctx.arc(rv.x, rv.y, 3.5, 0, Math.PI * 2);
    ctx.fillStyle = pal.brassBright;
    ctx.fill();
    ctx.strokeStyle = '#1b1408';
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  ctx.restore();
}
