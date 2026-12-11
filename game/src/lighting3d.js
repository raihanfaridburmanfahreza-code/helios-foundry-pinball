// Dynamic 3D scene lighting controller: high-contrast directional GI, Tesla-coil bumper pools,
// Crucible Automaton molten pour light, Astrolabe Iris plasma pit light, MAG-POST glow,
// under-apron spotlight, grounded Cathedral uplights, and dramatic 3-mode HDR lighting shifts.

import * as THREE from '../vendor/three.min.js';
import { LIGHTING_MODES, PLAYFIELD_CENTER_X } from './config.js';

export function createLightingRig(scene, playfieldGroup, toWorldFn, geometry) {
  const init = LIGHTING_MODES.classic;
  scene.background = new THREE.Color(init.bgHex);
  scene.fog = new THREE.FogExp2(init.fogHex, 0.015);

  const hemi = new THREE.HemisphereLight(init.hemiSky, init.hemiGround, init.hemiInt);
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight(init.keyColor, init.keyInt);
  keyLight.position.set(6.5, 25, 11.5);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.camera.near = 6;
  keyLight.shadow.camera.far = 56;
  keyLight.shadow.camera.left = -15;
  keyLight.shadow.camera.right = 15;
  keyLight.shadow.camera.top = 16;
  keyLight.shadow.camera.bottom = -16;
  keyLight.shadow.bias = -0.0005;
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(init.rimColor, init.rimInt);
  rimLight.position.set(-14, 12, -10);
  scene.add(rimLight);

  const deckLight = new THREE.PointLight(init.accentColor, init.accentInt * 9.5, 30, 1.45);
  deckLight.position.set(0, 6.4, 1.5);
  playfieldGroup.add(deckLight);

  // Warm crimson-amber spotlight illuminating Brass Flippers, Piston Slings & Molten Grates!
  const apronSpot = new THREE.PointLight(0xff6a22, 18.5, 14.5, 1.5);
  apronSpot.position.copy(toWorldFn(PLAYFIELD_CENTER_X, 790, 74));
  playfieldGroup.add(apronSpot);

  const dropGlowLight = new THREE.PointLight(0xff4218, 9.0, 9.5, 1.6);
  dropGlowLight.position.copy(toWorldFn(66, 495, 28));
  playfieldGroup.add(dropGlowLight);

  // 3 Sculpted Tesla-Coil Bumper PointLights
  const bumperLights = geometry.bumpers.map((b, i) => {
    const pos = toWorldFn(b.x, b.y, 28);
    const light = new THREE.PointLight(init.bumperColors[i], 8.5, 12.5, 1.4);
    light.position.set(pos.x, pos.y + 0.55, pos.z);
    playfieldGroup.add(light);
    return light;
  });

  // Astrolabe Molten Crucible Pit Light (intensifies as the 8 brass iris petals open!)
  const coreLight = new THREE.PointLight(0xff8418, 10.5, 12.5, 1.35);
  coreLight.position.copy(toWorldFn(PLAYFIELD_CENTER_X, 505, 30));
  playfieldGroup.add(coreLight);

  // Upper-Deck Tilting Molten Foundry Crucible Spotlight + Glass Vault Lock Tube Internal Light
  const crucibleLight = new THREE.PointLight(0xffa024, 14.0, 12.5, 1.4);
  crucibleLight.position.copy(toWorldFn(PLAYFIELD_CENTER_X, 92, 46));
  playfieldGroup.add(crucibleLight);

  const vaultTubeLight = new THREE.PointLight(0x4cf8ff, 12.0, 9.5, 1.4);
  vaultTubeLight.position.copy(toWorldFn(122, 178, 52));
  playfieldGroup.add(vaultTubeLight);

  // V5 Elevated Upper Glass Gantry + 3rd Upper Flipper & Solar Titan Boss Reactor Lights!
  const gantryLight = new THREE.PointLight(0x2cf6ff, 13.5, 10.5, 1.4);
  gantryLight.position.copy(toWorldFn(406, 428, 56));
  playfieldGroup.add(gantryLight);

  const bossLight = new THREE.PointLight(0xff841c, 15.0, 14.0, 1.35);
  bossLight.position.copy(toWorldFn(PLAYFIELD_CENTER_X, 505, 76));
  playfieldGroup.add(bossLight);

  // Center MAG-POST Cyan Shield Light
  const postLight = new THREE.PointLight(0x00f4ff, 8.5, 8.0, 1.5);
  postLight.position.copy(toWorldFn(geometry.centerPost.x, geometry.centerPost.y, 22));
  playfieldGroup.add(postLight);

  // Twin Shoulder Sconces + Grounded Cathedral Pillar Uplights
  const sconceLights = [-1, 1].map((side) => {
    const lt = new THREE.PointLight(init.sconceColor, 18, 22, 1.35);
    lt.position.set(side * 9.8, 3.8, -10.8);
    playfieldGroup.add(lt);
    return lt;
  });

  const cathedralLights = [-1, 1].map((side) => {
    const lt = new THREE.PointLight(init.sconceColor, 16, 15, 1.7);
    lt.position.set(side * 13.5, 1.5, -2.5);
    scene.add(lt);
    return lt;
  });

  const ballLight = new THREE.PointLight(0xffe69c, 8.5, 9.0, 1.5);
  playfieldGroup.add(ballLight);

  const targetBg = new THREE.Color();
  const targetFog = new THREE.Color();
  const targetHemiSky = new THREE.Color();
  const targetHemiGnd = new THREE.Color();
  const targetKey = new THREE.Color();
  const targetRim = new THREE.Color();
  const targetAccent = new THREE.Color();
  const targetSconce = new THREE.Color();
  const tmpCol = new THREE.Color();

  function update(state, dt, instant = false) {
    const mode = LIGHTING_MODES[state.lightingMode] ?? LIGHTING_MODES.classic;
    const blend = instant ? 1 : Math.min(1, dt * 4.8);

    targetBg.setHex(mode.bgHex);
    targetFog.setHex(mode.fogHex);
    targetHemiSky.setHex(mode.hemiSky);
    targetHemiGnd.setHex(mode.hemiGround);
    targetKey.setHex(mode.keyColor);
    targetRim.setHex(mode.rimColor);
    targetAccent.setHex(mode.accentColor);
    targetSconce.setHex(mode.sconceColor);

    scene.background.lerp(targetBg, blend);
    scene.fog.color.lerp(targetFog, blend);
    hemi.color.lerp(targetHemiSky, blend);
    hemi.groundColor.lerp(targetHemiGnd, blend);
    hemi.intensity += (mode.hemiInt - hemi.intensity) * blend;

    keyLight.color.lerp(targetKey, blend);
    keyLight.intensity += (mode.keyInt - keyLight.intensity) * blend;

    const pulse = state.lightingMode === 'multiball'
      ? 1 + 0.24 * Math.sin(state.time * 9.5)
      : state.lightingMode === 'overdrive'
        ? 1 + 0.18 * Math.sin(state.time * 6.5)
        : 1 + 0.05 * Math.sin(state.time * 3.0);

    rimLight.color.lerp(targetRim, blend);
    rimLight.intensity += (mode.rimInt * pulse - rimLight.intensity) * blend;

    deckLight.color.lerp(targetAccent, blend);
    deckLight.intensity += (mode.accentInt * (state.lightingMode === 'classic' ? 9.5 : 15.5) * pulse - deckLight.intensity) * blend;

    const apHex = state.lightingMode === 'multiball' ? 0xff28dc : state.lightingMode === 'overdrive' ? 0xff2c04 : 0xff6e1e;
    tmpCol.setHex(apHex);
    apronSpot.color.lerp(tmpCol, blend);
    apronSpot.intensity = 18.5 * pulse;

    dropGlowLight.color.setHex(state.lightingMode === 'multiball' ? 0xff22d8 : 0xff4c12);
    dropGlowLight.intensity = 9.2 * pulse;

    const openBoost = 1 + (state.astrolabeOpen ?? 0.2) * 1.4;
    coreLight.color.setHex(state.lightingMode === 'multiball' ? 0x00f4ff : state.lightingMode === 'overdrive' ? 0xff4804 : 0xffa624);
    coreLight.intensity = 9.0 * openBoost * pulse;

    crucibleLight.color.setHex(state.lightingMode === 'multiball' ? 0xff2ed8 : 0xffa020);
    crucibleLight.intensity = (12 + (state.crucibleTilt ?? 0) * 18) * pulse;
    vaultTubeLight.color.setHex(state.lightingMode === 'multiball' ? 0xff4ae0 : 0x42f8ff);
    vaultTubeLight.intensity = 12 * pulse;
    gantryLight.color.setHex(state.lightingMode === 'overdrive' ? 0xffa832 : 0x2cf6ff);
    gantryLight.intensity = 13.5 * pulse;
    const bossPop = state.boss ? state.boss.pop : 0.7;
    const bossFlash = state.boss ? state.boss.hitFlash : 0;
    bossLight.color.setHex(state.lightingMode === 'multiball' ? 0x38f6ff : state.lightingMode === 'overdrive' ? 0xff4808 : 0xffa428);
    bossLight.intensity = bossPop * (13.0 + bossFlash * 22.0) * pulse;

    postLight.intensity = state.centerPost ? state.centerPost.raised * (8.5 + state.centerPost.flash * 10) : 0;

    for (let i = 0; i < sconceLights.length; i += 1) {
      sconceLights[i].color.lerp(targetSconce, blend);
      sconceLights[i].intensity = 18 * pulse;
    }
    for (let i = 0; i < cathedralLights.length; i += 1) {
      const pHex = state.lightingMode === 'multiball' ? (i === 0 ? 0x00e8ff : 0xff2ad4) : mode.sconceColor;
      tmpCol.setHex(pHex);
      cathedralLights[i].color.lerp(tmpCol, blend);
      cathedralLights[i].intensity = 16 * pulse;
    }

    for (let i = 0; i < bumperLights.length; i += 1) {
      const fl = state.bumperFlashes[i];
      tmpCol.setHex(mode.bumperColors[i % mode.bumperColors.length]);
      bumperLights[i].color.lerp(tmpCol, blend);
      bumperLights[i].intensity = 8.0 + fl * 18.0 + (state.lightingMode !== 'classic' ? 2.0 * pulse : 0);
    }

    const lead = state.balls.find((b) => b.active);
    if (lead) {
      ballLight.position.copy(toWorldFn(lead.x, lead.y, lead.z + 24));
      ballLight.color.setHex(state.lightingMode === 'multiball' ? 0x42f6ff : mode.accentColor);
      ballLight.intensity = 8.8;
    } else {
      ballLight.intensity = 0;
    }
  }

  return { update, bumperLights };
}
