// True 3D WebGL2 Cathedral Pinball Renderer (Three.js — V5 Solar Titan Edition):
// 1) 100% Authored Custom WebGL2 2-Pass HDR Bloom pipeline over THREE.WebGLRenderTarget;
// 2) Elevated Upper Glass Gantry Deck hosting Working 3rd Upper Brass-Inlaid Mini-Flipper;
// 3) Sculpted Pop-Up 3D Boss ("THE SOLAR TITAN") + 5 Orbiting Destructible Hex Shield Plates + 3D HP Bar;
// 4) Layered Liquid Molten Crucible Pour Stream w/ animated splash ripples & falling magma droplets;
// 5) Real-Time 3D Replay Trajectory Arc Ribbon + Impact Starburst for 0.4x Slow-Mo Replay!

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
  WORLD_SCALE_X,
  WORLD_SCALE_Y,
  WORLD_SCALE_Z,
} from './config.js';
import { getMultiplier } from './rules.js';
import {
  createBackglassTexture,
  createBossHpTexture,
  createBumperCapTexture,
  createCabinetFriezeTexture,
  createCoreLensTexture,
  createFloorAlphaTexture,
  createFoundryFloorTexture,
  createGantrySignTexture,
  createLiveDmdTexture,
  createMoltenSurfaceTexture,
  createPlayfieldTexture,
  createRampSignTexture,
  createSlingshotTexture,
  createStudioEnvMap,
  createWoodTexture,
} from './textures3d.js';
import { createLightingRig } from './lighting3d.js';
import { createHdrBloomPipeline } from './bloom3d.js';

function toWorld(px, py, pz = 0) {
  return new THREE.Vector3(
    (px - TABLE_WIDTH * 0.5) * WORLD_SCALE_X,
    pz * WORLD_SCALE_Y,
    (py - TABLE_HEIGHT * 0.5) * WORLD_SCALE_Z
  );
}

function buildExtrudedFlipperGeo(def) {
  const L = def.length * WORLD_SCALE_X;
  const r0 = def.baseRadius * WORLD_SCALE * 1.22;
  const r1 = def.tipRadius * WORLD_SCALE * 1.24;
  const shape = new THREE.Shape();
  shape.absarc(0, 0, r0, Math.PI * 0.5, Math.PI * 1.5, false);
  shape.absarc(L, 0, r1, -Math.PI * 0.5, Math.PI * 0.5, false);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.44,
    bevelEnabled: true,
    bevelThickness: 0.065,
    bevelSize: 0.055,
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
  renderer.toneMappingExposure = 1.18;
  const bloom = createHdrBloomPipeline(renderer, LOGICAL_WIDTH, LOGICAL_HEIGHT);

  const scene = new THREE.Scene();
  scene.environment = createStudioEnvMap(renderer);

  const camera = new THREE.PerspectiveCamera(CAMERA_PRESETS[0].fov, LOGICAL_WIDTH / LOGICAL_HEIGHT, 0.2, 180);
  camera.position.set(...CAMERA_PRESETS[0].pos);
  camera.lookAt(...CAMERA_PRESETS[0].lookAt);

  const playfieldGroup = new THREE.Group();
  playfieldGroup.rotation.x = 0.08;
  scene.add(playfieldGroup);

  const lightingRig = createLightingRig(scene, playfieldGroup, toWorld, geometry);

  // Commercial PBR Materials
  const woodMat = new THREE.MeshStandardMaterial({ map: createWoodTexture(), roughness: 0.34, metalness: 0.24 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xf4c454, roughness: 0.17, metalness: 0.93, envMapIntensity: 1.5 });
  const copperMat = new THREE.MeshStandardMaterial({ color: 0xd97334, roughness: 0.22, metalness: 0.90, envMapIntensity: 1.4 });
  const darkMetalMat = new THREE.MeshStandardMaterial({ color: 0x131a2a, roughness: 0.28, metalness: 0.86 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xf8fbff, roughness: 0.04, metalness: 0.97, envMapIntensity: 1.8 });
  const railNeonMat = new THREE.MeshStandardMaterial({ color: 0x24edd0, emissive: 0x24edd0, emissiveIntensity: 2.1, roughness: 0.16 });
  const friezeTex = createCabinetFriezeTexture();
  const friezeMat = new THREE.MeshStandardMaterial({
    map: friezeTex,
    emissiveMap: friezeTex,
    emissive: new THREE.Color(0xffbe42),
    emissiveIntensity: 0.96,
    roughness: 0.28,
    metalness: 0.55,
  });

  // 1. Pitch-Obsidian High-Contrast Lacquered Playfield Mural w/ Gilded Sunburst & Molten Grates
  const playfieldW = TABLE_WIDTH * WORLD_SCALE_X;
  const playfieldH = TABLE_HEIGHT * WORLD_SCALE_Z;
  const deckMesh = new THREE.Mesh(
    new THREE.BoxGeometry(playfieldW, 0.42, playfieldH),
    new THREE.MeshPhysicalMaterial({
      color: 0x9aaac6,
      map: createPlayfieldTexture(),
      roughness: 0.16,
      metalness: 0.14,
      clearcoat: 0.56,
      clearcoatRoughness: 0.12,
      envMapIntensity: 0.24,
    })
  );
  deckMesh.position.y = -0.21;
  deckMesh.receiveShadow = true;
  playfieldGroup.add(deckMesh);

  // 2. Sculpted Stepped Widebody Cabinet Sides + Illuminated Art-Deco Chevron Frieze + Lockdown Bar
  const sideH = 2.85;
  const sideThick = 1.04;
  for (const s of [-1, 1]) {
    const wallX = s * (playfieldW * 0.5 + sideThick * 0.5);
    const wall = new THREE.Mesh(new THREE.BoxGeometry(sideThick, sideH, playfieldH + 1.5), woodMat);
    wall.position.set(wallX, 0.45, 0);
    wall.castShadow = true;
    wall.receiveShadow = true;
    playfieldGroup.add(wall);

    const frieze = new THREE.Mesh(new THREE.PlaneGeometry(playfieldH + 0.6, 1.38), friezeMat);
    frieze.position.set(s * (playfieldW * 0.5 + sideThick + 0.02), 0.72, 0);
    frieze.rotation.y = s * Math.PI * 0.5;
    playfieldGroup.add(frieze);

    const topFriezeGeo = new THREE.PlaneGeometry(playfieldH + 0.8, 0.62);
    topFriezeGeo.rotateX(-Math.PI * 0.5);
    topFriezeGeo.rotateY(Math.PI * 0.5);
    const topFrieze = new THREE.Mesh(topFriezeGeo, friezeMat);
    topFrieze.position.set(wallX, 2.04, 0);
    playfieldGroup.add(topFrieze);

    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.20, playfieldH + 1.6), brassMat);
    cap.position.set(wallX, 1.92, 0);
    playfieldGroup.add(cap);

    const neon = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.20, playfieldH - 0.5), railNeonMat);
    neon.position.set(s * (playfieldW * 0.5 - 0.05), 0.88, 0);
    playfieldGroup.add(neon);
  }

  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.48, 4.8, 0.48), chromeMat);
    leg.position.set(sx * (playfieldW * 0.5 + 0.72), -2.5, sz * (playfieldH * 0.5 - 0.7));
    playfieldGroup.add(leg);
  });

  const lockW = playfieldW + sideThick * 2 + 0.24;
  const lockdownBar = new THREE.Mesh(new THREE.BoxGeometry(lockW, 0.64, 1.15), darkMetalMat);
  lockdownBar.position.set(0, 1.48, playfieldH * 0.5 + 0.54);
  playfieldGroup.add(lockdownBar);

  const lockdownTrim = new THREE.Mesh(new THREE.BoxGeometry(lockW + 0.06, 0.14, 0.34), brassMat);
  lockdownTrim.position.set(0, 1.82, playfieldH * 0.5 + 0.28);
  playfieldGroup.add(lockdownTrim);

  // 3. Sleek Widebody 3D Backbox + Radiant Translight + Ultra-Bright DMD + Solar Gyro Crown Topper
  const backboxGroup = new THREE.Group();
  backboxGroup.position.set(0, 3.95, -playfieldH * 0.5 - 0.95);
  backboxGroup.rotation.x = -0.08;
  playfieldGroup.add(backboxGroup);

  const bbW = playfieldW + 2.25;
  const bbH = 5.25;
  const backboxBody = new THREE.Mesh(new THREE.BoxGeometry(bbW, bbH, 1.9), woodMat);
  backboxBody.castShadow = true;
  backboxGroup.add(backboxBody);

  const corniceTop = new THREE.Mesh(new THREE.BoxGeometry(bbW + 0.5, 0.34, 2.2), brassMat);
  corniceTop.position.set(0, bbH * 0.5 + 0.14, 0);
  backboxGroup.add(corniceTop);

  const backglassTex = createBackglassTexture();
  const backglassMat = new THREE.MeshStandardMaterial({
    map: backglassTex,
    emissiveMap: backglassTex,
    emissive: new THREE.Color(0xfff0c8),
    emissiveIntensity: 1.32,
    roughness: 0.12,
  });
  const backglassMesh = new THREE.Mesh(new THREE.PlaneGeometry(bbW - 0.72, 2.92), backglassMat);
  backglassMesh.position.set(0, 0.98, 0.99);
  backboxGroup.add(backglassMesh);

  const speakerStrip = new THREE.Mesh(new THREE.BoxGeometry(bbW - 0.4, 2.02, 0.2), darkMetalMat);
  speakerStrip.position.set(0, -1.52, 0.94);
  backboxGroup.add(speakerStrip);

  const liveDmd = createLiveDmdTexture();
  const dmdScreen = new THREE.Mesh(new THREE.PlaneGeometry(10.1, 1.92), new THREE.MeshBasicMaterial({ map: liveDmd.texture }));
  dmdScreen.position.set(0, -1.52, 1.08);
  backboxGroup.add(dmdScreen);

  for (const side of [-1, 1]) {
    const spkRing = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.085, 12, 28), brassMat);
    spkRing.position.set(side * 6.8, -1.52, 1.07);
    backboxGroup.add(spkRing);
    const spkCone = new THREE.Mesh(new THREE.CircleGeometry(0.72, 24), new THREE.MeshStandardMaterial({ color: 0x070b14, roughness: 0.75 }));
    spkCone.position.set(side * 6.8, -1.52, 1.05);
    backboxGroup.add(spkCone);
  }

  // Sculpted 3D Art-Deco "SOLAR GYRO CROWN" Topper
  const topperGroup = new THREE.Group();
  topperGroup.position.set(0, bbH * 0.5 + 0.34, 0.1);
  backboxGroup.add(topperGroup);
  const topperPedestal = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.42, 1.35), darkMetalMat);
  topperPedestal.position.y = 0.21;
  topperGroup.add(topperPedestal);
  for (let i = -4; i <= 4; i += 1) {
    const ang = i * 0.24;
    const finH = 2.05 - Math.abs(i) * 0.18;
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.28, finH, 0.16), brassMat);
    fin.position.set(Math.sin(ang) * 1.45, 0.35 + Math.cos(ang) * finH * 0.48, -0.22);
    fin.rotation.z = -ang;
    topperGroup.add(fin);
  }
  const gyroOuter = new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.095, 12, 36), brassMat);
  gyroOuter.position.y = 1.28;
  topperGroup.add(gyroOuter);
  const gyroInner = new THREE.Mesh(new THREE.TorusGeometry(0.84, 0.08, 12, 32), chromeMat);
  gyroInner.position.y = 1.28;
  topperGroup.add(gyroInner);
  const topperCoreMat = new THREE.MeshStandardMaterial({ color: 0xff8800, emissive: 0xff5a00, emissiveIntensity: 1.65, roughness: 0.16 });
  const topperCore = new THREE.Mesh(new THREE.SphereGeometry(0.48, 22, 22), topperCoreMat);
  topperCore.position.y = 1.28;
  topperGroup.add(topperCore);
  const topperHaloMat = new THREE.MeshBasicMaterial({ color: 0xffa820, transparent: true, opacity: 0.52, blending: THREE.AdditiveBlending, depthWrite: false });
  const topperHalo = new THREE.Mesh(new THREE.CircleGeometry(1.72, 28), topperHaloMat);
  topperHalo.position.set(0, 1.28, 0.06);
  topperGroup.add(topperHalo);

  // Twin Dark-Bronze Foundry Shoulder Plasma Sconces
  const sconceGlowMat = new THREE.MeshStandardMaterial({ color: 0xff7814, emissive: 0xff5808, emissiveIntensity: 1.75, roughness: 0.18 });
  const sconceHaloMat = new THREE.MeshBasicMaterial({ color: 0xff9e32, transparent: true, opacity: 0.48, blending: THREE.AdditiveBlending, depthWrite: false });
  [-1, 1].forEach((side) => {
    const scGrp = new THREE.Group();
    scGrp.position.set(side * (bbW * 0.5 + 0.72), -1.15, 0.45);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.46, 0.9, 14), brassMat);
    base.position.y = 0.45;
    scGrp.add(base);
    const lantern = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.24, 1.15, 16), sconceGlowMat);
    lantern.position.y = 1.42;
    scGrp.add(lantern);
    const crown = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.48, 12), brassMat);
    crown.position.y = 2.22;
    scGrp.add(crown);
    const halo = new THREE.Mesh(new THREE.CircleGeometry(1.15, 22), sconceHaloMat);
    halo.position.set(0, 1.45, 0.32);
    scGrp.add(halo);
    backboxGroup.add(scGrp);
  });

  // 4. Extruded Playfield Walls, Posts, Wireform Return Habtrails & Brass Piston-Anvil Slingshots!
  for (const w of geometry.walls) {
    const a = toWorld(w.ax, w.ay, 0);
    const b = toWorld(w.bx, w.by, 0);
    const len = a.distanceTo(b);
    if (len < 0.01) continue;
    const isGuide = w.tag === 'inlane' || w.tag === 'orbit_wall' || w.tag === 'rollover_fin';
    const wallH = isGuide ? 0.48 : 0.70;
    const wallT = isGuide ? 0.12 : 0.18;
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(len, wallH, wallT), isGuide ? chromeMat : brassMat);
    mesh.position.set((a.x + b.x) * 0.5, wallH * 0.5, (a.z + b.z) * 0.5);
    mesh.rotation.y = -Math.atan2(b.z - a.z, b.x - a.x);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    playfieldGroup.add(mesh);
  }

  // Sculpted Brushed-Brass Return Wireform Habtrails guiding balls smoothly into Left & Right Inlanes
  [
    [[54, 578, 22], [44, 622, 16], [56, 686, 10], [92, 742, 6]],
    [[436, 578, 22], [446, 622, 16], [434, 686, 10], [398, 742, 6]],
  ].forEach((curvePts) => {
    const pts3 = curvePts.map(([px, py, pz]) => toWorld(px, py, pz));
    const rail = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts3), 24, 0.062, 8, false), brassMat);
    playfieldGroup.add(rail);
  });

  for (const gate of geometry.oneWayGates) {
    const a = toWorld(gate.ax, gate.ay, 20);
    const b = toWorld(gate.bx, gate.by, 20);
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, a.distanceTo(b), 10), brassMat);
    bar.position.set((a.x + b.x) * 0.5, 0.56, (a.z + b.z) * 0.5);
    bar.rotation.z = Math.PI * 0.5;
    bar.rotation.y = -Math.atan2(b.z - a.z, b.x - a.x);
    playfieldGroup.add(bar);
  }

  const postGeo = new THREE.CylinderGeometry(0.17, 0.20, 0.56, 14);
  for (const p of geometry.posts) {
    const pos = toWorld(p.x, p.y, 0);
    const mesh = new THREE.Mesh(postGeo, chromeMat);
    mesh.position.set(pos.x, 0.28, pos.z);
    mesh.castShadow = true;
    playfieldGroup.add(mesh);
  }

  // BESPOKE TOY: Art-Deco Brass Piston-Anvil Slingshots (dark iron anvil + reciprocating brass hydraulic piston!)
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
    const sGeo = new THREE.ExtrudeGeometry(shape, { depth: 0.48, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.05, bevelSegments: 2 });
    sGeo.rotateX(-Math.PI * 0.5);
    const sMat = new THREE.MeshPhysicalMaterial({
      color: 0x26324c,
      map: slingTex,
      emissive: 0xff9824,
      emissiveIntensity: 0.05,
      roughness: 0.18,
      clearcoat: 0.65,
      envMapIntensity: 0.16,
    });
    const sMesh = new THREE.Mesh(sGeo, sMat);
    sMesh.position.y = 0.06;
    sMesh.castShadow = true;
    playfieldGroup.add(sMesh);

    // Sculpted brass hydraulic piston assembly seated atop each slingshot anvil!
    const midX = (p0.x + p1.x + p2.x) / 3;
    const midZ = (p0.z + p1.z + p2.z) / 3;
    const pistonGrp = new THREE.Group();
    pistonGrp.position.set(midX, 0.66, midZ);
    pistonGrp.rotation.y = -Math.atan2(sl.kicker.ny * WORLD_SCALE_Z, sl.kicker.nx * WORLD_SCALE_X);
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.21, 0.92, 12), brassMat);
    cyl.rotation.z = Math.PI * 0.5;
    cyl.position.x = -0.18;
    pistonGrp.add(cyl);
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.045, 8, 16), copperMat);
    collar.rotation.y = Math.PI * 0.5;
    collar.position.x = 0.24;
    pistonGrp.add(collar);
    const ram = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.72, 10), chromeMat);
    ram.rotation.z = Math.PI * 0.5;
    ram.position.x = 0.36;
    pistonGrp.add(ram);
    playfieldGroup.add(pistonGrp);

    const bandLen = p0.distanceTo(p1);
    const bandMat = new THREE.MeshStandardMaterial({ color: 0xffe074, emissive: 0xffa628, emissiveIntensity: 1.45, roughness: 0.26 });
    const band = new THREE.Mesh(new THREE.BoxGeometry(bandLen, 0.30, 0.15), bandMat);
    band.position.set((p0.x + p1.x) * 0.5, 0.32, (p0.z + p1.z) * 0.5);
    band.rotation.y = -Math.atan2(p1.z - p0.z, p1.x - p0.x);
    playfieldGroup.add(band);
    return { sMat, bandMat, ram };
  });

  // 5. BESPOKE HERO TOY #1: 3D MULTI-RING BRASS SOLAR ASTROLABE CORE w/ 8 OPENING BRASS IRIS PETALS!
  const coreGroup = new THREE.Group();
  const corePos = toWorld(PLAYFIELD_CENTER_X, 505, 0);
  coreGroup.position.set(corePos.x, 0.05, corePos.z);
  playfieldGroup.add(coreGroup);

  const coreBaseRing = new THREE.Mesh(new THREE.TorusGeometry(1.74, 0.14, 14, 40), darkMetalMat);
  coreBaseRing.rotation.x = Math.PI * 0.5;
  coreBaseRing.position.y = 0.08;
  coreGroup.add(coreBaseRing);

  const coreBrassRim = new THREE.Mesh(new THREE.TorusGeometry(1.58, 0.11, 14, 40), brassMat);
  coreBrassRim.rotation.x = Math.PI * 0.5;
  coreBrassRim.position.y = 0.16;
  coreGroup.add(coreBrassRim);

  // Recessed blazing molten/plasma core orb + incandescent additive aura (never matte beige/grey!)
  const moltenTex = createMoltenSurfaceTexture();
  const lavaOrbMat = new THREE.MeshBasicMaterial({ map: moltenTex, color: 0xffa838 });
  const lavaOrb = new THREE.Mesh(new THREE.CircleGeometry(1.36, 32), lavaOrbMat);
  lavaOrb.rotation.x = -Math.PI * 0.5;
  lavaOrb.position.y = 0.14;
  coreGroup.add(lavaOrb);

  const coreAuraMat = new THREE.MeshBasicMaterial({
    color: 0xff7814,
    transparent: true,
    opacity: 0.42,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const coreAura = new THREE.Mesh(new THREE.CircleGeometry(1.88, 32), coreAuraMat);
  coreAura.rotation.x = -Math.PI * 0.5;
  coreAura.position.y = 0.16;
  coreGroup.add(coreAura);

  const corePlasmaMat = new THREE.MeshStandardMaterial({ color: 0xffbe3c, emissive: 0xff9a1e, emissiveIntensity: 1.9, roughness: 0.18 });
  const coreGlowRing = new THREE.Mesh(new THREE.TorusGeometry(1.24, 0.075, 10, 32), corePlasmaMat);
  coreGlowRing.rotation.x = Math.PI * 0.5;
  coreGlowRing.position.y = 0.12;
  coreGroup.add(coreGlowRing);

  // 8 Physically Articulated Metallic Brass Iris Petals (sleek horizontal shutter blades, zero plastic tabs!)
  const irisPetalMat = new THREE.MeshStandardMaterial({ color: 0xf4c454, metalness: 0.94, roughness: 0.16, envMapIntensity: 1.5 });
  const irisPetals = [];
  for (let i = 0; i < 8; i += 1) {
    const ang = (i / 8) * Math.PI * 2;
    const hinge = new THREE.Group();
    hinge.position.set(Math.cos(ang) * 1.48, 0.24, Math.sin(ang) * 1.48);
    hinge.rotation.y = -ang;
    const petal = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.08, 0.36), irisPetalMat);
    petal.position.x = -0.32;
    petal.castShadow = true;
    hinge.add(petal);
    const rivet = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), chromeMat);
    rivet.position.set(-0.08, 0.055, 0);
    hinge.add(rivet);
    coreGroup.add(hinge);
    irisPetals.push({ hinge, ang });
  }

  // Two Elevated Tilted Counter-Rotating Brass Astrolabe Armillary Rings!
  const astrolabeRingA = new THREE.Mesh(new THREE.TorusGeometry(1.36, 0.068, 10, 36), brassMat);
  astrolabeRingA.position.y = 0.56;
  coreGroup.add(astrolabeRingA);
  const astrolabeRingB = new THREE.Mesh(new THREE.TorusGeometry(1.04, 0.056, 10, 32), chromeMat);
  astrolabeRingB.position.y = 0.60;
  coreGroup.add(astrolabeRingB);

  const coreLens = createCoreLensTexture();
  const coreCenterDisc = new THREE.Mesh(new THREE.CircleGeometry(0.62, 28), new THREE.MeshBasicMaterial({ map: coreLens.texture }));
  coreCenterDisc.rotation.x = -Math.PI * 0.5;
  coreCenterDisc.position.y = 0.28;
  coreGroup.add(coreCenterDisc);
  const coreCenterRim = new THREE.Mesh(new THREE.TorusGeometry(0.64, 0.065, 10, 28), brassMat);
  coreCenterRim.rotation.x = Math.PI * 0.5;
  coreCenterRim.position.y = 0.29;
  coreGroup.add(coreCenterRim);

  // 5B. BESPOKE HERO TOY #7: SLEEK ART-DECO SCULPTED 3D BOSS ("THE SOLAR TITAN") + 5 HEX SHIELDS + 3D HP BAR!
  const titanGroup = new THREE.Group();
  coreGroup.add(titanGroup);

  const titanArmorMat = new THREE.MeshStandardMaterial({ color: 0x101828, roughness: 0.18, metalness: 0.92, envMapIntensity: 1.5 });
  const titanBronzeMat = new THREE.MeshStandardMaterial({ color: 0xc88e32, roughness: 0.22, metalness: 0.92, envMapIntensity: 1.45 });
  const titanVisorMat = new THREE.MeshStandardMaterial({ color: 0xffe478, emissive: 0xffa820, emissiveIntensity: 2.2, roughness: 0.12 });
  const titanCoreMat = new THREE.MeshStandardMaterial({ color: 0xffd24c, emissive: 0xff6e14, emissiveIntensity: 2.4, roughness: 0.12 });

  // Fluted Art-Deco waist column + tapered faceted armored torso cuirass w/ gilded ribs
  const titanWaist = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.62, 0.80, 12), titanArmorMat);
  titanWaist.position.y = 0.42;
  titanGroup.add(titanWaist);
  const titanChest = new THREE.Mesh(new THREE.CylinderGeometry(0.74, 0.44, 0.90, 12), titanArmorMat);
  titanChest.position.y = 1.16;
  titanChest.castShadow = true;
  titanGroup.add(titanChest);
  [0.78, 1.54].forEach((cy, ci) => {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(ci === 0 ? 0.50 : 0.72, 0.065, 10, 24), brassMat);
    ring.rotation.x = Math.PI * 0.5;
    ring.position.y = cy;
    titanGroup.add(ring);
  });

  // Blazing HDR Chest Reactor Core + concentric brass aperture collar
  const titanCoreOrb = new THREE.Mesh(new THREE.SphereGeometry(0.32, 20, 20), titanCoreMat);
  titanCoreOrb.position.set(0, 1.18, 0.58);
  titanGroup.add(titanCoreOrb);
  const titanCoreCollar = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.072, 10, 24), brassMat);
  titanCoreCollar.position.set(0, 1.18, 0.60);
  titanGroup.add(titanCoreCollar);

  // Twin Sculpted Curved Dark-Brass Art-Deco Knight Pauldrons (sleek rounded domes, ZERO boxy white cubes!)
  [-1, 1].forEach((side) => {
    const shGrp = new THREE.Group();
    shGrp.position.set(side * 0.90, 1.44, 0);
    shGrp.rotation.z = -side * 0.34;
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.46, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.62), titanArmorMat);
    dome.scale.set(1.18, 0.96, 1.04);
    dome.castShadow = true;
    shGrp.add(dome);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.068, 10, 22), titanBronzeMat);
    rim.rotation.x = Math.PI * 0.5;
    rim.position.y = 0.04;
    shGrp.add(rim);
    const blade = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.58, 6), brassMat);
    blade.position.set(side * 0.24, 0.32, 0);
    blade.rotation.z = -side * 0.45;
    shGrp.add(blade);
    const slit = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.075, 0.14), titanVisorMat);
    slit.position.set(0, 0.18, 0.38);
    shGrp.add(slit);
    titanGroup.add(shGrp);
  });

  // Sleek Tapered Art-Deco Obsidian-Brass Helmet + Curved Crescent Visor + Swept Radial Sunburst Halo Crown!
  const titanHead = new THREE.Group();
  titanHead.position.set(0, 1.94, 0.04);
  titanGroup.add(titanHead);
  const cranium = new THREE.Mesh(new THREE.OctahedronGeometry(0.46, 1), titanArmorMat);
  cranium.scale.set(0.92, 1.16, 0.98);
  cranium.castShadow = true;
  titanHead.add(cranium);
  const browCrest = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.62, 4), brassMat);
  browCrest.position.set(0, 0.46, 0.12);
  browCrest.rotation.x = -0.22;
  titanHead.add(browCrest);
  const visorArc = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.065, 10, 20, Math.PI * 0.72), titanVisorMat);
  visorArc.rotation.x = Math.PI * 0.5;
  visorArc.rotation.z = Math.PI * 0.14;
  visorArc.position.set(0, 0.04, 0.08);
  titanHead.add(visorArc);
  const crownHalo = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.052, 10, 28, Math.PI * 1.15), brassMat);
  crownHalo.rotation.z = -Math.PI * 0.075;
  crownHalo.position.set(0, 0.16, -0.14);
  titanHead.add(crownHalo);
  for (let h = -2; h <= 2; h += 1) {
    const ang = h * 0.44;
    const ray = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.46 - Math.abs(h) * 0.05, 4), brassMat);
    ray.position.set(Math.sin(ang) * 0.78, 0.16 + Math.cos(ang) * 0.78, -0.14);
    ray.rotation.z = -ang;
    titanHead.add(ray);
  }

  // 5 Orbiting Destructible Sculpted Hexagonal Shield Plates!
  const shieldRimMat = new THREE.MeshStandardMaterial({ color: 0x38f6ff, emissive: 0x00e6ff, emissiveIntensity: 2.35, roughness: 0.12 });
  const shieldPlateMat = new THREE.MeshStandardMaterial({ color: 0x162440, roughness: 0.18, metalness: 0.88, envMapIntensity: 1.6 });
  const titanShields = Array.from({ length: 5 }, () => {
    const sGrp = new THREE.Group();
    const hexPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.10, 6), shieldPlateMat);
    hexPlate.rotation.x = Math.PI * 0.5;
    hexPlate.castShadow = true;
    sGrp.add(hexPlate);
    const hexRim = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.058, 8, 6), shieldRimMat);
    sGrp.add(hexRim);
    const hexStud = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), brassMat);
    hexStud.position.z = 0.08;
    sGrp.add(hexStud);
    coreGroup.add(sGrp);
    return sGrp;
  });

  // Floating 3D Diegetic Boss HP Bar Billboard cleanly lifted above Solar Titan Crown!
  const bossHpTex = createBossHpTexture();
  const bossHpSprite = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: bossHpTex.texture, transparent: true, depthTest: false })
  );
  bossHpSprite.scale.set(2.90, 0.68, 1);
  bossHpSprite.position.set(0, 3.38, 0.52);
  bossHpSprite.renderOrder = 20;
  titanGroup.add(bossHpSprite);

  // 5C. BESPOKE HERO TOY #6: ELEVATED UPPER GLASS GANTRY DECK (HOSTING WORKING 3RD UPPER MINI-FLIPPER!)
  const gantryGroup = new THREE.Group();
  const ug = geometry.upperGantry;
  const gCenter = toWorld((ug.minX + ug.maxX) * 0.5, (ug.minY + ug.maxY) * 0.5, 0);
  const gW = (ug.maxX - ug.minX) * WORLD_SCALE_X;
  const gD = (ug.maxY - ug.minY) * WORLD_SCALE_Z;
  const gLift = 0.58;
  gantryGroup.position.set(gCenter.x, 0, gCenter.z);
  playfieldGroup.add(gantryGroup);

  // 4 Heavy Brass & Iron Cathedral Gantry Struts supporting the raised deck
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.11, gLift, 10), brassMat);
    col.position.set(sx * (gW * 0.44), gLift * 0.5, sz * (gD * 0.44));
    gantryGroup.add(col);
  });

  // Smoked Obsidian-Glass Deck Slab + Beveled Brass Girder Perimeter + Neon Cyan Under-Trim!
  const gantryGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0x0e223d,
    emissive: 0x063858,
    emissiveIntensity: 0.45,
    roughness: 0.06,
    metalness: 0.18,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.64,
  });
  const gantrySlab = new THREE.Mesh(new THREE.BoxGeometry(gW, 0.10, gD), gantryGlassMat);
  gantrySlab.position.y = gLift;
  gantrySlab.receiveShadow = true;
  gantryGroup.add(gantrySlab);

  const gantryNeonMat = new THREE.MeshStandardMaterial({ color: 0x38f6ff, emissive: 0x18ecff, emissiveIntensity: 2.25, roughness: 0.14 });
  [
    [0, -gD * 0.5, gW + 0.16, 0.12],
    [0, gD * 0.5, gW + 0.16, 0.12],
    [-gW * 0.5, 0, 0.12, gD + 0.16],
    [gW * 0.5, 0, 0.12, gD + 0.16],
  ].forEach(([gx, gz, bw, bd]) => {
    const girder = new THREE.Mesh(new THREE.BoxGeometry(bw, 0.15, bd), brassMat);
    girder.position.set(gx, gLift + 0.02, gz);
    gantryGroup.add(girder);
    const trim = new THREE.Mesh(new THREE.BoxGeometry(bw * 0.96, 0.06, bd * 0.96), gantryNeonMat);
    trim.position.set(gx, gLift - 0.06, gz);
    gantryGroup.add(trim);
  });

  // Curved Chrome Feed Rail guiding balls cleanly onto the 3rd Upper Mini-Flipper!
  const feedCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(gW * 0.36, gLift + 0.24, -gD * 0.46),
    new THREE.Vector3(gW * 0.44, gLift + 0.24, -gD * 0.10),
    new THREE.Vector3(gW * 0.34, gLift + 0.24, gD * 0.16),
  ]);
  gantryGroup.add(new THREE.Mesh(new THREE.TubeGeometry(feedCurve, 20, 0.062, 8, false), chromeMat));

  // Compact Backlit Brass Nameplate on the Gantry ("3RD FLIPPER" — narrowed & shifted inward for ZERO ramp rail Z-clip!)
  const gantrySignMat = new THREE.MeshBasicMaterial({ map: createGantrySignTexture() });
  const gantrySign = new THREE.Mesh(new THREE.PlaneGeometry(gW * 0.62, 0.40), gantrySignMat);
  gantrySign.position.set(-gW * 0.16, gLift + 0.10, gD * 0.5 + 0.09);
  gantrySign.rotation.x = -0.24;
  gantryGroup.add(gantrySign);

  // 6. BESPOKE HERO TOY #2: LOWERED TILTING MOLTEN FOUNDRY CRUCIBLE (100% BELOW DMD — ZERO BLOCKED DIGITS!)
  const crucibleAnchor = new THREE.Group();
  crucibleAnchor.position.copy(toWorld(PLAYFIELD_CENTER_X, 92, 0));
  playfieldGroup.add(crucibleAnchor);

  // Low heavy riveted brass & dark-iron trunnion stanchions (height 1.15 -> NEVER blocks DMD!)
  [-1.38, 1.38].forEach((gx) => {
    const legA = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.25, 0.32), darkMetalMat);
    legA.position.set(gx, 0.62, -0.16);
    legA.rotation.x = 0.14;
    crucibleAnchor.add(legA);
    const legB = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.25, 0.32), darkMetalMat);
    legB.position.set(gx, 0.62, 0.16);
    legB.rotation.x = -0.14;
    crucibleAnchor.add(legB);
    const gear = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.07, 8, 16), brassMat);
    gear.rotation.y = Math.PI * 0.5;
    gear.position.set(gx * 1.05, 1.18, 0);
    crucibleAnchor.add(gear);
  });
  const trunnionAxle = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 3.05, 12), chromeMat);
  trunnionAxle.rotation.z = Math.PI * 0.5;
  trunnionAxle.position.y = 1.18;
  crucibleAnchor.add(trunnionAxle);

  // Open-top Sculpted Molten Foundry Crucible Bowl w/ BLAZING MOLTEN LAVA INTERIOR (no black lid!)
  const cruciblePivot = new THREE.Group();
  cruciblePivot.position.set(0, 1.18, 0);
  crucibleAnchor.add(cruciblePivot);

  const crucibleBowl = new THREE.Mesh(new THREE.CylinderGeometry(1.06, 0.72, 0.92, 22, 1, true), darkMetalMat);
  crucibleBowl.castShadow = true;
  cruciblePivot.add(crucibleBowl);
  const crucibleBottom = new THREE.Mesh(new THREE.CircleGeometry(0.72, 20), darkMetalMat);
  crucibleBottom.rotation.x = Math.PI * 0.5;
  crucibleBottom.position.y = -0.45;
  cruciblePivot.add(crucibleBottom);
  [-0.24, 0.14, 0.44].forEach((ry, ri) => {
    const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.84 + ri * 0.12, 0.068, 8, 24), brassMat);
    hoop.rotation.x = Math.PI * 0.5;
    hoop.position.y = ry;
    cruciblePivot.add(hoop);
  });
  const spout = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.22, 0.72), brassMat);
  spout.position.set(0, 0.36, 1.02);
  spout.rotation.x = 0.24;
  cruciblePivot.add(spout);

  // Blazing glowing molten surface seated cleanly right inside the open crucible mouth!
  const moltenPoolMat = new THREE.MeshBasicMaterial({ map: moltenTex, color: 0xffdf78, side: THREE.DoubleSide });
  const moltenPool = new THREE.Mesh(new THREE.CircleGeometry(1.02, 24), moltenPoolMat);
  moltenPool.rotation.x = -Math.PI * 0.5;
  moltenPool.position.y = 0.42;
  cruciblePivot.add(moltenPool);

  const crucibleAuraMat = new THREE.MeshBasicMaterial({
    color: 0xffa824,
    transparent: true,
    opacity: 0.48,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const crucibleAura = new THREE.Mesh(new THREE.CircleGeometry(1.38, 24), crucibleAuraMat);
  crucibleAura.rotation.x = -Math.PI * 0.5;
  crucibleAura.position.y = 0.45;
  cruciblePivot.add(crucibleAura);

  // LAYERED LIQUID MOLTEN PLASMA POUR STREAM (curving parabolic magma cascade + splash ripples + falling droplets!)
  const pourCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 1.44, 1.04),
    new THREE.Vector3(0, 1.18, 1.56),
    new THREE.Vector3(0, 0.64, 1.98),
    new THREE.Vector3(0, 0.05, 2.34),
  ]);
  const pourCoreMat = new THREE.MeshBasicMaterial({
    color: 0xfff4b8,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const pourCore = new THREE.Mesh(new THREE.TubeGeometry(pourCurve, 28, 0.11, 10, false), pourCoreMat);
  crucibleAnchor.add(pourCore);

  const pourSheathMat = new THREE.MeshBasicMaterial({
    color: 0xff8c1c,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const pourSheath = new THREE.Mesh(new THREE.TubeGeometry(pourCurve, 28, 0.24, 12, false), pourSheathMat);
  crucibleAnchor.add(pourSheath);

  // Glowing Splash Pool & Dual Concentric Animated Ripples on the upper molten grate!
  const splashPoolMat = new THREE.MeshBasicMaterial({
    map: moltenTex,
    color: 0xffc844,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const splashPool = new THREE.Mesh(new THREE.CircleGeometry(0.76, 24), splashPoolMat);
  splashPool.rotation.x = -Math.PI * 0.5;
  splashPool.position.set(0, 0.06, 2.34);
  crucibleAnchor.add(splashPool);

  const splashRipples = [0, 1].map((ri) => {
    const rMat = new THREE.MeshBasicMaterial({
      color: 0xffe484,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const rMesh = new THREE.Mesh(new THREE.RingGeometry(0.45, 0.60, 24), rMat);
    rMesh.rotation.x = -Math.PI * 0.5;
    rMesh.position.set(0, 0.08, 2.34);
    crucibleAnchor.add(rMesh);
    return { mesh: rMesh, mat: rMat, phase: ri * 0.5 };
  });

  const magmaDrops = Array.from({ length: 6 }, (_, di) => {
    const dMat = new THREE.MeshBasicMaterial({ color: 0xfff0a4, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending });
    const dMesh = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), dMat);
    crucibleAnchor.add(dMesh);
    return { mesh: dMesh, mat: dMat, phase: di / 6 };
  });

  // 7. BESPOKE HERO TOY #3: CRYSTAL-CLEAR ELEVATED 3-BALL GLASS & BRASS VAULT LOCK TUBE!
  const tubeStart = toWorld(142, 224, 24);
  const tubeEnd = toWorld(98, 126, 62);
  const tubeVec = new THREE.Vector3().subVectors(tubeEnd, tubeStart);
  const tubeLen = tubeVec.length();
  const tubeGrp = new THREE.Group();
  tubeGrp.position.copy(tubeStart).addScaledVector(tubeVec, 0.5);
  tubeGrp.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tubeVec.clone().normalize());
  playfieldGroup.add(tubeGrp);

  const glassTubeMat = new THREE.MeshPhysicalMaterial({
    color: 0x70f8ff,
    emissive: 0x00d8ff,
    emissiveIntensity: 0.32,
    roughness: 0.04,
    metalness: 0.08,
    transparent: true,
    opacity: 0.22,
  });
  tubeGrp.add(new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, tubeLen, 20, 1, true), glassTubeMat));
  // Crisp glass specular streak ribs along the crystal barrel
  const glassStreakMat = new THREE.MeshBasicMaterial({ color: 0xb8fcff, transparent: true, opacity: 0.68 });
  [-0.58, 0.58].forEach((sx) => {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.055, tubeLen, 0.055), glassStreakMat);
    rib.position.set(sx, 0, 0.16);
    tubeGrp.add(rib);
  });

  [-0.47, -0.15, 0.16, 0.47].forEach((f) => {
    const col = new THREE.Mesh(new THREE.TorusGeometry(0.65, 0.072, 10, 24), brassMat);
    col.rotation.x = Math.PI * 0.5;
    col.position.y = f * tubeLen;
    tubeGrp.add(col);
  });
  [tubeStart, tubeEnd].forEach((endPt) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.11, Math.max(0.5, endPt.y), 10), brassMat);
    leg.position.set(endPt.x, endPt.y * 0.5, endPt.z);
    playfieldGroup.add(leg);
  });

  // 3 Bright Mirror-Chrome Steel Balls + Glowing Cyan/Gold Cradle Rings INSIDE the Glass Vault Tube!
  const lockedBallMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    emissive: 0x6280a8,
    emissiveIntensity: 0.65,
    metalness: 0.96,
    roughness: 0.02,
    clearcoat: 1.0,
    envMapIntensity: 2.8,
  });
  const lockedRingMat = new THREE.MeshBasicMaterial({ color: 0x3cf8ff });
  const lockedTubeBalls = [0, 1, 2].map((idx) => {
    const bGrp = new THREE.Group();
    bGrp.position.y = (-0.30 + idx * 0.30) * tubeLen;
    const mb = new THREE.Mesh(new THREE.SphereGeometry(0.49, 24, 24), lockedBallMat);
    bGrp.add(mb);
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.50, 0.052, 8, 22), lockedRingMat);
    halo.rotation.x = Math.PI * 0.5;
    halo.position.y = -0.22;
    bGrp.add(halo);
    bGrp.visible = false;
    tubeGrp.add(bGrp);
    return bGrp;
  });

  // 8. BESPOKE HERO TOY #4: SCULPTED RIBBED BRASS TURBINE / TESLA-COIL POP BUMPERS!
  const bumperEntries = geometry.bumpers.map((b, i) => {
    const grp = new THREE.Group();
    const pos = toWorld(b.x, b.y, 0);
    grp.position.set(pos.x, 0, pos.z);
    const r = b.r * WORLD_SCALE * 1.15;
    const initHex = LIGHTING_MODES.classic.bumperColors[i];

    const floorHaloMat = new THREE.MeshBasicMaterial({ color: initHex, transparent: true, opacity: 0.34, blending: THREE.AdditiveBlending, depthWrite: false });
    const floorHalo = new THREE.Mesh(new THREE.CircleGeometry(r * 2.0, 28), floorHaloMat);
    floorHalo.rotation.x = -Math.PI * 0.5;
    floorHalo.position.y = 0.02;
    grp.add(floorHalo);

    // Flared machined chrome skirt
    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.05, r * 1.22, 0.20, 28), chromeMat);
    skirt.position.y = 0.10;
    grp.add(skirt);

    // Glowing plasma glass core cylinder
    const glowMat = new THREE.MeshStandardMaterial({ color: initHex, emissive: initHex, emissiveIntensity: 1.75, roughness: 0.14 });
    const ringBody = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.78, r * 0.86, 0.62, 24), glowMat);
    ringBody.position.y = 0.46;
    ringBody.castShadow = true;
    grp.add(ringBody);

    // 3 Stacked Ribbed Copper Tesla Induction Coils wrapping the glowing glass core!
    [0.26, 0.46, 0.66].forEach((cy) => {
      const coil = new THREE.Mesh(new THREE.TorusGeometry(r * 0.90, 0.058, 8, 28), copperMat);
      coil.rotation.x = Math.PI * 0.5;
      coil.position.y = cy;
      grp.add(coil);
    });

    // 6 Sculpted Angled Brass Turbine Blades gripping the cylinder
    for (let f = 0; f < 6; f += 1) {
      const ang = (f / 6) * Math.PI * 2;
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.58, 0.28), brassMat);
      fin.position.set(Math.cos(ang) * r * 0.94, 0.46, Math.sin(ang) * r * 0.94);
      fin.rotation.y = -ang + 0.25;
      grp.add(fin);
    }

    const capTex = createBumperCapTexture(b.label, initHex);
    const capSideMat = new THREE.MeshStandardMaterial({ color: 0xf2c254, metalness: 0.92, roughness: 0.16 });
    const capTopMat = new THREE.MeshStandardMaterial({ map: capTex, emissive: initHex, emissiveIntensity: 0.18, roughness: 0.26, metalness: 0.18, envMapIntensity: 0.28 });
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.0, r * 0.95, 0.24, 28), [capSideMat, capTopMat, capSideMat]);
    cap.position.y = 0.86;
    cap.castShadow = true;
    grp.add(cap);

    // Sculpted Tesla Brass Crown Collar + Central Lightning Finial Spike!
    const collar = new THREE.Mesh(new THREE.TorusGeometry(r * 1.02, 0.068, 10, 28), brassMat);
    collar.rotation.x = Math.PI * 0.5;
    collar.position.y = 0.92;
    grp.add(collar);
    const finial = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.34, 10), chromeMat);
    finial.position.y = 1.12;
    grp.add(finial);

    playfieldGroup.add(grp);
    return { grp, glowMat, capMat: capTopMat, floorHaloMat };
  });

  // 9. Twin Metallic Dual-Wireform Sky-Ramps w/ Chase LEDs & Double-Sided Backlit Marquee Portals
  const rampVisuals = geometry.ramps.map((ramp, rIdx) => {
    const colHex = rIdx === 0 ? LIGHTING_MODES.classic.rampLeft : LIGHTING_MODES.classic.rampRight;
    const bedMat = new THREE.MeshPhysicalMaterial({
      color: colHex,
      emissive: colHex,
      emissiveIntensity: 0.36,
      roughness: 0.08,
      metalness: 0.22,
      transparent: true,
      opacity: 0.32,
      side: THREE.DoubleSide,
    });
    const bedMesh = new THREE.Mesh(buildRampRibbonGeometry(ramp.spline, 15.6), bedMat);
    bedMesh.castShadow = true;
    playfieldGroup.add(bedMesh);

    const leftTop = [];
    const rightTop = [];
    const leftLow = [];
    const rightLow = [];
    for (let i = 0; i < ramp.spline.length; i += 1) {
      const cur = ramp.spline[i];
      const prev = ramp.spline[Math.max(0, i - 1)];
      const next = ramp.spline[Math.min(ramp.spline.length - 1, i + 1)];
      const tx = next.x - prev.x;
      const ty = next.y - prev.y;
      const len = Math.hypot(tx, ty) || 1;
      const nx = (-ty / len) * 16.0;
      const ny = (tx / len) * 16.0;
      leftTop.push(toWorld(cur.x + nx, cur.y + ny, cur.z + 12));
      rightTop.push(toWorld(cur.x - nx, cur.y - ny, cur.z + 12));
      leftLow.push(toWorld(cur.x + nx, cur.y + ny, cur.z + 3.5));
      rightLow.push(toWorld(cur.x - nx, cur.y - ny, cur.z + 3.5));
    }

    const ledRailMat = new THREE.MeshBasicMaterial({ color: colHex });
    for (const pts of [leftTop, rightTop]) {
      const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 52, 0.084, 8, false), chromeMat);
      tube.castShadow = true;
      playfieldGroup.add(tube);
    }
    for (const pts of [leftLow, rightLow]) {
      playfieldGroup.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 48, 0.072, 8, false), ledRailMat));
    }

    const chaseNodes = [];
    for (let k = 0; k < 14; k += 1) {
      const si = Math.min(ramp.spline.length - 2, Math.floor(((k + 0.4) / 14) * (ramp.spline.length - 3)));
      const pt = ramp.spline[si];
      const cMat = new THREE.MeshBasicMaterial({ color: colHex, transparent: true, opacity: 0.95 });
      const node = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 8), cMat);
      node.position.copy(toWorld(pt.x, pt.y, pt.z + 3.8));
      playfieldGroup.add(node);
      chaseNodes.push({ mesh: node, mat: cMat, phase: k / 14 });
    }

    [10, 24, 38, 52].forEach((si) => {
      if (si >= ramp.spline.length) return;
      const pt = ramp.spline[si];
      if (pt.z < 10) return;
      const top = toWorld(pt.x, pt.y, pt.z);
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.088, top.y, 10), brassMat);
      post.position.set(top.x, top.y * 0.5, top.z);
      playfieldGroup.add(post);
    });

    const mA = leftTop[1];
    const mB = rightTop[1];
    const archW = mA.distanceTo(mB) + 0.55;
    const signTex = createRampSignTexture(ramp.shortLabel, colHex);
    const signFaceMat = new THREE.MeshBasicMaterial({ map: signTex });
    const signBox = new THREE.Mesh(
      new THREE.BoxGeometry(archW, 0.72, 0.16),
      [brassMat, brassMat, brassMat, brassMat, signFaceMat, signFaceMat]
    );
    signBox.position.set((mA.x + mB.x) * 0.5, 1.38, (mA.z + mB.z) * 0.5);
    signBox.rotation.y = rIdx === 0 ? 0.18 : -0.18;
    signBox.rotation.x = -0.22;
    playfieldGroup.add(signBox);

    return { bedMat, ledRailMat, chaseNodes };
  });

  // 10. Blazing Neon Drop & Standup Target Banks + Spinner + Lock Vault + Sleek MAG-POST
  const dropMeshes = geometry.dropTargets.map((dt) => {
    const a = toWorld(dt.ax, dt.ay, 0);
    const b = toWorld(dt.bx, dt.by, 0);
    const mat = new THREE.MeshStandardMaterial({ color: 0xff3c18, emissive: 0xff360c, emissiveIntensity: 2.6, roughness: 0.16 });
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(a.distanceTo(b) * 1.05, 0.78, 0.34), mat);
    mesh.position.set((a.x + b.x) * 0.5, 0.39, (a.z + b.z) * 0.5);
    mesh.rotation.y = -Math.atan2(b.z - a.z, b.x - a.x);
    mesh.castShadow = true;
    playfieldGroup.add(mesh);
    return { mesh, mat };
  });

  const standupMeshes = geometry.standupTargets.map((st) => {
    const a = toWorld(st.ax, st.ay, 0);
    const b = toWorld(st.bx, st.by, 0);
    const mat = new THREE.MeshStandardMaterial({ color: 0x1ef6d8, emissive: 0x10e8c8, emissiveIntensity: 1.45, roughness: 0.18 });
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(a.distanceTo(b), 0.66, 0.28), mat);
    mesh.position.set((a.x + b.x) * 0.5, 0.33, (a.z + b.z) * 0.5);
    mesh.rotation.y = -Math.atan2(b.z - a.z, b.x - a.x);
    mesh.castShadow = true;
    playfieldGroup.add(mesh);
    return { mesh, mat };
  });

  const spinnerPlate = new THREE.Mesh(new THREE.BoxGeometry(geometry.spinner.width * WORLD_SCALE_X * 0.88, 0.46, 0.05), brassMat);
  spinnerPlate.position.copy(toWorld(geometry.spinner.x, geometry.spinner.y, 18));
  playfieldGroup.add(spinnerPlate);

  const lvPos = toWorld(geometry.lockVault.x, geometry.lockVault.y, 2);
  const vaultRing = new THREE.Mesh(new THREE.TorusGeometry(geometry.lockVault.r * WORLD_SCALE * 1.12, 0.10, 12, 28), chromeMat);
  vaultRing.rotation.x = Math.PI * 0.5;
  vaultRing.position.set(lvPos.x, 0.10, lvPos.z);
  playfieldGroup.add(vaultRing);
  const vaultCoreMat = new THREE.MeshStandardMaterial({ color: 0x2cf4ff, emissive: 0x2cf4ff, emissiveIntensity: 2.3 });
  const vaultCore = new THREE.Mesh(new THREE.TorusGeometry(geometry.lockVault.r * WORLD_SCALE * 0.66, 0.068, 10, 24), vaultCoreMat);
  vaultCore.rotation.x = Math.PI * 0.5;
  vaultCore.position.set(lvPos.x, 0.16, lvPos.z);
  playfieldGroup.add(vaultCore);

  // Sleek Machined Dark-Chrome Center Drain Post w/ Glowing Electric-Cyan Plasma Ring Cap
  const cpGroup = new THREE.Group();
  const cpWorld = toWorld(geometry.centerPost.x, geometry.centerPost.y, 0);
  cpGroup.position.set(cpWorld.x, 0, cpWorld.z);
  const cpBaseRing = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.065, 10, 24), brassMat);
  cpBaseRing.rotation.x = Math.PI * 0.5;
  cpBaseRing.position.y = 0.04;
  cpGroup.add(cpBaseRing);
  const cpBodyMat = new THREE.MeshStandardMaterial({ color: 0x182236, metalness: 0.92, roughness: 0.14 });
  const cpPylon = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.31, 0.72, 20), cpBodyMat);
  cpPylon.position.y = 0.36;
  cpPylon.castShadow = true;
  cpGroup.add(cpPylon);
  const cpMat = new THREE.MeshStandardMaterial({ color: 0x00e8ff, emissive: 0x00d8ff, emissiveIntensity: 1.65, roughness: 0.12 });
  const cpCap = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.09, 12, 24), cpMat);
  cpCap.rotation.x = Math.PI * 0.5;
  cpCap.position.y = 0.72;
  cpGroup.add(cpCap);
  const cpHaloMat = new THREE.MeshBasicMaterial({ color: 0x00e8ff, transparent: true, opacity: 0.68, blending: THREE.AdditiveBlending, depthWrite: false });
  const cpHalo = new THREE.Mesh(new THREE.RingGeometry(0.38, 0.84, 24), cpHaloMat);
  cpHalo.rotation.x = -Math.PI * 0.5;
  cpHalo.position.y = 0.03;
  cpGroup.add(cpHalo);
  playfieldGroup.add(cpGroup);

  // 11. BESPOKE HERO TOY #5: BRASS-INLAID ART-DECO FLIPPERS (2 LOWER + WORKING 3RD UPPER GANTRY FLIPPER!)
  const thermalStripMat = new THREE.MeshStandardMaterial({ color: 0xffd864, emissive: 0xff941c, emissiveIntensity: 2.1, roughness: 0.16 });
  const upperThermalMat = new THREE.MeshStandardMaterial({ color: 0x42f8ff, emissive: 0x00e6ff, emissiveIntensity: 2.4, roughness: 0.14 });
  const flipperPivots = geometry.flippers.map((def) => {
    const pivot = new THREE.Group();
    const baseLift = def.isUpper ? gLift + 0.07 : 0.06;
    const pos = toWorld(def.pivotX, def.pivotY, 0);
    pivot.position.set(pos.x, baseLift, pos.z);
    const L = def.length * WORLD_SCALE_X;

    const outerMesh = new THREE.Mesh(
      buildExtrudedFlipperGeo(def),
      new THREE.MeshStandardMaterial({ color: def.isUpper ? 0x1680b8 : 0xdc261c, roughness: 0.22, metalness: 0.24 })
    );
    outerMesh.castShadow = true;
    pivot.add(outerMesh);

    const innerMesh = new THREE.Mesh(
      buildExtrudedFlipperGeo(def),
      new THREE.MeshPhysicalMaterial({ color: 0x161d2e, roughness: 0.14, metalness: 0.52, clearcoat: 1.0 })
    );
    innerMesh.scale.set(0.95, 1.08, 0.70);
    innerMesh.position.y = 0.04;
    pivot.add(innerMesh);

    // Sculpted Brushed-Brass Art-Deco Spine Ridge + Glowing Thermal Energy Line inlaid along flipper top!
    const spine = new THREE.Mesh(new THREE.BoxGeometry(L * 0.84, 0.10, 0.14), brassMat);
    spine.position.set(L * 0.45, 0.52, 0);
    pivot.add(spine);

    const thermal = new THREE.Mesh(new THREE.BoxGeometry(L * 0.78, 0.06, 0.055), def.isUpper ? upperThermalMat : thermalStripMat);
    thermal.position.set(L * 0.45, 0.57, 0);
    pivot.add(thermal);

    const capGear = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.06, 8, 18), brassMat);
    capGear.rotation.x = Math.PI * 0.5;
    capGear.position.y = 0.54;
    pivot.add(capGear);
    const capBolt = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.56, 14), chromeMat);
    capBolt.position.y = 0.28;
    pivot.add(capBolt);

    const fanMat = new THREE.MeshBasicMaterial({ color: 0xffe488, transparent: true, opacity: 0.0, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false });
    const fanGeo = new THREE.CircleGeometry(L, 16, def.side < 0 ? 0 : -0.95, 0.95);
    fanGeo.rotateX(-Math.PI * 0.5);
    const fanMesh = new THREE.Mesh(fanGeo, fanMat);
    fanMesh.position.y = 0.24;
    pivot.add(fanMesh);

    playfieldGroup.add(pivot);
    return { pivot, def, baseLen: L, fanMat };
  });

  // 12. Prominent Brass Helical Coiled Spring Plunger
  const plungerGroup = new THREE.Group();
  plungerGroup.position.copy(toWorld(geometry.plunger.laneX, 886, 13));
  playfieldGroup.add(plungerGroup);
  const springPts = [];
  for (let i = 0; i <= 56; i += 1) {
    const f = i / 56;
    const ang = f * Math.PI * 14;
    springPts.push(new THREE.Vector3(Math.cos(ang) * 0.20, Math.sin(ang) * 0.20, -f * 1.72));
  }
  const springCoil = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(springPts), 64, 0.046, 6, false), brassMat);
  plungerGroup.add(springCoil);
  const plungerRod = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 2.4, 12), chromeMat);
  plungerRod.rotation.x = Math.PI * 0.5;
  plungerRod.position.z = -0.7;
  plungerGroup.add(plungerRod);
  const plungerTip = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.24, 16), new THREE.MeshStandardMaterial({ color: 0xeb2e24, roughness: 0.3 }));
  plungerTip.rotation.x = Math.PI * 0.5;
  plungerTip.position.z = -1.82;
  plungerGroup.add(plungerTip);
  const plungerKnob = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 16), brassMat);
  plungerKnob.position.z = 0.54;
  plungerGroup.add(plungerKnob);

  // 13. Additive Glowing Halo Rings over Backlit Inserts
  function makeInsertHalo(x, y, rad, hexCol) {
    const p = toWorld(x, y, 1.5);
    const mat = new THREE.MeshBasicMaterial({ color: hexCol, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false });
    const mesh = new THREE.Mesh(new THREE.RingGeometry(rad * WORLD_SCALE * 0.85, rad * WORLD_SCALE * 1.5, 24), mat);
    mesh.rotation.x = -Math.PI * 0.5;
    mesh.position.set(p.x, 0.03, p.z);
    playfieldGroup.add(mesh);
    return mat;
  }
  const rolloverHalos = geometry.rollovers.map((ro) => makeInsertHalo(ro.x, ro.y, ro.upper ? 17 : 15, ro.upper ? 0xffd24c : 0x2cf4ff));
  const lockHalos = [0, 1, 2].map((i) => makeInsertHalo(PLAYFIELD_CENTER_X + (i - 1) * 44, 426, 16, 0x2cf4ff));
  const multHalos = MULTIPLIER_STEPS.slice(1).map((v, i) => {
    const frac = i / 4 - 0.5;
    return makeInsertHalo(PLAYFIELD_CENTER_X + frac * 186, 624 + Math.abs(frac) * 30, 15, 0xffcc44);
  });
  const ballSaveHalo = makeInsertHalo(geometry.ballSaveInsert.x, 748, 21, 0xff3b30);

  // 14. Mirror-Chrome 3D Steel Pinballs (bright liquid-silver specular on both ramps & deck!)
  const visualBallR = BALL_RADIUS * WORLD_SCALE * 1.40;
  const ballGeo = new THREE.SphereGeometry(visualBallR, 30, 30);
  const ballMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    emissive: 0x7092c0,
    emissiveIntensity: 0.72,
    metalness: 0.96,
    roughness: 0.02,
    clearcoat: 1.0,
    envMapIntensity: 2.95,
  });
  const ballPool = Array.from({ length: 4 }, () => {
    const mesh = new THREE.Mesh(ballGeo, ballMat);
    mesh.castShadow = true;
    mesh.visible = false;
    playfieldGroup.add(mesh);

    const rimMat = new THREE.MeshBasicMaterial({ color: 0xffe488, transparent: true, opacity: 0.64, blending: THREE.AdditiveBlending, depthWrite: false });
    const rimMesh = new THREE.Mesh(new THREE.CircleGeometry(visualBallR * 1.75, 20), rimMat);
    rimMesh.rotation.x = -Math.PI * 0.5;
    rimMesh.visible = false;
    playfieldGroup.add(rimMesh);

    const trailDots = Array.from({ length: 9 }, (__, idx) => {
      const f = 1 - idx / 9;
      const tMat = new THREE.MeshBasicMaterial({ color: 0xffe066, transparent: true, opacity: 0.25 + f * 0.72, blending: THREE.AdditiveBlending, depthWrite: false });
      const tMesh = new THREE.Mesh(new THREE.SphereGeometry(visualBallR * (0.16 + 0.34 * f), 10, 10), tMat);
      tMesh.visible = false;
      playfieldGroup.add(tMesh);
      return { mesh: tMesh, mat: tMat };
    });
    return { mesh, rimMesh, rimMat, trailDots };
  });

  // 15. Shockwave Rings (normal alpha-blended) & Sparks
  const ringPool = Array.from({ length: 8 }, () => {
    const mat = new THREE.MeshBasicMaterial({ color: 0xffe066, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false });
    const mesh = new THREE.Mesh(new THREE.RingGeometry(0.82, 1.0, 32), mat);
    mesh.rotation.x = -Math.PI * 0.5;
    mesh.visible = false;
    playfieldGroup.add(mesh);
    return { mesh, mat };
  });
  const sparkGeo = new THREE.SphereGeometry(0.14, 6, 6);
  const sparkPool = Array.from({ length: 64 }, () => {
    const mat = new THREE.MeshBasicMaterial({ color: 0xffe066, transparent: true, opacity: 1, blending: THREE.AdditiveBlending });
    const mesh = new THREE.Mesh(sparkGeo, mat);
    mesh.visible = false;
    playfieldGroup.add(mesh);
    return { mesh, mat };
  });

  // 15B. 3D REPLAY TRAJECTORY ARC RIBBON + IMPACT STARBURST (for 0.4x Slow-Mo Instant Replay!)
  const replayArcGroup = new THREE.Group();
  replayArcGroup.visible = false;
  playfieldGroup.add(replayArcGroup);
  const replayCoreMat = new THREE.MeshBasicMaterial({ color: 0xfff6b8, transparent: true, opacity: 0.96, blending: THREE.AdditiveBlending, depthWrite: false });
  const replayHaloMat = new THREE.MeshBasicMaterial({ color: 0xffa624, transparent: true, opacity: 0.52, blending: THREE.AdditiveBlending, depthWrite: false });
  let replayCoreMesh = null;
  let replayHaloMesh = null;
  let lastArcSig = '';
  const impactStar = new THREE.Group();
  const starRayMat = new THREE.MeshBasicMaterial({ color: 0xfff2a4, transparent: true, opacity: 0.92, blending: THREE.AdditiveBlending, depthWrite: false });
  [0, Math.PI * 0.25, Math.PI * 0.5, Math.PI * 0.75].forEach((rot) => {
    const ray = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.08, 0.08), starRayMat);
    ray.rotation.y = rot;
    impactStar.add(ray);
    const rayV = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.35, 0.08), starRayMat);
    rayV.rotation.z = rot;
    impactStar.add(rayV);
  });
  const impactBurstRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.76, 0.075, 10, 28),
    new THREE.MeshBasicMaterial({ color: 0xffc838, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  impactStar.add(impactBurstRing);
  impactStar.visible = false;
  replayArcGroup.add(impactStar);

  // 16. GROUNDED ART-DECO FOUNDRY CATHEDRAL (Riveted Floor + Grounded Pillars + Vaulted Arches + Furnace Shafts!)
  const floorAlpha = createFloorAlphaTexture();
  const floorMesh = new THREE.Mesh(
    new THREE.CircleGeometry(50, 56),
    new THREE.MeshStandardMaterial({
      map: createFoundryFloorTexture(),
      color: 0x243044,
      roughness: 0.72,
      metalness: 0.16,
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

  // 3 Grounded Vaulted Art-Deco Foundry Cathedral Arches anchored on fluted iron-and-brass columns!
  const archRibMat = new THREE.MeshStandardMaterial({ color: 0x0c111e, roughness: 0.44, metalness: 0.78 });
  const archGlowMat = new THREE.MeshBasicMaterial({ color: 0xff8c1e, transparent: true, opacity: 0.44 });
  const shaftMat = new THREE.MeshBasicMaterial({ color: 0xff9a2e, transparent: true, opacity: 0.065, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false });

  [
    { z: -15, rad: 16.2 },
    { z: -24, rad: 19.6 },
    { z: -34, rad: 23.2 },
  ].forEach(({ z, rad }, idx) => {
    const arch = new THREE.Mesh(new THREE.TorusGeometry(rad, 0.58, 8, 36, Math.PI), archRibMat);
    arch.position.set(0, -4.2, z);
    scene.add(arch);
    const glowArc = new THREE.Mesh(new THREE.TorusGeometry(rad - 0.68, 0.10, 6, 36, Math.PI), archGlowMat);
    glowArc.position.set(0, -4.2, z + 0.15);
    scene.add(glowArc);

    // Grounded Cathedral Fluted Columns supporting each arch left & right (ZERO floating posts!)
    [-1, 1].forEach((side) => {
      const colGrp = new THREE.Group();
      colGrp.position.set(side * (rad - 0.4), -4.2, z);
      const plinth = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.4, 2.1), darkMetalMat);
      plinth.position.y = 0.7;
      colGrp.add(plinth);
      const shaftCol = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.84, 10.5, 10), archRibMat);
      shaftCol.position.y = 5.6;
      colGrp.add(shaftCol);
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.09, 8, 18), brassMat);
      band.rotation.x = Math.PI * 0.5;
      band.position.y = 3.2;
      colGrp.add(band);
      const slit = new THREE.Mesh(new THREE.BoxGeometry(0.14, 5.2, 0.16), archGlowMat);
      slit.position.set(-side * 0.68, 5.2, 0.42);
      colGrp.add(slit);
      scene.add(colGrp);
    });

    if (idx < 2) {
      [-1, 1].forEach((side) => {
        const beam = new THREE.Mesh(new THREE.PlaneGeometry(5.5, 20), shaftMat);
        beam.position.set(side * (11.5 + idx * 3.5), 6.2, z + 1.5);
        beam.rotation.z = side * 0.24;
        scene.add(beam);
      });
    }
  });

  // Rising Warm Molten Ember Particles + Starry Night Canopy
  const emberCount = 64;
  const emberBase = new Float32Array(emberCount * 3);
  const emberPos = new Float32Array(emberCount * 3);
  for (let i = 0; i < emberCount; i += 1) {
    const side = i % 2 === 0 ? -1 : 1;
    emberBase[i * 3] = side * (9.5 + (i % 11) * 1.15);
    emberBase[i * 3 + 1] = (i % 13) * 1.3;
    emberBase[i * 3 + 2] = -14 + (i % 17) * 1.45;
  }
  const emberGeo = new THREE.BufferGeometry();
  emberGeo.setAttribute('position', new THREE.BufferAttribute(emberPos, 3));
  const emberMat = new THREE.PointsMaterial({ color: 0xffb848, size: 0.26, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending });
  scene.add(new THREE.Points(emberGeo, emberMat));

  const starCount = 220;
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i += 1) {
    const ang = (i * 137.5 * Math.PI) / 180;
    const rad = 24 + (i % 19) * 1.6;
    starPos[i * 3] = Math.cos(ang) * rad;
    starPos[i * 3 + 1] = 4.0 + (i % 21) * 1.1;
    starPos[i * 3 + 2] = -28 - (i % 15) * 1.5;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  scene.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xd0e6ff, size: 0.24, transparent: true, opacity: 0.68 })));

  const camPos = new THREE.Vector3(...CAMERA_PRESETS[0].pos);
  const camLook = new THREE.Vector3(...CAMERA_PRESETS[0].lookAt);
  const targetPos = new THREE.Vector3();
  const targetLook = new THREE.Vector3();

  function render(state, dt, instant = false) {
    const mode = LIGHTING_MODES[state.lightingMode] ?? LIGHTING_MODES.classic;
    const curMult = getMultiplier(state.rules);
    lightingRig.update(state, dt, instant);
    liveDmd.update(state);
    coreLens.update(curMult, mode);

    railNeonMat.color.setHex(mode.railGlow);
    railNeonMat.emissive.setHex(mode.railGlow);
    friezeMat.emissive.setHex(mode.sconceColor);
    thermalStripMat.emissive.setHex(state.lightingMode === 'multiball' ? 0x00f4ff : mode.sconceColor);
    backglassMat.emissive.setHex(
      state.lightingMode === 'multiball' ? 0xc2f2ff : state.lightingMode === 'overdrive' ? 0xffa858 : 0xfff0c8
    );

    // Animate Solar Gyro Crown Topper, Shoulder Sconces & Grounded Cathedral
    gyroOuter.rotation.z = state.time * 0.95;
    gyroOuter.rotation.x = Math.sin(state.time * 0.7) * 0.35;
    gyroInner.rotation.y = -state.time * 1.65;
    gyroInner.rotation.x = 0.55;
    topperCoreMat.emissive.setHex(mode.sconceColor);
    topperHaloMat.color.setHex(mode.sconceColor);
    sconceGlowMat.emissive.setHex(mode.sconceColor);
    sconceHaloMat.color.setHex(mode.sconceColor);
    archGlowMat.color.setHex(mode.sconceColor);
    shaftMat.color.setHex(mode.sconceColor);
    emberMat.color.setHex(state.lightingMode === 'multiball' ? 0x3cf4ff : mode.sconceColor);

    const posArr = emberGeo.attributes.position.array;
    for (let i = 0; i < emberCount; i += 1) {
      const yCycle = ((emberBase[i * 3 + 1] + state.time * (1.2 + (i % 5) * 0.3)) % 16) - 3.5;
      posArr[i * 3] = emberBase[i * 3] + Math.sin(state.time * 1.4 + i) * 0.35;
      posArr[i * 3 + 1] = yCycle;
      posArr[i * 3 + 2] = emberBase[i * 3 + 2];
    }
    emberGeo.attributes.position.needsUpdate = true;

    // Animate Hero Toy #1: 3D Multi-Ring Solar Astrolabe Core + 8 Sleek Metallic Brass Iris Petals!
    const openFrac = state.astrolabeOpen ?? 0.25;
    const spinRate = 1.4 + state.rules.heat * 4.0 + (state.rules.multiballActive ? 3.5 : 0);
    astrolabeRingA.rotation.x = Math.PI * 0.5 + 0.38 * Math.sin(state.time * 1.2);
    astrolabeRingA.rotation.z = state.time * spinRate * 0.55;
    astrolabeRingB.rotation.x = Math.PI * 0.5 - 0.45 * Math.cos(state.time * 1.5);
    astrolabeRingB.rotation.y = -state.time * spinRate * 0.85;

    const coreHex = state.lightingMode === 'multiball' ? 0x3cf8ff : state.lightingMode === 'overdrive' ? 0xff7c24 : 0xffbe42;
    lavaOrbMat.color.setHex(coreHex);
    lavaOrb.rotation.z = state.time * 1.2;
    coreAuraMat.color.setHex(state.lightingMode === 'multiball' ? 0xff2ad8 : state.lightingMode === 'overdrive' ? 0xff4808 : 0xff9a1c);
    coreAuraMat.opacity = 0.25 + openFrac * 0.48;
    corePlasmaMat.color.setHex(mode.accentColor);
    corePlasmaMat.emissive.setHex(mode.accentColor);
    for (let i = 0; i < irisPetals.length; i += 1) {
      const p = irisPetals[i];
      const rad = 1.36 + openFrac * 0.34;
      p.hinge.position.set(Math.cos(p.ang) * rad, 0.24, Math.sin(p.ang) * rad);
      p.hinge.rotation.z = -openFrac * 0.42;
    }

    // Animate Hero Toy #7: Pop-Up 3D Solar Titan Boss + 5 Orbiting Hexagonal Shield Plates + 3D HP Bar!
    const boss = state.boss;
    const bossPop = boss && boss.active ? boss.pop : 0;
    titanGroup.visible = bossPop > 0.04;
    titanGroup.position.y = -1.9 + bossPop * 2.18;
    titanGroup.rotation.y = Math.sin(state.time * 1.15) * 0.22;
    const bossGlowHex = state.lightingMode === 'multiball' ? 0x38f6ff : state.lightingMode === 'overdrive' ? 0xff480c : 0xffaa24;
    const hitBoost = boss ? boss.hitFlash * 2.4 : 0;
    titanCoreMat.emissive.setHex(bossGlowHex);
    titanCoreMat.emissiveIntensity = 2.2 + hitBoost;
    titanVisorMat.emissive.setHex(boss && boss.hitFlash > 0.2 ? 0xffffff : bossGlowHex);
    titanVisorMat.emissiveIntensity = 2.5 + hitBoost;
    shieldRimMat.color.setHex(state.lightingMode === 'overdrive' ? 0xff9a24 : 0x38f6ff);
    shieldRimMat.emissive.setHex(state.lightingMode === 'overdrive' ? 0xff6212 : 0x00e6ff);
    shieldRimMat.emissiveIntensity = 2.1 + hitBoost;
    bossHpTex.update(boss, state.lightingMode);
    // Hide redundant floating sprite during 0.4x Replay (top-right HUD chip already displays HP 2/5 cleanly!)
    bossHpSprite.visible = bossPop > 0.42 && !(state.replayStatus && state.replayStatus.active);

    const orbitRad = (geometry.boss ? geometry.boss.shieldOrbitR : 58) * WORLD_SCALE_X;
    for (let si = 0; si < titanShields.length; si += 1) {
      const sh = titanShields[si];
      const alive = Boolean(boss && boss.shields[si] && bossPop > 0.30);
      sh.visible = alive;
      if (alive) {
        const ang = boss.shieldAngle + (si / 5) * Math.PI * 2;
        const px = Math.cos(ang) * orbitRad;
        const pz = Math.sin(ang) * orbitRad;
        sh.position.set(px, 0.65 + bossPop * 0.62 + Math.sin(state.time * 3.2 + si) * 0.08, pz);
        sh.lookAt(coreGroup.localToWorld(new THREE.Vector3(px * 2, sh.position.y, pz * 2)));
      }
    }

    // Animate Upper Glass Gantry neon trim
    gantryNeonMat.color.setHex(state.lightingMode === 'overdrive' ? 0xffb838 : 0x38f6ff);
    gantryNeonMat.emissive.setHex(state.lightingMode === 'overdrive' ? 0xff7c18 : 0x18ecff);

    // Animate Hero Toy #2: Layered Liquid Molten Foundry Crucible Pour Stream + Ripples + Falling Droplets!
    const tiltAmt = state.crucibleTilt ?? 0.08;
    cruciblePivot.rotation.x = tiltAmt;
    const isMb = state.lightingMode === 'multiball';
    const pourHex = isMb ? 0x42f8ff : 0xffdf72;
    const sheathHex = isMb ? 0xff2ad8 : 0xff6a12;
    moltenPoolMat.color.setHex(pourHex);
    moltenPool.rotation.z = state.time * 0.9;
    crucibleAuraMat.color.setHex(sheathHex);
    const pourAlpha = tiltAmt > 0.22 ? Math.min(1.0, (tiltAmt - 0.18) * 2.4) : 0.0;
    pourCoreMat.color.setHex(isMb ? 0xd0ffff : 0xfff6be);
    pourCoreMat.opacity = pourAlpha * 0.95;
    pourSheathMat.color.setHex(sheathHex);
    pourSheathMat.opacity = pourAlpha * 0.68;
    const streamPulse = 1 + Math.sin(state.time * 14) * 0.08;
    pourCore.scale.set(streamPulse, 1, streamPulse);
    pourSheath.scale.set(1 + Math.cos(state.time * 11) * 0.12, 1, 1 + Math.cos(state.time * 11) * 0.12);
    splashPoolMat.color.setHex(pourHex);
    splashPoolMat.opacity = pourAlpha * 0.92;
    splashPool.rotation.z = -state.time * 1.4;
    splashRipples.forEach((rp) => {
      const cyc = (((state.time * 1.6 + rp.phase) % 1) + 1) % 1;
      rp.mesh.scale.setScalar(0.55 + cyc * 1.35);
      rp.mat.color.setHex(pourHex);
      rp.mat.opacity = pourAlpha * (1 - cyc) * 0.85;
    });
    magmaDrops.forEach((dr) => {
      const t = (((state.time * 1.85 + dr.phase) % 1) + 1) % 1;
      const pt = pourCurve.getPoint(t);
      dr.mesh.position.set(pt.x + Math.sin(t * 12 + dr.phase * 9) * 0.08, pt.y, pt.z);
      dr.mesh.scale.setScalar(0.8 + Math.sin(t * Math.PI) * 0.7);
      dr.mat.color.setHex(isMb ? 0x90ffff : 0xfff0a4);
      dr.mat.opacity = pourAlpha * 0.95;
    });

    // Animate Hero Toy #3: Crystal-Clear 3-Ball Glass & Brass Vault Lock Tube!
    const showLocked = state.rules.multiballActive ? 3 : Math.min(3, state.rules.lockedBalls);
    glassTubeMat.emissive.setHex(state.lightingMode === 'multiball' ? 0xff2ad4 : 0x00e8ff);
    lockedRingMat.color.setHex(state.lightingMode === 'multiball' ? 0xff4ae0 : 0x3cf8ff);
    for (let i = 0; i < lockedTubeBalls.length; i += 1) {
      lockedTubeBalls[i].visible = i < showLocked;
    }

    // Animate Dual Sky-Ramps
    rampVisuals.forEach((rv, i) => {
      const hex = i === 0 ? mode.rampLeft : mode.rampRight;
      rv.bedMat.color.setHex(hex);
      rv.bedMat.emissive.setHex(hex);
      rv.bedMat.emissiveIntensity = (state.lightingMode === 'classic' ? 0.36 : 0.72) + state.rampFlashes[i] * 1.3;
      rv.ledRailMat.color.setHex(hex);
      rv.chaseNodes.forEach((cn) => {
        const wave = 0.5 + 0.5 * Math.sin(state.time * 6.5 - cn.phase * 6.28);
        cn.mat.color.setHex(wave > 0.72 ? 0xffffff : hex);
        cn.mat.opacity = 0.45 + wave * 0.55;
        cn.mesh.scale.setScalar(0.8 + wave * 0.55);
      });
    });

    bumperEntries.forEach((be, i) => {
      const fl = state.bumperFlashes[i];
      const hex = mode.bumperColors[i % mode.bumperColors.length];
      be.glowMat.color.setHex(hex);
      be.glowMat.emissive.setHex(hex);
      be.glowMat.emissiveIntensity = 1.45 + fl * 1.6;
      be.capMat.emissive.setHex(hex);
      be.capMat.emissiveIntensity = 0.14 + fl * 0.24;
      be.floorHaloMat.color.setHex(hex);
      be.floorHaloMat.opacity = 0.26 + fl * 0.18;
      const sc = 1 + fl * 0.12;
      be.grp.scale.set(sc, 1 + fl * 0.15, sc);
    });

    slingVisuals.forEach((sv, i) => {
      const fl = state.slingFlashes[i];
      sv.sMat.emissive.setHex(mode.accentColor);
      sv.sMat.emissiveIntensity = 0.05 + fl * 0.95;
      sv.bandMat.emissive.setHex(mode.accentColor);
      sv.bandMat.emissiveIntensity = 1.45 + fl * 2.0;
      sv.ram.position.x = 0.36 + fl * 0.34; // Reciprocating brass hydraulic piston kick!
    });

    dropMeshes.forEach((dm, i) => {
      dm.mesh.position.y = state.dropTargetsDown[i] ? -0.26 : 0.39;
      const dHex = state.lightingMode === 'multiball' ? 0xff1ed6 : 0xff3c10;
      dm.mat.color.setHex(dHex);
      dm.mat.emissive.setHex(dHex);
      dm.mat.emissiveIntensity = state.dropTargetsDown[i] ? 0.1 : 2.6;
    });
    standupMeshes.forEach((sm, i) => {
      sm.mat.emissiveIntensity = state.standupLit[i] ? 2.6 : 1.1;
    });

    spinnerPlate.rotation.x = state.spinner.angle;
    vaultCore.rotation.z = state.time * 4.4;
    vaultCoreMat.color.setHex(state.lightingMode === 'multiball' ? 0xff4ad8 : 0x2cf4ff);
    vaultCoreMat.emissive.setHex(state.lightingMode === 'multiball' ? 0xff4ad8 : 0x2cf4ff);

    const raise = state.centerPost ? state.centerPost.raised : 0;
    cpPylon.position.y = -0.36 + raise * 0.72;
    cpCap.position.y = 0.02 + raise * 0.70;
    cpMat.emissiveIntensity = 1.3 + raise * (1.8 + (state.centerPost?.flash ?? 0) * 2.0);
    cpHaloMat.opacity = raise * (0.62 + 0.18 * Math.sin(state.time * 9));

    for (let i = 0; i < flipperPivots.length; i += 1) {
      const fp = flipperPivots[i];
      const fl = state.flippers[i];
      const pivW = toWorld(fp.def.pivotX, fp.def.pivotY, 0);
      const tipW = toWorld(
        fp.def.pivotX + Math.cos(fl.angle) * fp.def.length,
        fp.def.pivotY + Math.sin(fl.angle) * fp.def.length,
        0
      );
      fp.pivot.rotation.y = -Math.atan2(tipW.z - pivW.z, tipW.x - pivW.x);
      fp.pivot.scale.x = pivW.distanceTo(tipW) / fp.baseLen;
      fp.fanMat.opacity = fl.pressed || Math.abs(fl.omega) > 5 ? 0.44 : 0.0;
    }

    const pull = state.plunger.pull;
    springCoil.scale.z = Math.max(0.32, 1 - pull * 0.64);
    const shiftZ = pull * geometry.plunger.maxPull * WORLD_SCALE_Z;
    plungerRod.position.z = -0.7 + shiftZ;
    plungerTip.position.z = -1.82 + shiftZ;
    plungerKnob.position.z = 0.54 + shiftZ;

    rolloverHalos.forEach((m, i) => { m.opacity = state.rolloverLit[i] ? 0.90 : 0.0; });
    lockHalos.forEach((m, i) => {
      const lit = state.rules.multiballActive || state.rules.lockedBalls > i;
      m.color.setHex(state.rules.multiballActive ? 0xff4ad8 : 0x2cf4ff);
      m.opacity = lit ? 0.92 : 0.0;
    });
    multHalos.forEach((m, i) => { m.opacity = curMult >= MULTIPLIER_STEPS[i + 1] ? 0.88 : 0.0; });
    const saveLit = state.ballSaveTimer > 0 && !state.tilted && (state.ballSaveTimer > 3.5 || Math.sin(state.time * 18) > 0);
    ballSaveHalo.opacity = saveLit ? 0.94 : 0.0;

    const activeBalls = state.balls.filter((b) => b.active);
    for (let i = 0; i < ballPool.length; i += 1) {
      const slot = ballPool[i];
      if (i < activeBalls.length) {
        const b = activeBalls[i];
        const bp = toWorld(b.x, b.y, b.z + BALL_RADIUS * 1.24);
        slot.mesh.position.copy(bp);
        slot.mesh.visible = true;

        const trailHex = b.z > 8 ? mode.rampLeft : state.lightingMode === 'multiball' ? (i % 2 === 0 ? 0x00f6ff : 0xff3ee0) : mode.accentColor;
        slot.rimMesh.position.set(bp.x, Math.max(0.04, bp.y - visualBallR * 0.95), bp.z);
        slot.rimMat.color.setHex(trailHex);
        slot.rimMesh.visible = true;

        for (let t = 0; t < slot.trailDots.length; t += 1) {
          const td = slot.trailDots[t];
          const srcIdx = t * 2 + 1;
          if (srcIdx < b.trail.length) {
            const tp = toWorld(b.trail[srcIdx].x, b.trail[srcIdx].y, b.trail[srcIdx].z + BALL_RADIUS * 1.15);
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
        const rad = (r.startR + (r.endR - r.startR) * (1 - Math.pow(1 - f, 2))) * WORLD_SCALE_X;
        const pos = toWorld(r.x, r.y, r.z);
        rp.mesh.position.set(pos.x, pos.y + 0.08, pos.z);
        rp.mesh.scale.set(rad, rad, 1);
        rp.mat.color.setHex(r.color);
        rp.mat.opacity = (1 - f) * 0.44;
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
        sp.mesh.position.copy(toWorld(s.x, s.y, s.z));
        sp.mesh.scale.setScalar(1.35 - f * 0.85);
        sp.mat.color.setHex(s.color);
        sp.mat.opacity = 1 - f;
        sp.mesh.visible = true;
      } else {
        sp.mesh.visible = false;
      }
    }

    // Update 3D Replay Trajectory Arc Ribbon & Impact Starburst when 0.4x Replay is active!
    const rActive = Boolean(state.replayStatus && state.replayStatus.active && state.replayArc && state.replayArc.length >= 3);
    replayArcGroup.visible = rActive;
    if (rActive) {
      const arc = state.replayArc;
      const sig = `${arc.length}_${Math.round(arc[0].x)}_${Math.round(arc[arc.length - 1].x)}_${Math.round(arc[arc.length - 1].y)}`;
      if (sig !== lastArcSig) {
        lastArcSig = sig;
        if (replayCoreMesh) { replayArcGroup.remove(replayCoreMesh); replayCoreMesh.geometry.dispose(); }
        if (replayHaloMesh) { replayArcGroup.remove(replayHaloMesh); replayHaloMesh.geometry.dispose(); }
        const pts3 = arc.map((p) => toWorld(p.x, p.y, (p.z ?? 12) + BALL_RADIUS * 1.15));
        const curve = new THREE.CatmullRomCurve3(pts3);
        replayCoreMesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 36, 0.16, 10, false), replayCoreMat);
        replayHaloMesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 36, 0.36, 12, false), replayHaloMat);
        replayArcGroup.add(replayCoreMesh, replayHaloMesh);
      }
      const imp = state.replayStatus.impact;
      impactStar.visible = Boolean(imp);
      if (imp) {
        impactStar.position.copy(toWorld(imp.x, imp.y, (imp.z ?? 28) + 8));
        impactStar.rotation.y = state.time * 2.2;
        impactBurstRing.scale.setScalar(0.95 + Math.sin(state.time * 12) * 0.14);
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

    const bloomStr = state.lightingMode === 'multiball' ? 0.74 : state.lightingMode === 'overdrive' ? 0.68 : 0.54;
    const bloomExp = state.lightingMode === 'overdrive' ? 1.18 : 1.15;
    bloom.render(scene, camera, bloomStr, bloomExp);
  }

  function resize(cssW, cssH) {
    renderer.setSize(Math.max(1, cssW), Math.max(1, cssH), false);
    bloom.resize(Math.max(1, cssW), Math.max(1, cssH));
    camera.aspect = Math.max(1, cssW) / Math.max(1, cssH);
    camera.updateProjectionMatrix();
  }

  return { render, resize };
}
