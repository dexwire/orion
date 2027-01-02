// Draws the walls around closed lands: curtains of light, as in Adventure Valley. They show best close by, and fade away when a land opens.
import * as THREE from 'three';

const TALL = 15, RISE = 0.9, FADE = 2.5; // metres, and seconds until one is there and until it is gone

/** land: a zone with sections, see world/sections.js. */
export function createVeils(scene, land) {
  const time = { value: 0 }; let version = -1, shown = [], fading = [];
  function curtain(line) {
    const position = [], along = [], index = []; let length = 0;
    line.forEach(([x, z], i) => { if (i) length += Math.hypot(x - line[i - 1][0], z - line[i - 1][1]); const y = land.height(x, z); position.push(x, y - 1.5, z, x, y + TALL, z); along.push(length, 0, length, 1); if (i) index.push(i * 2 - 2, i * 2, i * 2 - 1, i * 2 - 1, i * 2, i * 2 + 1); });
    const geometry = new THREE.BufferGeometry(); geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3)); geometry.setAttribute('uv', new THREE.Float32BufferAttribute(along, 2)); geometry.setIndex(index);
    const mesh = new THREE.Mesh(geometry, new THREE.ShaderMaterial({
      uniforms: { uTime: time, uPower: { value: 0 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      vertexShader: 'varying vec2 vUv; varying vec3 vAt; void main() { vUv = uv; vAt = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform float uTime, uPower; varying vec2 vUv; varying vec3 vAt;
        void main() {
          float folds = 0.5 + 0.5 * sin(vUv.x * 2.1 + sin(vUv.x * 0.7 + uTime * 0.5) * 1.6 + uTime * 0.7), rays = 0.5 + 0.5 * sin(vUv.x * 6.3 - uTime * 0.9 + sin(vUv.y * 5.0 + uTime) * 0.8);
          // Little stars that climb
          vec2 cell = vec2(vUv.x * 1.6, vUv.y * 20.0 - uTime * 0.45), id = floor(cell), p = fract(cell) - 0.5; float r = fract(sin(dot(id, vec2(12.9898, 78.233))) * 43758.5453), star = step(0.72, r) * smoothstep(0.16, 0.0, length(p + vec2(r - 0.86, 0.0)));
          float edge = exp(-vUv.y * 26.0) * 0.8, near = smoothstep(90.0, 20.0, distance(vAt, cameraPosition)), veil = (0.2 + 0.3 * folds + 0.14 * rays) * pow(1.0 - vUv.y, 0.8) + edge * 0.5;
          vec3 c = mix(vec3(0.36, 0.42, 1.0), vec3(0.95, 0.62, 1.0), folds * 0.6 + vUv.y * 0.4) + star * vec3(0.9, 0.85, 0.5) + edge * 0.5;
          gl_FragColor = vec4(c, min(0.85, veil + star * (1.0 - vUv.y)) * uPower * (0.25 + 0.75 * near));
          #include <colorspace_fragment>
        }`,
    })); mesh.renderOrder = 3; scene.add(mesh); return mesh;
  }
  const drop = (mesh) => { scene.remove(mesh); mesh.geometry.dispose(); mesh.material.dispose(); };
  return {
    update(dt, seconds) {
      time.value = seconds; if (version !== land.sections.version) { version = land.sections.version; fading.push(...shown); shown = land.sections.walls().map(curtain); }
      for (const m of shown) { const { uPower } = m.material.uniforms; uPower.value = Math.min(1, uPower.value + dt / RISE); }
      fading = fading.filter((m) => { const { uPower } = m.material.uniforms; uPower.value -= dt / FADE; if (uPower.value > 0) return true; drop(m); return false; });
    },
    dispose() { for (const m of [...shown, ...fading]) drop(m); shown = []; fading = []; },
  };
}
