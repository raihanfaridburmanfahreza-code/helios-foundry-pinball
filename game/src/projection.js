// 2.5D angled widebody pinball cabinet perspective projection (playfield x,y,z -> 1024x640 canvas).

import { TABLE_HEIGHT, TABLE_WIDTH } from './config.js';

// Commanding 70%-width widebody cabinet viewport on left, sleek 28% backbox console on right.
export const CABINET_VIEW = {
  centerX: 362,
  topY: 32,
  bottomY: 604,
  topWidth: 506,
  bottomWidth: 668,
  perspectiveK: 0.32,
  zLiftScale: 0.76,
};

export const CONSOLE_VIEW = {
  x: 726,
  y: 14,
  width: 284,
  height: 612,
};

export function projectPoint(x, y, z = 0) {
  const v = Math.max(-0.08, Math.min(1.08, y / TABLE_HEIGHT));
  const k = CABINET_VIEW.perspectiveK;
  const depthFactor = (v * (1 + k * v)) / (1 + k);
  const syBase = CABINET_VIEW.topY + (CABINET_VIEW.bottomY - CABINET_VIEW.topY) * depthFactor;
  const rowWidth = CABINET_VIEW.topWidth + (CABINET_VIEW.bottomWidth - CABINET_VIEW.topWidth) * depthFactor;
  const scale = rowWidth / TABLE_WIDTH;
  const u = x / TABLE_WIDTH - 0.5;
  const sx = CABINET_VIEW.centerX + u * rowWidth;
  const sy = syBase - z * scale * CABINET_VIEW.zLiftScale;
  return { sx, sy, scale, depth: depthFactor };
}

export function projectPath(points, z = 0) {
  const projected = new Array(points.length);
  for (let i = 0; i < points.length; i += 1) {
    const pt = points[i];
    projected[i] = projectPoint(pt.x, pt.y, pt.z ?? z);
  }
  return projected;
}

export function projectShadow(x, y, z = 0) {
  const shiftX = z * 0.34 + (x - TABLE_WIDTH * 0.5) * (z * 0.0008);
  const shiftY = z * 0.42;
  return projectPoint(x + shiftX, y + shiftY, 0);
}

export function unprojectToTable(sx, sy) {
  const clampedSy = Math.max(CABINET_VIEW.topY, Math.min(CABINET_VIEW.bottomY, sy));
  const depthFactor = (clampedSy - CABINET_VIEW.topY) / (CABINET_VIEW.bottomY - CABINET_VIEW.topY);
  const rowWidth = CABINET_VIEW.topWidth + (CABINET_VIEW.bottomWidth - CABINET_VIEW.topWidth) * depthFactor;
  const u = (sx - CABINET_VIEW.centerX) / rowWidth + 0.5;
  const k = CABINET_VIEW.perspectiveK;
  const v = (-1 + Math.sqrt(1 + 4 * k * (1 + k) * depthFactor)) / (2 * k);
  return { x: u * TABLE_WIDTH, y: v * TABLE_HEIGHT };
}
