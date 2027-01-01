// The picture is drawn with more light than a screen can show, then bright things are made to glow, and all of it is brought into the range of the screen.
// As in the Dungeon game, but written out, because here one to four views share the picture.
import * as THREE from 'three';
import { DETAILED } from './look.js';

// Light to screen and back. The curve is the common short form of ACES.
const SHOWN = 'vec3 shown(vec3 x) { x *= 0.8; return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }';
/** GLSL: the light that shows up on the screen in just this colour (linear, before the curve). For signs, arrows and speech. */
export const AS_SHOWN = 'vec3 asShown(vec3 y) { y = clamp(y, 0.0, 0.93); vec3 a = 2.43 * y - 2.51, b = 0.59 * y - 0.03; return (-b - sqrt(max(vec3(0.0), b * b - 0.56 * a * y))) / (2.0 * a) / 0.8; }';

/** A material that is not lit by anything and keeps its own colour on the screen. A gain above 1 makes it glow; without, even white stays just too dark for that. */
export function flat(material, gain = 1) {
  if (!DETAILED) { material.toneMapped = false; return material; }
  const before = material.onBeforeCompile, key = material.customProgramCacheKey();
  material.customProgramCacheKey = () => `${key} flat ${gain}`;
  material.onBeforeCompile = (shader, renderer) => {
    before.call(material, shader, renderer);
    shader.fragmentShader = `${AS_SHOWN}\n${shader.fragmentShader}`.replace('#include <opaque_fragment>', `#include <opaque_fragment>\ngl_FragColor.rgb = asShown(gl_FragColor.rgb${gain > 1 ? '' : ' * 0.8'}) * ${gain.toFixed(2)};`);
  };
  return material;
}

/** GLSL for materials that write their colour straight to the screen: in the detailed look it is light first, and can be brighter. */
export const asLight = (gain = 1) => (DETAILED ? `gl_FragColor.rgb = pow(max(gl_FragColor.rgb, vec3(0.0)), vec3(2.2)) * ${gain.toFixed(2)};` : '');

const LEVELS = 5;
const quad = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const pass = (uniforms, fragmentShader, options) => new THREE.ShaderMaterial({ uniforms, vertexShader: quad, fragmentShader, depthTest: false, depthWrite: false, ...options });

/** Straight to the screen, for the plain look. */
const direct = (renderer) => ({
  resize() {},
  view(...at) {
    renderer.setViewport(...at);
    renderer.setScissor(...at);
  },
  show() {},
});

export function createPost(renderer) {
  if (!DETAILED) return direct(renderer);
  const half = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
  const picture = new THREE.WebGLRenderTarget(4, 4, { ...half, samples: 4 });
  const down = Array.from({ length: LEVELS }, () => new THREE.WebGLRenderTarget(4, 4, { ...half, depthBuffer: false }));
  const shrink = pass({ uMap: { value: null }, uStep: { value: new THREE.Vector2() }, uFirst: { value: 0 } }, `
    varying vec2 vUv; uniform sampler2D uMap; uniform vec2 uStep; uniform float uFirst;
    vec3 at(float x, float y) {
      vec3 c = min(texture2D(uMap, vUv + uStep * vec2(x, y)).rgb, vec3(24.0));
      if (uFirst > 0.5) { float l = max(c.r, max(c.g, c.b)); c *= smoothstep(1.15, 2.6, l) / (1.0 + l * 0.12); }
      return c;
    }
    void main() {
      vec3 c = at(0.0, 0.0) * 0.25 + (at(-1.0, -1.0) + at(1.0, -1.0) + at(-1.0, 1.0) + at(1.0, 1.0)) * 0.125 + (at(-2.0, 0.0) + at(2.0, 0.0) + at(0.0, -2.0) + at(0.0, 2.0)) * 0.0625;
      gl_FragColor = vec4(c, 1.0);
    }`);
  const grow = pass({ uMap: { value: null }, uStep: { value: new THREE.Vector2() } }, `
    varying vec2 vUv; uniform sampler2D uMap; uniform vec2 uStep;
    vec3 at(float x, float y) { return texture2D(uMap, vUv + uStep * vec2(x, y)).rgb; }
    void main() {
      gl_FragColor = vec4((at(0.0, 0.0) * 4.0 + (at(-1.0, 0.0) + at(1.0, 0.0) + at(0.0, -1.0) + at(0.0, 1.0)) * 2.0 + at(-1.0, -1.0) + at(1.0, -1.0) + at(-1.0, 1.0) + at(1.0, 1.0)) / 16.0 * 0.85, 1.0);
    }`, { blending: THREE.AdditiveBlending, transparent: true });
  const finish = pass({ uMap: { value: null }, uGlow: { value: null } }, `
    varying vec2 vUv; uniform sampler2D uMap, uGlow; ${SHOWN}
    void main() {
      vec3 c = texture2D(uMap, vUv).rgb + texture2D(uGlow, vUv).rgb * 0.34;
      c = shown(c);
      float grey = dot(c, vec3(0.299, 0.587, 0.114));
      c = mix(vec3(grey), c, 1.08);
      c = mix(c * 12.92, 1.055 * pow(max(c, vec3(0.0)), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
      gl_FragColor = vec4(c + (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5) / 255.0, 1.0);
    }`);
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), finish);
  sheet.frustumCulled = false;
  const scene = new THREE.Scene(), camera = new THREE.Camera();
  scene.add(sheet);
  const put = (material, target) => {
    sheet.material = material;
    renderer.setRenderTarget(target);
    renderer.render(scene, camera);
  };
  let ratio = 1;
  return {
    /** wide, high: of the canvas, in pixels. sharpness: pixels for each unit of the page. */
    resize(wide, high, sharpness) {
      ratio = sharpness;
      picture.setSize(wide, high);
      down.forEach((t, i) => t.setSize(Math.max(1, wide >> (i + 1)), Math.max(1, high >> (i + 1))));
    },
    /** Gets the materials of something ready before it is seen. For the picture that is drawn into: for any other, three.js would make them all again at the first look. */
    warm(what, camera, scene = what) { const was = renderer.getRenderTarget(); renderer.setRenderTarget(picture); renderer.compile(what, camera, scene === what ? null : scene); renderer.setRenderTarget(was); },
    /** What is drawn next goes into this part of the picture, measured from the bottom left like in WebGL. */
    view(x, y, w, h) {
      const r = [x, y, w, h].map((v) => Math.floor(v * ratio));
      picture.viewport.set(...r);
      picture.scissor.set(...r);
      picture.scissorTest = true;
      renderer.setRenderTarget(picture);
    },
    /** Adds the glow and shows the picture. */
    show() {
      const auto = renderer.autoClear, shadows = renderer.shadowMap.needsUpdate;
      renderer.autoClear = false;
      renderer.shadowMap.needsUpdate = false;
      let from = picture;
      down.forEach((to, i) => {
        shrink.uniforms.uMap.value = from.texture;
        shrink.uniforms.uStep.value.set(1 / from.width, 1 / from.height);
        shrink.uniforms.uFirst.value = i ? 0 : 1;
        put(shrink, to);
        from = to;
      });
      for (let i = LEVELS - 1; i > 0; i--) {
        grow.uniforms.uMap.value = down[i].texture;
        grow.uniforms.uStep.value.set(1 / down[i].width, 1 / down[i].height);
        put(grow, down[i - 1]);
      }
      finish.uniforms.uMap.value = picture.texture;
      finish.uniforms.uGlow.value = down[0].texture;
      renderer.setViewport(0, 0, picture.width, picture.height);
      renderer.setScissor(0, 0, picture.width, picture.height);
      put(finish, null);
      renderer.autoClear = auto;
      renderer.shadowMap.needsUpdate = shadows;
    },
  };
}
