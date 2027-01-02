// The four player characters. Each one faces -Z with its feet at y = 0; +X is its right-hand side.
// A builder sculpts the body in one piece over a set of bones, and adds small rigid things (eyes, buckles, claws,
// feathers) to single bones. Everything is drawn in the same space, arms held out to the sides. rig.js moves it.
import { bodyOf, dressedOf } from './bodies.js';
import { bareFoot, clothe, trappings } from './clothes.js';
import * as THREE from 'three';
import { DETAILED } from './look.js';
import { Kit, ball, box, cone, limb, plume, ring, rod } from './kit.js';
import { mix, noise, random, smooth } from './noise.js';
import { Clay } from './sculpt.js';
import { bombKit } from './shots.js';
import { WRIST } from './gear.js';

// moves: an emoji for each thing the hero does with the bottom, left and right buttons, shown on screen. The rules are in sim.js.
export const HEROES = [
  { name: 'Blinx', color: '#f0693c', moves: ['⏫', '⚔️', '🔥'], build: blinx }, // kobold
  { name: 'Sledge', color: '#b06cff', moves: ['🪽', '🔨', '⚡'], build: sledge }, // owlin
  { name: 'Gimpers', color: '#d3cf45', moves: ['🌀', '🎯', '💣'], build: gimpers }, // goblin
  { name: 'Muddletop', color: '#3fc4b6', moves: ['🐇', '✨', '🛡️'], build: muddletop }, // gnome
];

// Players keep their own colour, whichever hero they play. Two can play the same one.
export const PLAYER_COLORS = HEROES.map((hero) => hero.color);

const built = [];
/** What hero number `index` is made of, in their own clothes or in those called `wear`. The parts are shared, so nobody may change them. */
export const modelOf = (index, wear = null) => (built[wear ? `${index} ${wear}` : index] ??= HEROES[index].build({ ...HEROES[index], wear }));

const LEATHER = '#6b4329', DARK_LEATHER = '#432a1c', STEEL = '#c3cbd6', IRON = '#9aa3b0', BRASS = '#d9a441', BRONZE = '#b8793c', BONE = '#efe3c8';

const feather = plume();
const flatPlume = plume(0.02);
const paintTo = (hex) => { const to = new THREE.Color(hex); return (c, amount) => c.lerp(to, Math.min(1, Math.max(0, amount))); };

/** A kit drawn for a hanging arm, turned out to where the arm is while sculpting. */
const onArm = (kit, at, angle) => new Kit().include(kit, { at, rot: [0, 0, angle] });

/** A closed hand around a grip. at: the wrist, (dx, dy): which way the arm points. The back of the hand is towards +z, and the grip runs between palm and fingers. */
export function fist(clay, layer, bone, [x, y, z], [dx, dy], size, options = {}) {
  const at = (along, out, front) => [x + (dx * (along - 0.24) - dy * out) * size, y + (dy * (along - 0.24) + dx * out) * size, z + (front + 0.56) * size], turn = { rot: [0, 0, Math.atan2(dy, dx)], mirror: true, ...options }, more = { mirror: true, ...options };
  layer.limb(bone, [[x, y, z], at(0.45, 0, -0.1)], [size * 0.56, size * 0.55], { blend: size * 0.4, ...more })
    .blob(bone, at(0.82, 0, 0.0), [size * 0.72, size * 0.84, size * 0.36], { blend: size * 0.3, ...turn })
    .blob(bone, at(0.5, 0.5, -0.24), [size * 0.46, size * 0.32, size * 0.34], { blend: size * 0.25, ...turn }).blob(bone, at(0.5, -0.45, -0.2), [size * 0.42, size * 0.32, size * 0.32], { blend: size * 0.25, ...turn });
  for (let i = 0; i < 4; i++) {
    const k = (i - 1.5) * 0.43, long = [0.02, 0.1, 0.13, 0][3 - i], r = [0.22, 0.24, 0.245, 0.235][i];
    layer.limb(bone, [at(1.22, k, -0.02), at(1.54 + long, k, -0.32), at(1.47 + long, k * 0.97, -0.78), at(1.04, k * 0.95, -0.92), at(0.82, k * 0.95, -0.66)], [r * 1.08, r * 1.04, r, r * 0.95, r * 0.8].map((v) => v * size), { blend: size * 0.075, per: 3, ...more });
  }
  layer.limb(bone, [at(0.42, 0.62, -0.2), at(0.76, 0.88, -0.55), at(1.02, 0.66, -0.98), at(1.14, 0.3, -1.12)], [size * 0.3, size * 0.27, size * 0.25, size * 0.2], { blend: size * 0.1, per: 3, ...more });
}

// An eye with a pupil and a highlight, looking forward and slightly outward. The lid gives it an expression.
export function eyes(kit, { x, y, z, size, iris, white, pupil = [0.45, 0.6], lid, lidOpen = 0.35, lidTilt = 0.25, turn = 0.25, glowing = false }) {
  const out = (d) => [x + Math.sin(turn) * d, z - Math.cos(turn) * d];
  const put = (geometry, color, d, dy, scale, finish) => {
    const [px, pz] = out(d);
    kit.add(geometry, color, { at: [px, y + dy, pz], rot: [0, -turn, 0], scale, finish, mirror: true });
  };
  put(ball(20, 14), white ?? iris, 0, 0, size, 'gloss');
  if (white) put(ball(18, 12), iris, size * 0.5, 0, [size * 0.7, size * 0.74, size * 0.54], glowing ? 'glow' : 'gloss');
  put(ball(14, 10), '#15121a', size * 0.74, 0, [size * pupil[0], size * pupil[1], size * 0.36], 'gloss');
  const [hx, hz] = out(size * 0.98);
  for (const s of [-1, 1]) {
    kit.add(ball(8, 6), '#ffffff', { at: [s * hx + size * 0.2, y + size * 0.3, hz], scale: [size * 0.16, size * 0.16, size * 0.08], finish: 'glow' });
  }
  if (lid) {
    kit.add(new THREE.SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), lid,
      { at: [x, y + size * 0.06, z], rot: [lidOpen, -turn, lidTilt], scale: size * 1.14, mirror: true });
  }
}

/**
 * Rows of overlapping feathers, scales or rags around a body.
 * Each row: { y, rx, rz, count, length, width, flare }. from/to: angles covered, 0 is the front.
 */
function plumage(kit, rows, colors, { from = -Math.PI, to = Math.PI, z = 0, top, seed = 1, geometry = feather, ragged = 0, finish = 'cloth' } = {}) {
  const rand = random(seed);
  rows.forEach(({ y, rx, rz, count, length, width, flare = 0.25 }, row) => {
    for (let i = 0; i < count; i++) {
      const a = from + ((i + 0.5 + (row % 2) * 0.5) / count) * (to - from);
      if (a > to) continue;
      const l = length * (1 - ragged * rand()) * (0.92 + rand() * 0.16);
      kit.add(geometry, colors[Math.floor(rand() * colors.length)], {
        at: [Math.sin(a) * rx, y, z - Math.cos(a) * rz], rot: [flare, -a, (rand() - 0.5) * 0.12], order: 'YXZ',
        scale: [width, l, l * 0.6], finish, skin: geometry === feather || geometry === flatPlume ? 'vane' : undefined, top });
    }
  });
}

export function belt(kit, y, radius, depth = 1, color = DARK_LEATHER) {
  kit.add(ring(radius, 0.036), color, { at: [0, y, 0], rot: [Math.PI / 2, 0, 0], scale: [1, depth, 1.6] });
}

export function pouch(kit, at, size = 0.09, turn = 0) {
  kit.add(box(), LEATHER, { at, rot: [0, turn, 0], scale: [size * 1.8, size * 1.9, size * 1.1], top: '#8a5a38' });
  kit.add(ball(14, 8), DARK_LEATHER, { at: [at[0], at[1] + size * 0.75, at[2]], rot: [0, turn, 0], scale: [size * 1.05, size * 0.55, size * 0.75] });
  kit.add(ball(8, 6), BRASS, { at: [at[0] - Math.sin(turn) * size * 0.72, at[1] + size * 0.35, at[2] - Math.cos(turn) * size * 0.72], scale: size * 0.18, finish: 'metal' });
}

/** Shut eyes, shown for a blink and when a blow lands. */
export function closedLids({ x, y, z, size, turn }, color) {
  return new Kit()
    .add(ball(20, 14), color, { at: [x, y, z], rot: [0, -turn, 0], scale: size * 1.19, mirror: true })
    .add(limb([-0.8, 0, 0.8].map((s) => { const a = turn + s * 0.8; return [x + Math.sin(a) * size * 1.18, y - size * (0.32 - Math.abs(s) * 0.2), z - Math.cos(a) * size * 1.18]; }), [size * 0.05, size * 0.08, size * 0.05], 6), '#2a1a16', { mirror: true });
}

const kitsOf = ({ chest, hips, arm }) => ({ chest, hips, ...(arm ? { armR: arm } : {}) });

// ---------------------------------------------------------------- Blinx the kobold

/**
 * A plainer body for one of the many relatives of hero number `index`: { clay, geometry, rigid, lids, fit, ... }.
 * The same one is dyed and dressed for each of them.
 */
export function sculpt(index) {
  return (relatives[index] ??= HEROES[index].build({ ...HEROES[index], coarse: DETAILED ? 1.6 : 1.7 }));
}
const relatives = [];
/** Whether a body gets the ornaments of the detailed look: the heroes do, their relatives don't. */
const rich = (coarse) => DETAILED && coarse === 1;
const named = (name, coarse) => (coarse > 1 ? `${name} folk` : name);

function blinx({ color, coarse = 1, wear = null }) {
  const SCALE = '#c04a2c', LIGHT = '#ee8a52', DARK = '#7d2a20', BELLY = '#f3d49c';
  const S = [0.19, 1.05, 0.0], E = [0.36, 0.88, 0.04], W = [0.52, 0.72, 0.0];
  const clay = new Clay({
    hips: { at: [0, 0.62, 0.02] }, chest: { at: [0, 0.82, 0.02], parent: 'hips' }, head: { at: [0, 1.22, -0.03], parent: 'chest' },
    armR: { at: S, parent: 'chest' }, foreR: { at: E, parent: 'armR' }, handR: { at: W, parent: 'foreR' },
    legR: { at: [0.115, 0.6, 0.02], parent: 'hips' }, shinR: { at: [0.135, 0.34, -0.05], parent: 'legR' }, footR: { at: [0.135, 0.09, 0.03], parent: 'shinR' },
    tail1: { at: [0, 0.6, 0.12], parent: 'hips' }, tail2: { at: [0, 0.5, 0.36], parent: 'tail1' }, tail3: { at: [0, 0.44, 0.6], parent: 'tail2' }, tail4: { at: [0, 0.48, 0.84], parent: 'tail3' },
    scarf1: { at: [0.05, 1.1, 0.15], parent: 'chest' }, scarf2: { at: [0.07, 0.93, 0.24], parent: 'scarf1' },
  }, undefined, coarse);
  const belly = paintTo(BELLY), dark = paintTo(DARK);
  const skin = clay.layer({ color: SCALE, grain: 'scales', blend: 0.07, paint(p, n, c) {
    // A pale, banded underside from the throat to the tail
    const under = p.z < 0.12 && p.y > 0.42 ? smooth(0.125, 0.085, Math.abs(p.x)) * smooth(0.15, -0.35, n.z) * smooth(1.27, 1.2, p.y) : 0;
    belly(c, under * (0.94 - 0.3 * smooth(0.35, 0.95, Math.sin(p.y * 92))));
    if (p.z > 0.2) belly(c, smooth(-0.35, -0.75, n.y) * 0.8);
    dark(c, smooth(0.35, 0.9, n.z) * smooth(0.14, 0, Math.abs(p.x)) * 0.5); // along the spine
  } });
  skin.blob('hips', [0, 0.63, 0.02], [0.16, 0.13, 0.145])
    .blob('hips', [0, 0.76, 0], [0.142, 0.14, 0.135])
    .blob('chest', [0, 0.95, 0.0], [0.19, 0.15, 0.15], { top: LIGHT })
    .limb(['chest', 'chest', 'head'], [[0, 1.0, 0.02], [0, 1.12, 0.03], [0, 1.27, -0.01]], [0.12, 0.085, 0.09]);
  const body = skin.shapes.length;
  skin.limb(['chest', 'armR', 'armR', 'foreR', 'foreR'], [[0.13, 1.08, 0], S, [0.31, 0.93, 0.04], [0.41, 0.83, 0.035], W], [0.075, 0.078, 0.06, 0.058, 0.04], { mirror: true })
    .limb(['hips', 'legR', 'legR', 'shinR', 'shinR'], [[0.08, 0.66, 0.02], [0.125, 0.55, 0.0], [0.135, 0.38, -0.055], [0.135, 0.29, -0.02], [0.135, 0.1, 0.04]], [0.1, 0.115, 0.078, 0.06, 0.04], { mirror: true, top: LIGHT })
    .limb('footR', [[0.135, 0.09, 0.04], [0.14, 0.055, -0.06], [0.142, 0.04, -0.15]], [0.045, 0.05, 0.04], { mirror: true })
    .limb('footR', [[0.12, 0.05, -0.08], [0.085, 0.035, -0.19]], [0.036, 0.03], { mirror: true, blend: 0.025 })
    .limb('footR', [[0.15, 0.05, -0.08], [0.2, 0.035, -0.18]], [0.036, 0.03], { mirror: true, blend: 0.025 })
    .limb('footR', [[0.14, 0.05, -0.1], [0.143, 0.035, -0.215]], [0.036, 0.03], { mirror: true, blend: 0.025 })
    .limb(['hips', 'tail1', 'tail2', 'tail3', 'tail4', 'tail4'], [[0, 0.65, 0.05], [0, 0.6, 0.18], [0, 0.49, 0.38], [0, 0.44, 0.6], [0, 0.48, 0.84], [0, 0.58, 1.04]], [0.13, 0.115, 0.088, 0.06, 0.036, 0.008], { top: LIGHT });
  // Head: a long, soft snout, cheeks and heavy brows
  skin.blob('head', [0, 1.385, -0.0], [0.17, 0.15, 0.175], { top: LIGHT })
    .limb('head', [[0, 1.37, -0.08], [0, 1.355, -0.24], [0, 1.345, -0.37]], [0.135, 0.098, 0.068], { top: LIGHT, blend: 0.08 })
    .limb('head', [[0, 1.3, -0.04], [0, 1.285, -0.2], [0, 1.285, -0.33]], [0.105, 0.075, 0.048], { color: BELLY, blend: 0.03 })
    .blob('head', [0.105, 1.335, -0.05], [0.075, 0.075, 0.09], { mirror: true })
    .limb('head', [[0.065, 1.44, -0.19], [0.12, 1.475, -0.12], [0.155, 1.45, -0.02]], [0.03, 0.042, 0.03], { color: DARK, top: LIGHT, mirror: true, blend: 0.045 })
    .blob('head', [0.036, 1.375, -0.405], [0.026, 0.022, 0.03], { mirror: true, blend: 0.03, color: LIGHT })
    .blob('head', [0.1, 1.405, -0.155], 0.05, { cut: true, mirror: true, blend: 0.03 });
  fist(clay, skin, 'handR', W, [0.7, -0.71], 0.05);

  const fit = { S, E, W, lx: 0.12, x: 0.135, hips: 0.62, sh: 1.05, sw: 0.19, t: 1.06, L: 0.6, a1: 1.22, l1: 1.25, tt: 1.15, k: 1, dz: 0.016, feet: 'claw' }, skins = clay.layers.length, other = wear && trappings(wear, skin, fit); let jerkin = skin;
  if (wear) clothe(clay, skin, fit, wear); else {
  // Clothes: short trousers, an open jerkin with a flared hem, wraps and a scarf
  const chestOnly = skin.shapes.map((_, i) => i).filter((i) => i >= body - 1);
  clay.layer({ color: '#4d4658', grain: 'cloth', blend: 0.06, inside: (x, y, z) => Math.max(y - 0.68, 0.4 + Math.sin(x * 60 + z * 40) * 0.008 - y) })
    .blob('hips', [0, 0.63, 0.02], [0.18, 0.12, 0.165])
    .limb(['hips', 'legR', 'legR'], [[0.08, 0.64, 0.02], [0.125, 0.55, 0.0], [0.138, 0.36, -0.05]], [0.115, 0.138, 0.112], { mirror: true });
  jerkin = clay.layer({ color: '#7a4c2e', top: '#8f5d3a', grain: 'leather', blend: 0.05, inside: (x, y, z) => Math.max(y - 1.09, 0.68 - y, z < 0 ? 0.055 + (y - 0.68) * 0.13 - Math.abs(x) : -1) });
  jerkin.over(skin, 0.024, chestOnly);
  clay.layer({ color: '#6b4329', grain: 'leather' }).drape([[0.71, 0.195, 0.18], [0.6, 0.262, 0.23], [0.46, 0.315, 0.275]], {
    folds: 9, deep: 0.03, thick: 0.0195, z: 0.01, top: '#8f5d3a', hem: (a) => 0.035 * Math.abs(Math.sin(a * 5.5)), open: (a) => (0.42 - Math.abs(a)) * 0.2,
    bones: (x, y) => { const k = smooth(0.68, 0.46, y) * smooth(0.02, 0.14, Math.abs(x)) * 0.55; return [['hips', 1 - k], [x > 0 ? 'legR' : 'legL', k]]; },
  });
  clay.layer({ color: '#d8c39a', grain: 'cloth', blend: 0.012 })
    .limb('shinR', [[0.135, 0.245, 0.0], [0.135, 0.13, 0.035]], [0.066, 0.056], { mirror: true })
    .limb('foreR', [[0.41, 0.83, 0.035], [0.49, 0.75, 0.01]], [0.068, 0.054], { mirror: true, color: '#6b4329', top: '#8a5a38' });
  const scarf = clay.layer({ color, grain: 'cloth', blend: 0.03, top: '#ff8a5a' });
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2, b = ((i + 1.3) / 12) * Math.PI * 2;
    const at = (t) => [Math.sin(t) * 0.125, 1.115 + Math.sin(t * 3) * 0.012 - Math.cos(t) * 0.028, -Math.cos(t) * 0.12 + 0.02];
    scarf.limb('chest', [at(a), at((a + b) / 2), at(b)], [0.044, 0.05, 0.044], { blend: 0.02 });
  }
  scarf.limb(['scarf1', 'scarf1', 'scarf2', 'scarf2'], [[0.04, 1.11, 0.14], [0.055, 1.02, 0.2], [0.075, 0.88, 0.26], [0.09, 0.72, 0.33]], [0.03, 0.055, 0.065, 0.05], { flat: 0.32 })
    .limb(['scarf1', 'scarf2', 'scarf2'], [[0.02, 1.11, 0.14], [-0.03, 0.97, 0.22], [-0.05, 0.83, 0.27]], [0.03, 0.05, 0.045], { flat: 0.32 });
  }

  const head = new Kit();
  // Horns with growth rings, a frill behind the jaw, and spines down the neck
  head.add(limb([[0.085, 1.5, 0.02], [0.135, 1.62, 0.1], [0.155, 1.71, 0.24], [0.13, 1.72, 0.38], [0.11, 1.68, 0.46]], [0.05, 0.043, 0.032, 0.018, 0.004]), '#5a4338', { top: BONE, mirror: true });
  for (const [x, y, z, r] of [[0.1, 1.54, 0.045, 0.05], [0.118, 1.583, 0.072, 0.047], [0.134, 1.623, 0.108, 0.043], [0.145, 1.656, 0.15, 0.039]]) head.add(ring(r, 0.007), '#4a362c', { at: [x, y, z], rot: [0.95, 0.35, 0], mirror: true });
  for (const [y, l, up] of [[1.41, 0.17, 0.5], [1.35, 0.19, 0.12], [1.29, 0.14, -0.25]]) {
    head.add(limb([[0.13, y, 0.05], [0.14 + l * 0.6, y + up * 0.07, 0.12], [0.14 + l, y + up * 0.2, 0.2]], [0.034, 0.02, 0.003], 8), DARK, { top: LIGHT, mirror: true });
  }
  for (let i = 0; i < 5; i++) {
    const a = i * 0.4;
    head.add(cone(0.026, 0.12 - i * 0.012, 6), DARK, { at: [0, 1.385 + Math.cos(a) * 0.17, Math.sin(a) * 0.195], rot: [a + 0.35, 0, 0], top: LIGHT });
  }
  // Mouth line, nostrils and teeth
  const side = (y, z) => Clay.onto(skin, [0.4, y, z], [-1, 0, 0], 0.001);
  head.add(limb([[0.0, 1.312, -0.425], side(1.312, -0.38), side(1.318, -0.3), side(1.312, -0.21), side(1.318, -0.13), side(1.345, -0.085)], [0.005, 0.0055, 0.006, 0.006, 0.006, 0.003], 6), '#4a1712', { mirror: true });
  for (const [z, l] of [[-0.36, 0.045], [-0.28, 0.03], [-0.2, 0.036]]) { const [x, y] = side(1.31, z); head.add(cone(0.011, l, 7), BONE, { at: [x - 0.002, y - l * 0.35, z], rot: [Math.PI, 0, 0], mirror: true }); }
  if (rich(coarse)) for (const [y, z, k] of [[1.6, 0.085, 0.046], [1.7, 0.21, 0.036]]) head.add(ring(k, 0.0085), BRASS, { at: [k > 0.04 ? 0.128 : 0.153, y, z], rot: [k > 0.04 ? 0.95 : 0.3, 0.35, 0], finish: 'metal', mirror: true });
  head.add(ball(10, 8), '#3a1210', { at: [0.043, 1.385, -0.43], scale: [0.011, 0.009, 0.008], mirror: true });
  eyes(head, { x: 0.105, y: 1.408, z: -0.13, size: 0.071, iris: '#ffc233', pupil: [0.2, 0.78], lid: SCALE, lidOpen: 0.42, lidTilt: 0.16, turn: 0.6 });

  const chest = new Kit()
    .add(limb([[-0.17, 1.09, -0.02], Clay.onto(jerkin, [-0.1, 1.02, -0.5], [0, 0, 1], 0.012), Clay.onto(skin, [0.0, 0.92, -0.5], [0, 0, 1], 0.03), Clay.onto(jerkin, [0.11, 0.8, -0.5], [0, 0, 1], 0.012), [0.185, 0.72, -0.05]], [0.02, 0.022, 0.022, 0.022, 0.02], 8), DARK_LEATHER, { scale: 1, finish: 'leather' })
    .add(limb([[-0.17, 1.09, 0], Clay.onto(jerkin, [-0.08, 1.0, 0.6], [0, 0, -1], 0.012), Clay.onto(jerkin, [0.06, 0.86, 0.6], [0, 0, -1], 0.012), [0.18, 0.74, 0.06]], [0.02, 0.022, 0.022, 0.02], 8), DARK_LEATHER, { finish: 'leather' });
  chest.add(ring(0.03, 0.009), BRASS, { at: Clay.onto(skin, [0.0, 0.92, -0.5], [0, 0, 1], 0.052), rot: [0, 0, 0.7], scale: [1.2, 0.9, 1], finish: 'metal' });
  // The rim of the jerkin, stitched
  for (let i = 0; i < 6; i++) {
    const y = 0.72 + i * 0.055, x = 0.075 + (y - 0.68) * 0.13;
    chest.add(ball(6, 4), '#e0c088', { at: Clay.onto(jerkin, [x + 0.012, y, -0.5], [0, 0, 1], 0.001), scale: [0.012, 0.004, 0.004], mirror: true });
  }
  const hips = new Kit();
  belt(hips, 0.69, 0.178, 0.92);
  hips.add(new THREE.TorusGeometry(0.036, 0.01, 6, 4), BRASS, { at: [0, 0.69, -0.182], rot: [0, 0, Math.PI / 4], finish: 'metal' });
  hips.add(ball(10, 8), color, { at: [0, 0.69, -0.182], scale: [0.018, 0.018, 0.01], finish: 'gloss' });
  pouch(hips, [0.19, 0.63, -0.09], 0.05, -1);
  pouch(hips, [-0.18, 0.62, 0.1], 0.046, 2);
  // Layered guard on the leading shoulder
  const guard = new Kit();
  for (let i = 0; i < 4; i++) {
    guard.add(new THREE.SphereGeometry(1, 20, 8, 0, Math.PI * 2, 0, Math.PI * 0.5), i % 2 ? '#8792a3' : IRON, { at: [-0.205 - i * 0.032, 1.055 - i * 0.034, 0], rot: [0, 0, 0.62 + i * 0.1], scale: [0.112 - i * 0.006, 0.074, 0.122 - i * 0.005], finish: 'metal' });
    guard.add(ball(8, 6), BRASS, { at: [-0.215 - i * 0.034, 1.088 - i * 0.034, -0.108 + i * 0.004], scale: 0.009, finish: 'metal' });
  }
  // Rims of gold on the guard, plates on the shins and cuffs, and runes along the blade
  if (DETAILED) for (let i = 0; i < 4; i++) guard.add(ring(1, 0.075), BRASS, { at: [-0.205 - i * 0.032, 1.055 - i * 0.034, 0], rot: [Math.PI / 2, 0.62 + i * 0.1, 0], scale: [0.112 - i * 0.006, 0.122 - i * 0.005, 0.1], finish: 'metal' });
  const plate = new Kit(), cuff = new Kit();
  if (rich(coarse)) {
    plate.add(new THREE.SphereGeometry(1, 16, 10, Math.PI, Math.PI), STEEL, { at: [0.135, 0.255, -0.035], rot: [0.2, 0, 0], scale: [0.06, 0.095, 0.05], finish: 'metal' })
      .add(limb([[0.135, 0.34, -0.082], [0.135, 0.255, -0.091], [0.135, 0.165, -0.05]], [0.004, 0.009, 0.004], 6), BRASS, { finish: 'metal' }).add(ball(10, 8), color, { at: [0.135, 0.305, -0.088], scale: 0.011, finish: 'glow' });
    for (const t of [0.12, 0.92]) cuff.add(ring(0.069 - t * 0.012, 0.0085), BRASS, { at: [0.41 + 0.08 * t, 0.83 - 0.08 * t, 0.035 - 0.025 * t], rot: [Math.PI / 2, 0.78, 0], finish: 'metal' });
  }
  const foot = new Kit();
  for (const [x, z, turn] of [[0.078, -0.212, 0.2], [0.143, -0.238, 0], [0.208, -0.2, -0.25]]) foot.add(limb([[x, 0.04, z], [x - turn * 0.05, 0.036, z - 0.03], [x - turn * 0.1, 0.014, z - 0.062]], [0.02, 0.016, 0.003], 8), BONE, { finish: 'gloss' });
  const spikes = (from, to, n, size) => {
    const kit = new Kit();
    for (let i = 0; i < n; i++) {
      const z = mix(from, to, i / n);
      const [, y] = Clay.onto(skin, [0, 1.2, z], [0, -1, 0]);
      kit.add(cone(0.024 * size * (1 - i * 0.06), 0.085 * size * (1 - i * 0.08), 5), DARK, { at: [0, y + 0.018 * size, z], rot: [0.35, 0, 0], scale: [0.6, 1, 1.3], top: LIGHT });
    }
    return kit;
  };

  // Two-handed longsword. The edge points up and down (local Y).
  const sword = new THREE.BufferGeometry();
  const cut = (z, k) => [[0, 0.058 * k, z], [0.016 * k, 0, z], [0, -0.058 * k, z], [-0.016 * k, 0, z]];
  const cuts = [cut(-0.12, 1), cut(-0.6, 0.88), cut(-1.02, 0.72), cut(-1.2, 0.02)];
  const faces = [];
  for (let i = 1; i < cuts.length; i++) {
    for (let e = 0; e < 4; e++) {
      const [p, q, r, s] = [cuts[i - 1][e], cuts[i - 1][(e + 1) % 4], cuts[i][(e + 1) % 4], cuts[i][e]];
      faces.push(...p, ...r, ...q, ...p, ...s, ...r);
    }
  }
  sword.setAttribute('position', new THREE.Float32BufferAttribute(faces, 3));
  sword.computeVertexNormals();
  const weapon = new Kit()
    .add(rod(0.021, 0.024, 0.3), DARK_LEATHER, { at: [0, 0, 0.09], rot: [Math.PI / 2, 0, 0], finish: 'leather' })
    .add(ball(16, 12), BRASS, { at: [0, 0, 0.27], scale: [0.036, 0.044, 0.036], finish: 'metal' })
    .add(ball(10, 8), color, { at: [0, 0, 0.3], scale: 0.018, finish: 'gloss' })
    .add(limb([[0, -0.2, -0.15], [0, -0.13, -0.1], [0, 0, -0.085], [0, 0.13, -0.1], [0, 0.2, -0.15]], [0.012, 0.021, 0.026, 0.021, 0.012], 10), BRASS, { finish: 'metal' })
    .add(ball(12, 8), BRASS, { at: [0, 0.205, -0.156], scale: 0.022, finish: 'metal' }).add(ball(12, 8), BRASS, { at: [0, -0.205, -0.156], scale: 0.022, finish: 'metal' })
    .add(ball(14, 10), color, { at: [0, 0, -0.09], scale: [0.032, 0.034, 0.034], finish: 'gloss' })
    .add(sword, STEEL, { finish: 'metal' })
    .add(box(), '#6f7a8a', { at: [0, 0, -0.46], scale: [0.034, 0.016, 0.62], finish: 'metal' });
  if (DETAILED) for (let i = 0; i < 6; i++) weapon.add(new THREE.OctahedronGeometry(1), '#ff9a4a', { at: [0.0095, 0, -0.22 - i * 0.088], scale: [0.0105, 0.009 + (i % 2) * 0.004, 0.026 - (i % 3) * 0.006], finish: 'glow', mirror: true });
  for (let i = 0; i < 6; i++) weapon.add(ring(0.024, 0.0045), '#2e1c12', { at: [0, 0, -0.02 + i * 0.045] });

  return { size: 0.86, clay, geometry: wear ? dressedOf('Blinx bare', wear, clay, skins) : bodyOf(named('Blinx', coarse), clay), weapon, edge: [-0.3, -1.2], ends: [1.2, 0.3],
    rigid: { head, ...(wear ? kitsOf(other) : { chest, hips, ...(coarse > 1 ? {} : { armL: guard }), ...(rich(coarse) ? { shinR: plate, foreR: cuff } : {}) }), footR: foot, tail1: spikes(0.16, 0.36, 3, 1), tail2: spikes(0.37, 0.58, 3, 0.85), tail3: spikes(0.61, 0.8, 3, 0.65).add(ring(0.056, 0.014), BRASS, { at: [0, 0.445, 0.66], rot: [0.12, 0, 0], finish: 'metal' }) },
    lids: closedLids({ x: 0.105, y: 1.408, z: -0.13, size: 0.071, turn: 0.6 }, SCALE),
    fit: { eyes: { x: 0.105, y: 0.19, z: -0.115, size: 0.071, turn: 0.6 }, hat: { y: 0.27, z: 0.045, size: 0.172 }, neck: { y: 1.13, r: 0.15, front: -0.16 } } };
}

// ---------------------------------------------------------------- Sledge the owlin

const OWL_TONES = { BROWN: '#6f4b31', LIGHT: '#b08a60', DARK: '#3f2a20', COPPER: '#ad673c', SLATE: '#56606c', browns: ['#6f4b31', '#7f5839', '#5f412d'], coppers: ['#ad673c', '#96573a', '#c4804e'] };

function sledge({ color, coarse = 1, wear = null }) {
  const { BROWN, LIGHT, DARK, COPPER, SLATE } = OWL_TONES, WHITE = '#e4e2da', TALON = '#a9773a';
  const S = [0.3, 1.2, 0.01], E = [0.48, 1.0, 0.05], W = [0.63, 0.8, 0.0];
  const clay = new Clay({
    hips: { at: [0, 0.7, 0.01] }, chest: { at: [0, 0.94, 0.01], parent: 'hips' }, head: { at: [0, 1.42, -0.02], parent: 'chest' },
    armR: { at: S, parent: 'chest' }, foreR: { at: E, parent: 'armR' }, handR: { at: W, parent: 'foreR' },
    legR: { at: [0.13, 0.68, 0.01], parent: 'hips' }, shinR: { at: [0.15, 0.38, -0.07], parent: 'legR' }, footR: { at: [0.15, 0.1, 0.02], parent: 'shinR' },
  }, DETAILED ? 0.018 : 0.0205, coarse);
  const skin = clay.layer({ color: BROWN, grain: 'hair', blend: 0.09 });
  skin.blob('hips', [0, 0.74, 0.01], [0.2, 0.17, 0.17], { color: DARK })
    .blob('chest', [0, 1.02, 0], [0.27, 0.2, 0.2], { color: COPPER })
    .blob('chest', [0, 1.17, 0.02], [0.3, 0.15, 0.19])
    .limb(['chest', 'chest', 'head'], [[0, 1.2, 0.02], [0, 1.34, 0.01], [0, 1.46, 0]], [0.22, 0.19, 0.19], { top: LIGHT })
    .limb(['chest', 'armR', 'armR', 'foreR', 'foreR'], [[0.2, 1.22, 0.01], S, [0.42, 1.07, 0.05], [0.53, 0.93, 0.04], W], [0.12, 0.13, 0.1, 0.085, 0.055], { mirror: true })
    .limb(['hips', 'legR', 'legR', 'shinR'], [[0.1, 0.74, 0.01], [0.14, 0.62, -0.01], [0.15, 0.42, -0.07], [0.15, 0.3, -0.03]], [0.14, 0.15, 0.105, 0.06], { color: DARK, top: BROWN, mirror: true })
    // Head: a wide, soft dome that sinks into the shoulders
    .blob('head', [0, 1.55, 0.0], [0.255, 0.225, 0.225], { top: LIGHT });
  const brow = paintTo(DARK);
  // The two discs around the eyes, with a pale rim
  const face = clay.layer({ color: WHITE, grain: 'hair', blend: 0.03, paint(p, n, c) {
    const d = Math.hypot((Math.abs(p.x) - 0.115) / 1.0, p.y - 1.55);
    c.lerp(new THREE.Color('#8a5532'), smooth(0.135, 0.11, d));
    c.lerp(new THREE.Color('#54301e'), smooth(0.1, 0.06, d));
    brow(c, smooth(1.6, 1.68, p.y) * 0.3);
  } });
  face.blob('head', [0.115, 1.545, -0.155], [0.145, 0.15, 0.075], { rot: [0.08, -0.42, 0], mirror: true })
    .blob('head', [0.105, 1.555, -0.232], [0.082, 0.085, 0.042], { rot: [0.05, -0.42, 0], cut: true, mirror: true, blend: 0.05 })
    .blob('head', [0, 1.45, -0.17], [0.085, 0.07, 0.07], { blend: 0.05 });
  // Heavy brows that sweep up into the horns
  clay.layer({ color: WHITE, grain: 'hair', blend: 0.03 })
    .limb('head', [[0.018, 1.575, -0.262], [0.085, 1.63, -0.262], [0.17, 1.69, -0.205], [0.235, 1.74, -0.12]], [0.022, 0.034, 0.034, 0.012], { mirror: true, top: '#c9b79a' });
  clay.layer({ color: TALON, grain: 'scales', blend: 0.03 })
    .limb('shinR', [[0.15, 0.33, -0.04], [0.15, 0.2, 0.0], [0.15, 0.09, 0.025]], [0.052, 0.042, 0.046], { mirror: true })
    .limb('footR', [[0.15, 0.09, 0.02], [0.15, 0.05, -0.09], [0.152, 0.04, -0.2]], [0.045, 0.045, 0.034], { mirror: true })
    .limb('footR', [[0.14, 0.07, 0.0], [0.09, 0.045, -0.1], [0.065, 0.036, -0.17]], [0.04, 0.04, 0.03], { mirror: true })
    .limb('footR', [[0.16, 0.07, 0.0], [0.215, 0.045, -0.09], [0.245, 0.036, -0.155]], [0.04, 0.04, 0.03], { mirror: true })
    .limb('footR', [[0.15, 0.07, 0.03], [0.15, 0.035, 0.13]], [0.038, 0.026], { mirror: true });
  const hands = clay.layer({ color: '#4d3a30', grain: 'scales', blend: 0.03 });
  hands.limb('foreR', [[0.59, 0.855, 0.02], W], [0.05, 0.048], { mirror: true });
  fist(clay, hands, 'handR', W, [0.6, -0.8], 0.062);
  const fit = { S, E, W, lx: 0.14, x: 0.15, hips: 0.72, sh: 1.2, sw: 0.3, t: 1.44, L: 0.68, a1: 1.95, l1: 1.6, tt: 1.75, k: 1.1, dz: 0.008, throat: 0.205, feet: 'claw', furry: true }, skins = clay.layers.length, other = wear && trappings(wear, skin, fit);
  if (wear) clothe(clay, skin, fit, wear);
  // Bracers and a loincloth. Peaceful owls go without the bracers.
  if (coarse === 1 && !wear) clay.layer({ color: LEATHER, top: '#8a5a38', grain: 'leather', blend: 0.012 })
    .limb('foreR', [[0.505, 0.97, 0.045], [0.6, 0.845, 0.018]], [0.094, 0.064], { mirror: true })
    .limb('foreR', [[0.507, 0.967, 0.045], [0.524, 0.944, 0.04]], [0.104, 0.101], { mirror: true, color: BRONZE });
  if (!wear) clay.layer({ color: '#7a4a2e', top: '#8f5d3a', grain: 'cloth' }).drape([[0.74, 0.215, 0.19], [0.6, 0.23, 0.225], [0.3, 0.25, 0.27]], { folds: 7, deep: 0.02, thick: 0.0195, z: 0.01, hem: (a) => 0.05 * Math.abs(Math.sin(a * 9)),
    open: (a) => (Math.min(Math.abs(a), Math.PI - Math.abs(a)) - 0.5) * 0.2, bones: () => [['hips', 1]] });

  const harness = (chest) => {
    // Harness with a glowing brooch
    chest.add(limb([[0.3, 1.27, -0.13], [0.2, 1.17, -0.225], [0.09, 1.08, -0.245], [0, 1.06, -0.25]], [0.015, 0.018, 0.018, 0.018], 8), DARK_LEATHER, { mirror: true, finish: 'leather' });
    chest.add(limb([[0.25, 0.92, -0.12], [0.13, 1.0, -0.225], [0, 1.06, -0.25]], [0.015, 0.018, 0.018], 8), DARK_LEATHER, { mirror: true, finish: 'leather' });
    chest.add(new THREE.TorusGeometry(0.066, 0.016, 8, 6), BRONZE, { at: [0, 1.06, -0.262], finish: 'metal' });
    chest.add(new THREE.TorusGeometry(0.04, 0.009, 8, 6), BRASS, { at: [0, 1.06, -0.272], finish: 'metal' });
    chest.add(new THREE.OctahedronGeometry(1), color, { at: [0, 1.06, -0.268], scale: [0.032, 0.032, 0.02], finish: 'glow' });
    for (const s of [0.2]) chest.add(ball(10, 8), BRASS, { at: [s, 1.17, -0.238], scale: [0.018, 0.018, 0.01], finish: 'metal', mirror: true });
    if (!DETAILED) return;
    // An engraved collar over the mantle, with silver feathers below it
    const at = (a, y = 0) => [Math.sin(a) * 0.338, 1.262 - 0.055 * Math.cos(a) + y, 0.005 - Math.cos(a) * 0.272];
    const turns = Array.from({ length: 13 }, (_, i) => -2.1 + i * 0.35);
    plumage(chest, [{ y: 1.235, rx: 0.335, rz: 0.268, count: 15, length: 0.13, width: 0.085, flare: 0.34 }], ['#cfd6e0', '#b4bfce', '#e2e8f0'], { from: -1.5, to: 1.5, seed: 21, finish: 'metal' });
    chest.add(limb(turns.map((a) => at(a)), turns.map((_, i) => 0.012 + 0.013 * Math.sin((i / 12) * Math.PI)), 10), BRASS, { finish: 'metal' });
    chest.add(limb(turns.map((a) => at(a, 0.028)), [0.007, 0.009, 0.007], 8), '#d5dbe4', { finish: 'metal' });
    for (const a of [-1.05, -0.52, 0.52, 1.05]) chest.add(new THREE.OctahedronGeometry(1), color, { at: at(a).map((v, i) => (i === 1 ? v : v * 1.075)), rot: [0, -a, 0], scale: [0.016, 0.022, 0.01], finish: 'glow' });
    chest.add(new THREE.TorusGeometry(0.034, 0.011, 8, 16), BRASS, { at: [0, 1.208, -0.292], finish: 'metal' }).add(ball(14, 10), color, { at: [0, 1.208, -0.292], scale: [0.026, 0.026, 0.016], finish: 'glow' });
  };
  // Plates of silver over the shoulders, shaped like feathers, and engraved cuffs
  const pauldron = (shoulder) => {
    plumage(shoulder, [{ y: 0.02, rx: 0.152, rz: 0.155, count: 9, length: 0.15, width: 0.12, flare: 0.36 }, { y: 0.075, rx: 0.13, rz: 0.135, count: 8, length: 0.14, width: 0.12, flare: 0.62 }, { y: 0.115, rx: 0.085, rz: 0.09, count: 7, length: 0.13, width: 0.11, flare: 0.95 }], ['#cfd6e0', '#b4bfce', '#e2e8f0', '#9fabbc'], { seed: 30, finish: 'metal' });
    shoulder.add(ball(14, 8), BRASS, { at: [0, 0.128, 0], scale: [0.05, 0.026, 0.05], finish: 'metal' }).add(ball(10, 8), color, { at: [0, 0.15, 0], scale: 0.018, finish: 'glow' });
  };
  // The feathers, in the colours of one owl. Relatives have fewer and wider ones.
  const fewer = (rows) => (coarse > 1 ? rows.map((r) => ({ ...r, count: Math.ceil(r.count * 0.55), width: r.width * 1.75 })) : rows);
  const plumes = ({ BROWN, LIGHT, DARK, COPPER, SLATE, browns, coppers }) => {
    const chest = new Kit();
    // Feathers lie over the chest like armour, then a shaggy mantle
    plumage(chest, fewer([0.96, 1.03, 1.1, 1.17].map((y, i) => ({ y: y + 0.02, rx: 0.268 + i * 0.012, rz: 0.2 + i * 0.006, count: 13, length: 0.15, width: 0.1, flare: 0.14 }))), coppers, { from: -1.3, to: 1.3, top: '#e0a56e' });
    plumage(chest, fewer([0.92, 1.02, 1.12].map((y, i) => ({ y, rx: 0.262 + i * 0.016, rz: 0.2 + i * 0.012, count: 13, length: 0.2, width: 0.11 }))), browns, { from: 1.3, to: Math.PI * 2 - 1.3, top: LIGHT, seed: 4 });
    plumage(chest, fewer([
      { y: 1.21, rx: 0.335, rz: 0.235, count: 28, length: 0.2, width: 0.095, flare: 0.5 },
      { y: 1.27, rx: 0.3, rz: 0.225, count: 26, length: 0.19, width: 0.09, flare: 0.55 },
      { y: 1.33, rx: 0.255, rz: 0.215, count: 23, length: 0.18, width: 0.085, flare: 0.5 },
      { y: 1.39, rx: 0.225, rz: 0.205, count: 21, length: 0.16, width: 0.08, flare: 0.42 },
    ]), [...browns, DARK, BROWN], { top: LIGHT, seed: 9 });
    if (coarse === 1) harness(chest);
    const hips = new Kit(), tail = new Kit();
    belt(hips, 0.76, 0.205, 0.88);
    hips.add(limb([[0, 0.735, -0.205], [0.06, 0.765, -0.2], [0.13, 0.785, -0.165], [0.185, 0.825, -0.1]], [0.034, 0.027, 0.02, 0.004], 9), BRASS, { finish: 'metal', mirror: true });
    hips.add(ball(12, 8), color, { at: [0, 0.752, -0.232], scale: [0.018, 0.022, 0.012], finish: 'glow' });
    plumage(hips, fewer([{ y: 0.72, rx: 0.205, rz: 0.18, count: 14, length: 0.34, width: 0.1, flare: 0.3 }, { y: 0.74, rx: 0.21, rz: 0.185, count: 14, length: 0.21, width: 0.1, flare: 0.42 }]), [DARK, BROWN, SLATE], { from: 0.75, to: Math.PI * 2 - 0.75, top: BROWN, seed: 3 });
    // Tail
    for (let i = -2; i <= 2; i++) tail.add(flatPlume, i % 2 ? SLATE : DARK, { at: [i * 0.045, 0.72, 0.19], rot: [-0.75, 0, i * 0.2], scale: [0.11, 0.42 - Math.abs(i) * 0.04, 0.2], finish: 'cloth', skin: 'vane', top: BROWN });

    hips.include(tail);
    const thigh = new Kit();
    plumage(thigh, fewer([{ y: 0.6, rx: 0.145, rz: 0.15, count: 11, length: 0.18, width: 0.09, flare: 0.16 }, { y: 0.5, rx: 0.13, rz: 0.13, count: 11, length: 0.16, width: 0.085, flare: 0.1 }]), [DARK, BROWN, SLATE], { top: BROWN, seed: 8 });
    const legKit = new Kit().include(thigh, { at: [0.147, 0, -0.02] });
    const shoulder = new Kit();
    plumage(shoulder, fewer([{ y: 0.04, rx: 0.125, rz: 0.13, count: 13, length: 0.16, width: 0.085, flare: 0.28 }, { y: -0.05, rx: 0.122, rz: 0.122, count: 13, length: 0.15, width: 0.08, flare: 0.22 }, { y: -0.13, rx: 0.105, rz: 0.105, count: 12, length: 0.12, width: 0.07, flare: 0.16 }]), [...browns, COPPER], { top: LIGHT, seed: 12 });
    if (rich(coarse)) pauldron(shoulder);
    const claws = new Kit();
    for (const [x, z, turn] of [[0.062, -0.185, 0.25], [0.152, -0.222, 0], [0.25, -0.168, -0.3], [0.15, 0.15, Math.PI]]) {
      const d = turn === Math.PI ? 1 : -1;
      claws.add(limb([[x, 0.036, z], [x, 0.036, z + d * 0.035], [x - turn * 0.02 * (d < 0), 0.008, z + d * 0.075]], [0.024, 0.018, 0.003], 8), '#1c1a20', { finish: 'gloss' });
    }

    const head = new Kit();
    // Beak
    head.add(limb([[0, 1.545, -0.215], [0, 1.52, -0.29], [0, 1.45, -0.315], [0, 1.405, -0.295]], [0.036, 0.036, 0.022, 0.003], 12), '#d3a748', { top: '#f0d080', finish: 'gloss', scale: 1 });
    head.add(limb([[0, 1.46, -0.235], [0, 1.43, -0.268]], [0.026, 0.008], 10), '#8a6426', { finish: 'gloss' });
    for (let i = 0; i < 5; i++) head.add(feather, i % 2 ? WHITE : '#c9bca4', { at: [0.025 + i * 0.013, 1.515 - i * 0.012, -0.262 + i * 0.008], rot: [0.25, -0.3, 0.35 + i * 0.22], order: 'YXZ', scale: [0.034, 0.12, 0.05], finish: 'cloth', skin: 'vane', mirror: true });
    // Crown of small feathers
    plumage(head, fewer([1.72, 1.66, 1.59, 1.52, 1.45].map((y) => { const k = Math.sqrt(Math.max(0.05, 1 - ((y - 1.55) / 0.232) ** 2)); return { y: y + 0.01, rx: 0.262 * k, rz: 0.232 * k, count: 17, length: 0.12, width: 0.085, flare: 0.12 }; })), [...browns, LIGHT], { from: 1.05, to: Math.PI * 2 - 1.05, top: LIGHT, seed: 6 });
    plumage(head, [{ y: 1.755, rx: 0.06, rz: 0.1, count: 9, length: 0.13, width: 0.075, flare: 1.15 }], browns, { top: LIGHT });
    // Swept-up tufts: layered blades of feather
    for (const [x, y, z, out, up, l, tone] of [[0.15, 1.69, -0.15, 0.5, 0.86, 0.3, COPPER], [0.18, 1.71, -0.1, 0.62, 0.78, 0.27, BROWN], [0.2, 1.69, -0.05, 0.75, 0.6, 0.22, COPPER], [0.135, 1.69, -0.12, 0.34, 0.9, 0.2, LIGHT]]) {
      head.add(limb([[x, y, z], [x + l * out * 0.55, y + l * up * 0.4, z + 0.005], [x + l * out * 0.95, y + l * up, z + 0.05]], [0.036, 0.034, 0.002], 9), tone, { top: '#e8b684', scale: [1, 1, 1], mirror: true });
    }
    eyes(head, { x: 0.103, y: 1.555, z: -0.2, size: 0.064, white: '#2a1244', iris: '#b545ff', pupil: [0.36, 0.38], lid: DARK, lidOpen: 0.42, lidTilt: 0.4, turn: 0.3, glowing: true });

    // One wing, spread along +X: slate flight feathers under copper and brown covers.
    // It is in two parts, so that it can bend at the wrist.
    const wing = new Kit().add(limb([[0, 0, 0], [0.17, 0.08, 0], [WRIST[0] + 0.02, WRIST[1], 0]], [0.07, 0.065, 0.05], 10), BROWN, { top: LIGHT });
    const wingTip = new Kit().add(limb([[-0.02, 0, 0], [0.12, 0.0, 0], [0.3, -0.03, 0]], [0.05, 0.045, 0.015], 10), BROWN, { top: LIGHT });
    // Every feather is turned a little on its own shaft, so that each lies over the next and no two share a plane.
    for (const [count, length, z, tones, tip] of [[11, 0.68, 0.035, [SLATE, '#454d58', DARK], '#8d6642'], [10, 0.44, 0.0, [DARK, BROWN], COPPER], [9, 0.27, -0.032, [COPPER, BROWN], LIGHT], [8, 0.15, -0.06, [LIGHT, '#8d6642'], '#d3aa7c']]) {
      for (let i = 0; i < count; i++) {
        const t = i / (count - 1);
        const l = length * (0.75 + t * 0.4);
        const x = t * 0.6, y = 0.06 + Math.sin(t * 2.6) * 0.06;
        const outer = x > WRIST[0];
        (outer ? wingTip : wing).add(flatPlume, tones[i % tones.length], { at: outer ? [x - WRIST[0], y - WRIST[1], z] : [x, y, z], rot: [0, 0.24, t * 1.25], order: 'ZYX', scale: [0.13, l, 0.05], finish: 'cloth', skin: 'vane', top: tip });
      }
    }

    return { rigid: wear ? { head, ...kitsOf({ ...other, hips: new Kit().include(other.hips).include(tail) }), footR: claws } : { head, chest, hips, legR: legKit, armR: onArm(shoulder, S, 0.73), footR: claws }, wing, wingTip };
  };

  // Warhammer: a block of dark steel with bronze bands and glowing runes
  const weapon = new Kit()
    .add(rod(0.026, 0.03, 1.12), '#5b3b26', { at: [0, 0, -0.27], rot: [Math.PI / 2, 0, 0] })
    .add(rod(0.034, 0.034, 0.24), DARK_LEATHER, { at: [0, 0, 0.1], rot: [Math.PI / 2, 0, 0], finish: 'leather' })
    .add(rod(0.034, 0.034, 0.12), DARK_LEATHER, { at: [0, 0, -0.33], rot: [Math.PI / 2, 0, 0], finish: 'leather' })
    .add(cone(0.04, 0.09, 6), BRONZE, { at: [0, 0, 0.32], rot: [Math.PI / 2, 0, 0], finish: 'metal' })
    .add(rod(0.125, 0.125, 0.24, 8), SLATE, { at: [0, 0, -0.82], finish: 'metal' })
    .add(rod(0.05, 0.05, 0.3, 8), BRONZE, { at: [0, 0, -0.82], rot: [Math.PI / 2, 0, 0], finish: 'metal' })
    .add(cone(0.045, 0.12, 6), BRONZE, { at: [0, 0, -1.02], rot: [-Math.PI / 2, 0, 0], finish: 'metal' })
    .add(new THREE.OctahedronGeometry(1), color, { at: [0.125, 0, -0.82], scale: [0.02, 0.06, 0.036], finish: 'glow', mirror: true });
  for (const s of [-1, 1]) {
    weapon.add(rod(0.142, 0.142, 0.03, 8), BRONZE, { at: [0, s * 0.125, -0.82], finish: 'metal' })
      .add(rod(0.17, 0.135, 0.1, 8), '#6b7684', { at: [0, s * 0.19, -0.82], rot: [s < 0 ? Math.PI : 0, s < 0 ? Math.PI / 8 * 0 : 0, 0], finish: 'metal' })
      .add(rod(0.15, 0.17, 0.025, 8), '#8c97a6', { at: [0, s * 0.252, -0.82], rot: [s < 0 ? Math.PI : 0, 0, 0], finish: 'metal' });
  }

  return { size: 0.94, clay, geometry: wear ? dressedOf('Sledge bare', wear, clay, skins) : bodyOf(named('Sledge', coarse), clay), weapon, edge: [-0.45, -1.04], ends: [1.05, 0.34], ...plumes(OWL_TONES), plumes, wingAt: [0.13, 1.2, 0.19], lightning: [0, 0, -0.82],
    lids: closedLids({ x: 0.103, y: 1.555, z: -0.2, size: 0.064, turn: 0.3 }, DARK),
    fit: { eyes: { x: 0.105, y: 0.135, z: -0.215, size: 0.074, turn: 0.28 }, hat: { y: 0.3, z: 0.02, size: 0.205 }, neck: { y: 1.31, r: 0.225, front: -0.3 } } };
}

// ---------------------------------------------------------------- Gimpers the goblin

// Where the tips of the slingshot are, from the hand that holds it.
const FORK = { x: 0.15, z: -0.36 };

function gimpers({ color, coarse = 1, wear = null }) {
  const SKIN_LOW = '#7fae70', SKIN = '#a9cf8c', PINK = '#e59a86', COAT = '#7d5238', COAT_LIGHT = '#a8774e', SHIRT = '#e0cda4', HAIR = '#dcc94c';
  const S = [0.185, 0.86, 0.01], E = [0.335, 0.72, 0.04], W = [0.47, 0.585, 0.0];
  const clay = new Clay({
    hips: { at: [0, 0.48, 0] }, chest: { at: [0, 0.66, 0], parent: 'hips' }, head: { at: [0, 0.98, -0.01], parent: 'chest' },
    armR: { at: S, parent: 'chest' }, foreR: { at: E, parent: 'armR' }, handR: { at: W, parent: 'foreR' },
    legR: { at: [0.11, 0.46, 0], parent: 'hips' }, shinR: { at: [0.125, 0.27, -0.035], parent: 'legR' }, footR: { at: [0.125, 0.09, 0.02], parent: 'shinR' },
    earR: { at: [0.25, 1.2, 0.02], parent: 'head' }, ear2R: { at: [0.43, 1.28, 0.05], parent: 'earR' },
  }, 0.0178, coarse);
  const blush = paintTo('#e2886c'), pale = paintTo('#d3e8b0'), deep = paintTo('#557f52');
  const skin = clay.layer({ color: SKIN_LOW, top: SKIN, grain: 'skin', blend: 0.06, paint(p, n, c) {
    if (p.y < 0.95) return;
    const nose = Math.hypot(p.x, (p.y - 1.185) * 1.1, p.z + 0.33);
    blush(c, smooth(0.075, 0.02, nose) * 0.5);
    blush(c, smooth(0.075, 0.015, Math.hypot(Math.abs(p.x) - 0.165, (p.y - 1.125) * 1.3)) * smooth(0, -0.4, n.z) * 0.55);
    pale(c, smooth(1.28, 1.4, p.y) * smooth(-0.1, -0.7, n.z) * 0.35 + smooth(1.12, 1.03, p.y) * smooth(-0.2, -0.8, n.z) * 0.4);
    // Pink inside the ears, and a few freckles
    const inner = Math.abs(p.x) > 0.29 ? smooth(0.1, -0.5, n.z) : 0;
    c.lerp(new THREE.Color(PINK), inner * 0.85 * smooth(0.28, 0.34, Math.abs(p.x)));
    deep(c, smooth(0.78, 0.84, noise(p.x * 44 + 60, p.y * 44, p.z * 44 + 60)) * smooth(1.2, 1.3, p.y) * 0.25);
  } });
  skin.blob('hips', [0, 0.52, 0], [0.16, 0.13, 0.145])
    .blob('chest', [0, 0.7, 0], [0.165, 0.17, 0.14])
    .limb(['chest', 'chest', 'head'], [[0, 0.82, 0.01], [0, 0.93, 0.01], [0, 1.02, 0]], [0.1, 0.075, 0.08])
    .limb(['chest', 'armR', 'armR', 'foreR', 'foreR'], [[0.12, 0.88, 0.01], S, [0.29, 0.765, 0.04], [0.38, 0.675, 0.035], W], [0.06, 0.062, 0.05, 0.048, 0.036], { mirror: true })
    .limb(['hips', 'legR', 'legR', 'shinR', 'shinR'], [[0.08, 0.5, 0], [0.115, 0.42, 0], [0.125, 0.3, -0.035], [0.125, 0.22, -0.02], [0.125, 0.09, 0.02]], [0.08, 0.085, 0.06, 0.055, 0.042], { mirror: true })
    // Big bare feet
    .limb('footR', [[0.125, 0.07, 0.03], [0.13, 0.06, -0.06], [0.137, 0.045, -0.14]], [0.05, 0.056, 0.05], { mirror: true })
    .blob('footR', [0.092, 0.036, -0.185], [0.034, 0.032, 0.04], { mirror: true, blend: 0.02 }).blob('footR', [0.142, 0.034, -0.2], [0.028, 0.028, 0.034], { mirror: true, blend: 0.02 }).blob('footR', [0.187, 0.032, -0.18], [0.025, 0.026, 0.032], { mirror: true, blend: 0.02 })
    // Head: a broad forehead, round cheeks, a small chin
    .blob('head', [0, 1.265, 0.015], [0.255, 0.205, 0.225], { top: SKIN })
    .blob('head', [0, 1.14, -0.05], [0.2, 0.13, 0.17], { color: SKIN })
    .blob('head', [0.115, 1.13, -0.125], [0.085, 0.072, 0.075], { mirror: true, color: SKIN, blend: 0.05 })
    .blob('head', [0, 1.045, -0.145], [0.065, 0.045, 0.05], { color: SKIN, blend: 0.06 })
    // Eye sockets and brows
    .blob('head', [0.097, 1.225, -0.24], [0.066, 0.058, 0.045], { cut: true, mirror: true, blend: 0.05 })
    .limb('head', [[0.035, 1.283, -0.215], [0.1, 1.308, -0.21], [0.175, 1.282, -0.16]], [0.02, 0.027, 0.018], { mirror: true, blend: 0.05, color: SKIN })
    // Nose with nostrils
    .limb('head', [[0, 1.24, -0.215], [0, 1.2, -0.265], [0, 1.178, -0.285]], [0.024, 0.032, 0.04], { blend: 0.04, color: SKIN })
    .blob('head', [0.034, 1.17, -0.262], [0.024, 0.02, 0.026], { mirror: true, blend: 0.025, color: SKIN })
    // Lips
    .limb('head', [[-0.105, 1.115, -0.2], [-0.05, 1.092, -0.225], [0, 1.087, -0.232], [0.05, 1.092, -0.225], [0.105, 1.115, -0.2]], [0.012, 0.02, 0.022, 0.02, 0.012], { blend: 0.03, color: SKIN })
    // Ears: broad leaves, hollowed at the front
    .limb(['head', 'earR', 'earR', 'ear2R', 'ear2R'], [[0.21, 1.17, 0.02], [0.3, 1.215, 0.03], [0.4, 1.265, 0.045], [0.5, 1.315, 0.075], [0.6, 1.35, 0.11]], [0.05, 0.085, 0.085, 0.05, 0.006], { flat: 0.42, mirror: true, blend: 0.04, color: SKIN })
    .limb('earR', [[0.27, 1.2, -0.02], [0.36, 1.245, -0.012], [0.47, 1.3, 0.025]], [0.03, 0.05, 0.018], { flat: 0.6, cut: true, mirror: true, blend: 0.03 });
  fist(clay, skin, 'handR', W, [0.7, -0.71], 0.052, { color: SKIN });

  const fit = { S, E, W, lx: 0.115, x: 0.128, hips: 0.48, sh: 0.86, sw: 0.185, t: 1.08, L: 0.46, a1: 1.05, l1: 1, tt: 1.05, k: 1, feet: 'paw' }, skins = clay.layers.length, other = wear && trappings(wear, skin, fit); let coat = skin;
  if (wear) clothe(clay, skin, fit, wear); else {
  // Clothes: rolled trousers, a shirt, and a big ragged coat with a hood
  const pants = clay.layer({ color: '#54383a', top: '#6b4a48', grain: 'cloth', blend: 0.05, inside: (x, y, z) => Math.max(y - 0.57, 0.17 + Math.sin(x * 50 + z * 60) * 0.006 - y) });
  pants.blob('hips', [0, 0.51, 0], [0.178, 0.13, 0.162]).limb(['hips', 'legR', 'legR', 'shinR'], [[0.08, 0.5, 0], [0.118, 0.42, 0], [0.128, 0.28, -0.035], [0.128, 0.14, 0.0]], [0.1, 0.112, 0.092, 0.088], { mirror: true });
  clay.layer({ color: '#432c30', grain: 'cloth', blend: 0.012 }).limb('shinR', [[0.128, 0.2, -0.018], [0.127, 0.165, -0.005]], [0.096, 0.09], { mirror: true });
  clay.layer({ color: SHIRT, grain: 'cloth', blend: 0.05, inside: (x, y) => Math.max(y - 0.88, 0.54 - y) }).over(skin, 0.014, skin.shapes.map((_, i) => i).filter((i) => i >= 2));
  coat = clay.layer({ color: COAT, top: COAT_LIGHT, grain: 'cloth', blend: 0.05, inside: (x, y, z) => Math.max(y - 0.945, 0.56 - y, z < 0 ? 0.052 + Math.abs(y - 0.78) * 0.16 - Math.abs(x) : -1) });
  coat.blob('chest', [0, 0.72, 0.005], [0.198, 0.21, 0.172]);
  coat.limb(['chest', 'armR', 'armR', 'foreR', 'foreR'], [[0.11, 0.875, 0.01], S, [0.29, 0.765, 0.04], [0.37, 0.685, 0.035], [0.425, 0.63, 0.015]], [0.09, 0.09, 0.076, 0.086, 0.094], { mirror: true });
  clay.layer({ color: '#6b442e', top: COAT, grain: 'cloth' }).drape([[0.64, 0.19, 0.17], [0.48, 0.225, 0.215], [0.25, 0.275, 0.265]], {
    folds: 8, deep: 0.035, thick: 0.0195, z: 0.005, hem: (a) => 0.055 * Math.abs(Math.sin(a * 6.5)) + 0.03 * Math.abs(Math.sin(a * 15)), open: (a, y) => (0.5 + (0.6 - y) * 0.5 - Math.abs(a)) * 0.2,
    bones: (x, y) => { const k = smooth(0.58, 0.3, y) * smooth(0.02, 0.14, Math.abs(x)) * 0.5; return [['hips', 1 - k], [x > 0 ? 'legR' : 'legL', k]]; },
  });
  const hood = clay.layer({ color: COAT_LIGHT, grain: 'cloth', blend: 0.05 });
  for (let i = 0; i < 9; i++) {
    const at = (t) => [Math.sin(t) * 0.135, 0.93 - Math.cos(t) * 0.035, -Math.cos(t) * 0.12 + 0.015];
    const a = 0.35 + (i / 9) * 5.58, b = 0.35 + ((i + 1) / 9) * 5.58;
    hood.limb('chest', [at(a), at((a + b) / 2), at(b)], [0.042, 0.05, 0.042], { blend: 0.02 });
  }
  hood.limb('chest', [[0, 0.93, 0.13], [0, 0.85, 0.19], [0, 0.75, 0.205], [0.02, 0.66, 0.2]], [0.1, 0.095, 0.05, 0.01], { color: COAT, top: COAT_LIGHT });
  }

  const makeHead = (dyed = HAIR) => {
    const head = new Kit();
    // Mouth: a wide smile with one tooth
    const lip = (x, y) => Clay.onto(skin, [x, y, -0.6], [0, 0, 1], -0.002);
    head.add(limb([lip(-0.125, 1.13), lip(-0.09, 1.107), lip(-0.045, 1.094), lip(0, 1.09), lip(0.045, 1.094), lip(0.09, 1.107), lip(0.125, 1.13)], [0.003, 0.006, 0.0075, 0.008, 0.0075, 0.006, 0.003], 7), '#4d2420');
    const [tx, ty, tz] = lip(0.055, 1.095);
    head.add(cone(0.011, 0.028, 8), '#fff8e6', { at: [tx, ty + 0.012, tz - 0.006] });
    head.add(ball(8, 6), '#3c2a22', { at: Clay.onto(skin, [0.024, 1.158, -0.6], [0, 0, 1], -0.004), scale: [0.008, 0.006, 0.006], mirror: true });
    head.add(limb([[0.045, 1.312, -0.235], [0.1, 1.342, -0.225], [0.165, 1.315, -0.182]], [0.006, 0.012, 0.004], 8), '#b09a30', { mirror: true });
    // Short tufty hair, thickest along the top
    const rand = random(33);
    const tufts = coarse > 1 ? 52 : 230, thick = coarse > 1 ? 1.9 : 1;
    const shades = dyed === HAIR ? [HAIR, '#c9b43c', '#ecdc6a'] : [0.9, 0.75, 1.1].map((k) => new THREE.Color(dyed).multiplyScalar(k));
    const tip = dyed === HAIR ? '#fbf2a4' : new THREE.Color(dyed).lerp(new THREE.Color('#ffffff'), 0.3);
    for (let i = 0; i < tufts; i++) {
      const a = i * 2.39996, up = 1 - (i / tufts) * 0.92;
      const side = Math.sqrt(1 - up * up);
      const n = [Math.sin(a) * side, up, Math.cos(a) * side];
      if (n[2] < -0.5 && up < 0.8) continue;
      if (Math.abs(n[0]) > 0.86) continue;
      const root = Clay.onto(skin, [n[0] * 0.6, 1.25 + n[1] * 0.6, 0.02 + n[2] * 0.6], n.map((v) => -v), -0.012);
      const l = (0.045 + rand() * 0.035) * (0.7 + up * 0.75);
      const lean = [(rand() - 0.5) * 0.5 + 0.22, 0.35, 0.35 + (rand() - 0.5) * 0.4];
      const p = (t) => root.map((v, k) => v + (n[k] + lean[k] * t) * l * t);
      head.add(limb([root, p(0.55), p(1.1)], [0.026 * thick, 0.02 * thick, 0.001], 5), shades[Math.floor(rand() * 3)], { top: tip });
    }
    eyes(head, { x: 0.094, y: 1.222, z: -0.187, size: 0.066, white: '#fbf8ee', iris: '#b8741c', pupil: [0.5, 0.54], lid: SKIN, lidOpen: 0.62, lidTilt: 0.0, turn: 0.26 });
    return head;
  };
  const head = makeHead();

  const chest = new Kit();
  // Amulet: a red stone in a green frame, and a patch in the hero's colour on the back
  const on = (x, y) => Clay.onto(coat, [x, y, -0.6], [0, 0, 1], 0.004);
  chest.add(limb([[0.1, 0.92, -0.105], on(0.07, 0.84), [0, 0.745, -0.17]], [0.006, 0.006, 0.006], 6), BRASS, { finish: 'metal', mirror: true });
  chest.add(new THREE.TorusGeometry(0.036, 0.011, 8, 5), '#3f8f5c', { at: [0, 0.71, -0.178], rot: [0, 0, Math.PI / 10], finish: 'metal' });
  chest.add(new THREE.OctahedronGeometry(1), '#ff6a3c', { at: [0, 0.71, -0.18], scale: [0.025, 0.03, 0.015], finish: 'glow' });
  chest.add(box(), color, { at: Clay.onto(coat, [-0.09, 0.66, 0.6], [0, 0, -1], 0.004), rot: [0.05, -0.45, 0.15], scale: [0.085, 0.08, 0.012] });
  for (const s of [-1, 1]) for (const t of [-1, 0, 1]) chest.add(box(), '#f7f0c0', { at: Clay.onto(coat, [-0.09 + s * 0.042, 0.66 + t * 0.026, 0.6], [0, 0, -1], 0.012), rot: [0, -0.45, 0.15], scale: [0.018, 0.005, 0.005] });
  for (const y of [0.79, 0.72]) chest.add(ball(10, 6), BRASS, { at: Clay.onto(coat, [0.095, y, -0.6], [0, 0, 1], 0.002), scale: [0.014, 0.014, 0.007], finish: 'metal', mirror: true });
  // A bandolier full of stones, and brass on the cuffs
  const cuff = new Kit();
  if (rich(coarse)) {
    const over = [[-0.15, 0.9, -0.06], on(-0.1, 0.83), on(-0.02, 0.73).map((v, i) => (i === 2 ? Math.min(v, -0.176) : v)), on(0.09, 0.63), [0.19, 0.57, -0.07]];
    chest.add(limb(over, [0.018, 0.021, 0.021, 0.021, 0.018], 8), DARK_LEATHER, { finish: 'leather' });
    const along = new THREE.CatmullRomCurve3(over.map((p) => new THREE.Vector3(...p)));
    for (let i = 0; i < 6; i++) {
      const p = along.getPoint(0.2 + i * 0.13);
      chest.add(ball(12, 8), ['#8f8a80', '#a39a88', '#76808c'][i % 3], { at: [p.x, p.y, p.z - 0.021], scale: 0.017, finish: 'stone', skin: 'rock' }).add(ring(0.019, 0.0045), BRASS, { at: [p.x, p.y, p.z - 0.018], finish: 'metal' });
    }
    chest.add(ring(1, 0.09), COAT_LIGHT, { at: [0, 0.905, 0.012], rot: [Math.PI / 2 - 0.2, 0, 0], scale: [0.175, 0.155, 0.12], finish: 'leather', skin: 'fur' });
    for (const t of [0, 1]) cuff.add(ring(0.092 + t * 0.004, 0.009), t ? BRASS : DARK_LEATHER, { at: [0.395 + t * 0.022, 0.66 - t * 0.022, 0.025 - t * 0.008], rot: [Math.PI / 2, 0.8, 0], finish: t ? 'metal' : 'leather' });
  }
  const hips = new Kit();
  belt(hips, 0.555, 0.182, 0.92, '#7a3328');
  hips.add(ring(0.032, 0.01), BRASS, { at: [0, 0.555, -0.186], finish: 'metal' }).add(ball(12, 8), '#c8432f', { at: [0, 0.555, -0.186], scale: [0.024, 0.024, 0.012], finish: 'gloss' });
  // Two bombs hang from his belt
  if (coarse === 1) for (const [x, z] of [[0.215, 0.09], [0.225, -0.05]]) hips.add(ball(16, 12), '#3a3644', { at: [x, 0.48, z], scale: 0.055, finish: 'gloss' }).add(rod(0.018, 0.022, 0.024, 10), BRASS, { at: [x, 0.537, z], finish: 'metal' });

  // Slingshot: a forked branch, bound with cord. The bands are drawn in pose().
  const weapon = new Kit()
    .add(limb([[0, 0, 0.2], [0.012, 0, 0.05], [0, 0, -0.12]], [0.04, 0.045, 0.05], 10), '#6b4630', { top: '#96683f' })
    .add(limb([[0, 0, -0.08], [0.09, 0.01, -0.18], [FORK.x, 0, FORK.z]], [0.048, 0.04, 0.03], 9), '#7a5236', { top: '#a87848', mirror: true })
    .add(ball(8, 6), '#a87848', { at: [FORK.x, 0, FORK.z], scale: 0.034, mirror: true })
    .add(ring(0.048, 0.018), color, { at: [0, 0, 0.0], scale: [1, 1, 2.4] })
    .add(ring(0.034, 0.013), DARK_LEATHER, { at: [FORK.x, 0, FORK.z + 0.05], scale: [1, 1, 1.8], mirror: true })
    .add(cone(0.02, 0.07, 6), BONE, { at: [0.055, 0, -0.12], rot: [0, 0, -Math.PI / 2], mirror: true });

  return { size: 0.8, clay, geometry: wear ? dressedOf('Gimpers bare', wear, clay, skins) : bodyOf(named('Gimpers', coarse), clay), weapon, fork: FORK, tufts: makeHead, ends: [0.36, 0.2], bomb: bombKit(0.13),
    rigid: { head, ...(wear ? kitsOf(other) : { chest, hips }), earL: new Kit().add(ring(0.03, 0.007), BRASS, { at: [-0.36, 1.175, 0.03], finish: 'metal' }), earR: new Kit(), ...(rich(coarse) && !wear ? { foreR: cuff } : {}) },
    lids: closedLids({ x: 0.094, y: 1.222, z: -0.187, size: 0.066, turn: 0.26 }, SKIN),
    fit: { eyes: { x: 0.094, y: 0.242, z: -0.19, size: 0.064, turn: 0.26 }, hat: { y: 0.4, z: 0.03, size: 0.24 }, neck: { y: 0.945, r: 0.155, front: -0.17 } } };
}

// ---------------------------------------------------------------- Muddletop the gnome

function muddletop({ color, coarse = 1, wear = null }) {
  const SKIN = '#e9ad8a', SKIN_LIGHT = '#f6c7a4', COAT = '#2c5f68', COAT_LIGHT = '#46898c', BEARD = '#8f6d50', BEARD_LIGHT = '#d8bb98', TEAL = '#2f8076', GOLD = '#d0a03c', SILVER = '#d3dae2', CYAN = '#7ff0ff', BOOT = '#54382a';
  const S = [0.185, 0.72, 0.01], E = [0.325, 0.6, 0.04], W = [0.445, 0.48, 0.0];
  const clay = new Clay({
    hips: { at: [0, 0.4, 0] }, chest: { at: [0, 0.56, 0], parent: 'hips' }, head: { at: [0, 0.82, -0.01], parent: 'chest' },
    armR: { at: S, parent: 'chest' }, foreR: { at: E, parent: 'armR' }, handR: { at: W, parent: 'foreR' },
    legR: { at: [0.105, 0.38, 0], parent: 'hips' }, shinR: { at: [0.115, 0.23, -0.025], parent: 'legR' }, footR: { at: [0.115, 0.085, 0.015], parent: 'shinR' },
    beard1: { at: [0, 0.92, -0.2], parent: 'head' }, beard2: { at: [0, 0.76, -0.27], parent: 'beard1' },
    hat1: { at: [0, 1.38, 0.03], parent: 'head' }, hat2: { at: [-0.13, 1.5, 0.08], parent: 'hat1' }, hat3: { at: [-0.3, 1.47, 0.14], parent: 'hat2' },
  }, 0.0178, coarse);
  const blush = paintTo('#e0705a');
  const skin = clay.layer({ color: SKIN, top: SKIN_LIGHT, grain: 'skin', blend: 0.055, paint(p, n, c) {
    if (p.y < 0.8) return;
    blush(c, smooth(0.08, 0.01, Math.hypot(Math.abs(p.x) - 0.135, (p.y - 1.0) * 1.2)) * smooth(0, -0.4, n.z) * 0.6);
    blush(c, smooth(0.085, 0.02, Math.hypot(p.x, p.y - 1.015, p.z + 0.285)) * 0.55);
    blush(c, Math.abs(p.x) > 0.25 ? smooth(0, -0.6, n.z) * 0.5 : 0);
  } });
  skin.blob('chest', [0, 0.6, 0], [0.16, 0.16, 0.14])
    .limb(['chest', 'chest', 'head'], [[0, 0.7, 0], [0, 0.8, 0], [0, 0.9, 0]], [0.1, 0.085, 0.09])
    .blob('head', [0, 1.08, 0.01], [0.225, 0.21, 0.205])
    .blob('head', [0, 0.97, -0.05], [0.19, 0.12, 0.155])
    .blob('head', [0.115, 0.985, -0.125], [0.075, 0.062, 0.065], { mirror: true })
    .blob('head', [0.09, 1.085, -0.215], [0.06, 0.05, 0.04], { cut: true, mirror: true, blend: 0.045 })
    .limb('head', [[0, 1.09, -0.195], [0, 1.04, -0.24], [0, 1.015, -0.262]], [0.026, 0.036, 0.048], { blend: 0.035 })
    .blob('head', [0.042, 1.005, -0.238], [0.028, 0.024, 0.028], { mirror: true, blend: 0.025 })
    .limb('head', [[0.2, 1.05, 0.01], [0.28, 1.08, 0.02], [0.36, 1.125, 0.05], [0.42, 1.15, 0.08]], [0.04, 0.062, 0.045, 0.005], { flat: 0.42, mirror: true, blend: 0.035 })
    .limb('head', [[0.25, 1.065, -0.018], [0.34, 1.11, 0.012]], [0.034, 0.014], { flat: 0.5, cut: true, mirror: true, blend: 0.025 })
    .limb('foreR', [[0.4, 0.525, 0.015], W], [0.042, 0.04], { mirror: true });
  fist(clay, skin, 'handR', W, [0.71, -0.7], 0.052);

  // What his own coat hides: the rest of him
  const fit = { S, E, W, lx: 0.108, x: 0.115, hips: 0.4, sh: 0.72, sw: 0.185, t: 1.12, L: 0.38, a1: 1.05, l1: 1, tt: 1.05, k: 1.1, throat: 0.105, feet: 'boot' };
  if (wear) { skin.blob('hips', [0, 0.42, 0], [0.16, 0.11, 0.146]).limb(['chest', 'armR', 'armR', 'foreR', 'foreR'], [[0.12, 0.72, 0.01], S, [0.28, 0.637, 0.035], [0.35, 0.565, 0.035], W], [0.06, 0.063, 0.05, 0.048, 0.038], { mirror: true }).limb(['hips', 'legR', 'legR', 'shinR', 'shinR'], [[0.08, 0.41, 0], [0.108, 0.34, 0], [0.115, 0.25, -0.025], [0.115, 0.18, -0.012], [0.115, 0.08, 0.015]], [0.085, 0.088, 0.064, 0.058, 0.042], { mirror: true }); bareFoot(skin, 0.118, 1.1); }
  let coat = skin; const other = wear && trappings(wear, skin, fit);
  const garb = () => {
  // A buttoned coat with wide cuffs and a flared skirt, trousers and big boots
  clay.layer({ color: '#5c4034', top: '#6e4e40', grain: 'cloth', blend: 0.05 }).blob('hips', [0, 0.42, 0], [0.165, 0.11, 0.15]).limb(['hips', 'legR', 'legR', 'shinR'], [[0.08, 0.4, 0], [0.108, 0.34, 0], [0.115, 0.24, -0.02], [0.115, 0.18, -0.01]], [0.09, 0.095, 0.08, 0.07], { mirror: true });
  const boots = clay.layer({ color: BOOT, top: '#7c553a', grain: 'leather', blend: 0.04, inside: (x, y) => Math.max(y - 0.215, 0.004 - y) });
  boots.limb('shinR', [[0.115, 0.23, -0.015], [0.115, 0.15, 0.0], [0.115, 0.08, 0.01]], [0.096, 0.086, 0.08], { mirror: true })
    .limb('footR', [[0.115, 0.07, 0.02], [0.118, 0.065, -0.07], [0.122, 0.062, -0.13]], [0.078, 0.078, 0.082], { mirror: true });
  clay.layer({ color: '#8a5f40', grain: 'leather', blend: 0.012 }).limb('shinR', [[0.115, 0.212, -0.013], [0.115, 0.19, -0.01]], [0.105, 0.103], { mirror: true })
    .limb('footR', [[0.116, 0.012, 0.03], [0.12, 0.012, -0.13]], [0.088, 0.09], { mirror: true, color: '#2e2019' });
  coat = clay.layer({ color: COAT, top: COAT_LIGHT, grain: 'cloth', blend: 0.05, inside: (x, y) => Math.max(y - 0.8, 0.44 - y) });
  coat.blob('chest', [0, 0.6, 0], [0.195, 0.19, 0.175]).blob('hips', [0, 0.47, -0.005], [0.2, 0.13, 0.185]);
  coat.limb(['chest', 'armR', 'armR', 'foreR', 'foreR'], [[0.11, 0.735, 0.01], S, [0.285, 0.635, 0.04], [0.35, 0.575, 0.035], [0.395, 0.53, 0.015]], [0.085, 0.085, 0.075, 0.078, 0.076], { mirror: true });
  clay.layer({ color: LEATHER, top: '#94623e', grain: 'leather', blend: 0.012 }).limb('foreR', [[0.37, 0.555, 0.03], [0.41, 0.515, 0.012]], [0.088, 0.098], { mirror: true });
  clay.layer({ color: COAT, top: COAT_LIGHT, grain: 'cloth' }).drape([[0.5, 0.198, 0.182], [0.4, 0.235, 0.225], [0.22, 0.285, 0.275]], {
    folds: 9, deep: 0.035, thick: 0.0195, hem: (a) => 0.012 * Math.sin(a * 9), open: (a, y) => (0.12 + (0.5 - y) * 1.1 - Math.abs(a)) * 0.2,
    bones: (x, y) => { const k = smooth(0.46, 0.26, y) * smooth(0.02, 0.14, Math.abs(x)) * 0.5; return [['hips', 1 - k], [x > 0 ? 'legR' : 'legL', k]]; },
  });
  const collar = clay.layer({ color: LEATHER, top: '#8f5f3e', grain: 'leather', blend: 0.03 });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2, at = (t, r, y) => [Math.sin(t) * r, y - Math.cos(t) * 0.02, -Math.cos(t) * r * 0.92];
    collar.limb('chest', [at(a, 0.12, 0.79), at(a + 0.39, 0.16, 0.755), at(a + 0.79, 0.12, 0.79)], [0.04, 0.045, 0.04], { blend: 0.02 });
  }
  }; if (!wear) garb();
  // Beard: thick locks that melt together, moustache on top
  const beard = clay.layer({ color: BEARD, top: BEARD_LIGHT, grain: 'hair', blend: 0.022 });
  for (let i = -5; i <= 5; i++) {
    const a = i * 0.27, x = Math.sin(a), z = Math.cos(a), l = 0.34 * (1 - Math.abs(i) * 0.105) + (i % 2 ? 0.02 : 0);
    beard.limb(['head', 'beard1', 'beard2'], [[x * 0.2, 0.955 + Math.max(0, Math.abs(i) - 3) * 0.045, -z * 0.165 - 0.01], [x * 0.19, 0.93 - l * 0.45, -z * 0.21 - 0.02], [x * 0.07, 0.93 - l, -z * 0.2 - 0.05]], [0.05, 0.056, 0.012]);
  }
  beard.limb(['head', 'beard1', 'beard2'], [[0, 0.94, -0.19], [0, 0.78, -0.27], [0, 0.6, -0.25]], [0.08, 0.075, 0.012], { blend: 0.04 });
  // Hair at the sides and back
  for (let i = 0; i < 9; i++) {
    const a = 1.5 + (i / 8) * (Math.PI * 2 - 3.0);
    beard.limb('head', [[Math.sin(a) * 0.215, 1.1, -Math.cos(a) * 0.19], [Math.sin(a) * 0.235, 0.97, -Math.cos(a) * 0.215 + 0.01], [Math.sin(a) * 0.2, 0.83 + (i % 2) * 0.03, -Math.cos(a) * 0.2 + 0.02]], [0.045, 0.052, 0.01]);
  }
  const tache = clay.layer({ color: '#b2906c', top: '#e6cba8', grain: 'hair', blend: 0.03 });
  tache.limb('head', [[0.006, 0.965, -0.262], [0.075, 0.95, -0.262], [0.155, 0.915, -0.215], [0.22, 0.945, -0.17]], [0.032, 0.04, 0.03, 0.006], { mirror: true })
    .limb('head', [[0.05, 1.163, -0.212], [0.1, 1.183, -0.207], [0.165, 1.155, -0.16]], [0.008, 0.017, 0.005], { mirror: true });

  const skins = clay.layers.length; if (wear) clothe(clay, skin, fit, wear);
  // The hat has a mesh of its own, as it makes way for one from the shop.
  const hatClay = new Clay({}, 0.019, coarse);
  Object.assign(hatClay, { bones: clay.bones, names: clay.names });
  const gold = new THREE.Color(GOLD), teal = new THREE.Color(TEAL), rust = new THREE.Color('#b85c2e'), plum = new THREE.Color('#5e3446');
  const hat = hatClay.layer({ color: TEAL, grain: 'cloth', blend: 0.03, paint(p, n, c) {
    c.copy(teal).lerp(gold, smooth(-0.01, 0.015, p.x + p.z * 0.25 - 0.01 + Math.sin(p.y * 30) * 0.004));
    const along = -p.x - 0.09;
    if (along > 0 && p.y > 1.34) c.lerp(Math.sin((along - p.y * 0.5) * 78) > 0 ? rust : plum, smooth(0, 0.05, along));
    // A seam between the two halves
    c.multiplyScalar(1 - 0.35 * smooth(0.012, 0.004, Math.abs(p.x + p.z * 0.25 - 0.002)));
  } });
  hat.limb(['head', 'head', 'hat1', 'hat2', 'hat3', 'hat3'], [[0, 1.2, 0.01], [0.005, 1.32, 0.03], [-0.03, 1.45, 0.06], [-0.15, 1.53, 0.1], [-0.29, 1.49, 0.14], [-0.34, 1.37, 0.15]], [0.225, 0.2, 0.15, 0.105, 0.072, 0.04]);
  for (let i = 0; i < 10; i++) {
    const at = (t) => [Math.sin(t) * 0.235, 1.185 + Math.sin(t * 4) * 0.01 + Math.cos(t) * -0.02, -Math.cos(t) * 0.215 + 0.01];
    const a = (i / 10) * Math.PI * 2, b = ((i + 1) / 10) * Math.PI * 2;
    hat.limb('head', [at(a), at((a + b) / 2), at(b)], [0.056, 0.064, 0.056], { blend: 0.02 });
  }
  // Soft creases in the cone
  for (const [y, r] of [[1.3, 0.222], [1.385, 0.196]]) for (const s of [-1, 1]) hat.limb('head', [[s * r * 0.9, y + 0.03, -0.05], [s * r * 0.55, y, -r * 0.82 + 0.03], [s * 0.05, y + 0.02, -r + 0.035]], [0.004, 0.012, 0.003], { cut: true, blend: 0.025 });
  const hatKit = new Kit()
    .add(ring(0.062, 0.014), SILVER, { at: [0, 1.225, -0.268], rot: [0.15, 0, 0], scale: [1, 1.12, 1], finish: 'metal' })
    .add(ball(16, 12), '#1d2c3a', { at: [0, 1.225, -0.262], scale: [0.057, 0.064, 0.018], finish: 'gloss' })
    .add(new THREE.OctahedronGeometry(1), CYAN, { at: [0, 1.225, -0.279], scale: [0.026, 0.042, 0.014], finish: 'glow' });
  const berry = new Kit().add(ball(18, 14), '#b8326e', { at: [-0.35, 1.315, 0.15], scale: [0.048, 0.062, 0.048], finish: 'gloss' }).add(rod(0.022, 0.03, 0.025, 8), GOLD, { at: [-0.347, 1.366, 0.15], finish: 'metal' });

  const head = new Kit();
  eyes(head, { x: 0.088, y: 1.082, z: -0.168, size: 0.062, white: '#f6f3ea', iris: '#2f9fb8', pupil: [0.42, 0.45], lid: SKIN, lidOpen: 0.62, lidTilt: -0.05, turn: 0.24 });
  const tip = new Kit().add(ring(0.024, 0.009), SILVER, { at: [0, 0.665, -0.262], rot: [Math.PI / 2 - 0.1, 0, 0], finish: 'metal' });

  const chest = new Kit();
  // Crossed straps with silver rings, buttons, and a rucksack with a blanket and scrolls
  const on = (x, y, lift = 0.008) => Clay.onto(coat, [x, y, -0.6], [0, 0, 1], lift);
  chest.add(limb([[0.16, 0.77, -0.06], on(0.12, 0.68), on(0.02, 0.57), on(-0.1, 0.48)], [0.015, 0.018, 0.018, 0.016], 8), LEATHER, { finish: 'leather' });
  chest.add(ring(0.03, 0.009), SILVER, { at: on(0.075, 0.63, 0.016), rot: [0.1, -0.4, 0], finish: 'metal' });
  for (const y of [0.6, 0.53]) chest.add(ball(10, 6), BRASS, { at: on(-0.035, y, 0.002), scale: [0.015, 0.015, 0.008], finish: 'metal' });
  chest.add(box(), LEATHER, { at: [0, 0.62, 0.225], scale: [0.24, 0.25, 0.12], top: '#8a5a38', finish: 'leather' })
    .add(ball(20, 12), DARK_LEATHER, { at: [0, 0.74, 0.225], scale: [0.135, 0.05, 0.08], finish: 'leather' })
    .add(box(), DARK_LEATHER, { at: [0, 0.68, 0.288], scale: [0.19, 0.11, 0.012], finish: 'leather' })
    .add(ring(0.018, 0.006), SILVER, { at: [0, 0.64, 0.297], finish: 'metal' })
    .add(rod(0.052, 0.052, 0.32, 16), '#7d8f3f', { at: [0, 0.475, 0.24], rot: [0, 0, Math.PI / 2] })
    .add(ring(0.054, 0.009), DARK_LEATHER, { at: [0.09, 0.475, 0.24], rot: [0, Math.PI / 2, 0], mirror: true })
    .add(rod(0.022, 0.022, 0.26, 10), '#efe3c0', { at: [0.1, 0.8, 0.22], rot: [0.1, 0, -0.25] })
    .add(rod(0.018, 0.018, 0.22, 10), '#e2d0a0', { at: [0.06, 0.8, 0.24], rot: [0.05, 0, 0.1] });
  const hips = new Kit();
  belt(hips, 0.485, 0.205, 0.93, LEATHER);
  hips.add(ring(0.046, 0.013), SILVER, { at: [0, 0.485, -0.205], finish: 'metal' });
  pouch(hips, [0.165, 0.43, -0.165], 0.058, -0.7);
  pouch(hips, [-0.165, 0.43, -0.165], 0.058, 0.7);
  if (rich(coarse)) {
    // A clasp with a rune, a book of spells on one side and two little bottles of light on the other
    chest.add(ring(0.034, 0.009), GOLD, { at: on(0.02, 0.7, 0.012), finish: 'metal' }).add(new THREE.OctahedronGeometry(1), CYAN, { at: on(0.02, 0.7, 0.012), scale: [0.018, 0.024, 0.012], finish: 'glow' });
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) chest.add(new THREE.OctahedronGeometry(1), GOLD, { at: on(s * (0.052 + i * 0.004), 0.66 - i * 0.032, 0.002), scale: [0.008, 0.012, 0.005], finish: 'metal' });
    hips.add(box(), '#6a2f3f', { at: [0.225, 0.36, 0.03], rot: [0.05, 0.1, -0.12], scale: [0.045, 0.16, 0.125], finish: 'leather' }).add(box(), '#efe3c0', { at: [0.226, 0.36, 0.022], rot: [0.05, 0.1, -0.12], scale: [0.033, 0.148, 0.125] })
      .add(ring(0.026, 0.007), GOLD, { at: [0.25, 0.36, 0.03], rot: [0, Math.PI / 2, 0], finish: 'metal' }).add(ball(10, 8), CYAN, { at: [0.25, 0.36, 0.03], scale: 0.013, finish: 'glow' });
    for (const [z, light] of [[-0.03, '#6af0b8'], [0.055, '#ffb84a']]) hips.add(ball(12, 10), light, { at: [-0.232, 0.375, z], scale: [0.026, 0.032, 0.026], finish: 'glow' }).add(rod(0.011, 0.014, 0.04, 8), '#8a6444', { at: [-0.232, 0.418, z] }).add(ring(0.02, 0.005), SILVER, { at: [-0.232, 0.403, z], rot: [Math.PI / 2, 0, 0], finish: 'metal' });
  }

  // Twisted staff with a crystal. It is held in the middle.
  const twist = (phase) => Array.from({ length: 9 }, (_, i) => [Math.cos(i * 1.5 + phase) * 0.016, Math.sin(i * 1.5 + phase) * 0.016, 0.56 - i * 0.155]);
  const weapon = new Kit()
    .add(limb(twist(0), [0.022, 0.03, 0.03, 0.034], 8), '#5a3626')
    .add(limb(twist(Math.PI), [0.02, 0.028, 0.03, 0.034], 8), '#7a4c32')
    .add(limb(twist(1.6), [0.012, 0.018, 0.018, 0.02], 6), '#8fae3e');
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    weapon.add(limb([[Math.cos(a) * 0.03, Math.sin(a) * 0.03, -0.64], [Math.cos(a) * 0.085, Math.sin(a) * 0.085, -0.74], [Math.cos(a) * 0.065, Math.sin(a) * 0.065, -0.84]], [0.024, 0.022, 0.006], 7), '#7a4c32');
  }
  weapon.add(rod(0.055, 0.075, 0.12, 6), CYAN, { at: [0, 0, -0.8], rot: [-Math.PI / 2, 0, 0], finish: 'glow' });
  weapon.add(cone(0.075, 0.13, 6), '#d6fbff', { at: [0, 0, -0.925], rot: [-Math.PI / 2, 0, 0], finish: 'glow' });
  weapon.add(ring(0.036, 0.013), color, { at: [0, 0, -0.45], scale: [1, 1, 3] });
  if (DETAILED) for (const [z, r] of [[-0.41, 0.039], [-0.49, 0.039], [-0.735, 0.088]]) weapon.add(ring(r, 0.007), GOLD, { at: [0, 0, z], finish: 'metal' });

  // Map in the other hand
  const map = new Kit().add(box(), '#dcc48f', { scale: [0.3, 0.34, 0.012], top: '#f0e0b4' });
  for (const [x, y, w, h] of [[-0.06, 0.08, 0.1, 0.006], [-0.01, 0.03, 0.006, 0.1], [0.05, -0.02, 0.12, 0.006], [0.1, -0.07, 0.006, 0.1], [-0.05, -0.08, 0.006, 0.09], [-0.08, -0.04, 0.07, 0.006]]) {
    map.add(box(), '#7a5a34', { at: [x, y, 0], scale: [w, h, 0.016] });
  }
  map.add(ball(8, 6), '#c8432f', { at: [0.09, 0.09, 0], scale: [0.018, 0.018, 0.01] });

  return { size: 0.78, clay, geometry: wear ? dressedOf('Muddletop bare', wear, clay, skins) : bodyOf(named('Muddletop', coarse), clay), hatGeometry: bodyOf(named('Muddletop hat', coarse), hatClay), hatRigid: { head: hatKit, hat3: berry }, weapon, map, dome: color, ends: [0.98, 0.56],
    rigid: { head, ...(wear ? kitsOf(other) : { chest, hips }), beard2: tip },
    lids: closedLids({ x: 0.088, y: 1.082, z: -0.168, size: 0.062, turn: 0.24 }, SKIN),
    fit: { eyes: { x: 0.088, y: 0.262, z: -0.175, size: 0.06, turn: 0.24 }, hat: { y: 0.385, z: 0.02, size: 0.225 }, neck: { y: 0.8, r: 0.17, front: -0.33 } } };
}
