// Playfield geometry blueprint: walls, arch, shooter lane, bumpers, slingshots, drop targets,
// standup targets, elevated 3D wireform ramps, spinner gate, lock vault, flippers, and drain.

import { PLAYFIELD_CENTER_X, PLAYFIELD_RIGHT, TABLE_HEIGHT, TABLE_WIDTH } from './config.js';

function sampleArc(cx, cy, rx, ry, startAngle, endAngle, segments) {
  const pts = [];
  for (let i = 0; i <= segments; i += 1) {
    const t = i / segments;
    const angle = startAngle + (endAngle - startAngle) * t;
    pts.push({ x: cx + Math.cos(angle) * rx, y: cy + Math.sin(angle) * ry });
  }
  return pts;
}

function polylineToSegments(points, restitution = 0.56, tag = 'wall') {
  const segments = [];
  for (let i = 0; i < points.length - 1; i += 1) {
    segments.push({
      ax: points[i].x,
      ay: points[i].y,
      bx: points[i + 1].x,
      by: points[i + 1].y,
      restitution,
      tag,
    });
  }
  return segments;
}

function sampleCatmullSpline(controlPoints, stepsPerSpan = 12) {
  const result = [];
  const n = controlPoints.length;
  for (let i = 0; i < n - 1; i += 1) {
    const p0 = controlPoints[Math.max(0, i - 1)];
    const p1 = controlPoints[i];
    const p2 = controlPoints[i + 1];
    const p3 = controlPoints[Math.min(n - 1, i + 2)];
    for (let s = 0; s < stepsPerSpan; s += 1) {
      const t = s / stepsPerSpan;
      const t2 = t * t;
      const t3 = t2 * t;
      const x = 0.5 * ((2 * p1.x) + (-p0.x + p2.x) * t + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3);
      const y = 0.5 * ((2 * p1.y) + (-p0.y + p2.y) * t + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3);
      const z = 0.5 * ((2 * p1.z) + (-p0.z + p2.z) * t + (2 * p0.z - 5 * p1.z + 4 * p2.z - p3.z) * t2 + (-p0.z + 3 * p1.z - 3 * p2.z + p3.z) * t3);
      result.push({ x, y, z: Math.max(0, z) });
    }
  }
  result.push({ ...controlPoints[n - 1] });
  // Compute cumulative arc length along the 2D+Z path.
  let totalLen = 0;
  result[0].dist = 0;
  for (let i = 1; i < result.length; i += 1) {
    const dx = result[i].x - result[i - 1].x;
    const dy = result[i].y - result[i - 1].y;
    totalLen += Math.hypot(dx, dy);
    result[i].dist = totalLen;
  }
  return { points: result, totalLength: totalLen };
}

export function buildTableGeometry() {
  // 1. Outer cabinet arch and perimeter walls
  const archPoints = sampleArc(270, 218, 260, 204, Math.PI, Math.PI * 2, 32);
  const leftOuterWall = [
    { x: 10, y: 218 },
    { x: 10, y: 748 },
    { x: 152, y: 838 },
    { x: 184, y: 896 },
  ];
  const rightOuterShooterWall = [
    { x: 530, y: 218 },
    { x: 530, y: 884 },
    { x: 488, y: 884 },
  ];
  // Divider between main playfield and right shooter lane
  const shooterDivider = [
    { x: PLAYFIELD_RIGHT, y: 178 },
    { x: PLAYFIELD_RIGHT, y: 748 },
    { x: 338, y: 838 },
    { x: 306, y: 896 },
  ];
  const shooterInnerWall = [
    { x: 488, y: 178 },
    { x: 488, y: 884 },
  ];

  // Upper rollover guide fins (3 lanes: S-U-N / S-E-A)
  const rolloverDividers = [
    [{ x: 170, y: 92 }, { x: 170, y: 162 }],
    [{ x: 220, y: 92 }, { x: 220, y: 162 }],
    [{ x: 270, y: 92 }, { x: 270, y: 162 }],
    [{ x: 320, y: 92 }, { x: 320, y: 162 }],
  ];

  // Left orbit & spiral ramp inner guide divider
  const leftOrbitDivider = [
    { x: 56, y: 218 },
    { x: 56, y: 368 },
  ];

  // Upper-right arch inner bumper curve guiding balls down from top arch into right orbit/rollovers
  const rightArchDeflector = [
    { x: 426, y: 166 },
    { x: 444, y: 215 },
    { x: 444, y: 318 },
  ];

  // Inlane / outlane rails leading cleanly onto flippers
  const leftInlaneRail = [
    { x: 46, y: 618 },
    { x: 46, y: 726 },
    { x: 150, y: 786 },
  ];
  const rightInlaneRail = [
    { x: 444, y: 618 },
    { x: 444, y: 726 },
    { x: 340, y: 786 },
  ];

  // Left mid drop-target backing wall & right mid standup backing wall
  const leftMidWall = [
    { x: 10, y: 420 },
    { x: 42, y: 438 },
    { x: 64, y: 552 },
    { x: 10, y: 582 },
  ];
  const rightMidWall = [
    { x: PLAYFIELD_RIGHT, y: 405 },
    { x: 452, y: 422 },
    { x: 432, y: 534 },
    { x: PLAYFIELD_RIGHT, y: 572 },
  ];

  const walls = [
    ...polylineToSegments(archPoints, 0.52, 'arch'),
    ...polylineToSegments(leftOuterWall, 0.56, 'outer'),
    ...polylineToSegments(rightOuterShooterWall, 0.45, 'shooter'),
    ...polylineToSegments(shooterDivider, 0.56, 'divider'),
    ...polylineToSegments(shooterInnerWall, 0.45, 'shooter'),
    ...rolloverDividers.flatMap((pts) => polylineToSegments(pts, 0.58, 'rollover_fin')),
    ...polylineToSegments(leftOrbitDivider, 0.55, 'orbit_wall'),
    ...polylineToSegments(rightArchDeflector, 0.55, 'orbit_wall'),
    ...polylineToSegments(leftInlaneRail, 0.48, 'inlane'),
    ...polylineToSegments(rightInlaneRail, 0.48, 'inlane'),
    ...polylineToSegments(leftMidWall, 0.62, 'mid_wall'),
    ...polylineToSegments(rightMidWall, 0.62, 'mid_wall'),
  ];

  // One-way gate at shooter lane exit: allows ball moving left/up out of shooter lane, blocks re-entry.
  const oneWayGates = [
    {
      ax: 486,
      ay: 178,
      bx: 518,
      by: 122,
      // Normal pointing into playfield (left-downward): balls with velocity against normal can't enter shooter lane.
      allowNx: -0.86,
      allowNy: -0.51,
      restitution: 0.48,
    },
  ];

  // Round rubber posts (gives crisp authentic rebounds at lane tips and sling corners)
  const posts = [
    { x: 170, y: 92, r: 5 },
    { x: 220, y: 92, r: 5 },
    { x: 270, y: 92, r: 5 },
    { x: 320, y: 92, r: 5 },
    { x: 170, y: 162, r: 5 },
    { x: 220, y: 162, r: 5 },
    { x: 270, y: 162, r: 5 },
    { x: 320, y: 162, r: 5 },
    { x: 56, y: 218, r: 6 },
    { x: 56, y: 368, r: 6 },
    { x: 46, y: 618, r: 6 },
    { x: 444, y: 618, r: 6 },
    { x: 84, y: 612, r: 7 },
    { x: 136, y: 698, r: 7 },
    { x: 84, y: 706, r: 7 },
    { x: 406, y: 612, r: 7 },
    { x: 354, y: 698, r: 7 },
    { x: 406, y: 706, r: 7 },
    { x: 152, y: 788, r: 6 },
    { x: 338, y: 788, r: 6 },
  ];

  // 3 Oversized Pop Bumpers in classic high-energy triangle
  const bumpers = [
    { id: 0, x: 192, y: 244, r: 28, colorRole: 'primary', label: '3500' },
    { id: 1, x: 298, y: 244, r: 28, colorRole: 'secondary', label: '3500' },
    { id: 2, x: PLAYFIELD_CENTER_X, y: 334, r: 30, colorRole: 'core', label: '5000' },
  ];

  // Twin Triangular Slingshots (with active kicker hypotenuses)
  const slingshots = [
    {
      id: 'left',
      points: [
        { x: 84, y: 612 },
        { x: 136, y: 698 },
        { x: 84, y: 706 },
      ],
      kicker: { ax: 84, ay: 612, bx: 136, by: 698, nx: 0.856, ny: -0.517, kick: 670 },
    },
    {
      id: 'right',
      points: [
        { x: 406, y: 612 },
        { x: 354, y: 698 },
        { x: 406, y: 706 },
      ],
      kicker: { ax: 406, ay: 612, bx: 354, by: 698, nx: -0.856, ny: -0.517, kick: 670 },
    },
  ];

  // Add non-kicker sling sides as standard rubber walls
  for (const sling of slingshots) {
    const [p0, p1, p2] = sling.points;
    walls.push({ ax: p1.x, ay: p1.y, bx: p2.x, by: p2.y, restitution: 0.58, tag: 'sling_back' });
    walls.push({ ax: p2.x, ay: p2.y, bx: p0.x, by: p0.y, restitution: 0.58, tag: 'sling_back' });
  }

  // 3-Bank Foundry Drop Targets along left-mid wall
  const dropTargets = [
    { id: 0, ax: 46, ay: 444, bx: 53, by: 472, nx: 0.97, ny: -0.24 },
    { id: 1, ax: 54, ay: 480, bx: 61, by: 508, nx: 0.97, ny: -0.24 },
    { id: 2, ax: 62, ay: 516, bx: 69, by: 544, nx: 0.97, ny: -0.24 },
  ];

  // 3-Bank Standup Targets along right-mid wall (lights Reactor Lock)
  const standupTargets = [
    { id: 0, ax: 447, ay: 428, bx: 441, by: 456, nx: -0.97, ny: -0.21 },
    { id: 1, ax: 439, ay: 464, bx: 433, by: 492, nx: -0.97, ny: -0.21 },
    { id: 2, ax: 431, ay: 500, bx: 425, by: 528, nx: -0.97, ny: -0.21 },
  ];

  // Upper 3 Rollover Switches (S-U-N / S-E-A)
  const rollovers = [
    { id: 0, x: 195, y: 126, r: 16 },
    { id: 1, x: 245, y: 126, r: 16 },
    { id: 2, x: 295, y: 126, r: 16 },
  ];

  // Mechanical Brass Spinner Gate in Left Orbit
  const spinner = {
    x: 33,
    y: 344,
    width: 40,
    radius: 20,
  };

  // Left & Right Orbit Sensors
  const orbitSensors = [
    { id: 'left', x: 33, y: 245, r: 22 },
    { id: 'right', x: 462, y: 255, r: 22 },
  ];

  // Reactor Lock Vault Scoop (upper left pocket)
  const lockVault = {
    x: 114,
    y: 204,
    r: 19,
    ejectVx: 215,
    ejectVy: 520,
  };

  // Elevated 3D Wireform Ramps (Left Spiral Ramp + Right Sky-Bridge Ramp)
  const leftRampSpline = sampleCatmullSpline([
    { x: 106, y: 368, z: 0 },
    { x: 96, y: 266, z: 24 },
    { x: 64, y: 148, z: 42 },
    { x: 32, y: 175, z: 44 },
    { x: 26, y: 345, z: 38 },
    { x: 34, y: 525, z: 24 },
    { x: 60, y: 632, z: 6 },
    { x: 64, y: 668, z: 0 },
  ], 10);

  const rightRampSpline = sampleCatmullSpline([
    { x: 382, y: 356, z: 0 },
    { x: 400, y: 254, z: 24 },
    { x: 432, y: 144, z: 42 },
    { x: 458, y: 205, z: 44 },
    { x: 456, y: 390, z: 36 },
    { x: 444, y: 545, z: 20 },
    { x: 428, y: 634, z: 6 },
    { x: 426, y: 668, z: 0 },
  ], 10);

  const ramps = [
    {
      id: 'left',
      name: 'SPIRAL RAMP',
      entryX: 106,
      entryY: 368,
      entryRadius: 25,
      minUpSpeed: 310,
      colorRole: 'left',
      arrowOrigin: { x: 122, y: 438 },
      arrowAngle: -1.78,
      spline: leftRampSpline.points,
      totalLength: leftRampSpline.totalLength,
      exitVx: 40,
      exitVy: 220,
    },
    {
      id: 'right',
      name: 'SKY-BRIDGE',
      entryX: 382,
      entryY: 356,
      entryRadius: 25,
      minUpSpeed: 310,
      colorRole: 'right',
      arrowOrigin: { x: 365, y: 428 },
      arrowAngle: -1.36,
      spline: rightRampSpline.points,
      totalLength: rightRampSpline.totalLength,
      exitVx: -40,
      exitVy: 220,
    },
  ];

  // Twin Main Mechanical Flippers (widebody snap action + cradle geometry)
  const flippers = [
    {
      id: 'left',
      side: -1,
      pivotX: 152,
      pivotY: 788,
      length: 73,
      baseRadius: 11.5,
      tipRadius: 6.5,
      restAngle: 0.46,
      activeAngle: -0.68,
      upSpeed: 30.0,
      downSpeed: 17.5,
    },
    {
      id: 'right',
      side: 1,
      pivotX: 338,
      pivotY: 788,
      length: 73,
      baseRadius: 11.5,
      tipRadius: 6.5,
      restAngle: Math.PI - 0.46,
      activeAngle: Math.PI + 0.68,
      upSpeed: 30.0,
      downSpeed: 17.5,
    },
  ];

  // Left outlane laser kickback trigger & shooter plunger bay
  const kickback = {
    x: 28,
    y: 716,
    radius: 17,
    launchVy: -1080,
  };

  const plunger = {
    laneX: 509,
    restY: 816,
    maxPull: 58,
    ballSpawnX: 509,
    ballSpawnY: 798,
    laneMinX: 492,
  };

  const drainY = 880;
  const ballSaveInsert = { x: PLAYFIELD_CENTER_X, y: 744 };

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
    kickback,
    plunger,
    drainY,
    ballSaveInsert,
  };
}
