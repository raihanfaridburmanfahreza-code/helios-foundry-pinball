// 480Hz Swept Continuous Collision Detection (CCD) pinball physics engine:
// anti-tunneling swept segment resolution, live-catch cradle damping, lever-arm flipper impulse,
// elevated 3D sky-ramp spline traversal, spinner torque, ball-ball multiball collisions, plunger.

import {
  BALL_DRAG,
  BALL_GRAVITY,
  MAX_BALL_SPEED,
  PLUNGER_MAX_SPEED,
  PLUNGER_MIN_SPEED,
} from './config.js';

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function closestOnSegment(px, py, ax, ay, bx, by) {
  const abx = bx - ax;
  const aby = by - ay;
  const lenSq = abx * abx + aby * aby;
  if (lenSq < 1e-6) return { x: ax, y: ay, t: 0 };
  const t = clamp(((px - ax) * abx + (py - ay) * aby) / lenSq, 0, 1);
  return { x: ax + abx * t, y: ay + aby * t, t };
}

/**
 * Swept CCD check against a wall segment: detects fast-ball crossings between (prevX, prevY)
 * and (ball.x, ball.y) so high-speed shots never tunnel through thin walls or flippers.
 */
function resolveSweptSegment(ball, prevX, prevY, ax, ay, bx, by, restitution) {
  const closest = closestOnSegment(ball.x, ball.y, ax, ay, bx, by);
  let dx = ball.x - closest.x;
  let dy = ball.y - closest.y;
  let distSq = dx * dx + dy * dy;

  // Continuous line-intersection backup if ball center crossed the segment within this 480Hz tick
  if (distSq >= ball.r * ball.r) {
    const sx = ball.x - prevX;
    const sy = ball.y - prevY;
    const ex = bx - ax;
    const ey = by - ay;
    const denom = sx * ey - sy * ex;
    if (Math.abs(denom) > 1e-6) {
      const qpx = ax - prevX;
      const qpy = ay - prevY;
      const t = (qpx * ey - qpy * ex) / denom;
      const u = (qpx * sy - qpy * sx) / denom;
      if (t >= 0 && t <= 1 && u >= 0 && u <= 1) {
        // Rewind to pre-crossing side using segment normal facing prev position
        const segLen = Math.hypot(ex, ey) || 1;
        let nx = -ey / segLen;
        let ny = ex / segLen;
        if ((prevX - ax) * nx + (prevY - ay) * ny < 0) {
          nx = -nx;
          ny = -ny;
        }
        const hitX = ax + ex * u;
        const hitY = ay + ey * u;
        ball.x = hitX + nx * (ball.r + 0.25);
        ball.y = hitY + ny * (ball.r + 0.25);
        const vn = ball.vx * nx + ball.vy * ny;
        if (vn < 0) {
          ball.vx -= (1 + restitution) * vn * nx;
          ball.vy -= (1 + restitution) * vn * ny;
        }
        return { nx, ny, impact: Math.abs(vn), hitX, hitY };
      }
    }
    return null;
  }

  if (distSq < 1e-8) return null;
  const dist = Math.sqrt(distSq);
  const nx = dx / dist;
  const ny = dy / dist;
  ball.x += nx * (ball.r - dist);
  ball.y += ny * (ball.r - dist);
  const vn = ball.vx * nx + ball.vy * ny;
  if (vn < 0) {
    ball.vx -= (1 + restitution) * vn * nx;
    ball.vy -= (1 + restitution) * vn * ny;
  }
  return { nx, ny, impact: Math.abs(vn), hitX: closest.x, hitY: closest.y };
}

function resolvePost(ball, px, py, pr, restitution) {
  const dx = ball.x - px;
  const dy = ball.y - py;
  const minDist = ball.r + pr;
  const distSq = dx * dx + dy * dy;
  if (distSq >= minDist * minDist || distSq < 1e-8) return false;
  const dist = Math.sqrt(distSq);
  const nx = dx / dist;
  const ny = dy / dist;
  ball.x += nx * (minDist - dist);
  ball.y += ny * (minDist - dist);
  const vn = ball.vx * nx + ball.vy * ny;
  if (vn < 0) {
    ball.vx -= (1 + restitution) * vn * nx;
    ball.vy -= (1 + restitution) * vn * ny;
  }
  return true;
}

function resolveSweptFlipper(ball, def, fl) {
  const tipX = def.pivotX + Math.cos(fl.angle) * def.length;
  const tipY = def.pivotY + Math.sin(fl.angle) * def.length;
  const closest = closestOnSegment(ball.x, ball.y, def.pivotX, def.pivotY, tipX, tipY);
  const localR = def.baseRadius + (def.tipRadius - def.baseRadius) * closest.t;
  const minDist = ball.r + localR;
  const dx = ball.x - closest.x;
  const dy = ball.y - closest.y;
  const distSq = dx * dx + dy * dy;
  if (distSq >= minDist * minDist || distSq < 1e-8) return false;

  const dist = Math.sqrt(distSq);
  const nx = dx / dist;
  const ny = dy / dist;
  ball.x += nx * (minDist - dist + 0.35);
  ball.y += ny * (minDist - dist + 0.35);

  const armX = closest.x - def.pivotX;
  const armY = closest.y - def.pivotY;
  const surfVx = -fl.omega * armY;
  const surfVy = fl.omega * armX;

  const relVx = ball.vx - surfVx;
  const relVy = ball.vy - surfVy;
  const relVn = relVx * nx + relVy * ny;

  if (relVn < 0) {
    const snappingUp = (def.side < 0 && fl.omega < -4) || (def.side > 0 && fl.omega > 4);
    // Live-catch / cradle aim: holding flipper steady near base damps bounce softly for aimed shots!
    const liveCatch = fl.pressed && !snappingUp && closest.t < 0.45;
    const bounce = snappingUp ? 0.64 : liveCatch ? 0.14 : 0.24;
    ball.vx -= (1 + bounce) * relVn * nx;
    ball.vy -= (1 + bounce) * relVn * ny;
    if (liveCatch) {
      ball.vx *= 0.86;
      ball.vy *= 0.88;
    } else if (snappingUp) {
      const lever = 0.56 + 0.74 * closest.t;
      ball.vx += surfVx * 0.44 * lever;
      ball.vy += surfVy * 0.50 * lever;
      if (ball.vy > -460) ball.vy = Math.min(ball.vy, -540 - 360 * closest.t);
    }
  }
  return true;
}

function sampleSplineAtDist(spline, dist) {
  const n = spline.length;
  if (dist <= 0) return { ...spline[0], tx: spline[1].x - spline[0].x, ty: spline[1].y - spline[0].y };
  if (dist >= spline[n - 1].dist) {
    return { ...spline[n - 1], tx: spline[n - 1].x - spline[n - 2].x, ty: spline[n - 1].y - spline[n - 2].y };
  }
  let lo = 0;
  let hi = n - 1;
  while (lo + 1 < hi) {
    const mid = (lo + hi) >> 1;
    if (spline[mid].dist <= dist) lo = mid;
    else hi = mid;
  }
  const a = spline[lo];
  const b = spline[hi];
  const f = (dist - a.dist) / Math.max(1e-5, b.dist - a.dist);
  return {
    x: a.x + (b.x - a.x) * f,
    y: a.y + (b.y - a.y) * f,
    z: a.z + (b.z - a.z) * f,
    tx: b.x - a.x,
    ty: b.y - a.y,
  };
}

function resolveBallToBall(a, b) {
  if (a.rampId !== null || b.rampId !== null || a.vaultTimer > 0 || b.vaultTimer > 0) return;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const minDist = a.r + b.r;
  const distSq = dx * dx + dy * dy;
  if (distSq >= minDist * minDist || distSq < 1e-8) return;
  const dist = Math.sqrt(distSq);
  const nx = dx / dist;
  const ny = dy / dist;
  const halfOverlap = (minDist - dist) * 0.5;
  a.x -= nx * halfOverlap;
  a.y -= ny * halfOverlap;
  b.x += nx * halfOverlap;
  b.y += ny * halfOverlap;
  const vn = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
  if (vn < 0) {
    const imp = -0.94 * vn;
    a.vx -= imp * nx;
    a.vy -= imp * ny;
    b.vx += imp * nx;
    b.vy += imp * ny;
  }
}

export function stepSweptPhysics480(state, geom, controls, dt, cb) {
  // 1. Update 3D mechanical flippers (lower twin + 3rd Upper Glass Gantry mini-flipper)
  for (let i = 0; i < geom.flippers.length; i += 1) {
    const def = geom.flippers[i];
    const fl = state.flippers[i];
    const pressed = !state.tilted && (
      def.isUpper
        ? (controls.upperFlipper || controls.rightFlipper)
        : def.side < 0 ? controls.leftFlipper : controls.rightFlipper
    );
    const target = pressed ? def.activeAngle : def.restAngle;
    const prev = fl.angle;
    const diff = target - fl.angle;
    const boost = state.workshopMods ? state.workshopMods.flipperBoost : 1.0;
    const step = (pressed ? def.upSpeed * boost : def.downSpeed) * dt;
    fl.angle = Math.abs(diff) <= step ? target : fl.angle + Math.sign(diff) * step;
    fl.omega = (fl.angle - prev) / dt;
    fl.pressed = pressed;
  }

  // 2. Update brass orbit spinner
  if (Math.abs(state.spinner.omega) > 0.05) {
    const prevHalf = Math.floor(state.spinner.angle / Math.PI);
    state.spinner.angle += state.spinner.omega * dt;
    state.spinner.omega *= Math.exp(-1.9 * dt);
    if (Math.floor(state.spinner.angle / Math.PI) !== prevHalf) {
      cb.onSpinnerPulse(geom.spinner.x, geom.spinner.y);
    }
  } else {
    state.spinner.omega = 0;
  }

  // 3. Step every active chrome steel ball
  for (let bi = 0; bi < state.balls.length; bi += 1) {
    const ball = state.balls[bi];
    if (!ball.active) continue;

    if (ball.rampCooldown > 0) ball.rampCooldown = Math.max(0, ball.rampCooldown - dt);
    if (ball.vaultCooldown > 0) ball.vaultCooldown = Math.max(0, ball.vaultCooldown - dt);
    if (ball.orbitCooldown > 0) ball.orbitCooldown = Math.max(0, ball.orbitCooldown - dt);

    if (ball.vaultTimer > 0) {
      ball.vaultTimer -= dt;
      ball.x = geom.lockVault.x;
      ball.y = geom.lockVault.y;
      ball.z = 2;
      ball.vx = 0;
      ball.vy = 0;
      if (ball.vaultTimer <= 0) {
        ball.vx = geom.lockVault.ejectVx + (state.rng.next() - 0.5) * 90;
        ball.vy = geom.lockVault.ejectVy;
        ball.vaultCooldown = 1.25;
        cb.onVaultEject(ball.x, ball.y);
      }
      continue;
    }

    if (ball.rampId !== null) {
      const ramp = geom.ramps[ball.rampId];
      const curS = sampleSplineAtDist(ramp.spline, ball.rampDist);
      const tLen = Math.hypot(curS.tx, curS.ty) || 1;
      const slopeAccel = BALL_GRAVITY * (curS.ty / tLen) * 0.5 + 90;
      ball.rampSpeed = clamp(ball.rampSpeed + slopeAccel * dt, 390, 1200);
      ball.rampDist += ball.rampSpeed * dt;
      if (ball.rampDist >= ramp.totalLength) {
        const endPt = ramp.spline[ramp.spline.length - 1];
        ball.x = endPt.x;
        ball.y = endPt.y;
        ball.z = 0;
        ball.vx = ramp.exitVx;
        ball.vy = ramp.exitVy;
        ball.rampId = null;
        ball.rampCooldown = 0.75;
        cb.onRampComplete(ramp, ball);
      } else {
        const nextS = sampleSplineAtDist(ramp.spline, ball.rampDist);
        const dLen = Math.hypot(nextS.tx, nextS.ty) || 1;
        ball.x = nextS.x;
        ball.y = nextS.y;
        ball.z = nextS.z;
        ball.vx = (nextS.tx / dLen) * ball.rampSpeed;
        ball.vy = (nextS.ty / dLen) * ball.rampSpeed;
        if (!ball.rampApexHit && ball.rampDist >= ramp.totalLength * 0.36) {
          ball.rampApexHit = true;
          cb.onRampApex(ramp, ball);
        }
      }
      continue;
    }

    const prevX = ball.x;
    const prevY = ball.y;
    ball.z = Math.max(0, ball.z - 70 * dt);
    ball.vy += BALL_GRAVITY * dt;
    const drag = Math.exp(-BALL_DRAG * dt);
    ball.vx *= drag;
    ball.vy *= drag;
    const spd = Math.hypot(ball.vx, ball.vy);
    if (spd > MAX_BALL_SPEED) {
      const s = MAX_BALL_SPEED / spd;
      ball.vx *= s;
      ball.vy *= s;
    }
    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;

    // Shooter lane plunger contact & release impulse
    if (ball.x >= geom.plunger.laneMinX) {
      const surfY = geom.plunger.restY + state.plunger.pull * geom.plunger.maxPull;
      if (ball.y + ball.r > surfY) {
        ball.y = surfY - ball.r;
        if (ball.vy > 0) ball.vy = -ball.vy * 0.14;
        ball.vx *= 0.8;
        ball.inShooter = true;
      }
      if (state.plunger.justReleased > 0 && ball.y > surfY - ball.r - 18) {
        const pwr = state.plunger.releasePower;
        ball.vy = -(PLUNGER_MIN_SPEED + (PLUNGER_MAX_SPEED - PLUNGER_MIN_SPEED) * pwr);
        ball.vx = (state.rng.next() - 0.5) * 16;
        ball.inShooter = false;
        cb.onPlungerLaunch(pwr);
      }
    } else {
      ball.inShooter = false;
    }

    for (let i = 0; i < geom.walls.length; i += 1) {
      const w = geom.walls[i];
      resolveSweptSegment(ball, prevX, prevY, w.ax, w.ay, w.bx, w.by, w.restitution);
    }

    for (let i = 0; i < geom.oneWayGates.length; i += 1) {
      const g = geom.oneWayGates[i];
      if (ball.vx * g.allowNx + ball.vy * g.allowNy < 0 && ball.x < 504) {
        resolveSweptSegment(ball, prevX, prevY, g.ax, g.ay, g.bx, g.by, g.restitution);
      }
    }

    for (let i = 0; i < geom.posts.length; i += 1) {
      resolvePost(ball, geom.posts[i].x, geom.posts[i].y, geom.posts[i].r, 0.65);
    }

    // Pop bumpers (radial kick + real-time 3D light burst!)
    for (let i = 0; i < geom.bumpers.length; i += 1) {
      const b = geom.bumpers[i];
      const dx = ball.x - b.x;
      const dy = ball.y - b.y;
      const minD = ball.r + b.r;
      const dSq = dx * dx + dy * dy;
      if (dSq < minD * minD && dSq > 1e-8) {
        const d = Math.sqrt(dSq);
        const nx = dx / d;
        const ny = dy / d;
        ball.x = b.x + nx * (minD + 0.6);
        ball.y = b.y + ny * (minD + 0.6);
        const kick = state.tilted ? 240 : 785;
        ball.vx = nx * kick + (state.rng.next() - 0.5) * 36;
        ball.vy = ny * kick + (state.rng.next() - 0.5) * 36;
        cb.onBumperHit(b, ball);
      }
    }

    // Slingshot rubber kickers
    for (let i = 0; i < geom.slingshots.length; i += 1) {
      const sl = geom.slingshots[i];
      const k = sl.kicker;
      const hit = resolveSweptSegment(ball, prevX, prevY, k.ax, k.ay, k.bx, k.by, 0.72);
      if (hit && hit.impact > 75 && !state.tilted && hit.nx * k.nx + hit.ny * k.ny > 0.35) {
        ball.vx = k.nx * k.kick + (state.rng.next() - 0.5) * 40;
        ball.vy = k.ny * k.kick + (state.rng.next() - 0.5) * 40;
        cb.onSlingshotHit(sl, hit.hitX, hit.hitY);
      }
    }

    // Drop target bank (active when upright)
    for (let i = 0; i < geom.dropTargets.length; i += 1) {
      if (state.dropTargetsDown[i]) continue;
      const t = geom.dropTargets[i];
      const hit = resolveSweptSegment(ball, prevX, prevY, t.ax, t.ay, t.bx, t.by, 0.62);
      if (hit) cb.onDropTargetHit(i, hit.hitX, hit.hitY);
    }

    // Standup target bank
    for (let i = 0; i < geom.standupTargets.length; i += 1) {
      const t = geom.standupTargets[i];
      const hit = resolveSweptSegment(ball, prevX, prevY, t.ax, t.ay, t.bx, t.by, 0.66);
      if (hit && state.standupCooldowns[i] <= 0) {
        state.standupCooldowns[i] = 0.22;
        cb.onStandupTargetHit(i, hit.hitX, hit.hitY);
      }
    }

    // Mechanical flippers (2 lower + 3rd upper mini-flipper on Upper Glass Gantry)
    for (let i = 0; i < geom.flippers.length; i += 1) {
      resolveSweptFlipper(ball, geom.flippers[i], state.flippers[i]);
    }

    // Pop-Up 3D Solar Titan Boss + 5 Orbiting Destructible Hexagonal Shield Plates!
    if (state.boss && state.boss.active && state.boss.pop > 0.35 && !state.tilted && geom.boss) {
      const bDef = geom.boss;
      let hitShield = false;
      for (let si = 0; si < bDef.shieldCount; si += 1) {
        if (!state.boss.shields[si]) continue;
        const ang = state.boss.shieldAngle + (si / bDef.shieldCount) * Math.PI * 2;
        const sx = bDef.x + Math.cos(ang) * bDef.shieldOrbitR;
        const sy = bDef.y + Math.sin(ang) * bDef.shieldOrbitR;
        const dx = ball.x - sx;
        const dy = ball.y - sy;
        const minD = ball.r + bDef.shieldR;
        const dSq = dx * dx + dy * dy;
        if (dSq < minD * minD && dSq > 1e-8) {
          const d = Math.sqrt(dSq);
          const nx = dx / d;
          const ny = dy / d;
          ball.x = sx + nx * (minD + 1.0);
          ball.y = sy + ny * (minD + 1.0);
          ball.vx = nx * 760 + (state.rng.next() - 0.5) * 40;
          ball.vy = ny * 760 + (state.rng.next() - 0.5) * 40;
          if (cb.onBossShieldHit) cb.onBossShieldHit(si, sx, sy, ball);
          hitShield = true;
          break;
        }
      }
      if (!hitShield) {
        const dx = ball.x - bDef.x;
        const dy = ball.y - bDef.y;
        const minD = ball.r + bDef.coreR;
        const dSq = dx * dx + dy * dy;
        if (dSq < minD * minD && dSq > 1e-8) {
          const d = Math.sqrt(dSq);
          const nx = dx / d;
          const ny = dy / d;
          ball.x = bDef.x + nx * (minD + 1.2);
          ball.y = bDef.y + ny * (minD + 1.2);
          ball.vx = nx * 820;
          ball.vy = ny * 820;
          if (cb.onBossCoreHit) cb.onBossCoreHit(bDef.x, bDef.y, ball);
        }
      }
    }

    // Center Pop-Up "Heat Shield" Drain Post (physical elastic blocker when raised!)
    if (state.centerPost && state.centerPost.raised > 0.35 && !state.tilted) {
      const cp = geom.centerPost;
      if (resolvePost(ball, cp.x, cp.y, cp.r, 0.88)) {
        ball.vy = Math.min(ball.vy, -380);
        ball.vx += (ball.x < cp.x ? -1 : 1) * 85;
        if (cb.onCenterPostSave) cb.onCenterPostSave(cp.x, cp.y);
      }
    }

    // Rollover switches (H-E-L-I-O-S)
    for (let i = 0; i < geom.rollovers.length; i += 1) {
      const ro = geom.rollovers[i];
      if (Math.hypot(ball.x - ro.x, ball.y - ro.y) < ro.r + ball.r * 0.45 && state.rolloverCooldowns[i] <= 0) {
        state.rolloverCooldowns[i] = 0.35;
        cb.onRolloverHit(i, ro.x, ro.y);
      }
    }

    // Left orbit brass spinner
    if (Math.abs(ball.x - geom.spinner.x) < geom.spinner.radius && Math.abs(ball.y - geom.spinner.y) < 16 && Math.abs(ball.vy) > 120) {
      const push = clamp(-ball.vy * 0.068, -64, 64);
      if (Math.abs(push) > Math.abs(state.spinner.omega) * 0.45) state.spinner.omega += push * 0.55;
    }

    // Orbit loops
    if (ball.orbitCooldown <= 0 && ball.vy < -240) {
      for (let i = 0; i < geom.orbitSensors.length; i += 1) {
        const o = geom.orbitSensors[i];
        if (Math.hypot(ball.x - o.x, ball.y - o.y) < o.r) {
          ball.orbitCooldown = 1.3;
          cb.onOrbitShot(o.id, o.x, o.y);
        }
      }
    }

    // Raised 3D Sky-Ramp entrances
    if (ball.rampCooldown <= 0 && !state.tilted) {
      for (let i = 0; i < geom.ramps.length; i += 1) {
        const ramp = geom.ramps[i];
        if (Math.hypot(ball.x - ramp.entryX, ball.y - ramp.entryY) < ramp.entryRadius && ball.vy < -ramp.minUpSpeed) {
          ball.rampId = i;
          ball.rampDist = 8;
          ball.rampSpeed = clamp(Math.hypot(ball.vx, ball.vy) * 0.94, 560, 1120);
          ball.rampApexHit = false;
          cb.onRampEnter(ramp, ball);
          break;
        }
      }
    }

    // Reactor Bank / Lock Vault scoop
    if (ball.vaultCooldown <= 0 && ball.rampId === null && !state.tilted) {
      if (Math.hypot(ball.x - geom.lockVault.x, ball.y - geom.lockVault.y) < geom.lockVault.r && Math.hypot(ball.vx, ball.vy) < 1020) {
        ball.vaultTimer = 0.60;
        cb.onVaultCapture(ball);
      }
    }

    // Left outlane laser kickback
    if (state.kickbackLit && !state.tilted) {
      if (Math.hypot(ball.x - geom.kickback.x, ball.y - geom.kickback.y) < geom.kickback.radius && ball.vy > 40) {
        ball.vy = geom.kickback.launchVy;
        ball.vx = 58;
        cb.onKickbackFire(geom.kickback.x, geom.kickback.y);
      }
    }

    // Anti-stall recovery outside shooter lane
    if (!ball.inShooter && Math.hypot(ball.vx, ball.vy) < 18 && ball.y < 760) {
      ball.stallTimer += dt;
      if (ball.stallTimer > 2.2) {
        ball.vx += (state.rng.next() - 0.5) * 260;
        ball.vy -= 260;
        ball.stallTimer = 0;
      }
    } else {
      ball.stallTimer = 0;
    }

    if (ball.y > geom.drainY && ball.x < geom.plunger.laneMinX) {
      ball.active = false;
      cb.onBallDrain(ball);
    }
  }

  for (let i = 0; i < state.balls.length; i += 1) {
    if (!state.balls[i].active) continue;
    for (let j = i + 1; j < state.balls.length; j += 1) {
      if (state.balls[j].active) resolveBallToBall(state.balls[i], state.balls[j]);
    }
  }

  if (state.plunger.justReleased > 0) state.plunger.justReleased = 0;
}
