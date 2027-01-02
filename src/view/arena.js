// What the end of a world looks like: the floor of black glass, splinters that float around it, and the sun above that went out. Once its boss has fallen, the sun is back.
import * as THREE from 'three';
import { FINISH, Kit, boulder } from '../art/kit.js';
import { random } from '../art/noise.js';
import { asLight } from '../art/post.js';

/** The pattern in the floor: a sun cut into the glass, and cracks with fire in them. */
function etched(size = 1024) {
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = size; const c = canvas.getContext('2d'), rand = random(77); c.fillStyle = '#000'; c.fillRect(0, 0, size, size); c.translate(size / 2, size / 2); c.scale(size / 1024, size / 1024); c.lineCap = 'round';
  const line = (pts, wide, color) => { c.strokeStyle = color; c.lineWidth = wide; c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); }, round = (r, wide, color) => { c.strokeStyle = color; c.lineWidth = wide; c.beginPath(); c.arc(0, 0, r, 0, 7); c.stroke(); };
  for (const [r, w, k] of [[480, 7, '#c8642a'], [462, 2, '#7a3a1c'], [212, 5, '#c8642a'], [196, 2, '#7a3a1c'], [118, 3, '#a04a20']]) round(r, w, k);
  for (let i = 0; i < 16; i++) { c.save(); c.rotate((i / 16) * Math.PI * 2); const long = i % 2 ? 330 : 448, wide = i % 2 ? 17 : 30; c.strokeStyle = '#b85a26'; c.lineWidth = 3; c.beginPath(); c.moveTo(-wide, -222); c.lineTo(0, -long); c.lineTo(wide, -222); c.stroke(); if (!(i % 2)) line([[0, -240], [0, -long + 60]], 2, '#6a3018'); c.restore(); }
  for (let i = 0; i < 48; i++) { const a = (i / 48) * Math.PI * 2; line([[Math.cos(a) * 466, Math.sin(a) * 466], [Math.cos(a) * 476, Math.sin(a) * 476]], 3, '#a04a20'); }
  const crack = (x, y, a, long, wide) => { while (long > 0 && wide > 0.7) { const l = 14 + rand() * 24, nx = x + Math.cos(a) * l, ny = y + Math.sin(a) * l; line([[x, y], [nx, ny]], wide * 3.2, 'rgba(255,70,10,0.16)'); line([[x, y], [nx, ny]], wide, '#ffb04a'); if (rand() < 0.24) crack(nx, ny, a + (rand() - 0.5) * 2, long * 0.4, wide * 0.6); x = nx; y = ny; a += (rand() - 0.5) * 0.8; long -= l; wide *= 0.94; } };
  for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2 + rand() * 0.5, d = 60 + rand() * 120; crack(Math.cos(a) * d, Math.sin(a) * d, a + (rand() - 0.5) * 0.6, 250 + rand() * 180, 5.5); }
  const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; return map;
}

export function createArena(scene, { x, y, z, r, stones }, time) {
  const root = new THREE.Group(), made = [], keep = (o) => { made.push(o); return o; }, glow = { value: 0 }; root.position.set(x, y, z); scene.add(root); let won = 0, goal = 0;
  const glass = keep(new THREE.MeshStandardMaterial({ color: '#15121b', roughness: 0.3, metalness: 0.25, emissive: '#ffffff', emissiveMap: keep(etched()), emissiveIntensity: 1, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })), floor = new THREE.Mesh(keep(new THREE.CircleGeometry(r + 0.6, 72).rotateX(-Math.PI / 2)), glass); floor.position.y = 0.04; floor.receiveShadow = true; root.add(floor);
  // Splinters of the same glass that hang in the air where the stones have broken off
  const rand = random(31), bits = new THREE.Group(), one = [0, 1, 2].map((i) => new Kit().add(boulder(i * 7 + 3, 1, 0.5), '#1c1822', { scale: [0.3, 0.75, 0.26], top: '#4a3038', finish: 'gloss' }).geometries()), flying = [];
  for (const s of stones) for (let k = 0; k < 3; k++) { const shape = one[k % 3].get('gloss'), m = new THREE.Mesh(shape, FINISH.gloss), size = 0.5 + rand() * 0.9; m.scale.setScalar(size); m.castShadow = true; flying.push({ m, x: s.x - x + (rand() - 0.5) * 2, y: s.y - y + 7 + rand() * 4.5, z: s.z - z + (rand() - 0.5) * 2, turn: rand() * 6, pace: 0.2 + rand() * 0.5 }); bits.add(m); }
  for (const g of one) for (const q of g.values()) keep(q); root.add(bits);
  // The sun above: black, with what is left of its light around the edge. Seen from all over the world
  const u = { uTime: time, uWon: glow }, sun = new THREE.Mesh(keep(new THREE.PlaneGeometry(1, 1)), keep(new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, fog: false,
    vertexShader: 'varying vec2 q; void main() { q = position.xy * 2.0; vec4 at = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0); float s = length(modelMatrix[0].xyz); at.xy += position.xy * s; gl_Position = projectionMatrix * at; }',
    fragmentShader: `varying vec2 q; uniform float uTime, uWon;
      float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
      void main() {
        float r = length(q), a = atan(q.y, q.x), R = 0.3; if (r > 1.0) discard;
        vec2 dir = q / max(r, 0.001); float rays = n(dir * 3.5 + uTime * 0.05) * 0.6 + n(dir * 9.0 - uTime * 0.08) * 0.4, out_ = max(0.0, r - R);
        float corona = exp(-out_ * mix(13.0, 7.0, rays)) * (0.65 + rays * 0.7) * smoothstep(1.0, 0.6, r), rim = smoothstep(0.035, 0.0, abs(r - R));
        float disc = smoothstep(R + 0.006, R - 0.006, r); vec3 fire = mix(vec3(1.0, 0.25, 0.06), vec3(1.0, 0.75, 0.35), corona), c = fire * corona * 1.3 + vec3(1.0, 0.85, 0.6) * rim; float k = clamp(max(corona, rim), 0.0, 1.0);
        vec3 dark = vec3(0.012, 0.006, 0.02) + vec3(0.25, 0.05, 0.02) * smoothstep(0.6, 1.0, r / R) * n(q * 9.0 + uTime * 0.1); c = mix(c, dark, disc); k = max(k, disc);
        vec3 day = mix(vec3(1.0, 0.8, 0.42), vec3(1.0, 0.97, 0.85), disc) * (disc + corona * 1.4); c = mix(c, day, uWon); k = mix(k, clamp(disc + corona, 0.0, 1.0), uWon);
        gl_FragColor = vec4(c, k); ${asLight(1.6)}
      }` }))); sun.position.y = 46; sun.scale.setScalar(44); sun.renderOrder = 1; sun.frustumCulled = false; root.add(sun);
  return {
    /** How much the sky changes at a spot: [share, name of the mood]. */
    mood: (px, pz) => { const d = Math.hypot(px - x, pz - z), k = Math.min(1, Math.max(0, (78 - d) / 46)); return [k * k * (3 - 2 * k), won > 0.5 ? 'dawn' : 'end']; },
    /** Whether the sun is back. */
    win(on, now) { goal = on ? 1 : 0; if (now) won = glow.value = goal; },
    update(seconds, dt) {
      won += Math.sign(goal - won) * Math.min(Math.abs(goal - won), dt * 0.5); glow.value = won; glass.emissiveIntensity = (0.85 + Math.sin(seconds * 1.3) * 0.2) * (1 - won * 0.45);
      for (const f of flying) { f.m.position.set(f.x, f.y + Math.sin(seconds * f.pace + f.turn) * 0.35, f.z); f.m.rotation.set(f.turn, seconds * f.pace * 0.4, f.turn * 0.5); }
    },
    dispose() { scene.remove(root); for (const o of made) o.dispose(); },
  };
}
