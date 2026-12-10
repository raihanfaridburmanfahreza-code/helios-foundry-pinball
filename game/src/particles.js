// Visual effects system: bumper shockwave rings, incandescent sparks, collision-free
// floating score popups, jackpot bursts, and cabinet rail rim-strobe pulses.

export function createParticleSystem() {
  const sparks = [];
  const rings = [];
  const popups = [];
  let rimStrobeAlpha = 0;
  let rimStrobeColor = '#ffd260';

  function clear() {
    sparks.length = 0;
    rings.length = 0;
    popups.length = 0;
    rimStrobeAlpha = 0;
  }

  function addRing(x, y, z, color, startR = 18, endR = 92, duration = 0.42, lineWidth = 4.2) {
    rings.push({ x, y, z, color, startR, endR, age: 0, duration, lineWidth });
  }

  function addSparks(x, y, z, color, count, rng, speedMin = 100, speedMax = 360) {
    for (let i = 0; i < count; i += 1) {
      const angle = rng.next() * Math.PI * 2;
      const spd = speedMin + rng.next() * (speedMax - speedMin);
      sparks.push({
        x,
        y,
        z,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd,
        vz: 45 + rng.next() * 115,
        size: 2.4 + rng.next() * 3.1,
        color,
        age: 0,
        life: 0.30 + rng.next() * 0.34,
      });
    }
  }

  function addPopup(x, y, text, color = '#ffe078', scale = 1) {
    // Prevent floating callout pileups: keep at most 3 crisp popups and separate nearby ones.
    let px = Math.max(72, Math.min(430, x));
    let py = Math.max(85, Math.min(720, y));
    for (let i = popups.length - 1; i >= 0; i -= 1) {
      const existing = popups[i];
      if (Math.abs(existing.x - px) < 92 && Math.abs(existing.y - py) < 38) {
        if (scale >= existing.scale) {
          popups.splice(i, 1);
        } else {
          py = existing.y + 42;
        }
      }
    }
    if (popups.length >= 3) popups.shift();
    popups.push({ x: px, y: py, text, color, scale, age: 0, life: 1.05 });
  }

  function triggerFlash(color = '#ffcf5c', strength = 0.65) {
    rimStrobeColor = color;
    rimStrobeAlpha = Math.max(rimStrobeAlpha, strength);
  }

  function emitBumperImpact(x, y, color, rng) {
    addRing(x, y, 14, color, 33, 108, 0.38, 4.6);
    addRing(x, y, 14, '#fff8dc', 31, 74, 0.25, 2.4);
    addSparks(x, y, 16, color, 16, rng, 145, 420);
    addSparks(x, y, 18, '#fff6d8', 7, rng, 100, 290);
  }

  function emitJackpotBurst(x, y, z, rng) {
    addRing(x, y, z, '#ffe066', 24, 158, 0.62, 5.5);
    addRing(x, y, z, '#3be8ff', 16, 120, 0.50, 3.8);
    addSparks(x, y, z, '#ffe066', 26, rng, 150, 480);
    addSparks(x, y, z, '#3be8ff', 18, rng, 130, 420);
    addSparks(x, y, z, '#ff5947', 12, rng, 120, 360);
    triggerFlash('#ffd859', 0.85);
  }

  function step(dt) {
    for (let i = sparks.length - 1; i >= 0; i -= 1) {
      const s = sparks[i];
      s.age += dt;
      if (s.age >= s.life) {
        sparks.splice(i, 1);
        continue;
      }
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.z = Math.max(0, s.z + s.vz * dt);
      s.vz -= 290 * dt;
      s.vx *= Math.exp(-3.4 * dt);
      s.vy *= Math.exp(-3.4 * dt);
    }
    for (let i = rings.length - 1; i >= 0; i -= 1) {
      rings[i].age += dt;
      if (rings[i].age >= rings[i].duration) rings.splice(i, 1);
    }
    for (let i = popups.length - 1; i >= 0; i -= 1) {
      popups[i].age += dt;
      popups[i].y -= 32 * dt;
      if (popups[i].age >= popups[i].life) popups.splice(i, 1);
    }
    if (rimStrobeAlpha > 0) {
      rimStrobeAlpha = Math.max(0, rimStrobeAlpha - dt * 1.15);
    }
  }

  return {
    sparks,
    rings,
    popups,
    getFlash: () => ({ alpha: rimStrobeAlpha, color: rimStrobeColor }),
    clear,
    addRing,
    addSparks,
    addPopup,
    triggerFlash,
    emitBumperImpact,
    emitJackpotBurst,
    step,
  };
}
