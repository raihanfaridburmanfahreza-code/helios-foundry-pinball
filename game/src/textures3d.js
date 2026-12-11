// Procedural 100% offline V4 3D textures: obsidian-brass Art-Deco playfield mural with
// recessed glowing molten floor grates, ribbed brass turbine caps, riveted foundry floor,
// cabinet chevron frieze, backlit 3D ramp marquees, molten pour stream, backglass & LED DMD.

import * as THREE from '../vendor/three.min.js';
import { LIGHTING_MODES, MULTIPLIER_STEPS, PLAYFIELD_CENTER_X, TABLE_HEIGHT, TABLE_WIDTH } from './config.js';
import { getMultiplier } from './rules.js';

const UI_FONT = '"Segoe UI", Arial, sans-serif';

const FONT_HEX = {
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
  ',': '0000000040408', '.': '0000000000606', '(': '2040808080402', ')': '8040202020408',
  ' ': '0000000000000',
};
const GLYPH_CACHE = Object.create(null);

function getGlyph(ch) {
  if (GLYPH_CACHE[ch]) return GLYPH_CACHE[ch];
  const raw = FONT_HEX[ch] ?? FONT_HEX[' '];
  const padded = raw.length === 13 ? `0${raw}` : raw;
  const rows = new Array(7);
  for (let i = 0; i < 7; i += 1) rows[i] = Number.parseInt(padded.slice(i * 2, i * 2 + 2), 16);
  GLYPH_CACHE[ch] = rows;
  return rows;
}

function drawBakedInsert(ctx, x, y, r, color, label, textCol = '#080c14') {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r + 6, 0, Math.PI * 2);
  ctx.fillStyle = '#070b14';
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#f2c65e';
  ctx.stroke();

  const g = ctx.createRadialGradient(x - r * 0.18, y - r * 0.22, 2, x, y, r);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(0.42, color);
  g.addColorStop(1, color);
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.shadowColor = color;
  ctx.shadowBlur = 18;
  ctx.fillStyle = g;
  ctx.fill();
  ctx.shadowBlur = 0;

  ctx.font = `900 ${Math.round(r * 0.94)}px ${UI_FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = textCol;
  ctx.fillText(label, x, y + 1);
  ctx.restore();
}

function drawBakedChevron(ctx, x, y, ang, sz, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ang + Math.PI * 0.5);
  ctx.beginPath();
  ctx.moveTo(0, -sz);
  ctx.lineTo(sz * 0.84, sz * 0.58);
  ctx.lineTo(0, sz * 0.16);
  ctx.lineTo(-sz * 0.84, sz * 0.58);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.shadowColor = color;
  ctx.shadowBlur = 20;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.lineWidth = 3.2;
  ctx.strokeStyle = '#ffffff';
  ctx.stroke();
  ctx.restore();
}

/**
 * Recessed glowing molten lava channel framed by beveled dark-iron diamond grates & brass rivets!
 */
function drawMoltenGrate(ctx, x, y, w, h, rot = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);

  // Glowing molten furnace lava visible beneath the iron bars
  const lava = ctx.createLinearGradient(-w * 0.5, 0, w * 0.5, 0);
  lava.addColorStop(0, '#5a1204');
  lava.addColorStop(0.28, '#ff5208');
  lava.addColorStop(0.5, '#ffdc64');
  lava.addColorStop(0.72, '#ff5208');
  lava.addColorStop(1, '#5a1204');
  ctx.fillStyle = lava;
  ctx.shadowColor = '#ff5a0e';
  ctx.shadowBlur = 24;
  ctx.beginPath();
  ctx.roundRect(-w * 0.5, -h * 0.5, w, h, 8);
  ctx.fill();
  ctx.shadowBlur = 0;

  // Heavy diagonal iron grate lattice bars over the magma pit
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(-w * 0.5, -h * 0.5, w, h, 8);
  ctx.clip();
  ctx.strokeStyle = '#090e18';
  ctx.lineWidth = 6;
  for (let gx = -w; gx < w; gx += 20) {
    ctx.beginPath();
    ctx.moveTo(gx, -h * 0.6);
    ctx.lineTo(gx + h * 0.8, h * 0.6);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(gx, h * 0.6);
    ctx.lineTo(gx + h * 0.8, -h * 0.6);
    ctx.stroke();
  }
  ctx.restore();

  // Beveled brass rim frame + corner rivets
  ctx.lineWidth = 4.5;
  ctx.strokeStyle = '#e6b448';
  ctx.beginPath();
  ctx.roundRect(-w * 0.5, -h * 0.5, w, h, 8);
  ctx.stroke();
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([rx, ry]) => {
    ctx.beginPath();
    ctx.arc(rx * (w * 0.5 - 8), ry * (h * 0.5 - 8), 3.2, 0, Math.PI * 2);
    ctx.fillStyle = '#fff0b0';
    ctx.fill();
  });
  ctx.restore();
}

export function createPlayfieldTexture() {
  const w = 1024;
  const h = Math.round((w * TABLE_HEIGHT) / TABLE_WIDTH);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  const sx = w / TABLE_WIDTH;
  const sy = h / TABLE_HEIGHT;

  // Deep obsidian-steel lacquered Art-Deco foundry mural base (rich jewel contrast, zero flat grey!)
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#02040a');
  bg.addColorStop(0.32, '#060c1d');
  bg.addColorStop(0.68, '#040918');
  bg.addColorStop(1, '#010308');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Ornate gilded Art-Deco geometric brass floor plates & diagonal diamond engraving
  ctx.strokeStyle = 'rgba(255, 198, 92, 0.085)';
  ctx.lineWidth = 2.2;
  for (let x = 32; x < w; x += 64) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
  }
  for (let y = 64; y < h; y += 96) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(255, 186, 66, 0.11)';
  ctx.lineWidth = 2;
  for (let d = -h; d < w + h; d += 128) {
    ctx.beginPath(); ctx.moveTo(d, 0); ctx.lineTo(d + h * 0.6, h); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(d + h * 0.6, 0); ctx.lineTo(d, h); ctx.stroke();
  }

  // Radiant Art-Deco Solar Foundry geometric sunburst & gilded mechanical gear filigree
  const cx = PLAYFIELD_CENTER_X * sx;
  const cy = 505 * sy;
  ctx.save();
  for (let i = 0; i < 36; i += 1) {
    const a0 = (i / 36) * Math.PI * 2;
    const a1 = ((i + 0.36) / 36) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(a0) * 640, cy + Math.sin(a0) * 640);
    ctx.lineTo(cx + Math.cos(a1) * 640, cy + Math.sin(a1) * 640);
    ctx.closePath();
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 182, 48, 0.22)' : 'rgba(22, 232, 248, 0.11)';
    ctx.fill();
  }

  // Glowing golden inlaid Art-Deco sunburst trim lines & stepped corner chevrons
  ctx.strokeStyle = 'rgba(255, 210, 96, 0.42)';
  ctx.lineWidth = 2.6;
  for (let i = 0; i < 18; i += 1) {
    const a = (i / 18) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 140, cy + Math.sin(a) * 140);
    ctx.lineTo(cx + Math.cos(a) * 460, cy + Math.sin(a) * 460);
    ctx.stroke();
  }

  // Stepped Art-Deco brass framing rails & concentric astrolabe arcs
  [132, 214, 312, 416].forEach((r, idx) => {
    ctx.beginPath();
    for (let s = 0; s <= 48; s += 1) {
      const a = (s / 48) * Math.PI * 2;
      const tooth = idx === 1 && s % 2 === 0 ? 15 : 0;
      const px = cx + Math.cos(a) * (r + tooth);
      const py = cy + Math.sin(a) * (r + tooth);
      if (s === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.lineWidth = idx === 1 ? 6.5 : 3.6;
    ctx.strokeStyle = idx % 2 === 0 ? 'rgba(255, 212, 92, 0.88)' : 'rgba(34, 242, 252, 0.66)';
    ctx.stroke();
  });

  // Recessed Glowing Molten Lava Floor Grates (signature industrial Foundry craft!)
  drawMoltenGrate(ctx, 146 * sx, 686 * sy, 114, 38, 0.42);
  drawMoltenGrate(ctx, 344 * sx, 686 * sy, 114, 38, -0.42);
  drawMoltenGrate(ctx, 108 * sx, 560 * sy, 92, 28, 0.24);
  drawMoltenGrate(ctx, 382 * sx, 560 * sy, 92, 28, -0.24);
  drawMoltenGrate(ctx, PLAYFIELD_CENTER_X * sx, 198 * sy, 146, 36, 0);
  drawMoltenGrate(ctx, PLAYFIELD_CENTER_X * sx, 694 * sy, 134, 32, 0);

  // Blazing Molten Crucible Pit beneath the 3D Multi-Ring Brass Solar Astrolabe Core
  const corePit = ctx.createRadialGradient(cx, cy, 12, cx, cy, 126);
  corePit.addColorStop(0, '#fff4b0');
  corePit.addColorStop(0.32, '#ff7814');
  corePit.addColorStop(0.68, '#5a1604');
  corePit.addColorStop(1, '#040814');
  ctx.beginPath();
  ctx.arc(cx, cy, 126, 0, Math.PI * 2);
  ctx.fillStyle = corePit;
  ctx.fill();
  ctx.lineWidth = 7;
  ctx.strokeStyle = '#ffdf84';
  ctx.stroke();

  // Upper gilded arch framing the Tesla-Coil Bumpers
  ctx.beginPath();
  ctx.arc(cx, 286 * sy, 355, Math.PI * 1.12, Math.PI * 1.88);
  ctx.lineWidth = 6;
  ctx.strokeStyle = 'rgba(255, 200, 74, 0.82)';
  ctx.stroke();

  // High-contrast backlit inserts: H-E-L top + I-O-S lanes + L1-L3 + 2X-8X + SAVE
  [['H', 195], ['E', 245], ['L', 295]].forEach(([ch, rx]) => {
    drawBakedInsert(ctx, rx * sx, 126 * sy, 27, '#ffcf44', ch, '#140b02');
  });
  drawBakedInsert(ctx, 64 * sx, 676 * sy, 22, '#2af4ff', 'I', '#04121a');
  drawBakedInsert(ctx, 426 * sx, 676 * sy, 22, '#2af4ff', 'O', '#04121a');
  drawBakedInsert(ctx, 33 * sx, 292 * sy, 22, '#ff9830', 'S', '#160902');

  [0, 1, 2].forEach((i) => {
    drawBakedInsert(ctx, (PLAYFIELD_CENTER_X + (i - 1) * 44) * sx, 426 * sy, 25, '#2cf4ff', `L${i + 1}`, '#04121c');
  });
  MULTIPLIER_STEPS.slice(1).forEach((val, i) => {
    const frac = i / 4 - 0.5;
    const mx = (PLAYFIELD_CENTER_X + frac * 186) * sx;
    const my = (624 + Math.abs(frac) * 30) * sy;
    drawBakedInsert(ctx, mx, my, 25, '#ffc838', `${val}X`, '#160d02');
  });
  drawBakedInsert(ctx, PLAYFIELD_CENTER_X * sx, 748 * sy, 31, '#ff352a', 'SAVE', '#ffffff');

  // Diegetic luminous directional chevrons & brass stencil zone markers (ZERO floating HUD pill!)
  for (let k = 0; k < 3; k += 1) {
    drawBakedChevron(ctx, (124 - k * 6) * sx, (434 - k * 23) * sy, -1.78, 22, '#26f4ff');
    drawBakedChevron(ctx, (364 + k * 6) * sx, (424 - k * 23) * sy, -1.36, 22, '#ffca3c');
  }
  drawBakedChevron(ctx, 34 * sx, 412 * sy, -Math.PI * 0.5, 19, '#2cf4c8');
  drawBakedChevron(ctx, 28 * sx, 706 * sy, -Math.PI * 0.5, 17, '#2cf4ff');
  drawBakedChevron(ctx, 114 * sx, 258 * sy, -Math.PI * 0.5, 18, '#ffe066');

  // Crisp Art-Deco floor stencils (VAULT BANK shifted right to x=168 -> ZERO overlap with SPIRAL ramp sign!)
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `900 18px ${UI_FONT}`;
  ctx.fillStyle = '#ffe08a';
  ctx.fillText('VAULT BANK', 168 * sx, 294 * sy);
  ctx.fillText('SOLAR TITAN CORE', cx, 596 * sy);

  // Shooter lane & deep drain channel
  ctx.fillStyle = 'rgba(2, 4, 10, 0.88)';
  ctx.fillRect(488 * sx, 178 * sy, 44 * sx, 712 * sy);
  ctx.fillStyle = '#010207';
  ctx.fillRect(184 * sx, 856 * sy, 122 * sx, 44 * sy);

  // Sculpted pitch-obsidian & gold lower apron plaques
  const drawApron = (pts, title, sub, lx, ly) => {
    ctx.beginPath();
    pts.forEach(([x, y], i) => {
      if (i === 0) ctx.moveTo(x * sx, y * sy);
      else ctx.lineTo(x * sx, y * sy);
    });
    ctx.closePath();
    ctx.fillStyle = '#050811';
    ctx.fill();
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#f2bc48';
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `900 20px ${UI_FONT}`;
    ctx.fillStyle = '#ffe28c';
    ctx.fillText(title, lx * sx, (ly - 10) * sy);
    ctx.font = `800 14px ${UI_FONT}`;
    ctx.fillStyle = '#3ef4e2';
    ctx.fillText(sub, lx * sx, (ly + 11) * sy);
  };
  drawApron([[4, 748], [152, 838], [184, 900], [4, 900]], 'HELIOS FOUNDRY', '3D WIDEBODY', 78, 856);
  drawApron([[484, 748], [338, 838], [306, 900], [484, 900]], 'BANK OR SURGE', '4X OVERDRIVE', 410, 856);
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export function createSlingshotTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 256, 256);
  g.addColorStop(0, '#040711');
  g.addColorStop(0.58, '#091122');
  g.addColorStop(1, '#1a1108');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = '#ffcf54';
  ctx.lineWidth = 10;
  ctx.strokeRect(10, 10, 236, 236);
  ctx.strokeStyle = '#28f0e0';
  ctx.lineWidth = 4;
  ctx.strokeRect(26, 26, 204, 204);

  // Brass anvil cross-ribs
  ctx.strokeStyle = '#e8b444';
  ctx.lineWidth = 5;
  for (let i = 44; i <= 212; i += 42) {
    ctx.beginPath();
    ctx.moveTo(32, i);
    ctx.lineTo(224, i);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createCabinetFriezeTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#070a14';
  ctx.fillRect(0, 0, 1024, 128);
  ctx.strokeStyle = '#ffca4c';
  ctx.lineWidth = 6;
  ctx.strokeRect(6, 10, 1012, 108);

  for (let x = 22; x < 980; x += 82) {
    ctx.fillStyle = 'rgba(255, 174, 42, 0.34)';
    ctx.strokeStyle = '#ffe488';
    ctx.lineWidth = 4;
    ctx.fillRect(x, 26, 66, 76);
    ctx.strokeRect(x, 26, 66, 76);
    ctx.beginPath();
    ctx.moveTo(x + 12, 64);
    ctx.lineTo(x + 33, 38);
    ctx.lineTo(x + 54, 64);
    ctx.lineTo(x + 33, 90);
    ctx.closePath();
    ctx.fillStyle = '#38f6ff';
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createRampSignTexture(label, hexColor) {
  const canvas = document.createElement('canvas');
  canvas.width = 320;
  canvas.height = 96;
  const ctx = canvas.getContext('2d');
  const col = `#${hexColor.toString(16).padStart(6, '0')}`;
  ctx.fillStyle = '#040812';
  ctx.fillRect(0, 0, 320, 96);
  ctx.lineWidth = 8;
  ctx.strokeStyle = col;
  ctx.strokeRect(6, 6, 308, 84);
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = '#ffffff';
  ctx.strokeRect(14, 14, 292, 68);

  ctx.font = `900 42px ${UI_FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = col;
  ctx.shadowBlur = 18;
  ctx.fillStyle = '#ffffff';
  ctx.fillText(label, 160, 50);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createFoundryFloorTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#050810';
  ctx.fillRect(0, 0, 512, 512);
  ctx.strokeStyle = 'rgba(255, 180, 72, 0.10)';
  ctx.lineWidth = 2;
  for (let i = 0; i <= 512; i += 64) {
    ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 512); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(512, i); ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255, 204, 100, 0.14)';
  for (let x = 8; x < 512; x += 64) {
    for (let y = 8; y < 512; y += 64) {
      ctx.beginPath(); ctx.arc(x, y, 2.2, 0, Math.PI * 2); ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 8);
  return tex;
}

export function createBackglassTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 360;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createRadialGradient(512, 180, 26, 512, 180, 520);
  grad.addColorStop(0, '#6e3810');
  grad.addColorStop(0.42, '#162544');
  grad.addColorStop(1, '#050a18');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 360);

  for (let i = 0; i < 36; i += 1) {
    const a0 = (i / 36) * Math.PI * 2;
    const a1 = ((i + 0.42) / 36) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(512, 190);
    ctx.lineTo(512 + Math.cos(a0) * 620, 190 + Math.sin(a0) * 380);
    ctx.lineTo(512 + Math.cos(a1) * 620, 190 + Math.sin(a1) * 380);
    ctx.closePath();
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 200, 70, 0.34)' : 'rgba(32, 236, 230, 0.18)';
    ctx.fill();
  }

  for (const side of [-1, 1]) {
    const gx = 512 + side * 365;
    ctx.strokeStyle = 'rgba(255, 218, 118, 0.85)';
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(gx, 180, 96, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(gx, 180, 60, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(42, 246, 238, 0.88)'; ctx.stroke();
  }

  const orb = ctx.createRadialGradient(512, 165, 14, 512, 165, 185);
  orb.addColorStop(0, '#fffbe0');
  orb.addColorStop(0.38, '#ffb838');
  orb.addColorStop(0.75, 'rgba(255, 92, 24, 0.56)');
  orb.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = orb;
  ctx.beginPath(); ctx.arc(512, 165, 185, 0, Math.PI * 2); ctx.fill();

  ctx.strokeStyle = '#ffe28c'; ctx.lineWidth = 11; ctx.strokeRect(14, 14, 996, 332);
  ctx.strokeStyle = '#32f4e2'; ctx.lineWidth = 4; ctx.strokeRect(28, 28, 968, 304);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `900 104px ${UI_FONT}`;
  ctx.lineWidth = 16;
  ctx.strokeStyle = '#180a02';
  ctx.strokeText('HELIOS FOUNDRY', 512, 152);
  const txtGrad = ctx.createLinearGradient(0, 98, 0, 212);
  txtGrad.addColorStop(0, '#ffffff');
  txtGrad.addColorStop(0.42, '#ffe88e');
  txtGrad.addColorStop(1, '#ff9022');
  ctx.fillStyle = txtGrad;
  ctx.fillText('HELIOS FOUNDRY', 512, 152);

  ctx.font = `900 32px ${UI_FONT}`;
  ctx.fillStyle = '#7afff4';
  ctx.fillText('SOLAR TITAN · 3-FLIPPER CATHEDRAL', 512, 258);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createWoodTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#26110a';
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 3) {
    const shade = 14 + Math.sin(y * 0.14) * 8 + Math.cos(y * 0.045) * 10;
    ctx.fillStyle = `rgb(${Math.round(42 + shade)}, ${Math.round(19 + shade * 0.5)}, ${Math.round(11 + shade * 0.35)})`;
    ctx.fillRect(0, y, 256, 3);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 4);
  return tex;
}

export function createBumperCapTexture(label, hexColor) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const colStr = `#${hexColor.toString(16).padStart(6, '0')}`;
  ctx.fillStyle = '#0d1220';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 12; i += 1) {
    const a0 = (i / 12) * Math.PI * 2;
    const a1 = ((i + 0.48) / 12) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(128, 128);
    ctx.arc(128, 128, 122, a0, a1);
    ctx.closePath();
    ctx.fillStyle = i % 2 === 0 ? colStr : '#24304a';
    ctx.fill();
  }
  ctx.strokeStyle = '#ffe28c'; ctx.lineWidth = 14;
  ctx.beginPath(); ctx.arc(128, 128, 114, 0, Math.PI * 2); ctx.stroke();

  const core = ctx.createRadialGradient(128, 128, 8, 128, 128, 72);
  core.addColorStop(0, '#10182b');
  core.addColorStop(0.76, '#090e1a');
  core.addColorStop(1, colStr);
  ctx.beginPath(); ctx.arc(128, 128, 72, 0, Math.PI * 2);
  ctx.fillStyle = core; ctx.fill();
  ctx.lineWidth = 6; ctx.strokeStyle = colStr; ctx.stroke();

  ctx.font = `900 54px ${UI_FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 10; ctx.strokeStyle = '#04060c'; ctx.strokeText(label, 128, 130);
  ctx.fillStyle = '#ffffff'; ctx.fillText(label, 128, 130);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createCoreLensTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  let lastKey = '';

  function update(mult, mode) {
    const key = `${mult}_${mode.id}`;
    if (key === lastKey) return;
    lastKey = key;
    const isMb = mode.id === 'multiball';
    const isOd = mode.id === 'overdrive';
    const g = ctx.createRadialGradient(128, 128, 10, 128, 128, 126);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.32, isMb ? '#38f6ff' : isOd ? '#ffdf66' : '#ffe888');
    g.addColorStop(0.68, isMb ? '#ff1ed6' : isOd ? '#ff4206' : '#ff8c12');
    g.addColorStop(1, isMb ? '#280638' : '#3a0a02');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);

    // Radiant plasma veins inside the open crucible core
    ctx.strokeStyle = isMb ? 'rgba(130, 255, 255, 0.7)' : 'rgba(255, 240, 160, 0.7)';
    ctx.lineWidth = 5;
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(128 + Math.cos(a) * 58, 128 + Math.sin(a) * 58);
      ctx.lineTo(128 + Math.cos(a) * 116, 128 + Math.sin(a) * 116);
      ctx.stroke();
    }

    ctx.strokeStyle = '#ffe594'; ctx.lineWidth = 12;
    ctx.beginPath(); ctx.arc(128, 128, 118, 0, Math.PI * 2); ctx.stroke();

    ctx.font = `900 94px ${UI_FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 14; ctx.strokeStyle = '#120602'; ctx.strokeText(`${mult}X`, 128, 132);
    ctx.fillStyle = '#ffffff'; ctx.fillText(`${mult}X`, 128, 132);
    texture.needsUpdate = true;
  }

  return { texture, update };
}

export function createMoltenSurfaceTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(128, 128, 12, 128, 128, 126);
  g.addColorStop(0, '#fffce0');
  g.addColorStop(0.36, '#ffd248');
  g.addColorStop(0.72, '#ff5c08');
  g.addColorStop(1, '#7a1602');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  // Swirled incandescent magma streaks
  ctx.strokeStyle = 'rgba(255, 255, 220, 0.75)';
  ctx.lineWidth = 6;
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(128, 128, 36 + i * 13, a, a + 1.35);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createFloorAlphaTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(128, 128, 42, 128, 128, 126);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.72, 'rgba(255,255,255,0.82)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(canvas);
}

export function createLiveDmdTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 144;
  const ctx = canvas.getContext('2d');
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;

  function drawDots(text, cx, topY, pitch, color, glow) {
    const upper = String(text).toUpperCase();
    const step = 6 * pitch;
    const x0 = cx - (upper.length * step - pitch) * 0.5;
    const r = pitch * 0.46;
    ctx.save();
    ctx.fillStyle = color;
    ctx.shadowColor = glow;
    ctx.shadowBlur = pitch * 2.6;
    ctx.beginPath();
    for (let c = 0; c < upper.length; c += 1) {
      const rows = getGlyph(upper[c]);
      const gx = x0 + c * step;
      for (let row = 0; row < 7; row += 1) {
        const bits = rows[row];
        if (!bits) continue;
        for (let col = 0; col < 5; col += 1) {
          if (bits & (16 >> col)) {
            const dx = gx + col * pitch + r;
            const dy = topY + row * pitch + r;
            ctx.moveTo(dx + r, dy);
            ctx.arc(dx, dy, r, 0, Math.PI * 2);
          }
        }
      }
    }
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(255, 255, 240, 0.72)';
    ctx.beginPath();
    for (let c = 0; c < upper.length; c += 1) {
      const rows = getGlyph(upper[c]);
      const gx = x0 + c * step;
      for (let row = 0; row < 7; row += 1) {
        const bits = rows[row];
        if (!bits) continue;
        for (let col = 0; col < 5; col += 1) {
          if (bits & (16 >> col)) {
            const dx = gx + col * pitch + r;
            const dy = topY + row * pitch + r;
            ctx.moveTo(dx + r * 0.48, dy);
            ctx.arc(dx, dy, r * 0.48, 0, Math.PI * 2);
          }
        }
      }
    }
    ctx.fill();
    ctx.restore();
  }

  function update(state) {
    const mode = LIGHTING_MODES[state.lightingMode];
    const rules = state.rules;
    ctx.fillStyle = '#090504';
    ctx.fillRect(0, 0, 512, 144);
    ctx.fillStyle = '#28160c';
    ctx.beginPath();
    for (let x = 8; x < 508; x += 8) {
      for (let y = 8; y < 140; y += 8) {
        ctx.moveTo(x + 1.8, y);
        ctx.arc(x, y, 1.8, 0, Math.PI * 2);
      }
    }
    ctx.fill();

    const banner = rules.dmdBanner;
    const scoreStr = rules.score.toLocaleString('en-US');
    const mult = getMultiplier(rules);

    if (banner.timer > 0 && banner.title) {
      const col = banner.accent === 'cyan' ? '#46f8ff' : banner.accent === 'orange' ? '#ff8a2e' : mode.dmdBright;
      drawDots(banner.title, 256, 8, banner.title.length > 14 ? 4.4 : 5.4, col, col);
      drawDots(scoreStr, 256, 56, scoreStr.length > 9 ? 6.6 : 7.6, mode.dmdBright, mode.dmdPrimary);
    } else {
      drawDots(mode.label, 256, 10, 3.8, mode.dmdPrimary, mode.dmdPrimary);
      drawDots(scoreStr, 256, 48, scoreStr.length > 9 ? 7.0 : 8.0, mode.dmdBright, mode.dmdPrimary);
    }
    ctx.fillStyle = `${mode.dmdPrimary}99`;
    ctx.fillRect(14, 114, 484, 2);
    drawDots(`BALL ${state.ballNumber}/${state.ballsTotal}`, 120, 121, 2.7, mode.dmdPrimary, mode.dmdPrimary);
    drawDots(`MULT ${mult}X`, 392, 121, 2.7, mode.dmdBright, mode.dmdPrimary);
    texture.needsUpdate = true;
  }

  return { texture, update };
}

export function createGantrySignTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#040915';
  ctx.fillRect(0, 0, 256, 64);
  ctx.strokeStyle = '#38f6ff';
  ctx.lineWidth = 6;
  ctx.strokeRect(4, 4, 248, 56);
  ctx.strokeStyle = '#ffca48';
  ctx.lineWidth = 2;
  ctx.strokeRect(10, 10, 236, 44);
  ctx.font = `900 30px ${UI_FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffe894';
  ctx.fillText('3RD FLIPPER', 128, 33);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createBossHpTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 120;
  const ctx = canvas.getContext('2d');
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  let lastKey = '';

  function update(boss, modeId) {
    const hp = boss ? boss.hp : 5;
    const maxHp = boss ? boss.maxHp : 5;
    const key = `${hp}_${maxHp}_${modeId}`;
    if (key === lastKey) return;
    lastKey = key;

    ctx.clearRect(0, 0, 512, 120);
    ctx.fillStyle = '#040710';
    ctx.strokeStyle = modeId === 'multiball' ? '#38f6ff' : modeId === 'overdrive' ? '#ff6a24' : '#ffca44';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.roundRect(6, 6, 500, 108, 14);
    ctx.fill();
    ctx.stroke();

    ctx.font = `900 28px ${UI_FONT}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fff0a8';
    ctx.fillText('SOLAR TITAN BOSS', 24, 36);

    ctx.textAlign = 'right';
    ctx.fillStyle = hp <= 2 ? '#ff6a28' : '#58ffff';
    ctx.fillText(`HP ${hp}/${maxHp}`, 488, 36);

    // 5 High-Contrast Segmented Shield Cells over Deep Obsidian Backing
    const cellW = 84;
    const gap = 10;
    const startX = 24;
    for (let i = 0; i < maxHp; i += 1) {
      const cx = startX + i * (cellW + gap);
      const alive = i < hp;
      ctx.fillStyle = alive ? (hp <= 2 ? '#ff5418' : modeId === 'multiball' ? '#2ef6ff' : '#ffc238') : '#162038';
      ctx.strokeStyle = alive ? '#ffffff' : '#52688e';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.roundRect(cx, 62, cellW, 34, 6);
      ctx.fill();
      ctx.stroke();
    }
    texture.needsUpdate = true;
  }

  return { texture, update };
}

export function createStudioEnvMap(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x0b1222);

  const topDome = new THREE.Mesh(
    new THREE.SphereGeometry(28, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.44),
    new THREE.MeshBasicMaterial({ color: 0xe6f0ff, side: THREE.BackSide })
  );
  envScene.add(topDome);

  const warmStrip = new THREE.Mesh(
    new THREE.PlaneGeometry(40, 12),
    new THREE.MeshBasicMaterial({ color: 0xffe094, side: THREE.DoubleSide })
  );
  warmStrip.position.set(18, 11, 8);
  warmStrip.lookAt(0, 0, 0);
  envScene.add(warmStrip);

  const coolStrip = new THREE.Mesh(
    new THREE.PlaneGeometry(40, 12),
    new THREE.MeshBasicMaterial({ color: 0x7ef8ff, side: THREE.DoubleSide })
  );
  coolStrip.position.set(-18, 10, -6);
  coolStrip.lookAt(0, 0, 0);
  envScene.add(coolStrip);

  const rt = pmrem.fromScene(envScene, 0.06);
  pmrem.dispose();
  return rt.texture;
}
