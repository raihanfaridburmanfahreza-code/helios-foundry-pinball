// Unified keyboard and mouse controller: 3 flippers (L/R + 3rd Upper), spring plunger, nudge,
// BANK forge pot (B), MAG-POST drain shield (E), Instant Replay 0.4x (R), camera (C), rules (H).

import { LOGICAL_HEIGHT, LOGICAL_WIDTH } from './config.js';

export const ACTION_NONE = 0;
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_MUTE = 4;
export const ACTION_CAMERA = 8;
export const ACTION_BANK = 16;
export const ACTION_RESTART = 32;
export const ACTION_POST = 64;
export const ACTION_RULES = 128;
export const ACTION_REPLAY = 256;

export function createInput(canvas) {
  const keys = new Set();
  let pointerLeft = false;
  let pointerRight = false;
  let pointerPlunger = false;
  let pendingActions = ACTION_NONE;
  let nudgeX = 0;
  let nudgeY = 0;
  let lastClick = null;
  let hover = { x: -1, y: -1 };
  let buttons = [];

  function toLogical(ev) {
    const r = canvas.getBoundingClientRect();
    return {
      x: ((ev.clientX - r.left) / Math.max(1, r.width)) * LOGICAL_WIDTH,
      y: ((ev.clientY - r.top) / Math.max(1, r.height)) * LOGICAL_HEIGHT,
    };
  }

  function hitButton(pt) {
    for (let i = buttons.length - 1; i >= 0; i -= 1) {
      const b = buttons[i];
      if (pt.x >= b.x && pt.x <= b.x + b.w && pt.y >= b.y && pt.y <= b.y + b.h) return b;
    }
    return null;
  }

  function onKeyDown(e) {
    const c = e.code;
    if (c === 'Space' || c === 'ArrowLeft' || c === 'ArrowRight' || c === 'ArrowUp' || c === 'ArrowDown' || c === 'Slash') {
      e.preventDefault();
    }
    const fresh = !keys.has(c);
    keys.add(c);
    if (!fresh) return;

    if (c === 'Enter' || c === 'Space') pendingActions |= ACTION_CONFIRM;
    if (c === 'Escape' || c === 'KeyP') pendingActions |= ACTION_PAUSE;
    if (c === 'KeyM') pendingActions |= ACTION_MUTE;
    if (c === 'KeyC') pendingActions |= ACTION_CAMERA;
    if (c === 'KeyB') pendingActions |= ACTION_BANK;
    if (c === 'KeyE') pendingActions |= ACTION_POST;
    if (c === 'KeyH') pendingActions |= ACTION_RULES;
    if (c === 'KeyR') pendingActions |= ACTION_REPLAY;
    if (c === 'KeyN') pendingActions |= ACTION_RESTART;

    if (c === 'ArrowUp' || c === 'KeyW' || c === 'ShiftLeft' || c === 'ShiftRight') {
      nudgeY = -1;
      nudgeX = c === 'ShiftLeft' ? 1 : c === 'ShiftRight' ? -1 : 0;
    }
  }

  function onKeyUp(e) {
    keys.delete(e.code);
  }

  function onPointerDown(e) {
    canvas.focus({ preventScroll: true });
    const pt = toLogical(e);
    hover = pt;
    const hit = hitButton(pt);
    if (hit) {
      lastClick = { ...pt, buttonId: hit.id };
      return;
    }
    lastClick = { ...pt, buttonId: null };
    if (e.button === 2) {
      pointerRight = true;
      return;
    }
    if (pt.x >= 760 && pt.x <= 890 && pt.y >= 360) pointerPlunger = true;
    else if (pt.x < LOGICAL_WIDTH * 0.5) pointerLeft = true;
    else pointerRight = true;
  }

  function onPointerUp() {
    pointerLeft = false;
    pointerRight = false;
    pointerPlunger = false;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', () => { keys.clear(); onPointerUp(); });
  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', (e) => { hover = toLogical(e); });
  window.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  return {
    setInteractiveButtons: (list) => { buttons = list; },
    getHover: () => hover,
    takeActions: () => {
      const a = pendingActions;
      pendingActions = ACTION_NONE;
      return a;
    },
    takeClick: () => {
      const c = lastClick;
      lastClick = null;
      return c;
    },
    readControls: () => {
      const ctrl = {
        leftFlipper: pointerLeft || keys.has('KeyZ') || keys.has('ArrowLeft') || keys.has('KeyA') || keys.has('ControlLeft'),
        rightFlipper: pointerRight || keys.has('Slash') || keys.has('ArrowRight') || keys.has('KeyD') || keys.has('ControlRight'),
        upperFlipper: keys.has('KeyU') || keys.has('ShiftRight') || keys.has('BracketRight'),
        plungerHold: pointerPlunger || keys.has('Space') || keys.has('ArrowDown') || keys.has('KeyS'),
        nudgeX,
        nudgeY,
      };
      nudgeX = 0;
      nudgeY = 0;
      return ctrl;
    },
  };
}
