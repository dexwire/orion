// A home for every kind of creature, each built from what its people like. Goblins, kobolds, gnomes, dwarves, owls and people have theirs in dwellings.js, goldmine.js, owlery.js and masonry.js.
// All of them have their door on -Z. How much room each takes is in world/homes.js. look: 'snow' puts snow on everything that faces up.
import * as THREE from 'three';
import { Kit, ball, boulder, box, cone, crown, lathe, limb, plume, ring, rod } from './kit.js';
import { beam, porthole, round } from './dwellings.js';
import { noise, random } from './noise.js';

const TIMBER = '#5b3f2b', TIMBER_LIGHT = '#8a6444', IRON = '#5a5f6a', BONE = '#efe3c8', GOLD = '#e8b440', WARM = '#ffc46a', DARK = '#1d1620', TURN = Math.PI * 2, SNOW = new THREE.Color('#f4f8ff');
const leaf = plume(0.15), flat = plume(0.04), dome = (w = 26, h = 11, part = 0.5) => new THREE.SphereGeometry(1, w, h, 0, TURN, 0, Math.PI * part);
const ring8 = (n, f, from = 0) => { for (let i = 0; i < n; i++) f(from + (i / n) * TURN, i); };
/** Uneven, as if made by hand. much: how far it strays, speck: how much the colour does. */
const rough = (seed, much = 0.12, speck = 0.3) => (p, n, c) => { const l = 1 + (noise(p.x * 1.5 + 20, p.y * 1.5 + 20, p.z * 1.5 + 20 + seed * 9) - 0.5) * much * 2; p.x *= l; p.z *= l; c.multiplyScalar(1 - speck / 2 + noise(p.x * 3 + 40, p.y * 3 + 40, p.z * 3 + 9) * speck); };
/** A dark way in with a frame around it. */
function opening(kit, z, w, h, frame = TIMBER, y = 0, light = '#ff9a3c') {
  kit.add(ball(18, 12), DARK, { at: [0, y + h * 0.45, z], scale: [w, h * 0.56, 0.16] }).add(ball(12, 8), light, { at: [0, y + h * 0.3, z - 0.1], scale: [w * 0.42, h * 0.24, 0.06], finish: 'glow' });
  kit.add(limb([[-w, y - 0.25, z - 0.1], [-w * 1.02, y + h * 0.5, z - 0.1], [-w * 0.6, y + h * 0.92, z - 0.1], [0, y + h * 1.03, z - 0.1], [w * 0.6, y + h * 0.92, z - 0.1], [w * 1.02, y + h * 0.5, z - 0.1], [w, y - 0.25, z - 0.1]], [0.14, 0.12, 0.11, 0.12, 0.11, 0.12, 0.14], 8), frame);
}
const window_ = (kit, r, a, y, size = 0.3, glass = WARM) => porthole(kit, round(r, a, y), Math.PI * 1.5 - a, size, { glass });
/** Rows of something laid over a round roof, from the eaves up. at(t): [radius, height] for t from 0 to 1. */
function shingles(kit, rows, at, colors, { size = [0.5, 0.8], rand, lean = 0.7, shape = flat, finish = 'cloth' }) {
  for (let j = 0; j < rows; j++) { const [r, y] = at((j + 0.9) / rows), n = Math.max(5, Math.round((r * TURN) / (size[0] * 0.72))); for (let i = 0; i < n; i++) { const a = ((i + (j % 2) * 0.5) / n) * TURN; kit.add(shape, colors[Math.floor(rand() * colors.length)], { at: round(r, a, y), rot: [lean, -a - Math.PI / 2, (rand() - 0.5) * 0.1], order: 'YXZ', scale: [size[0], size[1] * (0.9 + rand() * 0.2), 0.5], finish }); } }
}
const stones = (kit, n, r, color, size, seed = 0) => ring8(n, (a, i) => { if (Math.abs(Math.sin(a) + 1) > 0.12) kit.add(boulder(i + seed, 0, 0.4), color, { at: round(r, a, 0.02), rot: [i, i * 2, 0], scale: [size * (0.8 + (i % 3) * 0.2), size * 0.8, size], finish: 'stone' }); }, 0.1);
const rope = (kit, a, b, color = '#c9b48a', sag = 0.25) => kit.add(limb([a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - sag, (a[2] + b[2]) / 2], b], [0.025, 0.025, 0.025], 5), color);
const skull = (kit, at, s, horns) => { const [x, y, z] = at; kit.add(ball(14, 10), BONE, { at, scale: [0.3 * s, 0.28 * s, 0.3 * s] }).add(ball(12, 8), BONE, { at: [x, y - 0.2 * s, z - 0.2 * s], scale: [0.18 * s, 0.17 * s, 0.28 * s] }); for (const q of [-1, 1]) { kit.add(ball(8, 6), DARK, { at: [x + q * 0.13 * s, y + 0.02 * s, z - 0.25 * s], scale: 0.08 * s }); if (horns) kit.add(limb([[x + q * 0.22 * s, y + 0.15 * s, z], [x + q * 0.6 * s, y + 0.3 * s, z], [x + q * 0.72 * s, y + 0.75 * s, z - 0.05]], [0.1 * s, 0.07 * s, 0.01], 8), '#d8c6a0'); } };
const post = (kit, x, z, h, size = 0.13, color = TIMBER) => kit.add(rod(size * 0.85, size, h + 0.9, 8), color, { at: [x, (h - 0.9) / 2, z], top: TIMBER_LIGHT });

const HOMES = {
  // A slender house of pale wood, closed by leaves like a bud
  elf(kit, seed, rand) {
    const [low, high] = [['#3f7a4a', '#a8d878'], ['#2f7a7a', '#9ae0c8'], ['#8a6a2a', '#f0d07a']][seed];
    kit.add(lathe([[1.5, -1], [1.45, 0], [1.3, 0.8], [1.42, 1.9], [1.5, 2.6], [0.9, 3.2]], 28), '#d8cdb4', { top: '#f6f0dc', paint: (p, n, c) => c.multiplyScalar(0.9 + 0.12 * Math.sin(Math.atan2(p.z, p.x) * 14)) });
    for (let k = 0; k < 3; k++) ring8(9 - k * 2, (a) => { const r = 1.85 - k * 0.5, y = 2.3 + k * 0.75; kit.add(leaf, low, { at: round(r * 0.28, a, y + 1.45), rot: [1.02 - k * 0.16, -a - Math.PI / 2, 0], order: 'YXZ', scale: [1.35 - k * 0.28, 2.15 - k * 0.1, 0.9], top: high, finish: 'cloth' }); }, k * 0.4);
    kit.add(limb([[0, 3.6, 0], [0.05, 4.9, 0], [0.3, 5.5, 0], [0.55, 5.4, 0]], [0.28, 0.1, 0.05, 0.02], 9), '#efe6cc').add(ball(12, 8), '#d8ffb0', { at: [0.58, 5.18, 0], scale: [0.13, 0.17, 0.13], finish: 'glow' });
    porthole(kit, [0, 1, -1.35], 0, 0.72, { door: true, color: low, glass: '#d8ffb0' }); for (const a of [0.15, 1.5, 2.9]) window_(kit, 1.42, a, 1.7, 0.3, '#d8ffb0');
    for (const s of [-1, 1]) kit.add(limb([[s * 1.1, -0.3, -1.2], [s * 1.25, 1.2, -1.35], [s * 0.7, 2.15, -1.55], [s * 0.1, 2.35, -1.6]], [0.1, 0.08, 0.06, 0.02], 8), '#8a9a5a');
  },
  // Put together from parts that other people are still looking for: odd planks, patches of tin, a wheel, a pipe, and a funnel for a roof
  gremlin(kit, seed, rand) {
    const [tin, glow, rust] = [['#6f8f86', '#b8ff5a', '#a8582c'], ['#9a7a4a', '#7af0ff', '#8a3f2a'], ['#6a6f8a', '#ffc23c', '#b0703a']][seed], metal = { finish: 'metal' };
    kit.add(rod(1.72, 1.86, 3.3, 18), DARK, { at: [0, 0.85, 0] });
    ring8(22, (a, i) => { const h = 2.1 + rand() * 0.5; kit.add(box(), ['#6a4a30', '#8a6444', '#5a4636', '#7f6a50'][Math.floor(rand() * 4)], { at: round(1.9, a, h / 2 - 0.5), rot: [0.05, -a - Math.PI / 2, (rand() - 0.5) * 0.1], order: 'YXZ', scale: [0.5 + rand() * 0.1, h + 1, 0.13], skin: 'wood' }); });
    const patch = (a, y, w, h, c, lean) => { const at = (u, v, r = 2.06) => { const b = a + (u * Math.cos(lean) - v * Math.sin(lean)) / 2.06; return round(r, b, y + u * Math.sin(lean) + v * Math.cos(lean)); }; kit.add(box(), c, { at: at(0, 0, 2), rot: [0, -a - Math.PI / 2, -lean], order: 'YXZ', scale: [w, h, 0.07], ...metal }); for (const u of [-1, 1]) for (const v of [-1, 1]) kit.add(ball(6, 4), '#e0d0b8', { at: at(u * w * 0.4, v * h * 0.4), scale: 0.05, ...metal }); };
    patch(-0.55, 0.75, 0.85, 0.7, tin, 0.15); patch(-2.5, 1.5, 0.75, 0.85, rust, -0.2); patch(0.75, 1.3, 0.9, 0.75, tin, -0.12); patch(2.2, 0.8, 0.9, 0.9, rust, 0.1); patch(3.2, 1.6, 0.7, 0.6, tin, 0.3);
    kit.add(lathe([[2.5, 2.2], [2.42, 2.34], [1.75, 2.78], [1.05, 3.3], [0.5, 3.75], [0.36, 4.35]], 9), tin, { ...metal, top: '#c8d0c4', paint: (p, n, c) => { const k = Math.max(0, p.y - 2.5); p.x += k * k * 0.16; if (noise(p.x * 1.7 + 20, p.y * 1.7 + 20, p.z * 1.7 + 20) > 0.56) c.lerp(new THREE.Color(rust), 0.7); } });
    kit.add(ring(0.38, 0.08), rust, { at: [0.55, 4.3, 0], rot: [Math.PI / 2, 0.25, 0], ...metal });
    // Two vanes that look like ears
    for (const s of [-1, 1]) { const g = new THREE.ExtrudeGeometry(new THREE.Shape([[0, 0], [0.55, -0.12], [0.8, 0.08], [1.05, 0.12], [1.3, 0.95], [0.65, 0.72], [0, 0.5]].map(([x, y]) => new THREE.Vector2(x, y))), { depth: 0.06, bevelEnabled: false }); if (s < 0) { g.rotateY(Math.PI); g.translate(0, 0, 0.06); } kit.add(g, rust, { at: [s * 1.05 + 0.1, 2.95, -0.75], rot: [0, s * 0.25, 0], top: '#d8a070', ...metal }); }
    // A pipe with a bend too many
    kit.add(limb([[1.7, 0.5, 0.9], [2.35, 0.6, 1.2], [2.4, 2, 1.25], [1.85, 2.5, 1], [2, 3.4, 1.05], [2.5, 3.7, 1.25]], [0.17, 0.17, 0.17, 0.17, 0.17, 0.22], 10), IRON, metal); for (const [x, y, z] of [[2.38, 1.1, 1.22], [2.39, 1.8, 1.25], [1.95, 3.1, 1.03]]) kit.add(ring(0.19, 0.05), '#d8a04a', { at: [x, y, z], rot: [Math.PI / 2, 0, 0], ...metal }); for (const [x, y, s] of [[2.65, 4, 0.16], [2.75, 4.35, 0.24]]) kit.add(ball(10, 7), glow, { at: [x, y, 1.3], scale: s, finish: 'glow' });
    // Somebody's cart wheel, and a cog that turned something once
    const cog = (a, y, r, n, c) => { const [x, , z] = round(2.12, a), t = -a - Math.PI / 2; kit.add(new THREE.TorusGeometry(r * 0.78, r * 0.17, 8, 24), c, { at: [x, y, z], rot: [0, t, 0], ...metal }).add(ball(10, 6), '#3a3430', { at: [x, y, z], scale: r * 0.22, ...metal }); for (let i = 0; i < n; i++) { const q = (i / n) * TURN, u = Math.cos(q) * r, v = Math.sin(q) * r; kit.add(box(), c, { at: [x + u * Math.cos(t), y + v, z - u * Math.sin(t)], rot: [0, t, q], order: 'YXZ', scale: [r * 0.32, r * 0.24, 0.12], ...metal }); if (i < 3) kit.add(box(), c, { at: [x, y, z], rot: [0, t, (i / 3) * Math.PI], order: 'YXZ', scale: [r * 1.5, r * 0.12, 0.08], ...metal }); } };
    cog(-0.95, 1.62, 0.46, 10, '#d8a04a'); cog(-2.72, 0.45, 0.62, 12, rust); cog(0.1, 0.5, 0.7, 12, '#b8863a');
    porthole(kit, [0, 0.82, -2.02], 0, 0.72, { door: true, color: tin, glass: glow }); window_(kit, 2.02, -2.2, 2.02, 0.26, glow); window_(kit, 2.02, 1.5, 1.6, 0.3, glow); window_(kit, 2.02, 2.9, 0.9, 0.22, glow);
    for (const s of [-1, 1]) kit.add(limb([[s * 1, -0.3, -2.3], [s * 1.15, 1.2, -2.5], [s * 0.85, 1.85, -2.75]], [0.06, 0.05, 0.03], 6), IRON, metal).add(ball(10, 8), glow, { at: [s * 0.85, 1.65, -2.78], scale: [0.14, 0.18, 0.14], finish: 'glow' });
  },
  // A tent of hides over crossed poles, with a skull over the way in
  orc(kit, seed, rand) {
    const red = ['#a82f24', '#c8782a', '#4a3a5a'][seed];
    kit.add(lathe([[2.5, -0.7], [2.35, 0.1], [1.75, 1.25], [1.05, 2.5], [0.34, 3.9]], 9), '#8a6442', { finish: 'matte', skin: 'leather', top: '#b88a5c', paint: rough(seed, 0.07, 0.35) });
    ring8(9, (a, i) => { beam(kit, round(2.5, a, -0.4), round(-0.55, a + 0.15, 4.9 + (i % 3) * 0.3), 0.1, TIMBER, { top: TIMBER_LIGHT }); if (i % 2) kit.add(box(), ['#6a4a34', '#a07a50', '#70563c'][i % 3], { at: round(1.72, a + 0.34, 1.35), rot: [-0.52, -a - 0.34 - Math.PI / 2, 0.1], order: 'YXZ', scale: [0.8, 0.9, 0.06], skin: 'leather' }); });
    opening(kit, -2.02, 0.68, 1.8, BONE); skull(kit, [0, 2.35, -1.75], 1.25, true);
    ring8(7, (a, i) => { if (Math.sin(a) > -0.7) kit.add(limb([round(2.4, a, -0.2), round(3, a, 0.7), round(2.9, a, 1.5)], [0.14, 0.11, 0.012], 8), BONE); });
    for (const s of [-1, 1]) { post(kit, s * 1.9, -2.1, 2.6); kit.add(flat, red, { at: [s * 1.9, 2.5, -2.2], scale: [0.7, 1.5, 0.4], finish: 'cloth' }); }
  },
  // Three great stones with a fourth on top. Trolls do not see what else a house needs
  troll(kit, seed) {
    const moss = new THREE.Color('#6f9a3c'), green = (p, n, c) => { if (n.y > 0.45 || noise(p.x + 20, p.y + 20, p.z + 20) > 0.66) c.lerp(moss, 0.75); };
    for (const [x, z, w, h, d] of [[-1.85, 0.1, 0.95, 2.1, 1.9], [1.85, 0.1, 0.95, 2.2, 1.9], [0, 1.75, 2, 2, 0.8]]) kit.add(boulder(seed * 5 + x + 3, 1, 0.45), '#73767a', { at: [x, h * 0.42, z], scale: [w, h, d], finish: 'stone', paint: green });
    kit.add(boulder(seed + 9, 2, 0.4), '#7f8286', { at: [0.1, 3.05, 0.1], rot: [0.05, seed, 0.06], scale: [3.05, 0.85, 2.6], finish: 'stone', paint: green });
    kit.add(box(), DARK, { at: [0, 1.1, 0.7], scale: [2.6, 2.6, 0.3] }).add(ball(12, 8), '#ff8a2a', { at: [0, 0.2, 0.1], scale: [0.45, 0.35, 0.3], top: '#ffe89a', finish: 'glow' });
    for (let i = 0; i < 5; i++) kit.add(flat, '#7a8a4a', { at: [-0.9 + i * 0.45, 2.55, -1.95], scale: [0.55, 1 + (i % 2) * 0.35, 0.5], top: '#4f6a34', finish: 'cloth' });
    stones(kit, 9, 2.8, '#6a6d70', 0.35, seed); kit.add(limb([[2.5, 0.1, -1.6], [2.2, 0.9, -1.75], [2.35, 1.9, -1.7]], [0.13, 0.17, 0.3], 9), TIMBER); // the club by the door
  },
  // One big mushroom with a door, and its children
  mushroom(kit, seed, rand) {
    const [cap, rim] = [['#b83a5a', '#ff9ab0'], ['#4a5ac0', '#a8c4ff'], ['#c87a2a', '#ffd88a']][seed];
    const grow = (x, z, s) => {
      kit.add(lathe([[1.5 * s, -0.5], [1.55 * s, 0.3 * s], [1.25 * s, 1.3 * s], [0.95 * s, 2.3 * s], [1.1 * s, 2.9 * s]], 22), '#e8dcc4', { at: [x, 0, z], top: '#fff8e4', paint: rough(seed, 0.05, 0.16) });
      kit.add(lathe([[0.4 * s, 2.75 * s], [1.6 * s, 2.55 * s], [2.45 * s, 2.3 * s], [2.6 * s, 2.45 * s], [2.35 * s, 3.05 * s], [1.6 * s, 3.8 * s], [0.7 * s, 4.25 * s], [0.001, 4.35 * s]], 30), cap, { at: [x, 0, z], top: rim, finish: 'gloss', skin: 'plain' });
      ring8(Math.round(22 * s), (a) => kit.add(box(), '#f8e8cc', { at: [x + Math.cos(a) * 1.75 * s, 2.47 * s, z + Math.sin(a) * 1.75 * s], rot: [0, -a, 0.12], scale: [1.35 * s, 0.14 * s, 0.03] }));
      for (let i = 0; i < 9; i++) { const a = i * 2.4, r = (0.6 + (i % 3) * 0.62) * s, y = (4.38 - (r / s) ** 2 * 0.25) * s; kit.add(ball(10, 7), '#fff4dc', { at: [x + Math.cos(a) * r, y, z + Math.sin(a) * r], scale: [0.24 * s, 0.1 * s, 0.24 * s] }); }
    };
    grow(0, 0, 1); grow(1.95, -0.75, 0.34); grow(-1.8, 1.1, 0.42); porthole(kit, [0, 0.95, -1.42], 0, 0.72, { door: true, color: '#3f7a78', glass: '#9affd8' }); for (const a of [-0.5, 0.9, 2.3, 3.6]) window_(kit, 1.14, a, 1.75, 0.24, '#9affd8');
    ring8(6, (a) => kit.add(ball(8, 6), '#b8ffe0', { at: round(2.3, a, 2.1), scale: 0.09, finish: 'glow' }), 0.3);
  },
  // A round tower with ears, and a place in the sun on every floor
  cat(kit, seed, rand) {
    const cloth = ['#c84a4a', '#3a8a9a', '#c89a2c'][seed];
    kit.add(lathe([[1.75, -0.8], [1.7, 0.2], [1.6, 2.3], [1.8, 2.5], [1.8, 2.65]], 26), '#dcb684', { top: '#f0d8ac', finish: 'stone', skin: 'plain', paint: rough(seed, 0.03, 0.14) }).add(rod(1.1, 1.3, 1.5, 20), '#e0bc8c', { at: [0, 3.3, 0], top: '#f4dcb4' });
    kit.add(dome(24, 10), cloth, { at: [0, 4, 0], scale: [1.35, 0.8, 1.35], top: '#f6d8a0', finish: 'cloth' }); for (const s of [-1, 1]) kit.add(cone(0.42, 0.95, 5), cloth, { at: [s * 0.75, 4.75, 0], rot: [0, 0, -s * 0.3] }).add(cone(0.24, 0.6, 5), '#ffb8a8', { at: [s * 0.74, 4.68, -0.18], rot: [0, 0, -s * 0.3] });
    for (const [x, y, z, r] of [[1.95, 1.2, -0.9, 0.62], [2.05, 2.2, 0.5, 0.7], [-1.95, 1.75, 0.2, 0.75]]) { kit.add(rod(0.1, 0.1, y + 0.9, 9), '#d8c090', { at: [x, (y - 0.9) / 2, z] }); for (let k = 0; k < 5; k++) kit.add(ring(0.12, 0.03), '#b89a64', { at: [x, 0.2 + k * 0.2, z], rot: [Math.PI / 2, 0, 0] }); kit.add(rod(r, r, 0.1, 18), TIMBER_LIGHT, { at: [x, y, z] }).add(ball(16, 8), cloth, { at: [x, y + 0.12, z], scale: [r * 0.9, 0.15, r * 0.9], top: '#fff0d0', finish: 'cloth' }); }
    porthole(kit, [0, 0.9, -1.63], 0, 0.72, { door: true, color: '#8a4a34' }); for (const a of [0.1, 1.5, 3]) window_(kit, 1.62, a, 1.5, 0.3); for (const s of [-1, 1]) kit.add(ball(12, 8), '#b8f05a', { at: [s * 0.42, 3.4, -1.16], scale: [0.2, 0.25, 0.08], finish: 'glow' }).add(box(), DARK, { at: [s * 0.42, 3.4, -1.24], scale: [0.05, 0.36, 0.04] });
  },
  // A den under slabs of rock and furs, where the whole pack sleeps in one heap
  wolf(kit, seed) {
    for (let i = 0; i < 9; i++) { const a = -0.75 + (i / 8) * (Math.PI + 1.5); kit.add(boulder(seed * 7 + i, 1, 0.42), '#6d6a68', { at: round(1.85, a, 0.6), rot: [i, i, 0], scale: [0.95, 1.35 + (i % 3) * 0.2, 0.9], finish: 'stone' }); }
    for (let i = 0; i < 6; i++) beam(kit, [-2.3 + i * 0.1, 0.2, 1.9 - i * 0.75], [0.15, 3.2, 0.9 - i * 0.42], 0.14, TIMBER), beam(kit, [2.3 - i * 0.1, 0.2, 1.9 - i * 0.75], [-0.15, 3.2, 0.9 - i * 0.42], 0.14, TIMBER);
    beam(kit, [0, 3, 1.5], [0, 3.15, -1.9], 0.2, TIMBER_LIGHT);
    for (const s of [-1, 1]) for (let j = 0; j < 4; j++) for (let i = 0; i < 5; i++) kit.add(leaf, ['#7a6a5c', '#57504c', '#a09080', '#3f3a3a'][(i * 2 + j + seed) % 4], { at: [s * (0.15 + j * 0.52), 3.25 - j * 0.66, 1.5 - i * 0.68], rot: [0, s * Math.PI / 2, 0], scale: [1, 1.15, 1.4], finish: 'cloth', skin: 'fur', paint: (p) => { p.x += s * (3.25 - j * 0.66 - p.y) * 0.72; } });
    opening(kit, -1.45, 0.85, 1.7, '#4a3a30'); skull(kit, [0, 2.85, -2], 0.9, false); for (const s of [-1, 1]) kit.add(limb([[s * 1.6, 0, -1.9], [s * 1.7, 0.5, -2], [s * 1.5, 0.95, -2.05]], [0.07, 0.06, 0.09], 7), BONE);
  },
  // A green knoll with a round door, a red gable and a chimney
  fox(kit, seed, rand) {
    const grass = ['#6f9a3c', '#a8803a', '#7a9a4a'][seed];
    kit.add(lathe([[2.75, -0.8], [2.6, 0.1], [2.2, 1.1], [1.5, 1.95], [0.7, 2.4], [0.001, 2.5]], 28), '#6a5034', { top: grass, skin: 'leaf', paint: rough(seed, 0.1, 0.3) });
    for (let i = 0; i < 40; i++) { const a = i * 2.4, r = 0.4 + Math.sqrt(i / 40) * 2, y = 2.45 * Math.sqrt(Math.max(0, 1 - (r / 2.75) ** 2)); if (Math.sin(a) < -0.6 && r > 1.2) continue; kit.add(cone(0.05, 0.4, 4), grass, { at: round(r, a, y + 0.1), rot: [rand() - 0.5, 0, rand() - 0.5], top: '#d8e07a' }); if (i % 6 === 0) kit.add(ball(7, 5), ['#ffd24a', '#ff8a5a', '#ffffff'][i % 3], { at: round(r, a + 0.1, y + 0.25), scale: 0.08 }); }
    kit.add(lathe([[1.15, -0.5], [1.15, 1.5], [1, 1.9]], 20), '#efe0c0', { at: [0, 0, -1.45], top: '#fff4dc' }); for (const s of [-1, 1]) for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) kit.add(box(), ['#b8482c', '#d8693a', '#a03a26'][(i + j) % 3], { at: [s * (0.22 + j * 0.36), 2.72 - j * 0.34, -2.75 + i * 0.5], rot: [0, 0, -s * 0.76], scale: [0.5, 0.08, 0.5], finish: 'stone', skin: 'shingle' });
    porthole(kit, [0, 0.95, -2.6], 0, 0.78, { door: true, color: '#3a7a5a' }); for (const s of [-1, 1]) porthole(kit, [s * 1.75, 0.95, -1.75], s * -0.75, 0.3);
    kit.add(limb([[1, 1.6, 0.6], [1, 3, 0.6], [1.05, 3.3, 0.6]], [0.24, 0.2, 0.27], 9), '#8a7a70', { finish: 'stone' }); for (let i = 0; i < 4; i++) kit.add(boulder(i, 0, 0.3), '#a89a88', { at: [(i % 2) * 0.3 - 0.15, 0.02, -3 - i * 0.42], scale: [0.36, 0.1, 0.27], finish: 'stone' });
  },
  // A warren: one mound, three doors, two ears
  rabbit(kit, seed) {
    const ear = ['#f0c0c0', '#e0b890', '#d0c0f0'][seed];
    kit.add(lathe([[2.3, -0.8], [2.3, 0.2], [2.05, 1.2], [1.45, 2.1], [0.7, 2.6], [0.001, 2.7]], 26), '#d8c0a0', { top: '#fff0d8', finish: 'stone', skin: 'plain', paint: rough(seed, 0.08, 0.16) });
    for (const s of [-1, 1]) kit.add(limb([[s * 0.5, 2.3, 0.1], [s * 0.72, 3.4, 0.1], [s * 0.9, 4.5, 0.15], [s * 1.05, 5, 0.2]], [0.38, 0.42, 0.3, 0.05], 12), '#d8c0a0', { top: '#fff0d8' }).add(limb([[s * 0.55, 2.7, -0.2], [s * 0.74, 3.5, -0.26], [s * 0.9, 4.35, -0.08]], [0.18, 0.24, 0.06], 9), ear);
    porthole(kit, [0, 0.82, -2.14], 0, 0.7, { door: true, color: '#c8607a' }); for (const s of [-1, 1]) porthole(kit, [s * 1.62, 0.62, -1.4], s * -0.86, 0.48, { door: true, color: '#6a9a5a' }); for (const a of [0.4, 2.7, 1.57]) window_(kit, 1.88, a, 1.5, 0.27);
    rope(kit, [-1.5, 2.2, -1.5], [1.5, 2.2, -1.5], '#c9b48a', 0.3); for (let i = -3; i <= 3; i++) kit.add(cone(0.1, 0.5, 8), '#ff8a2a', { at: [i * 0.36, 1.72 + i * i * 0.035, -1.72], rot: [Math.PI, 0, 0] }).add(leaf, '#5f9a34', { at: [i * 0.36, 2.2 + i * i * 0.035, -1.72], scale: [0.16, 0.3, 0.2], finish: 'cloth' });
    for (let i = 0; i < 7; i++) kit.add(ball(8, 6), ['#ffb0c8', '#ffffff', '#ffe07a'][i % 3], { at: round(2.35, 0.2 + i * 0.42, 0.25), scale: 0.13 });
  },
  // A cabin of whole trunks under turf
  bear(kit, seed) {
    for (let j = 0; j < 6; j++) { const y = 0.1 + j * 0.42; for (const s of [-1, 1]) { beam(kit, [-2.4, y, s * 1.9], [s < 0 ? -0.72 : 2.4, y, s * 1.9], [0.36, 0.42], '#7a5234', { top: '#9a6c44' }); if (s < 0) beam(kit, [0.72, y, -1.9], [2.4, y, -1.9], [0.36, 0.42], '#7a5234'); beam(kit, [s * 2.05, y + 0.2, -2.25], [s * 2.05, y + 0.2, 2.25], [0.36, 0.42], '#6a452c'); } }
    beam(kit, [-2.4, 2.55, -1.95], [2.4, 2.55, -1.95], 0.42, '#6a452c'); kit.add(box(), DARK, { at: [0, 1.1, -1.75], scale: [1.5, 2.6, 0.2] }).add(box(), '#8a5a34', { at: [0.04, 1.05, -1.95], scale: [1.35, 2.3, 0.1] }).add(ball(8, 6), GOLD, { at: [0.45, 1.05, -2.05], scale: 0.08, finish: 'metal' }); skull(kit, [0, 2.75, -2.2], 0.7, true);
    for (const s of [-1, 1]) for (let j = 0; j < 5; j++) kit.add(box(), j % 2 ? '#6f8a3c' : '#5f7a34', { at: [0, 4.02 - j * 0.34, s * (0.24 + j * 0.5)], rot: [s * 0.6, 0, 0], scale: [5.2, 0.24, 0.66], skin: 'leaf' }); for (const x of [-2.1, 2.1]) kit.add(cone(1.55, 1.7, 4), '#8a5f3c', { at: [x, 3.2, 0], rot: [0, Math.PI / 4, 0], scale: [0.13, 0.9, 1.05] });
    for (const s of [-1, 1]) kit.add(box(), WARM, { at: [s * 1.5, 1.45, -2.14], scale: [0.6, 0.5, 0.06], finish: 'glow' }).add(box(), TIMBER, { at: [s * 1.5, 1.45, -2.18], scale: [0.06, 0.55, 0.05] }); kit.add(limb([[1.4, 3, 0.7], [1.4, 4.4, 0.7], [1.4, 4.7, 0.7]], [0.38, 0.3, 0.36], 9), '#7f7a74', { finish: 'stone' });
    for (const [x, s] of [[-1.9, 1], [-2.35, 0.75]]) kit.add(lathe([[0.001, 0], [0.26, 0.03], [0.34, 0.3], [0.2, 0.55], [0.26, 0.62]], 14), '#c8823c', { at: [x, 0, -2.6], scale: s }).add(ball(10, 6), '#ffc23c', { at: [x, 0.58 * s, -2.6], scale: [0.21 * s, 0.1 * s, 0.21 * s], finish: 'gloss' });
  },
  // A pumpkin, hollowed out by many small teeth
  mouse(kit, seed) {
    const [low, high] = [['#c8601c', '#ffa03c'], ['#8a9a3a', '#d8d87a'], ['#b8843c', '#f0cc80']][seed];
    ring8(12, (a) => kit.add(ball(16, 14), low, { at: round(0.95, a, 1.2), rot: [0, -a, 0], scale: [1.02, 1.5, 0.66], top: high, finish: 'gloss', skin: 'plain' }));
    kit.add(limb([[0, 2.5, 0], [0.05, 3, 0], [0.35, 3.45, 0.1], [0.75, 3.5, 0.2]], [0.4, 0.2, 0.15, 0.18], 9), '#6a7a34').add(leaf, '#5f8a34', { at: [0.2, 2.9, 0.1], rot: [1.2, 2.2, 0], order: 'YXZ', scale: [1.3, 1.7, 1], top: '#a8c85a', finish: 'cloth' });
    porthole(kit, [0, 0.62, -1.92], 0, 0.56, { door: true, color: '#8a5a8a' }); for (const [a, y] of [[-0.9, 1.5], [-2.25, 1.55], [-1.57, 1.95], [0.3, 1.4], [2.8, 1.4]]) window_(kit, y > 1.8 ? 1.7 : 1.88, a, y, 0.21);
    for (let i = 0; i < 3; i++) kit.add(rod(0.22 - i * 0.03, 0.22 - i * 0.03, 0.14, 12), ['#ffd24a', '#f6e0a0', '#ffc23c'][i], { at: [1.25, 0.08 + i * 0.14, -1.85] }); kit.add(rod(0.035, 0.035, 1.8, 6), TIMBER, { at: [-1.35, 0.8, -1.75] }).add(ball(9, 7), WARM, { at: [-1.35, 1.75, -1.75], scale: [0.14, 0.18, 0.14], finish: 'glow' });
  },
  // A hall of stone with pillars and horns. The corridors inside are longer than they should be
  bull(kit, seed) {
    const red = ['#a8402c', '#2f5a8a', '#b8862a'][seed];
    kit.add(box(), '#c4b08a', { at: [0, 0.9, 0.25], scale: [4.4, 3.4, 3.8], top: '#e4d4b0', finish: 'stone', skin: 'ashlar' }).add(box(), '#a8946c', { at: [0, 0, 0], scale: [5, 0.5, 4.9], finish: 'stone' }).add(box(), '#b8a47c', { at: [0, 2.75, -0.05], scale: [5, 0.45, 4.9], finish: 'stone' }).add(box(), '#cbb890', { at: [0, 3.2, 0.1], scale: [3.9, 0.55, 3.6], finish: 'stone' });
    for (const x of [-2, -0.95, 0.95, 2]) kit.add(rod(0.3, 0.2, 2.35, 12), red, { at: [x, 1.38, -2.1], top: '#e07a4a', finish: 'stone', skin: 'plain' }).add(rod(0.34, 0.3, 0.16, 12), '#3a2a24', { at: [x, 2.47, -2.1] });
    opening(kit, -1.66, 0.7, 2.1, '#8a7650', 0.15); for (const s of [-1, 1]) kit.add(limb([[s * 0.35, 3.3, -1.7], [s * 1.3, 3.6, -1.75], [s * 1.9, 4.3, -1.75], [s * 1.75, 5, -1.7]], [0.34, 0.28, 0.17, 0.02], 12), BONE);
    for (let i = 0; i < 11; i++) kit.add(box(), i % 2 ? red : '#efe0bc', { at: [-2.2 + i * 0.44, 2.75, -2.52], scale: [0.26, 0.24, 0.05] }); kit.add(ball(12, 8), '#ff8a2a', { at: [0, 3.85, -1.5], scale: [0.3, 0.35, 0.3], top: '#ffe89a', finish: 'glow' });
  },
  // A round tent of felt with flags to the wind
  goat(kit, seed) {
    const [a1, a2] = [['#b8402c', '#2f6a8a'], ['#2f7a5a', '#c8862a'], ['#6a3a7a', '#c8a02c']][seed];
    kit.add(lathe([[2.3, -0.7], [2.3, 1.6], [2.15, 1.85], [1.2, 2.75], [0.5, 3.15], [0.45, 3.3]], 30), '#e4dac4', { top: '#fffaec', finish: 'cloth', paint: (p, n, c) => { const a = Math.atan2(p.z, p.x); if (Math.abs(p.y - 1.45) < 0.2) c.set(a1); c.multiplyScalar(0.92 + 0.1 * Math.sin(a * 15)); } });
    for (const [y, r] of [[0.35, 2.33], [1.2, 2.33]]) kit.add(ring(r, 0.045), '#8a6a44', { at: [0, y, 0], rot: [Math.PI / 2, 0, 0] }); ring8(18, (a, i) => kit.add(box(), i % 2 ? '#f6e6c0' : a2, { at: round(2.34, a, 1.5), rot: [Math.PI / 4, -a - Math.PI / 2, 0], order: 'YXZ', scale: [0.24, 0.24, 0.05] }));
    kit.add(ring(0.5, 0.1), TIMBER, { at: [0, 3.25, 0], rot: [Math.PI / 2, 0, 0] }).add(box(), a1, { at: [0, 0.75, -2.3], scale: [1.15, 1.85, 0.12], top: '#f0a85a' }).add(box(), TIMBER, { at: [0, 1.75, -2.36], scale: [1.5, 0.16, 0.2] }); for (const s of [-1, 1]) kit.add(box(), TIMBER, { at: [s * 0.66, 0.75, -2.36], scale: [0.14, 2.1, 0.2] }).add(ball(9, 7), WARM, { at: [s * 1, 1.35, -2.42], scale: [0.13, 0.18, 0.13], finish: 'glow' });
    for (const s of [-1, 1]) { post(kit, s * 2.7, -1.5, 2.6, 0.08); rope(kit, [s * 2.7, 2.6, -1.5], [0, 3.5, 0], '#c9b48a', 0.3); for (let i = 1; i < 6; i++) kit.add(flat, [a1, '#ffd24a', a2, '#f6f0e0', '#4a9a5a'][i % 5], { at: [s * 2.7 * (1 - i / 6), 2.6 + 0.9 * (i / 6) - Math.sin((i / 6) * Math.PI) * 0.17, -1.5 * (1 - i / 6)], rot: [0, s * 0.5, 0], scale: [0.32, 0.4, 0.3], finish: 'cloth' }); }
  },
  // Baked clay in steps, with a ladder up and a sail for shade
  lizard(kit, seed) {
    const trim = ['#2f9a9a', '#d8692c', '#7aa83a'][seed], clay = { top: '#eac08a', finish: 'stone', skin: 'plain', paint: rough(seed, 0.03, 0.16) };
    kit.add(lathe([[2.95, -0.8], [2.8, 0.3], [2.6, 1.95], [2.7, 2.1], [2.4, 2.1], [2.4, 1.95], [0.001, 1.95]], 4), '#c48a54', { rot: [0, Math.PI / 4, 0], ...clay }).add(lathe([[1.65, 1.8], [1.5, 3.3], [1.6, 3.45], [0.001, 3.3]], 4), '#cc945c', { at: [0.55, 0, 0.5], rot: [0, Math.PI / 4, 0], ...clay });
    opening(kit, -1.9, 0.6, 1.5, trim); for (const x of [-1.35, 1.35]) kit.add(box(), DARK, { at: [x, 1.2, -1.9], scale: [0.4, 0.5, 0.1] }).add(box(), WARM, { at: [x, 1.1, -1.93], scale: [0.28, 0.2, 0.08], finish: 'glow' }); opening(kit, -0.62, 0.4, 1, trim, 2);
    for (let i = 0; i < 6; i++) beam(kit, [-1.9 + i * 0.72, 1.72, -1.7], [-1.9 + i * 0.72, 1.72, -2.35], 0.13, TIMBER); for (const s of [-0.22, 0.22]) beam(kit, [-2.35 + s, -0.2, -2.3], [-1.75 + s, 2.6, -1.6], 0.08, TIMBER_LIGHT); for (let i = 0; i < 7; i++) beam(kit, [-2.55 + i * 0.085, 0.15 + i * 0.37, -2.22 + i * 0.09], [-2.05 + i * 0.085, 0.15 + i * 0.37, -2.22 + i * 0.09], 0.06, TIMBER_LIGHT);
    post(kit, -1.7, 1.5, 3.7, 0.07); post(kit, -1.7, -1.5, 3.4, 0.07); const sail = new THREE.BufferGeometry(); sail.setAttribute('position', new THREE.Float32BufferAttribute([-1.7, 3.7, 1.5, -1.7, 3.4, -1.5, -0.4, 3.35, -0.3, 0.2, 3.5, 1.4], 3)); sail.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 0, 1, 1, 1, 1, 0], 2)); sail.setIndex([0, 1, 2, 0, 2, 3]); sail.computeVertexNormals(); kit.add(sail, trim, { finish: 'cloth' });
    for (let i = 0; i < 5; i++) kit.add(cone(0.12, 0.6 + (i === 2) * 0.3, 5), trim, { at: [-0.35 + i * 0.45, 3.65, 0.5], scale: [0.5, 1, 1] });
  },
  // A keep of black stone in the shape of its owner's jaw
  dragonkin(kit, seed, rand) {
    const [hide, hot] = [['#7a241c', '#ffb02a'], ['#2f5a4a', '#8affb0'], ['#8a6a24', '#ffe07a']][seed];
    kit.add(lathe([[2.3, -0.8], [2.15, 0.3], [1.8, 1.7], [1.95, 2.5], [1.95, 2.8]], 10), '#3a3238', { top: '#5f525a', finish: 'stone', paint: rough(seed, 0.06, 0.3) }); shingles(kit, 6, (t) => [2.25 * (1 - t * 0.92), 2.7 + t * 1.9], [hide, `#${new THREE.Color(hide).multiplyScalar(1.5).getHexString()}`], { size: [0.55, 0.85], rand, lean: 0.85, finish: 'cloth' }); kit.add(cone(2.05, 1.9, 14), hide, { at: [0, 3.45, 0] });
    ring8(8, (a, i) => kit.add(limb([round(1.9, a, 2.2), round(2.6, a, 2.9), round(2.45, a, 3.9 + (i % 2) * 0.4)], [0.28, 0.2, 0.015], 7), '#2c262c', { top: '#8a7a80' }), 0.39);
    opening(kit, -2.02, 0.85, 1.9, '#2c262c', 0, hot); for (let i = -2; i <= 2; i++) kit.add(cone(0.1, 0.42, 6), BONE, { at: [i * 0.27, 1.62 - Math.abs(i) * 0.1, -2.2], rot: [Math.PI, 0, 0] }); for (const s of [-1, 1]) kit.add(ball(12, 8), hot, { at: [s * 0.72, 2.3, -1.78], rot: [0, 0, -s * 0.35], scale: [0.3, 0.13, 0.1], finish: 'glow' });
    for (const s of [-1, 1]) kit.add(lathe([[0.001, 0.7], [0.3, 0.78], [0.42, 1.05]], 10), IRON, { at: [s * 1.75, 0, -2.3], finish: 'metal' }).add(rod(0.07, 0.1, 1.3, 7), IRON, { at: [s * 1.75, 0.2, -2.3], finish: 'metal' }).add(cone(0.28, 0.8, 7), '#ff7a1c', { at: [s * 1.75, 1.3, -2.3], top: hot, finish: 'glow' });
  },
  // Reeds on stilts below three lily pads
  frog(kit, seed) {
    const flower = ['#ff9ad0', '#fff0a0', '#c0a0ff'][seed]; ring8(7, (a) => post(kit, Math.cos(a) * 1.75, Math.sin(a) * 1.75, 0.5, 0.14)); kit.add(rod(2.2, 2.2, 0.16, 22), TIMBER_LIGHT, { at: [0, 0.52, 0] });
    ring8(34, (a, i) => { if (Math.abs(Math.sin(a) + 1) > 0.1) kit.add(rod(0.12, 0.14, 2, 6), ['#a8a04a', '#8a8a3a', '#c0b45c'][i % 3], { at: round(1.62, a, 1.55), rot: [0, 0, (i % 3 - 1) * 0.03] }); }); for (const y of [1, 2.1]) kit.add(ring(1.76, 0.06), '#6a5a34', { at: [0, y, 0], rot: [Math.PI / 2, 0, 0] }); kit.add(rod(1.5, 1.5, 1.9, 18), DARK, { at: [0, 1.5, 0] });
    for (const [x, y, z, r, t] of [[0.1, 2.6, 0, 2.55, 0.06], [-0.5, 3.1, 0.3, 1.75, -0.12], [0.45, 3.5, -0.1, 1.15, 0.15]]) { kit.add(new THREE.CylinderGeometry(r, r * 0.82, 0.16, 30, 1, false, 0.9, TURN - 0.35), '#3f8a3a', { at: [x, y, z], rot: [0.04, seed * 2 + y, t], top: '#9ad05a', skin: 'leaf' }); kit.add(ring(r, 0.06), '#7ab84a', { at: [x, y + 0.08, z], rot: [Math.PI / 2 + 0.04, t, 0] }); } ring8(9, (a) => kit.add(leaf, flower, { at: [0.5, 3.6, -0.1], rot: [2.2, a, 0], order: 'YXZ', scale: [0.32, 0.75, 0.6], top: '#ffffff', finish: 'cloth' })); kit.add(ball(10, 7), '#ffe07a', { at: [0.5, 3.72, -0.1], scale: 0.17, finish: 'glow' });
    opening(kit, -1.72, 0.55, 1.55, '#6a5a34', 0.6, '#c8ff7a'); for (let i = 0; i < 3; i++) kit.add(box(), TIMBER_LIGHT, { at: [0, 0.4 - i * 0.2, -2.35 - i * 0.28], scale: [1.2, 0.1, 0.3] }); for (const s of [-1, 1]) kit.add(ball(10, 8), '#d8ff8a', { at: [s * 1.5, 2.1, -1.6], scale: [0.16, 0.2, 0.16], finish: 'glow' });
  },
  // A great nest on crooked legs, roofed with black feathers
  raven(kit, seed, rand) {
    ring8(5, (a) => kit.add(limb([round(2, a, -0.6), round(1.45, a + 0.1, 0.5), round(1.1, a, 1.35)], [0.16, 0.12, 0.16], 7), '#453a34'), 0.3); ring8(60, (a, i) => { const y = 1.15 + (i % 6) * 0.2, r = 1.55 + Math.sin((i % 6) * 0.6) * 0.28; beam(kit, round(r, a * 3, y), round(r + 0.1, a * 3 + 0.75, y + (rand() - 0.4) * 0.35), 0.07 + rand() * 0.05, ['#4a3a2c', '#6a5440', '#332a26'][i % 3]); });
    kit.add(rod(1.5, 1.3, 1.3, 18), '#2f2620', { at: [0, 1.7, 0] }); shingles(kit, 6, (t) => [1.95 * (1 - t * 0.9), 2.2 + t * 2.1], ['#1f1d2a', '#2f2c40', '#3a3a55'], { size: [0.5, 1.15], rand, lean: 0.72 }); kit.add(cone(1.7, 2, 12), '#1a1822', { at: [0, 3.15, 0] }).add(limb([[0, 4, 0], [0.1, 4.8, 0], [0.5, 5.1, 0.1]], [0.1, 0.07, 0.02], 6), '#453a34');
    porthole(kit, [0, 1.85, -1.72], 0, 0.6, { door: true, color: ['#4a3a6a', '#6a2f3a', '#2f5a5a'][seed], glass: '#c8a0ff' }); for (const s of [-0.28, 0.28]) beam(kit, [s, -0.3, -2.5], [s, 1.4, -1.75], 0.07, TIMBER); for (let i = 0; i < 5; i++) beam(kit, [-0.28, 0.02 + i * 0.28, -2.36 + i * 0.13], [0.28, 0.02 + i * 0.28, -2.36 + i * 0.13], 0.05, TIMBER);
    for (let i = 0; i < 6; i++) { const at = round(1.85, 0.3 + i * 0.95, 2.1); rope(kit, at, [at[0], at[1] - 0.6, at[2]], '#8a8070', 0); kit.add(i % 2 ? ball(8, 6) : ring(0.1, 0.03), i % 2 ? '#c8a0ff' : GOLD, { at: [at[0], at[1] - 0.7, at[2]], scale: i % 2 ? 0.09 : 1, finish: i % 2 ? 'glow' : 'metal' }); }
  },
  // A pavilion large enough for somebody who never forgets a guest
  elephant(kit, seed) {
    const [a1, a2] = [['#a82f4a', '#f0b43c'], ['#2f5a9a', '#f0d8a0'], ['#2f8a6a', '#f6a04a']][seed], stripes = (p, n, c) => { if (Math.sin(Math.atan2(p.z, p.x) * 8) > 0) c.set(a2); c.multiplyScalar(0.85 + 0.15 * Math.min(1, p.y / 3)); };
    kit.add(lathe([[2.35, -0.6], [2.35, 2.1]], 32), a1, { finish: 'cloth', paint: stripes }).add(lathe([[2.95, 2], [2.2, 2.55], [1.7, 3.3], [1.35, 3.75], [0.5, 4.2], [0.12, 4.9]], 32), a1, { finish: 'cloth', paint: stripes });
    ring8(16, (a, i) => { kit.add(flat, i % 2 ? a1 : a2, { at: round(2.93, a, 2.05), rot: [0, -a - Math.PI / 2, 0], scale: [1.12, 0.5, 0.3], finish: 'cloth' }); if (i % 2) kit.add(ball(8, 6), GOLD, { at: round(2.93, a, 1.52), scale: 0.08, finish: 'metal' }); }); ring8(8, (a) => post(kit, Math.cos(a) * 2.75, Math.sin(a) * 2.75, 2.1, 0.08, '#8a5a2c'), 0.39);
    kit.add(ball(12, 8), GOLD, { at: [0, 4.95, 0], scale: 0.2, finish: 'metal' }).add(cone(0.09, 0.5, 8), GOLD, { at: [0, 5.3, 0], finish: 'metal' }); opening(kit, -2.36, 0.85, 1.95, GOLD); for (const s of [-1, 1]) { kit.add(flat, a2, { at: [s * 0.85, 2, -2.5], rot: [0, 0, s * 0.18], scale: [0.55, 2.1, 0.5], finish: 'cloth' }).add(limb([[s * 1.35, -0.1, -2.5], [s * 1.5, 0.5, -3], [s * 1.35, 1.2, -3.15]], [0.16, 0.13, 0.015], 10), BONE); }
  },
  // Somebody has lived in this stump for so long that nobody knows who came first
  treefolk(kit, seed, rand) {
    const [low, high] = [['#4f7f2c', '#a8c85a'], ['#a8642c', '#f0b45a'], ['#8a5a8a', '#f0a0c8']][seed], bark = (p, n, c) => { const a = Math.atan2(p.z, p.x), k = Math.sin(a * 13 + noise(p.x + 9, p.y + 9, p.z + 9) * 5); p.x *= 1 + k * 0.03; p.z *= 1 + k * 0.03; c.multiplyScalar(0.85 + k * 0.18); };
    kit.add(limb([[0, -0.8, 0], [0, 0.4, 0], [0.05, 1.8, 0], [0, 3, 0.1], [0.1, 3.6, 0.1]], [2.3, 1.75, 1.45, 1.55, 1.1], 36), '#5f4632', { top: '#8a6c4c', paint: bark }); ring8(9, (a, i) => { if (Math.abs(Math.sin(a) + 1) > 0.15) kit.add(limb([round(1.5, a, 1), round(2.1, a + 0.1, 0.35), round(2.9, a + 0.2, -0.35)], [0.45, 0.3, 0.06], 9), '#5f4632', { paint: bark }); }, 0.2);
    ring8(5, (a, i) => { const up = 4.3 + (i % 2) * 0.5; kit.add(limb([round(0.9, a, 2.9), round(1.6, a, 3.7), round(2, a + 0.2, up)], [0.35, 0.2, 0.08], 8), '#5f4632'); crown(kit, rand, round(1.75, a + 0.2, up + 0.15), [1.05, 0.72], low, high, { count: 34, size: 0.6 }); }, 0.7); crown(kit, rand, [0, 4.9, 0], [1.35, 0.85], low, high, { count: 44, size: 0.55 });
    opening(kit, -1.66, 0.62, 1.75, '#7a5a3e', 0, '#d8ff8a'); for (const s of [-1, 1]) kit.add(ball(12, 8), '#e8ff9a', { at: [s * 0.55, 2.45, -1.45], rot: [0, 0, s * 0.3], scale: [0.24, 0.15, 0.1], finish: 'glow' }); for (let i = 0; i < 5; i++) kit.add(dome(12, 6), '#d8a05a', { at: round(1.6, 0.2 + i * 0.25, 0.8 + i * 0.3), scale: [0.35, 0.12, 0.35], top: '#f4d8a0' });
  },
  // Ribs of something large, and what was left over
  skeleton(kit, seed) {
    kit.add(lathe([[2.05, -0.7], [1.9, 0.4], [1.5, 1.7], [0.7, 2.5], [0.001, 2.6]], 20), '#3f3a40', { finish: 'stone', top: '#57505c', paint: rough(seed, 0.1) }); for (let i = 0; i < 6; i++) { const z = -1.75 + i * 0.68, w = [1.75, 2.15, 2.35, 2.3, 2.05, 1.6][i], h = [2.5, 3, 3.25, 3.15, 2.8, 2.2][i]; for (const s of [-1, 1]) kit.add(limb([[s * 0.1, h, z], [s * w * 0.7, h * 0.86, z], [s * w, h * 0.45, z - 0.05], [s * w * 0.86, -0.4, z - 0.15]], [0.17, 0.15, 0.13, 0.05], 9), '#e6dabc', { top: '#fffaea' }); kit.add(ball(10, 8), '#e6dabc', { at: [0, h + 0.08, z], scale: [0.25, 0.22, 0.3] }).add(cone(0.1, 0.45, 6), BONE, { at: [0, h + 0.42, z + 0.05], rot: [0.3, 0, 0] }); }
    skull(kit, [0, 2.95, -2.35], 2, seed === 1); opening(kit, -1.87, 0.62, 1.6, '#cfc0a0', 0, '#7affd8'); for (const [x, z] of [[-2.1, -2.2], [2.2, -2], [2.5, 0.3]]) { kit.add(rod(0.05, 0.06, 1.7, 6), BONE, { at: [x, 0.6, z] }); skull(kit, [x, 1.55, z], 0.6); }
    for (const s of [-1, 1]) kit.add(ball(9, 7), '#7affd8', { at: [s * 0.27, 3, -2.9], scale: [0.11, 0.11, 0.05], finish: 'glow' });
  },
  // Sloping walls, a painted door, and nobody home since a thousand years. They say
  mummy(kit, seed) {
    const blue = ['#1f6a8a', '#8a3a2a', '#2a7a4a'][seed], sand = { finish: 'stone', top: '#f0d8a0', skin: 'ashlar', paint: rough(seed, 0.02, 0.2) };
    kit.add(lathe([[3.15, -0.8], [2.95, 0], [2.4, 2.4], [2.55, 2.5], [2.55, 2.75], [0.001, 2.75]], 4), '#cba866', { rot: [0, Math.PI / 4, 0], ...sand }).add(lathe([[1.55, 2.7], [1.3, 3.4], [0.001, 4.3]], 4), '#d4b272', { rot: [0, Math.PI / 4, 0], ...sand }).add(new THREE.OctahedronGeometry(1), GOLD, { at: [0, 4.35, 0], scale: [0.22, 0.3, 0.22], finish: 'metal' });
    opening(kit, -2, 0.62, 1.75, '#b8924c', 0, '#9aff8a'); kit.add(box(), blue, { at: [0, 2.15, -1.92], scale: [2.6, 0.34, 0.12] }).add(ball(14, 8), GOLD, { at: [0, 2.15, -2], scale: [0.2, 0.2, 0.08], finish: 'metal' }); for (const s of [-1, 1]) { for (let i = 0; i < 4; i++) kit.add(flat, i % 2 ? GOLD : blue, { at: [s * (0.3 + i * 0.25), 2.24, -2], rot: [0, 0, s * (1.2 + i * 0.05)], scale: [0.16, 0.42, 0.2], finish: 'cloth' });
      kit.add(lathe([[0.42, -0.5], [0.36, 2.3], [0.001, 2.75]], 4), '#c8a25c', { at: [s * 2.35, 0, -2.4], ...sand }); for (let k = 0; k < 4; k++) kit.add(box(), [blue, '#7a3a2a', GOLD][k % 3], { at: [s * 2.35, 0.5 + k * 0.42, -2.69 + k * 0.01], rot: [0, 0, k * 0.8], scale: [0.2, 0.1, 0.05] }); }
  },
  // A haystack with a hat
  scarecrow(kit, seed, rand) {
    const hat = ['#6a4a2c', '#4a3a5a', '#7a3a2a'][seed];
    kit.add(lathe([[2, -0.6], [2.1, 0.6], [1.75, 1.7], [1.15, 2.6]], 22), '#b8862f', { top: '#e0b84f', paint: rough(seed, 0.08) }); shingles(kit, 6, (t) => [2.15 - t * 0.95, 0.5 + t * 2.3], ['#d8a83c', '#c08f2f', '#f0cc68'], { size: [0.42, 0.95], rand, lean: 0.3, shape: plume(0.1) });
    kit.add(lathe([[2.55, 2.55], [1.9, 2.72], [1.25, 2.85], [1.05, 3.6]], 24), hat, { finish: 'cloth' }).add(limb([[0, 3.4, 0], [0.08, 4.3, 0], [0.4, 5, 0.05], [0.95, 5.2, 0.1]], [1.1, 0.68, 0.32, 0.03], 16), hat, { finish: 'cloth' }).add(ring(1.16, 0.12), '#c8503a', { at: [0, 2.98, 0], rot: [Math.PI / 2, 0, 0], finish: 'cloth' }).add(box(), '#c8a05a', { at: [0.5, 3.9, -0.62], rot: [-0.3, -0.4, 0.2], scale: [0.5, 0.5, 0.06], finish: 'cloth' });
    opening(kit, -2.13, 0.6, 1.5, TIMBER_LIGHT); for (const s of [-1, 1]) kit.add(cone(0.24, 0.05, 3), '#ffb03c', { at: [s * 0.5, 2.1, -1.95], rot: [Math.PI / 2, 0, 0], scale: [1, 1.6, 1], finish: 'glow' }); beam(kit, [-2.7, 1.9, 0], [2.7, 1.95, 0], 0.14, TIMBER); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) kit.add(limb([[s * 2.6, 1.93, 0], [s * 3, 1.9 + (i - 1.5) * 0.16, (i - 1.5) * 0.12]], [0.05, 0.015], 5), '#e0b84f');
    for (const [x, z, s] of [[1.65, -2.1, 0.45], [2.15, -1.6, 0.32]]) ring8(7, (a) => kit.add(ball(10, 8), '#d86a1c', { at: [x + Math.cos(a) * s * 0.42, s * 0.62, z + Math.sin(a) * s * 0.42], scale: [s * 0.55, s * 0.72, s * 0.55], top: '#ffa03c' }));
  },
  // Bubbles that grew together
  slime(kit, seed) {
    const [low, high] = [['#3f9a44', '#a8f08a'], ['#8a9a24', '#e8f07a'], ['#2f8a8a', '#9af0e0']][seed]; for (const [x, z, r] of [[0, 0, 2], [1.75, 0.8, 1.05], [-1.7, 0.95, 1.2], [-1.45, -0.95, 0.7], [0.3, 1.8, 0.95]]) kit.add(ball(26, 16), low, { at: [x, r * 0.55, z], scale: [r, r * 1.05, r], top: high, finish: 'gloss', skin: 'plain' });
    kit.add(ball(20, 12), low, { at: [0.25, 2.75, 0.1], scale: [1.05, 0.95, 1.05], top: high, finish: 'gloss', skin: 'plain' }).add(ball(16, 10), high, { at: [0.15, 3.75, 0.05], scale: 0.48, top: '#ffffff', finish: 'gloss', skin: 'plain' }); kit.add(lathe([[3.1, -0.3], [2.95, 0.1], [2.5, 0.16], [0.5, 0.1]], 24), low, { finish: 'gloss', skin: 'plain', paint: rough(seed, 0.14, 0.1) });
    kit.add(ball(16, 12), '#123018', { at: [0, 0.8, -1.9], scale: [0.66, 0.85, 0.2] }).add(ring(0.72, 0.13), high, { at: [0, 0.82, -1.95], scale: [1, 1.22, 1], finish: 'gloss', skin: 'plain' }); for (let i = 0; i < 12; i++) { const a = i * 2.4, y = 0.5 + (i % 5) * 0.4; kit.add(ball(9, 7), high, { at: round(Math.sqrt(Math.max(0.2, 4 - (y - 1.1) ** 2 * 0.95)) * 0.98, a, y), scale: 0.09 + (i % 3) * 0.05, finish: 'glow' }); }
  },
  // The lamp itself. It is larger on the inside as well
  genie(kit, seed) {
    const [metal, smoke] = [['#d8a03c', '#9a7af0'], ['#b87a4a', '#5ce0ff'], ['#c8c0d8', '#ff9ad0']][seed]; kit.add(lathe([[1.3, -0.5], [1.25, 0.1], [0.75, 0.35], [0.8, 0.5], [1.7, 0.85], [2.15, 1.6], [1.95, 2.25], [1.2, 2.65], [0.85, 2.75], [0.9, 2.9]], 32), metal, { top: '#ffe8a8', finish: 'metal' }).add(lathe([[0.95, 2.85], [0.8, 3.3], [0.25, 3.6], [0.14, 3.85], [0.24, 4.05], [0.001, 4.3]], 24), metal, { top: '#fff0c0', finish: 'metal' });
    kit.add(limb([[1.7, 1.3, 0.1], [2.6, 1.35, 0.1], [3, 2, 0.1], [3.4, 2.6, 0.1]], [0.55, 0.36, 0.24, 0.32], 14), metal, { finish: 'metal' }).add(limb([[-1.9, 1.9, 0.1], [-2.8, 2.3, 0.1], [-3, 1.5, 0.1], [-2.3, 0.95, 0.1], [-1.9, 1.1, 0.1]], [0.16, 0.14, 0.13, 0.13, 0.16], 9), metal, { finish: 'metal' }); for (const [x, y, s] of [[3.45, 2.95, 0.26], [3.3, 3.4, 0.36], [3.55, 3.95, 0.28], [3.35, 4.35, 0.17]]) kit.add(ball(12, 8), smoke, { at: [x, y, 0.1], scale: s, finish: 'glow' });
    ring8(14, (a, i) => kit.add(new THREE.OctahedronGeometry(1), [smoke, '#ff5a6a', '#5ce0a0'][i % 3], { at: round(2.1, a, 1.62), scale: 0.13, finish: 'crystal' })); for (const y of [1.3, 1.95]) kit.add(ring(y < 1.6 ? 2.02 : 2.12, 0.05), '#fff0c0', { at: [0, y, 0], rot: [Math.PI / 2, 0, 0], finish: 'metal' });
    opening(kit, -2.02, 0.56, 1.5, '#fff0c0', 0.55, smoke); for (let i = 0; i < 3; i++) kit.add(rod(0.8 - i * 0.05, 0.85, 0.2, 16), '#8a5a8a', { at: [0, 0.42 - i * 0.2, -2.15 - i * 0.35], top: '#c89ac8', finish: 'cloth' });
  },
  // Mud and logs, long and low, with the teeth at the door
  croc(kit, seed) {
    const mud = ['#6a6a3a', '#7a6444', '#4f5f4a'][seed]; kit.add(ball(30, 18), mud, { at: [0, 0.35, 0.3], scale: [2.1, 2.15, 2.65], top: '#a8a060', finish: 'stone', paint: rough(seed, 0.12, 0.35) }); for (let j = 0; j < 3; j++) for (let i = 0; i < 6; i++) { const z = -1.3 + i * 0.68, k = Math.sqrt(Math.max(0, 1 - ((z - 0.3) / 2.65) ** 2)), t = (j - 1) * 0.5; kit.add(cone(0.24, 0.55, 5), '#4a4a2a', { at: [Math.sin(t) * 2.1 * k, 0.35 + Math.cos(t) * 2.15 * k + 0.12, z], rot: [-0.25, 0, -t], top: '#8a8a4a' }); }
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) beam(kit, [s * 2.25, 0.05 + i * 0.05, -1.5 + i * 0.8], [s * 1.6, 1.6, -1.35 + i * 0.8], 0.14, TIMBER); kit.add(limb([[-1.25, 0.1, -2.35], [-1, 1.45, -2.9], [0, 1.85, -3.1], [1, 1.45, -2.9], [1.25, 0.1, -2.35]], [0.3, 0.34, 0.38, 0.34, 0.3], 11), mud, { top: '#a8a060' }); kit.add(ball(18, 12), DARK, { at: [0, 0.75, -2.3], scale: [1, 1.05, 0.25] }).add(ball(10, 7), '#ffb03c', { at: [0, 0.4, -2.56], scale: [0.4, 0.3, 0.06], finish: 'glow' });
    for (let i = -3; i <= 3; i++) kit.add(cone(0.1, 0.42, 6), BONE, { at: [i * 0.29, 1.45 - i * i * 0.05, -3.05 + Math.abs(i) * 0.06], rot: [Math.PI, 0, 0] }); for (const s of [-1, 1]) kit.add(ball(14, 10), mud, { at: [s * 0.75, 2.05, -2.35], scale: 0.36 }).add(ball(10, 8), '#f0c030', { at: [s * 0.8, 2.12, -2.62], scale: [0.17, 0.2, 0.1], finish: 'glow' });
    for (let i = 0; i < 9; i++) kit.add(limb([round(2.9, i * 0.5, -0.1), round(2.9, i * 0.5, 0.9), round(3, i * 0.5 + 0.03, 1.5)], [0.03, 0.025, 0.05], 5), '#8a9a3a');
  },
  // The shell of somebody's great-grandmother. She would have liked it
  tortle(kit, seed) {
    const [low, high] = [['#5a4a2c', '#b89a5a'], ['#2f5a4a', '#8ac89a'], ['#6a3a2c', '#d8946a']][seed]; ring8(9, (a) => { if (Math.abs(Math.sin(a) + 1) > 0.15) kit.add(boulder(a * 3, 0, 0.35), '#8a8a80', { at: round(2.1, a, 0.35), scale: [0.55, 0.7, 0.55], finish: 'stone' }); }, 0.17); kit.add(rod(1.95, 2, 1.7, 20), '#c8b088', { at: [0, 0.3, 0], finish: 'stone', skin: 'plain' });
    kit.add(lathe([[2.9, 0.85], [3, 1.05], [2.75, 1.35], [2.45, 2.1], [1.75, 2.95], [0.9, 3.4], [0.001, 3.5]], 30), low, { top: high, finish: 'gloss', skin: 'plain', paint: (p, n, c) => c.multiplyScalar(0.85 + 0.2 * noise(p.x * 2 + 9, p.y * 2 + 9, p.z * 2 + 9)) }); const plate = (a, r, y, tilt, s) => kit.add(rod(s * 0.72, s, 0.28, 6), high, { at: round(r, a, y), rot: [tilt, -a + Math.PI / 2, 0], order: 'YXZ', finish: 'gloss', skin: 'plain', paint: (p, n, c) => c.multiplyScalar(0.8 + 0.25 * noise(p.x * 3 + 9, p.y * 3 + 9, p.z * 3)) }); plate(0, 0, 3.42, 0, 0.85); ring8(6, (a) => plate(a, 1.45, 2.95, 0.62, 0.72), 0.26); ring8(11, (a) => plate(a, 2.45, 1.98, 1.1, 0.62));
    kit.add(ring(2.95, 0.13), high, { at: [0, 1, 0], rot: [Math.PI / 2, 0, 0], finish: 'gloss', skin: 'plain' }); porthole(kit, [0, 0.5, -2.02], 0, 0.62, { door: true, color: '#3a7a8a' }); for (const s of [-1, 1]) kit.add(ball(9, 7), WARM, { at: [s * 1, 0.62, -2.6], scale: [0.14, 0.18, 0.14], finish: 'glow' }).add(rod(0.015, 0.015, 0.35, 4), TIMBER, { at: [s * 1, 0.9, -2.6] }); kit.add(limb([[1, 2.9, 0.9], [1.05, 3.9, 0.95]], [0.17, 0.2], 9), IRON, { finish: 'metal' });
  },
  // What was a chapel once, with a good view from the roof
  gargoyle(kit, seed) {
    const s0 = ['#7c7f88', '#8a7f78', '#5f6470'][seed], stone = { finish: 'stone', skin: 'ashlar', top: '#a8abb0', paint: rough(seed, 0.02, 0.25) }; kit.add(box(), s0, { at: [0, 1.2, 0.2], scale: [3, 3.9, 3.2], ...stone }); for (const s of [-1, 1]) { for (const z of [-1.35, 1.75]) kit.add(box(), s0, { at: [s * 1.65, 1.4, z], scale: [0.6, 4.4, 0.6], ...stone }).add(cone(0.48, 1.3, 4), '#4a4c58', { at: [s * 1.65, 4.2 - (s > 0 && z > 0) * 0.6, z], rot: [0, Math.PI / 4, 0], finish: 'stone' }); kit.add(limb([[s * 2.7, -0.4, 0.2], [s * 2.45, 1.4, 0.2], [s * 1.6, 2.5, 0.2]], [0.3, 0.22, 0.25], 4), s0, { finish: 'stone' }); for (let j = 0; j < 4; j++) kit.add(box(), '#4a4c58', { at: [s * (0.25 + j * 0.4), 4.25 - j * 0.4, 0.2], rot: [0, 0, -s * 0.8], scale: [0.62, 0.12, 3.3], finish: 'stone', skin: 'shingle' }); }
    kit.add(cone(1.5, 1.75, 4), s0, { at: [0, 3.55, -1.25], rot: [0, Math.PI / 4, 0], scale: [1.35, 1, 0.22], finish: 'stone' }); opening(kit, -1.45, 0.66, 2, '#5a5c66', 0, '#ff8a3c'); kit.add(ring(0.42, 0.09), '#5a5c66', { at: [0, 2.85, -1.5] }).add(ball(16, 8), '#c84a3a', { at: [0, 2.85, -1.45], scale: [0.4, 0.4, 0.06], finish: 'glow' }); for (let i = 0; i < 4; i++) kit.add(box(), '#3a3c46', { at: [0, 2.85, -1.52], rot: [0, 0, i * 0.785], scale: [0.05, 0.8, 0.05] });
    for (const s of [-1, 1]) kit.add(ball(12, 9), s0, { at: [s * 1.65, 2.9, -1.85], scale: [0.2, 0.24, 0.35], finish: 'stone' }).add(limb([[s * 1.75, 3.05, -1.8], [s * 1.95, 3.3, -1.7]], [0.07, 0.01], 6), s0).add(ball(7, 5), '#ff8a3c', { at: [s * 1.58, 2.97, -2.14], scale: 0.05, finish: 'glow' });
  },
  // Living branches, woven together while they were young
  deer(kit, seed, rand) {
    const [low, high] = [['#4f8a3a', '#b0d86a'], ['#b8642a', '#f6c05a'], ['#7a9a4a', '#ffd0e0']][seed]; kit.add(lathe([[1.9, -0.6], [1.95, 0.6], [1.6, 1.7], [0.9, 2.5], [0.001, 2.75]], 20), '#5f4a30', { paint: rough(seed, 0.05), top: low }); ring8(12, (a, i) => { if (Math.abs(Math.sin(a) + 1) < 0.07) return; for (const s of [-1, 1]) kit.add(limb([round(2.2, a, -0.3), round(2.1, a + s * 0.3, 1), round(1.35, a + s * 0.65, 2.3), round(0.3, a + s * 0.9, 3)], [0.11, 0.09, 0.07, 0.03], 6), s > 0 ? '#8a6a44' : '#6a4f34'); });
    for (let i = 0; i < 8; i++) { const a = 0.1 + i * 0.52, y = 0.9 + (i % 3) * 0.75; crown(kit, rand, round(2.05 - y * 0.38, a, y), [0.72, 0.5], low, high, { count: 18, size: 0.75 }); } crown(kit, rand, [0, 3, 0.1], [1.15, 0.55], low, high, { count: 30, size: 0.6 }); opening(kit, -2.05, 0.65, 1.7, '#8a6a44'); for (const s of [-1, 1]) { kit.add(limb([[s * 0.2, 2.1, -2], [s * 0.75, 2.7, -2.15], [s * 0.95, 3.5, -2.1], [s * 0.75, 4.2, -2.05]], [0.12, 0.1, 0.08, 0.015], 8), BONE); for (const [x, y, d] of [[0.72, 2.65, 0.5], [0.94, 3.25, 0.55], [0.9, 3.65, -0.4]]) kit.add(limb([[s * x, y, -2.14], [s * (x + d * 0.6), y + 0.28, -2.25], [s * (x + d * 0.75), y + 0.65, -2.25]], [0.07, 0.05, 0.01], 6), BONE); }
    for (let i = 0; i < 10; i++) kit.add(ball(7, 5), ['#fff0a0', '#ffc0d8', '#ffffff'][i % 3], { at: round(2.1, i * 0.6 - 0.3, 0.3 + (i % 3) * 0.4), scale: 0.1 }); for (const s of [-1, 1]) kit.add(ball(9, 7), WARM, { at: [s * 0.95, 1.7, -2.15], scale: [0.13, 0.17, 0.13], finish: 'glow' });
  },
  // A boiler with a door. The pressure is kept low out of politeness
  warforged(kit, seed) {
    const [plate, trim] = [['#8a5a3c', '#d8a04a'], ['#5a6470', '#c86a3a'], ['#6a6a5a', '#8ab8a0']][seed]; kit.add(rod(1.9, 1.95, 3, 26), plate, { at: [0, 1, 0], finish: 'metal' }).add(dome(26, 9), plate, { at: [0, 2.5, 0], scale: [1.9, 1.05, 1.9], top: '#c8b0a0', finish: 'metal' }); for (const y of [0.1, 1.3, 2.5]) { kit.add(ring(1.93, 0.09), trim, { at: [0, y, 0], rot: [Math.PI / 2, 0, 0], finish: 'metal' }); ring8(20, (a) => kit.add(ball(6, 4), '#e0d0c0', { at: round(2, a, y + 0.2), scale: 0.055, finish: 'metal' })); }
    for (const [x, z, h] of [[0.85, 0.6, 1.9], [-0.55, 0.95, 1.3]]) kit.add(rod(0.27, 0.27, h, 12), IRON, { at: [x, 2.9 + h / 2, z], finish: 'metal' }).add(rod(0.42, 0.3, 0.25, 12), trim, { at: [x, 2.95 + h, z], finish: 'metal' }); kit.add(limb([[1.7, 0.6, -0.6], [2.5, 0.6, -0.7], [2.6, 1.7, -0.5], [1.8, 2.1, 0]], [0.16, 0.16, 0.16, 0.16], 9), trim, { finish: 'metal' });
    for (const [x, y, z, r, n, a] of [[-1.95, 1.9, -0.55, 0.75, 10, -1.28], [-2, 0.75, 0.2, 0.5, 8, -1.65]]) { kit.add(new THREE.CylinderGeometry(r * 0.8, r * 0.8, 0.14, 18), trim, { at: [x, y, z], rot: [Math.PI / 2, a, 0], order: 'YXZ', finish: 'metal' }); ring8(n, (q) => kit.add(box(), trim, { at: [x + Math.cos(q) * r * 0.85 * Math.cos(a), y + Math.sin(q) * r * 0.85, z - Math.cos(q) * r * 0.85 * Math.sin(a)], rot: [0, a, q], order: 'YXZ', scale: [r * 0.3, r * 0.26, 0.14], finish: 'metal' })); }
    kit.add(box(), '#3a3a40', { at: [0, 0.85, -1.9], scale: [1.35, 2.1, 0.3], finish: 'metal' }).add(box(), trim, { at: [0, 0.85, -2.08], scale: [1.05, 1.85, 0.08], finish: 'metal' }); for (let i = 0; i < 4; i++) kit.add(box(), '#ff8a2a', { at: [0, 1.2 + i * 0.14, -2.13], scale: [0.6, 0.06, 0.04], finish: 'glow' }); for (const a of [-0.75, -2.4, 0.9, 2.5]) kit.add(ball(14, 8), '#ffb03c', { at: round(1.9, a, 1.9), scale: 0.28, finish: 'glow' }).add(ring(0.3, 0.07), trim, { at: round(1.94, a, 1.9), rot: [0, Math.PI * 1.5 - a, 0], finish: 'metal' });
  },
  // Where living stone goes to lie down: a ring of standing stones around a warm heart
  golem(kit, seed) {
    const glow = ['#ffb03c', '#56d8ff', '#c08aff'][seed]; ring8(8, (a, i) => { if (Math.abs(Math.sin(a) + 1) > 0.1) kit.add(boulder(seed * 9 + i, 1, 0.45), '#75706c', { at: round(2, a, 0.9 + (i % 3) * 0.25), rot: [Math.sin(a) * 0.22, i, -Math.cos(a) * -0.22], scale: [0.72, 1.7 + (i % 3) * 0.4, 0.6], finish: 'stone', top: '#9a958c' }); }, 0.39); kit.add(boulder(seed + 40, 1, 0.4), '#7f7a74', { at: [0, 3, 0.55], rot: [0.12, seed, 0.05], scale: [2.1, 0.5, 1.7], finish: 'stone' });
    kit.add(ball(14, 9), glow, { at: [0, 0.35, 0], scale: [0.75, 0.55, 0.75], top: '#ffffff', finish: 'glow' }); ring8(7, (a, i) => kit.add(boulder(i + 60, 0, 0.45), '#5f5a58', { at: round(0.8, a, 0.25), scale: 0.4, finish: 'stone' })); stones(kit, 9, 2.9, '#6a6560', 0.3, seed);
  },
};
/** Snow on everything that faces up, for homes where winter stays. */
function snowed(kit) { for (const [finish, d] of kit.parts) if (finish !== 'glow') for (let i = 0; i < d.positions.length; i += 3) { const k = Math.min(1, Math.max(0, (d.normals[i + 1] - 0.3) * 2.4)) * (noise(d.positions[i] + 30, d.positions[i + 1] + 30, d.positions[i + 2] + 30) > 0.3 ? 0.92 : 0.3); for (const [j, v] of [SNOW.r, SNOW.g, SNOW.b].entries()) d.colors[i + j] += (v - d.colors[i + j]) * k; } return kit; }
/** The builders, by the names that props have: 'home.fox' and so on. */
export const KIN_HOMES = Object.fromEntries(Object.entries(HOMES).map(([kin, make]) => [`home.${kin}`, ({ seed = 0, look }) => { const kit = new Kit(); make(kit, seed % 3, random(seed * 31 + kin.length * 7 + 3)); return look === 'snow' ? snowed(kit) : kit; }]));
