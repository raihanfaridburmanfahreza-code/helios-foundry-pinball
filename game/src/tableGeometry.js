// Widebody 3D pinball playfield geometry: curved arch, shooter lane, hinged one-way gate,
// H-E-L-I-O-S rollover bank, 3 turbine pop bumpers, twin slingshots, 3-bank drop & standup
// targets, left orbit spinner, Reactor Lock Vault, 2 raised 3D sky-ramps, flippers, MAG-POST.

import { PLAYFIELD_CENTER_X, PLAYFIELD_RIGHT, TABLE_HEIGHT, TABLE_WIDTH } from './config.js';

function sampleArc(cx, cy, rx, ry, startAngle, endAngle, segments) {
  const pts = [];
  for (let i = 0; i <= segments; i += 1) {
    const a = startAngle + ((endAngle - startAngle) * i) / segments;
    pts.push({ x: cx + Math.cos(a) * rx, y: cy + Math.sin(a) * ry });
  }
  return pts;
}

function polylineToSegments(points, restitution = 0.56, tag = 'wall') {
  const segs = [];
  for (let i = 0; i < points.length - 1; i += 1) {
    segs.push({
      ax: points[i].x,
      ay: points[i].y,
      bx: points[i + 1].x,
      by: points[i + 1].y,
      restitution,
      tag,
    });
  }
  return segs;
}

function sampleCatmullSpline(ctrl, stepsPerSpan = 11) {
  const out = [];
  const n = ctrl.length;
  for (let i = 0; i < n - 1; i += 1) {
    const p0 = ctrl[Math.max(0, i - 1)];
    const p1 = ctrl[i];
    const p2 = ctrl[i + 1];
    const p3 = ctrl[Math.min(n - 1, i + 2)];
    for (let s = 0; s < stepsPerSpan; s += 1) {
      const t = s / stepsPerSpan;
      const t2 = t * t;
      const t3 = t2 * t;
      const x = 0.5 * ((2 * p1.x) + (-p0.x + p2.x) * t + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3);
      const y = 0.5 * ((2 * p1.y) + (-p0.y + p2.y) * t + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3);
      const z = 0.5 * ((2 * p1.z) + (-p0.z + p2.z) * t + (2 * p0.z - 5 * p1.z + 4 * p2.z - p3.z) * t2 + (-p0.z + 3 * p1.z - 3 * p2.z + p3.z) * t3);
      out.push({ x, y, z: Math.max(0, z) });
    }
  }
  out.push({ ...ctrl[n - 1] });
  let dist = 0;
  out[0].dist = 0;
  for (let i = 1; i < out.length; i += 1) {
    dist += Math.hypot(out[i].x - out[i - 1].x, out[i].y - out[i - 1].y);
    out[i].dist = dist;
  }
  return { points: out, totalLength: dist };
}

export function buildTableGeometry() {
  const archPoints = sampleArc(270, 218, 260, 204, Math.PI, Math.PI * 2, 34);
  const leftOuter = [{ x: 10, y: 218 }, { x: 10, y: 748 }, { x: 152, y: 838 }, { x: 184, y: 896 }];
  const rightShooterOuter = [{ x: 530, y: 218 }, { x: 530, y: 884 }, { x: 488, y: 884 }];
  const shooterDivider = [{ x: PLAYFIELD_RIGHT, y: 178 }, { x: PLAYFIELD_RIGHT, y: 748 }, { x: 338, y: 838 }, { x: 306, y: 896 }];
  const shooterInner = [{ x: 488, y: 178 }, { x: 488, y: 884 }];

  const rolloverFins = [
    [{ x: 170, y: 92 }, { x: 170, y: 162 }],
    [{ x: 220, y: 92 }, { x: 220, y: 162 }],
    [{ x: 270, y: 92 }, { x: 270, y: 162 }],
    [{ x: 320, y: 92 }, { x: 320, y: 162 }],
  ];
  const leftOrbitWall = [{ x: 56, y: 218 }, { x: 56, y: 368 }];
  const rightArchGuide = [{ x: 426, y: 166 }, { x: 444, y: 215 }, { x: 444, y: 318 }];
  const leftInlane = [{ x: 46, y: 618 }, { x: 46, y: 726 }, { x: 150, y: 786 }];
  const rightInlane = [{ x: 444, y: 618 }, { x: 444, y: 726 }, { x: 340, y: 786 }];
  const leftMidWall = [{ x: 10, y: 420 }, { x: 42, y: 438 }, { x: 64, y: 552 }, { x: 10, y: 582 }];
  const rightMidWall = [{ x: PLAYFIELD_RIGHT, y: 405 }, { x: 452, y: 422 }, { x: 432, y: 534 }, { x: PLAYFIELD_RIGHT, y: 572 }];

  const walls = [
    ...polylineToSegments(archPoints, 0.54, 'arch'),
    ...polylineToSegments(leftOuter, 0.56, 'outer'),
    ...polylineToSegments(rightShooterOuter, 0.45, 'shooter'),
    ...polylineToSegments(shooterDivider, 0.56, 'divider'),
    ...polylineToSegments(shooterInner, 0.45, 'shooter'),
    ...rolloverFins.flatMap((pts) => polylineToSegments(pts, 0.58, 'rollover_fin')),
    ...polylineToSegments(leftOrbitWall, 0.56, 'orbit_wall'),
    ...polylineToSegments(rightArchGuide, 0.56, 'orbit_wall'),
    ...polylineToSegments(leftInlane, 0.48, 'inlane'),
    ...polylineToSegments(rightInlane, 0.48, 'inlane'),
    ...polylineToSegments(leftMidWall, 0.62, 'mid_wall'),
    ...polylineToSegments(rightMidWall, 0.62, 'mid_wall'),
  ];

  const oneWayGates = [
    { ax: 486, ay: 178, bx: 518, by: 122, allowNx: -0.86, allowNy: -0.51, restitution: 0.48 },
  ];

  const posts = [
    { x: 170, y: 92, r: 5 }, { x: 220, y: 92, r: 5 }, { x: 270, y: 92, r: 5 }, { x: 320, y: 92, r: 5 },
    { x: 170, y: 162, r: 5 }, { x: 220, y: 162, r: 5 }, { x: 270, y: 162, r: 5 }, { x: 320, y: 162, r: 5 },
    { x: 56, y: 218, r: 6 }, { x: 56, y: 368, r: 6 },
    { x: 46, y: 618, r: 6 }, { x: 444, y: 618, r: 6 },
    { x: 84, y: 612, r: 7 }, { x: 136, y: 698, r: 7 }, { x: 84, y: 706, r: 7 },
    { x: 406, y: 612, r: 7 }, { x: 354, y: 698, r: 7 }, { x: 406, y: 706, r: 7 },
    { x: 152, y: 788, r: 6 }, { x: 338, y: 788, r: 6 },
  ];

  const bumpers = [
    { id: 0, x: 192, y: 244, r: 29, label: '4000' },
    { id: 1, x: 298, y: 244, r: 29, label: '4000' },
    { id: 2, x: PLAYFIELD_CENTER_X, y: 336, r: 31, label: '5500' },
  ];

  const slingshots = [
    {
      id: 'left',
      points: [{ x: 84, y: 612 }, { x: 136, y: 698 }, { x: 84, y: 706 }],
      kicker: { ax: 84, ay: 612, bx: 136, by: 698, nx: 0.856, ny: -0.517, kick: 690 },
    },
    {
      id: 'right',
      points: [{ x: 406, y: 612 }, { x: 354, y: 698 }, { x: 406, y: 706 }],
      kicker: { ax: 406, ay: 612, bx: 354, by: 698, nx: -0.856, ny: -0.517, kick: 690 },
    },
  ];
  for (const s of slingshots) {
    walls.push({ ax: s.points[1].x, ay: s.points[1].y, bx: s.points[2].x, by: s.points[2].y, restitution: 0.58, tag: 'sling_back' });
    walls.push({ ax: s.points[2].x, ay: s.points[2].y, bx: s.points[0].x, by: s.points[0].y, restitution: 0.58, tag: 'sling_back' });
  }

  const dropTargets = [
    { id: 0, ax: 46, ay: 444, bx: 53, by: 472 },
    { id: 1, ax: 54, ay: 480, bx: 61, by: 508 },
    { id: 2, ax: 62, ay: 516, bx: 69, by: 544 },
  ];

  const standupTargets = [
    { id: 0, ax: 447, ay: 428, bx: 441, by: 456 },
    { id: 1, ax: 439, ay: 464, bx: 433, by: 492 },
    { id: 2, ax: 431, ay: 500, bx: 425, by: 528 },
  ];

  // Upper flipper-shiftable H-E-L rollovers + lower/inlane I-O-S rollovers -> complete H-E-L-I-O-S!
  const rollovers = [
    { id: 0, x: 195, y: 126, r: 16, letter: 'H', upper: true },
    { id: 1, x: 245, y: 126, r: 16, letter: 'E', upper: true },
    { id: 2, x: 295, y: 126, r: 16, letter: 'L', upper: true },
    { id: 3, x: 64, y: 676, r: 15, letter: 'I', upper: false },
    { id: 4, x: 426, y: 676, r: 15, letter: 'O', upper: false },
    { id: 5, x: 33, y: 292, r: 16, letter: 'S', upper: false },
  ];

  const spinner = { x: 33, y: 344, width: 40, radius: 20 };
  const orbitSensors = [
    { id: 'left', x: 33, y: 245, r: 22 },
    { id: 'right', x: 462, y: 255, r: 22 },
  ];
  const lockVault = { x: 114, y: 202, r: 20, ejectVx: 220, ejectVy: 530 };

  // Signature 3D Elevated Sky-Ramps (soaring z up to 68 units with wireform tracks & 3D portal arches)
  const leftRampSpline = sampleCatmullSpline([
    { x: 106, y: 368, z: 0 },
    { x: 96, y: 256, z: 36 },
    { x: 64, y: 136, z: 66 },
    { x: 30, y: 174, z: 68 },
    { x: 24, y: 348, z: 56 },
    { x: 34, y: 528, z: 32 },
    { x: 60, y: 634, z: 10 },
    { x: 64, y: 672, z: 0 },
  ], 10);

  const rightRampSpline = sampleCatmullSpline([
    { x: 382, y: 356, z: 0 },
    { x: 400, y: 248, z: 36 },
    { x: 434, y: 136, z: 66 },
    { x: 462, y: 202, z: 68 },
    { x: 458, y: 392, z: 52 },
    { x: 444, y: 548, z: 28 },
    { x: 428, y: 636, z: 10 },
    { x: 426, y: 672, z: 0 },
  ], 10);

  const ramps = [
    {
      id: 'left',
      name: 'SPIRAL SKY-RAMP',
      shortLabel: 'SPIRAL',
      entryX: 106,
      entryY: 368,
      entryRadius: 26,
      minUpSpeed: 310,
      spline: leftRampSpline.points,
      totalLength: leftRampSpline.totalLength,
      exitVx: 42,
      exitVy: 225,
    },
    {
      id: 'right',
      name: 'SKY-BRIDGE RAMP',
      shortLabel: 'SKY-BRIDGE',
      entryX: 382,
      entryY: 356,
      entryRadius: 26,
      minUpSpeed: 310,
      spline: rightRampSpline.points,
      totalLength: rightRampSpline.totalLength,
      exitVx: -42,
      exitVy: 225,
    },
  ];

  const flippers = [
    {
      id: 'left',
      side: -1,
      pivotX: 152,
      pivotY: 788,
      length: 74,
      baseRadius: 12,
      tipRadius: 6.8,
      restAngle: 0.45,
      activeAngle: -0.66,
      upSpeed: 31.0,
      downSpeed: 18.0,
    },
    {
      id: 'right',
      side: 1,
      pivotX: 338,
      pivotY: 788,
      length: 74,
      baseRadius: 12,
      tipRadius: 6.8,
      restAngle: Math.PI - 0.45,
      activeAngle: Math.PI + 0.66,
      upSpeed: 31.0,
      downSpeed: 18.0,
    },
    {
      id: 'upper_right',
      side: 1,
      isUpper: true,
      pivotX: 424,
      pivotY: 434,
      length: 58,
      baseRadius: 10.5,
      tipRadius: 6.0,
      restAngle: Math.PI - 0.50,
      activeAngle: Math.PI + 0.42,
      upSpeed: 34.0,
      downSpeed: 20.0,
    },
  ];

  // Elevated Upper Glass Gantry Deck hosting the 3rd Upper Mini-Flipper + Pop-Up Solar Titan Boss
  const upperGantry = { minX: 342, maxX: 448, minY: 374, maxY: 486, z: 22 };
  const boss = { x: PLAYFIELD_CENTER_X, y: 505, coreR: 32, shieldOrbitR: 58, shieldR: 16, shieldCount: 5 };

  const centerPost = { x: PLAYFIELD_CENTER_X, y: 822, r: 12.5 };
  const kickback = { x: 28, y: 716, radius: 17, launchVy: -1100 };
  const plunger = { laneX: 509, restY: 816, maxPull: 58, ballSpawnX: 509, ballSpawnY: 798, laneMinX: 492 };

  return {
    width: TABLE_WIDTH,
    height: TABLE_HEIGHT,
    centerX: PLAYFIELD_CENTER_X,
    archPoints,
    walls,
    oneWayGates,
    posts,
    bumpers,
    slingshots,
    dropTargets,
    standupTargets,
    rollovers,
    spinner,
    orbitSensors,
    lockVault,
    ramps,
    flippers,
    upperGantry,
    boss,
    centerPost,
    kickback,
    plunger,
    drainY: 882,
    ballSaveInsert: { x: PLAYFIELD_CENTER_X, y: 744 },
  };
}
