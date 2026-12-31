// Models of what grows and stands in the swamp and in the canyon, and the hot spring.
// Like props.js, each builder returns a Kit.
import * as THREE from 'three';
import { round } from './dwellings.js';
import { Kit, ball, boulder, crown, lathe, limb, plume, rod } from './kit.js';
import { mix, noise, random, smooth } from './noise.js';
import { LILY_COLORS } from './shape.js';

const leaf = plume(0.15), hanging = plume(0.02);
const MOSS = new THREE.Color('#6f8a3c');

// ---------------------------------------------------------------- Swamp

// Stands on its roots like on stilts, with long beards of moss under a flat crown.
function mangrove({ seed }) {
  const rand = random(seed * 17 + 301), kit = new Kit();
  const BARK = '#4a4034', PALE = '#8a7c62';
  const [low, high] = [['#3f5a34', '#8a9c50'], ['#47603a', '#9aa658'], ['#36524a', '#7f9a68']][seed];
  const bark = (p, n, c) => { if (p.y < 2.2 && noise(p.x * 1.6 + 20, p.y + 20, p.z * 1.6 + 20) > 0.48) c.lerp(MOSS, 0.6); };
  const lean = (rand() - 0.5) * 1.4;
  kit.add(limb([[0, 1.1, 0], [lean * 0.2, 2.6, 0.1], [lean * 0.7, 4.6, -0.1], [lean, 6.4, 0]], [0.5, 0.36, 0.3, 0.16], 12), BARK, { top: PALE, paint: bark });
  for (let i = 0; i < 8; i++) {
    const a = i * 0.785 + rand() * 0.3, r = 1.5 + rand() * 0.7;
    kit.add(limb([[Math.cos(a) * 0.12, 1.7 + rand() * 0.4, Math.sin(a) * 0.12], round(r * 0.55, a, 1.25), round(r * 0.9, a + 0.1, 0.4), round(r, a + 0.12, -0.5)], [0.2, 0.16, 0.12, 0.08], 7), BARK, { top: PALE, paint: bark });
  }
  const leaves = (x, y, z, w) => crown(kit, rand, [x, y, z], [w, w * 0.42], low, high, { count: 75, size: 0.55, lumpy: 0.4 });
  for (let i = 0; i < 6; i++) {
    const a = i * 1.047 + rand() * 0.4, reach = 2.2 + rand() * 1.1, y = 6 + (i % 3) * 0.55;
    const end = [lean + Math.cos(a) * reach, y + 0.6, Math.sin(a) * reach];
    kit.add(limb([[lean * 0.75, y - 1.4, 0], [lean + Math.cos(a) * reach * 0.5, y - 0.1, Math.sin(a) * reach * 0.5], end], [0.2, 0.13, 0.05], 7), BARK, { top: PALE });
    leaves(end[0], end[1] + 0.4, end[2], 1.5 + rand() * 0.5);
    for (let k = 0; k < 5; k++) {
      const b = a + (rand() - 0.5) * 1.1, out = reach * (0.65 + rand() * 0.6);
      kit.add(hanging, '#66754a', { at: [lean + Math.cos(b) * out, end[1] + 0.2, Math.sin(b) * out], rot: [0, rand() * 6, 0], order: 'YXZ', scale: [0.28 + rand() * 0.2, 1.3 + rand() * 1.5, 0.3], top: '#a8b482', finish: 'cloth' });
    }
  }
  leaves(lean, 7.7, 0, 2.1);
  return kit;
}

function stump({ seed }) {
  const rand = random(seed + 510), kit = new Kit();
  const paint = (p, n, c) => { if (n.y > 0.35 || noise(p.x * 2 + 9, p.y * 2, p.z * 2 + 9) > 0.6) c.lerp(MOSS, 0.7); };
  kit.add(limb([[0, -0.3, 0], [0.03, 0.3, 0], [0, 0.74, 0]], [0.66, 0.5, 0.46], 12), '#54483a', { paint });
  kit.add(rod(0.42, 0.42, 0.03, 16), '#a89268', { at: [0, 0.75, 0] });
  for (let i = 0; i < 5; i++) kit.add(limb([round(0.35, i * 1.26, 0.35), round(0.8, i * 1.26 + 0.2, 0.05), round(1.15, i * 1.26 + 0.3, -0.2)], [0.2, 0.13, 0.04], 7), '#54483a', { paint });
  // Mushrooms on the side that glow a little
  for (let i = 0; i < 4; i++) kit.add(ball(12, 6), seed ? '#7fd8a0' : '#e8a45a', { at: round(0.52, i * 0.5 + rand() * 0.3, 0.25 + i * 0.12), scale: [0.17, 0.05, 0.15], top: '#f4ffd8', finish: seed ? 'glow' : 'matte' });
  return kit;
}

// Reeds with brown heads, or without
function reeds({ seed }) {
  const rand = random(seed + 77), kit = new Kit();
  for (let i = 0; i < 13; i++) {
    const a = i * 2.4, r = 0.08 + rand() * 0.38, tall = 0.9 + rand() * 0.9, tip = round(r * 1.9, a, tall);
    kit.add(limb([round(r, a, -0.15), round(r * 1.2, a, tall * 0.55), tip], [0.022, 0.018, 0.006], 4), '#5a7038', { top: '#a9b45c' });
    if (i % 3 === seed) kit.add(limb([[tip[0], tall - 0.12, tip[2]], [tip[0], tall + 0.16, tip[2]]], [0.05, 0.05], 7), '#6a4528', { top: '#8f6238' });
    if (i % 2) kit.add(leaf, '#5f7a3a', { at: round(r, a, tall * 0.85), rot: [0.25, -a, 0], order: 'YXZ', scale: [0.13, tall * 0.9, 0.2], top: '#a9b45c', finish: 'cloth' });
  }
  return kit;
}

const bog = () => new Kit().add(new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2), '#4a5a34', { finish: 'gloss', paint: (p, n, c) => c.multiplyScalar(0.75 + 0.5 * noise(p.x * 5 + 30, p.z * 5 + 30)) });

function lilypads({ seed }) {
  const kit = new Kit();
  for (const [x, z, r] of [[0, 0, 0.55], [0.85, 0.3, 0.4], [-0.35, 0.8, 0.45], [0.4, -0.75, 0.34]]) {
    kit.add(new THREE.CylinderGeometry(r, r * 0.96, 0.035, 22, 1, false, x + z, 5.7), '#4f8a3f', { at: [x, 0.02, z], top: '#8fbf58' });
  }
  if (seed) for (let ring = 0; ring < 2; ring++) for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + ring * 0.45;
    kit.add(ball(8, 6), ring ? '#fff0f6' : '#f2a0c4', { at: round(0.16 - ring * 0.07, a, 0.1 + ring * 0.05), rot: [0, -a, 0.75 + ring * 0.3], order: 'YXZ', scale: [0.13, 0.03, 0.07] });
  }
  return seed ? kit.add(ball(8, 6), '#ffd04a', { at: [0, 0.17, 0], scale: 0.05 }) : kit;
}

// ---------------------------------------------------------------- The grotto below the swamp

// A big water flower on three pads. Its heart glows.
function glowlily({ seed }) {
  const kit = new Kit(), [low, high] = LILY_COLORS[seed];
  for (const [x, z, r] of [[0, 0, 0.5], [0.62, 0.3, 0.3], [-0.3, 0.62, 0.34]]) kit.add(new THREE.CylinderGeometry(r, r * 0.92, 0.05, 20, 1, false, x * 3 + z, 5.7), '#2f7a5a', { at: [x, 0.05, z], top: '#7fd89a' });
  for (let row = 0; row < 3; row++) for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + row * 0.4, out = 0.3 - row * 0.09;
    kit.add(ball(9, 6), low, { at: round(out, a, 0.16 + row * 0.1), rot: [0, -a, 0.5 + row * 0.36], order: 'YXZ', scale: [0.25, 0.04, 0.11], top: high, finish: 'crystal' });
  }
  return kit.add(ball(12, 8), '#ffe27a', { at: [0, 0.4, 0], scale: [0.11, 0.14, 0.11], top: '#fffbe0', finish: 'glow' });
}

const WET = '#4a4236', WET_PALE = '#8f8a68';
const mossy = (p, n, c) => { if (noise(p.x * 1.3 + 20, p.y * 0.8 + 20, p.z * 1.3 + 20) > 0.52) c.lerp(MOSS, 0.75); };

// The roots of a mangrove above, grown together into a pillar that is as tall as the hall
function rootpillar({ seed }) {
  const rand = random(seed * 13 + 71), kit = new Kit();
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2, turn = (seed ? -1 : 1) * 1.7, wide = 0.3 + rand() * 0.14;
    kit.add(limb([round(2 + rand() * 0.7, a, -0.4), round(1.05, a + turn * 0.15, 0.9), round(0.62, a + turn * 0.45, 3.4), round(0.55, a + turn * 0.7, 6.4), round(1, a + turn * 0.9, 9.4), round(2.5 + rand(), a + turn, 12.6)], [wide * 0.6, wide, wide, wide * 0.95, wide, wide * 1.3], 9), WET, { top: WET_PALE, paint: mossy });
  }
  kit.add(limb([[0, -0.3, 0], [0, 5, 0], [0, 12.4, 0]], [0.75, 0.5, 1.2], 12), '#3a342c', { paint: mossy });
  for (let i = 0; i < 12; i++) kit.add(ball(8, 6), i % 3 ? '#5ce8d8' : '#b8f07a', { at: round(0.92, i * 2.4, 1 + i * 0.62), scale: 0.07 + rand() * 0.06, finish: 'glow' });
  return kit;
}

// Roots that hang from a ceiling, with drops of light. Like everything that hangs, it is drawn upside down.
function hangroot({ seed }) {
  const rand = random(seed * 7 + 19), kit = new Kit();
  for (let i = 0; i < 6; i++) {
    const a = i * 1.05 + seed, r = 0.2 + rand() * 0.45, long = 1.4 + rand() * 2.4;
    kit.add(limb([round(r * 0.6, a, -0.5), round(r, a, long * 0.35), round(r * 1.5, a + 0.5, long * 0.7), round(r * 1.2, a + 0.9, long)], [0.13, 0.09, 0.055, 0.012], 7), WET, { top: WET_PALE, paint: mossy });
    if (i % 3 === 0) kit.add(ball(8, 6), '#7af0e0', { at: round(r * 1.2, a + 0.9, long + 0.08), scale: [0.07, 0.11, 0.07], finish: 'glow' });
    else kit.add(hanging, '#5f7a4a', { at: round(r, a, 0.1), rot: [Math.PI, rand() * 6, 0], order: 'YXZ', scale: [0.2, 1 + rand() * 0.8, 0.2], top: '#a8c08a', finish: 'cloth' });
  }
  return kit;
}

// ---------------------------------------------------------------- Canyon

const CLAY = ['#a84f2c', '#c9703c', '#8f3f28', '#dc9a5e', '#b85c34', '#e8b880'].map((c) => new THREE.Color(c));
/** Layers of clay, one colour for each height. */
const layers = (shift = 0) => (p, n, c) => {
  const at = p.y * 1.25 + shift + (noise(p.x * 0.5 + 40, p.y * 0.3 + 9, p.z * 0.5 + 40) - 0.5) * 1.3, i = Math.floor(at), f = smooth(0.72, 1, at - i);
  c.copy(CLAY[((i % 6) + 6) % 6]).lerp(CLAY[(((i + 1) % 6) + 6) % 6], f).multiplyScalar(0.86 + noise(p.x * 2 + 20, p.y * 3, p.z * 2 + 20) * 0.26);
};

/** Turned like a pot, with a wavy side. profile: [radius, height]. */
function pillar(profile, seed, rough = 0.3) {
  const g = lathe(profile.flatMap((p, i) => (i ? [0.33, 0.67, 1].map((t) => [mix(profile[i - 1][0], p[0], t), mix(profile[i - 1][1], p[1], t)]) : [p])), 22), at = g.attributes.position;
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i), y = at.getY(i), z = at.getZ(i), l = Math.hypot(x, z) || 1;
    const k = 1 + (noise((x / l) * 1.6 + 30 + seed * 7, y * 0.55 + 30, (z / l) * 1.6 + 30) - 0.5) * rough + 0.07 * Math.sin(y * 4.2 + seed);
    at.setXYZ(i, x * k, y, z * k);
  }
  g.computeVertexNormals();
  return g;
}

// A tall spire that wind and rain have left standing, with a hat of harder stone. About 11 m tall.
function spire({ seed }) {
  const rand = random(seed + 640), kit = new Kit(), paint = layers(seed * 1.7);
  const shapes = [
    [[1.9, -1], [1.55, 1], [1.2, 3.4], [0.85, 6], [0.7, 8.2], [0.55, 9.3], [1.05, 9.7], [1, 10.4], [0.01, 11]],
    [[2, -1], [1.7, 1.2], [1.1, 3], [1.25, 4.4], [0.8, 6.2], [0.95, 7.6], [0.5, 9.4], [0.3, 10.6], [0.01, 11.2]],
    [[1.8, -1], [1.35, 1.6], [1.45, 3], [0.9, 5.4], [0.65, 7], [1.25, 7.5], [1.15, 8.3], [0.5, 9], [0.8, 9.6], [0.01, 10.6]],
    [[2.1, -1], [1.8, 1], [1.4, 4.2], [1.15, 7], [0.95, 9.2], [0.8, 10.4], [0.01, 11]],
  ];
  kit.add(pillar(shapes[seed], seed), '#ffffff', { finish: 'stone', paint });
  // A smaller one leans on it
  const a = seed * 1.8, [x, , z] = round(1.35, a);
  kit.add(pillar([[0.85, -1], [0.7, 1], [0.5, 2.6], [0.35, 4], [0.55, 4.3], [0.01, 4.9]], seed + 9), '#ffffff', { at: [x, 0, z], rot: [0.05, a, -0.06], finish: 'stone', paint });
  for (let i = 0; i < 5; i++) kit.add(boulder(seed * 9 + i, 1, 0.4), '#ffffff', { at: round(1.9 + rand() * 0.6, i * 1.35 + seed, 0), rot: [0, rand() * 6, 0], scale: 0.25 + rand() * 0.35, finish: 'stone', paint });
  return kit;
}

// Low, flat stones, one on top of the other
function clay({ seed }) {
  const kit = new Kit(), paint = layers(seed * 2.3);
  kit.add(pillar([[1.35, -0.5], [1.3, 0.35], [1.12, 0.45], [1.18, 0.88], [0.01, 0.95]], seed + 20, 0.4), '#ffffff', { finish: 'stone', paint });
  if (seed) kit.add(boulder(seed * 5, 1, 0.4), '#ffffff', { at: [1.25, 0.1, 0.5], scale: [0.5, 0.35, 0.45], finish: 'stone', paint });
  return kit;
}

// A rope between two posts, with cloths in all colours that the kobolds hang up. The posts are props of their own, 2.4 m to each side.
function pennants() {
  const kit = new Kit(), at = (t) => [mix(-2.4, 2.4, t), 2.75 - 0.55 * Math.sin(Math.PI * t), 0];
  kit.add(limb(Array.from({ length: 9 }, (_, i) => at(i / 8)), Array(9).fill(0.02), 5), '#6a5238');
  ['#e0592c', '#ffc23c', '#3f9a9a', '#c23a5a', '#f2e4cc', '#5a8a3a', '#e0592c', '#3f6fb0'].forEach((color, i) => {
    const [x, y] = at((i + 0.7) / 8.4), cloth = new THREE.Shape([[-0.24, 0], [0.24, 0], [0.02, -0.62]].map(([a, b]) => new THREE.Vector2(a, b)));
    kit.add(new THREE.ExtrudeGeometry(cloth, { depth: 0.02, bevelEnabled: false }), color, { at: [x, y, -0.01], rot: [0.14 * Math.sin(i * 2.1), 0.2 * Math.sin(i * 1.3), 0] });
  });
  return kit;
}
function post() {
  return new Kit().add(rod(0.07, 0.1, 3, 8), '#6b4a34', { at: [0, 1.4, 0], top: '#a57850' }).add(ball(10, 8), '#ffc23c', { at: [0, 2.98, 0], scale: 0.13, finish: 'gloss' });
}

// ---------------------------------------------------------------- The hot spring

// Pale rims, one above the other, that the hot water has built, with a deep blue basin in the middle. The water itself is in skyride.js.
function hotspring() {
  const rand = random(91), kit = new Kit();
  const chalk = (p, n, c) => c.multiplyScalar(0.84 + noise(p.x * 1.5 + 30, p.y * 6, p.z * 1.5 + 30) * 0.28);
  kit.add(pillar([[3.9, -0.6], [3.7, 0.1], [3.3, 0.16], [3, 0.12]], 3, 0.24), '#e0b888', { finish: 'stone', paint: chalk });
  kit.add(pillar([[3.1, -0.2], [2.95, 0.22], [2.6, 0.3], [2.3, 0.22], [2.1, -0.1]], 5, 0.12), '#f2e4cc', { finish: 'stone', paint: chalk });
  kit.add(new THREE.CircleGeometry(2.35, 36).rotateX(-Math.PI / 2), '#2f9ab8', { at: [0, 0.12, 0], finish: 'gloss' });
  for (let i = 0; i < 9; i++) {
    const a = i * 0.7 + 0.2, r = 3.5 + rand() * 0.5;
    if (i % 3) kit.add(boulder(i, 1, 0.4), '#6a5a54', { at: round(r + 0.4, a, 0), rot: [0, i, 0], scale: [0.4 + rand() * 0.3, 0.3, 0.4], finish: 'stone', top: '#f2e4cc' });
    // Little basins along the edge
    else kit.add(rod(0.55, 0.62, 0.2, 18), '#f2e4cc', { at: round(r, a, 0.06), finish: 'stone' }).add(new THREE.CircleGeometry(0.45, 20).rotateX(-Math.PI / 2), '#6ad0d8', { at: round(r, a, 0.17), finish: 'gloss' });
  }
  return kit;
}

export const MIRE = { mangrove, stump, reeds, bog, lilypads, glowlily, rootpillar, hangroot, spire, clay, pennants, post, hotspring };
