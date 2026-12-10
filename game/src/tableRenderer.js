// 3D-extruded playfield hardware renderer: walls, brass one-way wire gate, chunky 3D drop
// & standup targets, glowing pop bumpers, elevated wireform ramps with dark cast shadows &
// stanchions, active mid-swing flippers with kinetic motion blur, shaded coiled plunger, and
// high-contrast mirror-chrome steel balls with luminous tapered comet motion trails.

import { projectPoint, projectShadow } from './projection.js';

const UI_FONT = '"Segoe UI", Arial, sans-serif';

function drawExtrudedSegment(ctx, ax, ay, bx, by, height, colorTop, colorSide, width = 4) {
  const a0 = projectPoint(ax, ay, 0);
  const b0 = projectPoint(bx, by, 0);
  const a1 = projectPoint(ax, ay, height);
  const b1 = projectPoint(bx, by, height);

  ctx.beginPath();
  ctx.moveTo(a0.sx, a0.sy);
  ctx.lineTo(b0.sx, b0.sy);
  ctx.lineTo(b1.sx, b1.sy);
  ctx.lineTo(a1.sx, a1.sy);
  ctx.closePath();
  ctx.fillStyle = colorSide;
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(a1.sx, a1.sy);
  ctx.lineTo(b1.sx, b1.sy);
  ctx.lineWidth = width * ((a1.scale + b1.scale) * 0.5);
  ctx.lineCap = 'round';
  ctx.strokeStyle = colorTop;
  ctx.stroke();
}

export function drawPlayfieldWallsAndPosts(ctx, state) {
  const pal = state.table.palette;
  const geom = state.geometry;

  for (let i = 0; i < geom.walls.length; i += 1) {
    const w = geom.walls[i];
    const isGuide = w.tag === 'inlane' || w.tag === 'orbit_wall' || w.tag === 'rollover_fin';
    drawExtrudedSegment(
      ctx,
      w.ax,
      w.ay,
      w.bx,
      w.by,
      isGuide ? 13 : 17,
      isGuide ? '#dce8f8' : pal.brassMid,
      isGuide ? '#31425e' : '#2a2219',
      isGuide ? 3.5 : 4.6
    );
  }

  // Physical brushed-brass one-way wire gate with hinge brackets (replaces wireframe dash!)
  for (const gate of geom.oneWayGates) {
    const a = projectPoint(gate.ax, gate.ay, 16);
    const b = projectPoint(gate.bx, gate.by, 16);
    const aLow = projectPoint(gate.ax, gate.ay, 6);
    const bLow = projectPoint(gate.bx, gate.by, 6);
    ctx.save();
    ctx.lineCap = 'round';
    ctx.strokeStyle = pal.brassMid;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(a.sx, a.sy);
    ctx.lineTo(b.sx, b.sy);
    ctx.stroke();

    // Vertical hinged flapper wire loop
    ctx.strokeStyle = pal.brassBright;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo((a.sx + b.sx) * 0.5 - 6, (a.sy + b.sy) * 0.5);
    ctx.lineTo((aLow.sx + bLow.sx) * 0.5 - 6, (aLow.sy + bLow.sy) * 0.5);
    ctx.lineTo((aLow.sx + bLow.sx) * 0.5 + 6, (aLow.sy + bLow.sy) * 0.5);
    ctx.lineTo((a.sx + b.sx) * 0.5 + 6, (a.sy + b.sy) * 0.5);
    ctx.stroke();

    for (const pt of [a, b]) {
      ctx.beginPath();
      ctx.arc(pt.sx, pt.sy, 3.8, 0, Math.PI * 2);
      ctx.fillStyle = pal.brassBright;
      ctx.fill();
      ctx.strokeStyle = '#1b1408';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    ctx.restore();
  }

  // Round rubber posts with metallic cap bolts
  for (const post of geom.posts) {
    const base = projectPoint(post.x, post.y, 0);
    const top = projectPoint(post.x, post.y, 12);
    const r = post.r * top.scale;
    ctx.beginPath();
    ctx.ellipse(base.sx + 2, base.sy + 3, r * 1.15, r * 0.9, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0,0,0,0.48)';
    ctx.fill();

    ctx.beginPath();
    ctx.arc(top.sx, top.sy, r * 1.15, 0, Math.PI * 2);
    ctx.fillStyle = '#202738';
    ctx.fill();
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = '#e7edf7';
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(top.sx - r * 0.18, top.sy - r * 0.22, r * 0.48, 0, Math.PI * 2);
    ctx.fillStyle = pal.brassBright;
    ctx.fill();
  }
}

export function drawLockVaultAndSpinner(ctx, state) {
  const pal = state.table.palette;
  const lv = state.geometry.lockVault;
  const lit = state.rules.lockLit || state.rules.multiballActive;
  const p = projectPoint(lv.x, lv.y, 1);
  const r = lv.r * p.scale;

  ctx.save();
  const glowR = r * (lit ? 2.1 : 1.3);
  const glow = ctx.createRadialGradient(p.sx, p.sy, r * 0.2, p.sx, p.sy, glowR);
  glow.addColorStop(0, lit ? '#ffffff' : '#325374');
  glow.addColorStop(0.35, lit ? '#3be8ff' : '#182840');
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(p.sx, p.sy, glowR, 0, Math.PI * 2);
  ctx.fill();

  ctx.beginPath();
  ctx.ellipse(p.sx, p.sy, r * 1.12, r * 0.96, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#060a14';
  ctx.fill();
  ctx.lineWidth = 3.2;
  ctx.strokeStyle = lit ? '#3be8ff' : pal.brassMid;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(p.sx, p.sy, r * 0.68, state.time * 4.5, state.time * 4.5 + Math.PI * 1.4);
  ctx.lineWidth = 2.4;
  ctx.strokeStyle = lit ? '#ffe078' : 'rgba(130, 175, 220, 0.45)';
  ctx.stroke();

  // Crisp non-overlapping badge positioned neatly above-right of vault ring
  const badgeX = p.sx + r * 0.15;
  const badgeY = p.sy - r * 1.38;
  ctx.fillStyle = 'rgba(7, 12, 24, 0.9)';
  ctx.strokeStyle = lit ? '#3be8ff' : pal.brassMid;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(badgeX - 21, badgeY - 7, 42, 13, 3);
  ctx.fill();
  ctx.stroke();

  ctx.font = `900 ${Math.round(8.2 * p.scale)}px ${UI_FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = lit ? '#ffffff' : '#9db3cf';
  ctx.fillText(state.rules.multiballActive ? 'SURGE' : 'LOCK', badgeX, badgeY);
  ctx.restore();

  // Mechanical Brass Spinner Gate in Left Orbit
  const sp = state.geometry.spinner;
  const spL = projectPoint(sp.x - sp.width * 0.48, sp.y, 16);
  const spR = projectPoint(sp.x + sp.width * 0.48, sp.y, 16);
  const spMid = projectPoint(sp.x, sp.y, 16);
  const tiltCos = Math.cos(state.spinner.angle);
  const halfH = Math.max(2.4, Math.abs(tiltCos) * 11 * spMid.scale);

  ctx.save();
  ctx.strokeStyle = '#dce6f5';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(spL.sx, spL.sy);
  ctx.lineTo(spR.sx, spR.sy);
  ctx.stroke();

  ctx.fillStyle = tiltCos >= 0 ? pal.brassBright : pal.artCopper;
  ctx.strokeStyle = '#18140d';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.rect(spL.sx + 2, spMid.sy - halfH, spR.sx - spL.sx - 4, halfH * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

export function drawDropAndStandupTargets(ctx, state) {
  const pal = state.table.palette;
  const geom = state.geometry;

  // Chunky 3D Beveled Drop Target Bank (Left-Mid Wall)
  for (let i = 0; i < geom.dropTargets.length; i += 1) {
    const dt = geom.dropTargets[i];
    const isDown = state.dropTargetsDown[i];
    const mx = (dt.ax + dt.bx) * 0.5;
    const my = (dt.ay + dt.by) * 0.5;

    // Slotted metallic recess
    drawExtrudedSegment(ctx, dt.ax, dt.ay, dt.bx, dt.by, 2, '#060a14', '#060a14', 9);

    if (!isDown) {
      // Bold standing 3D rectangular block face
      drawExtrudedSegment(ctx, dt.ax, dt.ay, dt.bx, dt.by, 20, '#ffffff', pal.dropColor, 8.5);
      const faceMid = projectPoint(mx + 4, my, 12);
      ctx.beginPath();
      ctx.arc(faceMid.sx, faceMid.sy, 3.2 * faceMid.scale, 0, Math.PI * 2);
      ctx.fillStyle = '#fff5d4';
      ctx.fill();
    }

    // Glowing triangular floor indicator right beside each target
    const ind = projectPoint(mx + 16, my - 3, 1);
    const sz = 6.5 * ind.scale;
    ctx.save();
    ctx.translate(ind.sx, ind.sy);
    ctx.beginPath();
    ctx.moveTo(-sz, 0);
    ctx.lineTo(sz * 0.7, -sz * 0.65);
    ctx.lineTo(sz * 0.7, sz * 0.65);
    ctx.closePath();
    ctx.fillStyle = isDown ? '#ffe27a' : pal.dropColor;
    ctx.shadowColor = isDown ? '#ffe27a' : pal.dropColor;
    ctx.shadowBlur = isDown ? 12 : 7;
    ctx.fill();
    ctx.restore();
  }

  // Chunky 3D Illuminated Standup Target Bank (Right-Mid Wall)
  for (let i = 0; i < geom.standupTargets.length; i += 1) {
    const st = geom.standupTargets[i];
    const lit = state.standupLit[i];
    const mx = (st.ax + st.bx) * 0.5;
    const my = (st.ay + st.by) * 0.5;
    drawExtrudedSegment(ctx, st.ax, st.ay, st.bx, st.by, 19, lit ? '#ffffff' : pal.standupColor, lit ? '#ffdf6b' : '#186a52', 8.2);

    const ind = projectPoint(mx - 16, my - 3, 1);
    const sz = 6.5 * ind.scale;
    ctx.save();
    ctx.translate(ind.sx, ind.sy);
    ctx.beginPath();
    ctx.moveTo(sz, 0);
    ctx.lineTo(-sz * 0.7, -sz * 0.65);
    ctx.lineTo(-sz * 0.7, sz * 0.65);
    ctx.closePath();
    ctx.fillStyle = lit ? '#ffe066' : pal.standupColor;
    ctx.shadowColor = lit ? '#ffe066' : pal.standupColor;
    ctx.shadowBlur = lit ? 14 : 7;
    ctx.fill();
    ctx.restore();
  }
}

export function drawSlingshots(ctx, state) {
  const pal = state.table.palette;
  const geom = state.geometry;

  for (let i = 0; i < geom.slingshots.length; i += 1) {
    const sling = geom.slingshots[i];
    const flash = state.slingFlashes[i];
    const basePts = sling.points.map((pt) => projectPoint(pt.x, pt.y, 0));
    const topPts = sling.points.map((pt) => projectPoint(pt.x, pt.y, 16));

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(basePts[0].sx + 5, basePts[0].sy + 6);
    ctx.lineTo(basePts[1].sx + 5, basePts[1].sy + 6);
    ctx.lineTo(basePts[2].sx + 5, basePts[2].sy + 6);
    ctx.closePath();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.56)';
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(basePts[0].sx, basePts[0].sy);
    ctx.lineTo(basePts[1].sx, basePts[1].sy);
    ctx.lineTo(basePts[2].sx, basePts[2].sy);
    ctx.closePath();
    ctx.fillStyle = '#182136';
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(topPts[0].sx, topPts[0].sy);
    ctx.lineTo(topPts[1].sx, topPts[1].sy);
    ctx.lineTo(topPts[2].sx, topPts[2].sy);
    ctx.closePath();
    const coverGrad = ctx.createLinearGradient(topPts[0].sx, topPts[0].sy, topPts[2].sx, topPts[2].sy);
    if (flash > 0.1) {
      coverGrad.addColorStop(0, '#fff5d4');
      coverGrad.addColorStop(1, pal.slingColor);
      ctx.shadowColor = pal.slingColor;
      ctx.shadowBlur = 16 * flash;
    } else {
      coverGrad.addColorStop(0, '#2a3e68');
      coverGrad.addColorStop(0.55, '#192642');
      coverGrad.addColorStop(1, pal.artCopper);
    }
    ctx.fillStyle = coverGrad;
    ctx.fill();
    ctx.shadowBlur = 0;

    ctx.beginPath();
    ctx.moveTo(topPts[0].sx, topPts[0].sy);
    ctx.lineTo(topPts[1].sx, topPts[1].sy);
    ctx.lineWidth = (5.0 + flash * 2.2) * topPts[0].scale;
    ctx.lineCap = 'round';
    ctx.strokeStyle = flash > 0.1 ? '#ffffff' : pal.slingColor;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(topPts[1].sx, topPts[1].sy);
    ctx.lineTo(topPts[2].sx, topPts[2].sy);
    ctx.lineTo(topPts[0].sx, topPts[0].sy);
    ctx.lineWidth = 2;
    ctx.strokeStyle = pal.brassBright;
    ctx.stroke();
    ctx.restore();
  }
}

export function drawPopBumpers(ctx, state) {
  const pal = state.table.palette;
  const geom = state.geometry;
  const isAbyssal = state.table.id === 'abyssal';

  for (let i = 0; i < geom.bumpers.length; i += 1) {
    const b = geom.bumpers[i];
    const flash = state.bumperFlashes[i];
    const baseColor =
      b.colorRole === 'primary'
        ? pal.bumperPrimary
        : b.colorRole === 'secondary'
          ? pal.bumperSecondary
          : pal.bumperCore;

    const base = projectPoint(b.x, b.y, 0);
    const mid = projectPoint(b.x, b.y, 12);
    const cap = projectPoint(b.x, b.y, 21 + flash * 4);
    const rBase = b.r * base.scale;
    const rCap = b.r * (0.96 + flash * 0.1) * cap.scale;

    ctx.save();
    // Localized glowing LED halo ring underneath bumper skirt
    const haloR = rBase * (1.85 + flash * 0.85);
    const halo = ctx.createRadialGradient(base.sx, base.sy, rBase * 0.45, base.sx, base.sy, haloR);
    halo.addColorStop(0, baseColor);
    halo.addColorStop(0.45, `${baseColor}${flash > 0.12 ? 'dd' : '70'}`);
    halo.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(base.sx, base.sy, haloR, 0, Math.PI * 2);
    ctx.fill();

    // Cast ground shadow
    ctx.beginPath();
    ctx.ellipse(base.sx + 5, base.sy + 7, rBase * 1.08, rBase * 0.94, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.62)';
    ctx.fill();

    // Chrome actuation skirt
    ctx.beginPath();
    ctx.ellipse(base.sx, base.sy, rBase * 1.05, rBase * 0.95, 0, 0, Math.PI * 2);
    ctx.fillStyle = flash > 0.15 ? '#fff3c4' : '#cad6e8';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#182032';
    ctx.stroke();

    // Cylindrical bumper column
    ctx.beginPath();
    ctx.ellipse(mid.sx, mid.sy, rBase * 0.88, rBase * 0.8, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#1c2438';
    ctx.fill();

    // Translucent 3D dome cap (keeps color & crisp point badge readable EVEN during flash!)
    const domeGrad = ctx.createRadialGradient(
      cap.sx - rCap * 0.28,
      cap.sy - rCap * 0.32,
      rCap * 0.08,
      cap.sx,
      cap.sy,
      rCap
    );
    domeGrad.addColorStop(0, '#ffffff');
    domeGrad.addColorStop(0.28, baseColor);
    domeGrad.addColorStop(0.84, baseColor);
    domeGrad.addColorStop(1, '#1c0c12');

    ctx.beginPath();
    ctx.ellipse(cap.sx, cap.sy, rCap, rCap * 0.9, 0, 0, Math.PI * 2);
    ctx.fillStyle = domeGrad;
    ctx.fill();
    ctx.lineWidth = flash > 0.1 ? 3.8 : 2.6;
    ctx.strokeStyle = flash > 0.1 ? '#ffffff' : pal.brassBright;
    ctx.stroke();

    // Distinct cap filigree ring (solar star ticks vs abyssal pressure-gauge segments)
    ctx.beginPath();
    ctx.ellipse(cap.sx, cap.sy, rCap * 0.64, rCap * 0.56, 0, 0, Math.PI * 2);
    ctx.lineWidth = isAbyssal ? 2.2 : 1.6;
    if (isAbyssal) ctx.setLineDash([4, 3]);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.stroke();
    ctx.setLineDash([]);

    // Crisp high-contrast numeric label on top dome (backed by dark subtle badge)
    ctx.font = `900 ${Math.round(9.8 * cap.scale)}px ${UI_FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 2.6;
    ctx.strokeStyle = 'rgba(10, 12, 18, 0.82)';
    ctx.strokeText(b.label, cap.sx, cap.sy + 0.5);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(b.label, cap.sx, cap.sy + 0.5);
    ctx.restore();
  }
}

export function drawElevatedRampShadows(ctx, state) {
  const geom = state.geometry;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (let rIdx = 0; rIdx < geom.ramps.length; rIdx += 1) {
    const ramp = geom.ramps[rIdx];
    ctx.beginPath();
    for (let i = 0; i < ramp.spline.length; i += 1) {
      const pt = ramp.spline[i];
      const sh = projectShadow(pt.x, pt.y, pt.z);
      if (i === 0) ctx.moveTo(sh.sx, sh.sy);
      else ctx.lineTo(sh.sx, sh.sy);
    }
    ctx.lineWidth = 29;
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.54)';
    ctx.stroke();
  }
  ctx.restore();
}

export function drawElevatedRamps(ctx, state) {
  const pal = state.table.palette;
  const geom = state.geometry;
  const isJackpotLit = state.rules.multiballActive;
  const isAbyssal = state.table.id === 'abyssal';

  for (let rIdx = 0; rIdx < geom.ramps.length; rIdx += 1) {
    const ramp = geom.ramps[rIdx];
    const flash = state.rampFlashes[rIdx];
    const accent = isJackpotLit ? '#ffe055' : rIdx === 0 ? pal.rampLeft : pal.rampRight;

    const leftRail = [];
    const rightRail = [];
    const leftBase = [];
    const rightBase = [];
    const centerPts = [];
    const halfW = 15;

    for (let i = 0; i < ramp.spline.length; i += 1) {
      const cur = ramp.spline[i];
      const prev = ramp.spline[Math.max(0, i - 1)];
      const next = ramp.spline[Math.min(ramp.spline.length - 1, i + 1)];
      const tx = next.x - prev.x;
      const ty = next.y - prev.y;
      const len = Math.hypot(tx, ty) || 1;
      const nx = -ty / len;
      const ny = tx / len;
      centerPts.push(projectPoint(cur.x, cur.y, cur.z));
      leftBase.push(projectPoint(cur.x + nx * halfW, cur.y + ny * halfW, cur.z));
      rightBase.push(projectPoint(cur.x - nx * halfW, cur.y - ny * halfW, cur.z));
      leftRail.push(projectPoint(cur.x + nx * halfW, cur.y + ny * halfW, cur.z + 8));
      rightRail.push(projectPoint(cur.x - nx * halfW, cur.y - ny * halfW, cur.z + 8));
    }

    ctx.save();
    // Metallic vertical support stanchion posts with deck mounting flanges
    const stanchionIndices = [10, 22, 34, 48, 60];
    for (const si of stanchionIndices) {
      if (si >= ramp.spline.length) continue;
      const pt = ramp.spline[si];
      if (pt.z < 6) continue;
      const deckBase = projectPoint(pt.x, pt.y, 0);
      const railTop = projectPoint(pt.x, pt.y, pt.z);
      ctx.beginPath();
      ctx.arc(deckBase.sx, deckBase.sy, 4.2 * deckBase.scale, 0, Math.PI * 2);
      ctx.fillStyle = pal.brassDark;
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(deckBase.sx, deckBase.sy);
      ctx.lineTo(railTop.sx, railTop.sy);
      ctx.lineWidth = 3.6 * deckBase.scale;
      ctx.strokeStyle = '#92a4be';
      ctx.stroke();
    }

    // Translucent tinted acrylic ramp bed
    ctx.beginPath();
    ctx.moveTo(leftBase[0].sx, leftBase[0].sy);
    for (let i = 1; i < leftBase.length; i += 1) ctx.lineTo(leftBase[i].sx, leftBase[i].sy);
    for (let i = rightBase.length - 1; i >= 0; i -= 1) ctx.lineTo(rightBase[i].sx, rightBase[i].sy);
    ctx.closePath();
    ctx.fillStyle = flash > 0.15 ? `${accent}48` : `${accent}24`;
    ctx.fill();

    // 3D vertical acrylic side-wall extrusion ribbons (outer & inner edges!)
    for (const [bArr, tArr] of [[leftBase, leftRail], [rightBase, rightRail]]) {
      ctx.beginPath();
      ctx.moveTo(bArr[0].sx, bArr[0].sy);
      for (let i = 1; i < bArr.length; i += 1) ctx.lineTo(bArr[i].sx, bArr[i].sy);
      for (let i = tArr.length - 1; i >= 0; i -= 1) ctx.lineTo(tArr[i].sx, tArr[i].sy);
      ctx.closePath();
      ctx.fillStyle = `${accent}34`;
      ctx.fill();
    }

    // Animated chase LEDs running along ramp bed
    const phase = (state.time * 24) % 10;
    for (let i = 3; i < centerPts.length - 3; i += 5) {
      const p = centerPts[i];
      const pulse = Math.max(0, 1 - Math.abs(((i - phase + 100) % 10) - 5) / 2.6);
      ctx.beginPath();
      ctx.arc(p.sx, p.sy, (2.6 + pulse * 1.9) * p.scale, 0, Math.PI * 2);
      ctx.fillStyle = accent;
      ctx.globalAlpha = 0.28 + 0.72 * Math.max(pulse, flash);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Twin chrome-beveled wireform rails
    for (const rail of [leftRail, rightRail]) {
      ctx.beginPath();
      ctx.moveTo(rail[0].sx, rail[0].sy);
      for (let i = 1; i < rail.length; i += 1) ctx.lineTo(rail[i].sx, rail[i].sy);
      ctx.lineWidth = 4.2;
      ctx.lineCap = 'round';
      ctx.strokeStyle = '#141e30';
      ctx.stroke();

      ctx.lineWidth = 2.3;
      ctx.strokeStyle = flash > 0.15 ? '#ffffff' : accent;
      ctx.stroke();
    }

    // Metal drop-chute bracket cleanly seating ramp exit into inlane guide
    const exitL = leftRail[leftRail.length - 1];
    const exitR = rightRail[rightRail.length - 1];
    ctx.beginPath();
    ctx.moveTo(exitL.sx, exitL.sy);
    ctx.lineTo(exitR.sx, exitR.sy);
    ctx.lineWidth = 4;
    ctx.strokeStyle = pal.brassMid;
    ctx.stroke();

    // Brushed metal arched entrance gate & distinct table ramp badge
    const eA = leftRail[1];
    const eB = rightRail[1];
    const signX = (eA.sx + eB.sx) * 0.5;
    const signY = Math.min(eA.sy, eB.sy) - 12;
    const label = isJackpotLit
      ? 'JACKPOT'
      : isAbyssal
        ? rIdx === 0 ? 'CONDUIT' : 'TRENCH'
        : rIdx === 0 ? 'SPIRAL' : 'BRIDGE';

    ctx.strokeStyle = pal.brassBright;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(eA.sx, eA.sy + 4);
    ctx.lineTo(eA.sx, signY + 4);
    ctx.lineTo(eB.sx, signY + 4);
    ctx.lineTo(eB.sx, eB.sy + 4);
    ctx.stroke();

    ctx.fillStyle = '#0c1324';
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.roundRect(signX - 28, signY - 8, 56, 15, 4);
    ctx.fill();
    ctx.stroke();

    ctx.font = `900 8.5px ${UI_FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = isJackpotLit ? '#ffe66d' : '#ffffff';
    ctx.fillText(label, signX, signY);
    ctx.restore();
  }
}

export function drawFlippers(ctx, state) {
  const pal = state.table.palette;
  const geom = state.geometry;

  for (let i = 0; i < geom.flippers.length; i += 1) {
    const def = geom.flippers[i];
    const fl = state.flippers[i];
    const cosA = Math.cos(fl.angle);
    const sinA = Math.sin(fl.angle);
    const tipX = def.pivotX + cosA * def.length;
    const tipY = def.pivotY + sinA * def.length;

    const pBase = projectPoint(def.pivotX, def.pivotY, 10);
    const pTip = projectPoint(tipX, tipY, 10);
    const pBaseLow = projectPoint(def.pivotX, def.pivotY, 3);
    const pTipLow = projectPoint(tipX, tipY, 3);
    const shBase = projectPoint(def.pivotX + 5, def.pivotY + 7, 0);
    const shTip = projectPoint(tipX + 5, tipY + 7, 0);

    const rBase = def.baseRadius * pBase.scale;
    const rTip = def.tipRadius * pTip.scale;

    const drawTaperedBat = (x0, y0, r0, x1, y1, r1, fillStyle) => {
      const ang = Math.atan2(y1 - y0, x1 - x0);
      const perp = ang + Math.PI * 0.5;
      ctx.beginPath();
      ctx.arc(x0, y0, r0, perp, perp + Math.PI);
      ctx.arc(x1, y1, r1, perp + Math.PI, perp + Math.PI * 2);
      ctx.closePath();
      ctx.fillStyle = fillStyle;
      ctx.fill();
    };

    ctx.save();
    // Kinetic snap motion-blur fan arc when flipper is raised / kicking!
    if (fl.pressed || Math.abs(fl.omega) > 6) {
      const restTipX = def.pivotX + Math.cos(def.restAngle) * def.length;
      const restTipY = def.pivotY + Math.sin(def.restAngle) * def.length;
      const midAngle = (def.restAngle + fl.angle) * 0.5;
      const midTipX = def.pivotX + Math.cos(midAngle) * def.length;
      const midTipY = def.pivotY + Math.sin(midAngle) * def.length;
      const pRestTip = projectPoint(restTipX, restTipY, 9);
      const pMidTip = projectPoint(midTipX, midTipY, 9);
      const fanGrad = ctx.createLinearGradient(pRestTip.sx, pRestTip.sy, pTip.sx, pTip.sy);
      fanGrad.addColorStop(0, 'rgba(255, 224, 120, 0.02)');
      fanGrad.addColorStop(0.55, 'rgba(255, 224, 120, 0.22)');
      fanGrad.addColorStop(1, 'rgba(255, 248, 210, 0.52)');
      ctx.beginPath();
      ctx.moveTo(pBase.sx, pBase.sy);
      ctx.lineTo(pRestTip.sx, pRestTip.sy);
      ctx.quadraticCurveTo(pMidTip.sx, pMidTip.sy, pTip.sx, pTip.sy);
      ctx.closePath();
      ctx.fillStyle = fanGrad;
      ctx.fill();

      // Bright outer kinetic motion-arc edge streak
      ctx.beginPath();
      ctx.moveTo(pRestTip.sx, pRestTip.sy);
      ctx.quadraticCurveTo(pMidTip.sx, pMidTip.sy, pTip.sx, pTip.sy);
      ctx.lineWidth = 2.6;
      ctx.strokeStyle = 'rgba(255, 244, 195, 0.65)';
      ctx.stroke();
    }

    // Cast ground shadow
    drawTaperedBat(shBase.sx, shBase.sy, rBase * 1.08, shTip.sx, shTip.sy, rTip * 1.08, 'rgba(0, 0, 0, 0.58)');

    // Sculpted 3D extruded dark side skirt underneath rubber sleeve
    drawTaperedBat(pBaseLow.sx, pBaseLow.sy, rBase * 1.15, pTipLow.sx, pTipLow.sy, rTip * 1.16, '#5c1412');

    // Vivid rubber sleeve rim
    drawTaperedBat(pBase.sx, pBase.sy, rBase * 1.15, pTip.sx, pTip.sy, rTip * 1.16, pal.flipperRubber);

    // Bright beveled ivory mechanical bat body
    const batGrad = ctx.createLinearGradient(pBase.sx, pBase.sy - rBase, pTip.sx, pTip.sy + rTip);
    batGrad.addColorStop(0, '#ffffff');
    batGrad.addColorStop(0.55, pal.flipperBody);
    batGrad.addColorStop(1, '#c4bfb0');
    drawTaperedBat(pBase.sx, pBase.sy, rBase * 0.78, pTip.sx, pTip.sy, rTip * 0.72, batGrad);

    // Center metallic groove + brass pivot hub cap
    ctx.beginPath();
    ctx.moveTo(pBase.sx, pBase.sy);
    ctx.lineTo(pTip.sx, pTip.sy);
    ctx.lineWidth = 2.1;
    ctx.strokeStyle = 'rgba(35, 42, 60, 0.48)';
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(pBase.sx, pBase.sy, rBase * 0.46, 0, Math.PI * 2);
    ctx.fillStyle = pal.brassBright;
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = '#241b0c';
    ctx.stroke();
    ctx.restore();
  }
}

export function drawPlunger(ctx, state) {
  const pal = state.table.palette;
  const pl = state.geometry.plunger;
  const pullPx = state.plunger.pull * pl.maxPull;
  const tipY = pl.restY + pullPx;
  const baseY = 886;

  const pTip = projectPoint(pl.laneX, tipY, 8);
  const pBase = projectPoint(pl.laneX, baseY, 8);

  ctx.save();
  // Illuminated shooter power-meter LED ticks alongside plunger wall
  for (let i = 0; i < 6; i += 1) {
    const frac = i / 5;
    const ty = pl.restY + 6 + frac * (pl.maxPull - 6);
    const pt = projectPoint(pl.laneX - 16, ty, 2);
    const active = state.plunger.pull >= frac - 0.04 && state.plunger.pull > 0.02;
    ctx.fillStyle = active ? (frac > 0.68 ? '#ff4c38' : '#ffd24c') : 'rgba(170, 195, 225, 0.34)';
    ctx.fillRect(pt.sx - 4, pt.sy - 1.8, 7.5, 3.5);
  }

  // Shaded 3D chrome steel rod behind coil loops
  ctx.beginPath();
  ctx.moveTo(pTip.sx, pTip.sy);
  ctx.lineTo(pBase.sx, pBase.sy + 14);
  ctx.lineWidth = 5.2;
  ctx.strokeStyle = '#53627a';
  ctx.stroke();
  ctx.lineWidth = 2.2;
  ctx.strokeStyle = '#eef5ff';
  ctx.stroke();

  // Shaded helical metallic spring rings (dark back arc + chrome front bar!)
  const coils = 7;
  for (let i = 0; i < coils; i += 1) {
    const y0 = tipY + 9 + ((baseY - (tipY + 12)) * i) / coils;
    const y1 = tipY + 9 + ((baseY - (tipY + 12)) * (i + 0.5)) / coils;
    const lPt = projectPoint(pl.laneX - 7.5, y0, 9);
    const rPt = projectPoint(pl.laneX + 7.5, y1, 9);
    ctx.beginPath();
    ctx.moveTo(lPt.sx, lPt.sy);
    ctx.lineTo(rPt.sx, rPt.sy);
    ctx.lineWidth = 3.2;
    ctx.strokeStyle = '#2b3648';
    ctx.stroke();
    ctx.lineWidth = 1.7;
    ctx.strokeStyle = '#d7e6fa';
    ctx.stroke();
  }

  // Brass striker collar + tapered rubber tip
  const tipW = 15 * pTip.scale;
  ctx.fillStyle = pal.brassMid;
  ctx.beginPath();
  ctx.roundRect(pTip.sx - tipW * 0.54, pTip.sy + 2, tipW * 1.08, 6, 2);
  ctx.fill();

  ctx.fillStyle = pal.flipperRubber;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(pTip.sx - tipW * 0.48, pTip.sy - 5, tipW * 0.96, 8, 3);
  ctx.fill();
  ctx.stroke();

  // External brushed-brass shooter knob protruding below lockdown bar
  const knobGrad = ctx.createRadialGradient(pBase.sx - 2, pBase.sy + 15, 1, pBase.sx, pBase.sy + 17, 8);
  knobGrad.addColorStop(0, '#fff7cc');
  knobGrad.addColorStop(0.6, pal.brassMid);
  knobGrad.addColorStop(1, pal.brassDark);
  ctx.beginPath();
  ctx.arc(pBase.sx, pBase.sy + 17, 8, 0, Math.PI * 2);
  ctx.fillStyle = knobGrad;
  ctx.fill();
  ctx.strokeStyle = '#221809';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.restore();
}

export function drawPinballs(ctx, state, elevatedOnly = false) {
  const pal = state.table.palette;

  for (let bIdx = 0; bIdx < state.balls.length; bIdx += 1) {
    const ball = state.balls[bIdx];
    if (!ball.active) continue;
    const isElevated = ball.z > 8;
    if (elevatedOnly !== isElevated) continue;

    // 1. High-contrast offset cast shadow on deck (unmistakable 3D altitude on ramps!)
    const sh = projectShadow(ball.x, ball.y, ball.z + 4);
    const shR = ball.r * 1.14 * sh.scale * Math.max(0.7, 1 - ball.z * 0.004);
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(sh.sx, sh.sy, shR * 1.15, shR * 0.94, 0, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(0, 0, 0, ${Math.max(0.32, 0.65 - ball.z * 0.005)})`;
    ctx.fill();

    // 2. Luminous double-layer tapered comet motion trail (pops even at 256x160!)
    if (ball.trail.length > 2) {
      const trailCol = isElevated
        ? (ball.rampId === 1 ? '#ffd859' : pal.rampLeft)
        : state.rules.multiballActive
          ? '#ffd859'
          : '#48f2ff';
      for (let i = ball.trail.length - 1; i >= 1; i -= 1) {
        const tp = ball.trail[i];
        const prev = ball.trail[i - 1];
        const frac = 1 - i / ball.trail.length;
        const p0 = projectPoint(tp.x, tp.y, tp.z + 8);
        const p1 = projectPoint(prev.x, prev.y, prev.z + 8);
        ctx.beginPath();
        ctx.moveTo(p0.sx, p0.sy);
        ctx.lineTo(p1.sx, p1.sy);
        ctx.lineCap = 'round';
        ctx.lineWidth = Math.max(2.5, ball.r * 1.95 * p1.scale * frac);
        ctx.strokeStyle = trailCol;
        ctx.globalAlpha = frac * frac * (isElevated ? 0.72 : state.rules.multiballActive ? 0.62 : 0.48);
        ctx.stroke();

        // Crisp white-hot core streak inside upper comet tail
        if (frac > 0.35) {
          ctx.lineWidth = Math.max(1.4, ball.r * 0.78 * p1.scale * frac);
          ctx.strokeStyle = '#ffffff';
          ctx.globalAlpha = frac * frac * 0.65;
          ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;
    }

    // 3. Mirror-polished high-contrast chrome steel sphere (+12% visual readability)
    const p = projectPoint(ball.x, ball.y, ball.z + 9);
    const r = ball.r * 1.12 * p.scale * (1 + ball.z * 0.003);

    // Subtle crisp bright halo rim so chrome stands off dark/lit surfaces cleanly
    ctx.shadowColor = isElevated ? pal.rampLeft : state.rules.multiballActive ? '#ffe278' : '#7ae8ff';
    ctx.shadowBlur = state.rules.multiballActive || isElevated ? 14 : 8;

    const ballGrad = ctx.createRadialGradient(
      p.sx - r * 0.36,
      p.sy - r * 0.38,
      r * 0.06,
      p.sx,
      p.sy,
      r
    );
    ballGrad.addColorStop(0, '#ffffff');
    ballGrad.addColorStop(0.26, '#f6faff');
    ballGrad.addColorStop(0.52, '#8fa6c6');
    ballGrad.addColorStop(0.76, '#1f2b3e');
    ballGrad.addColorStop(0.94, '#a6bad8');
    ballGrad.addColorStop(1, '#ffe4a8');

    ctx.beginPath();
    ctx.arc(p.sx, p.sy, r, 0, Math.PI * 2);
    ctx.fillStyle = ballGrad;
    ctx.fill();
    ctx.shadowBlur = 0;

    // Dark specular horizon outline for razor contrast against gold/bright inserts
    ctx.lineWidth = 1.4;
    ctx.strokeStyle = 'rgba(12, 18, 30, 0.72)';
    ctx.stroke();

    // Pinpoint studio overhead specular glint
    ctx.beginPath();
    ctx.arc(p.sx - r * 0.32, p.sy - r * 0.34, r * 0.27, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.restore();
  }
}

export function drawShockwaveRings(ctx, state) {
  const { rings } = state.particles;
  ctx.save();
  for (let i = 0; i < rings.length; i += 1) {
    const r = rings[i];
    const frac = r.age / r.duration;
    const curR = r.startR + (r.endR - r.startR) * (1 - Math.pow(1 - frac, 2));
    const p = projectPoint(r.x, r.y, r.z);
    ctx.beginPath();
    ctx.ellipse(p.sx, p.sy, curR * p.scale, curR * p.scale * 0.88, 0, 0, Math.PI * 2);
    ctx.strokeStyle = r.color;
    ctx.lineWidth = Math.max(1.2, r.lineWidth * (1 - frac));
    ctx.globalAlpha = 1 - frac;
    ctx.stroke();
  }
  ctx.restore();
}

export function drawParticlesAndPopups(ctx, state) {
  const { sparks, popups } = state.particles;

  ctx.save();
  for (let i = 0; i < sparks.length; i += 1) {
    const s = sparks[i];
    const frac = s.age / s.life;
    const p = projectPoint(s.x, s.y, s.z);
    ctx.beginPath();
    ctx.arc(p.sx, p.sy, s.size * (1 - frac * 0.6), 0, Math.PI * 2);
    ctx.fillStyle = s.color;
    ctx.globalAlpha = 1 - frac;
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Clean non-overlapping arcade score callouts with dark pill backing
  for (let i = 0; i < popups.length; i += 1) {
    const pop = popups[i];
    const frac = pop.age / pop.life;
    const alpha = frac < 0.14 ? frac / 0.14 : 1 - (frac - 0.14) / 0.86;
    const p = projectPoint(pop.x, pop.y, 26);
    const fontSize = Math.round(13.5 * pop.scale * Math.max(0.95, p.scale));
    ctx.font = `900 ${fontSize}px ${UI_FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.globalAlpha = Math.max(0, Math.min(1, alpha));

    const tw = ctx.measureText(pop.text).width + 14;
    ctx.fillStyle = 'rgba(6, 10, 20, 0.82)';
    ctx.beginPath();
    ctx.roundRect(p.sx - tw * 0.5, p.sy - fontSize * 0.68, tw, fontSize * 1.36, 5);
    ctx.fill();
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = `${pop.color}aa`;
    ctx.stroke();

    ctx.fillStyle = pop.color;
    ctx.fillText(pop.text, p.sx, p.sy + 0.5);
  }
  ctx.restore();
}
