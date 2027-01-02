// Where the great attacks of the boss at the end of a world will burn: drawn on the whole arena at once. What is about to burn glows red and fills up, and where it is safe the floor turns cool and blue. What burns is worked out in rules/worldboss.js, by the same numbers.
import * as THREE from 'three';
import { asLight } from '../art/post.js';

const SORTS = { rays: 0, out: 1, in: 2, night: 3 };

export function createOmen(scene, { x, y, z, r }) {
  const wide = r + 3, u = { uTime: { value: 0 }, uSort: { value: 0 }, uFill: { value: 0 }, uFlash: { value: 0 }, uShow: { value: 0 }, uAt: { value: new THREE.Vector2() }, uRay: { value: new THREE.Vector3() }, uR: { value: 1 }, uSpots: { value: [0, 1, 2].map(() => new THREE.Vector2()) }, uWide: { value: wide } };
  const mesh = new THREE.Mesh(new THREE.CircleGeometry(wide, 64).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5,
    vertexShader: 'varying vec2 p; void main() { p = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec2 p; uniform float uTime, uSort, uFill, uFlash, uShow, uR, uWide; uniform vec2 uAt, uSpots[3]; uniform vec3 uRay;
      float h(vec2 q) { return fract(sin(dot(q, vec2(127.1, 311.7))) * 43758.5453); }
      float n(vec2 q) { vec2 i = floor(q), f = fract(q); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
      void main() {
        vec2 d = p - uAt; float far = length(d), edge, fill; // edge: metres into what burns, less than nothing where it is safe
        if (uSort < 0.5) { float turn = 6.2831853 / uRay.y, a = atan(-d.x, -d.y) - uRay.x, off = abs(a - floor(a / turn + 0.5) * turn); edge = (turn * uRay.z * 0.5 - off) * max(far, 1.0); fill = smoothstep(uFill * 24.0, uFill * 24.0 - 1.5, far); }
        else if (uSort < 1.5) { edge = far - uR; fill = smoothstep(mix(40.0, uR, uFill) - 1.0, mix(40.0, uR, uFill), far); }
        else if (uSort < 2.5) { edge = uR - far; fill = smoothstep(uR * uFill, uR * uFill - 0.6, far); }
        else { edge = 1e3; for (int i = 0; i < 3; i++) edge = min(edge, length(p - uSpots[i]) - uR); fill = smoothstep(uFill - 0.12, uFill, n(p * 0.35 + 7.0) * 0.5 + n(p * 1.3) * 0.3 + 0.2) < 0.5 ? 1.0 : 0.0; }
        float px = fwidth(edge), burns = smoothstep(-px, px, edge), line = smoothstep(0.34, 0.12, abs(edge)), smoke = n(p * 0.8 + vec2(uTime * 0.7, -uTime * 0.5)) * 0.6 + n(p * 2.3 - uTime) * 0.4;
        vec3 hot = mix(vec3(0.95, 0.1, 0.03), vec3(1.0, 0.5, 0.12), smoke * 0.6 + fill * 0.25), cool = vec3(0.3, 0.75, 1.0);
        float a = burns * (0.2 + 0.16 * smoke + fill * 0.26); vec3 c = hot;
        float glow = (1.0 - burns) * (uSort > 2.5 ? 0.32 + 0.1 * sin(uTime * 5.0) : uSort > 0.5 && uSort < 1.5 ? 0.16 : 0.0); c = mix(c, cool, step(a, glow)); a = max(a, glow);
        c = mix(c, uSort > 0.5 && edge < 0.0 ? cool * 1.3 : vec3(1.0, 0.78, 0.4), line); a = max(a, line * 0.9);
        c = mix(c, vec3(1.0, 0.86, 0.55) * 1.6, uFlash * burns); a = mix(a, 0.95, uFlash * burns);
        gl_FragColor = vec4(c, a * uShow * smoothstep(uWide, uWide - 1.5, length(p))); ${asLight(1.5)}
      }`,
  }));
  mesh.position.set(x, y + 0.09, z); mesh.renderOrder = 4; mesh.visible = false; mesh.userData.own = true; scene.add(mesh);
  return {
    /** shape: as in rules/worldboss.js. */
    show(shape) {
      mesh.visible = true; u.uSort.value = SORTS[shape.sort]; u.uFill.value = u.uFlash.value = 0; u.uShow.value = 1; u.uAt.value.set((shape.x ?? x) - x, (shape.z ?? z) - z); u.uRay.value.set(shape.yaw ?? 0, shape.n ?? 1, shape.wide ?? 0.5); u.uR.value = shape.r ?? 1;
      u.uSpots.value.forEach((v, i) => { const s = shape.spots?.[i] ?? shape.spots?.[0]; if (s) v.set(s[0] - x, s[1] - z); });
    },
    fill(v) { u.uFill.value = v; }, flash(v) { u.uFlash.value = v; if (v <= 0) u.uShow.value = 0; }, hide() { mesh.visible = false; },
    /** Drawn once before it is needed, so that the first attack does not stutter. */
    ready(on) { if (on) this.show({ sort: 'in', r: 1 }); else this.hide(); u.uShow.value = 0; },
    update(time) { u.uTime.value = time; },
  };
}
