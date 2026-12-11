// 100% Authored Custom WebGL2 2-Pass HDR Bloom Pipeline over THREE.WebGLRenderTarget:
// Linear HalfFloat scene capture -> soft-knee luminance bright-pass -> separable 9-tap H/V
// Gaussian blur -> HDR additive composite + ACES Filmic tone mapping (zero external addons).

import * as THREE from '../vendor/three.min.js';

const FULLSCREEN_VERT = `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}`;

const BRIGHT_PASS_FRAG = `
precision highp float;
uniform sampler2D uScene;
uniform float uThreshold;
uniform float uKnee;
varying vec2 vUv;
void main() {
  vec3 c = texture2D(uScene, vUv).rgb;
  float lum = dot(c, vec3(0.2126, 0.7152, 0.0722));
  float rq = clamp(lum - uThreshold + uKnee, 0.0, 2.0 * uKnee);
  rq = (rq * rq) / max(4.0 * uKnee, 1e-4);
  float w = max(rq, lum - uThreshold) / max(lum, 1e-4);
  gl_FragColor = vec4(max(c * w, vec3(0.0)), 1.0);
}`;

const GAUSS_BLUR_FRAG = `
precision highp float;
uniform sampler2D uInput;
uniform vec2 uStep;
varying vec2 vUv;
void main() {
  vec3 sum = texture2D(uInput, vUv).rgb * 0.227027;
  sum += texture2D(uInput, vUv + uStep * 1.384615).rgb * 0.316216;
  sum += texture2D(uInput, vUv - uStep * 1.384615).rgb * 0.316216;
  sum += texture2D(uInput, vUv + uStep * 3.230769).rgb * 0.070270;
  sum += texture2D(uInput, vUv - uStep * 3.230769).rgb * 0.070270;
  gl_FragColor = vec4(sum, 1.0);
}`;

const COMPOSITE_FRAG = `
precision highp float;
uniform sampler2D uScene;
uniform sampler2D uBloom;
uniform float uStrength;
uniform float uExposure;
varying vec2 vUv;

vec3 acesFilm(vec3 x) {
  const float a = 2.51;
  const float b = 0.03;
  const float c = 2.43;
  const float d = 0.59;
  const float e = 0.14;
  return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
}

void main() {
  vec3 base = texture2D(uScene, vUv).rgb;
  vec3 glow = texture2D(uBloom, vUv).rgb * uStrength;
  vec3 hdr = (base + glow) * uExposure;
  vec3 mapped = acesFilm(hdr);
  gl_FragColor = vec4(pow(mapped, vec3(1.0 / 2.2)), 1.0);
}`;

export function createHdrBloomPipeline(renderer, width, height) {
  const gl = renderer.getContext();
  const isWebGL2 = typeof WebGL2RenderingContext !== 'undefined' && gl instanceof WebGL2RenderingContext;
  const hasFloatExt = isWebGL2
    ? Boolean(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'))
    : Boolean(gl.getExtension('OES_texture_half_float'));
  const rtType = hasFloatExt ? THREE.HalfFloatType : THREE.UnsignedByteType;
  const hdrThreshold = hasFloatExt ? 0.94 : 0.76;

  function makeRT(w, h, useDepth = false) {
    return new THREE.WebGLRenderTarget(Math.max(2, w), Math.max(2, h), {
      type: rtType,
      format: THREE.RGBAFormat,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      depthBuffer: useDepth,
      stencilBuffer: false,
    });
  }

  let rtW = Math.max(2, Math.floor(width));
  let rtH = Math.max(2, Math.floor(height));
  let sceneRT = makeRT(rtW, rtH, true);
  let blurRT1 = makeRT(rtW >> 1, rtH >> 1, false);
  let blurRT2 = makeRT(rtW >> 1, rtH >> 1, false);

  const postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const quadGeo = new THREE.PlaneGeometry(2, 2);

  const brightMat = new THREE.ShaderMaterial({
    vertexShader: FULLSCREEN_VERT,
    fragmentShader: BRIGHT_PASS_FRAG,
    uniforms: {
      uScene: { value: sceneRT.texture },
      uThreshold: { value: hdrThreshold },
      uKnee: { value: 0.28 },
    },
    depthTest: false,
    depthWrite: false,
  });

  const blurMat = new THREE.ShaderMaterial({
    vertexShader: FULLSCREEN_VERT,
    fragmentShader: GAUSS_BLUR_FRAG,
    uniforms: {
      uInput: { value: blurRT1.texture },
      uStep: { value: new THREE.Vector2(1 / Math.max(2, rtW >> 1), 0) },
    },
    depthTest: false,
    depthWrite: false,
  });

  const compMat = new THREE.ShaderMaterial({
    vertexShader: FULLSCREEN_VERT,
    fragmentShader: COMPOSITE_FRAG,
    uniforms: {
      uScene: { value: sceneRT.texture },
      uBloom: { value: blurRT1.texture },
      uStrength: { value: 0.62 },
      uExposure: { value: 1.18 },
    },
    depthTest: false,
    depthWrite: false,
  });

  const postScene = new THREE.Scene();
  const quadMesh = new THREE.Mesh(quadGeo, brightMat);
  postScene.add(quadMesh);

  function resize(w, h) {
    const dpr = renderer.getPixelRatio();
    const nw = Math.max(2, Math.floor(w * dpr));
    const nh = Math.max(2, Math.floor(h * dpr));
    if (nw === rtW && nh === rtH) return;
    rtW = nw;
    rtH = nh;
    sceneRT.setSize(rtW, rtH);
    blurRT1.setSize(Math.max(2, rtW >> 1), Math.max(2, rtH >> 1));
    blurRT2.setSize(Math.max(2, rtW >> 1), Math.max(2, rtH >> 1));
  }

  function render(scene, camera, strength = 0.62, exposure = 1.18) {
    const prevTone = renderer.toneMapping;
    renderer.toneMapping = THREE.NoToneMapping;

    // 1. Render full linear HDR 3D scene to offscreen target
    renderer.setRenderTarget(sceneRT);
    renderer.clear();
    renderer.render(scene, camera);

    // 2. Soft-knee bright-pass extraction at half-res
    brightMat.uniforms.uScene.value = sceneRT.texture;
    quadMesh.material = brightMat;
    renderer.setRenderTarget(blurRT1);
    renderer.render(postScene, postCam);

    // 3. Two-pass separable 9-tap Gaussian blur (2 iterations for wide lush glow!)
    const bw = Math.max(2, rtW >> 1);
    const bh = Math.max(2, rtH >> 1);
    quadMesh.material = blurMat;
    for (let pass = 0; pass < 2; pass += 1) {
      const spread = pass === 0 ? 1.0 : 1.85;
      blurMat.uniforms.uInput.value = blurRT1.texture;
      blurMat.uniforms.uStep.value.set(spread / bw, 0);
      renderer.setRenderTarget(blurRT2);
      renderer.render(postScene, postCam);

      blurMat.uniforms.uInput.value = blurRT2.texture;
      blurMat.uniforms.uStep.value.set(0, spread / bh);
      renderer.setRenderTarget(blurRT1);
      renderer.render(postScene, postCam);
    }

    // 4. Final additive HDR bloom composite + ACES Filmic tone mapping to canvas
    compMat.uniforms.uScene.value = sceneRT.texture;
    compMat.uniforms.uBloom.value = blurRT1.texture;
    compMat.uniforms.uStrength.value = strength;
    compMat.uniforms.uExposure.value = exposure;
    quadMesh.material = compMat;
    renderer.setRenderTarget(null);
    renderer.render(postScene, postCam);

    renderer.toneMapping = prevTone;
  }

  return { render, resize, isHdrFloat: hasFloatExt };
}
