// 100% procedural Web Audio API arcade pinball synthesizer (zero external audio assets).

export function createAudioEngine() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (muted) return null;
    if (!ctx) {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return null;
      try {
        ctx = new Ctor();
      } catch {
        return null;
      }
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }

  function tone(f0, f1, dur, type = 'triangle', peak = 0.13, delay = 0) {
    const a = ensure();
    if (!a) return;
    const t0 = a.currentTime + delay;
    const osc = a.createOscillator();
    const g = a.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(f0, t0);
    if (f1 !== f0) osc.frequency.exponentialRampToValueAtTime(Math.max(24, f1), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(peak, t0 + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(a.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  function click(dur = 0.04, freq = 1500, peak = 0.12) {
    const a = ensure();
    if (!a) return;
    const n = Math.max(1, Math.floor(a.sampleRate * dur));
    const buf = a.createBuffer(1, n, a.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < n; i += 1) ch[i] = (Math.random() * 2 - 1) * Math.exp((-i / n) * 6);
    const src = a.createBufferSource();
    src.buffer = buf;
    const filt = a.createBiquadFilter();
    filt.type = 'bandpass';
    filt.frequency.value = freq;
    filt.Q.value = 1.4;
    const g = a.createGain();
    g.gain.value = peak;
    src.connect(filt);
    filt.connect(g);
    g.connect(a.destination);
    src.start();
  }

  return {
    unlock: () => ensure(),
    setMuted: (m) => { muted = Boolean(m); },
    toggleMute: () => { muted = !muted; return muted; },
    isMuted: () => muted,
    playFlipper: (up = true) => {
      if (up) {
        click(0.036, 1320, 0.14);
        tone(162, 68, 0.06, 'square', 0.08);
      } else {
        click(0.022, 740, 0.06);
      }
    },
    playBumper: (step = 0) => {
      const notes = [0, 2, 4, 7, 9, 12, 14, 16];
      const hz = 440 * Math.pow(2, notes[step % notes.length] / 12);
      click(0.032, 2400, 0.1);
      tone(hz, hz * 1.42, 0.13, 'triangle', 0.15);
      tone(hz * 1.5, hz * 1.52, 0.18, 'sine', 0.08, 0.015);
    },
    playSlingshot: () => {
      click(0.04, 1900, 0.12);
      tone(265, 118, 0.09, 'sawtooth', 0.1);
    },
    playDropTarget: (cleared = false) => {
      click(0.03, 2800, 0.1);
      tone(540, 310, 0.08, 'square', 0.09);
      if (cleared) {
        tone(440, 440, 0.12, 'triangle', 0.13, 0.05);
        tone(554, 554, 0.14, 'triangle', 0.13, 0.13);
        tone(659, 659, 0.22, 'triangle', 0.15, 0.22);
      }
    },
    playRollover: (swept = false) => {
      tone(690, 930, 0.09, 'sine', 0.1);
      if (swept) {
        tone(880, 1320, 0.15, 'triangle', 0.13, 0.06);
        tone(1320, 1760, 0.21, 'sine', 0.11, 0.15);
      }
    },
    playSpinner: () => tone(1260, 1540, 0.03, 'square', 0.045),
    playPlunger: (p) => {
      const hz = 125 + p * 175;
      click(0.048, 920, 0.12);
      tone(hz, hz * 2.1, 0.14, 'sawtooth', 0.11);
    },
    playRamp: () => {
      [440, 554, 659, 880].forEach((f, i) => tone(f, f * 1.03, 0.15, 'triangle', 0.12, i * 0.055));
    },
    playVaultBank: () => {
      [523, 659, 784, 1046].forEach((f, i) => tone(f, f, 0.22, 'sine', 0.13, i * 0.05));
    },
    playMultiball: () => {
      [220, 277, 330, 440, 554, 659].forEach((f, i) => tone(f, f * 1.02, 0.30, 'sawtooth', 0.1, i * 0.06));
    },
    playJackpot: () => {
      [330, 440, 554, 659, 880].forEach((f, i) => tone(f, f, 0.28, 'triangle', 0.14, i * 0.058));
    },
    playNudge: (tilted = false) => {
      click(0.06, 380, 0.18);
      if (tilted) tone(148, 66, 0.44, 'sawtooth', 0.17);
    },
    playDrain: (saved = false) => {
      if (saved) tone(350, 720, 0.2, 'triangle', 0.12);
      else tone(310, 105, 0.34, 'sawtooth', 0.12);
    },
  };
}
