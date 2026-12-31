// Models for the owls' island: the floating rock itself, houses that look like owls, the silver tree and what stands around.
// Like props.js, each builder returns a Kit.
import * as THREE from 'three';
import { DETAILED } from './look.js';
import { beam, porthole, round } from './dwellings.js';
import { ISLE, SNOW_ISLE, reachOf } from './shape.js';
import { Kit, ball, boulder, box, cone, crown, lathe, limb, plume, ring, rod } from './kit.js';
import { mix, noise, random, smooth } from './noise.js';

const TIMBER = '#6a4a34', TIMBER_LIGHT = '#a07a54', BRASS = '#d9a441', WARM = '#ffd27a', ROCK = '#7c7684', ROCK_LIGHT = '#b3a99c';
const feather = plume(0.12);
const tint = (hex) => new THREE.Color(hex);

/** Rings of points around a middle, joined to a skin. rows: [(angle) => [radius, height]], from the middle of the lawn outwards, or from the rim down. */
function skin(rows, sides) {
  const positions = [], index = [];
  rows.forEach((row, j) => {
    for (let i = 0; i < sides; i++) {
      const a = (i / sides) * Math.PI * 2, [r, y] = row(a);
      positions.push(Math.cos(a) * r, y, Math.sin(a) * r);
      if (!j) continue;
      const k = (i + 1) % sides, up = (j - 1) * sides, down = j * sides;
      index.push(up + i, up + k, down + i, up + k, down + k, down + i);
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

/** A piece of land in the air. reach(angle): how wide it is. deep: how far its root of rock hangs down. */
function floatingRock(kit, reach, deep, seed, sides, look) {
  const snowy = look === 'snow';
  const grass = snowy ? [tint('#d3dfee'), tint('#fbfdff')] : [tint('#5f8f4a'), tint('#a3bf5c')], path = tint(snowy ? '#b4c3d4' : '#c2ab84'), moss = tint(snowy ? '#f4f8ff' : '#7d9a45'), pale = tint(ROCK_LIGHT);
  const lawn = [0.02, 0.2, 0.4, 0.6, 0.8, 0.93, 1.005].map((k) => (a) => [reach(a) * k, k > 1 ? -0.07 : 0]);
  kit.add(skin(lawn, sides), '#ffffff', { finish: 'matte', paint: (p, n, c) => {
    const v = noise(p.x * 0.35 + seed + 40, p.z * 0.35 + 40), f = noise(p.x * 1.4 + 9, p.z * 1.4 + seed + 9);
    c.copy(grass[0]).lerp(grass[1], Math.min(1, v * 0.8 + f * 0.35));
    // A trodden ring around the tree
    if (deep > 8) c.lerp(path, 0.75 * smooth(1.5, 0.5, Math.abs(Math.hypot(p.x, p.z - 1) - 5 - (f - 0.5))));
  } });
  const wobble = (a, y) => 0.86 + 0.3 * noise(Math.cos(a) * 3 + 20 + seed, y * 0.55 + 20, Math.sin(a) * 3 + 20);
  const side = [[1.005, -0.07, 0], [1.02, -0.045, 0.4], [0.97, -0.13, 0.9], [0.86, -0.24, 1], [0.7, -0.4, 1], [0.5, -0.6, 1], [0.28, -0.82, 1], [0.02, -1.02, 1]];
  kit.add(skin(side.map(([k, y, rough]) => (a) => [reach(a) * k * mix(1, wobble(a, y * deep), rough), rough ? y * deep * mix(1, 0.75 + 0.5 * noise(Math.cos(a) * 4 + seed + 60, Math.sin(a) * 4 + 60), rough) : y]), sides), ROCK, { finish: 'stone', paint: (p, n, c) => {
    c.lerp(pale, 0.45 + 0.45 * Math.sin(p.y * 2.1 + noise(p.x * 0.5 + 50, p.z * 0.5 + 50) * 5)); // layers
    c.lerp(moss, smooth(-1.1, -0.25, p.y + noise(p.x + 30, p.z + 30) * 0.8 - 0.5) * 0.9);
    c.multiplyScalar(mix(0.62, 1, smooth(-deep, -1, p.y)));
  } });
}

function skyisle({ look }) {
  const rand = random(404), snowy = look === 'snow', isle = snowy ? SNOW_ISLE : ISLE;
  const reach = (angle) => reachOf(angle, isle);
  const kit = new Kit();
  floatingRock(kit, reach, isle.root[1][1] + 1, 3, 120, look);
  // Stones on the rim, roots and vines below it
  for (let i = 0; i < 46; i++) {
    const a = i * 2.39996, r = reach(a);
    if (snowy && i % 3) kit.add(cone(0.1 + rand() * 0.1, 0.8 + rand() * 1.9, 6), '#8fd0f0', { at: round(r - 0.15, a, -0.75), rot: [Math.PI, 0, 0], top: '#f0fbff', finish: 'ice' }); // icicles
    else if (i % 3 === 0) kit.add(boulder(i, 1, 0.4), ROCK_LIGHT, { at: round(r - 0.15, a, -0.1), rot: [0, i, 0], scale: [0.4 + rand() * 0.5, 0.25 + rand() * 0.2, 0.4 + rand() * 0.4], finish: 'stone', top: snowy ? '#ffffff' : '#cfc6b6' });
    else {
      const long = 1.2 + rand() * 3.2;
      kit.add(limb([round(r + 0.05, a, 0), round(r + 0.22, a, -0.35), round(r + 0.12, a + 0.02, -long * 0.6), round(r - 0.1, a + 0.05, -long)], [0.06, 0.05, 0.035, 0.01], 5), i % 2 ? '#5f7f3a' : TIMBER);
      for (let k = 1; k < 5; k++) kit.add(feather, '#5f8f3f', { at: round(r + 0.22, a + 0.02, -long * k * 0.19), rot: [0.3, -a + rand(), 0], order: 'YXZ', scale: [0.3, 0.42, 0.3], top: '#a9c860', finish: 'cloth' });
    }
  }
  // Blue crystals in the rock keep it afloat
  for (let i = 0; i < 9; i++) {
    const a = i * 0.7 + 0.3, y = -4.5 - (i % 3) * 1.8, r = reach(a) * mix(0.68, 0.3, (i % 3) / 2);
    const m = new Kit().add(rod(0.3, 0.42, 1.6, 6), '#2f7fc0', { at: [0, -0.8, 0], top: '#8adcf8', finish: 'crystal' }).add(cone(0.42, 0.9, 6), '#8adcf8', { at: [0, -2, 0], rot: [Math.PI, 0, 0], finish: 'crystal' });
    kit.include(m, { at: round(r, a, y), rot: [Math.sin(a) * -0.5, 0, Math.cos(a) * 0.5], scale: 0.7 + rand() * 0.8 });
  }
  return kit;
}

function islet({ seed, look }) {
  const rand = random(seed + 70);
  const kit = new Kit();
  floatingRock(kit, (a) => 3 * (0.9 + 0.14 * Math.sin(a * 3 + seed)), 4.2, seed * 7 + 11, 28, look);
  kit.add(limb([[0.6, -0.2, 0], [0.7, 0.9, 0.1], [0.5, 1.9, 0]], [0.2, 0.14, 0.09], 8), '#cfc8bc');
  for (const [x, y, z, w] of [[0.5, 2.5, 0, 1], [0.1, 2.1, 0.5, 0.7], [1, 2.2, -0.3, 0.72]]) {
    if (!DETAILED) kit.add(boulder(rand() * 60, 2, 0.4), look === 'snow' ? '#e4eefa' : ['#2f7f78', '#b0803a', '#7f5fa8', '#2f7f78'][seed], { at: [x, y, z], scale: [w, w * 0.72, w], top: ['#a8e0c0', '#f2d27a', '#d8b8f0', '#a8e0c0'][seed], finish: 'stone' });
    else crown(kit, rand, [x, y, z], [w, w * 0.72], look === 'snow' ? '#b8cce4' : ['#2f7f78', '#b0803a', '#7f5fa8', '#2f7f78'][seed], look === 'snow' ? '#ffffff' : ['#a8e0c0', '#f2d27a', '#d8b8f0', '#a8e0c0'][seed], { count: 60, size: 0.6 });
  }
  for (let i = 0; i < 5; i++) kit.add(boulder(i + seed, 1, 0.4), ROCK_LIGHT, { at: round(1.2 + rand() * 1.2, i * 1.7 + seed, 0.05), scale: 0.18 + rand() * 0.2, finish: 'stone' });
  return kit;
}

// A house like a sleepy owl: two round windows for eyes, a beak over the door, feathers of wood all around.
function roost({ seed }) {
  const rand = random(seed + 31);
  const kit = new Kit();
  const [low, high, face, door] = [['#6f4b31', '#b98f62', '#efe4cc', '#2f8076'], ['#5a6478', '#a9b6c8', '#f2efe6', '#a8433a'], ['#8f5a34', '#dca468', '#f4e6c8', '#54699a'], ['#cfc6b4', '#fbf6ea', '#e6c890', '#7a4f9a']][seed];
  const R = 1.72;
  const shape = [[R * 0.9, -0.2], [R * 1.02, 0.7], [R * 1.05, 1.7], [R * 0.99, 2.7], [R * 0.86, 3.5], [R * 0.6, 4.15], [R * 0.25, 4.5], [0.001, 4.58]];
  const wide = (y) => { for (let i = 1; i < shape.length; i++) if (y <= shape[i][1]) return mix(shape[i - 1][0], shape[i][0], (y - shape[i - 1][1]) / (shape[i][1] - shape[i - 1][1])); return 0; };
  kit.add(lathe(shape, 28), low, { top: high });
  // Rows of shingles, open at the front for the face and the door
  for (let row = 0; row < 11; row++) {
    const y = 0.62 + row * 0.38, r = wide(y) + 0.05, count = Math.max(7, Math.round(r * 12));
    for (let i = 0; i < count; i++) {
      const a = ((i + (row % 2) * 0.5) / count) * Math.PI * 2;
      const front = Math.abs(Math.atan2(Math.sin(a + Math.PI / 2), Math.cos(a + Math.PI / 2)));
      if (front < (y < 2 ? 0.62 : y < 4 ? 0.86 : 0.4)) continue;
      kit.add(feather, rand() > 0.35 ? low : tint(low).lerp(tint(high), 0.4), { at: round(r, a, y), rot: [y > 3.3 ? 0.55 : 0.12, -a - Math.PI / 2, (rand() - 0.5) * 0.1], order: 'YXZ', scale: [0.56, 0.62, 0.5], top: high, finish: 'cloth' });
    }
  }
  // Face
  for (const s of [-1, 1]) {
    kit.add(ball(26, 14), face, { at: [s * 0.62, 2.95, -R * 0.8], rot: [-0.14, -s * 0.38, 0], order: 'YXZ', scale: [0.72, 0.74, 0.26], top: '#ffffff' });
    porthole(kit, [s * 0.68, 2.95, -R * 0.93], -s * 0.38, 0.43, { glass: WARM });
    // Ear tufts and a heavy brow
    kit.add(limb([[s * 0.75, 3.75, -0.75], [s * 1.12, 4.45, -0.75], [s * 1.38, 5.1, -0.5]], [0.34, 0.22, 0.02], 9), low, { top: high });
    kit.add(limb([[s * 0.1, 3.28, -R * 1.02], [s * 0.7, 3.62, -R * 0.99], [s * 1.3, 3.86, -R * 0.62]], [0.08, 0.13, 0.03], 8), high);
    // Wings at the sides
    kit.add(limb([[s * R * 0.98, 2.6, -0.2], [s * R * 1.16, 1.8, 0], [s * R * 1.08, 0.9, 0.3]], [0.2, 0.5, 0.05], 9), low, { top: high });
    kit.add(rod(0.05, 0.05, 0.02, 8), BRASS, { at: [s * 0.55, 0.05, -R - 0.3] });
  }
  kit.add(limb([[0, 2.75, -R * 1.02], [0, 2.5, -R * 1.3], [0, 2.08, -R * 1.33]], [0.27, 0.2, 0.02], 10), '#d3943a', { top: '#ffd27a' });
  porthole(kit, [0, 0.95, -R * 1.02], 0, 0.76, { door: true, color: door });
  kit.add(boulder(seed, 1, 0.3), ROCK_LIGHT, { at: [0, 0, -R - 0.55], scale: [0.85, 0.13, 0.5], finish: 'stone' });
  // Talons under the front wall
  for (const s of [-1, 1]) for (const k of [-1, 0, 1]) kit.add(limb([[s * 1.05 + k * 0.15, 0.25, -R * 0.75], [s * 1.08 + k * 0.22, 0.12, -R * 1.02], [s * 1.1 + k * 0.26, 0.02, -R * 1.15]], [0.12, 0.1, 0.03], 7), '#d3943a');
  return kit;
}

// A silver tree with little nest boxes and lanterns in it
function skytree({ look }) {
  const rand = random(909);
  const kit = new Kit();
  const BARK = '#a59c92', [low, high, gold] = look === 'snow' ? ['#6f9ac0', '#fbfdff', '#b8d8f0'] : ['#1f6f70', '#a6e6c0', '#f2d27a'];
  const bark = (p, n, c) => { if (noise(p.x * 2 + 30, p.y * 3.4 + 30, p.z * 2 + 30) > 0.64) c.multiplyScalar(0.55); };
  kit.add(limb([[0, -0.4, 0], [0.1, 1.2, 0], [-0.15, 3.6, 0.1], [0.2, 6.2, 0], [0, 8.4, 0]], [1.45, 0.92, 0.74, 0.6, 0.36], 20), BARK, { top: '#ece6da', paint: bark });
  for (let i = 0; i < 8; i++) kit.add(limb([round(0.7, i * 0.79, 0.9), round(1.25, i * 0.79 + 0.1, 0.25), round(2.1 + rand() * 0.5, i * 0.79 + 0.2, -0.15)], [0.42, 0.26, 0.05], 8), BARK, { paint: bark });
  const leaves = (x, y, z, w, tone) => crown(kit, rand, [x, y, z], [w, w * 0.6], tone ?? low, tone ? '#fff2c0' : high, { count: 90, size: 0.5 });
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + 0.2, reach = 3.7 + rand() * 1.1, y = 5.4 + (i % 3) * 0.7;
    const end = round(reach, a, y + 1.7);
    kit.add(limb([[0, y - 0.6, 0], round(reach * 0.5, a - 0.1, y + 0.4), end], [0.42, 0.26, 0.07], 8), BARK, { top: '#ece6da', paint: bark });
    leaves(end[0], end[1] + 0.5, end[2], 1.9 + rand() * 0.6, i % 3 === 1 ? gold : null);
    // Lantern, or a box with a round hole
    const at = round(reach * 0.8, a, y - 0.5);
    kit.add(rod(0.014, 0.014, 1.7, 4), '#cbb892', { at: [at[0], at[1] + 0.9, at[2]] });
    if (i % 2) kit.add(ball(14, 10), ['#ffd070', '#b8e0ff', '#ffb8e0'][i >> 1], { at, scale: [0.2, 0.25, 0.2], finish: 'glow' }).add(cone(0.24, 0.16, 8), '#5a5060', { at: [at[0], at[1] + 0.28, at[2]] });
    else kit.add(rod(0.26, 0.24, 0.5, 10), TIMBER_LIGHT, { at }).add(cone(0.42, 0.36, 10), ['#a8433a', '#54699a', '#2f8076', '#d0a03c'][i >> 1], { at: [at[0], at[1] + 0.42, at[2]] }).add(ball(10, 8), '#2b2320', { at: [at[0] * 1.055, at[1] + 0.05, at[2] * 1.055], scale: 0.1 });
  }
  for (const [x, y, z, w, tone] of [[0.3, 9.6, 0, 3], [2.2, 8.8, 1.4, 2.3], [-2, 9, -1.2, 2.4, gold], [-1, 10.7, 1, 1.9], [1.3, 10.6, -1.2, 1.8]]) leaves(x, y, z, w, tone);
  return kit;
}

function starglass() {
  const kit = new Kit().add(lathe([[1.05, -0.1], [1, 0.25], [0.8, 0.3], [0.76, 0.55], [0.001, 0.56]], 20), ROCK_LIGHT, { top: '#d8cfbf', finish: 'stone' });
  for (let i = 0; i < 3; i++) beam(kit, round(0.55, i * 2.1, 0.5), [0, 1.35, 0], 0.09, TIMBER, { top: TIMBER_LIGHT });
  kit.add(limb([[0, 1.15, 0.85], [0, 1.45, 0], [0, 2.05, -1.55]], [0.12, 0.17, 0.25], 16), '#3f5f8a', { finish: 'metal' });
  for (const [y, z, r] of [[1.18, 0.75, 0.14], [1.47, 0, 0.19], [2.02, -1.45, 0.27]]) kit.add(ring(r, 0.035), BRASS, { at: [0, y, z], rot: [-0.37, 0, 0], finish: 'metal' });
  kit.add(ball(16, 8), '#bfe8ff', { at: [0, 2.06, -1.57], rot: [-0.37, 0, 0], scale: [0.22, 0.22, 0.05], finish: 'glow' });
  // A brass ring with the moon and a star
  kit.add(ring(0.62, 0.03), BRASS, { at: [0, 1.5, 0.1], rot: [0.5, 0.6, 0], finish: 'metal' }).add(ball(12, 8), '#fff0c0', { at: [0.5, 1.85, 0.05], scale: 0.1, finish: 'glow' });
  return kit;
}

function nest() {
  const rand = random(8);
  const kit = new Kit();
  for (let i = 0; i < 44; i++) {
    const a = i * 2.39996, r = 0.72 + rand() * 0.2, y = 0.08 + (i % 5) * 0.1;
    kit.add(limb([round(r, a, y), round(r + 0.1, a + 0.55, y + 0.05), round(r + rand() * 0.15, a + 1.15, y + rand() * 0.12)], [0.035, 0.045, 0.012], 5), ['#7a5a3c', '#a8845a', '#5f4632'][i % 3]);
  }
  kit.add(ball(16, 6), '#d9c49a', { at: [0, 0.12, 0], scale: [0.75, 0.14, 0.75] });
  [['#cfe4ee', -0.2, 0.05], ['#f2e2c4', 0.24, 0.12], ['#dcd0f0', 0.02, -0.26]].forEach(([color, x, z], i) => kit.add(ball(14, 10), color, { at: [x, 0.4, z], rot: [0.2 * i, 0, 0.3 - i * 0.3], scale: [0.2, 0.27, 0.2], top: '#ffffff', finish: 'gloss' }));
  return kit;
}

const perch = () => {
  const kit = new Kit().add(limb([[0, -0.2, 0], [0.04, 1.2, 0], [0, 2.5, 0]], [0.12, 0.085, 0.08], 8), TIMBER, { top: TIMBER_LIGHT }).add(limb([[-0.75, 2.38, 0], [0, 2.46, 0], [0.8, 2.36, 0]], [0.05, 0.07, 0.05], 7), TIMBER_LIGHT);
  kit.add(ball(12, 8), WARM, { at: [0.62, 2.02, 0], scale: [0.14, 0.18, 0.14], finish: 'glow' }).add(cone(0.17, 0.12, 7), '#5a5060', { at: [0.62, 2.23, 0] });
  ['#54699a', '#f2d27a', '#a8433a'].forEach((color, i) => kit.add(feather, color, { at: [-0.62 + i * 0.16, 2.34, -0.02], rot: [0, 0, (i - 1) * 0.12], scale: [0.18, 0.62 - i * 0.08, 0.2], top: '#fbf4e2', finish: 'cloth' }));
  return kit.add(ball(10, 8), BRASS, { at: [0, 2.56, 0], scale: 0.09, finish: 'metal' });
};

// Where the balloon lands: a round floor of planks with a painted ring
function landing() {
  const kit = new Kit();
  for (let i = -5; i <= 5; i++) kit.add(box(), i % 2 ? TIMBER_LIGHT : '#8f6a48', { at: [i * 0.32, 0.02, 0], scale: [0.3, 0.09, 2 * Math.sqrt(1.9 ** 2 - (i * 0.32) ** 2)] });
  kit.add(ring(1.3, 0.05), '#fbf4e2', { at: [0, 0.055, 0], rot: [Math.PI / 2, 0, 0], scale: [1, 1, 0.4] });
  return kit;
}

export const OWLERY = { landing, skyisle, islet, roost, skytree, starglass, nest, perch };
