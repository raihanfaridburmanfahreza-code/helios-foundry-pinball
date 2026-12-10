// Unified keyboard and mouse input controller for flippers, spring plunger, table nudge,
// table switching, audio mute, pause, and clickable cabinet/overlay hardware buttons.

import { LOGICAL_HEIGHT, LOGICAL_WIDTH } from './config.js';

export const ACTION_NONE = 0;
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_MUTE = 4;
export const ACTION_SWITCH_TABLE = 8;
export const ACTION_RESTART = 16;

export function createInput(canvas) {
  const keys = new Set();
  let pointerLeftFlipper = false;
  let pointerRightFlipper = false;
  let pointerPlunger = false;
  let pendingActions = ACTION_NONE;
  let pendingNudgeX = 0;
  let pendingNudgeY = 0;
  let lastClickLogical = null;
  let hoverLogical = { x: -1, y: -1 };
  let activeButtons = [];

  function toLogical(event) {
    const rect = canvas.getBoundingClientRect();
    const scale = Math.min(rect.width / LOGICAL_WIDTH, rect.height / LOGICAL_HEIGHT);
    const offsetX = (rect.width - LOGICAL_WIDTH * scale) * 0.5;
    const offsetY = (rect.height - LOGICAL_HEIGHT * scale) * 0.5;
    return {
      x: (event.clientX - rect.left - offsetX) / scale,
      y: (event.clientY - rect.top - offsetY) / scale,
    };
  }

  function setInteractiveButtons(buttons) {
    activeButtons = buttons;
  }

  function findHitButton(pt) {
    for (let i = activeButtons.length - 1; i >= 0; i -= 1) {
      const btn = activeButtons[i];
      if (pt.x >= btn.x && pt.x <= btn.x + btn.w && pt.y >= btn.y && pt.y <= btn.y + btn.h) {
        return btn;
      }
    }
    return null;
  }

  function onKeyDown(event) {
    const code = event.code;
    if (
      code === 'Space' ||
      code === 'ArrowLeft' ||
      code === 'ArrowRight' ||
      code === 'ArrowUp' ||
      code === 'ArrowDown' ||
      code === 'Slash'
    ) {
      event.preventDefault();
    }
    const fresh = !keys.has(code);
    keys.add(code);
    if (!fresh) return;

    if (code === 'Enter' || code === 'Space') pendingActions |= ACTION_CONFIRM;
    if (code === 'Escape' || code === 'KeyP') pendingActions |= ACTION_PAUSE;
    if (code === 'KeyM') pendingActions |= ACTION_MUTE;
    if (code === 'KeyT' || code === 'Tab') {
      if (code === 'Tab') event.preventDefault();
      pendingActions |= ACTION_SWITCH_TABLE;
    }
    if (code === 'KeyR') pendingActions |= ACTION_RESTART;

    if (code === 'ArrowUp' || code === 'KeyW' || code === 'ShiftLeft' || code === 'ShiftRight') {
      pendingNudgeY = -1;
      pendingNudgeX = code === 'ShiftLeft' ? 1 : code === 'ShiftRight' ? -1 : 0;
    }
  }

  function onKeyUp(event) {
    keys.delete(event.code);
  }

  function onPointerDown(event) {
    canvas.focus({ preventScroll: true });
    const pt = toLogical(event);
    hoverLogical = pt;
    const hitBtn = findHitButton(pt);
    if (hitBtn) {
      lastClickLogical = { ...pt, buttonId: hitBtn.id };
      return;
    }
    lastClickLogical = { ...pt, buttonId: null };
    if (event.button === 2) {
      pointerRightFlipper = true;
      return;
    }
    if (pt.x >= 624 && pt.x <= 720 && pt.y >= 260) {
      pointerPlunger = true;
    } else if (pt.x < 362) {
      pointerLeftFlipper = true;
    } else if (pt.x < 720) {
      pointerRightFlipper = true;
    }
  }

  function onPointerMove(event) {
    hoverLogical = toLogical(event);
  }

  function onPointerUp() {
    pointerLeftFlipper = false;
    pointerRightFlipper = false;
    pointerPlunger = false;
  }

  function onBlur() {
    keys.clear();
    onPointerUp();
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  function readControls() {
    const leftFlipper =
      pointerLeftFlipper || keys.has('KeyZ') || keys.has('ArrowLeft') || keys.has('KeyA') || keys.has('ControlLeft');
    const rightFlipper =
      pointerRightFlipper || keys.has('Slash') || keys.has('ArrowRight') || keys.has('KeyD') || keys.has('ControlRight');
    const plungerHold =
      pointerPlunger || keys.has('Space') || keys.has('ArrowDown') || keys.has('KeyS');
    const nudgeX = pendingNudgeX;
    const nudgeY = pendingNudgeY;
    pendingNudgeX = 0;
    pendingNudgeY = 0;
    return { leftFlipper, rightFlipper, plungerHold, nudgeX, nudgeY };
  }

  return {
    readControls,
    takeActions: () => {
      const a = pendingActions;
      pendingActions = ACTION_NONE;
      return a;
    },
    takeClick: () => {
      const c = lastClickLogical;
      lastClickLogical = null;
      return c;
    },
    getHover: () => hoverLogical,
    setInteractiveButtons,
  };
}
