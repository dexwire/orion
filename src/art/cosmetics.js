// Things to wear from the shop. They belong to the player and fit every hero.
import * as THREE from 'three';
import { Kit, ball, cone, lathe, limb, ring, rod } from './kit.js';

const GOLD = '#e8b440';
const tilt = [Math.PI / 2, 0, 0];

// Hats are drawn for a head with a radius of 1, standing on y = 0.
const HATS = {
  party(kit) {
    const colors = ['#e2574c', '#f6d365', '#4bb3a7', '#f3ead2'];
    for (let i = 0; i < 6; i++) kit.add(rod(0.85 - (i + 1) * 0.135, 0.85 - i * 0.135, 0.36, 20), colors[i % 4], { at: [0, 0.14 + i * 0.34, 0] });
    kit.add(ball(12, 8), '#f3ead2', { at: [0, 2.2, 0], scale: 0.24 });
  },
  flowers(kit) {
    kit.add(ring(1.02, 0.1), '#5c8a3c', { rot: tilt });
    const petals = ['#f08aa8', '#fff4e0', '#f6c945', '#b79be8'];
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2, x = Math.sin(a), z = Math.cos(a);
      for (let p = 0; p < 5; p++) {
        const b = (p / 5) * Math.PI * 2;
        kit.add(ball(8, 6), petals[i % 4], { at: [x * 1.12 + Math.cos(b) * 0.17 * z, 0.08 + Math.sin(b) * 0.17, z * 1.12 - Math.cos(b) * 0.17 * x], scale: 0.13 });
      }
      kit.add(ball(8, 6), i % 4 === 2 ? '#c4703c' : GOLD, { at: [x * 1.22, 0.08, z * 1.22], scale: 0.1 });
    }
  },
  furhat(kit) {
    kit.add(lathe([[1.0, -0.1], [1.02, 0.35], [0.8, 0.8], [0.001, 0.95]], 24), '#7a4a34', { finish: 'cloth', top: '#a8704a' });
    for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; kit.add(ball(9, 7), '#f6f0e4', { at: [Math.sin(a) * 1.02, 0.06, Math.cos(a) * 1.02], scale: 0.27, finish: 'cloth', top: '#ffffff' }); }
    kit.add(ball(12, 8), '#f6f0e4', { at: [0, 1.05, 0], scale: 0.26, finish: 'cloth' });
  },
  cowboy(kit) {
    const felt = '#a06a3c';
    kit.add(lathe([[0.9, 0], [1.3, -0.03], [1.62, 0.06], [1.85, 0.3]], 32), felt, { scale: [1, 1, 0.86], finish: 'cloth', top: '#c48c58' });
    kit.add(lathe([[1.02, 0], [0.98, 0.45], [0.86, 0.9], [0.6, 1.02], [0.25, 0.9], [0.001, 0.86]], 28), felt, { scale: [0.96, 1, 1], finish: 'cloth', top: '#c48c58' });
    kit.add(ring(1.01, 0.07), '#5a3320', { at: [0, 0.14, 0], rot: tilt, scale: [0.97, 1, 1.6] });
    kit.add(new THREE.OctahedronGeometry(1), GOLD, { at: [0, 0.16, -1.08], scale: [0.13, 0.16, 0.05], finish: 'metal' });
  },
  tophat(kit) {
    kit.add(rod(1.6, 1.6, 0.09, 36), '#2d2a3a', { at: [0, 0.03, 0], scale: [1, 1, 0.9] });
    kit.add(ring(1.58, 0.06), '#3d394d', { at: [0, 0.05, 0], rot: tilt, scale: [1, 0.9, 1] });
    kit.add(rod(1.04, 0.96, 1.55, 32), '#2d2a3a', { at: [0, 0.8, 0], top: '#4a4560' });
    kit.add(rod(1.0, 0.98, 0.26, 32), '#b0344a', { at: [0, 0.22, 0], scale: [1.02, 1, 1.02] });
  },
  crown(kit) {
    kit.add(rod(1.0, 0.96, 0.4, 28), GOLD, { at: [0, 0.16, 0], finish: 'metal' });
    for (const y of [-0.03, 0.36]) kit.add(ring(1.0, 0.06), '#f6d47a', { at: [0, y, 0], rot: tilt, finish: 'metal' });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2, x = Math.sin(a), z = Math.cos(a);
      kit.add(cone(0.27, 0.62, 5), GOLD, { at: [x * 0.96, 0.62, z * 0.96], finish: 'metal' });
      kit.add(ball(10, 8), '#f6d47a', { at: [x * 0.96, 0.97, z * 0.96], scale: 0.1, finish: 'metal' });
      kit.add(ball(10, 8), ['#d83a52', '#3f8fd8', '#4bb36a'][i % 3], { at: [x * 1.02, 0.16, z * 1.02], scale: 0.13, finish: 'gloss' });
    }
  },
  halo(kit) { // won from the boss at the end of a world: a thin band, and a sun that rises behind the head
    kit.add(rod(1.01, 0.98, 0.2, 32), GOLD, { at: [0, 0.1, 0], finish: 'metal' }); for (const y of [0, 0.2]) kit.add(ring(1.01, 0.035), '#fff0b0', { at: [0, y, 0], rot: tilt, finish: 'metal' });
    kit.add(ball(14, 10), '#ff6a1c', { at: [0, 0.14, -1.03], scale: [0.17, 0.17, 0.08], finish: 'crystal', top: '#ffe27a' });
    const sun = new Kit().add(ring(1.15, 0.06), '#ffd45c', { finish: 'glow' }).add(ring(1.02, 0.035), '#fff4c8', { finish: 'glow' });
    for (let i = 0; i < 13; i++) { const a = (i / 12) * Math.PI - 0.0, long = i % 2 ? 0.4 : 0.72; sun.add(cone(0.1, long, 4), '#ffb43c', { at: [Math.cos(a) * (1.2 + long / 2), Math.sin(a) * (1.2 + long / 2), 0], rot: [0, 0, a - Math.PI / 2], scale: [1, 1, 0.45], top: '#fff6c8', finish: 'glow' }); }
    kit.include(sun, { at: [0, 0.35, 0.95], rot: [0.12, 0, 0] });
  },
  wizard(kit) {
    const cloth = '#3a3f9a', light = '#7a7ae0';
    kit.add(lathe([[0.9, 0], [1.4, -0.04], [1.85, 0.05]], 32), cloth, { finish: 'cloth', top: light });
    kit.add(limb([[0, 0, 0], [0, 0.7, 0], [0.06, 1.5, 0.1], [0.3, 2.15, 0.3], [0.75, 2.4, 0.4]], [1.02, 0.8, 0.5, 0.25, 0.04], 24), cloth, { top: light });
    kit.add(ring(1.0, 0.09), GOLD, { at: [0, 0.14, 0], rot: tilt, finish: 'metal' });
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4, y = 0.45 + (i % 4) * 0.3, r = 0.98 - y * 0.36;
      kit.add(new THREE.OctahedronGeometry(1), '#ffe27a', { at: [Math.sin(a) * r, y, -Math.cos(a) * r], scale: 0.1, finish: 'glow' });
    }
  },
  pirate(kit) {
    const felt = '#2b2933';
    kit.add(lathe([[1.0, 0], [1.0, 0.4], [0.8, 0.75], [0.001, 0.85]], 28), felt, { top: '#4a4658', finish: 'cloth' });
    // A brim turned up in front and behind
    for (const s of [-1, 1]) {
      kit.add(limb([[-1.75, 0.12, s * 0.12], [-0.95, 0.45, s * 1.0], [0, 0.7, s * 1.2], [0.95, 0.45, s * 1.0], [1.75, 0.12, s * 0.12]], [0.1, 0.36, 0.55, 0.36, 0.1], 10), felt, { scale: [1, 1, 0.8], top: '#4a4658' });
      kit.add(limb([[-1.75, 0.2, s * 0.12], [-0.95, 0.82, s * 0.92], [0, 1.23, s * 1.0], [0.95, 0.82, s * 0.92], [1.75, 0.2, s * 0.12]], [0.05, 0.06, 0.06, 0.06, 0.05], 8), GOLD, { finish: 'metal' });
    }
    kit.add(ball(16, 12), '#fbf4e2', { at: [0, 0.78, -1.36], scale: [0.25, 0.23, 0.13] }).add(ball(8, 6), '#2b2933', { at: [0.1, 0.79, -1.49], scale: [0.06, 0.07, 0.03], mirror: true });
    for (const s of [-1, 1]) kit.add(limb([[-0.4, 0.55 - s * 0.12, -1.38], [0.4, 0.55 + s * 0.12, -1.38]], [0.06, 0.06], 8), '#fbf4e2');
  },
  santa(kit) {
    kit.add(limb([[0, 0.05, 0], [0, 0.7, 0], [0.15, 1.3, 0.15], [0.75, 1.55, 0.35], [1.3, 1.1, 0.45]], [1.0, 0.86, 0.58, 0.32, 0.12], 24), '#c4282c', { top: '#f0584a' });
    kit.add(ring(1.03, 0.24), '#fffaf0', { at: [0, 0.1, 0], rot: tilt }).add(ball(16, 12), '#fffaf0', { at: [1.36, 0.94, 0.46], scale: 0.32 });
  },
  bunny(kit) {
    kit.add(limb([[-1.02, -0.15, 0], [-0.75, 0.62, 0], [0, 0.95, 0], [0.75, 0.62, 0], [1.02, -0.15, 0]], [0.09, 0.09, 0.09, 0.09, 0.09], 8), '#f3ead2');
    kit.add(limb([[0.42, 0.75, 0], [0.55, 1.5, 0], [0.75, 2.5, 0.05]], [0.22, 0.34, 0.08], 14), '#f8f0e4', { mirror: true }).add(limb([[0.43, 0.95, -0.17], [0.55, 1.5, -0.23], [0.71, 2.25, -0.08]], [0.09, 0.18, 0.04], 10), '#f49ab4', { mirror: true });
  },
  pumpkin(kit) {
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      kit.add(ball(16, 12), '#d8641c', { at: [Math.sin(a) * 0.58, 0.62, Math.cos(a) * 0.58], rot: [0, a, 0], scale: [0.42, 0.72, 0.64], top: '#ffa83c', finish: 'gloss' });
    }
    kit.add(limb([[0, 1.2, 0], [0.05, 1.55, 0], [0.25, 1.78, 0.05]], [0.2, 0.12, 0.09], 8), '#4f6a2c', { top: '#8aa84a' });
    for (const s of [-1, 1]) kit.add(cone(0.19, 0.3, 3), '#ffe27a', { at: [s * 0.36, 0.82, -1.13], rot: [-0.1, s * -0.3, 0], scale: [1, 1, 0.4], finish: 'glow' });
    kit.add(limb([[-0.5, 0.5, -1.08], [-0.2, 0.36, -1.21], [0.2, 0.36, -1.21], [0.5, 0.5, -1.08]], [0.03, 0.09, 0.09, 0.03], 8), '#ffe27a', { finish: 'glow' });
  },
  chef(kit) {
    kit.add(rod(1.02, 0.98, 0.7, 28), '#f4efe4', { at: [0, 0.3, 0], top: '#ffffff' });
    for (let i = 0; i < 8; i++) kit.add(ball(16, 12), '#f4efe4', { at: [Math.sin(i * 0.785) * 0.72, 1.05, Math.cos(i * 0.785) * 0.72], scale: [0.55, 0.52, 0.55], top: '#ffffff' });
    kit.add(ball(18, 12), '#ffffff', { at: [0, 1.25, 0], scale: [0.85, 0.5, 0.85] });
  },
  miner(kit) {
    kit.add(lathe([[1.32, -0.04], [1.06, 0.03], [1.03, 0.4], [0.82, 0.82], [0.4, 1.06], [0.001, 1.1]], 28), '#e8a02c', { top: '#ffd87a', finish: 'gloss' });
    kit.add(limb([[0, 0.08, 1.1], [0, 0.8, 0.8], [0, 1.14, 0], [0, 0.8, -0.8], [0, 0.55, -1.0]], [0.12, 0.13, 0.13, 0.13, 0.12], 10), '#c47a1c', { top: '#f0b04a', finish: 'gloss' });
    // The lamp shines ahead
    kit.add(rod(0.34, 0.28, 0.28, 18), '#5a5f6a', { at: [0, 0.5, -1.05], rot: [-Math.PI / 2, 0, 0], finish: 'metal' }).add(ball(18, 10), '#fff2b0', { at: [0, 0.5, -1.2], scale: [0.28, 0.28, 0.1], top: '#ffffff', finish: 'glow' });
  },
  froghood(kit) {
    // Sits like a cap, with two big eyes on top and a wide smile in front
    kit.add(lathe([[1.08, -0.2], [1.1, 0.25], [0.9, 0.75], [0.5, 1.02], [0.001, 1.1]], 30), '#4f9a3c', { top: '#b0e06a', finish: 'cloth' }).add(ring(1.08, 0.08), '#dff0a8', { at: [0, -0.16, 0], rot: tilt, finish: 'cloth' });
    kit.add(ball(20, 14), '#5fae44', { at: [0.52, 1.0, -0.42], scale: 0.4, top: '#b8e468', finish: 'cloth', mirror: true }).add(ball(18, 12), '#fffbe8', { at: [0.55, 1.05, -0.62], scale: [0.29, 0.29, 0.24], finish: 'gloss', mirror: true }).add(ball(12, 10), '#22301c', { at: [0.57, 1.07, -0.82], scale: [0.14, 0.15, 0.07], finish: 'gloss', mirror: true });
    kit.add(limb([[-0.72, 0.52, -0.84], [-0.35, 0.3, -1.06], [0, 0.25, -1.12], [0.35, 0.3, -1.06], [0.72, 0.52, -0.84]], [0.02, 0.05, 0.055, 0.05, 0.02], 8), '#2f5a24').add(ball(12, 8), '#f08a9a', { at: [0.76, 0.42, -0.84], scale: [0.14, 0.09, 0.05], mirror: true });
  },
  viking(kit) {
    kit.add(lathe([[1.04, -0.05], [1.02, 0.35], [0.78, 0.82], [0.35, 1.08], [0.001, 1.13]], 28), '#8a929c', { top: '#dce4ec', finish: 'metal' });
    kit.add(ring(1.04, 0.09), GOLD, { at: [0, 0.03, 0], rot: tilt, finish: 'metal' });
    for (let i = 0; i < 8; i++) kit.add(ball(8, 6), GOLD, { at: [Math.sin(i * 0.785) * 1.09, 0.03, Math.cos(i * 0.785) * 1.09], scale: 0.1, finish: 'metal' });
    kit.add(limb([[0.9, 0.35, 0], [1.5, 0.45, 0], [1.8, 1, 0], [1.7, 1.6, 0]], [0.24, 0.23, 0.15, 0.02], 12), '#e0d0a8', { top: '#fff6dc', mirror: true });
  },
};

function hat(name) {
  return (fit) => {
    const model = new Kit();
    HATS[name](model);
    const { y, z, size } = fit.hat;
    return new Kit().include(model, { at: [0, y, z], rot: [-0.1, 0, 0], scale: size });
  };
}

// Frames that follow the eyes of the hero.
function glasses(dark) {
  return ({ eyes: { x, y, z, size, turn } }) => {
    const kit = new Kit();
    const out = size * (dark ? 1.02 : 1.12);
    const at = [x + Math.sin(turn) * out, y, z - Math.cos(turn) * out];
    const rim = dark ? '#23222b' : GOLD;
    const r = size * 1.22;
    kit.add(ring(r, size * (dark ? 0.16 : 0.12)), rim, { at, rot: [0, -turn, 0], finish: dark ? 'gloss' : 'metal', mirror: true });
    if (dark) kit.add(ball(18, 12), '#2a2f45', { at, rot: [0, -turn, 0], scale: [r, r, size * 0.3], finish: 'gloss', top: '#5a6a9a', mirror: true });
    const inner = at[0] - r * Math.cos(turn), front = at[2] - r * Math.sin(turn);
    kit.add(limb([[-inner, y + size * 0.3, front], [0, y + size * 0.55, front - size * 0.35], [inner, y + size * 0.3, front]], [size * 0.13, size * 0.13, size * 0.13], 6), rim, { finish: dark ? 'gloss' : 'metal' });
    kit.add(limb([[at[0] + r * Math.cos(turn), y, at[2] + r * Math.sin(turn)], [x + size * 2, y + 0.01, z + 0.15], [x + size * 1.9, y, 0.06]], [size * 0.13, size * 0.12, size * 0.08], 6), rim, { finish: dark ? 'gloss' : 'metal', mirror: true });
    return kit;
  };
}

// Outlines for glasses, about 1 in size
const HEART = Array.from({ length: 28 }, (_, i) => {
  const a = (i / 28) * Math.PI * 2;
  return new THREE.Vector2(0.98 * Math.sin(a) ** 3, (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 15);
});
const STAR = Array.from({ length: 10 }, (_, i) => new THREE.Vector2(Math.sin((i / 10) * Math.PI * 2), Math.cos((i / 10) * Math.PI * 2)).multiplyScalar(i % 2 ? 0.62 : 1.25));

// Glasses in another shape, with coloured lenses
function funny(outline, rim, lens, shine) {
  return ({ eyes: { x, y, z, size, turn } }) => {
    const kit = new Kit(), out = size * 1.08, r = size * 1.3;
    const at = [x + Math.sin(turn) * out, y, z - Math.cos(turn) * out];
    const frame = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(outline.map((p) => new THREE.Vector3(p.x, p.y, 0)), true, 'catmullrom', 0.15), 60, 0.17, 6, true);
    const glass = new THREE.ExtrudeGeometry(new THREE.Shape(outline), { depth: 0.12, bevelEnabled: false }).translate(0, 0, -0.06);
    kit.add(frame, rim, { at, rot: [0, -turn, 0], scale: r, finish: 'gloss', mirror: true }).add(glass, lens, { at, rot: [0, -turn, 0], scale: r, top: shine, finish: 'gloss', mirror: true });
    const inner = at[0] - r * 0.8 * Math.cos(turn), front = at[2] - r * 0.8 * Math.sin(turn);
    kit.add(limb([[-inner, y + size * 0.2, front], [0, y + size * 0.45, front - size * 0.35], [inner, y + size * 0.2, front]], [size * 0.14, size * 0.14, size * 0.14], 6), rim, { finish: 'gloss' });
    return kit.add(limb([[at[0] + r * 0.9 * Math.cos(turn), y, at[2] + r * 0.9 * Math.sin(turn)], [x + size * 2, y + 0.01, z + 0.15], [x + size * 1.9, y, 0.06]], [size * 0.13, size * 0.12, size * 0.08], 6), rim, { finish: 'gloss', mirror: true });
  };
}

function monocle({ eyes: { x, y, z, size, turn } }) {
  const out = size * 1.12, r = size * 1.3, at = [x + Math.sin(turn) * out, y, z - Math.cos(turn) * out];
  const kit = new Kit().add(ring(r, size * 0.16), GOLD, { at, rot: [0, -turn, 0], finish: 'metal' });
  for (let i = 0; i < 9; i++) kit.add(ball(6, 5), GOLD, { at: [at[0] + r * 0.9 + Math.sin(i * 0.35) * size * 0.7, y - i * size * 0.4, at[2] + r * 0.5 + i * size * 0.12], scale: size * 0.14, finish: 'metal' });
  return kit;
}

function patch({ eyes: { x, y, z, size, turn } }) {
  const out = size * 1.0, at = [x + Math.sin(turn) * out, y, z - Math.cos(turn) * out];
  const kit = new Kit().add(ball(20, 12), '#23222b', { at, rot: [0, -turn, 0], scale: [size * 1.3, size * 1.35, size * 0.4], top: '#4a4658' });
  // The ribbon runs around the head, up on one side
  return kit.add(limb([[at[0] + size, y + size * 0.4, at[2] + size * 0.5], [x + size * 2, y + size * 0.6, z + 0.12], [x + size * 1.9, y + size * 0.7, 0.06]], [size * 0.16, size * 0.16, size * 0.1], 6), '#23222b')
    .add(limb([[at[0] - size * 0.9, y + size * 0.7, at[2]], [-x * 0.4, y + size * 1.75, z - size * 0.5], [-x - size * 1.4, y + size * 2, z + size * 1.4], [-x - size * 1.9, y + size * 1.7, 0.05]], [size * 0.16, size * 0.16, size * 0.16, size * 0.1], 6), '#23222b');
}

function medal({ neck: { y, r, front } }) {
  const kit = new Kit().add(ring(r, 0.024), '#2f5fb8', { at: [0, y, 0], rot: [Math.PI / 2 + 0.12, 0, 0] });
  kit.add(limb([[r * 0.55, y - 0.01, front * 0.8], [0.02, y - 0.17, front - 0.03]], [0.024, 0.024], 6), '#2f5fb8', { mirror: true });
  return kit.add(rod(0.085, 0.085, 0.025, 24), GOLD, { at: [0, y - 0.24, front - 0.04], rot: [Math.PI / 2, 0, 0], finish: 'metal' }).add(new THREE.OctahedronGeometry(1), '#fff0b0', { at: [0, y - 0.24, front - 0.055], scale: [0.045, 0.055, 0.016], finish: 'metal' });
}

function tie({ neck: { y, r, front } }) {
  const kit = new Kit().add(ring(r, 0.03), '#f8f4ea', { at: [0, y, 0], rot: [Math.PI / 2 + 0.12, 0, 0] }).add(ball(12, 8), '#3a7a4a', { at: [0, y - 0.02, front - 0.02], scale: [0.045, 0.045, 0.035] });
  for (let i = 0; i < 6; i++) kit.add(ball(10, 6), i % 2 ? '#f2c14e' : '#3a7a4a', { at: [0, y - 0.075 - i * 0.045, front - 0.025], scale: [0.036 + i * 0.006, 0.034, 0.02] });
  return kit;
}

function bell({ neck: { y, r, front } }) {
  const kit = new Kit().add(ring(r, 0.045), '#b8323a', { at: [0, y, 0], rot: [Math.PI / 2 + 0.12, 0, 0] });
  kit.add(ball(18, 14), GOLD, { at: [0, y - 0.09, front - 0.03], scale: 0.075, top: '#ffe89a', finish: 'metal' }).add(ring(0.075, 0.012), '#b8862c', { at: [0, y - 0.09, front - 0.03], rot: [Math.PI / 2, 0, 0], finish: 'metal' });
  return kit.add(ball(8, 6), '#3a2f2a', { at: [0, y - 0.13, front - 0.085], scale: 0.018 });
}

// A wreath of flowers from the oasis
function lei({ neck: { y, r, front } }) {
  const kit = new Kit(), colors = ['#ff5a8a', '#ffd23c', '#fff6ee', '#ff8a3c', '#c07ae8'];
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2, s = Math.sin(a), c = Math.cos(a), low = Math.max(0, c);
    const at = [s * r * 1.12, y - 0.02 - low * 0.08, -c * (c > 0 ? Math.max(r, -front) * 1.05 : r * 1.1)];
    for (let p = 0; p < 5; p++) kit.add(ball(7, 5), colors[i % 5], { at: [at[0] + Math.cos(p * 1.257) * 0.034 * Math.max(0.3, Math.abs(c)), at[1] + Math.sin(p * 1.257) * 0.034, at[2] + Math.cos(p * 1.257) * 0.034 * -s], scale: 0.026 });
    kit.add(ball(7, 5), i % 5 === 1 ? '#c4703c' : GOLD, { at: [at[0] * 1.06, at[1], at[2] * 1.06], scale: 0.022 });
  }
  return kit;
}

// A heavy chain of gold with a nugget
function chain({ neck: { y, r, front } }) {
  const kit = new Kit(), wide = Math.max(r, -front) * 1.06;
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * Math.PI * 2, low = Math.max(0, Math.cos(a)) ** 2;
    kit.add(ring(0.034, 0.013), GOLD, { at: [Math.sin(a) * r * 1.1, y - 0.01 - low * 0.13, -Math.cos(a) * (Math.cos(a) > 0 ? wide : r * 1.1)], rot: [i % 2 ? 1.2 : 0.2, -a, 0.5], order: 'YXZ', finish: 'metal' });
  }
  return kit.add(new THREE.IcosahedronGeometry(1), '#f0b83c', { at: [0, y - 0.21, -wide - 0.01], scale: [0.075, 0.085, 0.05], top: '#fff4b8', finish: 'metal' });
}

// A string of pearls from the grotto, the biggest one in front
function pearls({ neck: { y, r, front } }) {
  const kit = new Kit(), wide = Math.max(r, -front) * 1.08;
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * Math.PI * 2, c = Math.cos(a), low = Math.max(0, c) ** 2, size = 0.026 + low * 0.018;
    kit.add(ball(12, 9), i % 4 === 2 ? '#e8b8d8' : '#f0ece8', { at: [Math.sin(a) * r * 1.12, y - 0.01 - low * 0.12, -c * (c > 0 ? wide : r * 1.1)], scale: size, top: '#ffffff', finish: 'gloss' });
  }
  return kit.add(ball(16, 12), '#8ae0e0', { at: [0, y - 0.21, -wide - 0.005], scale: 0.055, top: '#f0ffff', finish: 'gloss' });
}

// A diving mask with one wide glass, and a tube that goes up beside the head
function snorkel({ eyes: { x, y, z, size, turn } }) {
  const front = z - size * 1.15, wide = x + size * 1.5, tall = size * 1.45, kit = new Kit();
  const at = (a) => { const px = Math.cos(a) * wide; return [px, y + Math.sin(a) * tall * (Math.abs(px) < x * 0.5 && Math.sin(a) < 0 ? 0.65 : 1), front + Math.sin(turn) * (Math.abs(px) / wide) ** 2 * size * 1.6]; };
  kit.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 18 }, (_, i) => new THREE.Vector3(...at((i / 18) * Math.PI * 2))), true), 54, size * 0.24, 8, true), '#ff8a1c', { top: '#ffc45a', finish: 'gloss' });
  for (const s of [-1, 1]) kit.add(ball(18, 12), '#3fb8d8', { at: [s * x * 0.95, y, front + Math.sin(turn) * size * 0.5], rot: [0, -s * turn * 0.7, 0], scale: [wide * 0.52, tall * 0.92, size * 0.22], top: '#d8fbff', finish: 'gloss' });
  kit.add(limb([[wide, y, front + Math.sin(turn) * size * 1.6], [x + size * 2, y + 0.02, z + 0.15], [x + size * 1.9, y + 0.02, 0.06]], [size * 0.22, size * 0.22, size * 0.18], 8), '#2b2933', { mirror: true });
  const out = x + size * 2.1;
  kit.add(limb([[out, y - size * 2.4, z + size * 1.2], [out + size * 0.3, y, z + size * 2], [out + size * 0.3, y + size * 3, z + size * 2.4], [out + size * 0.1, y + size * 4.4, z + size * 2.4]], [size * 0.3, size * 0.32, size * 0.32, size * 0.32], 10), '#ffd23c', { top: '#fff09a', finish: 'gloss' });
  return kit.add(rod(size * 0.42, size * 0.42, size * 0.9, 12), '#e8402c', { at: [out + size * 0.1, y + size * 4.6, z + size * 2.4], finish: 'gloss' }).add(ring(size * 0.4, size * 0.16), '#2b2933', { at: [out + size * 0.3, y, z + size * 2], rot: [Math.PI / 2, 0, 0] });
}

// Round goggles on a strap
function goggles({ eyes: { x, y, z, size, turn } }) {
  const out = size * 0.95, r = size * 1.28, at = [x + Math.sin(turn) * out, y, z - Math.cos(turn) * out], rot = [0, -turn, 0];
  const kit = new Kit().add(ring(r, size * 0.3), '#7a4a2c', { at, rot, finish: 'gloss', mirror: true }).add(ring(r * 0.98, size * 0.12), GOLD, { at: [at[0] + Math.sin(turn) * size * 0.25, y, at[2] - Math.cos(turn) * size * 0.25], rot, finish: 'metal', mirror: true });
  kit.add(ball(18, 12), '#2f9a8a', { at, rot, scale: [r, r, size * 0.35], top: '#b8fff0', finish: 'gloss', mirror: true });
  const inner = at[0] - r * Math.cos(turn), front = at[2] - r * Math.sin(turn);
  kit.add(limb([[-inner, y, front], [0, y + size * 0.1, front - size * 0.3], [inner, y, front]], [size * 0.18, size * 0.2, size * 0.18], 8), '#7a4a2c', { finish: 'gloss' });
  return kit.add(limb([[at[0] + r * Math.cos(turn), y, at[2] + r * Math.sin(turn)], [x + size * 2, y + 0.02, z + 0.15], [x + size * 1.9, y + 0.02, 0.06]], [size * 0.26, size * 0.28, size * 0.24], 8), '#4a3226', { mirror: true });
}

function bow({ neck: { y, front } }) {
  const kit = new Kit();
  const at = (x, up = 0) => [x, y + up, front];
  kit.add(cone(0.075, 0.13, 10), '#d8405a', { at: at(0.075), rot: [0, 0, Math.PI / 2], scale: [1, 1, 0.55], top: '#f07a8c', mirror: true });
  kit.add(ball(12, 8), '#b02c46', { at: at(0), scale: [0.032, 0.036, 0.034] });
  for (const up of [-0.025, 0.03]) kit.add(ball(8, 6), '#fff4e0', { at: [0.1, y + up, front - 0.034], scale: 0.012, mirror: true });
  return kit;
}

function scarf({ neck: { y, r, front } }) {
  const kit = new Kit();
  const stripe = ['#c43c4a', '#f3ead2'];
  for (let i = 0; i < 14; i++) kit.add(ring(r, 0.07, (Math.PI * 2) / 14 + 0.02), stripe[i % 2], { at: [0, y, 0], rot: [Math.PI / 2 + 0.12, 0, (i / 14) * Math.PI * 2], order: 'XYZ' });
  for (let i = 0; i < 6; i++) kit.add(ball(12, 8), stripe[i % 2], { at: [0.12 + i * 0.006, y - 0.05 - i * 0.055, front + 0.03 - i * 0.004], rot: [0.05, 0, 0.1], scale: [0.066, 0.036, 0.028] });
  return kit;
}

// What the goblins in the snow wear: a warm coat that hangs from a thick collar of fur, open in front
function coat({ neck: { y, r, front } }) {
  const kit = new Kit(), wide = Math.max(r, -front * 0.95), low = y * 0.36, gap = 0.55;
  const skirt = (more) => new THREE.LatheGeometry([[wide * 2.05 + more, low], [wide * 1.95 + more, y * 0.6], [wide * 1.75 + more, y * 0.82], [wide * 1.1 + more, y + 0.01]].map(([a, b]) => new THREE.Vector2(a, b)), 22, Math.PI + gap / 2, Math.PI * 2 - gap);
  kit.add(skirt(0.012), '#7a4a34', { top: '#a8704a', finish: 'cloth' }).add(skirt(-0.012), '#e8dcc8', { finish: 'cloth' });
  const fur = (x, up, z, s) => kit.add(ball(9, 7), '#f6f0e4', { at: [x, up, z], scale: [s, s * 0.9, s], finish: 'cloth', top: '#ffffff' });
  for (let i = 0; i < 15; i++) { const a = (i / 15) * Math.PI * 2; fur(Math.sin(a) * wide * 1.12, y + 0.015, -Math.cos(a) * wide * 1.12, 0.066); }
  for (let i = 0; i <= 24; i++) { const a = Math.PI + gap / 2 + (i / 24) * (Math.PI * 2 - gap); fur(Math.sin(a) * wide * 2.08, low, Math.cos(a) * wide * 2.08, 0.05); }
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const t = i / 6, a = Math.PI + (s * gap) / 2, k = wide * (2.05 - 0.9 * t ** 2); fur(Math.sin(a) * k, low + (y - low) * t, Math.cos(a) * k, 0.042); }
  return kit;
}

// slot: hat, face, neck or trail. One of each can be worn. Trails are drawn by effects.js.
export const ITEMS = [
  { id: 'party', slot: 'hat', icon: '🎉', price: 20, build: hat('party') },
  { id: 'flowers', slot: 'hat', icon: '🌸', price: 25, build: hat('flowers') },
  { id: 'cowboy', slot: 'hat', icon: '🤠', price: 40, build: hat('cowboy') },
  { id: 'tophat', slot: 'hat', icon: '🎩', price: 60, build: hat('tophat') },
  { id: 'crown', slot: 'hat', icon: '👑', price: 120, build: hat('crown') },
  { id: 'halo', slot: 'hat', icon: '☀️', price: 2000, build: hat('halo') },
  { id: 'bunny', slot: 'hat', icon: '🐰', price: 30, build: hat('bunny') },
  { id: 'chef', slot: 'hat', icon: '🍳', price: 35, build: hat('chef') },
  { id: 'santa', slot: 'hat', icon: '🎅', price: 45, build: hat('santa') },
  { id: 'pumpkin', slot: 'hat', icon: '🎃', price: 50, build: hat('pumpkin') },
  { id: 'pirate', slot: 'hat', icon: '🏴‍☠️', price: 70, build: hat('pirate') },
  { id: 'viking', slot: 'hat', icon: '🪓', price: 80, build: hat('viking') },
  { id: 'miner', slot: 'hat', icon: '⛑️', price: 65, build: hat('miner') },
  { id: 'froghood', slot: 'hat', icon: '🐸', price: 55, build: hat('froghood') },
  { id: 'wizard', slot: 'hat', icon: '🧙', price: 90, build: hat('wizard') },
  { id: 'glasses', slot: 'face', icon: '👓', price: 20, build: glasses(false) },
  { id: 'shades', slot: 'face', icon: '🕶️', price: 35, build: glasses(true) },
  { id: 'patch', slot: 'face', icon: '🦜', price: 25, build: patch },
  { id: 'monocle', slot: 'face', icon: '🧐', price: 30, build: monocle },
  { id: 'heartglasses', slot: 'face', icon: '😍', price: 45, build: funny(HEART, '#e83a6a', '#ff9ab8', '#ffe0ea') },
  { id: 'starglasses', slot: 'face', icon: '🤩', price: 55, build: funny(STAR, '#e8a41c', '#ffe27a', '#fffbe0') },
  { id: 'goggles', slot: 'face', icon: '🥽', price: 50, build: goggles },
  { id: 'snorkel', slot: 'face', icon: '🤿', price: 40, build: snorkel },
  { id: 'bow', slot: 'neck', icon: '🎀', price: 15, build: bow },
  { id: 'scarf', slot: 'neck', icon: '🧣', price: 30, build: scarf },
  { id: 'bell', slot: 'neck', icon: '🔔', price: 20, build: bell },
  { id: 'tie', slot: 'neck', icon: '👔', price: 25, build: tie },
  { id: 'lei', slot: 'neck', icon: '🌺', price: 40, build: lei },
  { id: 'medal', slot: 'neck', icon: '🏅', price: 60, build: medal },
  { id: 'chain', slot: 'neck', icon: '⛓️', price: 75, build: chain },
  { id: 'pearls', slot: 'neck', icon: '📿', price: 50, build: pearls },
  { id: 'leaves', slot: 'trail', icon: '🍂', price: 30 },
  { id: 'stars', slot: 'trail', icon: '✨', price: 50 },
  { id: 'hearts', slot: 'trail', icon: '💕', price: 50 },
  { id: 'rainbow', slot: 'trail', icon: '🌈', price: 80 },
  { id: 'daisies', slot: 'trail', icon: '🌼', price: 35 },
  { id: 'snow', slot: 'trail', icon: '❄️', price: 40 },
  { id: 'notes', slot: 'trail', icon: '🎵', price: 45 },
  { id: 'flames', slot: 'trail', icon: '🔥', price: 60 },
  { id: 'bolts', slot: 'trail', icon: '⚡', price: 70 },
  { id: 'coins', slot: 'trail', icon: '🪙', price: 75 },
  { id: 'bubbles', slot: 'trail', icon: '🫧', price: 55 },
];

// Clothes that only villagers have. Nobody sells them.
const CLOTHES = [{ id: 'coat', slot: 'neck', build: coat }, { id: 'furhat', slot: 'hat', build: hat('furhat') }];

export const itemById = (id) => [...ITEMS, ...CLOTHES].find((item) => item.id === id);
/** For the goods on the shop's stall. */
export const hatKit = (name) => {
  const kit = new Kit();
  HATS[name](kit);
  return kit;
};
