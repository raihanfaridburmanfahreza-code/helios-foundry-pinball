// HELIOS FOUNDRY — Arcade Pinball entry point & main loop.
// Static imports are intentionally ordered so the make.fun dossier visits all core physics,
// table geometry, multiball rules, audio, and 2.5D rendering modules in architectural order.

import { BEST_SCORE_STORAGE_KEY, FRAME_STEP, TABLES } from './config.js';
import { createRandom } from './random.js';
import './projection.js';
import './tableGeometry.js';
import './physics.js';
import './rules.js';
import './particles.js';
import { createAudioEngine } from './audio.js';
import { createWorld, EVENT_BALL_LOST, EVENT_GAME_OVER, EVENT_MULTIBALL } from './world.js';
import {
  ACTION_CONFIRM,
  ACTION_MUTE,
  ACTION_PAUSE,
  ACTION_RESTART,
  ACTION_SWITCH_TABLE,
  createInput,
} from './input.js';
import {
  createRenderer,
  SCREEN_GAME_OVER,
  SCREEN_PAUSED,
  SCREEN_PLAY,
  SCREEN_TITLE,
} from './renderer.js';
import { stageShot } from './shots.js';

const MAX_FRAME_DELTA = 0.25;

const params = new URLSearchParams(window.location.search);
const shotParam = params.get('shot');
const tableParam = params.get('table');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 0xffffffff);

const canvas = document.getElementById('pinball-canvas');
const srStatus = document.getElementById('sr-status');

const rng = createRandom(seed);
const audio = createAudioEngine();
const world = createWorld(rng, audio);
const renderer = createRenderer(canvas);

function loadStoredBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_SCORE_STORAGE_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function persistBest(score) {
  try {
    window.localStorage.setItem(BEST_SCORE_STORAGE_KEY, String(score));
  } catch {
    // Ignore storage errors in sandboxed/private contexts.
  }
}

function announce(message) {
  if (srStatus) srStatus.textContent = message;
}

function runScreenshotMode(name) {
  audio.setMuted(true);
  const staged = stageShot(name, world);
  let framesPainted = 0;
  function paintOnce() {
    renderer.draw(world.state, staged.screen, { audioMuted: false });
    framesPainted += 1;
    if (framesPainted < 2) {
      requestAnimationFrame(paintOnce);
    } else {
      window.__shotReady = true;
    }
  }
  requestAnimationFrame(paintOnce);
}

function runInteractiveGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let accumulator = 0;
  let lastTimestamp = performance.now();

  if (tableParam === 'abyssal' || tableParam === '1') {
    world.selectTable(1);
  } else {
    world.selectTable(0);
  }
  world.reset(false);
  world.state.bestScore = loadStoredBest();

  function startNewGame() {
    audio.unlock();
    world.reset(true);
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce(`Playing ${world.state.table.name}. Ball 1 of ${world.state.ballsTotal}.`);
  }

  function switchTable(nextIndex) {
    audio.unlock();
    world.selectTable(nextIndex);
    world.reset(true);
    if (screen === SCREEN_PAUSED || screen === SCREEN_GAME_OVER) {
      screen = SCREEN_PLAY;
    }
    announce(`Switched to ${world.state.table.name}.`);
  }

  function handleButtonClick(buttonId) {
    audio.unlock();
    if (buttonId === 'start_game' || buttonId === 'restart') {
      startNewGame();
    } else if (buttonId === 'resume_game') {
      screen = SCREEN_PLAY;
      announce('Resumed.');
    } else if (buttonId === 'toggle_pause') {
      if (screen === SCREEN_PLAY) {
        screen = SCREEN_PAUSED;
        announce('Paused.');
      } else if (screen === SCREEN_PAUSED) {
        screen = SCREEN_PLAY;
        announce('Resumed.');
      }
    } else if (buttonId === 'toggle_mute') {
      const nowMuted = audio.toggleMute();
      announce(nowMuted ? 'Audio muted.' : 'Audio enabled.');
    } else if (buttonId === 'switch_table') {
      switchTable((world.state.tableIndex + 1) % TABLES.length);
    } else if (buttonId.startsWith('select_table_')) {
      const idx = Number.parseInt(buttonId.replace('select_table_', ''), 10);
      if (Number.isInteger(idx)) switchTable(idx);
    }
  }

  function processCommands() {
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) {
      audio.toggleMute();
    }
    if (actions & ACTION_SWITCH_TABLE) {
      switchTable((world.state.tableIndex + 1) % TABLES.length);
    }
    if (actions & ACTION_RESTART && screen !== SCREEN_TITLE) {
      startNewGame();
    }
    if (actions & ACTION_CONFIRM) {
      if (screen === SCREEN_TITLE || screen === SCREEN_GAME_OVER) {
        startNewGame();
      } else if (screen === SCREEN_PAUSED) {
        screen = SCREEN_PLAY;
      }
    }
    if (actions & ACTION_PAUSE) {
      if (screen === SCREEN_PLAY) screen = SCREEN_PAUSED;
      else if (screen === SCREEN_PAUSED) screen = SCREEN_PLAY;
    }

    const click = input.takeClick();
    if (click) {
      audio.unlock();
      if (click.buttonId) {
        handleButtonClick(click.buttonId);
      } else if (screen === SCREEN_TITLE) {
        startNewGame();
      }
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min((now - lastTimestamp) / 1000, MAX_FRAME_DELTA);
    lastTimestamp = now;

    processCommands();

    if (screen === SCREEN_TITLE) {
      // Live illuminated attract-mode table animation on Title Screen
      world.state.time += dt;
    } else if (screen === SCREEN_PLAY) {
      accumulator += dt;
      const controls = input.readControls();
      let consumedNudge = false;
      while (accumulator >= FRAME_STEP && screen === SCREEN_PLAY) {
        const stepCtrl = consumedNudge
          ? { ...controls, nudgeX: 0, nudgeY: 0 }
          : controls;
        consumedNudge = true;
        const events = world.step(FRAME_STEP, stepCtrl);
        accumulator -= FRAME_STEP;
        if (events & EVENT_MULTIBALL) {
          announce('3-Ball Multiball activated!');
        }
        if (events & EVENT_BALL_LOST) {
          announce(`Ball ${world.state.ballNumber} of ${world.state.ballsTotal}.`);
        }
        if (events & EVENT_GAME_OVER) {
          screen = SCREEN_GAME_OVER;
          persistBest(world.state.bestScore);
          announce(`Game over. Final score ${world.state.rules.score}.`);
        }
      }
    } else {
      accumulator = 0;
    }

    const buttons = renderer.draw(world.state, screen, {
      hover: input.getHover(),
      audioMuted: audio.isMuted(),
    });
    input.setInteractiveButtons(buttons);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
    }
  });

  // Expose lightweight read-only debug telemetry for automated browser playtesting
  window.__pinballDebug = {
    getState: () => ({
      screen,
      table: world.state.table.id,
      score: world.state.rules.score,
      ballNumber: world.state.ballNumber,
      activeBalls: world.state.balls.filter((b) => b.active).length,
      multiball: world.state.rules.multiballActive,
      bumperHits: world.state.rules.bumperHits,
      rampShots: world.state.rules.rampShots,
      tilted: world.state.tilted,
      tiltWarnings: world.state.rules.tiltWarnings,
    }),
  };

  announce('Helios Foundry Pinball ready. Press Space or click to launch.');
  requestAnimationFrame(frame);
}

if (shotParam) {
  runScreenshotMode(shotParam);
} else {
  runInteractiveGame();
}
