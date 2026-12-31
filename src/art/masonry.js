// Models of the castle town: the wall and its gates, the castle, the houses and the banners. Where they stand is in town.js.
// Like props.js, each builder returns a Kit.
import * as THREE from 'three';
import { beam, porthole, round } from './dwellings.js';
import { Kit, ball, boulder, box, cone, lathe, limb, plume, ring, rod } from './kit.js';
import { mix, noise, random } from './noise.js';
import { KEEP, MIRROR, PLINTH, WALL } from './shape.js';

const STONE = '#a89f8f', STONE_LIGHT = '#d2c8b4', DARK = '#7d766c', TIMBER = '#5b3f2b', TIMBER_LIGHT = '#8a6444', GOLD = '#e8b440';
const ROOF = ['#33568f', '#6f9ad0'], WARM = '#ffc46a';
const MOSS = new THREE.Color('#7d9a45');
const flag = plume(0.25);

const weathered = (p, n, c) => {
  c.multiplyScalar(0.86 + noise(p.x * 0.7 + 40, p.y * 0.9 + 40, p.z * 0.7 + 40) * 0.28);
  if (p.y < 1.1 && noise(p.x * 1.1 + 70, p.y + 20, p.z * 1.1 + 70) > 0.62) c.lerp(MOSS, 0.45);
};
const stone = { finish: 'stone', paint: weathered };

/** A few stones that stand out of a flat wall. face(u, v): the place on it, turn: which way it looks. */
function studs(kit, rand, count, wide, low, high, face, turn) {
  const placed = [];
  for (let i = 0; i < count; i++) {
    const v = low + Math.floor(rand() * ((high - low) / 0.44)) * 0.44 + 0.22;
    const size = 0.5 + rand() * 0.45, u = (rand() - 0.5) * (wide - size), color = rand() > 0.5 ? STONE_LIGHT : '#928a7d';
    // Two in the same spot would flicker.
    if (placed.some((p) => p.v === v && Math.abs(p.u - u) < (p.size + size) / 2 + 0.03)) continue;
    placed.push({ u, v, size });
    kit.add(box(), color, { at: face(u, v), rot: [0, turn, 0], scale: [size, 0.38, 0.07], ...stone }); // flat, because the shadows of deeper ones look like rows of dots
  }
}

/** A row of battlements along x. */
function merlons(kit, from, to, y, z, turn = 0) {
  const count = Math.max(1, Math.round((to - from) / 1.3)), step = (to - from) / count;
  for (let i = 0; i < count; i++) {
    const at = from + step * (i + 0.5);
    kit.add(box(), STONE_LIGHT, { at: turn ? [z, y + 0.55, at] : [at, y + 0.55, z], rot: [0, turn, 0], scale: [step * 0.58, 1.1, 0.42], ...stone });
  }
}

/** A round tower with a pointed roof, from below the ground up to a height. */
function turret(kit, x, z, r, tall, { from = 0, roof = r * 2, color = ROOF, windows = [] } = {}) {
  kit.add(lathe([[r * 1.12, from - 1], [r * 1.06, from + 0.8], [r, from + 1.6], [r * 0.97, tall - 1.2], [r * 1.18, tall - 0.5], [r * 1.18, tall]], 20), STONE, { at: [x, 0, z], top: STONE_LIGHT, ...stone });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    kit.add(box(), STONE_LIGHT, { at: [x + Math.cos(a) * r * 1.06, tall + 0.3, z + Math.sin(a) * r * 1.06], rot: [0, -a, 0], scale: [0.36, 0.7, r * 0.42], ...stone });
  }
  kit.add(cone(r * 1.12, roof, 16), color[0], { at: [x, tall + 0.2 + roof / 2, z], top: color[1], finish: 'stone' });
  kit.add(ring(r * 1.1, 0.08), GOLD, { at: [x, tall + 0.24, z], rot: [Math.PI / 2, 0, 0], finish: 'metal' });
  const tip = tall + roof;
  kit.add(rod(0.04, 0.05, 1.5, 6), TIMBER, { at: [x, tip + 0.6, z] }).add(ball(8, 6), GOLD, { at: [x, tip + 1.38, z], scale: 0.12, finish: 'metal' });
  kit.add(flag, '#c4383c', { at: [x + 0.04, tip + 1.15, z], rot: [0, 0, 1.45], scale: [0.6, 1.15, 0.5], top: '#f0793c', finish: 'cloth' });
  for (const [a, y] of windows) porthole(kit, [x + Math.cos(a) * r, y, z + Math.sin(a) * r], Math.PI * 1.5 - a, 0.32);
}

function castlewall({ w, seed }) {
  const rand = random(seed * 7 + Math.round(w * 10));
  const { deep, top } = WALL;
  const kit = new Kit().add(new THREE.BoxGeometry(1, 1, 1, 6, 5, 1), STONE, { at: [0, top / 2 - 0.5, 0], scale: [w, top + 1, deep], top: STONE_LIGHT, ...stone });
  kit.add(box(), DARK, { at: [0, 0.1, 0], scale: [w + 0.24, 1, deep + 0.35], ...stone }); // wider than the wall, so that their ends do not flicker beside a gate
  kit.add(box(), STONE_LIGHT, { at: [0, top - 0.12, 0], scale: [w + 0.12, 0.22, deep + 0.2], ...stone });
  for (const s of [-1, 1]) studs(kit, rand, 26, w - 0.6, 0.6, top - 0.3, (u, v) => [u, v, s * (deep / 2 + 0.02)], 0);
  merlons(kit, -w / 2, w / 2, top - 0.05, deep / 2 - 0.2);
  return kit;
}

// The steps climb towards -X.
function wallstairs() {
  const kit = new Kit(), { top, step, tread, wide } = WALL;
  const steps = Math.ceil(top / step);
  for (let s = 0; s < steps; s++) {
    const up = ((s + 1) * top) / steps, x = -(s - (steps - 1) / 2) * tread;
    kit.add(box(), s % 2 ? STONE : '#b8ae9c', { at: [x, up / 2 - 0.2, 0], scale: [tread + 0.02, up + 0.4, wide], top: STONE_LIGHT, ...stone });
  }
  return kit;
}

const GATE_COLORS = [['#c8873a', '#f0c070'], ['#b0532f', '#f09a62'], ['#8f3a34', '#e07a4c'], ['#4f7f3f', '#a0c060'], ['#2f6f5a', '#74b890'], ['#5a5a34', '#a8a860'], ['#3f6fa8', '#a8d4f0']]; // in the order of SLICES

// A gate between two towers. The outside is +Z. seed: which biome it leads to.
function gatehouse({ seed }) {
  const { gate, deep, top, arch, tower } = WALL, rand = random(seed + 70);
  const kit = new Kit(), color = GATE_COLORS[seed];
  for (const s of [-1, 1]) turret(kit, s * (gate + tower + 0.2), 2.4, tower, 8, { roof: 3.8, color, windows: [[Math.PI / 2, 5.4], [-Math.PI / 2 - s * 0.6, 6.4]] });
  kit.add(box(), STONE, { at: [0, (top + arch) / 2 + 0.1, 0], scale: [gate * 2 + 1, top - arch, deep + 0.08], top: STONE_LIGHT, ...stone });
  // Round corners below, and the ends of a gate that is pulled up
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) kit.add(box(), STONE_LIGHT, { at: [s * (gate - 0.12 - i * 0.34), arch - 0.62 + i * 0.3, 0], rot: [0, 0, s * (0.3 + i * 0.45)], scale: [0.42, 0.95, deep - 0.1], ...stone });
  for (let i = -5; i <= 5; i++) kit.add(cone(0.09, 0.4, 5), '#5a5f6a', { at: [i * 0.42, arch - 0.12, 0.2], rot: [Math.PI, 0, 0], finish: 'metal' });
  merlons(kit, -gate, gate, top, deep / 2 - 0.2);
  // A shield and two banners in the colour of the land outside
  for (const s of [-1, 1]) {
    kit.add(ball(16, 10), color[0], { at: [0, top - 0.15, s * (deep / 2 + 0.08)], scale: [0.5, 0.6, 0.12], top: color[1] }).add(ring(0.5, 0.06), GOLD, { at: [0, top - 0.15, s * (deep / 2 + 0.1)], scale: [1, 1.2, 1], finish: 'metal' });
    for (const x of [-2.1, 2.1]) kit.add(flag, color[0], { at: [x, top + 0.1, s * (deep / 2 + 0.12)], scale: [0.85, 1.5 + rand() * 0.2, 0.25], top: color[1], finish: 'cloth' });
    kit.add(rod(0.05, 0.05, 0.5, 6), TIMBER, { at: [s * (gate - 0.25), 2.6, -1.25], rot: [0.9, 0, 0] }).add(ball(10, 8), '#ffb84a', { at: [s * (gate - 0.25), 2.75, -1.5], scale: [0.16, 0.22, 0.16], finish: 'glow' });
  }
  return kit;
}

// The front with the open arch is +Z.
function castle() {
  const { w, d, thick, arch, bottom, top, tower, back, dais } = KEEP;
  const rand = random(404);
  const kit = new Kit();
  const slab = (x, y, z, sx, sy, sz, color = STONE, light = STONE_LIGHT) => kit.add(new THREE.BoxGeometry(1, 1, 1, 5, 4, 5), color, { at: [x, y, z], scale: [sx, sy, sz], top: light, ...stone });
  // The hall
  slab(0, top / 2 - 0.5, -(d - thick) / 2, w, top + 1, thick);
  for (const s of [-1, 1]) {
    slab((s * (w - thick)) / 2, top / 2 - 0.5, 0, thick, top + 1, d);
    const front = w / 2 - arch;
    slab(s * (arch + front / 2), top / 2 - 0.5, (d - thick) / 2, front, top + 1, thick);
    studs(kit, rand, 26, front - 1.4, 0.4, top - 0.4, (u, v) => [s * (arch + front / 2) + u, v, d / 2 + 0.02], 0);
    studs(kit, rand, 30, d - 3, 0.4, top - 0.4, (u, v) => [s * (w / 2 + 0.02), v, u], Math.PI / 2);
    // Rounds off the arch
    for (let i = 0; i < 4; i++) kit.add(box(), STONE_LIGHT, { at: [s * (arch - 0.08 - i * 0.36 - i * i * 0.05), bottom - 1.2 + i * 0.52 - i * i * 0.05, (d - thick) / 2], rot: [0, 0, s * (0.2 + i * 0.38)], scale: [0.5, 1.05, thick + 0.12], ...stone });
    // Tall windows with coloured glass, seen from both sides
    for (const [z, glass] of [[-2.6, '#ffb84a'], [0.4, '#6fc4f0'], [3.2, '#f07a9a']]) {
      kit.add(ball(14, 10), glass, { at: [(s * (w - thick)) / 2, 3.1, z], scale: [thick / 2 + 0.06, 1.25, 0.5], finish: 'glow' });
      for (const o of [-1, 1]) kit.add(ring(0.55, 0.09), STONE_LIGHT, { at: [(s * (w - thick)) / 2 + o * (thick / 2 + 0.02), 3.1, z], rot: [0, Math.PI / 2, 0], scale: [1, 2.3, 1], finish: 'stone' });
    }
    // Long banners beside the arch
    for (const [x, long] of [[4.4, 3.2], [6, 2.7]]) {
      kit.add(flag, x > 5 ? '#33568f' : '#b8323a', { at: [s * x, 5.6, d / 2 + 0.2], scale: [1.15, long, 0.3], top: x > 5 ? '#6f9ad0' : '#e8623c', finish: 'cloth' });
      kit.add(ball(10, 8), GOLD, { at: [s * x, 5.6 - long * 0.42, d / 2 + 0.14], scale: [0.2, 0.2, 0.05], finish: 'metal' }).add(rod(0.05, 0.05, 1.3, 6), GOLD, { at: [s * x, 5.62, d / 2 + 0.18], rot: [0, 0, Math.PI / 2], finish: 'metal' });
    }
    for (const e of [-1, 1]) turret(kit, (s * w) / 2, (e * d) / 2, tower, 9.4, { roof: 4.6, windows: [[e > 0 ? Math.PI / 2 : s > 0 ? 0 : Math.PI, 5.2], [e > 0 ? Math.PI / 2 : s > 0 ? 0 : Math.PI, 7.6]] });
  }
  slab(0, (bottom + top) / 2, 0, w, top - bottom, d);
  merlons(kit, -w / 2 + tower, w / 2 - tower, top - 0.1, d / 2 - 0.2);
  for (const s of [-1, 1]) merlons(kit, -d / 2 + tower, d / 2 - tower, top - 0.1, s * (w / 2 - 0.2), Math.PI / 2);
  // The great tower behind
  const bz = -(d - back.d) / 2;
  slab(0, (top + back.top) / 2, bz, back.w, back.top - top, back.d);
  for (const s of [-1, 1]) studs(kit, rand, 16, back.w - 0.6, top + 0.3, back.top - 0.6, (u, v) => [u, v, bz + s * (back.d / 2 + 0.02)], 0);
  for (const s of [-1, 1]) merlons(kit, -back.w / 2, back.w / 2, back.top - 0.05, bz + s * (back.d / 2 - 0.1));
  for (const x of [-1.7, 1.7]) porthole(kit, [x, 9, bz + back.d / 2 + 0.03], Math.PI, 0.6);
  kit.add(ball(20, 12), '#fbf4e2', { at: [0, 11.2, bz + back.d / 2 + 0.02], scale: [1, 1, 0.12] }).add(ring(1, 0.12), GOLD, { at: [0, 11.2, bz + back.d / 2 + 0.06], finish: 'metal' });
  kit.add(box(), '#3a2f2a', { at: [0, 11.5, bz + back.d / 2 + 0.17], scale: [0.09, 0.65, 0.04] }).add(box(), '#3a2f2a', { at: [0.2, 11.2, bz + back.d / 2 + 0.17], scale: [0.45, 0.09, 0.04] });
  kit.add(cone(3.4, 5.4, 4), ROOF[0], { at: [0, back.top + 2.7, bz], rot: [0, Math.PI / 4, 0], scale: [1.35, 1, 1], order: 'YXZ', top: ROOF[1], finish: 'stone' });
  for (const s of [-1, 1]) turret(kit, s * (back.w / 2), bz + back.d / 2, 0.85, 14.2, { from: top + 1, roof: 2.8 });
  kit.add(rod(0.07, 0.09, 3, 7), TIMBER, { at: [0, back.top + 6.4, bz] }).add(flag, '#b8323a', { at: [0.06, back.top + 7.6, bz], rot: [0, 0, 1.45], scale: [1.3, 2.6, 0.8], top: '#f2c14e', finish: 'cloth' });
  // Inside: a carpet, the throne on its steps, candles, shields, and beams below the roof
  kit.add(box(), '#8d8474', { at: [0, 0, 0], scale: [w - thick, 0.05, d - thick], top: '#aca28c' });
  const wall = -d / 2 + thick;
  dais.forEach(([sx, sz, up], i) => kit.add(box(), i ? '#c2b69c' : STONE, { at: [0, up - 0.24, wall + sz / 2], scale: [sx, 0.48, sz], top: STONE_LIGHT, ...stone }));
  kit.add(box(), '#a82f38', { at: [0, 0.03, wall + 3.4 + 4], scale: [2.2, 0.04, 8.4], top: '#c8404a' });
  for (const [sz, up] of [[3.4, 0.28], [2.5, 0.56]]) kit.add(box(), '#c8404a', { at: [0, up + 0.012, wall + sz / 2], scale: [2.2, 0.03, sz] });
  for (const s of [-1, 1]) for (let i = 0; i < 2; i++) kit.add(box(), GOLD, { at: [s * 1.05, 0.055, wall + 3.4 + 4], scale: [0.08, 0.02, 8.4], finish: 'metal' });
  const tz = wall + 0.55;
  kit.add(box(), '#7a2a34', { at: [0, 1, tz], scale: [1.2, 0.9, 0.8], top: '#b8404a' }).add(box(), GOLD, { at: [0, 1.7, tz - 0.32], scale: [1.35, 2.2, 0.16], finish: 'metal' }).add(box(), '#a83a44', { at: [0, 1.75, tz - 0.22], scale: [1, 1.7, 0.1] });
  for (const x of [-0.62, 0.62]) kit.add(rod(0.08, 0.1, 1.5, 8), GOLD, { at: [x, 1.15, tz + 0.3], finish: 'metal' }).add(ball(10, 8), '#d83ab0', { at: [x, 2.95, tz - 0.32], scale: 0.17, finish: 'crystal' }).add(ball(10, 8), GOLD, { at: [x, 1.95, tz + 0.3], scale: 0.13, finish: 'metal' });
  kit.add(cone(0.35, 0.6, 4), GOLD, { at: [0, 3.05, tz - 0.32], finish: 'metal' });
  for (const s of [-1, 1]) for (const z of [-4.2, 0.2, 3.4]) {
    const x = z < 0 ? s * 3.5 : s > 0 ? 6.7 : -4.6; // out of the way of the trophy beside the throne, and of the mirror
    kit.add(rod(0.05, 0.16, 1.7, 7), '#5a5f6a', { at: [x, 0.85, z], finish: 'metal' }).add(rod(0.3, 0.1, 0.14, 10), '#5a5f6a', { at: [x, 1.75, z], finish: 'metal' });
    for (const o of [-0.17, 0, 0.17]) kit.add(rod(0.05, 0.05, 0.3, 6), '#fbf4e2', { at: [x + o, 1.95, z] }).add(cone(0.05, 0.2, 6), '#ffb03c', { at: [x + o, 2.2, z], top: '#ffe89a', finish: 'glow' });
  }
  for (const z of [-3.8, -1.2, 1.4, 4]) beam(kit, [-w / 2 + thick, bottom - 0.18, z], [w / 2 - thick, bottom - 0.18, z], 0.34, TIMBER, { top: TIMBER_LIGHT });
  for (const x of [-3.4, 3.4]) kit.add(ball(14, 10), x < 0 ? '#33568f' : '#4f7f3f', { at: [x, 3.6, wall + 0.06], scale: [0.6, 0.72, 0.12], top: '#d8e4f4' }).add(ring(0.6, 0.07), GOLD, { at: [x, 3.6, wall + 0.08], scale: [1, 1.2, 1], finish: 'metal' });
  return kit;
}

const PLASTER = [['#e8d8b4', '#fbf0d4'], ['#dcc8a8', '#f4e4c4'], ['#e4d0c0', '#f8e8dc'], ['#d4d8c0', '#eef0da']];
const TILES = [['#a8442f', '#e0805a'], ['#3f6a8f', '#7fb0d0'], ['#4f7a4a', '#98bc78'], ['#8a5a8f', '#c89acc']];

// A round town house of plaster and beams on a foot of stone, under a tiled roof. The door is on -Z.
function cottage({ seed }) {
  const rand = random(seed * 31 + 11), kit = new Kit();
  const R = 2.35, WALLS = 2.7, [tile, bright] = TILES[seed];
  kit.add(lathe([[R * 1.1, -0.6], [R * 1.08, 0.75], [R * 1.02, 0.8]], 24), STONE, { top: STONE_LIGHT, ...stone });
  kit.add(lathe([[R, 0.7], [R, WALLS + 0.4]], 24), PLASTER[seed][0], { top: PLASTER[seed][1] });
  for (let i = 0; i < 12; i++) {
    const a = ((i + 0.5) / 12) * Math.PI * 2;
    beam(kit, round(R * 1.01, a, 0.7), round(R * 1.01, a, WALLS + 0.2), 0.17, TIMBER, { top: TIMBER_LIGHT });
    if (i % 3 === seed % 3) beam(kit, round(R * 1.0, a, 1.8), round(R * 1.0, a + 0.52, WALLS), 0.13, TIMBER);
  }
  for (const y of [0.8, 1.8, WALLS]) kit.add(ring(R * 1.01, 0.08), TIMBER, { at: [0, y, 0], rot: [Math.PI / 2, 0, 0] });
  // Rows of tiles
  const PEAK = 2.55, shape = plume(0.06);
  kit.add(cone(R * 1.24, PEAK, 22), tile, { at: [0, WALLS + PEAK / 2 - 0.05, 0], finish: 'stone' });
  for (let row = 0; row < 7; row++) {
    const t = row / 7, r = R * 1.3 * (1 - t), count = Math.round(8 + (1 - t) * 20);
    for (let i = 0; i < count; i++) {
      const a = ((i + (row % 2) * 0.5) / count) * Math.PI * 2;
      kit.add(shape, tile, { at: [Math.cos(a) * r * 0.8, WALLS + PEAK * mix(t, 1, 0.2) + 0.12, Math.sin(a) * r * 0.8], rot: [0.98, -a - Math.PI / 2, 0], order: 'YXZ', scale: [(r * 6.6) / count + 0.06, 0.82 + rand() * 0.08, 0.5], finish: 'cloth', skin: 'wood', top: rand() > 0.3 ? bright : tile });
    }
  }
  kit.add(ball(10, 8), GOLD, { at: [0, WALLS + PEAK + 0.1, 0], scale: 0.17, finish: 'metal' });
  kit.add(limb([[1.15, WALLS + 0.7, 0.8], [1.15, WALLS + 2.5, 0.8]], [0.3, 0.26], 8), DARK, { top: STONE, finish: 'stone' });
  porthole(kit, [0, 1.05, -R * 1.06], 0, 0.92, { door: true, color: tile });
  kit.add(boulder(5, 1, 0.3), '#8a857b', { at: [0, -0.02, -R - 0.7], scale: [0.95, 0.16, 0.55], finish: 'stone' });
  for (const a of [-0.55, -2.6, 0.9, 2.3]) {
    porthole(kit, round(R * 1.02, a, 1.75), Math.PI * 1.5 - a, 0.38);
    // A flower box below
    const [x, , z] = round(R * 1.14, a);
    kit.add(box(), TIMBER_LIGHT, { at: [x, 1.22, z], rot: [0, Math.PI / 2 - a, 0], scale: [0.9, 0.2, 0.26] });
    for (let i = -2; i <= 2; i++) kit.add(ball(8, 6), ['#e8485a', '#ffd23c', '#f49ac0'][(i + 2) % 3], { at: [x - Math.sin(a) * i * 0.18, 1.4, z + Math.cos(a) * i * 0.18], scale: 0.1 });
  }
  // The sign of the house beside its door
  kit.add(rod(0.03, 0.03, 0.8, 5), TIMBER, { at: [1.2, 2.45, -R - 0.15], rot: [Math.PI / 2, 0, 0] }).add(box(), ['#7a4a2c', '#33568f', '#8f3a34', '#4f7f3f'][seed], { at: [1.2, 2.12, -R - 0.35], scale: [0.06, 0.5, 0.5] });
  return kit.add(ball(10, 8), GOLD, { at: [1.2, 2.12, -R - 0.35], scale: [0.06, 0.16, 0.16], finish: 'metal' });
}

const banner = ({ seed }) => new Kit()
  .add(rod(0.06, 0.09, 4.6, 8), TIMBER, { at: [0, 2.2, 0], top: TIMBER_LIGHT })
  .add(ball(10, 8), GOLD, { at: [0, 4.6, 0], scale: 0.14, finish: 'metal' })
  .add(rod(0.04, 0.04, 1.2, 6), GOLD, { at: [0, 4.2, 0.12], rot: [0, 0, Math.PI / 2], finish: 'metal' })
  .add(flag, seed ? '#33568f' : '#b8323a', { at: [0, 4.2, 0.14], scale: [1.05, 2.5, 0.25], top: seed ? '#6f9ad0' : '#e8623c', finish: 'cloth' })
  .add(ball(10, 8), GOLD, { at: [0, 3.2, 0.14], scale: [0.2, 0.2, 0.05], finish: 'metal' });

// The magic mirror: a round step to stand on, and a tall golden frame behind it with a gem for every colour there is.
function mirror() {
  const { r, up, glass } = MIRROR, kit = new Kit();
  kit.add(rod(r, r * 1.06, up + 0.1, 32), '#5a4a8a', { at: [0, up / 2 - 0.05, 0], top: '#8a78c8' }).add(ring(r * 0.98, 0.045), GOLD, { at: [0, up, 0], rot: [Math.PI / 2, 0, 0], finish: 'metal' });
  kit.add(ring(r * 0.62, 0.02), '#ffe08a', { at: [0, up + 0.004, 0], rot: [Math.PI / 2, 0, 0], finish: 'glow' });
  const y = 1.72, wide = 0.85, tall = 1.35;
  kit.add(ball(32, 20), '#6fb8f0', { at: [0, y, glass], scale: [wide, tall, 0.05], top: '#d8f4ff', finish: 'gloss' });
  kit.add(limb([[-0.5, y - 0.35, glass - 0.055], [0.1, y + 0.45, glass - 0.065]], [0.02, 0.035], 6), '#f4fcff', { finish: 'glow' }).add(limb([[-0.2, y - 0.5, glass - 0.055], [0.3, y + 0.2, glass - 0.06]], [0.012, 0.022], 6), '#f4fcff', { finish: 'glow' });
  kit.add(ring(1, 0.09), GOLD, { at: [0, y, glass], scale: [wide, tall, 1.1], finish: 'metal' }).add(ring(1.1, 0.035), '#f6d47a', { at: [0, y, glass], scale: [wide, tall, 1.6], finish: 'metal' });
  const gems = ['#e23b3b', '#f0872a', '#f2c832', '#4fae48', '#2fb5a8', '#3a7be0', '#7a4fd0', '#ec6fae'];
  gems.forEach((gem, i) => { const a = ((i + 0.5) / gems.length) * Math.PI * 2; kit.add(ball(10, 8), gem, { at: [Math.sin(a) * wide * 1.03, y + Math.cos(a) * tall * 1.03, glass - 0.1], scale: 0.085, finish: 'crystal' }); });
  kit.add(new THREE.OctahedronGeometry(1), '#ffd76b', { at: [0, y + tall + 0.3, glass], scale: [0.17, 0.26, 0.1], finish: 'crystal' });
  for (const s of [-1, 1]) kit.add(limb([[s * 0.7, y - 0.9, glass], [s * 0.85, 0.5, glass + 0.03], [s * 0.95, 0.05, glass - 0.12], [s * 0.7, 0.08, glass - 0.3]], [0.06, 0.08, 0.08, 0.05], 8), GOLD, { finish: 'metal' });
  return kit;
}

// For a trophy, with a ribbon in the colour of its hero. The last four are for all quests, the adventure, the bosses and for buying everything.
function plinth({ seed }) {
  const { r, up } = PLINTH, kit = new Kit(), color = ['#f0693c', '#b06cff', '#d3cf45', '#3fc4b6', '#e23b5a', '#3f6fd8', '#8a2438', '#4fae48'][seed];
  kit.add(rod(r, r * 1.12, 0.16, 24), STONE, { at: [0, 0.08, 0], top: STONE_LIGHT, ...stone }).add(rod(r * 0.78, r * 0.86, up - 0.2, 24), '#e8e0d0', { at: [0, up / 2, 0], top: '#fbf4e6', ...stone }).add(rod(r, r * 0.86, 0.12, 24), STONE_LIGHT, { at: [0, up - 0.06, 0], top: '#fbf4e6', ...stone });
  kit.add(rod(r * 0.84, r * 0.86, 0.16, 24), color, { at: [0, up * 0.62, 0], finish: 'cloth' });
  for (const y of [0.16, up - 0.13]) kit.add(ring(r * 0.88, 0.025), GOLD, { at: [0, y, 0], rot: [Math.PI / 2, 0, 0], finish: 'metal' });
  return kit;
}

export const MASONRY = { plinth, mirror, castlewall, wallstairs, gatehouse, castle, cottage, banner };
