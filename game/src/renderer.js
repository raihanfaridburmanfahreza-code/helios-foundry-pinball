// Master layered 2.5D pinball compositor: scales crisply to any desktop viewport
// while preserving the 1024x640 (16:10) arcade cabinet + backbox layout.

import { LOGICAL_HEIGHT, LOGICAL_WIDTH } from './config.js';
import { drawCabinetBase, drawCabinetGlassAndRails } from './cabinetRenderer.js';
import {
  drawDropAndStandupTargets,
  drawElevatedRamps,
  drawElevatedRampShadows,
  drawFlippers,
  drawLockVaultAndSpinner,
  drawParticlesAndPopups,
  drawPinballs,
  drawPlayfieldWallsAndPosts,
  drawPlunger,
  drawPopBumpers,
  drawShockwaveRings,
  drawSlingshots,
} from './tableRenderer.js';
import { drawRightConsole } from './dmdRenderer.js';
import { drawGameOverOverlay, drawPauseOverlay, drawTitleOverlay } from './overlayRenderer.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_GAME_OVER = 'gameover';

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let pixelWidth = 0;
  let pixelHeight = 0;

  function ensureSize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cssW = Math.max(1, canvas.clientWidth || window.innerWidth || LOGICAL_WIDTH);
    const cssH = Math.max(1, canvas.clientHeight || window.innerHeight || LOGICAL_HEIGHT);
    const nextW = Math.round(cssW * dpr);
    const nextH = Math.round(cssH * dpr);
    if (nextW !== pixelWidth || nextH !== pixelHeight) {
      pixelWidth = nextW;
      pixelHeight = nextH;
      canvas.width = nextW;
      canvas.height = nextH;
    }
    return { dpr, cssW, cssH };
  }

  function draw(state, screen, options = {}) {
    const { dpr, cssW, cssH } = ensureSize();
    const scale = Math.min(cssW / LOGICAL_WIDTH, cssH / LOGICAL_HEIGHT);
    const offsetX = (cssW - LOGICAL_WIDTH * scale) * 0.5;
    const offsetY = (cssH - LOGICAL_HEIGHT * scale) * 0.5;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#050811';
    ctx.fillRect(0, 0, cssW, cssH);

    ctx.save();
    ctx.translate(offsetX, offsetY);
    ctx.scale(scale, scale);

    // Subtle camera micro-shake applied only to the physical pinball cabinet
    ctx.save();
    ctx.translate(state.cameraShake.x, state.cameraShake.y);

    // Pass 1: Cabinet exterior, wood rails, lacquered playfield, Art-Deco art & lit inserts
    drawCabinetBase(ctx, state);

    // Pass 2: Playfield walls, posts, lock vault, spinner, drop/standup targets, slingshots
    drawPlayfieldWallsAndPosts(ctx, state);
    drawLockVaultAndSpinner(ctx, state);
    drawDropAndStandupTargets(ctx, state);
    drawSlingshots(ctx, state);

    // Pass 3: Ground shadows cast by elevated 3D wireform ramps
    drawElevatedRampShadows(ctx, state);

    // Pass 4: Shockwave rings beneath bumper domes, pop bumpers, flippers, plunger, deck balls
    drawShockwaveRings(ctx, state);
    drawPopBumpers(ctx, state);
    drawFlippers(ctx, state);
    drawPlunger(ctx, state);
    drawPinballs(ctx, state, false);

    // Pass 5: Elevated 3D translucent wireform ramps & elevated flying balls on top of ramps
    drawElevatedRamps(ctx, state);
    drawPinballs(ctx, state, true);

    // Pass 6: Shockwave rings, sparks, floating score popups, tempered glass reflection & chrome rails
    drawParticlesAndPopups(ctx, state);
    drawCabinetGlassAndRails(ctx, state);
    ctx.restore();

    // Pass 7: Integrated Right-Wing Arcade Backbox (DMD LED Scoreboard, Missions & Controls)
    const hover = options.hover ?? { x: -1, y: -1 };
    const buttons = drawRightConsole(
      ctx,
      state,
      hover,
      Boolean(options.audioMuted),
      screen === SCREEN_PAUSED
    );

    // Pass 8: Context screen overlays (Title, Pause, Game Over)
    if (screen === SCREEN_TITLE) {
      buttons.push(...drawTitleOverlay(ctx, state, hover));
    } else if (screen === SCREEN_PAUSED) {
      buttons.push(...drawPauseOverlay(ctx, state, hover));
    } else if (screen === SCREEN_GAME_OVER) {
      buttons.push(...drawGameOverOverlay(ctx, state, hover));
    }

    ctx.restore();
    return buttons;
  }

  return { draw };
}
