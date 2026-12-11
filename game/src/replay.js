// 100% Authored 240-Frame Ring-Buffer Instant Replay Engine (0.4x SLOW-MO):
// Captures ball paths, all 3 flippers, Solar Titan Boss shields/HP, lighting & impact events
// for dramatic cinematic slow-motion playback with glowing 3D trajectory arc ribbon!

export const REPLAY_CAPACITY = 240; // 4.0 seconds @ 60Hz
export const REPLAY_SPEED = 0.4;

export function createReplayEngine() {
  const frames = new Array(REPLAY_CAPACITY);
  let writeIdx = 0;
  let count = 0;
  let active = false;
  let cursor = 0;
  let impactMarker = null;
  let showcaseArc = null;

  function clear() {
    writeIdx = 0;
    count = 0;
    active = false;
    cursor = 0;
    impactMarker = null;
    showcaseArc = null;
  }

  function record(state) {
    const snap = {
      time: state.time,
      lightingMode: state.lightingMode,
      score: state.rules.score,
      crucibleTilt: state.crucibleTilt,
      astrolabeOpen: state.astrolabeOpen,
      flippers: state.flippers.map((fl) => ({ angle: fl.angle, omega: fl.omega, pressed: fl.pressed })),
      balls: state.balls.filter((b) => b.active).slice(0, 3).map((b) => ({
        x: b.x,
        y: b.y,
        z: b.z,
        active: true,
        trail: b.trail.slice(0, 12).map((p) => ({ x: p.x, y: p.y, z: p.z })),
      })),
      boss: state.boss
        ? {
            active: state.boss.active,
            pop: state.boss.pop,
            hp: state.boss.hp,
            shieldAngle: state.boss.shieldAngle,
            hitFlash: state.boss.hitFlash,
            shields: state.boss.shields.slice(),
          }
        : null,
      bumperFlashes: state.bumperFlashes.slice(),
      rampFlashes: state.rampFlashes.slice(),
    };
    frames[writeIdx] = snap;
    writeIdx = (writeIdx + 1) % REPLAY_CAPACITY;
    if (count < REPLAY_CAPACITY) count += 1;
  }

  function markImpact(x, y, z, label = 'CRIT HIT · SHIELD BROKEN!', color = '#ffe066') {
    impactMarker = { x, y, z, label, color, frameAge: 0 };
  }

  function start() {
    if (count < 12) return false;
    active = true;
    cursor = Math.max(0, count - Math.min(count, 160));
    return true;
  }

  function stop() {
    active = false;
    showcaseArc = null;
  }

  function getFrameAt(offset) {
    const oldest = count < REPLAY_CAPACITY ? 0 : writeIdx;
    const idx = (oldest + Math.max(0, Math.min(count - 1, offset))) % REPLAY_CAPACITY;
    return frames[idx];
  }

  function stepPlayback(dt) {
    if (!active || count < 2) return null;
    cursor += dt * 60 * REPLAY_SPEED;
    if (cursor >= count - 1) cursor = Math.max(0, count - Math.min(count, 160));
    return getFrameAt(Math.floor(cursor));
  }

  function getArcPoints(maxPts = 36) {
    if (showcaseArc) return showcaseArc;
    const pts = [];
    const end = Math.min(count - 1, Math.floor(cursor));
    const startIdx = Math.max(0, end - maxPts);
    for (let i = startIdx; i <= end; i += 1) {
      const fr = getFrameAt(i);
      if (fr && fr.balls[0]) pts.push({ x: fr.balls[0].x, y: fr.balls[0].y, z: fr.balls[0].z + 8 });
    }
    return pts;
  }

  function setShowcaseReplay(arcPts, marker, frameNum = 184) {
    active = true;
    count = REPLAY_CAPACITY;
    cursor = frameNum;
    showcaseArc = arcPts;
    impactMarker = marker;
  }

  return {
    clear,
    record,
    markImpact,
    start,
    stop,
    stepPlayback,
    getArcPoints,
    setShowcaseReplay,
    isPlaying: () => active,
    getStatus: () => ({
      active,
      frame: Math.max(1, Math.min(REPLAY_CAPACITY, Math.round(cursor))),
      total: Math.max(count, REPLAY_CAPACITY),
      speed: REPLAY_SPEED,
      impact: impactMarker,
    }),
  };
}
