// Procedural 100% offline 3D textures: glossy midnight-navy illustrated Art-Deco playfield
// with labeled backlit floor inserts (S-U-N, L1-L3, 2X-8X, SAVE, ramp chevrons), jewel bumper
// caps, slingshot plastics, backlit 3D backglass mural, live 3D DMD LED, wood, and clean studio envMap.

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

function drawBakedInsert(ctx, x, y, r, color, label, textCol = '#090e18') {
  ctx.save();
  // Metallic brass bezel socket
  ctx.beginPath();
  ctx.arc(x, y, r + 5, 0, Math.PI * 2);
  ctx.fillStyle = '#0c111e';
  ctx.fill();
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = '#e6b852';
  ctx.stroke();

  // Backlit translucent jewel disc
  const g = ctx.createRadialGradient(x - r * 0.2, y - r * 0.25, 2, x, y, r);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(0.45, color);
  g.addColorStop(1, color);
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = g;
  ctx.fill();

  ctx.font = `900 ${Math.round(r * 0.92)}px ${UI_FONT}`;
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
  ctx.lineTo(sz * 0.82, sz * 0.58);
  ctx.lineTo(0, sz * 0.16);
  ctx.lineTo(-sz * 0.82, sz * 0.58);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.shadowColor = color;
  ctx.shadowBlur = 16;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#ffffff';
  ctx.stroke();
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

  // Deep obsidian midnight-navy lacquered playfield (zero muddy olive!)
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#060c1c');
  bg.addColorStop(0.42, '#0c1732');
  bg.addColorStop(0.76, '#091229');
  bg.addColorStop(1, '#040814');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Subtle varnished wood plank lines under glossy navy lacquer
  ctx.strokeStyle = 'rgba(255, 224, 150, 0.032)';
  ctx.lineWidth = 2;
  for (let x = 24; x < w; x += 48) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }

  // Radiant gilded Art-Deco sunburst mural
  const cx = PLAYFIELD_CENTER_X * sx;
  const cy = 505 * sy;
  ctx.save();
  for (let i = 0; i < 28; i += 1) {
    const a0 = (i / 28) * Math.PI * 2;
    const a1 = ((i + 0.42) / 28) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(a0) * 560, cy + Math.sin(a0) * 560);
    ctx.lineTo(cx + Math.cos(a1) * 560, cy + Math.sin(a1) * 560);
    ctx.closePath();
    ctx.fillStyle = i % 2 === 0 ? 'rgba(250, 192, 68, 0.13)' : 'rgba(28, 178, 224, 0.07)';
    ctx.fill();
  }

  // Concentric brass astrolabe & toothed clockwork gear rings
  [105, 190, 285, 390].forEach((r, idx) => {
    ctx.beginPath();
    for (let s = 0; s <= 48; s += 1) {
      const a = (s / 48) * Math.PI * 2;
      const tooth = idx === 1 && s % 2 === 0 ? 13 : 0;
      const px = cx + Math.cos(a) * (r + tooth);
      const py = cy + Math.sin(a) * (r + tooth);
      if (s === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.lineWidth = idx === 1 ? 5 : 2.6;
    ctx.strokeStyle = idx % 2 === 0 ? 'rgba(252, 200, 82, 0.65)' : 'rgba(42, 218, 232, 0.42)';
    ctx.stroke();
  });

  // 12-point golden solar compass emblem
  ctx.beginPath();
  for (let i = 0; i < 24; i += 1) {
    const a = (i / 24) * Math.PI * 2;
    const rad = i % 2 === 0 ? 150 : 80;
    const px = cx + Math.cos(a) * rad;
    const py = cy + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = 'rgba(250, 194, 68, 0.17)';
  ctx.fill();
  ctx.lineWidth = 3.2;
  ctx.strokeStyle = '#ffdf88';
  ctx.stroke();

  const med = ctx.createRadialGradient(cx, cy, 8, cx, cy, 74);
  med.addColorStop(0, '#fff4bc');
  med.addColorStop(0.55, '#eb9f2e');
  med.addColorStop(1, '#09142b');
  ctx.beginPath();
  ctx.arc(cx, cy, 72, 0, Math.PI * 2);
  ctx.fillStyle = med;
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#ffdf8c';
  ctx.stroke();

  // Upper arch brass filigree framing the pop bumpers
  ctx.beginPath();
  ctx.arc(cx, 286 * sy, 355, Math.PI * 1.12, Math.PI * 1.88);
  ctx.lineWidth = 5;
  ctx.strokeStyle = 'rgba(250, 196, 82, 0.65)';
  ctx.stroke();

  // Crisp labeled backlit floor inserts baked into playfield texture!
  // Upper S-U-N rollovers
  [['S', 195], ['U', 245], ['N', 295]].forEach(([ch, rx]) => {
    drawBakedInsert(ctx, rx * sx, 126 * sy, 26, '#ffd24c', ch, '#180e03');
  });
  // Reactor Lock L1 / L2 / L3
  [0, 1, 2].forEach((i) => {
    drawBakedInsert(ctx, (PLAYFIELD_CENTER_X + (i - 1) * 44) * sx, 452 * sy, 25, '#2cf2ff', `L${i + 1}`, '#051520');
  });
  // Multiplier arc 2X / 3X / 4X / 6X / 8X
  MULTIPLIER_STEPS.slice(1).forEach((val, i) => {
    const frac = i / 4 - 0.5;
    const mx = (PLAYFIELD_CENTER_X + frac * 176) * sx;
    const my = (628 + Math.abs(frac) * 32) * sy;
    drawBakedInsert(ctx, mx, my, 24, '#ffca44', `${val}X`, '#181003');
  });
  // Crimson BALL SAVE shield between flippers
  drawBakedInsert(ctx, PLAYFIELD_CENTER_X * sx, 744 * sy, 31, '#ff3d32', 'SAVE', '#ffffff');

  // Ramp-entry glowing directional chase chevrons (Left SPIRAL + Right SKY-BRIDGE)
  for (let k = 0; k < 3; k += 1) {
    drawBakedChevron(ctx, (124 - k * 6) * sx, (434 - k * 23) * sy, -1.78, 20, '#2cf2ff');
    drawBakedChevron(ctx, (364 + k * 6) * sx, (424 - k * 23) * sy, -1.36, 20, '#ffca44');
  }
  drawBakedChevron(ctx, 34 * sx, 412 * sy, -Math.PI * 0.5, 18, '#2be8b8');
  drawBakedChevron(ctx, 28 * sx, 706 * sy, -Math.PI * 0.5, 16, '#2cf2ff');

  // Crisp lane plaques
  ctx.font = `900 38px ${UI_FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffe18c';
  ctx.fillText('HELIOS FOUNDRY', cx, 586 * sy);

  // Shooter lane runway & dark drain recess
  ctx.fillStyle = 'rgba(2, 5, 12, 0.78)';
  ctx.fillRect(488 * sx, 178 * sy, 44 * sx, 712 * sy);
  ctx.fillStyle = '#010308';
  ctx.fillRect(184 * sx, 856 * sy, 122 * sx, 44 * sy);

  // Lower brushed metal apron wings (text kept high above bottom edge so never clipped!)
  const drawApron = (pts, label, lx, ly) => {
    ctx.beginPath();
    pts.forEach(([x, y], i) => {
      if (i === 0) ctx.moveTo(x * sx, y * sy);
      else ctx.lineTo(x * sx, y * sy);
    });
    ctx.closePath();
    ctx.fillStyle = '#111a2e';
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#dfa944';
    ctx.stroke();

    ctx.font = `900 22px ${UI_FONT}`;
    ctx.fillStyle = '#ffdf8c';
    ctx.fillText(label, lx * sx, ly * sy);
  };
  drawApron([[4, 748], [152, 838], [184, 900], [4, 900]], 'HELIOS 3D', 72, 854);
  drawApron([[484, 748], [338, 838], [306, 900], [484, 900]], '480HZ CCD', 416, 854);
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
  g.addColorStop(0, '#1f3668');
  g.addColorStop(0.55, '#122144');
  g.addColorStop(1, '#c96b28');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = '#ffdf88';
  ctx.lineWidth = 10;
  for (let i = 0; i < 6; i += 1) {
    ctx.beginPath();
    ctx.moveTo(0, i * 44);
    ctx.lineTo(256, i * 44 + 40);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createBackglassTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 460;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createRadialGradient(512, 230, 30, 512, 230, 520);
  grad.addColorStop(0, '#442610');
  grad.addColorStop(0.45, '#13203b');
  grad.addColorStop(1, '#050a16');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 460);

  for (let i = 0; i < 32; i += 1) {
    const a0 = (i / 32) * Math.PI * 2;
    const a1 = ((i + 0.42) / 32) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(512, 240);
    ctx.lineTo(512 + Math.cos(a0) * 620, 240 + Math.sin(a0) * 420);
    ctx.lineTo(512 + Math.cos(a1) * 620, 240 + Math.sin(a1) * 420);
    ctx.closePath();
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 194, 72, 0.24)' : 'rgba(32, 224, 210, 0.14)';
    ctx.fill();
  }

  for (const side of [-1, 1]) {
    const gx = 512 + side * 320;
    ctx.strokeStyle = 'rgba(255, 212, 112, 0.72)';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.arc(gx, 230, 108, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(gx, 230, 72, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(40, 238, 224, 0.72)';
    ctx.stroke();
  }

  const orb = ctx.createRadialGradient(512, 215, 12, 512, 215, 165);
  orb.addColorStop(0, '#fff7cf');
  orb.addColorStop(0.4, '#ffae34');
  orb.addColorStop(0.75, 'rgba(255, 86, 28, 0.48)');
  orb.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = orb;
  ctx.beginPath();
  ctx.arc(512, 215, 165, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#ffdf8c';
  ctx.lineWidth = 10;
  ctx.strokeRect(18, 18, 988, 424);
  ctx.strokeStyle = '#2be8d0';
  ctx.lineWidth = 3;
  ctx.strokeRect(32, 32, 960, 396);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `900 98px ${UI_FONT}`;
  ctx.lineWidth = 14;
  ctx.strokeStyle = '#180d05';
  ctx.strokeText('HELIOS FOUNDRY', 512, 196);
  const txtGrad = ctx.createLinearGradient(0, 145, 0, 250);
  txtGrad.addColorStop(0, '#ffffff');
  txtGrad.addColorStop(0.45, '#ffdf7c');
  txtGrad.addColorStop(1, '#ff8e28');
  ctx.fillStyle = txtGrad;
  ctx.fillText('HELIOS FOUNDRY', 512, 196);

  ctx.font = `900 32px ${UI_FONT}`;
  ctx.fillStyle = '#6cf7ec';
  ctx.fillText('SOLAR REACTOR WIDEBODY · 3D PINBALL', 512, 298);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createWoodTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#381a10';
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 3) {
    const shade = 18 + Math.sin(y * 0.14) * 10 + Math.cos(y * 0.045) * 12;
    ctx.fillStyle = `rgb(${Math.round(54 + shade)}, ${Math.round(25 + shade * 0.55)}, ${Math.round(14 + shade * 0.35)})`;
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
  // Deep jewel-saturated acrylic cap (no white center washout, razor-sharp bold numerals!)
  const g = ctx.createRadialGradient(104, 96, 10, 128, 128, 126);
  g.addColorStop(0, colStr);
  g.addColorStop(0.68, colStr);
  g.addColorStop(1, '#12070d');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);

  // Subtle curved jewel rim crescent (keeps center richly colored)
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(128, 128, 92, -Math.PI * 0.85, -Math.PI * 0.25);
  ctx.stroke();

  ctx.strokeStyle = '#ffdf8c';
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.arc(128, 128, 114, 0, Math.PI * 2);
  ctx.stroke();

  // Dark inner medallion backing so numerals read cleanly even at 256x160 thumbnail scale
  ctx.beginPath();
  ctx.arc(128, 128, 66, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(8, 10, 18, 0.48)';
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(255, 240, 195, 0.85)';
  ctx.stroke();

  ctx.font = `900 58px ${UI_FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 12;
  ctx.strokeStyle = '#06080f';
  ctx.strokeText(label, 128, 130);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(label, 128, 130);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createFloorAlphaTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(128, 128, 22, 128, 128, 126);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.55, 'rgba(255,255,255,0.55)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(canvas);
}

export function createLiveDmdTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;

  function drawDots(text, cx, topY, pitch, color, glow) {
    const upper = String(text).toUpperCase();
    const step = 6 * pitch;
    const x0 = cx - (upper.length * step - pitch) * 0.5;
    const r = pitch * 0.42;
    ctx.save();
    ctx.fillStyle = color;
    ctx.shadowColor = glow;
    ctx.shadowBlur = pitch * 2.2;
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
    ctx.restore();
  }

  function update(state) {
    const mode = LIGHTING_MODES[state.lightingMode];
    const rules = state.rules;
    ctx.fillStyle = '#090606';
    ctx.fillRect(0, 0, 512, 160);

    ctx.fillStyle = '#22140d';
    ctx.beginPath();
    for (let x = 8; x < 508; x += 8) {
      for (let y = 8; y < 156; y += 8) {
        ctx.moveTo(x + 1.8, y);
        ctx.arc(x, y, 1.8, 0, Math.PI * 2);
      }
    }
    ctx.fill();

    const banner = rules.dmdBanner;
    const scoreStr = rules.score.toLocaleString('en-US');
    const mult = getMultiplier(rules);

    if (banner.timer > 0 && banner.title) {
      const col = banner.accent === 'cyan' ? '#3cf4ff' : banner.accent === 'orange' ? '#ff8030' : mode.dmdBright;
      drawDots(banner.title, 256, 14, banner.title.length > 14 ? 4.2 : 5.2, col, col);
      if (banner.subtitle) drawDots(banner.subtitle, 256, 58, 3.0, mode.dmdPrimary, mode.dmdPrimary);
      drawDots(scoreStr, 256, 90, 4.4, mode.dmdBright, mode.dmdPrimary);
    } else {
      drawDots(mode.label, 256, 12, 3.0, mode.dmdPrimary, mode.dmdPrimary);
      drawDots(scoreStr, 256, 44, scoreStr.length > 9 ? 5.6 : 6.6, mode.dmdBright, mode.dmdPrimary);
    }

    ctx.fillStyle = `${mode.dmdPrimary}66`;
    ctx.fillRect(16, 126, 480, 2);
    drawDots(`BALL ${state.ballNumber}/${state.ballsTotal}`, 124, 134, 2.8, mode.dmdPrimary, mode.dmdPrimary);
    drawDots(`MULT ${mult}X`, 392, 134, 2.8, mode.dmdBright, mode.dmdPrimary);
    texture.needsUpdate = true;
  }

  return { texture, update };
}

/**
 * Clean high-contrast studio reflection softbox environment map (pure liquid-mercury chrome
 * reflections on 3D pinballs and chrome wireform rails — zero blocky soccer-ball artifacts!).
 */
export function createStudioEnvMap(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x162238);

  // Smooth large overhead studio light dome + soft warm/cool rim softboxes
  const topDome = new THREE.Mesh(
    new THREE.SphereGeometry(28, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.48),
    new THREE.MeshBasicMaterial({ color: 0xf4f8ff, side: THREE.BackSide })
  );
  envScene.add(topDome);

  const horizonBand = new THREE.Mesh(
    new THREE.CylinderGeometry(26, 26, 10, 32, 1, true),
    new THREE.MeshBasicMaterial({ color: 0x3b4f74, side: THREE.BackSide })
  );
  horizonBand.position.y = -2;
  envScene.add(horizonBand);

  const warmStrip = new THREE.Mesh(
    new THREE.PlaneGeometry(36, 10),
    new THREE.MeshBasicMaterial({ color: 0xffe5ad, side: THREE.DoubleSide })
  );
  warmStrip.position.set(16, 10, 8);
  warmStrip.lookAt(0, 0, 0);
  envScene.add(warmStrip);

  const coolStrip = new THREE.Mesh(
    new THREE.PlaneGeometry(36, 10),
    new THREE.MeshBasicMaterial({ color: 0x9ef6ff, side: THREE.DoubleSide })
  );
  coolStrip.position.set(-16, 9, -6);
  coolStrip.lookAt(0, 0, 0);
  envScene.add(coolStrip);

  const rt = pmrem.fromScene(envScene, 0.08);
  pmrem.dispose();
  return rt.texture;
}
