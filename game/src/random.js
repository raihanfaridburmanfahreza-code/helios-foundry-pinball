// Deterministic Mulberry32 PRNG for reproducible effects and screenshot scenes.

export function createRandom(initialSeed = 1) {
  let state = (initialSeed >>> 0) || 1;
  function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  return {
    next,
    range: (min, max) => min + (max - min) * next(),
    pick: (arr) => arr[Math.floor(next() * arr.length)],
  };
}
