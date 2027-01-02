// The rock monster: loose boulders held together by a warm glow that shows in the gaps.
import * as THREE from 'three';
import { DETAILED } from './look.js';
import { PLAYER_COLORS } from './heroes.js';
import { FINISH, Kit, assemble, ball, boulder, box, card, cone, limb, rod } from './kit.js';
import { random } from './noise.js';
import { flat } from './post.js';
import { surfaced } from './surface.js';

// grows: leaves that sprout from them, in shade and in light.
// cover: what lies on whatever faces up, from this slope (1 is level) onwards.
const LOOKS = {
  forest: { grows: ['#3f6b2a', '#9cc04a'], stones: ['#75706c', '#7f6e60', '#6d6f66'], cover: '#6f8f45', from: 0.62, glow: '#ffb03c', core: '#fff3c4', crystal: ['#7a9a3c', '#d6ef8a'], size: 1 },
  snow: { stones: ['#8fa3b8', '#9fb2c4', '#8496ac'], cover: '#f6faff', from: 0.38, glow: '#56d8ff', core: '#eafcff', crystal: ['#5fb8e8', '#e6fbff'], size: 1.05 },
  swamp: { grows: ['#4a6a24', '#a8c050'], stones: ['#5f5c48', '#6a6550', '#54584a'], cover: '#6f8a34', from: 0.45, glow: '#b8f05c', core: '#fbffd8', crystal: ['#4f7a2c', '#c8f07a'], size: 1.02 },
  canyon: { stones: ['#a84f2c', '#c06a3c', '#8f4028'], cover: '#e0a86c', from: 0.6, glow: '#ff8a4a', core: '#fff0d0', crystal: ['#7a2c1c', '#f0a070'], size: 1.12 },
  volcano: { stones: ['#3a3336', '#453a39', '#332f35'], cover: '#5a4038', from: 0.8, glow: '#ff5a1c', core: '#ffe27a', crystal: ['#c22a0c', '#ffb03c'], size: 1.14 },
  crystal: { stones: ['#6a5f92', '#77699c', '#5d5888'], cover: '#7a68b8', from: 0.7, glow: '#d06aff', core: '#ffe8ff', crystal: ['#5a24c8', '#c090ff'], size: 1.1 },
  desert: { stones: ['#b5834f', '#c4915c', '#a5723f'], cover: '#ecd29a', from: 0.55, glow: '#ffd23c', core: '#fffbe0', crystal: ['#b5522c', '#ffb878'], size: 1.08 },
  shrooms: { grows: ['#1f7a6a', '#7af0c8'], stones: ['#5f6f6a', '#6a6478', '#566a72'], cover: '#4fae9a', from: 0.6, glow: '#5cf0c0', core: '#eafff6', crystal: ['#a83a7a', '#ff9ad0'], size: 1.03 },
  magma: { stones: ['#2c2628', '#382c2a', '#241f24'], cover: '#7a2c14', from: 0.75, glow: '#ffa01c', core: '#fff6c0', crystal: ['#e0480c', '#ffe05c'], size: 1.18 },
  goldmine: { stones: ['#4f443c', '#5a4c3e', '#463e3a'], cover: '#c8963c', from: 0.62, glow: '#ffc21c', core: '#fffbd8', crystal: ['#d8941c', '#fff0a0'], size: 1.13 },
  grotto: { grows: ['#2f6a3a', '#8fd87a'], stones: ['#4a6462', '#56706a', '#40585c'], cover: '#6fa04a', from: 0.55, glow: '#4af0d8', core: '#efffff', crystal: ['#1f8a9a', '#a8fff0'], size: 1.06 },
  end: { stones: ['#1d1a24', '#26212c', '#17151d'], cover: '#37303c', from: 0.9, glow: '#ff7a1c', core: '#fff6d0', crystal: ['#b8240c', '#ffcf5c'], size: 1 }, // black glass around a sun that went out
  icecave: { stones: ['#5f86b4', '#6f98c4', '#5478a8'], cover: '#d8f2ff', from: 0.45, glow: '#7af0ff', core: '#f4ffff', crystal: ['#2f7ad0', '#c8f4ff'], size: 1.1 },
};

const tuft = card(0.3);
const tmp = new THREE.Vector3();

// What a boss is doing, in the terms of a common monster: it gathers strength, and strikes. up: it leaps, to come down with all its weight.
function showOf({ move, left, total, tired, ram, awake }) {
  if (ram) return { attackTime: 1.01, windup: 1, active: 1, tired: false, up: 0 };
  if (!move) return { attackTime: tired > 0.9 && awake ? 1.2 : -1, windup: 1, active: 0, tired: tired > 0 && tired < 1, up: 0 };
  const until = left - 0.25;
  return { attackTime: until > 0 ? Math.max(0, 1 - until / total) : 1.01, windup: 1, active: 0.5, tired: false, up: move === 'ring' && until > 0 && until < 0.7 ? Math.sin((until / 0.7) * Math.PI) * 1.6 : 0 };
}

// What sets each boss apart from the common monsters around it. chest, head: the kits to add to, one at a time.
function dressBoss(boss, chest, head) {
  const spikes = (kit, count, wide, at, make) => { for (let i = 0; i < count; i++) { const t = count === 1 ? 0 : (i / (count - 1)) * 2 - 1; make(kit, t, [t * wide, at[1] - Math.abs(t) * 0.12, at[2]], -t * 0.7); } };
  if (boss === 'shroomlair') {
    const cap = (kit, [x, y, z], s, low, high) => {
      kit.add(rod(0.16 * s, 0.22 * s, 0.4 * s, 12), '#eadfc8', { at: [x, y - 0.1 * s, z] }).add(new THREE.SphereGeometry(1, 28, 10, 0, Math.PI * 2, 0, Math.PI / 2), low, { at: [x, y, z], scale: [s, s * 0.62, s], top: high, finish: 'gloss' }).add(rod(0.97 * s, 0.3 * s, 0.12 * s, 28), '#ffe0f0', { at: [x, y - 0.04 * s, z], finish: 'crystal' });
      for (let i = 0; i < 9; i++) { const a = i * 2.4, up = 0.3 + (i % 3) * 0.38; kit.add(ball(10, 6), '#fff0f6', { at: [x + Math.cos(a) * Math.cos(up) * 0.97 * s, y + Math.sin(up) * 0.6 * s, z + Math.sin(a) * Math.cos(up) * 0.97 * s], scale: (0.08 + (i % 2) * 0.05) * s, finish: 'glow' }); }
    };
    if (head) cap(head, [0, 0.42, 0.04], 1.05, '#a8245a', '#ff8ab8');
    if (chest) for (const [x, y, z, s] of [[0.72, 0.72, 0.2, 0.34], [-0.78, 0.66, 0.16, 0.28], [0.35, 0.72, 0.62, 0.26], [-0.3, 0.7, 0.66, 0.36]]) cap(chest, [x, y, z], s, '#2f7fa8', '#8ae8f8');
  }
  if (boss === 'grottolair') {
    // A giant toad: golden eyes on top, a mouth from ear to ear, a throat that glows, and lily pads all over
    if (head) {
      head.add(ball(22, 16), '#6a9a3c', { at: [0.34, 0.5, -0.08], scale: 0.3, top: '#a8d060', mirror: true }).add(ball(20, 14), '#ffc21c', { at: [0.37, 0.54, -0.2], scale: [0.23, 0.23, 0.2], top: '#fff08a', finish: 'glow', mirror: true })
        .add(ball(12, 8), '#16201a', { at: [0.39, 0.54, -0.385], scale: [0.15, 0.05, 0.03], finish: 'gloss', mirror: true });
      head.add(limb([[-0.62, 0.06, -0.22], [-0.36, -0.17, -0.5], [0, -0.21, -0.58], [0.36, -0.17, -0.5], [0.62, 0.06, -0.22]], [0.05, 0.085, 0.09, 0.085, 0.05], 10), '#2f4a2a', { top: '#86b84a', finish: 'gloss' });
      head.add(ball(22, 14), '#8af0c8', { at: [0, -0.46, -0.3], scale: [0.4, 0.27, 0.3], top: '#e8ffe0', finish: 'glow' });
    }
    const pad = (kit, at, r, rot, flower) => {
      kit.include(new Kit().add(new THREE.CylinderGeometry(r, r * 0.9, 0.06, 22, 1, false, at[0] * 5, 5.7), '#3f8a3a', { top: '#a8dc6a', finish: 'gloss' }), { at, rot });
      if (flower) for (let i = 0; i < 14; i++) { const a = i * 0.9, out = 0.2 - Math.floor(i / 7) * 0.09; kit.add(ball(8, 6), i < 7 ? '#f07ab8' : '#fff0f8', { at: [at[0] + Math.cos(a) * out, at[1] + 0.14 + Math.floor(i / 7) * 0.07, at[2] + Math.sin(a) * out], rot: [0, -a, 0.7], order: 'YXZ', scale: [0.16, 0.035, 0.08] }); }
    };
    if (chest) {
      pad(chest, [0.78, 0.74, 0.1], 0.46, [0.1, 0, -0.35], true);
      pad(chest, [-0.76, 0.72, 0.16], 0.4, [0.15, 0, 0.35], false);
      pad(chest, [0.1, 0.9, 0.5], 0.42, [0.35, 0, 0], false);
      for (let i = 0; i < 12; i++) chest.add(ball(10, 8), i % 3 ? '#86b84a' : '#5cf0d0', { at: [Math.sin(i * 0.52 - 1.3) * 0.92, 0.1 + ((i * 7) % 5) * 0.12, -Math.cos(i * 0.52 - 1.3) * 0.72 + (i > 5 ? 0.05 : 0)], scale: 0.07 + (i % 3) * 0.025, finish: i % 3 ? 'gloss' : 'glow' });
      for (let i = 0; i < 5; i++) chest.add(limb([[-0.3 + i * 0.15, 0.6, 0.62], [-0.36 + i * 0.17, 1.4 + (i % 2) * 0.3, 0.8]], [0.03, 0.012], 5), '#5a7038', { top: '#a9b45c' }).add(limb([[-0.355 + i * 0.168, 1.3 + (i % 2) * 0.3, 0.78], [-0.37 + i * 0.172, 1.62 + (i % 2) * 0.3, 0.84]], [0.065, 0.065], 8), '#6a4528', { top: '#9a6a3c' });
    }
  }
  if (boss === 'worldend') {
    // An eclipse in its chest, what is left of a sun's rays behind its shoulders, and a crown of black glass with fire along the edges
    if (chest) {
      const face = new Kit().add(ball(26, 18), '#ffb43c', { scale: [0.5, 0.5, 0.16], finish: 'glow', top: '#fff0b0' }).add(ball(26, 18), '#08060c', { at: [0, 0, -0.1], scale: [0.37, 0.37, 0.13], finish: 'gloss' });
      for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2, long = i % 2 ? 0.2 : 0.36; face.add(cone(0.06, long, 4), '#ff7a1c', { at: [Math.cos(a) * (0.5 + long / 2), Math.sin(a) * (0.5 + long / 2), -0.02], rot: [0, 0, a - Math.PI / 2], top: '#ffe89a', finish: 'glow' }); }
      chest.include(face, { at: [0, 0.06, -0.72], rot: [-0.08, 0, 0] });
      const wheel = new Kit(), broken = new Set([3, 8, 9]);
      for (let i = 0; i < 26; i++) { const a = (i / 26) * Math.PI * 2; if (broken.has(Math.floor(i / 2))) continue; wheel.add(box(), '#2a2430', { at: [Math.cos(a) * 1.45, Math.sin(a) * 1.45, 0], rot: [0, 0, a], scale: [0.2, 0.37, 0.16], finish: 'stone', top: '#3c3444' }).add(box(), '#ff8a2a', { at: [Math.cos(a) * 1.33, Math.sin(a) * 1.33, 0], rot: [0, 0, a], scale: [0.05, 0.34, 0.1], finish: 'glow' }); }
      for (let i = 0; i < 13; i++) { const a = (i / 13) * Math.PI * 2 + 0.12, long = i % 2 ? 0.55 : 0.95; if (broken.has(i)) continue; wheel.add(cone(0.14, long, 4), '#1c1822', { at: [Math.cos(a) * (1.55 + long / 2), Math.sin(a) * (1.55 + long / 2), 0], rot: [0, 0, a - Math.PI / 2], scale: [1, 1, 0.5], top: '#ff9a3c', finish: 'gloss' }); }
      chest.include(wheel, { at: [0, 0.75, 0.72], rot: [0.12, 0, 0.3] });
      for (const s of [-1, 1]) for (let i = 0; i < 3; i++) chest.add(cone(0.17, 0.95 - i * 0.2, 5), '#17141c', { at: [s * (0.72 + i * 0.17), 0.72 - i * 0.16, 0.05 + i * 0.1], rot: [0.15, 0, -s * (0.3 + i * 0.4)], top: '#ff7a2a', finish: 'gloss' });
    }
    if (head) spikes(head, 7, 0.46, [0, 0.52, 0.02], (kit, t, at, lean) => kit.add(cone(0.1, 1.05 - Math.abs(t) * 0.5, 4), '#17141c', { at, rot: [-0.1, 0, lean], top: '#ffb04a', finish: 'gloss' }));
  }
  if (boss === 'icelair') {
    if (head) {
      spikes(head, 7, 0.44, [0, 0.55, 0.05], (kit, t, at, lean) => kit.add(cone(0.1, 0.95 - Math.abs(t) * 0.45, 5), '#4a9ad8', { at, rot: [0, 0, lean], top: '#f0fcff', finish: 'ice' }));
      spikes(head, 5, 0.3, [0, -0.45, -0.34], (kit, t, at) => kit.add(cone(0.07, 0.55 - Math.abs(t) * 0.2, 5), '#8ad0f4', { at, rot: [Math.PI, 0, 0], top: '#dff6ff', finish: 'ice' }));
    }
    if (chest) for (const s of [-1, 1]) for (let i = 0; i < 3; i++) chest.add(cone(0.16, 0.8 - i * 0.16, 5), '#4a9ad8', { at: [s * (0.7 + i * 0.16), 0.75 - i * 0.14, 0.15 + i * 0.1], rot: [0.2, 0, -s * (0.35 + i * 0.35)], top: '#f0fcff', finish: 'ice' });
  }
  if (boss === 'crystallair' && chest) for (let i = 0; i < 9; i++) {
    // A fan of crystal behind the shoulders
    const t = i / 4 - 1, h = 1.7 - Math.abs(t) * 0.7;
    chest.include(new Kit().add(rod(0.12, 0.15, h, 6), i % 2 ? '#a81f84' : '#4a1fb8', { at: [0, h / 2, 0], top: i % 2 ? '#ff7ad0' : '#a878ff', finish: 'crystal' }).add(cone(0.12, 0.3, 6), '#e8c8ff', { at: [0, h + 0.15, 0], top: '#ffffff', finish: 'crystal' }), { at: [t * 0.5, 0.45, 0.62], rot: [0.3, 0, -t * 1.15] });
  }
  if (boss === 'crystallair' && head) spikes(head, 5, 0.34, [0, 0.5, 0], (kit, t, at, lean) => kit.add(cone(0.1, 0.8 - Math.abs(t) * 0.3, 6), '#ff7ad0', { at, rot: [0, 0, lean], top: '#ffffff', finish: 'crystal' }));
  if (boss === 'goldlair') {
    if (head) {
      head.add(rod(0.47, 0.43, 0.24, 24), '#e8a82c', { at: [0, 0.5, 0], finish: 'metal' });
      for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; head.add(cone(0.11, 0.42, 5), '#ffcf4a', { at: [Math.sin(a) * 0.45, 0.8, Math.cos(a) * 0.45], finish: 'metal' }).add(ball(8, 6), ['#e83a52', '#3f8fe8', '#4bc36a'][i % 3], { at: [Math.sin(a) * 0.48, 0.52, Math.cos(a) * 0.48], scale: 0.075, finish: 'crystal' }); }
    }
    if (chest) for (let i = 0; i < 13; i++) { const a = -1.35 + i * 0.225; chest.add(ball(10, 8), '#ffcf4a', { at: [Math.sin(a) * 0.86, 0.42 - Math.cos(a) * 0.42, -Math.cos(a) * 0.74], scale: i === 6 ? 0.2 : 0.1, finish: 'metal' }); }
  }
  if (boss === 'firelair') {
    if (head) {
      head.add(limb([[0.3, 0.25, 0], [0.78, 0.4, -0.05], [0.95, 0.9, -0.2], [0.75, 1.35, -0.3]], [0.17, 0.15, 0.09, 0.012], 9), '#1f1a1e', { top: '#ff7a2a', finish: 'stone', mirror: true });
      spikes(head, 5, 0.26, [0, 0.62, 0.08], (kit, t, at, lean) => kit.add(cone(0.11, 0.7 - Math.abs(t) * 0.25, 6), '#ff5a1c', { at, rot: [0.1, 0, lean], top: '#ffe89a', finish: 'glow' }));
    }
    if (chest) {
      for (let i = 0; i < 9; i++) { const a = -1.3 + i * 0.325; chest.add(ball(8, 6), '#ff7a1c', { at: [Math.sin(a) * 0.9, 0.08 + (i % 2) * 0.28, -Math.cos(a) * 0.68], rot: [0, 0, (i % 3 - 1) * 0.5], scale: [0.05, 0.26, 0.09], finish: 'glow' }); }
      for (let i = 0; i < 5; i++) chest.add(cone(0.13, 0.75 - Math.abs(i - 2) * 0.12, 6), '#ff5a1c', { at: [(i - 2) * 0.26, 0.8 - Math.abs(i - 2) * 0.06, 0.55], rot: [0.55, 0, -(i - 2) * 0.25], top: '#ffe27a', finish: 'glow' });
    }
  }
}

const shapes = new Map(); // what shapeOf() has made

/** The parts of a monster: { chest, head, arms, legs }, each part { geometries, at, spin, out, rest }. Monsters of the same kind and colour share theirs. */
function shapeOf(kind, biome, boss) {
  const key = `${kind} ${biome} ${boss}`;
  if (!shapes.has(key)) shapes.set(key, makeShape(kind, biome, boss));
  return shapes.get(key);
}

function makeShape(kind, biome, boss) {
  const look = LOOKS[biome];
  const stone = look.stones[kind];
  const GLOW = look.glow;
  const rand = random(kind * 31 + 7);
  const cover = new THREE.Color(look.cover);

  // Moss, snow or ash settles on whatever faces up.
  const mossy = (p, n, c) => {
    c.multiplyScalar(0.9 + rand() * 0.18);
    if (n.y > look.from) c.lerp(cover, 0.88);
  };
  const rock = (kit, at, scale, mossOn = true) =>
    kit.add(boulder(rand() * 90, 2, 0.45), stone, { at, scale, rot: [0, rand() * 6, 0], finish: 'stone', paint: mossOn ? mossy : undefined });
  /** A flat piece of stone that stands out from the body. */
  const kitSlab = (kit, at, size, turn) => kit.add(boulder(rand() * 90, 1, 0.6), stone, { at, rot: [0.5 + rand() * 0.5, -turn, (rand() - 0.5) * 0.8], order: 'YXZ', scale: [size, size * 1.5, size * 0.5], finish: 'stone', paint: mossy });
  const ember = (kit, at, scale) => kit.add(ball(...(DETAILED ? [16, 12] : [12, 8])), GLOW, { at, scale, finish: 'glow' });

  const part = (kit, at) => ({ geometries: kit.geometries(), at, spin: rand() * 4 - 2, out: 0.4 + rand() * 0.5, rest: 0.25 + rand() * 0.2 });

  const chest = new Kit();
  ember(chest, [0, -0.12, 0], [0.72, 0.6, 0.55]);
  rock(chest, [0, 0.2, 0.05], [0.98, 0.74, 0.76]);
  rock(chest, [0.3, -0.42, -0.12], [0.52, 0.42, 0.48], false);
  rock(chest, [-0.32, -0.42, -0.08], [0.5, 0.42, 0.5], false);
  rock(chest, [0, -0.55, -0.16], [0.34, 0.34, 0.4], false);
  rock(chest, [0, -0.36, 0.3], [0.5, 0.4, 0.4], false);
  if (biome === 'volcano') {
    for (let i = 0; i < 7; i++) {
      const a = -1.2 + i * 0.4;
      ember(chest, [Math.sin(a) * 0.86, 0.12 + (i % 2) * 0.24, -Math.cos(a) * 0.62], [0.05, 0.2, 0.09]);
    }
  }
  if (biome === 'goldmine') for (let i = 0; i < 9; i++) {
    const a = i * 0.7;
    chest.add(boulder(i, 1, 0.5), '#d8901c', { at: [Math.sin(a) * 0.86, 0.1 + (i % 3) * 0.2, -Math.cos(a) * 0.66], scale: 0.1 + (i % 2) * 0.05, top: '#ffcc3c', finish: 'crystal' });
  }
  // Crystals on the back
  const shiny = biome === 'crystal' || biome === 'icecave';
  const shard = (kit, [x, y, z], h, r, rot, cold) => kit.include(new Kit()
    .add(rod(r * 0.85, r, h, 6), cold ? '#0f6fb0' : look.crystal[0], { at: [0, h / 2, 0], top: cold ? '#6cd8f8' : look.crystal[1], finish: 'crystal' })
    .add(cone(r * 0.85, r * 1.9, 6), cold ? '#6cd8f8' : look.crystal[1], { at: [0, h + r * 0.95, 0], top: '#ffffff', finish: 'crystal' }), { at: [x, y, z], rot });
  if (shiny) {
    for (const [x, y, z, h, r, tilt, lean] of [[0, 0.62, 0.5, 1.05, 0.2, 0, 0.55], [0.36, 0.6, 0.42, 0.75, 0.16, -0.5, 0.5], [-0.38, 0.6, 0.42, 0.85, 0.17, 0.5, 0.45], [0.2, 0.3, 0.72, 0.5, 0.13, -0.3, 1.1], [-0.2, 0.3, 0.72, 0.55, 0.13, 0.35, 1.15]]) shard(chest, [x, y, z], h, r, [lean, 0, tilt], r < 0.17);
    for (let i = -1; i <= 1; i++) chest.add(ball(8, 6), GLOW, { at: [i * 0.36, 0.16 - Math.abs(i) * 0.1, -0.68], rot: [0, 0, i * 0.5], scale: [0.05, 0.2, 0.05], finish: 'glow' });
  } else for (const [x, y, z, h, tilt] of [[0.3, 0.75, 0.42, 0.5, -0.3], [0.08, 0.8, 0.55, 0.7, 0.05], [-0.18, 0.75, 0.48, 0.42, 0.35]]) {
    chest.add(cone(0.12, h, 6), look.crystal[0], { at: [x, y, z], rot: [0.5, 0, tilt], top: look.crystal[1], finish: biome === 'volcano' ? 'glow' : 'gloss' });
  }
  // Slabs broken out of the shoulders and the back, and what grows or lies between them
  if (DETAILED) for (let i = 0; i < 7; i++) {
    const a = 0.7 + i * 0.62 + rand() * 0.3, out = 0.74 + rand() * 0.12;
    kitSlab(chest, [Math.sin(a) * out, 0.28 + rand() * 0.42, 0.05 - Math.cos(a) * out * 0.72], 0.17 + rand() * 0.13, a);
  }
  if (DETAILED) for (let i = 0; i < 5; i++) { const a = -1 + i * 0.5; rock(chest, [Math.sin(a) * 0.66, -0.12 - rand() * 0.14, -Math.cos(a) * 0.6], [0.15 + rand() * 0.08, 0.1 + rand() * 0.05, 0.12], false); }
  if (DETAILED && look.grows) for (let i = 0; i < 15; i++) {
    const a = i * 2.4, out = 0.2 + rand() * 0.6;
    chest.add(tuft, look.grows[0], { at: [Math.sin(a) * out, 0.98 - out * out * 0.62 + 0.3 * rand(), 0.08 + Math.cos(a) * out * 0.75], rot: [2.5 + rand() * 0.7, a, 0], order: 'YXZ', scale: [0.36, 0.42, 0.4], top: look.grows[1], finish: 'leafy', skin: 'sprig' });
  }
  if (boss) dressBoss(boss, chest, null);
  const chestPart = part(chest, [0, 1.42, 0]);

  const head = new Kit();
  ember(head, [0, -0.22, 0.06], [0.3, 0.2, 0.28]);
  rock(head, [0, 0.12, 0], [0.5, 0.38, 0.45]);
  rock(head, [0, -0.2, -0.12], [0.4, 0.2, 0.38], false);
  rock(head, [0, DETAILED ? 0.21 : 0.16, -0.32], [0.46, DETAILED ? 0.12 : 0.13, 0.17]); // heavy brow
  for (const [x, h] of [[-0.24, 0.13], [-0.09, 0.09], [0.1, 0.1], [0.25, 0.14]]) if (DETAILED && biome !== 'goldmine') head.add(cone(0.05, h, 5), '#d8cdb8', { at: [x, -0.1, -0.42 + Math.abs(x) * 0.22], finish: 'gloss', skin: 'bone' }); // teeth
  ember(head, [0.17, 0.0, -0.4], [0.085, 0.07, 0.06]);
  ember(head, [-0.17, 0.0, -0.4], [0.085, 0.07, 0.06]);
  head.add(ball(8, 6), look.core, { at: [0.17, 0.005, -0.445], scale: [0.045, 0.038, 0.03], finish: 'glow', mirror: true });
  if (biome === 'snow') {
    // Icicle beard and a crown of ice
    for (let i = -2; i <= 2; i++) {
      head.add(cone(0.05, 0.3 - Math.abs(i) * 0.05, 5), '#cfeefc', { at: [i * 0.13, -0.42 + Math.abs(i) * 0.03, -0.32], rot: [Math.PI, 0, 0], top: '#8fd3f2', finish: 'gloss' });
      head.add(cone(0.07, 0.42 - Math.abs(i) * 0.08, 5), '#8fd3f2', { at: [i * 0.17, 0.5 - Math.abs(i) * 0.05, 0.02], rot: [0, 0, -i * 0.22], top: '#ffffff', finish: 'gloss' });
    }
  } else if (biome === 'volcano') {
    // Curved horns and burning cracks
    head.add(limb([[0.32, 0.25, 0], [0.55, 0.42, -0.02], [0.6, 0.7, -0.12]], [0.13, 0.09, 0.012], 7), '#2a2427', { top: '#ff7a2a', finish: 'stone', mirror: true });
    for (const s of [-0.12, 0.1]) head.add(cone(0.08, 0.34, 6), '#ff5a1c', { at: [s, 0.52, 0.05], rot: [0.1, 0, -s * 2], top: '#ffe27a', finish: 'glow' });
  } else if (shiny) {
    // A crown of crystal
    for (let i = -2; i <= 2; i++) shard(head, [i * 0.18, 0.38 - Math.abs(i) * 0.06, 0.02], 0.36 - Math.abs(i) * 0.08, 0.085, [0.1, 0, -i * 0.28], i % 2 !== 0);
  } else head.add(limb([[0.1, 0.42, 0], [0.12, 0.6, 0.02], [0.18, 0.72, 0]], [0.025, 0.02, 0.012], 6), '#5e8f3c');
  if (biome === 'forest' || biome === 'swamp') for (const s of [-1, 1]) head.add(ball(10, 6), '#8cc152', { at: [0.18 + s * 0.11, 0.75, 0], rot: [0, 0, s * 0.5], scale: [0.13, 0.03, 0.07] });
  if (biome === 'swamp') for (let i = -2; i <= 2; i++) head.add(limb([[i * 0.17, 0.3, -0.36], [i * 0.19, 0.05 - Math.abs(i) * 0.1, -0.46], [i * 0.2, -0.3 - Math.abs(i) * 0.12, -0.36]], [0.05, 0.045, 0.01], 5), '#6f8a34', { top: '#a8c050' }); // weed hangs over its face
  if (biome === 'grotto' && !boss) {
    // A water flower on its head, and weed in its face
    head.add(new THREE.CylinderGeometry(0.42, 0.38, 0.05, 20, 1, false, 0.6, 5.7), '#3f8a4a', { at: [0, 0.5, 0], top: '#8fd87a', finish: 'gloss' });
    for (let i = 0; i < 12; i++) { const a = i * 1.05, out = i < 6 ? 0.17 : 0.08; head.add(ball(8, 6), i < 6 ? '#3fb0e0' : '#d8faff', { at: [Math.cos(a) * out, i < 6 ? 0.6 : 0.68, Math.sin(a) * out], rot: [0, -a, i < 6 ? 0.6 : 1], order: 'YXZ', scale: [0.15, 0.03, 0.07], finish: 'crystal' }); }
    for (const x of [-0.3, -0.12, 0.26]) head.add(limb([[x, 0.28, -0.38], [x * 1.1, 0.02, -0.47], [x * 1.15, -0.26, -0.38]], [0.045, 0.04, 0.01], 5), '#4f8a4a', { top: '#a8dc7a' });
  }
  if (biome === 'goldmine') {
    // Lumps of gold for a crown, and golden teeth
    for (let i = -2; i <= 2; i++) head.add(boulder(i + 5, 1, 0.5), '#d8901c', { at: [i * 0.17, 0.46 - Math.abs(i) * 0.06, 0], scale: 0.15 - Math.abs(i) * 0.02, top: '#ffcc3c', finish: 'crystal' });
    for (const x of [0.08, 0.2]) head.add(box(), '#f0c050', { at: [x, -0.14, -0.47], scale: [0.09, 0.1, 0.05], finish: 'metal', mirror: true });
  }
  if (biome === 'canyon') for (const [x, h] of [[-0.24, 0.45], [0, 0.75], [0.24, 0.5]]) head.add(rod(0.05, 0.13, h, 7), '#a84f2c', { at: [x, 0.36 + h / 2, 0.02], top: '#f0c08a', finish: 'stone' }); // small spires
  if (boss) dressBoss(boss, null, head);
  const headPart = part(head, [0, 2.2, -0.42]);

  const arms = [1, -1].map((side) => {
    const kit = new Kit();
    rock(kit, [side * 0.05, 0.05, 0], [0.44, 0.4, 0.42]);
    ember(kit, [side * 0.1, -0.36, -0.02], [0.18, 0.2, 0.18]);
    rock(kit, [side * 0.1, -0.62, -0.03], [0.27, 0.27, 0.27], false);
    ember(kit, [side * 0.08, -0.88, -0.05], [0.2, 0.18, 0.2]);
    rock(kit, [side * 0.06, -1.2, -0.08], [0.46, 0.42, 0.48]);
    if (DETAILED) for (let i = -1; i <= 1; i++) rock(kit, [side * 0.06 + i * 0.2, -1.38, -0.4 + Math.abs(i) * 0.06], [0.13, 0.17, 0.16], false); // knuckles
    if (DETAILED) for (const [out, y, z, size, turn] of [[0.26, 0.32, 0.02, 0.2, 1.4], [0.1, 0.42, 0.14, 0.17, 2.4]]) kitSlab(kit, [side * out, y, z], size, side * turn);
    if (shiny) for (const [out, lean] of [[0.1, 0.35], [0.26, 0.9]]) shard(kit, [side * out, 0.3 - out * 0.4, 0], 0.4, 0.11, [0, 0, -side * lean], out > 0.2);
    return part(kit, [side * 1.05, 1.78, -0.05]);
  });

  const legs = [1, -1].map((side) => {
    const kit = new Kit();
    ember(kit, [0, 0, 0], [0.24, 0.2, 0.24]);
    rock(kit, [0, -0.2, 0], [0.3, 0.26, 0.3], false);
    rock(kit, [0, -0.44, -0.08], [0.38, 0.24, 0.44], false);
    return part(kit, [side * 0.44, 0.68, 0.02]);
  });

  return { chest: chestPart, head: headPart, arms, legs };
}

let exclamation = null; // the shape of the mark over a monster

/** boss: its name in bosses.js, for those that rule the deepest caverns. */
export function createRockMonster(index, biome = 'forest', boss = null) {
  const look = LOOKS[biome];
  const glow = new THREE.MeshBasicMaterial({ vertexColors: true });
  if (DETAILED) flat(glow, 1.7);
  // Its own, so that it can flash when struck. The fire inside shows in the cracks.
  const veins = { value: new THREE.Color() }, fire = new THREE.Color(look.glow);
  const stones = !DETAILED ? FINISH.stone.clone() : surfaced(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }), { fine: 1.35, rim: true, veins });
  stones.emissive.set('#ffb070');

  const root = new THREE.Group();
  root.scale.setScalar(look.size);
  const body = new THREE.Group();
  root.add(body);
  const parts = [];
  const part = ({ geometries, at, spin, out, rest }) => {
    const group = assemble(geometries, { glow, stone: stones });
    group.position.set(...at);
    body.add(group);
    parts.push({ group, home: group.position.clone(), spin, out, rest });
    return group;
  };
  const shape = shapeOf(index % look.stones.length, biome, boss);
  const chestPart = part(shape.chest), headPart = part(shape.head), arms = shape.arms.map(part), legs = shape.legs.map(part);

  // An exclamation mark in the colour of the hero whose block drew it.
  const markColor = flat(new THREE.MeshBasicMaterial());
  exclamation ??= new Kit()
    .add(cone(0.13, 0.5, 8), '#ffffff', { at: [0, 0.35, 0], rot: [Math.PI, 0, 0], finish: 'glow' })
    .add(ball(10, 8), '#ffffff', { finish: 'glow', scale: 0.095 })
    .geometries();
  const mark = assemble(exclamation, { glow: markColor });
  mark.scale.setScalar(1.7);
  root.add(mark);

  let walk = 0;
  let lift = 0.1;
  let flash = 0;
  let lastHearts = Infinity;
  // Rocks back from a blow like a heavy thing on a spring. burst: the stones are knocked apart and pull together again.
  const recoil = { x: 0, z: 0, vx: 0, vz: 0, burst: 0, vb: 0, sink: 0, vs: 0 };
  let feltSwing = false;
  let fullHearts;

  return {
    root,
    pose(f, dt, time) {
      const show = f.boss ? showOf(f.boss) : { attackTime: f.attackTime, windup: f.stats.windup, active: f.stats.active, tired: false, up: 0 };
      const frozen = f.freeze > 0;
      flash = Math.max(0, flash - dt * 7);
      if (frozen) dt *= 0.04;
      const breathe = f.down > 0 ? 0 : Math.sin(time * 1.6 + index); // a heap of stones lies still
      const { downTime } = f.stats, { attackTime, windup, active } = show;
      fullHearts = f.boss?.most ?? fullHearts ?? f.hearts;
      const side = Math.floor(walk / Math.PI); walk += f.speed * dt * 2.4; if (Math.floor(walk / Math.PI) !== side) f.footfalls = (f.footfalls ?? 0) + 1;
      const step = f.speed ? Math.sin(walk) : 0;

      if (f.hearts < lastHearts && lastHearts !== Infinity) {
        flash = 1;
        const force = Math.min(3, lastHearts - f.hearts);
        // The way it is pushed, seen from the monster itself
        const size = Math.hypot(f.pushX, f.pushZ) || 1;
        const px = f.pushX / size, pz = f.pushZ / size;
        const cos = Math.cos(f.yaw), sin = Math.sin(f.yaw);
        recoil.vx += (px * sin + pz * cos) * (2.2 + force * 1.5);
        recoil.vz -= (px * cos - pz * sin) * (2.2 + force * 1.5);
        recoil.vb += 1.6 + force * 1.5;
      }
      const slammed = attackTime >= windup;
      if (slammed && !feltSwing) recoil.vs += 4.5;
      feltSwing = slammed;
      const h = Math.min(dt, 0.03);
      for (const [k, v, stiff, damp] of [['x', 'vx', 95, 6], ['z', 'vz', 95, 6], ['burst', 'vb', 190, 10], ['sink', 'vs', 220, 11]]) {
        recoil[v] = (recoil[v] - recoil[k] * stiff * h) * Math.exp(-damp * h);
        recoil[k] += recoil[v] * h;
      }
      lastHearts = f.hearts;
      stones.emissiveIntensity = flash * 0.2;

      mark.visible = f.taunter !== null && f.down === 0;
      if (mark.visible) {
        markColor.color.set(PLAYER_COLORS[f.taunter.player ?? 0]);
        mark.position.y = 3.15 + Math.abs(Math.sin(time * 5)) * 0.15;
      }

      let wanted = 0.12;
      if (attackTime >= 0) wanted = attackTime < windup ? 3.05 : 0.6;
      lift += (wanted - lift) * (1 - Math.exp(-(wanted === 0.75 ? 34 : 6) * dt));
      const dazed = (f.stun > 0 || show.tired) && f.down === 0;

      arms.forEach((arm, i) => {
        const side = i ? -1 : 1;
        arm.rotation.set(lift + step * side * 0.35, 0, side * (dazed ? 0.35 : 0.08 + breathe * 0.02));
      });
      legs.forEach((leg, i) => { leg.rotation.set(step * (i ? -1 : 1) * 0.5, 0, 0); });
      chestPart.rotation.set(0, 0, 0);
      headPart.rotation.set(dazed ? 0.3 : 0, 0, dazed ? Math.sin(time * 9) * 0.25 : 0);
      const slamming = attackTime >= windup && attackTime < windup + active + 0.35;
      body.rotation.set(slamming ? -0.28 : attackTime >= 0 ? 0.12 : 0, 0, step * 0.06);

      // Falls into a heap, waits, then pulls itself back together.
      const since = downTime - f.down;
      const heap = f.down > 0 ? Math.min(1, since * 2.6, f.down / 0.9) : 0;
      const k = heap * heap;
      for (const p of parts) {
        p.group.position.set(p.home.x * (1 + p.out * k), p.home.y + (p.rest - p.home.y) * k + (p.group === chestPart ? breathe * 0.02 : 0), p.home.z * (1 + p.out * k) - (p.group === headPart ? k * 0.5 : 0));
        p.group.rotation.x += p.spin * k * 0.5;
        p.group.rotation.z += p.spin * k * 0.35;
      }
      if (heap > 0) body.rotation.set(0, 0, 0);
      else {
        const gap = Math.max(-0.1, recoil.burst);
        for (const p of parts) if (p.group !== chestPart) p.group.position.add(tmp.copy(p.home).sub(chestPart.position).multiplyScalar(gap * p.out * 1.5));
        // Leans far back to gather strength, then throws its whole weight forward.
        const charge = attackTime >= 0 && attackTime < windup ? Math.sin(Math.min(1, attackTime / windup) * Math.PI / 2) : 0;
        body.rotation.x += recoil.x + charge * 0.16;
        body.rotation.z += recoil.z;
        headPart.rotation.x += recoil.x * 1.2;
      }
      body.position.set(frozen ? Math.sin(time * 170) * 0.035 : 0, -recoil.sink - Math.abs(Math.cos(walk)) * 0.05 * (f.speed ? 1 : 0) + show.up, 0);

      // The glow flares before a slam, and burns hotter as hearts run out.
      const hurt = 1 - Math.max(0, f.hearts) / fullHearts;
      const charge = attackTime >= 0 && attackTime < windup ? 1 + Math.sin(time * 30) * 0.3 : 0;
      const power = f.down > 0 ? 0.15 + (1 - heap) * 0.8 : 0.85 + hurt * 0.7 + charge + flash * 2.5;
      veins.value.copy(fire).multiplyScalar(power * power);
      glow.color.setRGB(power, power * (1 - hurt * 0.35), power * (1 - hurt * 0.4));
    },
  };
}
