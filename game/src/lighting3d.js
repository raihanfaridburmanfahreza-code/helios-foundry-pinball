// Dynamic 3D scene lighting controller: high-contrast directional GI, turbine bumper pools,
// shoulder plasma sconces, Solar Reactor Core + MAG-POST glow, under-apron spotlight,
// flanking Tesla Arc Pylon pools, and dramatic Classic / Overdrive / Multiball lighting shifts.

import * as THREE from '../vendor/three.min.js';
import { LIGHTING_MODES, PLAYFIELD_CENTER_X } from './config.js';

export function createLightingRig(scene, playfieldGroup, toWorldFn, geometry) {
  const init = LIGHTING_MODES.classic;
  scene.background = new THREE.Color(init.bgHex);
  scene.fog = new THREE.FogExp2(init.fogHex, 0.0155);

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

  // Warm GI deck light + intense crimson-amber under-apron spotlight + left drop-target glow
  const deckLight = new THREE.PointLight(init.accentColor, init.accentInt * 9.5, 30, 1.45);
  deckLight.position.set(0, 6.4, 1.5);
  playfieldGroup.add(deckLight);

  const apronSpot = new THREE.PointLight(0xff6a22, 16.5, 13.5, 1.55);
  const apPos = toWorldFn(PLAYFIELD_CENTER_X, 790, 72);
  apronSpot.position.copy(apPos);
  playfieldGroup.add(apronSpot);

  const dropGlowLight = new THREE.PointLight(0xff4218, 8.5, 9.5, 1.6);
  dropGlowLight.position.copy(toWorldFn(66, 495, 28));
  playfieldGroup.add(dropGlowLight);

  // 3 Real-Time Chrome Turbine Pop Bumper PointLights
  const bumperLights = geometry.bumpers.map((b, i) => {
    const pos = toWorldFn(b.x, b.y, 26);
    const light = new THREE.PointLight(init.bumperColors[i], 8.0, 12.0, 1.4);
    light.position.set(pos.x, pos.y + 0.55, pos.z);
    playfieldGroup.add(light);
    return light;
  });

  // Rotating Solar Reactor Core centerpiece light + Center MAG-POST cyan shield light
  const corePos = toWorldFn(PLAYFIELD_CENTER_X, 505, 26);
  const coreLight = new THREE.PointLight(init.accentColor, 8.5, 11.5, 1.4);
  coreLight.position.copy(corePos);
  playfieldGroup.add(coreLight);

  const cpPos = toWorldFn(geometry.centerPost.x, geometry.centerPost.y, 22);
  const postLight = new THREE.PointLight(0x00f4ff, 7.5, 7.5, 1.5);
  postLight.position.copy(cpPos);
  playfieldGroup.add(postLight);

  // Twin Shoulder Plasma Sconce PointLights illuminating backbox, Gyro Crown & upper rails
  const sconceLights = [-1, 1].map((side) => {
    const lt = new THREE.PointLight(init.sconceColor, 18, 22, 1.35);
    lt.position.set(side * 9.8, 3.8, -10.8);
    playfieldGroup.add(lt);
    return lt;
  });

  // Tight radial floor pools beneath the dark Art-Deco lanterns (keeps floor deep obsidian!)
  const pylonFloorLights = [-1, 1].map((side) => {
    const lt = new THREE.PointLight(init.sconceColor, 14, 11.5, 1.9);
    lt.position.set(side * 12.6, 0.2, 4.5);
    scene.add(lt);
    return lt;
  });

  // Lead chrome ball live moving PointLight
  const ballLight = new THREE.PointLight(0xffe69c, 8.0, 8.5, 1.5);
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

    const apHex = state.lightingMode === 'multiball' ? 0xff28dc : state.lightingMode === 'overdrive' ? 0xff2804 : 0xff6a1e;
    tmpCol.setHex(apHex);
    apronSpot.color.lerp(tmpCol, blend);
    apronSpot.intensity = 17.5 * pulse;

    dropGlowLight.color.setHex(state.lightingMode === 'multiball' ? 0xff22d8 : 0xff4c12);
    dropGlowLight.intensity = 9.0 * pulse;

    coreLight.color.lerp(targetAccent, blend);
    coreLight.intensity = (8.5 + state.rules.heat * 8.0) * pulse;

    postLight.intensity = state.centerPost ? state.centerPost.raised * (8.5 + state.centerPost.flash * 10) : 0;

    for (let i = 0; i < sconceLights.length; i += 1) {
      sconceLights[i].color.lerp(targetSconce, blend);
      sconceLights[i].intensity = 18 * pulse;
    }
    for (let i = 0; i < pylonFloorLights.length; i += 1) {
      const pHex = state.lightingMode === 'multiball' ? (i === 0 ? 0x00e8ff : 0xff2ad4) : mode.sconceColor;
      tmpCol.setHex(pHex);
      pylonFloorLights[i].color.lerp(tmpCol, blend);
      pylonFloorLights[i].intensity = 15 * pulse;
    }

    for (let i = 0; i < bumperLights.length; i += 1) {
      const fl = state.bumperFlashes[i];
      tmpCol.setHex(mode.bumperColors[i % mode.bumperColors.length]);
      bumperLights[i].color.lerp(tmpCol, blend);
      bumperLights[i].intensity = 7.2 + fl * 18.0 + (state.lightingMode !== 'classic' ? 1.8 * pulse : 0);
    }

    const lead = state.balls.find((b) => b.active);
    if (lead) {
      ballLight.position.copy(toWorldFn(lead.x, lead.y, lead.z + 24));
      ballLight.color.setHex(state.lightingMode === 'multiball' ? 0x42f6ff : mode.accentColor);
      ballLight.intensity = 8.5;
    } else {
      ballLight.intensity = 0;
    }
  }

  return { update, bumperLights };
}
