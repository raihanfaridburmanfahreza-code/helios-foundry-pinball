// Dynamic 3D scene lighting controller: high-contrast directional GI, real-time bumper
// PointLight pools, active ball moving light, and dramatic Classic / Overdrive / Multiball shifts.

import * as THREE from '../vendor/three.min.js';
import { LIGHTING_MODES } from './config.js';

export function createLightingRig(scene, playfieldGroup, toWorldFn, geometry) {
  const init = LIGHTING_MODES.classic;
  scene.background = new THREE.Color(init.bgHex);
  scene.fog = new THREE.FogExp2(init.fogHex, 0.022);

  const hemi = new THREE.HemisphereLight(init.hemiSky, init.hemiGround, init.hemiInt);
  scene.add(hemi);

  // Main shadow-casting overhead studio key light
  const keyLight = new THREE.DirectionalLight(init.keyColor, init.keyInt);
  keyLight.position.set(6.5, 25, 11.5);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.camera.near = 6;
  keyLight.shadow.camera.far = 52;
  keyLight.shadow.camera.left = -12;
  keyLight.shadow.camera.right = 12;
  keyLight.shadow.camera.top = 15;
  keyLight.shadow.camera.bottom = -15;
  keyLight.shadow.bias = -0.0005;
  scene.add(keyLight);

  // Sculpting opposite-side rim light
  const rimLight = new THREE.DirectionalLight(init.rimColor, init.rimInt);
  rimLight.position.set(-13, 12, -10);
  scene.add(rimLight);

  // Warm GI spotlight focused on the mid-lower playfield & flippers
  const deckLight = new THREE.PointLight(init.accentColor, init.accentInt * 10, 32, 1.35);
  deckLight.position.set(0, 6.8, 3.4);
  playfieldGroup.add(deckLight);

  // 3 Real-Time Pop Bumper PointLights (saturated jewel light pools reflecting off glossy navy deck!)
  const bumperLights = geometry.bumpers.map((b, i) => {
    const pos = toWorldFn(b.x, b.y, 24);
    const light = new THREE.PointLight(init.bumperColors[i], 6.5, 10.5, 1.45);
    light.position.set(pos.x, pos.y + 0.55, pos.z);
    playfieldGroup.add(light);
    return light;
  });

  // Reactor Vault energy PointLight
  const lvPos = toWorldFn(geometry.lockVault.x, geometry.lockVault.y, 18);
  const vaultLight = new THREE.PointLight(0x2cf2ff, 5.2, 8.5, 1.45);
  vaultLight.position.set(lvPos.x, lvPos.y + 0.4, lvPos.z);
  playfieldGroup.add(vaultLight);

  // Live moving PointLight tracking the lead active chrome ball!
  const ballLight = new THREE.PointLight(0xffe49c, 6.5, 8.0, 1.5);
  ballLight.position.set(0, 1.5, 0);
  playfieldGroup.add(ballLight);

  // Soft wide ambient under-cabinet glow on the dark arcade studio floor
  const floorGlowLight = new THREE.PointLight(init.rimColor, 18, 34, 1.4);
  floorGlowLight.position.set(0, 1.2, -1.5);
  scene.add(floorGlowLight);

  const targetBg = new THREE.Color();
  const targetFog = new THREE.Color();
  const targetHemiSky = new THREE.Color();
  const targetHemiGnd = new THREE.Color();
  const targetKey = new THREE.Color();
  const targetRim = new THREE.Color();
  const targetAccent = new THREE.Color();
  const tmpCol = new THREE.Color();

  function update(state, dt, instant = false) {
    const mode = LIGHTING_MODES[state.lightingMode] ?? LIGHTING_MODES.classic;
    const blend = instant ? 1 : Math.min(1, dt * 4.5);

    targetBg.setHex(mode.bgHex);
    targetFog.setHex(mode.fogHex);
    targetHemiSky.setHex(mode.hemiSky);
    targetHemiGnd.setHex(mode.hemiGround);
    targetKey.setHex(mode.keyColor);
    targetRim.setHex(mode.rimColor);
    targetAccent.setHex(mode.accentColor);

    scene.background.lerp(targetBg, blend);
    scene.fog.color.lerp(targetFog, blend);
    hemi.color.lerp(targetHemiSky, blend);
    hemi.groundColor.lerp(targetHemiGnd, blend);
    hemi.intensity += (mode.hemiInt - hemi.intensity) * blend;

    keyLight.color.lerp(targetKey, blend);
    keyLight.intensity += (mode.keyInt - keyLight.intensity) * blend;

    const pulse = state.lightingMode === 'multiball'
      ? 1 + 0.25 * Math.sin(state.time * 9.5)
      : state.lightingMode === 'overdrive'
        ? 1 + 0.18 * Math.sin(state.time * 6.5)
        : 1;

    rimLight.color.lerp(targetRim, blend);
    rimLight.intensity += (mode.rimInt * pulse - rimLight.intensity) * blend;

    deckLight.color.lerp(targetAccent, blend);
    deckLight.intensity += (mode.accentInt * 10 * pulse - deckLight.intensity) * blend;

    for (let i = 0; i < bumperLights.length; i += 1) {
      const fl = state.bumperFlashes[i];
      tmpCol.setHex(mode.bumperColors[i % mode.bumperColors.length]);
      bumperLights[i].color.lerp(tmpCol, blend);
      bumperLights[i].intensity = 5.5 + fl * 17.0 + (state.lightingMode !== 'classic' ? 1.5 * pulse : 0);
    }

    vaultLight.color.setHex(state.lightingMode === 'multiball' ? 0xff4ad8 : 0x2cf2ff);
    vaultLight.intensity = (state.rules.lockLit || state.rules.multiballActive ? 6.8 : 2.5) * pulse;

    const lead = state.balls.find((b) => b.active);
    if (lead) {
      const bp = toWorldFn(lead.x, lead.y, lead.z + 24);
      ballLight.position.copy(bp);
      ballLight.color.setHex(state.lightingMode === 'multiball' ? 0x3cf4ff : mode.accentColor);
      ballLight.intensity = 7.5;
    } else {
      ballLight.intensity = 0;
    }

    const floorHex = state.lightingMode === 'multiball' ? 0xc028ff : state.lightingMode === 'overdrive' ? 0xff4c14 : 0x18b89c;
    tmpCol.setHex(floorHex);
    floorGlowLight.color.lerp(tmpCol, blend);
    floorGlowLight.intensity = 18 * pulse;
  }

  return { update, bumperLights };
}
