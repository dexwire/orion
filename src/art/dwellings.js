// Models of the three small peoples: goblin huts, the kobolds' burrows and the gnomes' oak, plus what stands in the caves.
// Like props.js, each builder returns a Kit.
import * as THREE from 'three';
import { Kit, ball, boulder, box, cone, crown, lathe, limb, plume, ring, rod } from './kit.js';
import { TRUNK_DOOR } from './shape.js';
import { OAK_FORT } from './shape.js';
import { mix, noise, random } from './noise.js';
import { CRYSTAL_COLORS } from './shape.js';

const TIMBER = '#5b3f2b', TIMBER_LIGHT = '#8a6444', IRON = '#5a5f6a', BONE = '#efe3c8', WARM = '#ffc46a', GOLD = '#e8b440';
const MOSS = new THREE.Color('#7d9a45'), SNOW = new THREE.Color('#f4f8ff');
const straw = plume(0.1), leaf = plume(0.15);
const pick = (list, rand) => list[Math.floor(rand() * list.length)];
export const round = (r, a, y = 0) => [Math.cos(a) * r, y, Math.sin(a) * r];

/** A plank or beam between two points. */
export function beam(kit, a, b, size, color, options = {}) {
  const from = new THREE.Vector3(...a), to = new THREE.Vector3(...b);
  const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), to.clone().sub(from).normalize()));
  const [w, d] = Array.isArray(size) ? size : [size, size];
  kit.add(box(), color, { at: from.clone().add(to).multiplyScalar(0.5).toArray(), rot: [e.x, e.y, e.z], scale: [w, from.distanceTo(to), d], ...options });
}

/** A round window or door frame on a wall: at the middle, turned like a house front (-Z). */
export function porthole(kit, at, turn, r, { door = false, color = '#7a4a2c', glass = WARM } = {}) {
  const [x, y, z] = at, s = Math.sin(turn), c = Math.cos(turn);
  const put = (geometry, tint, ox, oy, oz, scale, finish, rot = [0, turn, 0]) => kit.add(geometry, tint, { at: [x + ox * c + oz * s, y + oy, z - ox * s + oz * c], rot, order: 'YXZ', scale, finish });
  put(ball(20, 12), door ? color : glass, 0, 0, 0, [r, r, 0.07], door ? 'matte' : 'glow');
  put(ring(r, r * 0.13), TIMBER, 0, 0, -0.04, 1);
  if (door) {
    for (const k of [-0.45, 0, 0.45]) put(box(), TIMBER, k * r, 0, -0.065, [0.03, r * 1.7, 0.02]);
    put(ball(8, 6), GOLD, r * 0.6, 0, -0.1, 0.06, 'metal');
    put(ball(12, 8), glass, 0, r * 0.45, -0.075, [r * 0.24, r * 0.24, 0.03], 'glow');
  } else {
    put(box(), TIMBER, 0, 0, -0.06, [0.05, r * 1.9, 0.04]);
    put(box(), TIMBER, 0, 0, -0.06, [r * 1.9, 0.05, 0.04]);
  }
}

// ---------------------------------------------------------------- Goblins

// A lopsided hut of mud and planks under a big shaggy hat of straw, with whatever was lying around nailed onto it.
function hut({ seed, look }) {
  const rand = random(seed * 23 + 9);
  const kit = new Kit();
  const mud = ['#a88a5c', '#9a7f5a', '#b0905f', '#8f7a54', '#a8845a', '#9c8658'][seed];
  const [low, high] = [['#7a6a2e', '#d2b860'], ['#6a6a34', '#b5b45e'], ['#8a6430', '#dda85a'], ['#6f5a34', '#c4a464'], ['#5f6a38', '#a8b05c'], ['#8a5a34', '#d49a5c']][seed];
  const icy = look === 'snow' ? (p, n, c) => { if (noise(p.x * 1.3 + 30, p.z * 1.3 + 30, p.y) > 0.32) c.lerp(SNOW, 0.92); } : undefined; // snow on the straw
  const R = 2.35, WALL = 2.1;
  kit.add(lathe([[R * 0.98, -0.5], [R * 1.05, 0.3], [R * 1.02, 1.1], [R * 0.93, WALL], [R * 0.7, WALL + 0.5]], 26), mud, { finish: 'stone', top: '#d8bf8c', paint: (p, n, c) => {
    const l = 1 + (noise(p.x * 1.4 + 20, p.y * 1.4, p.z * 1.4 + 20 + seed * 9) - 0.5) * 0.14;
    p.x *= l; p.z *= l;
    c.multiplyScalar(0.85 + noise(p.x * 3 + 40, p.y * 3 + 40, p.z * 3) * 0.3);
  } });
  // Mismatched planks and posts
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + rand() * 0.2;
    if (Math.abs(Math.sin(a) + 1) < 0.08) continue;
    beam(kit, round(R * 1.06, a, -0.3), round(R * 0.98, a + (rand() - 0.5) * 0.12, WALL + 0.25), 0.15 + rand() * 0.06, TIMBER, { top: TIMBER_LIGHT });
  }
  for (let i = 0; i < 7; i++) {
    const a = -0.9 + i * 0.75 + rand() * 0.2, y = 0.5 + rand() * 1.1;
    const [x, , z] = round(R * 1.05, a);
    if (z < -R * 0.75) continue;
    kit.add(box(), pick(['#7a5a3c', '#94683f', '#6b7a5a', '#8a4a3a', '#5a6f7a'], rand), { at: [x, y, z], rot: [0, Math.PI / 2 - a, (rand() - 0.5) * 0.5], order: 'YXZ', scale: [0.9 + rand() * 0.5, 0.26, 0.08] });
  }
  // Roof: rows of straw around a leaning cone
  const lean = [(rand() - 0.5) * 0.9, (rand() - 0.5) * 0.9];
  const PEAK = 2.5 + rand() * 0.5;
  const spine = (t) => [lean[0] * t * t, WALL + 0.05 + PEAK * t, lean[1] * t * t];
  kit.add(limb([spine(0), spine(0.4), spine(0.75), spine(1.02)], [R * 1.12, R * 0.78, R * 0.36, 0.06], 18), low, { finish: 'stone' });
  for (let row = 0; row < 7; row++) {
    const t = row / 7, r = R * (1.2 - t * 1.05), count = Math.round(10 + (1 - t) * 22);
    const [cx, cy, cz] = spine(t + 0.17);
    for (let i = 0; i < count; i++) {
      const a = ((i + (row % 2) * 0.5) / count) * Math.PI * 2;
      kit.add(straw, rand() > 0.3 ? low : high, { at: [cx + Math.cos(a) * r * 0.86, cy, cz + Math.sin(a) * r * 0.86], rot: [0.85 + rand() * 0.14, -a - Math.PI / 2, (rand() - 0.5) * 0.2], order: 'YXZ', scale: [0.62, 1.05 + rand() * 0.3, 0.7], finish: 'cloth', skin: 'thatch', top: high, paint: icy });
    }
  }
  const [tx, ty, tz] = spine(1);
  kit.add(limb([[tx, ty - 0.2, tz], [tx + lean[0] * 0.2, ty + 0.35, tz], [tx + 0.25, ty + 0.7, tz + 0.1]], [0.12, 0.07, 0.02], 7), TIMBER);
  if (seed % 2) kit.add(ball(10, 8), BONE, { at: [tx + 0.1, ty + 0.55, tz - 0.05], scale: [0.14, 0.13, 0.16] }).add(limb([[tx + 0.18, ty + 0.6, tz], [tx + 0.36, ty + 0.72, tz], [tx + 0.38, ty + 0.92, tz]], [0.05, 0.04, 0.005], 6), BONE);
  else for (let i = 0; i < 3; i++) kit.add(leaf, ['#c43c4a', '#f2c14e', '#4bb3a7'][i], { at: [tx + 0.22 + i * 0.03, ty + 0.72 - i * 0.17, tz + 0.1], rot: [0.3, 0.5, 1.5], scale: [0.22, 0.6, 0.2], finish: 'cloth' });
  // A patch of cloth and a crooked stove pipe
  const patch = pick(['#a8433a', '#54699a', '#7a4f9a', '#3f8a78'], rand);
  kit.add(box(), patch, { at: [R * 0.62, WALL + 0.95, -R * 0.45], rot: [-0.75, -0.9, 0.15], order: 'YXZ', scale: [0.85, 0.75, 0.07] });
  const px = -R * 0.55, pz = R * 0.4;
  kit.add(limb([[px, WALL + 0.6, pz], [px, WALL + 2.1, pz], [px - 0.25, WALL + 2.5, pz], [px - 0.25, WALL + 3, pz]], [0.17, 0.17, 0.16, 0.18], 9), IRON, { finish: 'metal' });
  kit.add(cone(0.32, 0.22, 8), '#3f434c', { at: [px - 0.25, WALL + 3.2, pz], finish: 'metal' });
  // Round door between two tusks, round windows, a lantern
  porthole(kit, [0, 0.9, -R * 1.05], 0, 0.82, { door: true, color: ['#8a4632', '#4f7a5a', '#7a5a9a', '#b0702e', '#3f6f8a', '#8a4632'][seed] });
  kit.add(limb([[0.95, -0.1, -R * 1.08], [1.18, 0.95, -R * 1.16], [0.82, 1.95, -R * 1.22], [0.3, 2.2, -R * 1.24]], [0.17, 0.14, 0.09, 0.012], 9), '#d8c6a0', { top: BONE, mirror: true });
  kit.add(boulder(3, 1, 0.3), '#8a857b', { at: [0, -0.02, -R - 0.75], scale: [0.85, 0.16, 0.5], finish: 'stone' });
  for (const [a, y] of [[-0.75, 1.25], [-2.4, 1.3], [0.9, 1.3], [2.5, 1.2]]) porthole(kit, round(R * 1.03, a, y), Math.PI * 1.5 - a, 0.32 + rand() * 0.1);
  kit.add(rod(0.02, 0.02, 0.4, 5), TIMBER, { at: [-0.95, 1.9, -R - 0.5] }).add(ball(10, 8), '#ffb84a', { at: [-0.95, 1.62, -R - 0.5], scale: [0.14, 0.17, 0.14], finish: 'glow' });
  for (let i = 0; i < 3; i++) kit.add(new THREE.SphereGeometry(1, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), i % 2 ? '#c4553a' : '#d99a4a', { at: [R * 0.98 + i * 0.12, 0.15 + i * 0.16, 0.9 - i * 0.35], scale: [0.24, 0.13, 0.24], top: '#f4c98a' });
  return kit;
}

// A big flat drum with a tight skin, to bounce on
function drum({ seed }) {
  const kit = new Kit();
  const paint = ['#d8492f', '#3f8a78', '#7a4f9a'][seed];
  kit.add(lathe([[0.8, -0.3], [0.93, 0.02], [0.9, 0.24]], 28), paint, { top: '#f2c14e' });
  kit.add(rod(0.86, 0.86, 0.04, 28), '#f3e2bd', { at: [0, 0.27, 0] }).add(ring(0.88, 0.07), TIMBER, { at: [0, 0.25, 0], rot: [Math.PI / 2, 0, 0] });
  // A star in the middle
  for (let i = 0; i < 5; i++) kit.add(cone(0.13, 0.42, 3), paint, { at: round(0.24, i * 1.2566 + 0.3, 0.286), rot: [0, -(i * 1.2566 + 0.3), -Math.PI / 2], order: 'YXZ', scale: [0.08, 1, 1] });
  kit.add(rod(0.2, 0.2, 0.02, 14), paint, { at: [0, 0.285, 0] });
  for (let i = 0; i < 10; i++) {
    const a = i * 0.6283;
    kit.add(ball(8, 6), GOLD, { at: round(0.95, a, 0.22), scale: 0.055, finish: 'metal' });
    beam(kit, round(0.95, a, 0.22), round(0.93, a + 0.31, -0.02), 0.025, '#f3e2bd');
  }
  return kit;
}

// A pole with painted faces, tusks and feathers
function totem({ seed }) {
  const kit = new Kit().add(limb([[0, -0.3, 0], [0.04, 1.4, 0], [0, 3.1, 0]], [0.3, 0.26, 0.2], 10), '#7a5434', { top: '#a07448' });
  ['#a8433a', '#3f8a78', '#d99a3a'].forEach((color, i) => {
    const y = 0.65 + i * 0.85;
    kit.add(ball(16, 10), color, { at: [0, y, 0], scale: [0.36, 0.33, 0.34], top: '#e8d4a0' });
    kit.add(ball(10, 8), '#fbf4e2', { at: [0.14, y + 0.08, -0.29], scale: [0.09, 0.1, 0.06], mirror: true }).add(ball(8, 6), '#2b2320', { at: [0.14, y + 0.08, -0.34], scale: [0.04, 0.05, 0.03], mirror: true });
    kit.add(limb([[-0.17, y - 0.1, -0.3], [0, y - (i % 2 ? 0.05 : 0.17), -0.36], [0.17, y - 0.1, -0.3]], [0.02, 0.035, 0.02], 6), '#4d2420');
    kit.add(cone(0.035, 0.11, 6), BONE, { at: [0.09, y - 0.07, -0.34], mirror: true });
    if ((i + seed) % 2) kit.add(limb([[0.3, y, 0], [0.55, y + 0.05, 0], [0.62, y + 0.3, -0.05]], [0.08, 0.06, 0.008], 7), BONE, { mirror: true });
    else kit.add(leaf, color, { at: [0.34, y + 0.1, 0.02], rot: [0, 0, 2.2], scale: [0.25, 0.55, 0.2], top: '#fbf4e2', finish: 'cloth', mirror: true });
  });
  for (let i = -2; i <= 2; i++) kit.add(leaf, ['#c43c4a', '#f2c14e', '#4bb3a7'][(i + 2) % 3], { at: [i * 0.05, 3, 0], rot: [0, 0, Math.PI - i * 0.35], scale: [0.2, 0.75, 0.2], finish: 'cloth' });
  return kit;
}

function cauldron() {
  const kit = new Kit().add(lathe([[0.001, 0.25], [0.45, 0.3], [0.66, 0.62], [0.6, 0.98], [0.68, 1.08]], 20), '#3c4048', { finish: 'metal' }).add(rod(0.58, 0.58, 0.04, 20), '#8fd04a', { at: [0, 0.97, 0], finish: 'glow' });
  for (const [x, z, s] of [[0.2, 0.1, 0.12], [-0.2, -0.15, 0.09], [-0.05, 0.3, 0.07]]) kit.add(ball(10, 6), '#c4f07a', { at: [x, 1, z], scale: s, finish: 'glow' });
  for (let i = 0; i < 5; i++) kit.add(limb([round(0.6, i * 1.26, 0.05), round(0.08, i * 1.26, 0.25)], [0.08, 0.06], 6), '#4a3324');
  for (let i = 0; i < 4; i++) kit.add(cone(0.12, 0.4, 6), '#ff8a2a', { at: round(0.35, i * 1.57 + 0.4, 0.25), top: '#ffe89a', finish: 'glow' });
  return kit.add(limb([[0.1, 0.9, 0], [0.4, 1.4, 0.1], [0.65, 1.9, 0.12]], [0.05, 0.035, 0.03], 7), TIMBER_LIGHT);
}

// ---------------------------------------------------------------- Caves

// The frame of an opening, drawn for one 2.9 m to each side. It leads towards -Z.
function cavemouth({ look }) {
  const rand = random(look.length * 7);
  const kit = new Kit();
  const [stone, cover, from] = { snow: ['#7f8c9e', SNOW, 0.25], volcano: ['#3f383b', new THREE.Color('#6a4a40'), 0.7], kobold: ['#a8794e', new THREE.Color('#e4c48a'), 0.55], desert: ['#b5794a', new THREE.Color('#ecca8a'), 0.5], forest: ['#7c766a', MOSS, 0.35], canyon: ['#a8522e', new THREE.Color('#d8905c'), 0.55], mine: ['#5a4c46', new THREE.Color('#7a6248'), 0.6], marsh: ['#5f5e4c', new THREE.Color('#71863a'), 0.3], waterfall: ['#4f5a58', new THREE.Color('#6a8a44'), 0.35] }[look];
  const paint = (p, n, c) => { if (n.y > from) c.lerp(cover, 0.85); };
  const rock = (x, y, z, s) => kit.add(boulder(rand() * 90, 2, 0.4), stone, { at: [x, y, z], rot: [rand(), rand() * 6, rand()], scale: [s, s * 0.92, s * 1.05], finish: 'stone', paint });
  for (const [z, out, size, n] of [[0.1, 0.75, 1.1, 13], [-1.2, 1.6, 1.5, 11], [1.1, 1.75, 1.15, 9]]) {
    for (let i = 0; i < n; i++) {
      const a = (i / (n - 1)) * Math.PI;
      const high = z > 1 ? 0.72 : 1; // lower at the very front
      rock(Math.cos(a) * (2.9 + out), Math.sin(a) * (5.0 + out * 0.9) * high - 0.2, z, size * (0.85 + rand() * 0.35));
    }
  }
  if (look === 'snow') for (let i = -4; i <= 4; i++) kit.add(cone(0.13, 0.7 + rand() * 0.8, 6), '#a8dcf4', { at: [i * 0.55, 5.1 - (i * i) * 0.12, 0.5], rot: [Math.PI, 0, 0], top: '#e8f8ff', finish: 'ice' });
  if (look === 'volcano') for (const s of [-1, 1]) for (let i = 0; i < 3; i++) kit.add(ball(8, 6), '#ff6a1c', { at: [s * (3.2 + i * 0.5), 0.6 + i * 1.3, 0.85], scale: [0.08, 0.35, 0.12], finish: 'glow' });
  if (look === 'waterfall') {
    // A lip of rock that the water runs over, and ferns that hang down beside it
    for (let i = -3; i <= 3; i++) kit.add(boulder(i + 20, 2, 0.35), stone, { at: [i * 0.85, 6.15 - i * i * 0.07, 1.25], scale: [0.75, 0.42, 0.95], finish: 'stone', paint });
  }
  if (look === 'waterfall' || look === 'marsh') for (const s of [-1, 1]) for (let i = 0; i < 9; i++) {
    const a = 0.25 + i * 0.12, out = 3.7 + rand() * 0.7, long = 1.1 + rand() * 1.2;
    kit.add(leaf, '#4f7a3a', { at: [s * Math.cos(a) * out, Math.sin(a) * (out + 1.7), 1.75 + rand() * 0.3], rot: [-0.25, 0, s * 0.25], scale: [0.3 + rand() * 0.2, long, 0.3], top: '#a8c85a', finish: 'cloth' });
    if (look === 'marsh' && i % 3 === 0) kit.add(ball(10, 8), '#7af0d8', { at: [s * (3.1 + i * 0.12), 0.8 + i * 0.5, 1.9], scale: 0.15, finish: 'glow' });
  }
  if (look === 'forest') for (const [x, y, z, s] of [[3.5, 0.2, 1.3, 1], [-3.7, 0.3, 1.2, 1.3], [-2.9, 4.1, 1, 0.8], [3.2, 3.6, 1.1, 0.9], [4.3, 0, 1.9, 0.7]]) {
    // Glowing mushrooms show the way
    kit.add(rod(0.1 * s, 0.15 * s, 0.9 * s, 8), '#eadfc8', { at: [x, y + 0.4 * s, z] }).add(new THREE.SphereGeometry(1, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2), '#2fae8a', { at: [x, y + 0.8 * s, z], scale: [0.6 * s, 0.42 * s, 0.6 * s], top: '#b8ffe0', finish: 'crystal' });
  }
  if (look === 'desert') for (const s of [-1, 1]) for (let i = 0; i < 2; i++) kit.include(crystals({ seed: i + (s > 0 ? 0 : 2) }), { at: [s * (3.5 + i * 0.9), 0, 1.5 + i * 0.6], scale: 0.7 - i * 0.2 });
  if (look === 'canyon' || look === 'mine') {
    // Props, a lantern on each side, and a lump of gold over the way in
    for (const s of [-1, 1]) {
      beam(kit, [s * 2.75, -0.3, 1.2], [s * 2.5, 4.7, 1.2], 0.45, TIMBER, { top: TIMBER_LIGHT });
      beam(kit, [s * 2.55, 3.4, 1.2], [s * 1.4, 4.75, 1.2], 0.25, TIMBER_LIGHT);
      kit.add(ball(12, 8), WARM, { at: [s * 2.2, 2.9, 1.55], scale: [0.17, 0.24, 0.17], finish: 'glow' }).add(cone(0.24, 0.18, 8), IRON, { at: [s * 2.2, 3.2, 1.55], finish: 'metal' });
    }
    beam(kit, [-3.4, 4.8, 1.25], [3.4, 4.95, 1.25], 0.5, TIMBER_LIGHT);
    kit.add(boulder(4, 1, 0.5), '#d8901c', { at: [0, 5.35, 1.4], scale: [0.62, 0.5, 0.45], top: '#ffcc3c', finish: 'crystal' });
    for (const s of [-1, 1]) {
      // Two crossed picks
      kit.add(rod(0.05, 0.06, 2, 7), TIMBER_LIGHT, { at: [0, 4.9, 1.75], rot: [0, 0, s * 0.85] });
      kit.add(limb([[-0.5, -0.12, 0], [0, 0.08, 0], [0.5, -0.12, 0]], [0.015, 0.09, 0.015], 7), IRON, { at: [-s * 0.72, 5.55, 1.75], rot: [0, 0, s * 0.85], finish: 'metal' });
    }
  }
  if (look === 'kobold') {
    // Props and a lintel, a horned skull and two red flags
    for (const s of [-1, 1]) {
      beam(kit, [s * 2.75, -0.3, 1.15], [s * 2.45, 4.7, 1.15], 0.5, TIMBER, { top: TIMBER_LIGHT });
      kit.add(leaf, '#d8492f', { at: [s * 2.2, 4.3, 1.5], scale: [1.1, 2.1, 0.4], top: '#f0793c', finish: 'cloth' });
    }
    beam(kit, [-3.5, 4.75, 1.2], [3.5, 4.95, 1.2], 0.55, TIMBER_LIGHT);
    kit.add(ball(16, 12), BONE, { at: [0, 5.1, 1.65], scale: [0.55, 0.5, 0.5] }).add(ball(14, 10), BONE, { at: [0, 4.75, 1.95], scale: [0.32, 0.28, 0.5] });
    kit.add(ball(10, 8), '#ff8a2a', { at: [0.23, 5.1, 2.08], scale: [0.13, 0.13, 0.06], finish: 'glow', mirror: true });
    kit.add(limb([[0.4, 5.35, 1.6], [1.1, 5.7, 1.6], [1.35, 6.4, 1.4]], [0.2, 0.14, 0.02], 9), '#d8c6a0', { mirror: true });
  }
  return kit;
}

function crystals({ seed }) {
  const rand = random(seed * 19 + 4);
  const kit = new Kit();
  const [low, high] = CRYSTAL_COLORS[seed];
  for (let i = 0; i < 9; i++) {
    const a = i * 2.39996 + seed, out = i ? 0.3 + rand() * 0.42 : 0;
    const h = i ? 0.7 + rand() * 1.25 : 2.5, r = i ? 0.12 + rand() * 0.13 : 0.34;
    const lean = i ? 0.35 + rand() * 0.35 : 0.06;
    const m = new Kit().add(rod(r, r * 0.72, h, 6), low, { at: [0, h / 2, 0], top: high, finish: 'crystal' }).add(cone(r, r * 1.7, 6), high, { at: [0, h + r * 0.85, 0], top: new THREE.Color(high).lerp(new THREE.Color('#ffffff'), 0.5), finish: 'crystal' });
    kit.include(m, { at: [Math.cos(a) * out, -0.25, Math.sin(a) * out], rot: [Math.sin(a) * lean, rand(), -Math.cos(a) * lean] });
  }
  for (let i = 0; i < 4; i++) kit.add(boulder(seed * 5 + i, 1, 0.4), '#4c4568', { at: round(0.6, i * 1.7 + seed, -0.05), scale: [0.45, 0.26, 0.4], finish: 'stone' });
  return kit;
}

// Hangs from the ceiling, or stands on the floor.
function stalactite({ seed }) {
  const rand = random(seed * 3 + 77);
  const kit = new Kit();
  for (let i = 0; i < 4; i++) {
    const h = i ? 0.7 + rand() * 0.9 : 2.4, at = i ? round(0.5, i * 2.1 + seed, -0.6) : [0, -0.6, 0];
    kit.add(limb([at, [at[0], at[1] + h * 0.5, at[2]], [at[0] + 0.04, at[1] + h + 0.6, at[2]]], [i ? 0.26 : 0.5, i ? 0.14 : 0.24, 0.015], 9), '#5a5272', { top: '#9a90b8', finish: 'stone' });
  }
  return kit;
}

const torch = () => new Kit()
  .add(limb([[0, -0.2, 0], [0.03, 0.9, 0], [0, 1.75, 0]], [0.07, 0.055, 0.06], 7), TIMBER, { top: TIMBER_LIGHT })
  .add(rod(0.15, 0.08, 0.22, 8), IRON, { at: [0, 1.8, 0], finish: 'metal' })
  .add(cone(0.15, 0.55, 7), '#ff8a2a', { at: [0, 2.15, 0], top: '#ffe89a', finish: 'glow' })
  .add(cone(0.08, 0.34, 6), '#ffd36b', { at: [0.07, 2.06, 0.04], top: '#fff4c4', finish: 'glow' })
  .add(limb([[0.06, 1.25, 0], [0.2, 1.35, 0], [0.24, 1.55, 0]], [0.035, 0.03, 0.004], 6), BONE, { mirror: true });

function glowshroom({ seed }) {
  const kit = new Kit();
  const [cap, rim] = seed ? ['#2fae8a', '#b8ffe0'] : ['#3a7fd8', '#c4ecff'];
  for (const [x, z, s] of [[0, 0, 1], [0.35, 0.2, 0.6], [-0.3, 0.25, 0.7], [0.1, -0.35, 0.45]]) {
    kit.add(limb([[x, -0.1, z], [x + 0.04, 0.35 * s, z], [x, 0.7 * s, z]], [0.1 * s, 0.07 * s, 0.07 * s], 8), '#cfe0dc');
    kit.add(new THREE.SphereGeometry(1, 18, 9, 0, Math.PI * 2, 0, Math.PI * 0.55), cap, { at: [x, 0.62 * s, z], scale: [0.42 * s, 0.36 * s, 0.42 * s], top: rim, finish: 'crystal' });
    kit.add(ring(0.36 * s, 0.03 * s), rim, { at: [x, 0.62 * s, z], rot: [Math.PI / 2, 0, 0], finish: 'glow' });
  }
  return kit;
}

// A kobold home: a dome of clay with a round door, horns over it and a warm window.
function burrow({ seed }) {
  const rand = random(seed + 300);
  const kit = new Kit();
  const clay = ['#a8693f', '#9a5a3a', '#b57a4a', '#8f5a42'][seed], trim = ['#d8492f', '#e8a03c', '#4a8a9a', '#a8486a'][seed];
  kit.add(lathe([[1.68, -0.4], [1.72, 0.3], [1.6, 1.05], [1.25, 1.75], [0.7, 2.2], [0.3, 2.35], [0.34, 2.75], [0.26, 2.78]], 26), clay, { top: '#dcae7c', finish: 'stone', paint: (p, n, c) => {
    const l = 1 + (noise(p.x * 1.8 + 20, p.y * 1.8 + seed * 7, p.z * 1.8 + 20) - 0.5) * 0.12;
    p.x *= l; p.z *= l;
    // Painted zigzag
    if (Math.abs(p.y - 1.25 - Math.abs(((Math.atan2(p.z, p.x) * 14) / Math.PI) % 2 - 1) * 0.16) < 0.06) c.set(trim);
  } });
  porthole(kit, [0, 0.82, -1.66], 0, 0.72, { door: true, color: trim, glass: '#ffb04a' });
  kit.add(limb([[0.25, 1.68, -1.55], [0.75, 1.95, -1.6], [0.95, 2.4, -1.5]], [0.13, 0.1, 0.012], 8), BONE, { mirror: true });
  kit.add(ball(12, 8), BONE, { at: [0, 1.7, -1.55], scale: [0.22, 0.18, 0.2] });
  for (const a of [0.35, 2.8]) porthole(kit, round(1.55, a, 1.05), Math.PI * 1.5 - a, 0.27, { glass: '#ffb04a' });
  for (let i = 0; i < 7; i++) kit.add(boulder(i + seed, 1, 0.4), '#6f5a4c', { at: round(1.72, 0.1 + i * 0.47, 0.05), scale: 0.26 + rand() * 0.14, finish: 'stone' });
  // Pots by the door
  for (const [x, s] of [[1.25, 1], [1.62, 0.7]]) kit.add(lathe([[0.001, 0], [0.16, 0.02], [0.24, 0.2], [0.13, 0.38], [0.17, 0.44]], 14), '#c4703c', { at: [x, 0, -1.6], scale: s, top: '#eaa468' });
  return kit;
}

function forge() {
  const kit = new Kit();
  for (let i = 0; i < 14; i++) kit.add(boulder(i, 1, 0.3), '#6a5a52', { at: [-0.75 + (i % 2) * 0.1, 0.2 + Math.floor(i / 5) * 0.36, -0.9 + (i % 5) * 0.45], scale: [0.36, 0.26, 0.3], finish: 'stone' });
  kit.add(box(), '#5a4a44', { at: [0.05, 0.5, 0], scale: [1.3, 1, 1.9], finish: 'stone' });
  kit.add(ball(14, 8), '#ff5a1c', { at: [0, 1.02, 0], scale: [0.5, 0.14, 0.65], top: '#ffd36b', finish: 'glow' });
  kit.add(limb([[0.5, 1, 0], [0.55, 2, 0], [0.75, 3.2, 0]], [0.55, 0.34, 0.24], 10), '#7a6258', { finish: 'stone' });
  // Anvil with a sword on it
  kit.add(rod(0.3, 0.34, 0.5, 10), TIMBER, { at: [-1.5, 0.25, 0.6] }).add(box(), IRON, { at: [-1.5, 0.62, 0.6], scale: [0.3, 0.22, 0.6], finish: 'metal' }).add(cone(0.12, 0.34, 8), IRON, { at: [-1.5, 0.66, 0.15], rot: [-Math.PI / 2, 0, 0], finish: 'metal' });
  kit.add(box(), '#ff9a4a', { at: [-1.5, 0.76, 0.6], rot: [0, 0.8, 0], scale: [0.07, 0.03, 0.8], finish: 'glow' });
  return kit;
}

function treasure() {
  const rand = random(12);
  const kit = new Kit().add(ball(20, 10), '#b8822a', { at: [0, 0, 0], scale: [1.1, 0.55, 1], finish: 'metal' });
  for (let i = 0; i < 90; i++) {
    const a = i * 2.39996, r = Math.sqrt(i / 90) * 1.15, y = 0.56 * Math.sqrt(Math.max(0, 1 - (r / 1.15) ** 2)) + 0.02;
    kit.add(rod(0.085, 0.085, 0.025, 10), rand() > 0.4 ? GOLD : '#f6d47a', { at: [Math.cos(a) * r, y, Math.sin(a) * r], rot: [rand() - 0.5, 0, rand() - 0.5], finish: 'metal' });
  }
  for (let i = 0; i < 9; i++) kit.add(new THREE.OctahedronGeometry(1), CRYSTAL_COLORS[i % 5][0], { at: round(0.35 + rand() * 0.6, i * 2.1, 0.5 - (i % 3) * 0.12), rot: [rand(), rand(), rand()], scale: 0.1 + rand() * 0.06, top: CRYSTAL_COLORS[i % 5][1], finish: 'crystal' });
  kit.add(rod(0.12, 0.05, 0.16, 12), GOLD, { at: [0.4, 0.62, -0.2], rot: [0.3, 0, 0.4], finish: 'metal' }).add(rod(0.03, 0.03, 0.16, 8), GOLD, { at: [0.45, 0.5, -0.22], finish: 'metal' });
  // An open chest
  kit.add(box(), '#7a4a2c', { at: [-0.75, 0.32, 0.45], rot: [0, 0.7, 0], scale: [0.95, 0.55, 0.6], top: '#a06a40' }).add(rod(0.32, 0.32, 0.95, 14), '#8a5632', { at: [-0.98, 0.72, 0.72], rot: [0, 0.7, Math.PI / 2], order: 'YXZ' });
  return kit;
}

/** A tied sack with something in it that belongs to somebody else. */
const lootsack = () => new Kit()
  .add(limb([[0, 0, 0], [0.02, 0.2, 0], [0, 0.42, 0.01], [0, 0.55, 0], [0, 0.6, 0]], [0.22, 0.33, 0.22, 0.07, 0.075], 14), '#8a6a42', { top: '#b8935c' }).add(limb([[0, 0.58, 0], [0.01, 0.68, 0.02]], [0.06, 0.14], 10), '#a07c4c')
  .add(ring(0.075, 0.022), '#c8402c', { at: [0, 0.57, 0], rot: [Math.PI / 2, 0, 0] }).add(limb([[0.24, 0.05, 0.16], [0.32, 0.03, 0.26]], [0.05, 0.03], 8), GOLD, { finish: 'metal' }).add(rod(0.07, 0.07, 0.02, 12), GOLD, { at: [0.3, 0.02, -0.16], finish: 'metal' }).add(rod(0.07, 0.07, 0.02, 12), '#f6d47a', { at: [-0.28, 0.02, 0.2], rot: [0.2, 0, 0.1], finish: 'metal' });

// ---------------------------------------------------------------- Gnomes

const railing = () => {
  const kit = new Kit();
  for (const z of [-0.6, 0, 0.6]) kit.add(rod(0.05, 0.065, 1.05, 7), TIMBER, { at: [0, 0.5, z], top: TIMBER_LIGHT });
  for (const y of [0.5, 0.98]) kit.add(limb([[0, y, -0.72], [0, y - 0.03, 0], [0, y, 0.72]], [0.045, 0.05, 0.045], 6), TIMBER_LIGHT);
  return kit;
};

// A tiny round house under a big red mushroom cap
function gnomehut() {
  const kit = new Kit();
  kit.add(lathe([[1.15, 0], [1.2, 0.5], [1.12, 1.3], [0.98, 1.7]], 24), '#eadcbc', { top: '#fff4dc' });
  kit.add(new THREE.SphereGeometry(1, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2), '#b03a2c', { at: [0, 1.45, 0], scale: [1.75, 1.25, 1.75], top: '#ee6a4a' });
  kit.add(ring(1.62, 0.13), '#f3e2c0', { at: [0, 1.48, 0], rot: [Math.PI / 2, 0, 0] }).add(rod(1.6, 1.2, 0.14, 24), '#e2cfa4', { at: [0, 1.44, 0] });
  for (let i = 0; i < 11; i++) {
    const up = 0.25 + (i % 3) * 0.42, a = i * 2.39996;
    kit.add(ball(12, 8), '#fff3da', { at: [Math.cos(a) * Math.cos(up) * 1.72, 1.45 + Math.sin(up) * 1.23, Math.sin(a) * Math.cos(up) * 1.72], scale: 0.13 + (i % 2) * 0.06 });
  }
  porthole(kit, [0, 0.8, -1.16], 0, 0.66, { door: true, color: '#2f8076' });
  for (const a of [0.2, 2.9]) porthole(kit, round(1.12, a, 1), Math.PI * 1.5 - a, 0.26);
  return kit.add(limb([[0.5, 2.3, 0.5], [0.5, 2.9, 0.5], [0.62, 3.15, 0.5]], [0.13, 0.12, 0.14], 9), '#8f8a80', { finish: 'stone' });
}

// The great oak with its floors, stairs, lights and windows. The places of the parts are in land.js.
function oakfort() {
  const rand = random(55);
  const kit = new Kit();
  const BARK = '#574130', BARK_LIGHT = '#8f7050';
  const low = '#3a6030', high = '#93ad48';
  const bark = (p, n, c) => {
    const ridge = Math.sin(Math.atan2(p.z, p.x) * 17 + noise(p.x + 9, p.y * 0.5 + 9, p.z + 9) * 6);
    c.multiplyScalar(0.8 + ridge * 0.17);
    if (p.y < 4 && noise(p.x * 0.9 + 20, p.y * 0.8 + 20, p.z * 0.9 + 20) > 0.55) c.lerp(MOSS, 0.6);
  };
  const T = OAK_FORT.trunk, FOOT = OAK_FORT.foot.r;
  const trunk = limb([[0, -0.8, 0], [0, 1.2, 0], [0, 3.2, 0], [0.1, 5.2, 0], [0, 9.5, 0.1], [0.1, 14, 0]], [FOOT * 1.2, FOOT * 1.02, FOOT * 0.95, T * 0.95, T * 0.84, T * 0.5], 72);
  // It is hollow: an opening in the front, and no floor, so that the tunnel can lead down.
  const { angle, r: wide, h: tall, out: sill } = TRUNK_DOOR, ax = Math.cos(angle), az = Math.sin(angle), corners = trunk.attributes.position;
  const open = (i) => {
    const x = corners.getX(i), y = corners.getY(i), z = corners.getZ(i);
    if (x * ax + z * az < 0 && Math.hypot((x * az - z * ax) / wide, Math.max(0, y) / 1.65) < 1) return 2; // at the back, below the mound that the tunnel runs through
    return y < -0.79 ? 1 : x * ax + z * az > 0 && Math.hypot((x * az - z * ax) / (wide + 0.15), Math.max(0, y - 1.6) / (tall - 1.45)) < 1 ? 2 : 0;
  };
  const kept = [], index = trunk.index.array;
  for (let i = 0; i < index.length; i += 3) {
    const three = [index[i], index[i + 1], index[i + 2]], gone = three.map(open);
    if (!gone.includes(2) && !gone.every((g) => g === 1)) kept.push(...three);
  }
  trunk.setIndex(kept);
  kit.add(trunk, BARK, { top: BARK_LIGHT, paint: bark });
  for (let i = 0; i < 10; i++) {
    const a = i * 0.63 + rand() * 0.2;
    if (Math.abs(((a + Math.PI / 2) % (Math.PI * 2))) < 0.35 || Math.abs(a - Math.PI * 1.5) < 0.42 || Math.cos(a - angle) > 0.62 || Math.cos(a - angle) < -0.7) continue; // not in front of the doors, nor in the tunnel
    const r = FOOT + 1.6 + rand() * 0.9;
    kit.add(limb([round(FOOT * 0.98, a, 1.4), round(FOOT * 1.1, a, 0.5), round(r, a + 0.12, -0.3)], [0.8, 0.5, 0.12], 10), BARK, { paint: bark });
  }
  // Two thick roots grow up and over the opening of the tunnel, with glowing mushrooms on them
  const door = (out, side, y) => [ax * (out + sill - 2.1) - az * side, y, az * (out + sill - 2.1) + ax * side];
  for (const s of [-1, 1]) {
    kit.add(limb([door(3.7, s * (wide + 0.9), -0.4), door(3, s * (wide + 0.45), 0.9), door(2.75, s * (wide + 0.15), tall - 1), door(2.6, s * 0.9, tall + 0.15), door(2.45, -s * 0.5, tall + 0.35)], [0.42, 0.5, 0.42, 0.4, 0.3], 12), BARK, { top: BARK_LIGHT, paint: bark });
    kit.add(limb([door(2.7, s * (wide + 0.35), -0.4), door(2.35, s * (wide + 0.3), 1.9), door(2.3, s * (wide - 0.35), tall - 0.2), door(2.3, 0, tall + 0.35)], [0.6, 0.5, 0.45, 0.5], 12), BARK, { paint: bark });
  }
  // Bare wood from the bark to the walls of the tunnel
  const inner = new THREE.BufferGeometry(), points = [], faces = [], ribs = 24, rows = 4;
  for (let j = 0; j <= rows; j++) for (let i = 0; i <= ribs; i++) {
    const t = j / rows, turn = Math.PI * (i / ribs), half = mix(wide + 0.4, wide - 0.25, Math.min(1, t * 2)), rough = 1 + 0.03 * Math.sin(i * 2.3 + j);
    const up = Math.sin(turn);
    points.push(...door(mix(3, 0.9, t), Math.cos(turn) * half * (up < 0.5 ? 1 : rough), i === 0 || i === ribs ? -1 : 1.2 + up * (tall - mix(1, 1.3, Math.min(1, t * 2))) * rough));
    if (i && j) {
      const k = j * (ribs + 1) + i;
      faces.push(k, k - ribs - 2, k - 1, k, k - ribs - 1, k - ribs - 2);
    }
  }
  inner.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  inner.setIndex(faces);
  inner.computeVertexNormals();
  kit.add(inner, '#4a3424', { paint: (p, n, c) => c.multiplyScalar(0.75 + 0.35 * noise(p.x * 5, p.y * 0.7, p.z * 5)) });
  for (const [out, side, y, s] of [[3.5, 2.8, 0.4, 0.8], [3.4, -2.85, 0.5, 1], [3.1, 2.4, 2.5, 0.6], [2.95, -1.9, 3.5, 0.7]]) {
    const [x, , z] = door(out, side, 0);
    kit.add(rod(0.07 * s, 0.1 * s, 0.6 * s, 8), '#eadfc8', { at: [x, y + 0.25 * s, z] }).add(new THREE.SphereGeometry(1, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), '#2fae8a', { at: [x, y + 0.5 * s, z], scale: [0.42 * s, 0.3 * s, 0.42 * s], top: '#b8ffe0', finish: 'crystal' });
  }
  // The front door at the foot of the tree, and windows all the way up
  porthole(kit, [0, 1.15, -FOOT * 1.05], 0, 1, { door: true, color: '#8a4632' });
  kit.add(boulder(4, 1, 0.3), '#8a857b', { at: [0, 0, -FOOT * 1.05 - 0.6], scale: [1.1, 0.16, 0.6], finish: 'stone' });
  for (const [a, y, r] of [[-1, 2.6, 0.36], [-2.2, 3, 0.34], [2.7, 2.4, 0.38], [0.8, 2.8, 0.36], [-1.3, 6.4, 0.42], [2.6, 6.7, 0.4], [-2.6, 6.3, 0.36], [-0.6, 10.2, 0.4], [-2.2, 10.4, 0.38], [2.2, 10.1, 0.4]]) {
    porthole(kit, round(y < 5 ? FOOT * 0.98 : T * (y < 9 ? 0.9 : 0.83), a, y), Math.PI * 1.5 - a, r);
  }
  let base = 0;
  OAK_FORT.decks.forEach((deck, d) => {
    // Planks from the trunk out, a rim, and struts from below
    const planks = Math.round(deck.r * 7);
    for (let i = 0; i < planks; i++) {
      const a = ((i + 0.5) / planks) * Math.PI * 2, tone = 0.8 + rand() * 0.35;
      const color = new THREE.Color(TIMBER_LIGHT).multiplyScalar(tone);
      const wide = (deck.r * Math.PI * 2) / planks;
      const long = deck.r - T * 0.7 + rand() * 0.14;
      const shape = new THREE.BoxGeometry(1, 1, 1);
      const p = shape.attributes.position;
      for (let k = 0; k < p.count; k++) if (p.getX(k) < 0) p.setZ(k, p.getZ(k) * ((T * 0.7) / deck.r)); // narrow at the trunk
      const mid = T * 0.7 + long / 2;
      kit.add(shape, color, { at: [Math.cos(a) * mid, deck.up - 0.07, Math.sin(a) * mid], rot: [0, -a, 0], scale: [long, 0.14, wide - 0.03], finish: 'matte' });
    }
    kit.add(ring(deck.r - 0.25, 0.12), TIMBER, { at: [0, deck.up - 0.22, 0], rot: [Math.PI / 2, 0, 0] });
    const struts = d ? 8 : 12;
    for (let i = 0; i < struts; i++) {
      const a = ((i + 0.5) / struts) * Math.PI * 2;
      if (deck.up > 4) beam(kit, round(T * 0.85, a, deck.up - (d ? 1.5 : 1.9)), round(deck.r - 0.5, a, deck.up - 0.25), 0.2, TIMBER);
    }
    // Stairs
    const { r, from, wide } = deck.stairs, turn = OAK_FORT.step / r;
    for (let i = 0; i < deck.steps; i++) {
      const a = from + turn * i, up = mix(base, deck.up, (i + 1) / deck.steps);
      kit.add(box(), i % 2 ? '#94683f' : '#a5784c', { at: round(r, a, up - 0.07), rot: [0, -a, 0], scale: [wide, 0.14, 0.86] });
      if (i % 3 === 1) {
        kit.add(rod(0.04, 0.05, 1, 6), TIMBER, { at: round(r + wide / 2 - 0.08, a, up + 0.45) });
        beam(kit, round(r - wide / 2, a, up - 0.12), round(T * 0.9, a, up - 0.12), 0.12, TIMBER);
      }
    }
    for (const side of [wide / 2 - 0.08]) {
      const line = Array.from({ length: 6 }, (_, k) => round(r + side, from + turn * (deck.steps - 1) * (k / 5), mix(base + 0.27, deck.up, k / 5) + 0.93));
      kit.add(limb(line, [0.035, 0.035], 6), '#c9b48a');
    }
    for (const side of [-1, 1]) {
      const line = Array.from({ length: 6 }, (_, k) => round(r + side * (wide / 2 - 0.15), from + turn * (deck.steps - 1) * (k / 5), mix(base + 0.27, deck.up, k / 5) - 0.24));
      kit.add(limb(line, [0.1, 0.1], 7), TIMBER);
    }
    base = deck.up;
  });
  // Great branches and the crown
  const leaves = (x, y, z, w, h) => crown(kit, rand, [x, y, z], [w, h], low, high, { count: 110, size: 0.45 });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + rand() * 0.3, reach = 7.6 + rand() * 1.8, y = 11.4 + (i % 3) * 0.7;
    const end = round(reach, a, y + 2.9);
    kit.add(limb([[0, y, 0], round(reach * 0.45, a - 0.1, y + 1.1), round(reach * 0.78, a + 0.08, y + 1.9), end], [0.85, 0.6, 0.38, 0.12], 10), BARK, { top: BARK_LIGHT, paint: bark });
    const w = 3.6 + rand() * 0.8;
    leaves(end[0], end[1] + 0.8, end[2], w, w * 0.58);
    for (let k = 0; k < 9; k++) {
      const b = a + (rand() - 0.5) * 0.9, far = reach + (rand() - 0.3) * 3;
      kit.add(leaf, low, { at: round(far, b, end[1] - 0.6 + rand() * 0.5), rot: [0.4 * rand(), rand() * 6, 0], order: 'YXZ', scale: [0.9, 1.3 + rand() * 0.8, 0.9], finish: 'cloth', top: high });
    }
  }
  for (const [x, y, z, w] of [[0.5, 17.6, 0, 5.6], [4, 16.6, 2.6, 4.2], [-3.8, 17, -2.4, 4.4], [-2.4, 19.6, 2, 3.8], [2, 20, -1.8, 3.6]]) leaves(x, y, z, w, w * 0.64);
  // Lanterns on strings under the branches, and a flag on the upper floor
  for (let i = 0; i < 11; i++) {
    const a = i * 0.571 + 0.2, r = i % 2 ? 6.3 : 4.1, y = (i % 2 ? 7.2 : 11.2) + rand() * 0.4;
    kit.add(rod(0.012, 0.012, 3.4, 4), '#c9b48a', { at: round(r, a, y + 1.8) });
    kit.add(ball(12, 8), ['#ffd070', '#ffb060', '#b8f090'][i % 3], { at: round(r, a, y), scale: [0.17, 0.21, 0.17], finish: 'glow' }).add(cone(0.19, 0.13, 7), '#4a4038', { at: round(r, a, y + 0.23) });
  }
  const [, top] = OAK_FORT.decks;
  const [fx, , fz] = round(top.r - 0.3, -1.4);
  kit.add(rod(0.05, 0.06, 3, 7), TIMBER, { at: [fx, top.up + 1.5, fz] });
  kit.add(leaf, '#2f8076', { at: [fx, top.up + 2.8, fz], rot: [0, 0, 1.35], scale: [0.95, 1.7, 0.5], top: '#7fd0b8', finish: 'cloth' }).add(ball(10, 8), GOLD, { at: [fx, top.up + 3.05, fz], scale: 0.1, finish: 'metal' });
  // A telescope for the lookout
  const [sx, , sz] = round(top.r - 0.9, -0.4);
  for (let i = 0; i < 3; i++) kit.add(limb([[sx, top.up + 1, sz], [sx + Math.cos(i * 2.1) * 0.35, top.up, sz + Math.sin(i * 2.1) * 0.35]], [0.04, 0.03], 6), TIMBER);
  kit.add(limb([[sx - 0.45, top.up + 0.95, sz], [sx, top.up + 1.12, sz], [sx + 0.6, top.up + 1.35, sz]], [0.07, 0.09, 0.12], 12), '#b8793c', { finish: 'metal' });
  return kit;
}

export const DWELLINGS = { house: hut, totem, drum, cauldron, cavemouth, crystals, stalactite, torch, glowshroom, burrow, forge, lootsack, treasure, railing, gnomehut, oakfort };
