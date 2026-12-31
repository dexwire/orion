// Models of the gold mine below the cliffs, and of the dark gnomes' home next to it. Like props.js, each builder returns a Kit.
import * as THREE from 'three';
import { beam, porthole, round } from './dwellings.js';
import { Kit, ball, boulder, box, cone, lathe, limb, ring, rod } from './kit.js';
import { noise, random } from './noise.js';

const TIMBER = '#5b3f2b', TIMBER_LIGHT = '#8a6444', IRON = '#5a5f6a', GOLD = '#d8901c', SHINE = '#ffcc3c', SLATE = '#4a4552', SLATE_LIGHT = '#7d7688';

const nugget = (kit, at, size, turn = 0) => kit.add(boulder(size * 90 + turn, 1, 0.5), GOLD, { at, rot: [turn, turn * 2, 0], scale: size, top: SHINE, finish: 'crystal' });

// Dark rock, split open: gold runs through it.
function goldvein({ seed }) {
  const rand = random(seed * 23 + 5), kit = new Kit();
  const stone = ['#5a4c40', '#4f4640', '#63523f'][seed];
  for (let i = 0; i < 5; i++) {
    const a = i * 1.257 + seed, tall = i ? 0.5 + rand() * 0.6 : 1.5, out = i ? 0.55 + rand() * 0.2 : 0;
    kit.add(boulder(seed * 7 + i, 2, 0.45), stone, { at: round(out, a, tall * 0.4), rot: [0, rand() * 6, rand() * 0.4], scale: [0.55 + (i ? 0 : 0.2), tall * 0.75, 0.55 + (i ? 0 : 0.2)], top: '#8a7458', finish: 'stone' });
    // A bright seam up one side
    if (i < 4) kit.add(limb([round(out + 0.5, a, 0.05), round(out + 0.62, a + 0.25, tall * 0.4), round(out + 0.42, a - 0.1, tall * 0.8)], [0.05, 0.09, 0.03], 6), GOLD, { top: SHINE, finish: 'crystal' });
  }
  for (let i = 0; i < 9; i++) nugget(kit, round(0.55 + rand() * 0.4, i * 0.72 + seed, 0.15 + rand() * 1.1), 0.09 + rand() * 0.1, i);
  return kit;
}

/** Two metres of track along Z. */
function rails() {
  const kit = new Kit();
  for (const x of [-0.6, 0.6]) kit.add(box(), '#8a8f98', { at: [x, 0.09, 0], scale: [0.09, 0.09, 2.06], finish: 'metal' });
  for (let i = 0; i < 3; i++) kit.add(box(), TIMBER, { at: [0, 0.02, -0.68 + i * 0.68], scale: [1.7, 0.08, 0.26], top: TIMBER_LIGHT });
  return kit;
}

function goldcart() {
  const rand = random(31), kit = new Kit();
  kit.add(box(), '#4a4a54', { at: [0, 0.68, 0], scale: [1.1, 0.6, 1.7], top: '#74747e', finish: 'metal' });
  for (const y of [0.45, 0.94]) kit.add(box(), TIMBER, { at: [0, y, 0], scale: [1.2, 0.1, 1.8], top: TIMBER_LIGHT });
  for (const x of [-0.6, 0.6]) for (const z of [-0.55, 0.55]) kit.add(rod(0.27, 0.27, 0.1, 14), IRON, { at: [x, 0.29, z], rot: [0, 0, Math.PI / 2], finish: 'metal' });
  for (let i = 0; i < 16; i++) nugget(kit, [(rand() - 0.5) * 0.8, 1 + rand() * 0.22, (rand() - 0.5) * 1.4], 0.14 + rand() * 0.09, i);
  return kit.include(rails());
}

const lamp = (kit, x, y, z) => kit
  .add(rod(0.015, 0.015, 0.3, 5), IRON, { at: [x, y + 0.3, z] }).add(cone(0.16, 0.12, 8), IRON, { at: [x, y + 0.17, z], finish: 'metal' })
  .add(ball(10, 8), '#ffc24a', { at: [x, y, z], scale: [0.11, 0.15, 0.11], top: '#fff4c4', finish: 'glow' }).add(rod(0.13, 0.13, 0.05, 8), IRON, { at: [x, y - 0.16, z], finish: 'metal' });

/** Props that hold up a tunnel, drawn for one with a radius of 1. The lamp hangs in the middle. */
function minegate({ wide = 2.9, tall = 4 }) {
  const kit = new Kit();
  for (const s of [-1, 1]) {
    beam(kit, [s * wide * 0.92, -0.3, 0], [s * wide * 0.78, tall, 0], 0.32, TIMBER, { top: TIMBER_LIGHT });
    beam(kit, [s * wide * 0.8, tall * 0.72, 0], [s * wide * 0.42, tall, 0], 0.2, TIMBER_LIGHT);
  }
  beam(kit, [-wide * 0.98, tall, 0], [wide * 0.98, tall + 0.08, 0], 0.36, TIMBER_LIGHT);
  return lamp(kit, 0, tall - 0.62, 0);
}

/** A platform of planks with a ladder, up against the rock. Its front is -Z. */
function scaffold() {
  const kit = new Kit();
  for (const x of [-1.4, 1.4]) for (const z of [-0.7, 0.7]) kit.add(rod(0.09, 0.11, 3.1, 7), TIMBER, { at: [x, 1.4, z], top: TIMBER_LIGHT });
  for (let i = 0; i < 6; i++) kit.add(box(), i % 2 ? TIMBER_LIGHT : '#7a5638', { at: [-1.35 + i * 0.54, 1.75, 0], scale: [0.5, 0.12, 1.7] });
  for (const s of [-1, 1]) beam(kit, [-1.4, s > 0 ? 0.2 : 1.6, 0.72], [1.4, s > 0 ? 1.6 : 0.2, 0.72], 0.1, TIMBER);
  for (const x of [0.5, 1.1]) beam(kit, [x, 0, -1.25], [x, 2.1, -0.85], 0.08, TIMBER_LIGHT);
  for (let i = 0; i < 6; i++) kit.add(rod(0.03, 0.03, 0.62, 6), TIMBER_LIGHT, { at: [0.8, 0.3 + i * 0.33, -1.19 + i * 0.063], rot: [0, 0, Math.PI / 2] });
  // A pick somebody left, and a bucket of gold
  kit.add(rod(0.03, 0.035, 0.9, 6), TIMBER_LIGHT, { at: [-1.0, 2.2, 0.3], rot: [0.25, 0, 0.2] }).add(limb([[-1.4, 2.5, 0.42], [-1.08, 2.68, 0.42], [-0.72, 2.56, 0.42]], [0.012, 0.06, 0.012], 6), IRON, { finish: 'metal' });
  kit.add(rod(0.24, 0.18, 0.34, 12), TIMBER, { at: [0, 1.98, 0.2] });
  for (let i = 0; i < 5; i++) nugget(kit, round(0.1, i * 1.3, 2.17).map((v, k) => v + (k === 2 ? 0.2 : 0)), 0.1, i);
  return kit;
}

// A house of the dark gnomes: hewn from slate, with a steep roof, golden edges and an iron door.
function delvehut({ seed }) {
  const kit = new Kit(), trim = ['#e8b440', '#b88ae8', '#5cc8c0'][seed % 3];
  const hewn = (p, n, c) => { const l = 1 + (noise(p.x * 2.2 + 30, p.y * 2.2 + seed * 5, p.z * 2.2 + 30) - 0.5) * 0.1; p.x *= l; p.z *= l; c.multiplyScalar(0.85 + 0.3 * noise(p.x * 3 + 9, p.y * 3 + 9, p.z * 3 + 9)); };
  kit.add(rod(1.2, 1.4, 1.75, 6), SLATE, { at: [0, 0.8, 0], rot: [0, Math.PI / 6, 0], top: SLATE_LIGHT, finish: 'stone', paint: hewn });
  kit.add(cone(1.85, 1.7, 6), '#2f2a3c', { at: [0, 2.45, 0], rot: [0, Math.PI / 6, 0], top: '#5f5478', finish: 'stone' });
  // Golden edges run down the roof to six corners
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    beam(kit, [0, 3.3, 0], round(1.88, a, 1.62), 0.07, GOLD, { finish: 'metal' });
    kit.add(ball(8, 6), trim, { at: round(1.92, a, 1.58), scale: 0.1, finish: 'glow' });
  }
  kit.add(new THREE.OctahedronGeometry(1), GOLD, { at: [0, 3.5, 0], scale: [0.16, 0.3, 0.16], top: SHINE, finish: 'crystal' });
  porthole(kit, [0, 0.74, -1.16], 0, 0.64, { door: true, color: '#3a3f4a', glass: '#ffcf5c' });
  for (const a of [Math.PI / 6, Math.PI * (5 / 6)]) porthole(kit, round(1.12, a, 1), Math.PI * 1.5 - a, 0.27, { glass: '#ffcf5c' });
  return kit.add(limb([[0.75, 2, 0.5], [0.75, 2.9, 0.5], [0.8, 3.1, 0.5]], [0.17, 0.15, 0.19], 8), SLATE, { finish: 'stone' });
}

// The melting pot: gold runs from it into the moulds in front.
function smelter() {
  const kit = new Kit();
  for (let i = 0; i < 12; i++) kit.add(boulder(i, 1, 0.3), SLATE, { at: round(1.02, i * 0.524, 0.25 + (i % 2) * 0.35), scale: [0.36, 0.3, 0.36], finish: 'stone', top: SLATE_LIGHT });
  kit.add(ball(16, 8), '#ff7a1c', { at: [0, 0.3, 0], scale: [0.85, 0.3, 0.85], top: '#ffd36b', finish: 'glow' });
  kit.add(lathe([[0.001, 0.75], [0.7, 0.85], [0.98, 1.35], [1.02, 1.8], [1.14, 1.86], [0.92, 1.86], [0.88, 1.5]], 22), '#3a3a44', { top: '#6a6a76', finish: 'metal' });
  kit.add(rod(0.9, 0.9, 0.04, 22), '#ffb81c', { at: [0, 1.7, 0], top: SHINE, finish: 'glow' });
  kit.add(limb([[0, 1.74, -0.8], [0, 1.72, -1.18], [0, 1.1, -1.34], [0, 0.2, -1.36]], [0.1, 0.1, 0.07, 0.1], 8), '#ffb81c', { top: SHINE, finish: 'glow' });
  for (const x of [-0.6, 0, 0.6]) kit.add(box(), IRON, { at: [x, 0.12, -1.45], scale: [0.5, 0.24, 0.8], finish: 'metal' }).add(box(), x ? GOLD : '#ffc83c', { at: [x, 0.25, -1.45], scale: [0.36, 0.05, 0.62], finish: x ? 'metal' : 'glow' });
  // Bars, stacked up to cool
  for (let i = 0; i < 6; i++) kit.add(box(), GOLD, { at: [1.55 + (i % 3) * 0.02, 0.09 + Math.floor(i / 2) * 0.17, -0.3 + (i % 2) * 0.3], scale: [0.6, 0.15, 0.25], top: SHINE, finish: 'metal' });
  return kit;
}

/** A heap of gold as high as a hero: the hoard. */
function goldpile({ seed }) {
  const rand = random(seed * 11 + 3), kit = new Kit();
  kit.add(lathe([[1.7, -0.2], [1.35, 0.25], [0.8, 0.75], [0.3, 1.1], [0.001, 1.2]], 20), '#a86c14', { top: '#e8a82c', finish: 'metal' });
  for (let i = 0; i < 80; i++) {
    const a = i * 2.39996, r = Math.sqrt(i / 80) * 1.6, y = 1.22 * (1 - r / 1.75) ** 1.1 + 0.04;
    kit.add(rod(0.1, 0.1, 0.03, 9), rand() > 0.4 ? GOLD : '#f0b83c', { at: [Math.cos(a) * r, y, Math.sin(a) * r], rot: [rand() * 1.2 - 0.6, 0, rand() * 1.2 - 0.6], finish: 'metal' });
  }
  for (let i = 0; i < 7; i++) nugget(kit, round(0.5 + rand() * 0.9, i * 0.9, 0.35 + rand() * 0.3), 0.13 + rand() * 0.08, i);
  return kit.add(ring(0.3, 0.05), '#f6d47a', { at: [0.3, 1.08, -0.35], rot: [1.1, 0.3, 0], finish: 'metal' });
}

export const MINE = { goldvein, rails, goldcart, minegate, scaffold, delvehut, smelter, goldpile };
