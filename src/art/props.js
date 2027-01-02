// Models for everything that stands still in the world: trees, stones, houses and so on.
// Each builder returns a Kit. The same model is drawn many times at different sizes.
import * as THREE from 'three';
import { DETAILED } from './look.js';
import { Kit, ball, boulder, box, brick, card, cone, crown, limb, plume, ring, rod, lathe, rockEdge } from './kit.js';
import { noise, mix, random, smooth } from './noise.js';
import { hatKit } from './cosmetics.js';
import { DWELLINGS } from './dwellings.js';
import { MASONRY } from './masonry.js';
import { WILDS } from './wilds.js';
import { MIRE } from './mire.js';
import { MINE } from './goldmine.js';
import { KIN_HOMES } from './homes.js';
import { OWLERY } from './owlery.js';
import { WELL } from './shape.js';

const MOSS = new THREE.Color('#7d9a45');
const SNOW = new THREE.Color('#f4f8ff');
const leaf = plume(0.15), bough = DETAILED ? card(0.28) : leaf, sprig = card(0.35);

// Paint that covers whatever faces up.
const covered = (color, from = 0.6, amount = 0.85) => (p, n, c) => { if (n.y > from) c.lerp(color, amount); };

const pick = (list, rand) => list[Math.floor(rand() * list.length)];

// Great oak: about 15 m tall. The lowest leaves are over 6 m up, so heroes and cameras pass below.
/** Leaves in other lands. The rest are green. */
const LEAVES = {
  blossom: [['#c8708c', '#ffd0dc'], ['#d88aa4', '#fff0f2'], ['#b85a80', '#f4a8c0'], ['#d89aa0', '#ffe4dc']], autumn: [['#a83a1c', '#f08a34'], ['#b8701c', '#f4c04a'], ['#8f2f20', '#e0602c'], ['#a8862a', '#f0dc6a']],
  jungle: [['#1f5a2c', '#5fae3c'], ['#2a6a2a', '#86c04a'], ['#1a4f34', '#4f9f5a'], ['#3a6a1f', '#a0c03c']], gloom: [['#3a4038', '#6f7868'], ['#34383c', '#66706f'], ['#42403a', '#78746a'], ['#3a3a44', '#6a6a78']],
};
function oak({ seed, look }) {
  const rand = random(seed * 13 + 5);
  const kit = new Kit();
  const BARK = '#5a4331', BARK_LIGHT = '#8a6c4c';
  const [low, high] = [['#35592a', '#7f9f3f'], ['#3f6330', '#94ad48'], ['#46602a', '#a8a840'], ['#2f5531', '#6f9a48']].map((c, i) => LEAVES[look]?.[i] ?? c)[seed];
  const bark = (p, n, c) => {
    const ridge = Math.sin(Math.atan2(p.z, p.x) * 11 + noise(p.x * 2 + 9, p.y * 0.8 + 9, p.z * 2 + 9) * 5);
    c.multiplyScalar(0.82 + ridge * 0.16);
    if (p.y < 2.5 && noise(p.x * 1.3 + 20, p.y + 20, p.z * 1.3 + 20) > 0.55) c.lerp(MOSS, 0.6);
  };
  kit.add(limb([[0, -0.6, 0], [0.05, 1.2, 0.02], [0.18, 3.6, -0.1], [0, 6.2, 0], [0.1, 9, 0.1]], [1.35, 0.98, 0.86, 0.78, 0.4], 18), BARK, { skin: 'bark', top: BARK_LIGHT, paint: bark });
  for (let i = 0; i < 7; i++) {
    const a = i * 0.9 + rand() * 0.4, r = 2.1 + rand() * 0.8;
    kit.add(limb([[Math.cos(a) * 0.5, 0.95, Math.sin(a) * 0.5], [Math.cos(a) * 1.25, 0.28, Math.sin(a) * 1.25], [Math.cos(a + 0.2) * r, -0.35, Math.sin(a + 0.2) * r]], [0.4, 0.3, 0.1], 9), BARK, { skin: 'bark', paint: bark });
  }
  // A knothole
  kit.add(ball(12, 8), '#2c1f18', { at: [0.1, 2.7, -0.86], scale: [0.2, 0.3, 0.1] });
  kit.add(ring(0.26, 0.07), BARK_LIGHT, { at: [0.1, 2.7, -0.87], scale: [0.85, 1.2, 1] });
  const branches = 7;
  for (let i = 0; i < branches; i++) {
    const a = (i / branches) * Math.PI * 2 + rand() * 0.4;
    const reach = 4.6 + rand() * 1.8;
    const y = 4.7 + (i % 3) * 0.7;
    const end = [Math.cos(a) * reach, y + 3 + rand(), Math.sin(a) * reach];
    kit.add(limb([[0, y, 0], [Math.cos(a - 0.12) * reach * 0.4, y + 0.9, Math.sin(a - 0.12) * reach * 0.4], [Math.cos(a + 0.1) * reach * 0.75, y + 1.7, Math.sin(a + 0.1) * reach * 0.75], end], [0.5, 0.36, 0.24, 0.1], 9), BARK, { skin: 'bark', top: BARK_LIGHT, paint: bark });
    const w = 2.7 + rand() * 0.7;
    crown(kit, rand, [end[0], end[1] + 0.7, end[2]], [w, w * (DETAILED ? 0.62 : 0.6)], low, high, { count: 95, size: 0.5 });
    // Leafy twigs hang from the edges of the crown.
    for (let k = 0; k < 7; k++) {
      const b = a + (rand() - 0.5) * 1.1, d = reach + (rand() - 0.2) * 1.9;
      if (!DETAILED) kit.add(leaf, low, { at: [Math.cos(b) * d, end[1] - 0.3 + rand() * 0.4, Math.sin(b) * d], rot: [0.4 * rand(), rand() * 6, 0], order: 'YXZ', scale: [0.75, 1.1 + rand() * 0.6, 0.8], finish: 'cloth', top: high });
      else kit.add(sprig, high, { at: [Math.cos(b) * d, end[1] - 0.1 + rand() * 0.5, Math.sin(b) * d], rot: [0.4 * rand(), rand() * 6, 0], order: 'YXZ', scale: [1.5, 1.7 + rand() * 0.6, 0.8], finish: 'leafy', skin: 'sprig', top: low });
    }
  }
  for (const [x, y, z, w] of [[0.4, 10.6, 0.2, 3.9], [2.6, 10, 1.8, 2.8], [-2.4, 10.3, -1.6, 3], [-1.6, 12.2, 1.4, 2.6], [1.4, 12.6, -1.2, 2.5]]) crown(kit, rand, [x, y, z], [w, w * (DETAILED ? 0.68 : 0.66)], low, high, { count: 120, size: 0.45 });
  return kit;
}

function tree({ seed, look }) {
  const rand = random(seed * 7 + 90);
  const kit = new Kit();
  const [low, high] = [['#4d7a35', '#a3bf55'], ['#5a8038', '#b5c65a'], ['#a8752c', '#e6b84e'], ['#447339', '#8fb552']].map((c, i) => LEAVES[look]?.[i] ?? c)[seed];
  kit.add(limb([[0, -0.4, 0], [0.15, 1.5, 0.05], [-0.05, 3.6, 0.1]], [0.36, 0.22, 0.14], 9), '#6b4d36', { skin: 'bark', top: '#8a6a4a' });
  for (let i = 0; i < 7; i++) {
    const a = i * 2.4, d = i ? 1.05 : 0, w = (i ? 1.15 : 1.6) * (0.85 + rand() * 0.3);
    if (!DETAILED) kit.add(boulder(rand() * 60, 2, 0.4), low, { at: [Math.cos(a) * d, 4.5 + (i ? rand() * 1.1 - 0.3 : 1), Math.sin(a) * d], scale: [w, w * 0.85, w], top: high, finish: 'stone' });
    else crown(kit, rand, [Math.cos(a) * d, 4.5 + (i ? rand() * 1.1 - 0.3 : 1), Math.sin(a) * d], [w, w * 0.85], low, high, { count: 62, size: 0.62 });
  }
  return kit;
}

function pine({ seed, kind }) {
  const rand = random(seed * 11 + 40);
  const kit = new Kit();
  const snowy = kind === 'snowpine';
  kit.add(rod(0.06, 0.34, 8.6, 8), '#5b4030', { at: [0, 3.9, 0], finish: 'stone', skin: 'bark' });
  for (let k = 0; k < 9; k++) {
    const w = 2.15 - k * 0.165, y = 1.55 + k * 0.7;
    // Each tier is a skirt of drooping boughs.
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + k * 0.7 + rand() * 0.2;
      kit.add(bough, snowy ? '#3f6a5c' : '#2f5f38', { at: [Math.sin(a) * w * 0.12, y + 0.75, -Math.cos(a) * w * 0.12], rot: [0.78 + rand() * 0.14, -a, 0], order: 'YXZ', scale: DETAILED ? [w * 0.98, w * 1.12, 0.9] : [w * 0.9, w * 1.02, 0.9], finish: DETAILED ? 'leafy' : 'cloth', skin: 'needles',
        top: snowy ? '#6f9a8c' : '#6c9a48', paint: snowy ? (p, n, c) => { if (n.y > 0.1 && noise(p.x * 2 + 9, p.z * 2 + 9, p.y) > 0.4) c.lerp(SNOW, 0.9); } : undefined });
    }
  }
  kit.add(cone(0.34, 1.5, 7), snowy ? '#e9f2fa' : '#4a7a40', { at: [0, 8.35, 0], finish: 'stone' });
  return kit;
}

function deadtree({ seed }) {
  const rand = random(seed * 5 + 70);
  const kit = new Kit();
  const CHAR = '#2b2527', ASH = '#5b5052';
  kit.add(limb([[0, -0.4, 0], [0.2, 1.4, 0.1], [-0.1, 2.9, 0], [0.3, 4.3, 0.2]], [0.36, 0.24, 0.16, 0.03], 8), CHAR, { skin: 'bark', top: ASH });
  for (let i = 0; i < 6; i++) {
    const a = i * 2.4 + rand(), y = 1.5 + i * 0.4, l = 1.5 - i * 0.12;
    kit.add(limb([[0.05, y, 0.05], [Math.cos(a) * l * 0.55, y + 0.35, Math.sin(a) * l * 0.55], [Math.cos(a + 0.3) * l, y + 1 + rand() * 0.4, Math.sin(a + 0.3) * l]], [0.11, 0.07, 0.012], 6), CHAR, { skin: 'bark', top: ASH });
  }
  for (let i = 0; i < 5; i++) kit.add(ball(6, 4), '#ff6a1c', { at: [(rand() - 0.5) * 0.3, 0.3 + rand() * 1.2, -0.27], scale: [0.03, 0.12, 0.03], finish: 'glow' });
  return kit;
}

/** One of the broken stones around the end of a world: black glass, with fire in the cracks. */
function monolith({ seed = 0 }) {
  const rand = random(seed * 5 + 3), kit = new Kit(), tall = [6.6, 5.2, 7.4][seed % 3], lean = (rand() - 0.5) * 0.14;
  const part = new Kit().add(rod(0.62, 1.05, tall, 5), '#16131b', { at: [0, tall / 2 - 0.5, 0], scale: [1, 1, 0.62], top: '#3a2c38', finish: 'gloss' }).add(cone(0.62, 1.5, 5), '#2c2230', { at: [0.06, tall + 0.2, 0], rot: [0, 0, -0.06], scale: [1, 1, 0.62], top: '#8a4a30', finish: 'gloss' });
  for (let i = 0; i < 5; i++) part.add(box(), i % 2 ? '#ff6a1c' : '#ffa83c', { at: [(rand() - 0.5) * 0.5, 0.8 + i * (tall / 6), -0.56 + i * 0.045], rot: [0, 0, (rand() - 0.5) * 1.4], scale: [0.05, 0.5 + rand() * 0.5, 0.06], finish: 'glow' });
  kit.include(part, { rot: [0.03, 0, lean] }); for (let i = 0; i < 5; i++) { const a = i * 1.3 + rand(); kit.add(boulder(seed * 7 + i, 1, 0.5), '#1f1a24', { at: [Math.cos(a) * 1.15, 0.05, Math.sin(a) * 1], scale: [0.35 + rand() * 0.25, 0.3, 0.3 + rand() * 0.2], finish: 'gloss' }); }
  return kit;
}

function basalt() {
  const rand = random(8);
  const kit = new Kit();
  // Unit height; the world stretches it. The middle column is the one to stand on.
  kit.add(rod(0.72, 0.76, 1.6, 6), '#3d3639', { at: [0, 0.2, 0], top: '#6b6063', finish: 'stone' });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.5, h = 0.35 + rand() * 0.55;
    kit.add(rod(0.36, 0.4, h + 0.6, 6), '#332d31', { at: [Math.cos(a) * 0.86, h / 2 - 0.3, Math.sin(a) * 0.86], rot: [0, rand(), 0], top: '#5a4f52', finish: 'stone' });
  }
  return kit;
}

function ice({ seed }) {
  const rand = random(seed * 3 + 12);
  const kit = new Kit();
  for (let i = 0; i < 6; i++) {
    const a = i * 1.1 + rand(), d = i ? 0.45 : 0, h = i ? 0.9 + rand() * 1.3 : 2.9;
    kit.add(rod(0.02, i ? 0.24 : 0.4, h, 6), '#4fa3d4', { at: [Math.cos(a) * d, h / 2 - 0.2, Math.sin(a) * d], rot: [Math.sin(a) * d * 0.6, rand() * 3, -Math.cos(a) * d * 0.6], top: '#e8fbff', finish: 'ice' });
  }
  kit.add(boulder(seed + 3, 2, 0.3), '#e6eef8', { at: [0, -0.35, 0], scale: [1, 0.6, 0.95] });
  return kit;
}

function rockPile({ seed, look }) {
  const stones = { moss: ['#8a857b', MOSS, 0.6], snow: ['#8793a3', SNOW, 0.35], volcano: ['#3f383b', new THREE.Color('#5f5254'), 0.75], desert: ['#b5794a', new THREE.Color('#e4c48a'), 0.6], canyon: ['#a84f2c', new THREE.Color('#dc9a5e'), 0.6] }, [stone, cover, from] = stones[look] ?? stones.moss;
  return new Kit()
    .add(boulder(seed * 9 + 2, 2, 0.45), stone, { at: [0, 0.15, 0], scale: [1, 0.72, 1], finish: 'stone', paint: covered(cover, from) })
    .add(boulder(seed * 9 + 5, 1, 0.4), stone, { at: [0.85, 0, 0.3], scale: 0.38, finish: 'stone', paint: covered(cover, from) });
}

function log() {
  const kit = new Kit()
    .add(limb([[-2.3, 0.42, 0], [-0.7, 0.46, 0.05], [0.8, 0.44, -0.04], [2.3, 0.4, 0]], [0.5, 0.52, 0.48, 0.44], 14), '#5f4632', { skin: 'bark', top: '#86694a', paint: covered(MOSS, 0.45, 0.75) });
  for (const [s, r] of [[-1, 0.47], [1, 0.41]]) {
    kit.add(rod(r, r, 0.03, 16), '#c49a66', { at: [s * 2.31, 0.41, 0], rot: [0, 0, Math.PI / 2] });
    kit.add(ring(r * 0.55, 0.018), '#8f6a42', { at: [s * 2.33, 0.41, 0], rot: [0, Math.PI / 2, 0] });
  }
  kit.add(limb([[0.9, 0.7, 0], [1.1, 1.2, 0.2], [1.4, 1.5, 0.25]], [0.14, 0.09, 0.03], 7), '#5f4632');
  for (const [x, z] of [[-1.2, -0.45], [-0.8, -0.5], [-1.5, -0.42]]) kit.add(ball(12, 6), '#d98a4a', { at: [x, 0.5, z], scale: [0.19, 0.045, 0.14], top: '#f3c98a' });
  return kit;
}

function mushroom({ seed }) {
  const kit = new Kit();
  for (const [x, z, s] of [[0, 0, 1], [0.42, 0.2, 0.65], [-0.3, 0.32, 0.5]]) {
    kit.add(limb([[x, -0.1, z], [x + 0.03, 0.3 * s, z], [x, 0.62 * s, z]], [0.13 * s, 0.09 * s, 0.09 * s], 9), '#eadfc8');
    kit.add(new THREE.SphereGeometry(1, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), seed ? '#b8522f' : '#c98a45', { at: [x, 0.52 * s, z], scale: [0.42 * s, 0.32 * s, 0.42 * s], top: seed ? '#ee8f58' : '#f0c078' });
    if (seed) for (let i = 0; i < 6; i++) kit.add(ball(6, 4), '#fff3da', { at: [x + Math.cos(i * 1.1) * 0.27 * s, 0.75 * s, z + Math.sin(i * 1.1) * 0.27 * s], scale: 0.045 * s });
  }
  return kit;
}

function bush({ seed, look }) {
  const rand = random(seed + 200);
  const kit = new Kit();
  const [low, high] = [['#3f6b33', '#8db04c'], ['#4a7434', '#a0b850'], ['#39623a', '#7fa552']].map((c, i) => LEAVES[look]?.[i] ?? c)[seed];
  if (!DETAILED) for (let i = 0; i < 4; i++) kit.add(boulder(rand() * 50, 1, 0.4), low, { at: [Math.cos(i * 1.7) * 0.5, 0.35 + rand() * 0.2, Math.sin(i * 1.7) * 0.5], scale: [0.65, 0.55, 0.65], top: high, finish: 'stone' });
  else for (let i = 0; i < 4; i++) crown(kit, rand, [Math.cos(i * 1.7) * 0.5, 0.35 + rand() * 0.2, Math.sin(i * 1.7) * 0.5], [0.66, 0.56], low, high, { count: 46, size: 0.72 });
  if (seed !== 1) for (let i = 0; i < 14; i++) kit.add(ball(6, 4), seed ? '#d8455a' : '#f2e6ff', { at: [Math.cos(i * 2.4) * 0.85, 0.45 + rand() * 0.45, Math.sin(i * 2.4) * 0.85], scale: 0.055 });
  return kit;
}

const STONES = ['#a39a88', '#8f8a80', '#b3a78e', '#99907c', '#a8a196'];

/** One round, fluted drum of a column. ragged: how deep its top is broken. */
function drum(r0, r1, h, ragged, seed) {
  const sides = 48, rows = 7, at = [], index = [], lump = (a, y) => noise(Math.cos(a) * 1.7 + seed + 20, y * 1.3 + 20, Math.sin(a) * 1.7 + 20);
  for (let j = 0; j <= rows; j++) for (let i = 0; i < sides; i++) {
    const a = (i / sides) * Math.PI * 2, t = j / rows, top = h * (1 - ragged * smooth(0.25, 0.75, lump(a, 0))), y = top * t, flute = 1 - 0.07 * Math.abs(Math.sin(a * 6)) ** 0.7, chip = 1 - 0.3 * smooth(0.62, 0.8, lump(a * 1.0, y * 1.6 + 5)), worn = 1 - 0.07 * (t < 0.01 || t > 0.99 ? 1 : 0), r = mix(r0, r1, t) * flute * chip * worn;
    at.push(Math.cos(a) * r, y, Math.sin(a) * r);
    if (j < rows) { const p = j * sides + i, q = j * sides + ((i + 1) % sides); index.push(p, p + sides, q, q, p + sides, q + sides); }
  }
  for (const [j, y] of [[0, 0], [rows, h * (1 - ragged * 0.62)]]) { const c = at.length / 3; at.push(0, y, 0); for (let i = 0; i < sides; i++) { const p = j * sides + i, q = j * sides + ((i + 1) % sides); if (j) index.push(c, q, p); else index.push(c, p, q); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setIndex(index); g.computeVertexNormals(); return g;
}
const OLD = ['#a79c88', '#9a9080', '#b3a994'];
/** What an old people left: round columns, whole or broken, walls that have half fallen, and low terraces. */
function ruin({ w, d, tall }) {
  const rand = random(Math.round(w * 10 + d * 3 + tall * 7));
  const kit = new Kit(), bottom = -0.8;
  const mossy = (p, n, c) => { const m = noise(p.x * 0.9 + 60, p.z * 0.9 + 60, p.y); if (n.y > 0.4 && m > 0.42) c.lerp(MOSS, 0.75); else if (p.y < 0.5 && m > 0.5) c.lerp(MOSS, 0.4 * (0.5 - Math.max(0, p.y))); };
  if (Math.max(w, d) < 2.3) {
    const r = Math.min(w, d) * 0.43, whole = tall > 3.3, seed = rand() * 40, put = (g, at, more = {}) => kit.add(g, pick(OLD, rand), { at, finish: 'stone', paint: mossy, skin: 'rock', ...more });
    for (const [y, k, h] of [[bottom, 1.16, 0.98], [0.18, 1.06, 0.16]]) kit.add(rockEdge(seed + k), pick(OLD, rand), { at: [0, y + h / 2, 0], scale: [w * k, h, d * k], finish: 'stone', paint: mossy });
    const y0 = 0.34, end = whole ? tall - 0.42 : tall, n = Math.max(1, Math.round((end - y0) / 0.95)), h = (end - y0) / n;
    for (let i = 0; i < n; i++) { const off = (rand() - 0.5) * 0.05; put(drum(r * (1 - i * 0.02), r * (1 - (i + 1) * 0.02), h - 0.015, i === n - 1 && !whole ? 0.55 : 0, seed + i * 3), [off, y0 + i * h, (rand() - 0.5) * 0.05], { rot: [0, rand() * 3, 0] }); }
    if (whole) { put(lathe([[r * 0.9, 0], [r * 1.0, 0.07], [r * 1.25, 0.16], [r * 1.28, 0.22], [0, 0.22]], 32), [0, end, 0]); kit.add(rockEdge(seed + 9), pick(OLD, rand), { at: [0, tall - 0.1, 0], scale: [w * 1.14, 0.2, d * 1.14], finish: 'stone', paint: mossy }); }
    else { const a = rand() * 6.3, out = Math.max(w, d) * 0.95 + 0.35; put(drum(r * 0.95, r * 0.93, 0.85, 0.3, seed + 20), [Math.cos(a) * out, r * 0.72, Math.sin(a) * out], { rot: [Math.PI / 2 + 0.1, 0, a + 0.6] }); for (let i = 0; i < 4; i++) { const b = a + 1 + i * 1.1, q = out * (0.85 + rand() * 0.5); put(boulder(seed + i, 0, 0.5), [Math.cos(b) * q, 0.06, Math.sin(b) * q], { scale: 0.13 + rand() * 0.16 }); } }
    return kit;
  }
  // Walls and terraces of large, worn blocks that do not quite line up. The top course has gaps.
  const wall = Math.min(w, d) < 1.4, along = w >= d, long = Math.max(w, d), thick = Math.min(w, d), courses = Math.max(2, Math.round((tall - bottom) / 0.55)), h = (tall - bottom) / courses;
  const block = (x, y, z, sx, sy, sz) => kit.add(rockEdge(rand() * 50), pick(OLD, rand), { at: [x + (rand() - 0.5) * 0.05, y, z + (rand() - 0.5) * 0.05], rot: [(rand() - 0.5) * 0.03, (rand() - 0.5) * 0.07, (rand() - 0.5) * 0.03], scale: [sx, sy, sz], finish: 'stone', paint: mossy });
  if (!wall) kit.add(box(), '#6e665a', { at: [0, (tall + bottom) / 2 - 0.1, 0], scale: [w - 0.7, tall - bottom - 0.2, d - 0.7] });
  for (let i = 0; i < courses; i++) {
    const y = bottom + h * (i + 0.5), runs = wall ? [[long, !along, [0], thick]] : [[w, false, [-d / 2 + 0.3, d / 2 - 0.3], 0.62], [d - 1.2, true, [-w / 2 + 0.3, w / 2 - 0.3], 0.62]];
    for (const [length, turned, offs, deep] of runs) for (const off of offs) {
      const count = Math.max(2, Math.round(length / 1.15)), cuts = Array.from({ length: count + 1 }, (_, k) => (k === 0 || k === count ? k / count : (k + (rand() - 0.5) * 0.5) / count));
      for (let k = 0; k < count; k++) { const a = (cuts[k] - 0.5) * length, b = (cuts[k + 1] - 0.5) * length, m = (a + b) / 2; if (i === courses - 1 && wall && rand() < 0.35) continue; if (turned) block(off, y, m, deep, h - 0.015, b - a - 0.02); else block(m, y, off, b - a - 0.02, h - 0.015, deep); }
    }
  }
  if (!wall) { const nx = Math.round((w - 1) / 1.1), nz = Math.round((d - 1) / 1.1); for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) block(((i + 0.5) / nx - 0.5) * (w - 1), tall - 0.14, ((j + 0.5) / nz - 0.5) * (d - 1), (w - 1) / nx - 0.03, 0.26, (d - 1) / nz - 0.03); }
  for (let i = 0; i < 5; i++) { const t = (rand() - 0.5) * long, o = (thick / 2 + 0.3 + rand() * 0.5) * (rand() < 0.5 ? -1 : 1); kit.add(boulder(rand() * 30, 0, 0.5), pick(OLD, rand), { at: [along ? t : o, 0.08, along ? o : t], scale: 0.16 + rand() * 0.2, finish: 'stone', paint: mossy }); }
  return kit;
}

// ---------------------------------------------------------------- Village

const TIMBER = '#5b3f2b', TIMBER_LIGHT = '#8a6444';

function windmill() {
  const rand = random(5);
  const kit = new Kit();
  for (let i = 0; i < 6; i++) {
    const y = 0.2 + i * 0.32, r = 2.5 - i * 0.07;
    for (let k = 0; k < 18; k++) {
      const a = (k + (i % 2) * 0.5) * (Math.PI / 9);
      kit.add(brick(rand() * 40), pick(STONES, rand), { at: [Math.cos(a) * r, y, Math.sin(a) * r], rot: [0, -a, 0], scale: [0.4, 0.34, 0.9], finish: 'stone' });
    }
  }
  kit.add(rod(1.45, 2.2, 6.4, 10), '#e6d6b4', { at: [0, 5, 0], top: '#f3e8cd' });
  for (let i = 0; i < 10; i++) {
    const a = ((i + 0.5) / 10) * Math.PI * 2;
    kit.add(limb([[Math.cos(a) * 2.2, 1.9, Math.sin(a) * 2.2], [Math.cos(a) * 1.45, 8.2, Math.sin(a) * 1.45]], [0.09, 0.08], 5), TIMBER);
  }
  kit.add(rod(1.75, 1.75, 0.25, 12), TIMBER, { at: [0, 8.2, 0] });
  kit.add(cone(1.95, 2.2, 12), '#8a4632', { at: [0, 9.4, 0], top: '#d08058', finish: 'stone' });
  kit.add(box(), '#7a4a2c', { at: [0, 1.1, -2.42], scale: [1.1, 2.1, 0.3], top: '#a06a40' });
  kit.add(box(), '#ffe09a', { at: [0, 4.6, -1.93], rot: [-0.11, 0, 0], scale: [0.6, 0.8, 0.12], finish: 'glow' });
  kit.add(rod(0.17, 0.17, 1.5, 8), TIMBER, { at: [0, 7.6, -1.9], rot: [Math.PI / 2, 0, 0] });
  return kit;
}

/** The turning part of the windmill, centred on its axle. */
export function windmillSails() {
  const kit = new Kit().add(ball(12, 8), '#d9a441', { scale: 0.3, finish: 'metal' });
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const c = Math.cos(a), s = Math.sin(a);
    const at = (x, y) => [x * c - y * s, x * s + y * c, 0];
    kit.add(box(), TIMBER, { at: at(0, 2.2), rot: [0, 0, a], scale: [0.14, 4.3, 0.12] });
    kit.add(box(), '#f3e8cd', { at: at(0.48, 2.6), rot: [0, 0, a], scale: [0.78, 3.3, 0.04], top: '#fff8e6' });
    for (let k = 0; k < 6; k++) kit.add(box(), TIMBER_LIGHT, { at: at(0.45, 1.05 + k * 0.62), rot: [0, 0, a], scale: [0.9, 0.05, 0.08] });
  }
  return kit;
}

function well() {
  const rand = random(6);
  const kit = new Kit();
  for (let i = 0; i < 3; i++) {
    for (let k = 0; k < 12; k++) {
      const a = (k + (i % 2) * 0.5) * (Math.PI / 6);
      kit.add(brick(rand() * 40), pick(STONES, rand), { at: [Math.cos(a) * 1.15, 0.12 + i * 0.32, Math.sin(a) * 1.15], rot: [0, -a, 0], scale: [0.42, 0.34, 0.62], finish: 'stone', paint: covered(MOSS, 0.7, 0.35) });
    }
  }
  kit.add(rod(1, 1, 0.05, 24), '#3f9ab8', { at: [0, WELL.water - 0.025, 0], finish: 'gloss' });
  for (const s of [-1, 1]) kit.add(box(), TIMBER, { at: [s * 1.2, 1.5, 0], scale: [0.18, 2.9, 0.18], top: TIMBER_LIGHT });
  kit.add(rod(0.09, 0.09, 2.6, 8), TIMBER_LIGHT, { at: [0, 2.1, 0], rot: [0, 0, Math.PI / 2] });
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) kit.add(box(), i % 2 ? '#8a4632' : '#b5603f', { at: [-1.3 + i * 0.52, 3.05, s * 0.5], rot: [s * 0.7, 0, 0], scale: [0.5, 0.1, 1.35] });
  // The bucket stands on the rim, so there is room to splash about.
  kit.add(rod(0.03, 0.03, 0.9, 5), '#c9b48a', { at: [-0.62, 2.1, 0], rot: [0, 0, Math.PI / 2] }).add(rod(0.13, 0.13, 0.5, 10), '#c9b48a', { at: [-0.62, 2.1, 0], rot: [0, 0, Math.PI / 2] });
  kit.add(rod(0.22, 0.17, 0.34, 12), TIMBER_LIGHT, { at: [-0.75, 1.09, -0.88] });
  for (const { z, top } of WELL.steps) {
    kit.add(box(), TIMBER_LIGHT, { at: [0, top - 0.05, z], scale: [WELL.wide, 0.1, 0.4], top: '#b58a5c' });
    if (top > 0.1) for (const s of [-1, 1]) kit.add(box(), TIMBER, { at: [s * (WELL.wide / 2 - 0.08), (top - 0.1) / 2, z], scale: [0.1, top - 0.1, 0.34] });
  }
  return kit;
}

function stall({ seed }) {
  const rand = random(seed + 50);
  const kit = new Kit().add(box(), TIMBER_LIGHT, { at: [0, 0.98, 0], scale: [3, 0.12, 1.5], top: '#b58a5c' });
  kit.add(box(), TIMBER, { at: [0, 0.48, 0], scale: [2.8, 0.95, 1.3] });
  for (const x of [-1.4, 1.4]) for (const z of [-0.65, 0.65]) kit.add(rod(0.06, 0.06, 2.8, 7), TIMBER, { at: [x, 1.4, z] });
  const cloth = [['#7a4f9a', '#f2c14e'], ['#4c8fa8', '#f3ead2'], ['#4f8a4a', '#f3ead2'], ['#c4503a', '#f3ead2'], ['#2f8a8a', '#f7d9e4'], ['#2c3f7a', '#f2c14e']][seed];
  for (let i = 0; i < 8; i++) {
    const x = -1.58 + (i + 0.5) * 0.395;
    kit.add(box(), cloth[i % 2], { at: [x, 2.85, 0], rot: [-0.16, 0, 0], scale: [0.395, 0.05, 1.9] });
    kit.add(leaf, cloth[i % 2], { at: [x, 2.72, -0.95], scale: [0.4, 0.32, 0.2], finish: 'cloth' });
  }
  if (!seed) {
    // The shop: hats to try on
    ['wizard', 'flowers', 'crown', 'cowboy', 'pumpkin'].forEach((name, i) => {
      const x = -1.15 + i * 0.575;
      kit.add(rod(0.03, 0.03, 0.4, 6), TIMBER, { at: [x, 1.2, 0] }).add(ball(12, 8), '#e6cfa8', { at: [x, 1.42, 0], scale: [0.13, 0.12, 0.13] });
      kit.include(hatKit(name), { at: [x, 1.48, 0], scale: 0.145 });
    });
    return kit;
  }
  if (seed === 4) {
    // Glasses on little stands, and scarves over a rail
    for (let i = 0; i < 4; i++) {
      const x = -1.1 + i * 0.5, color = ['#e8b440', '#23222b', '#f05a8a', '#3f9ae0'][i];
      kit.add(rod(0.025, 0.05, 0.28, 6), TIMBER, { at: [x, 1.16, 0.2] });
      for (const s of [-1, 1]) kit.add(ring(0.09, 0.022), color, { at: [x + s * 0.11, 1.34, 0.24], finish: 'gloss' });
    }
    kit.add(rod(0.03, 0.03, 0.75, 6), TIMBER, { at: [0.72, 1.4, 0] }).add(rod(0.025, 0.025, 1.1, 6), TIMBER, { at: [0.85, 1.75, 0], rot: [0, 0, Math.PI / 2] });
    ['#c43c4a', '#f2c14e', '#4f8a4a', '#7a4f9a'].forEach((color, i) => kit.add(leaf, color, { at: [0.45 + i * 0.27, 1.8, 0.05], scale: [0.26, 0.66, 0.3], top: '#f3ead2', finish: 'cloth' }));
    return kit;
  }
  if (seed === 5) {
    // Jars full of light, one for each kind of trail
    ['#ffd23c', '#ff5a8a', '#5ac8ff', '#8ae05a', '#c08aff', '#ff8a2c', '#ffffff'].forEach((color, i) => {
      const x = -1.2 + i * 0.4, z = i % 2 ? 0.28 : -0.18;
      kit.add(ball(12, 8), color, { at: [x, 1.2, z], scale: [0.13, 0.15, 0.13], finish: 'glow' }).add(rod(0.08, 0.1, 0.1, 10), '#8a6444', { at: [x, 1.37, z] }).add(ring(0.13, 0.02), '#e8b440', { at: [x, 1.1, z], rot: [Math.PI / 2, 0, 0], finish: 'metal' });
    });
    return kit;
  }
  if (seed === 2) {
    // Fruit in crates
    ['#d8362c', '#f0a02c', '#8fb83c', '#7a3a8a'].forEach((color, k) => {
      const x = -1.08 + k * 0.72;
      kit.add(box(), TIMBER, { at: [x, 1.1, 0], scale: [0.64, 0.16, 1.1], top: TIMBER_LIGHT });
      for (let i = 0; i < 15; i++) kit.add(ball(9, 7), color, { at: [x - 0.2 + (i % 3) * 0.2, 1.23 + (i % 2) * 0.04, -0.42 + Math.floor(i / 3) * 0.21], scale: 0.11, top: '#fff0c0' });
    });
    return kit;
  }
  if (seed === 3) {
    // Pots and bottles
    for (let i = 0; i < 12; i++) {
      const x = -1.2 + (i % 6) * 0.48, z = i < 6 ? -0.3 : 0.3, color = ['#c4703c', '#3f8ab8', '#4fa86a', '#b83a7a'][i % 4];
      kit.add(limb([[x, 1.04, z], [x, 1.22, z], [x, 1.4, z], [x, 1.55, z]], [0.1, 0.17, 0.08, 0.09], 12), color, { top: '#ffe8c8', finish: 'gloss' });
    }
    return kit;
  }
  for (let i = 0; i < 26; i++) {
    const x = -1.2 + (i % 9) * 0.3, z = -0.45 + Math.floor(i / 9) * 0.4;
    kit.add(limb([[x - 0.12, 1.1, z], [x, 1.17, z + 0.04], [x + 0.13, 1.1, z]], [0.05, 0.09, 0.05], 7), '#c98a45', { top: '#eab672' });
  }
  return kit;
}

const barrel = () => new Kit()
  .add(limb([[0, 0, 0], [0, 0.5, 0], [0, 1, 0]], [0.36, 0.47, 0.36], 14), '#7a5434', { top: '#a87a4c' })
  .add(ring(0.43, 0.025), '#6d747e', { at: [0, 0.26, 0], rot: [Math.PI / 2, 0, 0], finish: 'metal' })
  .add(ring(0.43, 0.025), '#6d747e', { at: [0, 0.74, 0], rot: [Math.PI / 2, 0, 0], finish: 'metal' });

const lantern = () => new Kit()
  .add(rod(0.07, 0.11, 2.8, 8), TIMBER, { at: [0, 1.3, 0], top: TIMBER_LIGHT })
  .add(limb([[0, 2.55, 0], [0.25, 2.85, 0], [0.55, 2.75, 0]], [0.05, 0.05, 0.04], 6), TIMBER)
  .add(rod(0.13, 0.11, 0.28, 6), '#ffd070', { at: [0.55, 2.42, 0], finish: 'glow' })
  .add(cone(0.2, 0.16, 6), '#3f3833', { at: [0.55, 2.64, 0] })
  .add(rod(0.14, 0.14, 0.04, 6), '#3f3833', { at: [0.55, 2.26, 0] });

const fence = () => new Kit()
  .add(box(), TIMBER_LIGHT, { at: [0, 0.68, 0], rot: [0, 0, 0.02], scale: [2.05, 0.12, 0.07] })
  .add(box(), TIMBER_LIGHT, { at: [0, 0.36, 0], rot: [0, 0, -0.03], scale: [2.05, 0.12, 0.07] })
  .add(rod(0.07, 0.08, 1.2, 7), TIMBER, { at: [-1, 0.42, 0] })
  .add(rod(0.07, 0.08, 1.2, 7), TIMBER, { at: [1, 0.42, 0] });

function campfire() {
  const kit = new Kit();
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    kit.add(boulder(i, 1, 0.4), '#8a857b', { at: [Math.cos(a) * 0.7, 0.05, Math.sin(a) * 0.7], scale: 0.2, finish: 'stone' });
  }
  for (let i = 0; i < 5; i++) {
    const a = i * 1.257;
    kit.add(limb([[Math.cos(a) * 0.5, 0.05, Math.sin(a) * 0.5], [Math.cos(a) * 0.05, 0.42, Math.sin(a) * 0.05]], [0.085, 0.07], 7), '#4a3324', { top: '#1f1714' });
  }
  for (const [x, z, h, c] of [[0, 0, 1, '#ff8a2a'], [0.16, 0.08, 0.65, '#ff6a1c'], [-0.14, 0.1, 0.6, '#ff6a1c'], [0.02, -0.16, 0.7, '#ffb03c']]) kit.add(cone(0.17, h, 7), c, { at: [x, 0.2 + h / 2, z], top: '#ffe89a', finish: 'glow' });
  return kit;
}

export const PROPS = { oak, tree, pine, snowpine: pine, deadtree, basalt, monolith, ice, boulder: rockPile, log, mushroom, bush, ruin, windmill, well, stall, barrel, lantern, fence, campfire, ...DWELLINGS, ...OWLERY, ...MASONRY, ...WILDS, ...MIRE, ...MINE, ...KIN_HOMES };
