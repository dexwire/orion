// Models of what grows and stands in the desert, in the ice below Frostpeak and in the mushroom caverns below the forest.
// Like props.js, each builder returns a Kit.
import * as THREE from 'three';
import { DETAILED } from './look.js';
import { round } from './dwellings.js';
import { Kit, ball, boulder, box, cone, lathe, limb, plume, ring, rod } from './kit.js';
import { PYRAMID } from './shape.js';
import { noise, random } from './noise.js';

const TIMBER = '#5b3f2b', TIMBER_LIGHT = '#8a6444', IRON = '#5a5f6a', BONE = '#efe3c8';
const leaf = plume(0.35);
const dome = (part = 0.5) => new THREE.SphereGeometry(1, 28, 12, 0, Math.PI * 2, 0, Math.PI * part);

// ---------------------------------------------------------------- Desert

function cactus({ seed }) {
  const rand = random(seed * 9 + 21), kit = new Kit();
  const ribs = (p, n, c) => { c.multiplyScalar(0.84 + 0.22 * Math.sin(Math.atan2(n.z, n.x) * 9)); };
  const green = ['#3f7a48', '#4a8450', '#5a8a44'][seed], light = ['#8fc070', '#a0c878', '#b4cc70'][seed];
  const tall = [3, 2.3, 1.2][seed];
  if (seed === 2) {
    // A round one, with a crown of flowers
    kit.add(ball(22, 14), green, { at: [0, 0.5, 0], scale: [0.62, 0.68, 0.62], top: light, paint: ribs });
    for (let i = 0; i < 6; i++) kit.add(ball(8, 6), i % 2 ? '#ff5a8a' : '#ffb03c', { at: round(0.2, i * 1.05, 1.16), scale: [0.12, 0.09, 0.12] });
  } else {
    kit.add(limb([[0, -0.3, 0], [0.03, tall * 0.5, 0], [0, tall, 0]], [0.36, 0.38, 0.26], 16), green, { top: light, paint: ribs }).add(ball(16, 10), light, { at: [0, tall, 0], scale: [0.26, 0.2, 0.26] });
    for (const [s, y] of seed ? [[1, 0.9]] : [[1, 1.2], [-1, 0.8]]) {
      kit.add(limb([[s * 0.2, y, 0], [s * 0.75, y + 0.05, 0.05], [s * 0.85, y + 0.55, 0.05], [s * 0.82, y + 1.15, 0.05]], [0.2, 0.22, 0.22, 0.16], 12), green, { top: light, paint: ribs }).add(ball(12, 8), light, { at: [s * 0.82, y + 1.15, 0.05], scale: [0.16, 0.13, 0.16] });
      kit.add(ball(8, 6), '#ff5a8a', { at: [s * 0.82, y + 1.3, 0.05], scale: [0.11, 0.09, 0.11] });
    }
    kit.add(ball(8, 6), '#ffb03c', { at: [0.05, tall + 0.2, 0], scale: [0.14, 0.11, 0.14] });
  }
  for (let i = 0; i < 26; i++) {
    const a = rand() * 6.28, y = 0.2 + rand() * (tall - 0.4), r = seed === 2 ? 0.6 * Math.sqrt(Math.max(0.05, 1 - ((y - 0.5) / 0.68) ** 2)) : 0.37;
    kit.add(cone(0.014, 0.14, 4), '#fbf4e2', { at: round(r, a, y), rot: [0, -a, -Math.PI / 2], order: 'YXZ' });
  }
  return kit;
}

function palm({ seed }) {
  const rand = random(seed * 17 + 3), kit = new Kit();
  const lean = 0.5 + rand() * 0.8, tall = 4.8 + rand() * 0.8;
  kit.add(limb([[0, -0.4, 0], [lean * 0.15, tall * 0.35, 0], [lean * 0.5, tall * 0.7, 0], [lean, tall, 0]], [0.32, 0.22, 0.18, 0.17], 10), '#7a5a3c', { top: '#b08a5c', paint: (p, n, c) => c.multiplyScalar(0.8 + 0.26 * Math.abs(Math.sin(p.y * 7))) });
  for (let i = 0; i < 10; i++) {
    const a = i * 0.628 + rand() * 0.3, droop = i % 2 ? 0.55 : 0.05;
    for (let k = 0; k < 3; k++) {
      const out = 0.1 + k * 0.85, y = tall + 0.15 + Math.sin(k * 0.9 + 0.4) * 0.45 - droop * k * 0.8 - (k > 1 ? 0.45 : 0);
      kit.add(leaf, '#3a7a3a', { at: [lean + Math.cos(a) * out, y, Math.sin(a) * out], rot: [1.15 - k * 0.42 - droop * 0.4, -a - Math.PI / 2, 0], order: 'YXZ', scale: [0.75 - k * 0.12, 1.2, 0.6], top: '#9ac456', finish: 'cloth' });
    }
  }
  for (let i = 0; i < 4; i++) kit.add(ball(12, 8), '#6a4428', { at: [lean + Math.cos(i * 1.6) * 0.25, tall - 0.12, Math.sin(i * 1.6) * 0.25], scale: 0.17, top: '#a87a4a' });
  return kit;
}

// The ribs of something very big and very old
function bones() {
  const kit = new Kit().add(limb([[0, 0.05, -2.2], [0, 0.35, -0.8], [0, 0.35, 0.8], [0, 0, 2.6]], [0.12, 0.17, 0.15, 0.05], 8), '#d4c4a0', { top: BONE });
  for (let i = 0; i < 6; i++) {
    const z = -1.7 + i * 0.62, h = 1.35 - Math.abs(i - 2) * 0.2;
    kit.add(limb([[0.08, 0.3, z], [0.75, h * 0.8, z + 0.05], [0.9, h * 0.35, z + 0.1], [0.6, -0.15, z + 0.12]], [0.09, 0.08, 0.07, 0.03], 7), '#d4c4a0', { top: BONE, mirror: true });
  }
  kit.add(ball(16, 12), '#dccca8', { at: [0, 0.38, -2.9], scale: [0.48, 0.42, 0.62], top: BONE }).add(ball(10, 8), '#3a2f2a', { at: [0.24, 0.48, -3.28], scale: [0.13, 0.13, 0.12], mirror: true });
  return kit.add(limb([[0.3, 0.65, -2.7], [0.85, 0.95, -2.7], [1, 1.5, -2.95]], [0.14, 0.1, 0.01], 8), BONE, { mirror: true });
}

function drybush() {
  const rand = random(90), kit = new Kit();
  for (let i = 0; i < 12; i++) {
    const a = i * 2.4, out = 0.5 + rand() * 0.45, h = 0.4 + rand() * 0.6;
    kit.add(limb([[0, -0.05, 0], round(out * 0.45, a, h * 0.6), round(out, a + 0.35, h)], [0.035, 0.025, 0.005], 5), '#8a6a3c', { top: '#c8a868' });
  }
  return kit;
}

function pyramid() {
  const { wide, steps, step } = PYRAMID, rand = random(66), kit = new Kit();
  const worn = (p, n, c) => c.multiplyScalar(0.84 + noise(p.x * 0.8 + 40, p.y + 40, p.z * 0.8 + 40) * 0.32);
  for (let i = 0; i < steps; i++) {
    const w = wide - i * PYRAMID.in, top = 0.6 + i * step, base = i ? top - step : -1.6;
    kit.add(new THREE.BoxGeometry(1, 1, 1, 8, 1, 8), '#c89a58', { at: [0, (top + base) / 2, 0], scale: [w, top - base, w], top: '#ecca8a', finish: 'stone', paint: worn });
    for (let k = 0; k < 4; k++) for (let j = 0; j < Math.round(w / 1.7); j++) {
      if (rand() > 0.55) continue;
      const u = (j + 0.5) * 1.7 - w / 2, a = (k * Math.PI) / 2;
      kit.add(box(), rand() > 0.5 ? '#b08448' : '#dcb878', { at: [Math.cos(a) * (w / 2) - Math.sin(a) * u, top - 0.45, Math.sin(a) * (w / 2) + Math.cos(a) * u], rot: [0, -a, 0], scale: [0.1, 0.55, 1.4], finish: 'stone' });
    }
  }
  const top = 0.6 + (steps - 1) * step;
  // A door that nobody has ever opened, and a sun on the top
  kit.add(box(), '#5a3f2a', { at: [0, 0.1, wide / 2 + 0.02], scale: [1.9, 1.1, 0.16] });
  for (const x of [-1.2, 1.2]) kit.add(box(), '#ecca8a', { at: [x, 0, wide / 2 + 0.15], scale: [0.5, 1.4, 0.5], finish: 'stone' });
  kit.add(rod(0.5, 0.7, 0.35, 8), '#dcb878', { at: [0.8, top + 0.12, 0.8], finish: 'stone' });
  return kit.add(ball(18, 12), '#e8b440', { at: [0.8, top + 0.75, 0.8], scale: 0.42, finish: 'metal' }).add(ring(0.6, 0.06), '#e8b440', { at: [0.8, top + 0.75, 0.8], finish: 'metal' });
}

// Drawn with a radius of 1.
const pond = () => new Kit().add(new THREE.CircleGeometry(1, 48).rotateX(-Math.PI / 2), '#2f93b0', { finish: 'gloss' });

// ---------------------------------------------------------------- Ice

function icepillar() {
  const kit = new Kit();
  const cold = (p, n, c) => { c.multiplyScalar(0.82 + noise(p.x * 1.4 + 30, p.y * 0.5 + 30, p.z * 1.4 + 30) * 0.4); };
  kit.add(lathe([[2.5, -0.5], [1.9, 0.5], [1.25, 2.4], [0.95, 6], [1.2, 9.5], [2.1, 12.6], [3.3, 15]], DETAILED ? 22 : 11), '#3f93cc', { top: '#d8f6ff', finish: 'ice', paint: cold });
  for (let i = 0; i < 9; i++) {
    const a = i * 0.7 + 0.2, h = 1.2 + (i % 3) * 0.8;
    kit.add(cone(0.3, h, 6), '#5fb4e4', { at: round(1.75, a, h / 2 - 0.2), rot: [Math.sin(a) * 0.22, 0, -Math.cos(a) * 0.22], top: '#f0fdff', finish: 'ice' });
  }
  return kit;
}

function icespikes({ seed }) {
  const rand = random(seed * 13 + 6), kit = new Kit();
  const [low, high] = [['#2f7fd0', '#a8e8ff'], ['#3a9ad8', '#d0f6ff'], ['#4a6ad8', '#b8d0ff']][seed];
  for (let i = 0; i < 8; i++) {
    const a = i * 2.4 + seed, out = i ? 0.3 + rand() * 0.45 : 0, h = i ? 0.7 + rand() * 1.3 : 2.7, lean = i ? 0.25 + rand() * 0.35 : 0.05;
    kit.add(cone(i ? 0.17 : 0.33, h, 5), low, { at: [Math.cos(a) * (out + h * lean * 0.4), h / 2 - 0.15, Math.sin(a) * (out + h * lean * 0.4)], rot: [Math.sin(a) * lean, 0, -Math.cos(a) * lean], top: high, finish: 'crystal' });
  }
  return kit.add(boulder(seed + 8, 2, 0.3), '#d8e8f8', { at: [0, -0.3, 0], scale: [0.95, 0.5, 0.9] });
}

// Hangs from the ceiling: drawn upside down.
function icicle({ seed }) {
  const rand = random(seed * 5 + 51), kit = new Kit();
  for (let i = 0; i < 5; i++) {
    const h = i ? 0.8 + rand() * 1.1 : 2.6, at = i ? round(0.4, i * 1.5 + seed) : [0, 0, 0];
    kit.add(cone(i ? 0.16 : 0.28, h + 0.8, 7), '#5fb0e0', { at: [at[0], h / 2 - 0.4, at[2]], top: '#f0fcff', finish: 'ice' });
  }
  return kit;
}

// ---------------------------------------------------------------- Mushrooms

const CAPS = [['#b8366a', '#ff9ac0', '#ffe0f0'], ['#2f7fa8', '#7ae0f0', '#dcfaff'], ['#7a4ac0', '#c8a0ff', '#f0e0ff']];

function giantshroom({ seed }) {
  const rand = random(seed * 3 + 8), kit = new Kit();
  const [low, high, spot] = CAPS[seed];
  kit.add(limb([[0, -0.4, 0], [0.15, 1.6, 0.05], [0, 3.6, 0], [0, 4.7, 0]], [0.72, 0.42, 0.36, 0.5], 18), '#cfc4b4', { top: '#fbf4e6', paint: (p, n, c) => c.multiplyScalar(0.88 + 0.14 * Math.sin(Math.atan2(n.z, n.x) * 12)) });
  kit.add(dome(0.52), low, { at: [0, 4.35, 0], scale: [2.5, 1.55, 2.5], top: high });
  // The gills glow softly
  kit.add(rod(2.38, 0.5, 0.42, 30), high, { at: [0, 4.17, 0], top: spot, finish: 'crystal' });
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2;
    kit.add(box(), spot, { at: round(1.4, a, 4.13), rot: [0, -a, 0.2], order: 'YXZ', scale: [1.66, 0.16, 0.035], finish: 'glow' });
  }
  for (let i = 0; i < 15; i++) {
    const a = i * 2.4, up = 0.25 + (i % 4) * 0.33;
    kit.add(ball(12, 8), spot, { at: [Math.cos(a) * Math.cos(up) * 2.45, 4.35 + Math.sin(up) * 1.52, Math.sin(a) * Math.cos(up) * 2.45], scale: 0.13 + rand() * 0.16, finish: 'glow' });
  }
  kit.add(lathe([[0.5, 3.5], [0.95, 3.12], [0.98, 3.05], [0.45, 3.35]], 20), '#f4e8d8');
  for (const [a, s] of [[0.6, 0.5], [2.9, 0.38]]) kit.add(rod(0.09 * s * 2, 0.12 * s * 2, 1.4 * s, 8), '#e4d8c8', { at: round(0.95, a, 0.6 * s) }).add(dome(), low, { at: round(0.95, a, 1.2 * s), scale: [0.8 * s, 0.55 * s, 0.8 * s], top: high });
  return kit;
}

// A flat, springy one. As high as a drum.
function bouncecap({ seed }) {
  const kit = new Kit(), color = [['#d8492f', '#ff9a5a'], ['#c83a7a', '#ff9ac8'], ['#d88a1c', '#ffd860']][seed];
  kit.add(rod(0.5, 0.65, 0.5, 14), '#eadfc8', { at: [0, -0.1, 0] });
  kit.add(dome(), color[0], { at: [0, 0.06, 0], scale: [1.12, 0.26, 1.12], top: color[1], finish: 'gloss' }).add(ring(1.06, 0.07), '#fff0d8', { at: [0, 0.08, 0], rot: [Math.PI / 2, 0, 0], finish: 'glow' });
  for (let i = 0; i < 7; i++) kit.add(ball(12, 6), '#fff6e2', { at: i ? round(0.68, i * 1.047, 0.23) : [0, 0.3, 0], scale: [0.16, 0.05, 0.16] });
  return kit;
}

// Hangs from the ceiling: threads with little lights. Drawn upside down.
function glowvine({ seed }) {
  const rand = random(seed + 33), kit = new Kit(), color = ['#7affc0', '#8ac8ff', '#ff9ad0', '#ffe07a', '#c0a0ff'][seed];
  for (let i = 0; i < 6; i++) {
    const [x, , z] = round(0.3 + rand() * 0.6, i * 1.05), h = 1.4 + rand() * 2;
    kit.add(rod(0.015, 0.03, h + 0.6, 5), '#3f7a5a', { at: [x, h / 2 - 0.3, z] });
    for (let k = 1; k <= 4; k++) kit.add(ball(8, 6), color, { at: [x + (k % 2 ? 0.07 : -0.07), (h * k) / 4, z], scale: 0.05 + k * 0.014, finish: 'glow' });
  }
  return kit;
}

// ---------------------------------------------------------------- Kobolds

function orecart() {
  const rand = random(14), kit = new Kit();
  kit.add(box(), '#6a4428', { at: [0, 0.68, 0], scale: [1.1, 0.6, 1.7], top: TIMBER_LIGHT });
  for (const y of [0.45, 0.92]) kit.add(box(), IRON, { at: [0, y, 0], scale: [1.18, 0.09, 1.78], finish: 'metal' });
  for (const x of [-0.6, 0.6]) for (const z of [-0.55, 0.55]) kit.add(rod(0.27, 0.27, 0.1, 14), IRON, { at: [x, 0.27, z], rot: [0, 0, Math.PI / 2], finish: 'metal' });
  for (let i = 0; i < 9; i++) kit.add(boulder(i, 1, 0.4), '#6a5a52', { at: [(rand() - 0.5) * 0.7, 1, (rand() - 0.5) * 1.3], scale: 0.24, finish: 'stone' });
  for (let i = 0; i < 6; i++) kit.add(new THREE.OctahedronGeometry(1), ['#7a3fe0', '#1f9ad0', '#e8b440'][i % 3], { at: [(rand() - 0.5) * 0.7, 1.18, (rand() - 0.5) * 1.3], rot: [rand(), rand(), 0], scale: 0.17, top: '#f4e8ff', finish: 'crystal' });
  // A bit of track
  for (const x of [-0.6, 0.6]) kit.add(box(), IRON, { at: [x, 0.03, 0], scale: [0.08, 0.07, 3.4], finish: 'metal' });
  for (let i = -2; i <= 2; i++) kit.add(box(), TIMBER, { at: [0, 0, i * 0.7], scale: [1.6, 0.06, 0.24] });
  return kit;
}

export const WILDS = { cactus, palm, bones, drybush, pyramid, pond, icepillar, icespikes, icicle, giantshroom, bouncecap, glowvine, orecart };
