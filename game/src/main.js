// HELIOS FOUNDRY: SOLAR TITAN — 3-Flipper Cathedral Edition (True WebGL2 3D Pinball).
// Static imports are intentionally ordered so the make.fun dossier captures every core
// physics, geometry, Boss, 0.4x Replay, custom HDR Bloom, Web Audio, lighting, and HUD module whole.

import { BEST_SCORE_KEY, FRAME_STEP, HOF_STORAGE_KEY, WORKSHOP_STORAGE_KEY } from './config.js';
import { createRandom } from './random.js';
import './tableGeometry.js';
import './physics480.js';
import './rules.js';
import './replay.js';
import './bloom3d.js';
import { createAudioEngine } from './audio.js';
import { createWorld, EVENT_BALL_LOST, EVENT_GAME_OVER, EVENT_MULTIBALL } from './world.js';
import './lighting3d.js';
import { createHudRenderer } from './hudRenderer.js';
import { createScene3D } from './scene3d.js';
import {
  ACTION_BANK,
  ACTION_CAMERA,
  ACTION_CONFIRM,
  ACTION_MUTE,
  ACTION_PAUSE,
  ACTION_POST,
  ACTION_REPLAY,
  ACTION_RESTART,
  ACTION_RULES,
  createInput,
} from './input.js';
import { stageShot } from './shots.js';

const MAX_FRAME_DELTA = 0.25;

const params = new URLSearchParams(window.location.search);
const shotParam = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 0xffffffff);

const webglCanvas = document.getElementById('webgl-canvas');
const hudCanvas = document.getElementById('hud-canvas');
const srStatus = document.getElementById('sr-status');

const rng = createRandom(seed);
const audio = createAudioEngine();
const world = createWorld(rng, audio);
const scene3d = createScene3D(webglCanvas, world.state.geometry);
const hudRenderer = createHudRenderer(hudCanvas);

function announce(msg) {
  if (srStatus) srStatus.textContent = msg;
}

function loadBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_SCORE_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(val) {
  try {
    window.localStorage.setItem(BEST_SCORE_KEY, String(val));
  } catch {
    // Ignore storage unavailability
  }
}

function loadHallOfFame() {
  try {
    const raw = window.localStorage.getItem(HOF_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : null;
  } catch {
    return null;
  }
}

function saveHallOfFame(entries) {
  try {
    window.localStorage.setItem(HOF_STORAGE_KEY, JSON.stringify(entries.slice(0, 3)));
  } catch {
    // Ignore storage unavailability
  }
}

function loadWorkshop() {
  try {
    const raw = window.localStorage.getItem(WORKSHOP_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function saveWorkshop(ingots, owned) {
  try {
    window.localStorage.setItem(WORKSHOP_STORAGE_KEY, JSON.stringify({ ingots, owned }));
  } catch {
    // Ignore storage unavailability
  }
}

function syncResize() {
  const rect = webglCanvas.parentElement?.getBoundingClientRect();
  if (rect && rect.width > 0 && rect.height > 0) {
    scene3d.resize(rect.width, rect.height);
  }
}

function runScreenshotMode(name) {
  audio.setMuted(true);
  syncResize();
  const staged = stageShot(name, world);
  let painted = 0;
  function paint() {
    const rState = world.getRenderState();
    scene3d.render(rState, FRAME_STEP, true);
    hudRenderer.draw(rState, staged.screen, { audioMuted: false });
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runInteractiveGame() {
  const input = createInput(hudCanvas);
  let screen = 'title';
  let accumulator = 0;
  let lastTs = performance.now();

  const savedHof = loadHallOfFame();
  if (savedHof) world.state.hallOfFame = savedHof;
  const savedWs = loadWorkshop();
  if (savedWs && typeof savedWs.ingots === 'number' && savedWs.owned) {
    world.state.forgeIngots = savedWs.ingots;
    world.state.workshopOwned = { ...world.state.workshopOwned, ...savedWs.owned };
    world.refreshWorkshopMods();
  }
  world.reset(false);
  world.state.bestScore = loadBest();
  syncResize();
  window.addEventListener('resize', syncResize);

  function startNewGame() {
    audio.unlock();
    world.reset(true);
    accumulator = 0;
    screen = 'play';
    announce(`Helios Foundry 3D started. Ball 1 of ${world.state.ballsTotal}.`);
  }

  let showRules = false;
  function handleActionId(id) {
    audio.unlock();
    if (id === 'start_game' || id === 'restart') {
      showRules = false;
      startNewGame();
    } else if (id === 'resume_game') {
      showRules = false;
      screen = 'play';
    } else if (id === 'toggle_pause') screen = screen === 'play' ? 'paused' : screen === 'paused' ? 'play' : screen;
    else if (id === 'toggle_mute') audio.toggleMute();
    else if (id === 'toggle_rules') showRules = !showRules;
    else if (id === 'toggle_post' && screen === 'play') {
      if (world.triggerCenterPost()) announce('Center Heat Shield Post activated.');
    } else if (id === 'toggle_replay' && screen === 'play') {
      const on = world.toggleReplay();
      announce(on ? '0.4x Slow-Mo Instant Replay active.' : 'Returned to live play.');
    } else if (id === 'quick_launch' && screen === 'play') {
      world.triggerQuickLaunch();
    } else if (id === 'cycle_camera') {
      if (world.isReplaying()) world.stopReplay();
      const cam = world.cycleCamera();
      announce(`Camera switched to ${cam.label}.`);
    } else if (id === 'bank_pot' && screen === 'play') {
      const paid = world.triggerManualBank();
      if (paid > 0) announce(`Banked ${paid} points.`);
    } else if (id.startsWith('buy_upgrade:')) {
      const upgId = id.slice('buy_upgrade:'.length);
      if (world.purchaseUpgrade(upgId)) {
        saveWorkshop(world.state.forgeIngots, world.state.workshopOwned);
        announce(`Installed Foundry Workshop upgrade: ${upgId}.`);
      }
    }
  }

  function processInputs() {
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) audio.toggleMute();
    if (actions & ACTION_CAMERA) {
      if (world.isReplaying()) world.stopReplay();
      world.cycleCamera();
    }
    if (actions & ACTION_RULES) showRules = !showRules;
    if (actions & ACTION_REPLAY && screen === 'play') world.toggleReplay();
    if (actions & ACTION_POST && screen === 'play') world.triggerCenterPost();
    if (actions & ACTION_BANK && screen === 'play') world.triggerManualBank();
    if (actions & ACTION_RESTART && screen !== 'title') {
      showRules = false;
      startNewGame();
    }
    if (actions & ACTION_CONFIRM) {
      if (world.isReplaying()) world.stopReplay();
      else if (showRules) showRules = false;
      else if (screen === 'title' || screen === 'gameover') startNewGame();
      else if (screen === 'paused') screen = 'play';
    }
    if (actions & ACTION_PAUSE) {
      if (world.isReplaying()) world.stopReplay();
      else if (showRules) showRules = false;
      else if (screen === 'play') screen = 'paused';
      else if (screen === 'paused') screen = 'play';
    }

    const click = input.takeClick();
    if (click) {
      audio.unlock();
      if (click.buttonId) handleActionId(click.buttonId);
      else if (screen === 'title') startNewGame();
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.max(0, Math.min((now - lastTs) / 1000, MAX_FRAME_DELTA));
    lastTs = now;

    processInputs();

    if (screen === 'title') {
      world.state.time += dt;
    } else if (screen === 'play' && world.isReplaying()) {
      world.stepReplay(dt);
    } else if (screen === 'play') {
      accumulator += dt;
      const controls = input.readControls();
      let nudgeUsed = false;
      while (accumulator >= FRAME_STEP && screen === 'play') {
        const stepCtrl = nudgeUsed ? { ...controls, nudgeX: 0, nudgeY: 0 } : controls;
        nudgeUsed = true;
        const ev = world.step(FRAME_STEP, stepCtrl);
        accumulator -= FRAME_STEP;
        if (ev & EVENT_MULTIBALL) announce('3-Ball Multiball activated!');
        if (ev & EVENT_BALL_LOST) announce(`Ball ${world.state.ballNumber} of ${world.state.ballsTotal}.`);
        if (ev & EVENT_GAME_OVER) {
          screen = 'gameover';
          saveBest(world.state.bestScore);
          const nextHof = [
            ...world.state.hallOfFame,
            { tag: 'YOU', score: world.state.rules.score, mode: world.state.lightingMode.toUpperCase() },
          ]
            .sort((a, b) => b.score - a.score)
            .slice(0, 3);
          world.state.hallOfFame = nextHof;
          saveHallOfFame(nextHof);
          saveWorkshop(world.state.forgeIngots, world.state.workshopOwned);
          announce(`Foundry Ledger complete. Final score ${world.state.rules.score}.`);
        }
      }
    } else {
      accumulator = 0;
    }

    const renderState = world.getRenderState();
    scene3d.render(renderState, dt, false);
    const buttons = hudRenderer.draw(renderState, screen, {
      hover: input.getHover(),
      audioMuted: audio.isMuted(),
      showRules,
    });
    input.setInteractiveButtons(buttons);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === 'play') screen = 'paused';
  });

  window.__pinballDebug = {
    getState: () => ({
      screen,
      cameraIndex: world.state.cameraIndex,
      lightingMode: world.state.lightingMode,
      score: world.state.rules.score,
      unbankedPot: world.state.rules.unbankedPot,
      heat: world.state.rules.heat,
      ballNumber: world.state.ballNumber,
      activeBalls: world.state.balls.filter((b) => b.active).length,
      flipperCount: world.state.flippers.length,
      bossHp: world.state.boss.hp,
      bossShields: world.state.boss.shields.filter(Boolean).length,
      replaying: world.isReplaying(),
      centerPostActive: world.state.centerPost.active,
      tiltWarnings: world.state.rules.tiltWarnings,
    }),
  };

  announce('Helios Foundry 3D Pinball ready. Press Space or click to launch.');
  requestAnimationFrame(frame);
}

if (shotParam) runScreenshotMode(shotParam);
else runInteractiveGame();
