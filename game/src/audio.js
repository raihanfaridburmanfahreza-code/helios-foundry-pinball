// 100% procedural Web Audio API synthesizer for arcade pinball mechanics and fanfares.
// Zero audio files, zero network calls; unlocks cleanly on first user interaction.

export function createAudioEngine() {
  let ctx = null;
  let muted = false;
  let rootHz = 220;

  function ensureContext() {
    if (muted) return null;
    if (ctx === null) {
      const AudioCtor = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtor) return null;
      try {
        ctx = new AudioCtor();
      } catch {
        return null;
      }
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function unlock() {
    ensureContext();
  }

  function setMuted(nextMuted) {
    muted = Boolean(nextMuted);
  }

  function toggleMute() {
    muted = !muted;
    return muted;
  }

  function setRootHz(hz) {
    rootHz = hz;
  }

  function playTone(freqStart, freqEnd, duration, type = 'triangle', gainPeak = 0.14, delay = 0) {
    const audio = ensureContext();
    if (!audio) return;
    const now = audio.currentTime + delay;
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(24, freqEnd), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(audio.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function playNoiseClick(duration = 0.045, cutoffHz = 1600, gainPeak = 0.12) {
    const audio = ensureContext();
    if (!audio) return;
    const sampleCount = Math.max(1, Math.floor(audio.sampleRate * duration));
    const buffer = audio.createBuffer(1, sampleCount, audio.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i += 1) {
      data[i] = (Math.random() * 2 - 1) * Math.exp((-i / sampleCount) * 6);
    }
    const src = audio.createBufferSource();
    src.buffer = buffer;
    const filter = audio.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = cutoffHz;
    filter.Q.value = 1.4;
    const gain = audio.createGain();
    gain.gain.value = gainPeak;
    src.connect(filter);
    filter.connect(gain);
    gain.connect(audio.destination);
    src.start();
  }

  function playFlipper(up = true) {
    if (up) {
      playNoiseClick(0.038, 1300, 0.14);
      playTone(155, 68, 0.06, 'square', 0.08);
    } else {
      playNoiseClick(0.024, 720, 0.07);
    }
  }

  function playBumper(comboStep = 0) {
    const semitones = [0, 2, 4, 7, 9, 12, 14, 16];
    const semi = semitones[comboStep % semitones.length];
    const freq = rootHz * 2 * Math.pow(2, semi / 12);
    playNoiseClick(0.032, 2400, 0.1);
    playTone(freq, freq * 1.45, 0.13, 'triangle', 0.16);
    playTone(freq * 1.5, freq * 1.52, 0.18, 'sine', 0.08, 0.015);
  }

  function playSlingshot() {
    playNoiseClick(0.04, 1900, 0.12);
    playTone(260, 115, 0.09, 'sawtooth', 0.1);
  }

  function playDropTarget(clearedBank = false) {
    playNoiseClick(0.03, 2800, 0.1);
    playTone(520, 310, 0.08, 'square', 0.09);
    if (clearedBank) {
      playTone(rootHz * 2, rootHz * 2, 0.12, 'triangle', 0.14, 0.05);
      playTone(rootHz * 2.5, rootHz * 2.5, 0.14, 'triangle', 0.14, 0.14);
      playTone(rootHz * 3, rootHz * 3, 0.22, 'triangle', 0.16, 0.24);
    }
  }

  function playRollover(swept = false) {
    playTone(680, 920, 0.09, 'sine', 0.11);
    if (swept) {
      playTone(880, 1320, 0.16, 'triangle', 0.14, 0.07);
      playTone(1320, 1760, 0.22, 'sine', 0.12, 0.16);
    }
  }

  function playSpinner() {
    playTone(1240, 1520, 0.032, 'square', 0.045);
  }

  function playPlunger(power) {
    const startHz = 120 + power * 170;
    playNoiseClick(0.05, 900, 0.12);
    playTone(startHz, startHz * 2.1, 0.14, 'sawtooth', 0.11);
  }

  function playRampComplete() {
    const notes = [1, 1.25, 1.5, 2.0];
    for (let i = 0; i < notes.length; i += 1) {
      playTone(rootHz * 2 * notes[i], rootHz * 2 * notes[i] * 1.03, 0.15, 'triangle', 0.12, i * 0.055);
    }
  }

  function playMultiballFanfare() {
    const chord = [1, 1.25, 1.5, 2, 2.5, 3];
    for (let i = 0; i < chord.length; i += 1) {
      playTone(rootHz * chord[i], rootHz * chord[i] * 1.02, 0.32, 'sawtooth', 0.1, i * 0.065);
    }
  }

  function playJackpot() {
    const notes = [1.5, 2, 2.5, 3, 4];
    for (let i = 0; i < notes.length; i += 1) {
      playTone(rootHz * notes[i], rootHz * notes[i], 0.28, 'triangle', 0.14, i * 0.06);
    }
  }

  function playNudge(tilted = false) {
    playNoiseClick(0.065, 380, 0.18);
    if (tilted) {
      playTone(150, 72, 0.45, 'sawtooth', 0.18);
      playTone(112, 58, 0.45, 'square', 0.14, 0.08);
    }
  }

  function playDrain(saved = false) {
    if (saved) {
      playTone(340, 680, 0.18, 'triangle', 0.13);
      playTone(510, 1020, 0.22, 'sine', 0.11, 0.1);
    } else {
      playTone(320, 110, 0.34, 'sawtooth', 0.12);
    }
  }

  return {
    unlock,
    setMuted,
    toggleMute,
    isMuted: () => muted,
    setRootHz,
    playFlipper,
    playBumper,
    playSlingshot,
    playDropTarget,
    playRollover,
    playSpinner,
    playPlunger,
    playRampComplete,
    playMultiballFanfare,
    playJackpot,
    playNudge,
    playDrain,
  };
}
