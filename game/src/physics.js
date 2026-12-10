// Sub-stepped 2D+Z rigid-body pinball physics: swept flipper impulses, bumpers, slingshots,
// drop & standup targets, ball-ball multiball collisions, elevated 3D ramp splines, and plunger.

import {
  BALL_DRAG,
  BALL_GRAVITY,
  BALL_RADIUS,
  MAX_BALL_SPEED,
  PLUNGER_MAX_SPEED,
  PLUNGER_MIN_SPEED,
} from './config.js';

function clamp(value, min, max) {
  return value < min ? min : value > max ? max : value;
}

function closestPointOnSegment(px, py, ax, ay, bx, by) {
  const abx = bx - ax;
  const aby = by - ay;
  const lenSq = abx * abx + aby * aby;
  if (lenSq < 1e-6) return { x: ax, y: ay, t: 0 };
  const t = clamp(((px - ax) * abx + (py - ay) * aby) / lenSq, 0, 1);
  return { x: ax + abx * t, y: ay + aby * t, t };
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
  const span = Math.max(1e-5, b.dist - a.dist);
  const f = (dist - a.dist) / span;
  return {
    x: a.x + (b.x - a.x) * f,
    y: a.y + (b.y - a.y) * f,
    z: a.z + (b.z - a.z) * f,
    tx: b.x - a.x,
    ty: b.y - a.y,
  };
}

function resolveCircleVsSegment(ball, ax, ay, bx, by, restitution) {
  const closest = closestPointOnSegment(ball.x, ball.y, ax, ay, bx, by);
  const dx = ball.x - closest.x;
  const dy = ball.y - closest.y;
  const distSq = dx * dx + dy * dy;
  if (distSq >= ball.r * ball.r || distSq < 1e-8) return null;
  const dist = Math.sqrt(distSq);
  const nx = dx / dist;
  const ny = dy / dist;
  const penetration = ball.r - dist;
  ball.x += nx * penetration;
  ball.y += ny * penetration;
  const vn = ball.vx * nx + ball.vy * ny;
  if (vn < 0) {
    ball.vx -= (1 + restitution) * vn * nx;
    ball.vy -= (1 + restitution) * vn * ny;
  }
  return { nx, ny, impact: Math.abs(vn), hitX: closest.x, hitY: closest.y };
}

function resolveCircleVsPost(ball, px, py, pr, restitution) {
  const dx = ball.x - px;
  const dy = ball.y - py;
  const minDist = ball.r + pr;
  const distSq = dx * dx + dy * dy;
  if (distSq >= minDist * minDist || distSq < 1e-8) return null;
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
  return { nx, ny, impact: Math.abs(vn) };
}

function resolveBallVsFlipper(ball, flipperDef, flipperState) {
  const cosA = Math.cos(flipperState.angle);
  const sinA = Math.sin(flipperState.angle);
  const tipX = flipperDef.pivotX + cosA * flipperDef.length;
  const tipY = flipperDef.pivotY + sinA * flipperDef.length;
  const closest = closestPointOnSegment(ball.x, ball.y, flipperDef.pivotX, flipperDef.pivotY, tipX, tipY);
  const localRadius = flipperDef.baseRadius + (flipperDef.tipRadius - flipperDef.baseRadius) * closest.t;
  const minDist = ball.r + localRadius;
  const dx = ball.x - closest.x;
  const dy = ball.y - closest.y;
  const distSq = dx * dx + dy * dy;
  if (distSq >= minDist * minDist || distSq < 1e-8) return false;

  const dist = Math.sqrt(distSq);
  const nx = dx / dist;
  const ny = dy / dist;
  const overlap = minDist - dist;
  ball.x += nx * (overlap + 0.35);
  ball.y += ny * (overlap + 0.35);

  // Tangential velocity of flipper surface at exact lever-arm contact point
  const armX = closest.x - flipperDef.pivotX;
  const armY = closest.y - flipperDef.pivotY;
  const surfVx = -flipperState.omega * armY;
  const surfVy = flipperState.omega * armX;

  const relVx = ball.vx - surfVx;
  const relVy = ball.vy - surfVy;
  const relVn = relVx * nx + relVy * ny;

  if (relVn < 0) {
    // Active upward snap imparts crisp arcade power; held/resting flipper damps softly for cradling.
    const isSnappingUp =
      (flipperDef.side < 0 && flipperState.omega < -4) ||
      (flipperDef.side > 0 && flipperState.omega > 4);
    const bounce = isSnappingUp ? 0.62 : 0.24;
    ball.vx -= (1 + bounce) * relVn * nx;
    ball.vy -= (1 + bounce) * relVn * ny;

    if (isSnappingUp) {
      // Extra lever-scaled impulse so tip shots rip cleanly up ramps and orbits.
      const leverBoost = 0.55 + 0.72 * closest.t;
      ball.vx += surfVx * 0.42 * leverBoost;
      ball.vy += surfVy * 0.48 * leverBoost;
      if (ball.vy > -440) {
        ball.vy = Math.min(ball.vy, -520 - 340 * closest.t);
      }
    }
  }
  return true;
}

function resolveBallVsBall(a, b) {
  if (a.rampId !== null || b.rampId !== null) return;
  if (a.vaultTimer > 0 || b.vaultTimer > 0) return;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const minDist = a.r + b.r;
  const distSq = dx * dx + dy * dy;
  if (distSq >= minDist * minDist || distSq < 1e-8) return;
  const dist = Math.sqrt(distSq);
  const nx = dx / dist;
  const ny = dy / dist;
  const overlap = (minDist - dist) * 0.5;
  a.x -= nx * overlap;
  a.y -= ny * overlap;
  b.x += nx * overlap;
  b.y += ny * overlap;

  const rvx = b.vx - a.vx;
  const rvy = b.vy - a.vy;
  const vn = rvx * nx + rvy * ny;
  if (vn < 0) {
    const impulse = -(1 + 0.88) * vn * 0.5;
    a.vx -= impulse * nx;
    a.vy -= impulse * ny;
    b.vx += impulse * nx;
    b.vy += impulse * ny;
  }
}

export function stepPhysicsSubstep(state, geometry, controls, dt, callbacks) {
  // 1. Update mechanical flippers with snappy angular velocity
  for (let i = 0; i < geometry.flippers.length; i += 1) {
    const def = geometry.flippers[i];
    const fl = state.flippers[i];
    const pressed = !state.tilted && (def.side < 0 ? controls.leftFlipper : controls.rightFlipper);
    const targetAngle = pressed ? def.activeAngle : def.restAngle;
    const prevAngle = fl.angle;
    const diff = targetAngle - fl.angle;
    const maxStep = (pressed ? def.upSpeed : def.downSpeed) * dt;
    if (Math.abs(diff) <= maxStep) {
      fl.angle = targetAngle;
    } else {
      fl.angle += Math.sign(diff) * maxStep;
    }
    fl.omega = (fl.angle - prevAngle) / dt;
    fl.pressed = pressed;
  }

  // 2. Update mechanical spinner angular spin & half-revolution score pulses
  if (Math.abs(state.spinner.omega) > 0.05) {
    const prevHalf = Math.floor(state.spinner.angle / Math.PI);
    state.spinner.angle += state.spinner.omega * dt;
    state.spinner.omega *= Math.exp(-1.95 * dt);
    const nextHalf = Math.floor(state.spinner.angle / Math.PI);
    if (nextHalf !== prevHalf) {
      callbacks.onSpinnerPulse(geometry.spinner.x, geometry.spinner.y);
    }
  } else {
    state.spinner.omega = 0;
  }

  // 3. Step each active ball
  const bumperKick = state.table.bumperKick;
  for (let bIdx = 0; bIdx < state.balls.length; bIdx += 1) {
    const ball = state.balls[bIdx];
    if (!ball.active) continue;

    // Cooldowns on ball sensors
    if (ball.rampCooldown > 0) ball.rampCooldown = Math.max(0, ball.rampCooldown - dt);
    if (ball.vaultCooldown > 0) ball.vaultCooldown = Math.max(0, ball.vaultCooldown - dt);
    if (ball.orbitCooldown > 0) ball.orbitCooldown = Math.max(0, ball.orbitCooldown - dt);

    // Ball held inside Reactor Lock Vault before kickout
    if (ball.vaultTimer > 0) {
      ball.vaultTimer -= dt;
      ball.x = geometry.lockVault.x;
      ball.y = geometry.lockVault.y;
      ball.vx = 0;
      ball.vy = 0;
      ball.z = 2;
      if (ball.vaultTimer <= 0) {
        const jitter = (state.rng.next() - 0.5) * 90;
        ball.vx = geometry.lockVault.ejectVx + jitter;
        ball.vy = geometry.lockVault.ejectVy;
        ball.vaultCooldown = 1.25;
        callbacks.onVaultEject(ball.x, ball.y);
      }
      continue;
    }

    // Ball riding along an elevated 3D wireform ramp spline
    if (ball.rampId !== null) {
      const ramp = geometry.ramps[ball.rampId];
      const prevSample = sampleSplineAtDist(ramp.spline, ball.rampDist);
      const tLen = Math.hypot(prevSample.tx, prevSample.ty) || 1;
      const tyNorm = prevSample.ty / tLen;
      // Gravity along ramp slope: slight deceleration while climbing, exciting acceleration descending.
      const slopeAccel = BALL_GRAVITY * tyNorm * 0.52 + 85;
      ball.rampSpeed = clamp(ball.rampSpeed + slopeAccel * dt, 380, 1180);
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
        callbacks.onRampComplete(ramp, ball);
      } else {
        const sample = sampleSplineAtDist(ramp.spline, ball.rampDist);
        const dirLen = Math.hypot(sample.tx, sample.ty) || 1;
        ball.x = sample.x;
        ball.y = sample.y;
        ball.z = sample.z;
        ball.vx = (sample.tx / dirLen) * ball.rampSpeed;
        ball.vy = (sample.ty / dirLen) * ball.rampSpeed;
        // Fire apex notification once ball reaches top of elevated arch
        if (!ball.rampApexHit && ball.rampDist >= ramp.totalLength * 0.36) {
          ball.rampApexHit = true;
          callbacks.onRampApex(ramp, ball);
        }
      }
      continue;
    }

    // Normal playfield ball dynamics
    ball.z = Math.max(0, ball.z - 60 * dt);
    ball.vy += BALL_GRAVITY * dt;
    const dragFactor = Math.exp(-BALL_DRAG * dt);
    ball.vx *= dragFactor;
    ball.vy *= dragFactor;

    const speed = Math.hypot(ball.vx, ball.vy);
    if (speed > MAX_BALL_SPEED) {
      const s = MAX_BALL_SPEED / speed;
      ball.vx *= s;
      ball.vy *= s;
    }

    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;

    // Shooter lane plunger contact & rest support
    if (ball.x >= geometry.plunger.laneMinX) {
      const plungerSurfaceY = geometry.plunger.restY + state.plunger.pull * geometry.plunger.maxPull;
      if (ball.y + ball.r > plungerSurfaceY) {
        ball.y = plungerSurfaceY - ball.r;
        if (ball.vy > 0) ball.vy = -ball.vy * 0.15;
        ball.vx *= 0.8;
        ball.inShooter = true;
      }
      if (state.plunger.justReleased > 0 && ball.y > plungerSurfaceY - ball.r - 18) {
        const power = state.plunger.releasePower;
        const launchSpeed = PLUNGER_MIN_SPEED + (PLUNGER_MAX_SPEED - PLUNGER_MIN_SPEED) * power;
        ball.vy = -launchSpeed;
        ball.vx = (state.rng.next() - 0.5) * 16;
        ball.inShooter = false;
        callbacks.onPlungerLaunch(power);
      }
    } else {
      ball.inShooter = false;
    }

    // Static playfield walls
    for (let i = 0; i < geometry.walls.length; i += 1) {
      const wall = geometry.walls[i];
      resolveCircleVsSegment(ball, wall.ax, wall.ay, wall.bx, wall.by, wall.restitution);
    }

    // One-way shooter exit gate (blocks ball bouncing back into shooter lane)
    for (let i = 0; i < geometry.oneWayGates.length; i += 1) {
      const gate = geometry.oneWayGates[i];
      const movingIntoShooter = ball.vx * gate.allowNx + ball.vy * gate.allowNy < 0;
      if (movingIntoShooter && ball.x < 504) {
        resolveCircleVsSegment(ball, gate.ax, gate.ay, gate.bx, gate.by, gate.restitution);
      }
    }

    // Round rubber posts
    for (let i = 0; i < geometry.posts.length; i += 1) {
      const post = geometry.posts[i];
      resolveCircleVsPost(ball, post.x, post.y, post.r, 0.65);
    }

    // Pop Bumpers (high-energy radial kick + flash)
    for (let i = 0; i < geometry.bumpers.length; i += 1) {
      const bumper = geometry.bumpers[i];
      const dx = ball.x - bumper.x;
      const dy = ball.y - bumper.y;
      const minDist = ball.r + bumper.r;
      const distSq = dx * dx + dy * dy;
      if (distSq < minDist * minDist && distSq > 1e-8) {
        const dist = Math.sqrt(distSq);
        const nx = dx / dist;
        const ny = dy / dist;
        ball.x = bumper.x + nx * (minDist + 0.6);
        ball.y = bumper.y + ny * (minDist + 0.6);
        const kick = state.tilted ? 220 : bumperKick;
        ball.vx = nx * kick + (state.rng.next() - 0.5) * 35;
        ball.vy = ny * kick + (state.rng.next() - 0.5) * 35;
        callbacks.onBumperHit(bumper, ball);
      }
    }

    // Slingshot rubber kickers
    for (let i = 0; i < geometry.slingshots.length; i += 1) {
      const sling = geometry.slingshots[i];
      const k = sling.kicker;
      const hit = resolveCircleVsSegment(ball, k.ax, k.ay, k.bx, k.by, 0.72);
      if (hit && hit.impact > 75 && !state.tilted) {
        const facingKicker = hit.nx * k.nx + hit.ny * k.ny > 0.35;
        if (facingKicker) {
          ball.vx = k.nx * k.kick + (state.rng.next() - 0.5) * 40;
          ball.vy = k.ny * k.kick + (state.rng.next() - 0.5) * 40;
          callbacks.onSlingshotHit(sling, hit.hitX, hit.hitY);
        }
      }
    }

    // 3-Bank Drop Targets (active only while raised)
    for (let i = 0; i < geometry.dropTargets.length; i += 1) {
      if (state.dropTargetsDown[i]) continue;
      const dtgt = geometry.dropTargets[i];
      const hit = resolveCircleVsSegment(ball, dtgt.ax, dtgt.ay, dtgt.bx, dtgt.by, 0.62);
      if (hit) {
        callbacks.onDropTargetHit(i, hit.hitX, hit.hitY);
      }
    }

    // 3-Bank Standup Targets
    for (let i = 0; i < geometry.standupTargets.length; i += 1) {
      const stgt = geometry.standupTargets[i];
      const hit = resolveCircleVsSegment(ball, stgt.ax, stgt.ay, stgt.bx, stgt.by, 0.66);
      if (hit && state.standupCooldowns[i] <= 0) {
        state.standupCooldowns[i] = 0.22;
        callbacks.onStandupTargetHit(i, hit.hitX, hit.hitY);
      }
    }

    // Mechanical Flippers
    for (let i = 0; i < geometry.flippers.length; i += 1) {
      const hit = resolveBallVsFlipper(ball, geometry.flippers[i], state.flippers[i]);
      if (hit && ball.flipperSoundCooldown <= 0) {
        ball.flipperSoundCooldown = 0.08;
      }
    }
    if (ball.flipperSoundCooldown > 0) {
      ball.flipperSoundCooldown = Math.max(0, ball.flipperSoundCooldown - dt);
    }

    // Upper Rollover Sensors
    for (let i = 0; i < geometry.rollovers.length; i += 1) {
      const ro = geometry.rollovers[i];
      const d = Math.hypot(ball.x - ro.x, ball.y - ro.y);
      if (d < ro.r + ball.r * 0.45 && state.rolloverCooldowns[i] <= 0) {
        state.rolloverCooldowns[i] = 0.35;
        callbacks.onRolloverHit(i, ro.x, ro.y);
      }
    }

    // Mechanical Spinner Gate
    const sp = geometry.spinner;
    if (Math.abs(ball.x - sp.x) < sp.radius && Math.abs(ball.y - sp.y) < 16 && Math.abs(ball.vy) > 120) {
      const spinPush = clamp(-ball.vy * 0.068, -62, 62);
      if (Math.abs(spinPush) > Math.abs(state.spinner.omega) * 0.45) {
        state.spinner.omega += spinPush * 0.55;
      }
    }

    // Orbit Lane Sensors
    if (ball.orbitCooldown <= 0 && ball.vy < -240) {
      for (let i = 0; i < geometry.orbitSensors.length; i += 1) {
        const orb = geometry.orbitSensors[i];
        if (Math.hypot(ball.x - orb.x, ball.y - orb.y) < orb.r) {
          ball.orbitCooldown = 1.3;
          callbacks.onOrbitShot(orb.id, orb.x, orb.y);
        }
      }
    }

    // Elevated Ramp Entrances (enters smoothly when moving fast upward into mouth!)
    if (ball.rampCooldown <= 0 && !state.tilted) {
      for (let i = 0; i < geometry.ramps.length; i += 1) {
        const ramp = geometry.ramps[i];
        const dist = Math.hypot(ball.x - ramp.entryX, ball.y - ramp.entryY);
        if (dist < ramp.entryRadius && ball.vy < -ramp.minUpSpeed) {
          ball.rampId = i;
          ball.rampDist = 8;
          ball.rampSpeed = clamp(Math.hypot(ball.vx, ball.vy) * 0.92, 540, 1080);
          ball.rampApexHit = false;
          callbacks.onRampEnter(ramp, ball);
          break;
        }
      }
    }

    // Reactor Lock Vault Scoop
    if (ball.vaultCooldown <= 0 && ball.rampId === null && !state.tilted) {
      const lv = geometry.lockVault;
      const dist = Math.hypot(ball.x - lv.x, ball.y - lv.y);
      if (dist < lv.r && Math.hypot(ball.vx, ball.vy) < 980) {
        ball.vaultTimer = 0.62;
        callbacks.onVaultCapture(ball);
      }
    }

    // Left Outlane Laser Kickback
    if (state.kickbackLit && !state.tilted) {
      const kb = geometry.kickback;
      if (Math.hypot(ball.x - kb.x, ball.y - kb.y) < kb.radius && ball.vy > 40) {
        ball.vy = kb.launchVy;
        ball.vx = 55;
        callbacks.onKickbackFire(kb.x, kb.y);
      }
    }

    // Anti-stall safeguard (prevents any unexpected wedge outside shooter lane)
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

    // Center drain check
    if (ball.y > geometry.drainY && ball.x < geometry.plunger.laneMinX) {
      ball.active = false;
      callbacks.onBallDrain(ball);
    }
  }

  // 4. Ball-vs-ball elastic collisions during Multiball
  for (let i = 0; i < state.balls.length; i += 1) {
    if (!state.balls[i].active) continue;
    for (let j = i + 1; j < state.balls.length; j += 1) {
      if (!state.balls[j].active) continue;
      resolveBallVsBall(state.balls[i], state.balls[j]);
    }
  }

  // Clear one-shot plunger release flag after sub-step consumes it
  if (state.plunger.justReleased > 0) {
    state.plunger.justReleased = 0;
  }
}
