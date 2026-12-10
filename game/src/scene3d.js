// True 3D WebGL Pinball Scene Renderer (Three.js): glossy midnight-navy widebody cabinet,
// chrome cabinet legs, towering physical 3D backbox with illuminated translight & live DMD,
// 2 raised 3D crystal-wireform sky-ramps, jewel-toned pop bumpers, Art-Deco slingshots,
// 3D beveled flippers, coiled plunger, mirror-chrome pinballs with additive comet trails.

import * as THREE from '../vendor/three.min.js';
import {
  BALL_RADIUS,
  CAMERA_PRESETS,
  LIGHTING_MODES,
  LOGICAL_HEIGHT,
  LOGICAL_WIDTH,
  MULTIPLIER_STEPS,
  PLAYFIELD_CENTER_X,
  TABLE_HEIGHT,
  TABLE_WIDTH,
  WORLD_SCALE,
} from './config.js';
import { getMultiplier } from './rules.js';
import {
  createBackglassTexture,
  createBumperCapTexture,
  createFloorAlphaTexture,
  createLiveDmdTexture,
  createPlayfieldTexture,
  createSlingshotTexture,
  createStudioEnvMap,
  createWoodTexture,
} from './textures3d.js';
import { createLightingRig } from './lighting3d.js';

function toWorld(px, py, pz = 0) {
  return new THREE.Vector3(
    (px - TABLE_WIDTH * 0.5) * WORLD_SCALE,
    pz * WORLD_SCALE,
    (py - TABLE_HEIGHT * 0.5) * WORLD_SCALE
  );
}

function buildExtrudedFlipperGeo(def) {
  const L = def.length * WORLD_SCALE;
  const r0 = def.baseRadius * WORLD_SCALE * 1.1;
  const r1 = def.tipRadius * WORLD_SCALE * 1.14;
  const shape = new THREE.Shape();
  shape.absarc(0, 0, r0, Math.PI * 0.5, Math.PI * 1.5, false);
  shape.absarc(L, 0, r1, -Math.PI * 0.5, Math.PI * 0.5, false);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.36,
    bevelEnabled: true,
    bevelThickness: 0.055,
    bevelSize: 0.045,
    bevelSegments: 2,
  });
  geo.rotateX(-Math.PI * 0.5);
  return geo;
}

function buildRampRibbonGeometry(splinePts, halfWidth) {
  const positions = [];
  const uvs = [];
  const indices = [];
  const n = splinePts.length;
  for (let i = 0; i < n; i += 1) {
    const cur = splinePts[i];
    const prev = splinePts[Math.max(0, i - 1)];
    const next = splinePts[Math.min(n - 1, i + 1)];
    const tx = next.x - prev.x;
    const ty = next.y - prev.y;
    const len = Math.hypot(tx, ty) || 1;
    const nx = (-ty / len) * halfWidth;
    const ny = (tx / len) * halfWidth;
    const a = toWorld(cur.x + nx, cur.y + ny, cur.z);
    const b = toWorld(cur.x - nx, cur.y - ny, cur.z);
    positions.push(a.x, a.y, a.z, b.x, b.y, b.z);
    const v = i / (n - 1);
    uvs.push(0, v, 1, v);
    if (i < n - 1) {
      const base = i * 2;
      indices.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export function createScene3D(webglCanvas, geometry) {
  const renderer = new THREE.WebGLRenderer({
    canvas: webglCanvas,
    antialias: true,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: true,
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(LOGICAL_WIDTH, LOGICAL_HEIGHT, false);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;

  const scene = new THREE.Scene();
  const envMap = createStudioEnvMap(renderer);
  scene.environment = envMap;

  const camera = new THREE.PerspectiveCamera(CAMERA_PRESETS[0].fov, LOGICAL_WIDTH / LOGICAL_HEIGHT, 0.2, 160);
  camera.position.set(...CAMERA_PRESETS[0].pos);
  camera.lookAt(...CAMERA_PRESETS[0].lookAt);

  const playfieldGroup = new THREE.Group();
  playfieldGroup.rotation.x = 0.095;
  scene.add(playfieldGroup);

  const lightingRig = createLightingRig(scene, playfieldGroup, toWorld, geometry);

  // Shared Commercial-Grade PBR Materials
  const woodTex = createWoodTexture();
  const woodMat = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.36, metalness: 0.16 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xeab950, roughness: 0.20, metalness: 0.90 });
  const darkMetalMat = new THREE.MeshStandardMaterial({ color: 0x182032, roughness: 0.30, metalness: 0.78 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xf6faff, roughness: 0.05, metalness: 0.96, envMapIntensity: 1.65 });
  const railNeonMat = new THREE.MeshStandardMaterial({ color: 0x26e8b8, emissive: 0x26e8b8, emissiveIntensity: 1.85, roughness: 0.18 });

  // 1. Glossy Lacquered Midnight-Navy Playfield Deck
  const playfieldW = TABLE_WIDTH * WORLD_SCALE;
  const playfieldH = TABLE_HEIGHT * WORLD_SCALE;
  const playfieldTex = createPlayfieldTexture();
  const deckMesh = new THREE.Mesh(
    new THREE.BoxGeometry(playfieldW, 0.40, playfieldH),
    new THREE.MeshPhysicalMaterial({
      map: playfieldTex,
      roughness: 0.17,
      metalness: 0.10,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
    })
  );
  deckMesh.position.y = -0.20;
  deckMesh.receiveShadow = true;
  playfieldGroup.add(deckMesh);

  // 2. Beveled Wooden Cabinet Sides, Brushed-Brass Side Rails, Lockdown Bar & Chrome Legs
  const sideH = 2.45;
  const sideThick = 0.78;
  const leftCabinetWall = new THREE.Mesh(new THREE.BoxGeometry(sideThick, sideH, playfieldH + 1.4), woodMat);
  leftCabinetWall.position.set(-playfieldW * 0.5 - sideThick * 0.5, 0.35, 0);
  leftCabinetWall.castShadow = true;
  leftCabinetWall.receiveShadow = true;
  playfieldGroup.add(leftCabinetWall);

  const rightCabinetWall = leftCabinetWall.clone();
  rightCabinetWall.position.x = playfieldW * 0.5 + sideThick * 0.5;
  playfieldGroup.add(rightCabinetWall);

  for (const s of [-1, 1]) {
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.16, playfieldH + 1.5), brassMat);
    cap.position.set(s * (playfieldW * 0.5 + sideThick * 0.5), 1.62, 0);
    playfieldGroup.add(cap);

    const neon = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.14, playfieldH - 0.8), railNeonMat);
    neon.position.set(s * (playfieldW * 0.5 - 0.04), 0.74, 0);
    playfieldGroup.add(neon);
  }

  // 4 Sleek Brushed-Chrome Pinball Cabinet Legs bolted at corners
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.42, 4.6, 0.42), chromeMat);
    leg.position.set(sx * (playfieldW * 0.5 + 0.56), -2.4, sz * (playfieldH * 0.5 - 0.8));
    playfieldGroup.add(leg);
  });

  const lockdownBar = new THREE.Mesh(new THREE.BoxGeometry(playfieldW + sideThick * 2 + 0.18, 0.55, 1.05), darkMetalMat);
  lockdownBar.position.set(0, 1.38, playfieldH * 0.5 + 0.5);
  playfieldGroup.add(lockdownBar);

  const lockdownTrim = new THREE.Mesh(new THREE.BoxGeometry(playfieldW + sideThick * 2 + 0.22, 0.12, 0.32), brassMat);
  lockdownTrim.position.set(0, 1.66, playfieldH * 0.5 + 0.25);
  playfieldGroup.add(lockdownTrim);

  // 3. Towering Physical 3D Backbox + Illuminated Backglass + Live 3D DMD
  const backboxGroup = new THREE.Group();
  backboxGroup.position.set(0, 4.55, -playfieldH * 0.5 - 1.15);
  backboxGroup.rotation.x = -0.095;
  playfieldGroup.add(backboxGroup);

  const bbW = playfieldW + 2.1;
  const bbH = 8.4;
  const backboxBody = new THREE.Mesh(new THREE.BoxGeometry(bbW, bbH, 2.0), woodMat);
  backboxBody.castShadow = true;
  backboxGroup.add(backboxBody);

  const corniceTop = new THREE.Mesh(new THREE.BoxGeometry(bbW + 0.45, 0.34, 2.25), brassMat);
  corniceTop.position.set(0, bbH * 0.5 + 0.14, 0);
  backboxGroup.add(corniceTop);

  const backglassTex = createBackglassTexture();
  const backglassMat = new THREE.MeshStandardMaterial({
    map: backglassTex,
    emissiveMap: backglassTex,
    emissive: new THREE.Color(0xffe8bc),
    emissiveIntensity: 0.94,
    roughness: 0.16,
  });
  const backglassMesh = new THREE.Mesh(new THREE.PlaneGeometry(bbW - 0.85, 5.05), backglassMat);
  backglassMesh.position.set(0, 1.32, 1.04);
  backboxGroup.add(backglassMesh);

  const speakerStrip = new THREE.Mesh(new THREE.BoxGeometry(bbW - 0.45, 2.45, 0.2), darkMetalMat);
  speakerStrip.position.set(0, -2.65, 0.98);
  backboxGroup.add(speakerStrip);

  const liveDmd = createLiveDmdTexture();
  const dmdScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(8.5, 2.18),
    new THREE.MeshBasicMaterial({ map: liveDmd.texture })
  );
  dmdScreen.position.set(0, -2.65, 1.12);
  backboxGroup.add(dmdScreen);

  for (const side of [-1, 1]) {
    const spkRing = new THREE.Mesh(new THREE.TorusGeometry(0.84, 0.08, 12, 28), brassMat);
    spkRing.position.set(side * 5.8, -2.65, 1.11);
    backboxGroup.add(spkRing);
    const spkCone = new THREE.Mesh(new THREE.CircleGeometry(0.8, 24), new THREE.MeshStandardMaterial({ color: 0x0a0e18, roughness: 0.7 }));
    spkCone.position.set(side * 5.8, -2.65, 1.09);
    backboxGroup.add(spkCone);
  }

  // 4. Extruded 3D Playfield Walls, Posts, Hinged Brass One-Way Gate & Art-Deco Slingshots
  for (const w of geometry.walls) {
    const a = toWorld(w.ax, w.ay, 0);
    const b = toWorld(w.bx, w.by, 0);
    const len = a.distanceTo(b);
    if (len < 0.01) continue;
    const isGuide = w.tag === 'inlane' || w.tag === 'orbit_wall' || w.tag === 'rollover_fin';
    const wallH = isGuide ? 0.42 : 0.62;
    const wallT = isGuide ? 0.11 : 0.16;
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(len, wallH, wallT), isGuide ? chromeMat : brassMat);
    mesh.position.set((a.x + b.x) * 0.5, wallH * 0.5, (a.z + b.z) * 0.5);
    mesh.rotation.y = -Math.atan2(b.z - a.z, b.x - a.x);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    playfieldGroup.add(mesh);
  }

  for (const gate of geometry.oneWayGates) {
    const a = toWorld(gate.ax, gate.ay, 20);
    const b = toWorld(gate.bx, gate.by, 20);
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, a.distanceTo(b), 10), brassMat);
    bar.position.set((a.x + b.x) * 0.5, 0.52, (a.z + b.z) * 0.5);
    bar.rotation.z = Math.PI * 0.5;
    bar.rotation.y = -Math.atan2(b.z - a.z, b.x - a.x);
    playfieldGroup.add(bar);
  }

  const postGeo = new THREE.CylinderGeometry(0.16, 0.18, 0.50, 14);
  for (const p of geometry.posts) {
    const pos = toWorld(p.x, p.y, 0);
    const mesh = new THREE.Mesh(postGeo, chromeMat);
    mesh.position.set(pos.x, 0.25, pos.z);
    mesh.castShadow = true;
    playfieldGroup.add(mesh);
  }

  // Illustrated Art-Deco 3D Slingshots with bright glowing rubber kicker edge bars!
  const slingTex = createSlingshotTexture();
  const slingVisuals = geometry.slingshots.map((sl) => {
    const p0 = toWorld(sl.points[0].x, sl.points[0].y, 0);
    const p1 = toWorld(sl.points[1].x, sl.points[1].y, 0);
    const p2 = toWorld(sl.points[2].x, sl.points[2].y, 0);
    const shape = new THREE.Shape();
    shape.moveTo(p0.x, -p0.z);
    shape.lineTo(p1.x, -p1.z);
    shape.lineTo(p2.x, -p2.z);
    shape.closePath();
    const sGeo = new THREE.ExtrudeGeometry(shape, { depth: 0.42, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.04, bevelSegments: 2 });
    sGeo.rotateX(-Math.PI * 0.5);
    const sMat = new THREE.MeshPhysicalMaterial({ map: slingTex, emissive: 0xff9e2c, emissiveIntensity: 0.18, roughness: 0.2, clearcoat: 0.9 });
    const sMesh = new THREE.Mesh(sGeo, sMat);
    sMesh.position.y = 0.06;
    sMesh.castShadow = true;
    playfieldGroup.add(sMesh);

    // Bright rubber kicker band along the active hypotenuse
    const bandLen = p0.distanceTo(p1);
    const bandMat = new THREE.MeshStandardMaterial({ color: 0xffd268, emissive: 0xff9e2c, emissiveIntensity: 0.95, roughness: 0.35 });
    const band = new THREE.Mesh(new THREE.BoxGeometry(bandLen, 0.24, 0.12), bandMat);
    band.position.set((p0.x + p1.x) * 0.5, 0.28, (p0.z + p1.z) * 0.5);
    band.rotation.y = -Math.atan2(p1.z - p0.z, p1.x - p0.x);
    playfieldGroup.add(band);

    return { sMat, bandMat };
  });

  // 5. Three Saturated Jewel-Toned 3D Pop Bumpers (Crimson Ruby, Molten Gold, Electric Cyan)
  const bumperEntries = geometry.bumpers.map((b, i) => {
    const grp = new THREE.Group();
    const pos = toWorld(b.x, b.y, 0);
    grp.position.set(pos.x, 0, pos.z);
    const r = b.r * WORLD_SCALE;
    const initHex = LIGHTING_MODES.classic.bumperColors[i];

    // Glowing floor light halo disc beneath bumper skirt
    const floorHaloMat = new THREE.MeshBasicMaterial({
      color: initHex,
      transparent: true,
      opacity: 0.36,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const floorHalo = new THREE.Mesh(new THREE.CircleGeometry(r * 1.75, 28), floorHaloMat);
    floorHalo.rotation.x = -Math.PI * 0.5;
    floorHalo.position.y = 0.02;
    grp.add(floorHalo);

    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.04, r * 1.14, 0.16, 24), chromeMat);
    skirt.position.y = 0.08;
    grp.add(skirt);

    const glowMat = new THREE.MeshStandardMaterial({
      color: initHex,
      emissive: initHex,
      emissiveIntensity: 1.05,
      roughness: 0.22,
    });
    const ringBody = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.85, r * 0.92, 0.42, 24), glowMat);
    ringBody.position.y = 0.36;
    ringBody.castShadow = true;
    grp.add(ringBody);

    // Rich saturated jewel acrylic cap (low envMap glare so crimson/amber/cyan & digits stay razor-crisp!)
    const capTex = createBumperCapTexture(b.label, initHex);
    const capSideMat = new THREE.MeshStandardMaterial({
      color: initHex,
      emissive: initHex,
      emissiveIntensity: 0.35,
      roughness: 0.28,
      metalness: 0.1,
      envMapIntensity: 0.25,
    });
    const capTopMat = new THREE.MeshStandardMaterial({
      map: capTex,
      emissive: initHex,
      emissiveIntensity: 0.14,
      roughness: 0.36,
      metalness: 0.04,
      envMapIntensity: 0.18,
    });
    const cap = new THREE.Mesh(
      new THREE.CylinderGeometry(r * 0.96, r * 0.92, 0.22, 28),
      [capSideMat, capTopMat, capSideMat]
    );
    cap.position.y = 0.66;
    cap.castShadow = true;
    grp.add(cap);

    const collar = new THREE.Mesh(new THREE.TorusGeometry(r * 0.96, 0.058, 10, 28), brassMat);
    collar.rotation.x = Math.PI * 0.5;
    collar.position.y = 0.68;
    grp.add(collar);

    playfieldGroup.add(grp);
    return { grp, glowMat, capMat: capTopMat, capSideMat, floorHaloMat };
  });

  // 6. Two Raised 3D Gleaming Crystal-Glass & Chrome Wireform Sky-Ramps
  const rampVisuals = geometry.ramps.map((ramp, rIdx) => {
    const colHex = rIdx === 0 ? LIGHTING_MODES.classic.rampLeft : LIGHTING_MODES.classic.rampRight;
    const bedMat = new THREE.MeshPhysicalMaterial({
      color: colHex,
      emissive: colHex,
      emissiveIntensity: 0.28,
      roughness: 0.06,
      metalness: 0.12,
      transparent: true,
      opacity: 0.28,
      side: THREE.DoubleSide,
    });
    const bedMesh = new THREE.Mesh(buildRampRibbonGeometry(ramp.spline, 15.2), bedMat);
    bedMesh.castShadow = true;
    playfieldGroup.add(bedMesh);

    const leftPts = [];
    const rightPts = [];
    const leftLedPts = [];
    const rightLedPts = [];
    for (let i = 0; i < ramp.spline.length; i += 1) {
      const cur = ramp.spline[i];
      const prev = ramp.spline[Math.max(0, i - 1)];
      const next = ramp.spline[Math.min(ramp.spline.length - 1, i + 1)];
      const tx = next.x - prev.x;
      const ty = next.y - prev.y;
      const len = Math.hypot(tx, ty) || 1;
      const nx = (-ty / len) * 15.5;
      const ny = (tx / len) * 15.5;
      leftPts.push(toWorld(cur.x + nx, cur.y + ny, cur.z + 10));
      rightPts.push(toWorld(cur.x - nx, cur.y - ny, cur.z + 10));
      leftLedPts.push(toWorld(cur.x + nx, cur.y + ny, cur.z + 3));
      rightLedPts.push(toWorld(cur.x - nx, cur.y - ny, cur.z + 3));
    }

    // Top mirror-chrome tubular wireform rails + glowing lower neon LED edge strips!
    const ledStripMat = new THREE.MeshBasicMaterial({ color: colHex });
    for (const pts of [leftPts, rightPts]) {
      const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 52, 0.072, 8, false), chromeMat);
      tube.castShadow = true;
      playfieldGroup.add(tube);
    }
    for (const pts of [leftLedPts, rightLedPts]) {
      const strip = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 48, 0.042, 6, false), ledStripMat);
      playfieldGroup.add(strip);
    }

    [10, 24, 38, 52].forEach((si) => {
      if (si >= ramp.spline.length) return;
      const pt = ramp.spline[si];
      if (pt.z < 10) return;
      const top = toWorld(pt.x, pt.y, pt.z);
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, top.y, 10), brassMat);
      post.position.set(top.x, top.y * 0.5, top.z);
      post.castShadow = true;
      playfieldGroup.add(post);
    });

    const mA = leftPts[1];
    const mB = rightPts[1];
    const gateTop = new THREE.Mesh(new THREE.BoxGeometry(mA.distanceTo(mB) + 0.14, 0.16, 0.14), brassMat);
    gateTop.position.set((mA.x + mB.x) * 0.5, 0.92, (mA.z + mB.z) * 0.5);
    gateTop.rotation.y = -Math.atan2(mB.z - mA.z, mB.x - mA.x);
    playfieldGroup.add(gateTop);

    return { bedMat, ledStripMat };
  });

  // 7. 3D Drop & Standup Target Banks
  const dropMeshes = geometry.dropTargets.map((dt) => {
    const a = toWorld(dt.ax, dt.ay, 0);
    const b = toWorld(dt.bx, dt.by, 0);
    const mat = new THREE.MeshStandardMaterial({ color: 0xff6d24, emissive: 0xff4c12, emissiveIntensity: 0.72, roughness: 0.22 });
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(a.distanceTo(b), 0.58, 0.24), mat);
    mesh.position.set((a.x + b.x) * 0.5, 0.29, (a.z + b.z) * 0.5);
    mesh.rotation.y = -Math.atan2(b.z - a.z, b.x - a.x);
    mesh.castShadow = true;
    playfieldGroup.add(mesh);
    return { mesh, mat };
  });

  const standupMeshes = geometry.standupTargets.map((st) => {
    const a = toWorld(st.ax, st.ay, 0);
    const b = toWorld(st.bx, st.by, 0);
    const mat = new THREE.MeshStandardMaterial({ color: 0x22e8c0, emissive: 0x16d8b0, emissiveIntensity: 0.78, roughness: 0.22 });
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(a.distanceTo(b), 0.56, 0.24), mat);
    mesh.position.set((a.x + b.x) * 0.5, 0.28, (a.z + b.z) * 0.5);
    mesh.rotation.y = -Math.atan2(b.z - a.z, b.x - a.x);
    mesh.castShadow = true;
    playfieldGroup.add(mesh);
    return { mesh, mat };
  });

  // 8. 3D Rotating Brass Spinner & Reactor Vault Core
  const spPos = toWorld(geometry.spinner.x, geometry.spinner.y, 18);
  const spinnerPlate = new THREE.Mesh(new THREE.BoxGeometry(geometry.spinner.width * WORLD_SCALE * 0.88, 0.44, 0.05), brassMat);
  spinnerPlate.position.copy(spPos);
  playfieldGroup.add(spinnerPlate);

  const lvPos = toWorld(geometry.lockVault.x, geometry.lockVault.y, 2);
  const vaultRing = new THREE.Mesh(new THREE.TorusGeometry(geometry.lockVault.r * WORLD_SCALE * 1.05, 0.09, 12, 28), chromeMat);
  vaultRing.rotation.x = Math.PI * 0.5;
  vaultRing.position.set(lvPos.x, 0.08, lvPos.z);
  playfieldGroup.add(vaultRing);

  const vaultCoreMat = new THREE.MeshStandardMaterial({ color: 0x2cf2ff, emissive: 0x2cf2ff, emissiveIntensity: 2.0 });
  const vaultCore = new THREE.Mesh(new THREE.TorusGeometry(geometry.lockVault.r * WORLD_SCALE * 0.62, 0.06, 10, 24), vaultCoreMat);
  vaultCore.rotation.x = Math.PI * 0.5;
  vaultCore.position.set(lvPos.x, 0.14, lvPos.z);
  playfieldGroup.add(vaultCore);

  // 9. 3D Beveled Mechanical Flippers + Additive Kinetic Motion-Arc Fan
  const flipperPivots = geometry.flippers.map((def) => {
    const pivot = new THREE.Group();
    const pos = toWorld(def.pivotX, def.pivotY, 0);
    pivot.position.set(pos.x, 0.06, pos.z);

    const outerMesh = new THREE.Mesh(
      buildExtrudedFlipperGeo(def),
      new THREE.MeshStandardMaterial({ color: 0xe22e24, roughness: 0.30, metalness: 0.14 })
    );
    outerMesh.castShadow = true;
    pivot.add(outerMesh);

    const innerMesh = new THREE.Mesh(
      buildExtrudedFlipperGeo(def),
      new THREE.MeshPhysicalMaterial({ color: 0xfdf8ec, roughness: 0.12, metalness: 0.14, clearcoat: 0.95 })
    );
    innerMesh.scale.set(0.95, 1.08, 0.72);
    innerMesh.position.y = 0.03;
    pivot.add(innerMesh);

    const capBolt = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.46, 14), brassMat);
    capBolt.position.y = 0.23;
    pivot.add(capBolt);

    const fanMat = new THREE.MeshBasicMaterial({
      color: 0xffe488,
      transparent: true,
      opacity: 0.0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const fanGeo = new THREE.CircleGeometry(def.length * WORLD_SCALE, 16, def.side < 0 ? 0 : -0.95, 0.95);
    fanGeo.rotateX(-Math.PI * 0.5);
    const fanMesh = new THREE.Mesh(fanGeo, fanMat);
    fanMesh.position.y = 0.20;
    pivot.add(fanMesh);

    playfieldGroup.add(pivot);
    return { pivot, fanMat };
  });

  // 10. 3D Helical Coiled Spring Plunger
  const plungerGroup = new THREE.Group();
  const plBase = toWorld(geometry.plunger.laneX, 886, 12);
  plungerGroup.position.set(plBase.x, plBase.y, plBase.z);
  playfieldGroup.add(plungerGroup);

  const springPts = [];
  for (let i = 0; i <= 56; i += 1) {
    const f = i / 56;
    const ang = f * Math.PI * 14;
    springPts.push(new THREE.Vector3(Math.cos(ang) * 0.16, Math.sin(ang) * 0.16, -f * 1.68));
  }
  const springCoil = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(springPts), 64, 0.036, 6, false), chromeMat);
  plungerGroup.add(springCoil);

  const plungerRod = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 2.35, 12), chromeMat);
  plungerRod.rotation.x = Math.PI * 0.5;
  plungerRod.position.z = -0.68;
  plungerGroup.add(plungerRod);

  const plungerTip = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.22, 16), new THREE.MeshStandardMaterial({ color: 0xe22e24, roughness: 0.35 }));
  plungerTip.rotation.x = Math.PI * 0.5;
  plungerTip.position.z = -1.78;
  plungerGroup.add(plungerTip);

  const plungerKnob = new THREE.Mesh(new THREE.SphereGeometry(0.26, 16, 16), brassMat);
  plungerKnob.position.z = 0.52;
  plungerGroup.add(plungerKnob);

  // 11. Additive Glowing Halo Rings over the Baked Labeled Inserts (preserves crisp text!)
  function makeInsertHalo(x, y, rad, hexCol) {
    const p = toWorld(x, y, 1.5);
    const mat = new THREE.MeshBasicMaterial({
      color: hexCol,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(new THREE.RingGeometry(rad * WORLD_SCALE * 0.85, rad * WORLD_SCALE * 1.45, 24), mat);
    mesh.rotation.x = -Math.PI * 0.5;
    mesh.position.set(p.x, 0.028, p.z);
    playfieldGroup.add(mesh);
    return mat;
  }
  const rolloverHalos = geometry.rollovers.map((ro) => makeInsertHalo(ro.x, ro.y, 16, 0xffd24c));
  const lockHalos = [0, 1, 2].map((i) => makeInsertHalo(PLAYFIELD_CENTER_X + (i - 1) * 44, 452, 15, 0x2cf2ff));
  const multHalos = MULTIPLIER_STEPS.slice(1).map((v, i) => {
    const frac = i / 4 - 0.5;
    return makeInsertHalo(PLAYFIELD_CENTER_X + frac * 176, 628 + Math.abs(frac) * 32, 14, 0xffcc44);
  });
  const ballSaveHalo = makeInsertHalo(geometry.ballSaveInsert.x, geometry.ballSaveInsert.y, 20, 0xff3b30);

  // 12. Liquid-Chrome 3D Steel Pinballs (+12% visual scale!) + Luminous Additive Comet Trails
  const visualBallR = BALL_RADIUS * WORLD_SCALE * 1.24;
  const ballGeo = new THREE.SphereGeometry(visualBallR, 30, 30);
  const ballMat = new THREE.MeshPhysicalMaterial({
    color: 0xf4f8ff,
    metalness: 0.94,
    roughness: 0.05,
    clearcoat: 1.0,
    envMapIntensity: 1.55,
  });
  const ballPool = Array.from({ length: 4 }, () => {
    const mesh = new THREE.Mesh(ballGeo, ballMat);
    mesh.castShadow = true;
    mesh.visible = false;
    playfieldGroup.add(mesh);

    // Additive under-ball floor glow ring so balls pop instantaneously even at 256x160!
    const rimMat = new THREE.MeshBasicMaterial({
      color: 0xffe488,
      transparent: true,
      opacity: 0.58,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const rimMesh = new THREE.Mesh(new THREE.CircleGeometry(visualBallR * 1.75, 20), rimMat);
    rimMesh.rotation.x = -Math.PI * 0.5;
    rimMesh.visible = false;
    playfieldGroup.add(rimMesh);

    const trailDots = Array.from({ length: 16 }, (__, idx) => {
      const f = 1 - idx / 16;
      const tMat = new THREE.MeshBasicMaterial({
        color: 0xffe066,
        transparent: true,
        opacity: f * f * 0.82,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const tMesh = new THREE.Mesh(new THREE.SphereGeometry(visualBallR * (0.28 + 0.72 * f), 10, 10), tMat);
      tMesh.visible = false;
      playfieldGroup.add(tMesh);
      return { mesh: tMesh, mat: tMat };
    });
    return { mesh, rimMesh, rimMat, trailDots };
  });

  // 13. 3D Expanding Neon Shockwave Rings (normal alpha-blended so zero white blowout!) & Sparks
  const ringPool = Array.from({ length: 8 }, () => {
    const mat = new THREE.MeshBasicMaterial({
      color: 0xffe066,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(new THREE.RingGeometry(0.80, 1.0, 32), mat);
    mesh.rotation.x = -Math.PI * 0.5;
    mesh.visible = false;
    playfieldGroup.add(mesh);
    return { mesh, mat };
  });

  const sparkGeo = new THREE.SphereGeometry(0.12, 6, 6);
  const sparkPool = Array.from({ length: 64 }, () => {
    const mat = new THREE.MeshBasicMaterial({ color: 0xffe066, transparent: true, opacity: 1, blending: THREE.AdditiveBlending });
    const mesh = new THREE.Mesh(sparkGeo, mat);
    mesh.visible = false;
    playfieldGroup.add(mesh);
    return { mesh, mat };
  });

  // 14. Seamless Radial-Fade Obsidian Floor (zero hard horizon line!) + Distant Star Bokeh
  const floorAlpha = createFloorAlphaTexture();
  const floorMesh = new THREE.Mesh(
    new THREE.CircleGeometry(34, 48),
    new THREE.MeshStandardMaterial({
      color: 0x050811,
      roughness: 0.88,
      metalness: 0.0,
      envMapIntensity: 0.05,
      alphaMap: floorAlpha,
      transparent: true,
      depthWrite: false,
    })
  );
  floorMesh.rotation.x = -Math.PI * 0.5;
  floorMesh.position.y = -4.2;
  floorMesh.receiveShadow = true;
  scene.add(floorMesh);

  const starCount = 280;
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i += 1) {
    const ang = (i * 137.5 * Math.PI) / 180;
    const rad = 24 + (i % 21) * 1.4;
    starPos[i * 3] = Math.cos(ang) * rad;
    starPos[i * 3 + 1] = 2 + (i % 23) * 1.2;
    starPos[i * 3 + 2] = -24 - (i % 17) * 1.5;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  scene.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xd0e6ff, size: 0.22, transparent: true, opacity: 0.65 })));

  const camPos = new THREE.Vector3(...CAMERA_PRESETS[0].pos);
  const camLook = new THREE.Vector3(...CAMERA_PRESETS[0].lookAt);
  const targetPos = new THREE.Vector3();
  const targetLook = new THREE.Vector3();

  function render(state, dt, instant = false) {
    const mode = LIGHTING_MODES[state.lightingMode] ?? LIGHTING_MODES.classic;
    lightingRig.update(state, dt, instant);
    liveDmd.update(state);

    railNeonMat.color.setHex(mode.railGlow);
    railNeonMat.emissive.setHex(mode.railGlow);
    backglassMat.emissive.setHex(
      state.lightingMode === 'multiball' ? 0xb8eeff : state.lightingMode === 'overdrive' ? 0xffb878 : 0xffe8bc
    );

    rampVisuals.forEach((rv, i) => {
      const hex = i === 0 ? mode.rampLeft : mode.rampRight;
      rv.bedMat.color.setHex(hex);
      rv.bedMat.emissive.setHex(hex);
      rv.bedMat.emissiveIntensity = 0.28 + state.rampFlashes[i] * 1.25;
      rv.ledStripMat.color.setHex(hex);
    });

    bumperEntries.forEach((be, i) => {
      const fl = state.bumperFlashes[i];
      const hex = mode.bumperColors[i % mode.bumperColors.length];
      be.glowMat.color.setHex(hex);
      be.glowMat.emissive.setHex(hex);
      be.glowMat.emissiveIntensity = 0.85 + fl * 1.45;
      be.capSideMat.color.setHex(hex);
      be.capSideMat.emissive.setHex(hex);
      be.capMat.emissive.setHex(hex);
      be.capMat.emissiveIntensity = 0.10 + fl * 0.18;
      be.floorHaloMat.color.setHex(hex);
      be.floorHaloMat.opacity = 0.24 + fl * 0.16;
      const sc = 1 + fl * 0.12;
      be.grp.scale.set(sc, 1 + fl * 0.15, sc);
    });

    slingVisuals.forEach((sv, i) => {
      sv.sMat.emissive.setHex(mode.accentColor);
      sv.sMat.emissiveIntensity = 0.16 + state.slingFlashes[i] * 1.1;
      sv.bandMat.emissive.setHex(mode.accentColor);
      sv.bandMat.emissiveIntensity = 0.95 + state.slingFlashes[i] * 2.0;
    });

    dropMeshes.forEach((dm, i) => {
      dm.mesh.position.y = state.dropTargetsDown[i] ? -0.22 : 0.29;
      dm.mat.emissiveIntensity = state.dropTargetsDown[i] ? 0.1 : 0.85;
    });
    standupMeshes.forEach((sm, i) => {
      sm.mat.emissiveIntensity = state.standupLit[i] ? 2.2 : 0.7;
    });

    spinnerPlate.rotation.x = state.spinner.angle;
    vaultCore.rotation.z = state.time * 4.2;
    vaultCoreMat.color.setHex(state.lightingMode === 'multiball' ? 0xff4ad8 : 0x2cf2ff);
    vaultCoreMat.emissive.setHex(state.lightingMode === 'multiball' ? 0xff4ad8 : 0x2cf2ff);

    for (let i = 0; i < geometry.flippers.length; i += 1) {
      const fl = state.flippers[i];
      flipperPivots[i].pivot.rotation.y = -fl.angle;
      flipperPivots[i].fanMat.opacity = fl.pressed || Math.abs(fl.omega) > 5 ? 0.42 : 0.0;
    }

    const pull = state.plunger.pull;
    springCoil.scale.z = Math.max(0.32, 1 - pull * 0.64);
    const shiftZ = pull * geometry.plunger.maxPull * WORLD_SCALE;
    plungerRod.position.z = -0.68 + shiftZ;
    plungerTip.position.z = -1.78 + shiftZ;
    plungerKnob.position.z = 0.52 + shiftZ;

    rolloverHalos.forEach((m, i) => { m.opacity = state.rolloverLit[i] ? 0.88 : 0.0; });
    lockHalos.forEach((m, i) => {
      const lit = state.rules.multiballActive || state.rules.lockedBalls > i;
      m.color.setHex(state.rules.multiballActive ? 0xff4ad8 : 0x2cf2ff);
      m.opacity = lit ? 0.90 : 0.0;
    });
    const curMult = getMultiplier(state.rules);
    multHalos.forEach((m, i) => { m.opacity = curMult >= MULTIPLIER_STEPS[i + 1] ? 0.85 : 0.0; });
    const saveLit = state.ballSaveTimer > 0 && !state.tilted && (state.ballSaveTimer > 3.5 || Math.sin(state.time * 18) > 0);
    ballSaveHalo.opacity = saveLit ? 0.92 : 0.0;

    // Update Liquid-Chrome 3D Pinballs + Luminous Additive Comet Trails
    const activeBalls = state.balls.filter((b) => b.active);
    for (let i = 0; i < ballPool.length; i += 1) {
      const slot = ballPool[i];
      if (i < activeBalls.length) {
        const b = activeBalls[i];
        const bp = toWorld(b.x, b.y, b.z + BALL_RADIUS * 1.22);
        slot.mesh.position.copy(bp);
        slot.mesh.visible = true;

        const trailHex = b.z > 8 ? mode.rampLeft : state.lightingMode === 'multiball' ? (i % 2 === 0 ? 0x00f4ff : 0xff42d4) : mode.accentColor;
        slot.rimMesh.position.set(bp.x, Math.max(0.04, bp.y - visualBallR * 0.95), bp.z);
        slot.rimMat.color.setHex(trailHex);
        slot.rimMesh.visible = true;

        for (let t = 0; t < slot.trailDots.length; t += 1) {
          const td = slot.trailDots[t];
          if (t + 1 < b.trail.length) {
            const tp = toWorld(b.trail[t + 1].x, b.trail[t + 1].y, b.trail[t + 1].z + BALL_RADIUS * 1.15);
            td.mesh.position.copy(tp);
            td.mat.color.setHex(trailHex);
            td.mesh.visible = true;
          } else {
            td.mesh.visible = false;
          }
        }
      } else {
        slot.mesh.visible = false;
        slot.rimMesh.visible = false;
        slot.trailDots.forEach((td) => { td.mesh.visible = false; });
      }
    }

    const rings = state.effects.rings;
    for (let i = 0; i < ringPool.length; i += 1) {
      const rp = ringPool[i];
      if (i < rings.length) {
        const r = rings[i];
        const f = r.age / r.duration;
        const rad = (r.startR + (r.endR - r.startR) * (1 - Math.pow(1 - f, 2))) * WORLD_SCALE;
        const pos = toWorld(r.x, r.y, r.z);
        rp.mesh.position.set(pos.x, pos.y + 0.08, pos.z);
        rp.mesh.scale.set(rad, rad, 1);
        rp.mat.color.setHex(r.color);
        rp.mat.opacity = (1 - f) * 0.46;
        rp.mesh.visible = true;
      } else {
        rp.mesh.visible = false;
      }
    }

    const sparks = state.effects.sparks;
    for (let i = 0; i < sparkPool.length; i += 1) {
      const sp = sparkPool[i];
      if (i < sparks.length) {
        const s = sparks[i];
        const f = s.age / s.life;
        const pos = toWorld(s.x, s.y, s.z);
        sp.mesh.position.copy(pos);
        sp.mesh.scale.setScalar(1.3 - f * 0.85);
        sp.mat.color.setHex(s.color);
        sp.mat.opacity = 1 - f;
        sp.mesh.visible = true;
      } else {
        sp.mesh.visible = false;
      }
    }

    const preset = CAMERA_PRESETS[state.cameraIndex] ?? CAMERA_PRESETS[0];
    targetPos.set(preset.pos[0] + state.cameraShake.x, preset.pos[1] + state.cameraShake.y, preset.pos[2]);
    targetLook.set(...preset.lookAt);
    const camLerp = instant ? 1 : Math.min(1, dt * 6.5);
    camPos.lerp(targetPos, camLerp);
    camLook.lerp(targetLook, camLerp);
    camera.fov += (preset.fov - camera.fov) * camLerp;
    camera.updateProjectionMatrix();
    camera.position.copy(camPos);
    camera.lookAt(camLook);

    renderer.render(scene, camera);
  }

  function resize(cssW, cssH) {
    renderer.setSize(Math.max(1, cssW), Math.max(1, cssH), false);
    camera.aspect = Math.max(1, cssW) / Math.max(1, cssH);
    camera.updateProjectionMatrix();
  }

  return { render, resize };
}
