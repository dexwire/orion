// The many creatures one can be. Each has a skeleton and a sculpted body of its own; horns, ears, tails, hair and beards go on any of them.
// They only differ in looks: nobody is stronger for being a troll.
import * as THREE from 'three';
import { bodyOf } from './bodies.js';
import { FINISH, Kit, ball, box, cone, lathe, limb, plume, ring, rod } from './kit.js';
import { mix, noise, smooth } from './noise.js';
import { Clay } from './sculpt.js';
import { belt, closedLids, eyes, fist, pouch } from './heroes.js';

const LEATHER = '#6b4329', DARK = '#432a1c', BRASS = '#d9a441', BONE = '#efe3c8', IRON = '#9aa3b0';
const to = (hex) => { const c = new THREE.Color(hex); return (out, k) => out.lerp(c, Math.min(1, Math.max(0, k))); };
const spots = (p, scale, from, till) => smooth(from, till, noise(p.x * scale + 60, p.y * scale + 40, p.z * scale + 60));

/**
 * kind of head: round, muzzle, frog or beak. h: its size. leg, sh: heights of hips and shoulders. sw: half the width of the shoulders. t: girth. at, lt: how thick arms and legs are. al: how long the arms are.
 * grain: what the body is covered with. tones: colours to choose from; the first is the usual one. pale: belly and muzzle. wear: clothes. feet: boot, paw, hoof or claw.
 * ears, horns, tail, hair, beard: what it usually has. eye: colours. snout: [length, width, height, drop].
 */
export const SPECIES = {
  human: { name: 'Human', head: 'round', tones: ['#e0a67e', '#f2c9a4', '#c4855a', '#8d5a3a', '#5e3a28'], wear: 'tunic', ears: 'small', hair: 'short', eye: '#5a7a4a' },
  elf: { name: 'Elf', head: 'round', leg: 0.58, sh: 1.0, sw: 0.185, t: 0.86, at: 0.84, lt: 0.86, h: 0.92, al: 1.05, tones: ['#f0cba8', '#d9a67e', '#a8744e', '#b8c8e0', '#8a7ab8'], wear: 'robe', ears: 'leaf', hair: 'long', eye: '#4a9ac4', nose: 0.7 },
  dwarf: { name: 'Dwarf', head: 'round', leg: 0.34, sh: 0.74, sw: 0.235, t: 1.28, at: 1.35, lt: 1.25, h: 1.05, al: 0.92, tones: ['#dc9a74', '#efc09a', '#b87a54', '#7a4c34', '#9aa0a8'], wear: 'plate', ears: 'small', hair: 'short', beard: 'braided', eye: '#6a4a2a', nose: 1.6 },
  orc: { name: 'Orc', head: 'round', leg: 0.52, sh: 1.02, sw: 0.27, t: 1.26, at: 1.45, lt: 1.25, h: 0.98, al: 1.12, tones: ['#7f9a54', '#5f7f4a', '#8a8f86', '#a86a4a', '#4a6a6a'], wear: 'straps', ears: 'pointed', hair: 'topknot', eye: '#d8a02c', nose: 1.1, tusks: 1, jaw: 1.25 },
  troll: { name: 'Troll', head: 'round', leg: 0.46, sh: 0.98, sw: 0.25, t: 1.12, at: 1.2, lt: 1.0, h: 1.0, al: 1.35, tones: ['#5f8f9a', '#6f7fae', '#7a9a6a', '#9a7f9a', '#7f8a94'], wear: 'straps', ears: 'long', hair: 'mohawk', eye: '#ffcf4a', nose: 2.5, tusks: 0.8, jaw: 1.15, feet: 'claw' },
  devilkin: { name: 'Devilkin', head: 'round', leg: 0.56, sh: 0.98, sw: 0.19, t: 0.92, at: 0.92, lt: 0.9, h: 0.95, tones: ['#b8443c', '#7a3a7a', '#4a5aa0', '#d88a6a', '#3f3a4a'], wear: 'vest', ears: 'pointed', horns: 'curled', tail: 'spade', hair: 'swept', eye: '#ffd23c', glow: true, feet: 'hoof' },
  mushroom: { name: 'Mushroom', head: 'round', leg: 0.3, sh: 0.66, sw: 0.17, t: 1.1, at: 0.95, lt: 1.1, h: 0.95, al: 0.85, tones: ['#efe0c8', '#d8c8e8', '#c8e0d0', '#e8b8a0', '#a89a8a'], wear: 'tunic', ears: 'none', hair: 'none', cap: true, eye: '#3a2a22', nose: 0.5, feet: 'paw' },
  cat: { name: 'Cat', head: 'muzzle', grain: 'hair', leg: 0.52, sh: 0.92, t: 0.9, at: 0.9, lt: 0.95, h: 0.95, tones: ['#c87f42', '#8a8a92', '#3a3538', '#efe6d8', '#a87a54'], pale: '#f6ead6', wear: 'vest', ears: 'cat', tail: 'cat', eye: '#9ad04a', slit: true, snout: [0.05, 0.95, 0.8, 0.01], whiskers: true, stripes: 1, feet: 'paw' },
  wolf: { name: 'Wolf', head: 'muzzle', grain: 'hair', leg: 0.56, sh: 1.0, sw: 0.23, t: 1.05, at: 1.1, lt: 1.0, h: 1.02, al: 1.08, tones: ['#7d8088', '#4a4648', '#b8a68c', '#e8e8ee', '#8a5a40'], pale: '#e4e0da', wear: 'straps', ears: 'fox', tail: 'bushy', eye: '#ffc23c', snout: [0.17, 1.0, 1, 0], mask: 1, feet: 'paw' },
  fox: { name: 'Fox', head: 'muzzle', grain: 'hair', leg: 0.5, sh: 0.88, sw: 0.18, t: 0.88, at: 0.86, lt: 0.86, h: 0.98, tones: ['#d8692c', '#efe8e0', '#5a5560', '#c89a5a', '#a03a2a'], pale: '#fbf1e2', wear: 'robe', ears: 'fox', tail: 'fox', eye: '#e8a02c', snout: [0.13, 0.72, 0.8, 0.01], mask: 1.2, socks: '#3a2a28', feet: 'paw' },
  rabbit: { name: 'Rabbit', head: 'muzzle', grain: 'hair', leg: 0.46, sh: 0.82, sw: 0.17, t: 0.95, at: 0.85, lt: 1.1, h: 0.98, al: 0.92, tones: ['#c8b098', '#f2eee8', '#8a7060', '#6a6870', '#e0b890'], pale: '#faf4ea', wear: 'tunic', ears: 'rabbit', tail: 'puff', eye: '#7a3a2a', snout: [0.045, 0.85, 0.85, 0.02], teeth: true, whiskers: true, feet: 'paw' },
  bear: { name: 'Bear', head: 'muzzle', grain: 'hair', leg: 0.44, sh: 0.98, sw: 0.27, t: 1.42, at: 1.45, lt: 1.35, h: 1.05, tones: ['#7a4e30', '#3a3030', '#e8e2d6', '#a8764a', '#5a5a64'], pale: '#d0a478', wear: 'vest', ears: 'round', tail: 'puff', eye: '#4a2c1a', snout: [0.09, 1.05, 0.95, 0.02], feet: 'paw' },
  mouse: { name: 'Mouse', head: 'muzzle', grain: 'hair', leg: 0.34, sh: 0.68, sw: 0.15, t: 0.92, at: 0.78, lt: 0.85, h: 0.95, al: 0.88, tones: ['#a89888', '#e8e4e0', '#7a6a60', '#c8a070', '#5a5660'], pale: '#f0e4d6', wear: 'tunic', ears: 'mouse', tail: 'mouse', eye: '#2a1c18', snout: [0.1, 0.55, 0.65, 0.03], whiskers: true, teeth: true, feet: 'paw' },
  bull: { name: 'Bull', head: 'muzzle', grain: 'hair', leg: 0.54, sh: 1.08, sw: 0.29, t: 1.36, at: 1.5, lt: 1.2, h: 1.05, al: 1.12, tones: ['#7a4a30', '#3a2c2a', '#c8a888', '#e8e0d4', '#5a5058'], pale: '#d8b494', wear: 'straps', ears: 'cow', horns: 'bull', tail: 'tuft', eye: '#3a2218', snout: [0.13, 1.25, 1.1, 0.045], ring: true, feet: 'hoof' },
  goat: { name: 'Goat', head: 'muzzle', grain: 'hair', leg: 0.56, sh: 0.96, sw: 0.19, t: 0.95, at: 0.92, lt: 0.9, h: 0.92, tones: ['#d8cab4', '#6a5444', '#f0ece4', '#a87c54', '#4a4648'], pale: '#f6efe2', wear: 'tunic', ears: 'cow', horns: 'ram', tail: 'puff', beard: 'goatee', eye: '#d8a83c', slit: true, snout: [0.14, 0.85, 0.95, 0.03], feet: 'hoof' },
  lizard: { name: 'Lizard', head: 'muzzle', grain: 'scales', leg: 0.54, sh: 0.98, sw: 0.215, t: 0.98, at: 1.02, lt: 1.0, h: 0.92, tones: ['#4f8a54', '#3a8a8a', '#a8a04a', '#b8643a', '#5a6a8a'], pale: '#e0dca8', wear: 'straps', ears: 'fins', tail: 'lizard', eye: '#ffb23c', slit: true, snout: [0.2, 0.95, 0.85, 0.02], feet: 'claw' },
  dragonkin: { name: 'Dragonkin', head: 'muzzle', grain: 'scales', leg: 0.58, sh: 1.08, sw: 0.26, t: 1.14, at: 1.22, lt: 1.1, h: 1.02, al: 1.08, tones: ['#a83a34', '#2f6a5a', '#3a4a8a', '#c89a3c', '#4a4650'], pale: '#ecc88a', wear: 'plate', ears: 'fins', horns: 'crown', tail: 'dragon', eye: '#ffd84a', glow: true, slit: true, snout: [0.19, 1.12, 1.05, 0], feet: 'claw' },
  frog: { name: 'Frog', head: 'frog', leg: 0.36, sh: 0.7, sw: 0.19, t: 1.15, at: 0.9, lt: 1.15, h: 1.0, tones: ['#6aa83f', '#3f9a8a', '#d89a2c', '#a85a8a', '#8a6a48'], pale: '#f0ecb8', wear: 'vest', ears: 'none', eye: '#e8b83c', slit: true, feet: 'web' },
  raven: { name: 'Raven', head: 'beak', grain: 'hair', leg: 0.52, sh: 0.92, sw: 0.2, t: 0.96, at: 0.95, lt: 0.7, h: 0.95, tones: ['#2f2f3c', '#e8e6e0', '#5a6a8a', '#8a4a3a', '#4a6a4a'], pale: '#5a5a70', wear: 'robe', ears: 'none', tail: 'feathers', hair: 'crest', eye: '#ffcf5a', feet: 'claw' },
};

const DEFAULTS = { leg: 0.5, sh: 0.92, sw: 0.2, t: 1, at: 1, lt: 1, h: 1, al: 1, nose: 1, jaw: 1, grain: 'skin', feet: 'boot', horns: 'none', tail: 'none', ears: 'none', hair: 'none', beard: 'none' };
const TAIL = [[0, -0.02, 0.13], [0, -0.07, 0.33], [0, -0.1, 0.55], [0, -0.05, 0.77]]; // from the hips

/** The skeleton of a species, and where its head is. */
function frameOf(p) {
  const { leg: L, sh, sw, al, h } = p, hips = L + 0.02, S = [sw, sh, 0.01], E = [S[0] + 0.152 * al, S[1] - 0.148 * al, 0.04], W = [E[0] + 0.136 * al, E[1] - 0.138 * al, 0], lx = 0.062 + sw * 0.3 + p.lt * 0.006, neck = sh + 0.1;
  const bones = {
    hips: { at: [0, hips, 0] }, chest: { at: [0, mix(hips, sh, 0.45), 0], parent: 'hips' }, head: { at: [0, neck, -0.01], parent: 'chest' },
    armR: { at: S, parent: 'chest' }, foreR: { at: E, parent: 'armR' }, handR: { at: W, parent: 'foreR' },
    legR: { at: [lx, L, 0], parent: 'hips' }, shinR: { at: [lx + 0.012, L * 0.5 + 0.045, -0.035], parent: 'legR' }, footR: { at: [lx + 0.012, 0.09, 0.02], parent: 'shinR' },
  };
  TAIL.forEach(([x, y, z], i) => { bones[`tail${i + 1}`] = { at: [x, hips + y, z], parent: i ? `tail${i}` : 'hips' }; });
  return { bones, S, E, W, lx, hips, chest: mix(hips, sh, 0.45), neck, middle: neck + 0.235 * h };
}

/** Everything sculpted: body and clothes. */
function sculptBody(name, p) {
  const f = frameOf(p), { S, E, W, lx, hips, middle } = f, { sh, t, at, lt, h, leg: L, grain } = p;
  const clay = new Clay(f.bones, 0.0172 * Math.max(0.92, Math.min(1.12, 0.6 + sh * 0.45)), 1);
  const H = (x, y, z) => [x * h, middle + y * h, z * h], base = p.tones[0], pale = to(p.pale ?? base), dark = to('#2a1c1a'), blush = to('#d8604a'), sock = to(p.socks ?? base), furry = grain === 'hair', light = `#${new THREE.Color(base).lerp(new THREE.Color('#fff2dc'), 0.22).getHexString()}`;
  const skin = clay.layer({ color: base, grain, blend: 0.06, paint(q, n, c) {
    const y = (q.y - middle) / h, x = Math.abs(q.x) / h, z = q.z / h, up = q.y > f.neck + 0.02;
    if (p.pale) {
      // A pale front from the chin down, and a pale muzzle
      if (!up) pale(c, smooth(0.13 * t, 0.07 * t, Math.abs(q.x)) * smooth(0.1, -0.5, n.z) * (grain === 'scales' ? 0.92 - 0.25 * smooth(0.4, 0.95, Math.sin(q.y * 92)) : 0.85) * (Math.abs(q.x) < sh && q.y > L * 0.8 ? 1 : 0));
      else if (p.head === 'muzzle') pale(c, smooth(-0.02, -0.075, y + (p.mask ? smooth(0.05, 0.16, x) * 0.05 * p.mask - 0.015 : 0)) * smooth(0.03, -0.12, z) * 0.9);
      else if (p.head === 'frog') pale(c, smooth(-0.03, -0.09, y) * smooth(0.1, -0.1, z));
      if (q.z > 0.16 && !up) pale(c, smooth(-0.35, -0.75, n.y) * 0.7);
    }
    if (p.stripes) dark(c, smooth(0.35, 0.8, Math.sin(q.y * 60 + noise(q.x * 14 + 40, q.y * 14, q.z * 14 + 40) * 7)) * smooth(-0.35, 0.25, n.z + (up ? smooth(0.02, 0.14, y) * 0.5 : 0)) * 0.42);
    if (p.socks) sock(c, Math.max(smooth(W[1] + 0.16, W[1] + 0.05, q.y) * smooth(S[0] + 0.1, S[0] + 0.16, Math.abs(q.x)), smooth(0.24, 0.12, q.y)) * 0.92);
    if (grain === 'scales' || p.head === 'frog') dark(c, spots(q, 17, 0.62, 0.76) * smooth(-0.2, 0.4, n.z) * 0.38);
    if (p.head === 'round' && up) {
      blush(c, smooth(0.075, 0.015, Math.hypot(x - 0.115, (y + 0.075) * 1.2)) * smooth(0, -0.4, n.z) * 0.3 + smooth(0.07, 0.02, Math.hypot(x, (y + 0.055) * 1.1, z + 0.225 + p.nose * 0.025)) * 0.28 * Math.min(1.5, p.nose));
      pale(c, smooth(0.08, 0.17, y) * smooth(-0.1, -0.7, n.z) * 0.15);
    }
  } });
  // Trunk, neck, limbs
  skin.blob('hips', [0, hips + 0.01, 0], [0.155 * t, 0.125, 0.142 * t])
    .blob('chest', [0, mix(hips, sh, 0.5), -0.012 * (t - 1) * 4], [0.158 * t, (sh - hips) * 0.46, 0.138 * t], { top: light })
    .blob('chest', [0, sh - 0.05, 0.008], [0.86 * p.sw + 0.03, 0.095 + 0.02 * t, 0.115 * mix(1, t, 0.6)], { top: light });
  skin.limb(['chest', 'chest', 'head'], [[0, sh - 0.05, 0.015], [0, sh + 0.045, 0.012], [0, f.neck + 0.05, 0]], [0.11 * mix(1, t, 0.5), 0.078 * mix(1, t, 0.7), 0.085 * mix(1, t, 0.5)]);
  const trunk = skin.shapes.length;
  skin.limb(['chest', 'armR', 'armR', 'foreR', 'foreR'], [[S[0] - 0.07, sh + 0.005, 0.01], S, [mix(S[0], E[0], 0.62), mix(S[1], E[1], 0.62), 0.036], [mix(E[0], W[0], 0.3), mix(E[1], W[1], 0.3), 0.035], W], [0.06, 0.063, 0.052, 0.052, 0.038].map((v) => v * mix(1, at, 0.9)), { mirror: true });
  const legs = skin.shapes.length;
  skin.limb(['hips', 'legR', 'legR', 'shinR', 'shinR'], [[lx * 0.72, hips + 0.01, 0], [lx, L * 0.88, 0], [lx + 0.012, L * 0.54 + 0.04, -0.034], [lx + 0.012, L * 0.4 + 0.02, -0.02], [lx + 0.012, 0.09, 0.02]], [0.086, 0.09, 0.064, 0.06, 0.044].map((v) => v * mix(1, lt, 0.9)), { mirror: true });
  const x = lx + 0.014, k = mix(1, lt, 0.5);
  if (p.feet === 'paw') skin.limb('footR', [[x, 0.075, 0.03], [x + 0.004, 0.06, -0.05], [x + 0.008, 0.048, -0.125]], [0.05 * k, 0.058 * k, 0.052 * k], { mirror: true }).blob('footR', [x - 0.032, 0.036, -0.165], [0.027 * k, 0.03, 0.036], { mirror: true, blend: 0.02 }).blob('footR', [x + 0.01, 0.036, -0.178], [0.027 * k, 0.03, 0.036], { mirror: true, blend: 0.02 }).blob('footR', [x + 0.05, 0.036, -0.16], [0.026 * k, 0.029, 0.035], { mirror: true, blend: 0.02 });
  if (['claw', 'web'].includes(p.feet)) for (const [dx, dz] of [[-0.055, -0.19], [0.006, -0.225], [0.066, -0.18]]) skin.limb('footR', [[x, 0.08, 0.02], [x + dx * 0.5, 0.055, -0.09], [x + dx * (p.feet === 'web' ? 1.35 : 1), 0.034, dz]], [0.045 * k, 0.042 * k, 0.028], { mirror: true, blend: p.feet === 'web' ? 0.055 : 0.028 });
  if (p.feet === 'boot' || p.feet === 'hoof') skin.limb('footR', [[x, 0.08, 0.02], [x + 0.004, 0.05, -0.08]], [0.045, 0.05], { mirror: true });

  // The head
  const head = skin.shapes.length;
  if (p.head === 'round') {
    const j = p.jaw;
    skin.blob('head', H(0, 0.03, 0.012), [0.205 * h, 0.195 * h, 0.2 * h], { top: light })
      .blob('head', H(0, -0.085, -0.045), [0.16 * h * j, 0.115 * h, 0.15 * h], { top: light })
      .blob('head', H(0.098 * j, -0.085, -0.105), [0.066 * h, 0.06 * h, 0.06 * h], { mirror: true, blend: 0.05, color: light })
      .blob('head', H(0, -0.175, -0.125), [0.062 * h * j * j, 0.045 * h, 0.05 * h], { blend: 0.06, color: light })
      .blob('head', H(0.088, 0.0, -0.2), [0.056 * h, 0.05 * h, 0.04 * h], { cut: true, mirror: true, blend: 0.045 })
      .limb('head', [H(0.03, 0.06, -0.185), H(0.09, 0.076, -0.178), H(0.155, 0.056, -0.135)], [0.017 * h, 0.022 * h * j, 0.014 * h], { mirror: true, blend: 0.045, color: light })
      .limb('head', [H(-0.075, -0.115, -0.175), H(-0.035, -0.128, -0.193), H(0, -0.131, -0.198), H(0.035, -0.128, -0.193), H(0.075, -0.115, -0.175)], [0.01, 0.017, 0.019, 0.017, 0.01].map((v) => v * h * j), { blend: 0.028, color: light });
    const n = p.nose, long = n > 2; // a troll's hangs down
    skin.limb('head', long ? [H(0, 0.02, -0.18), H(0, -0.02, -0.255), H(0, -0.09, -0.31), H(0, -0.14, -0.3)] : [H(0, 0.012, -0.175), H(0, -0.028, -0.2 - n * 0.018), H(0, -0.056, -0.21 - n * 0.026)], long ? [0.026, 0.038, 0.044, 0.026].map((v) => v * h) : [0.018, 0.02 + n * 0.006, 0.022 + n * 0.012].map((v) => v * h), { blend: 0.035, color: light });
    if (!long) skin.blob('head', H(0.024 * n ** 0.5, -0.062, -0.196 - n * 0.02), [0.018 * n ** 0.5 * h, 0.016 * h, 0.02 * h], { mirror: true, blend: 0.022, color: light });
  } else if (p.head === 'muzzle') {
    const [l, w, tall, drop] = p.snout;
    skin.blob('head', H(0, 0.025, 0.005), [0.195 * h, 0.178 * h, 0.19 * h], { top: light })
      .blob('head', H(0.1, -0.06, -0.055), [0.09 * h, 0.085 * h, 0.09 * h], { mirror: true })
      .limb('head', [H(0, -0.03, -0.08), H(0, -0.045 - drop, -0.17 - l * 0.45), H(0, -0.05 - drop * 1.4, -0.185 - l)], [0.125 * h, 0.088 * h * mix(1, w, 0.8), 0.062 * h * w * mix(1, tall, 0.5)], { blend: 0.07 })
      .limb('head', [H(0, -0.11, -0.06), H(0, -0.115 - drop, -0.15 - l * 0.45), H(0, -0.108 - drop * 1.3, -0.165 - l * 0.9)], [0.09 * h, 0.058 * h * w, 0.036 * h * w], { blend: 0.03, color: p.pale })
      .limb('head', [H(0.05, 0.075, -0.165), H(0.105, 0.095, -0.13), H(0.15, 0.07, -0.06)], [0.022 * h, 0.03 * h, 0.02 * h], { mirror: true, blend: 0.045, top: light })
      .blob('head', H(0.095, 0.02, -0.165), 0.046 * h, { cut: true, mirror: true, blend: 0.03 });
    if (furry && !p.slit) skin.blob('head', H(0.165, -0.075, 0.0), [0.055 * h, 0.075 * h, 0.06 * h], { mirror: true, blend: 0.05 });
  } else if (p.head === 'frog') {
    skin.blob('head', H(0, -0.01, 0.0), [0.255 * h, 0.15 * h, 0.21 * h], { top: light }).blob('head', H(0, -0.085, -0.03), [0.235 * h, 0.095 * h, 0.195 * h], { color: p.pale, blend: 0.04 })
      .blob('head', H(0.118, 0.115, -0.06), 0.082 * h, { mirror: true, blend: 0.05, top: light }).blob('head', H(0.13, 0.13, -0.135), 0.05 * h, { cut: true, mirror: true, blend: 0.03 });
  } else {
    skin.blob('head', H(0, 0.03, 0.0), [0.185 * h, 0.185 * h, 0.19 * h], { top: light }).blob('head', H(0, -0.07, -0.03), [0.15 * h, 0.12 * h, 0.15 * h]).limb('head', [H(0.04, 0.075, -0.17), H(0.1, 0.095, -0.14), H(0.15, 0.08, -0.07)], [0.018 * h, 0.026 * h, 0.016 * h], { mirror: true, blend: 0.04 }).blob('head', H(0.09, 0.025, -0.17), 0.045 * h, { cut: true, mirror: true, blend: 0.03 });
  }
  fist(clay, skin, 'handR', W, [0.7, -0.71], 0.05 * mix(1, at, 0.75));

  // Trousers are of leather, so that only the clothes above take the chosen colour.
  const all = skin.shapes.map((_, i) => i), waist = hips + 0.075, torn = (a, b) => Math.sin(a * 55 + b * 48) * 0.006, short = p.feet !== 'boot';
  clay.layer({ color: '#54433f', top: '#6b5650', grain: 'leather', blend: 0.05, inside: (q, y, z) => Math.max(y - waist, L * (short ? 0.5 : 0.36) + 0.02 + torn(q, z) - y) })
    .blob('hips', [0, hips, 0], [0.172 * t, 0.13, 0.158 * t]).limb(['hips', 'legR', 'legR', 'shinR'], [[lx * 0.72, hips, 0], [lx, L * 0.86, 0], [lx + 0.012, L * 0.52 + 0.03, -0.033], [lx + 0.012, L * 0.3, -0.01]], [0.104, 0.112, 0.092, 0.084].map((v) => v * mix(1, lt, 0.9)), { mirror: true });
  if (p.feet === 'boot') clay.layer({ color: '#4d3222', top: '#7a5236', grain: 'leather', blend: 0.04 }).limb(['shinR', 'shinR', 'footR'], [[x - 0.002, L * 0.42 + 0.02, -0.022], [x - 0.002, L * 0.25 + 0.02, -0.002], [x, 0.09, 0.018]], [0.08 * k, 0.068 * k, 0.062 * k], { mirror: true }).limb('footR', [[x, 0.062, 0.035], [x + 0.004, 0.058, -0.06], [x + 0.01, 0.052, -0.14]], [0.06 * k, 0.062 * k, 0.056 * k], { mirror: true }).limb('shinR', [[x - 0.002, L * 0.43 + 0.03, -0.022], [x - 0.002, L * 0.4 + 0.02, -0.02]], [0.09 * k, 0.088 * k], { mirror: true, color: '#8a6040', blend: 0.012 });
  if (p.feet === 'hoof') clay.layer({ color: '#3a2c28', top: '#5a463c', grain: 'skin', blend: 0.02 }).limb('footR', [[x, 0.1, 0.01], [x, 0.04, -0.045]], [0.05 * k, 0.078 * k], { mirror: true, flat: 1.05 }).blob('footR', [x, 0.03, -0.14], [0.008, 0.07, 0.06], { cut: true, mirror: true, blend: 0.01 });

  const cloth = '#5a78a8', folds = (rows, options) => clay.layer({ color: cloth, grain: 'cloth' }).drape(rows, { thick: 0.0175, z: 0.004, bones: (q, y) => { const v = smooth(hips, L * 0.35, y) * smooth(0.02, 0.14, Math.abs(q)) * 0.55; return [['hips', 1 - v], [q > 0 ? 'legR' : 'legL', v]]; }, ...options });
  const notHead = all.filter((i) => i >= head || (i >= legs && i < head)), noArms = all.filter((i) => i >= trunk), neckline = sh + 0.052;
  if (p.wear === 'tunic' || p.wear === 'plate') {
    const sleeve = mix(E[1], S[1], 0.12);
    clay.layer({ color: cloth, grain: 'cloth', blend: 0.05, inside: (q, y, z) => Math.max(y - neckline - (z < 0 ? -0.03 * smooth(0.09, 0, Math.abs(q)) : 0.01), waist - 0.03 - y, Math.abs(q) > S[0] + 0.04 ? sleeve + (Math.abs(q) - S[0]) * 0.55 - 0.08 - y : -1) }).over(skin, 0.021, notHead);
    folds([[waist, 0.176 * t + 0.008, 0.162 * t + 0.008], [hips - 0.04, 0.2 * t + 0.012, 0.19 * t + 0.012], [L * 0.62, 0.235 * t + 0.015, 0.225 * t + 0.02]], { folds: 8, deep: 0.026, hem: (a) => 0.018 * Math.abs(Math.sin(a * 4)), open: p.wear === 'plate' ? null : (a) => (0.1 - Math.abs(Math.abs(a) - 1.5)) * 0.2 });
  } else if (p.wear === 'vest') {
    clay.layer({ color: cloth, grain: 'cloth', blend: 0.05, inside: (q, y, z) => Math.max(y - neckline, waist - 0.05 - y, z < 0 ? 0.045 + (sh - y) * 0.12 - Math.abs(q) : -1) }).over(skin, 0.024, noArms);
    folds([[waist - 0.02, 0.178 * t + 0.008, 0.162 * t + 0.008], [hips - 0.03, 0.2 * t + 0.01, 0.19 * t + 0.01], [L * 0.7, 0.222 * t + 0.012, 0.215 * t + 0.015]], { folds: 7, deep: 0.02, open: (a) => (0.55 - Math.abs(a)) * 0.2, hem: (a) => 0.03 * Math.abs(Math.sin(a * 5)) });
  } else if (p.wear === 'robe') {
    const cuff = mix(W[1], E[1], 0.3);
    const robe = clay.layer({ color: cloth, grain: 'cloth', blend: 0.05, inside: (q, y, z) => Math.max(y - neckline - 0.012, waist - 0.03 - y, Math.abs(q) > E[0] ? cuff - y - (Math.abs(q) - W[0]) * 0.4 : -1) });
    robe.over(skin, 0.02, notHead).limb('foreR', [[mix(E[0], W[0], 0.25), mix(E[1], W[1], 0.25), 0.03], [mix(E[0], W[0], 0.8), mix(E[1], W[1], 0.8), 0.01]], [0.07 * at + 0.004, 0.09 * at], { mirror: true });
    folds([[waist, 0.172 * t + 0.008, 0.158 * t + 0.008], [hips - 0.05, 0.198 * t + 0.01, 0.19 * t + 0.01], [L * 0.22 + 0.02, 0.265 * t + 0.02, 0.265 * t + 0.03]], { folds: 9, deep: 0.036, hem: (a) => 0.012 * Math.abs(Math.sin(a * 6)), open: (a, y) => (0.05 + (hips - y) * 0.75 - Math.abs(a)) * 0.2 });
    // A sash and a hood that hangs down the back
    const hood = clay.layer({ color: '#d8c8a4', grain: 'cloth', blend: 0.045 });
    for (let i = 0; i < 9; i++) { const at2 = (v) => [Math.sin(v) * 0.13 * mix(1, t, 0.5), sh + 0.052 - Math.cos(v) * 0.032, -Math.cos(v) * 0.115 + 0.015], a = 0.35 + (i / 9) * 5.58, b = 0.35 + ((i + 1) / 9) * 5.58; hood.limb('chest', [at2(a), at2((a + b) / 2), at2(b)], [0.032, 0.038, 0.032], { blend: 0.02 }); }
  } else {
    // A kilt, and a strap across the chest (see the kits)
    folds([[waist + 0.01, 0.18 * t + 0.008, 0.165 * t + 0.008], [hips - 0.04, 0.205 * t + 0.012, 0.195 * t + 0.012], [L * 0.52, 0.24 * t + 0.018, 0.235 * t + 0.02]], { folds: 10, deep: 0.03, hem: (a) => 0.045 * Math.abs(Math.sin(a * 7.5)) + 0.02 * Math.abs(Math.sin(a * 17)) });
    clay.layer({ color: cloth, grain: 'cloth', blend: 0.012 }).limb('foreR', [[mix(E[0], W[0], 0.3), mix(E[1], W[1], 0.3), 0.034], [mix(E[0], W[0], 0.75), mix(E[1], W[1], 0.75), 0.012]], [0.062 * at + 0.004, 0.052 * at + 0.004], { mirror: true });
  }
  return { ...f, clay, skin, H };
}

// ---------------------------------------------------------------- Parts for everyone

/** Drawn around the middle of a head of radius 0.2. c: colour of the body, d: a darker one, l: a lighter one. */
const EARS = {
  none: () => null,
  small: (k, c) => k.add(ball(14, 10), c, { at: [0.2, -0.02, 0.02], rot: [0, 0.3, 0.12], scale: [0.026, 0.05, 0.036], mirror: true }).add(ball(10, 8), '#a8604a', { at: [0.217, -0.02, 0.005], rot: [0, 0.3, 0.12], scale: [0.012, 0.03, 0.02], mirror: true }),
  pointed: (k, c, d) => leaf(k, c, d, [[0.18, -0.03, 0.02], [0.25, 0.02, 0.045], [0.33, 0.09, 0.09]], [0.04, 0.045, 0.004]),
  leaf: (k, c, d) => leaf(k, c, d, [[0.18, -0.03, 0.02], [0.27, 0.03, 0.06], [0.35, 0.09, 0.11], [0.43, 0.13, 0.17]], [0.036, 0.046, 0.034, 0.003]),
  long: (k, c, d) => leaf(k, c, d, [[0.18, -0.02, 0.02], [0.3, 0.02, 0.05], [0.42, 0.03, 0.1], [0.52, -0.02, 0.15]], [0.045, 0.066, 0.05, 0.004]),
  cat: (k, c, d) => peak(k, c, d, 0.105, 0.14, 0.075, 0.15, 0.32),
  fox: (k, c, d) => peak(k, c, d, 0.11, 0.135, 0.08, 0.215, 0.26),
  round: (k, c, d) => k.add(ball(18, 12), c, { at: [0.135, 0.16, 0.01], scale: [0.07, 0.07, 0.035], finish: 'hair', mirror: true }).add(ball(14, 10), d, { at: [0.137, 0.16, -0.015], scale: [0.045, 0.045, 0.02], finish: 'hair', mirror: true }),
  mouse: (k, c, d) => k.add(ball(22, 14), c, { at: [0.185, 0.16, 0.02], rot: [0, -0.3, 0], scale: [0.115, 0.12, 0.028], finish: 'hair', mirror: true }).add(ball(18, 12), '#e0a090', { at: [0.18, 0.157, 0.0], rot: [0, -0.3, 0], scale: [0.086, 0.09, 0.018], mirror: true }),
  rabbit: (k, c, d) => k.add(limb([[0.07, 0.15, 0.02], [0.095, 0.3, 0.04], [0.12, 0.45, 0.075], [0.135, 0.56, 0.12]], [0.042, 0.062, 0.055, 0.012], 14), c, { scale: 1, finish: 'hair', mirror: true }).add(limb([[0.075, 0.2, -0.02], [0.097, 0.31, -0.012], [0.12, 0.43, 0.022]], [0.02, 0.036, 0.022], 10), '#e0a090', { mirror: true }),
  cow: (k, c, d) => leaf(k, c, d, [[0.16, 0.06, 0.03], [0.26, 0.055, 0.04], [0.36, 0.01, 0.06]], [0.04, 0.062, 0.012], 'hair'),
  floppy: (k, c, d) => k.add(limb([[0.13, 0.15, 0.02], [0.21, 0.12, 0.01], [0.235, 0.0, -0.005], [0.22, -0.13, -0.01]], [0.04, 0.05, 0.062, 0.03], 12), c, { finish: 'hair', mirror: true }),
  fins: (k, c, d) => { for (const [y, l, up] of [[0.05, 0.17, 0.09], [-0.01, 0.19, 0.03], [-0.065, 0.14, -0.04]]) k.add(limb([[0.14, y, 0.05], [0.14 + l * 0.6, y + up * 0.6, 0.11], [0.14 + l, y + up * 1.2, 0.18]], [0.032, 0.02, 0.003], 8), d, { top: c, mirror: true }); },
};
/** A flat ear that points sideways, hollow in front. */
function leaf(k, c, d, points, radii, finish = 'matte') {
  const g = limb(points, radii, 14);
  g.translate(-points[0][0], -points[0][1], -points[0][2]);
  k.add(g, c, { at: points[0], scale: [1, 1, 0.55], finish, mirror: true });
  const inner = limb(points.map(([x, y, z]) => [x, y, z]), radii.map((r) => r * 0.62), 10);
  inner.translate(-points[0][0], -points[0][1], -points[0][2]);
  k.add(inner, d, { at: [points[0][0] + 0.012, points[0][1], points[0][2] - radii[1] * 0.42], scale: [0.86, 0.9, 0.4], mirror: true });
}
/** An upright ear like a cat's: r from the middle of the head, w wide, l long, leaning out. */
function peak(k, c, d, x, y, w, l, lean) {
  const g = limb([[0, -0.03, 0], [0, l * 0.35, 0.004], [0, l * 0.75, 0.012], [0, l, 0.02]], [w * 0.95, w * 0.86, w * 0.42, 0.004], 14);
  k.add(g, c, { at: [x, y, 0.01], rot: [-0.06, 0, -lean], scale: [1, 1, 0.5], finish: 'hair', mirror: true });
  k.add(limb([[0, 0, 0], [0, l * 0.4, 0], [0, l * 0.78, 0.004]], [w * 0.6, w * 0.56, 0.006], 10), d, { at: [x, y, -w * 0.26], rot: [-0.06, 0, -lean], scale: [1, 1, 0.4], mirror: true });
}

const horn = (k, points, radii, color, tip = BONE) => { k.add(limb(points, radii, 12), color, { top: tip, mirror: true }); for (let i = 1; i < 4; i++) { const t = i * 0.17, n = points.length - 1, a = Math.floor(t * n), f = t * n - a, p = points[a].map((v, j) => mix(v, points[a + 1][j], f)), d = points[a].map((v, j) => points[a + 1][j] - v), len = Math.hypot(...d); const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(d[0] / len, d[1] / len, d[2] / len)), e = new THREE.Euler().setFromQuaternion(q); k.add(ring(mix(radii[a], radii[a + 1], f) * 1.02, 0.005), color, { at: p, rot: [e.x, e.y, e.z], mirror: true }); } };
const HORNS = {
  none: () => null,
  nubs: (k, c) => horn(k, [[0.09, 0.15, -0.06], [0.1, 0.2, -0.07], [0.105, 0.235, -0.06]], [0.03, 0.023, 0.005], c),
  curled: (k, c) => horn(k, [[0.1, 0.13, -0.06], [0.15, 0.22, -0.05], [0.17, 0.32, 0.03], [0.14, 0.4, 0.12]], [0.04, 0.034, 0.022, 0.004], c),
  swept: (k, c) => horn(k, [[0.1, 0.14, -0.03], [0.15, 0.22, 0.08], [0.17, 0.26, 0.24], [0.15, 0.24, 0.4]], [0.045, 0.038, 0.024, 0.004], c),
  ram: (k, c) => horn(k, [[0.1, 0.15, -0.02], [0.18, 0.23, 0.06], [0.27, 0.19, 0.12], [0.31, 0.05, 0.1], [0.28, -0.07, 0.0], [0.26, -0.09, -0.1], [0.28, -0.02, -0.16]], [0.05, 0.052, 0.048, 0.042, 0.032, 0.02, 0.005], c),
  bull: (k, c) => horn(k, [[0.13, 0.12, 0.0], [0.26, 0.15, -0.01], [0.36, 0.23, -0.03], [0.38, 0.37, -0.05]], [0.05, 0.044, 0.03, 0.004], c),
  crown: (k, c) => { for (const [x, l, y] of [[0.045, 0.2, 0.17], [0.1, 0.26, 0.15], [0.15, 0.2, 0.09]]) k.add(limb([[x, y, 0.03], [x * 1.25, y + l * 0.35, 0.1], [x * 1.5, y + l * 0.55, 0.12 + l]], [0.03, 0.022, 0.003], 10), c, { top: BONE, mirror: true }); },
  antlers: (k, c) => { const put = (pts, r) => k.add(limb(pts, r, 9), c, { top: BONE, mirror: true }); put([[0.08, 0.15, 0.0], [0.14, 0.28, 0.05], [0.24, 0.4, 0.08], [0.25, 0.56, 0.05]], [0.026, 0.022, 0.018, 0.004]); put([[0.12, 0.25, 0.04], [0.13, 0.33, -0.05], [0.12, 0.4, -0.09]], [0.017, 0.013, 0.003]); put([[0.21, 0.38, 0.075], [0.31, 0.43, 0.06], [0.36, 0.52, 0.04]], [0.017, 0.013, 0.003]); put([[0.245, 0.46, 0.07], [0.2, 0.54, 0.09], [0.18, 0.62, 0.09]], [0.013, 0.01, 0.003]); },
  unicorn: (k) => { k.add(cone(0.034, 0.36, 14), '#f4e6c0', { at: [0, 0.3, -0.13], rot: [-0.42, 0, 0], top: '#fff8e8', finish: 'gloss' }); for (let i = 0; i < 6; i++) k.add(ring(0.03 - i * 0.0045, 0.005), BRASS, { at: [0, 0.175 + i * 0.048, -0.075 - i * 0.021], rot: [Math.PI / 2 - 0.3 + (i % 2) * 0.2, 0, 0], finish: 'metal' }); },
};

/** Sculpted once for a skeleton of its own, and then moved to whoever wears them. */
const PIECES = {
  tails: {
    lizard: { grain: 'scales', shape: (l) => l.limb(T6, [[0, 0.03, 0.05], [0, -0.02, 0.18], [0, -0.075, 0.36], [0, -0.1, 0.56], [0, -0.05, 0.78], [0, 0.03, 0.95]], [0.115, 0.095, 0.072, 0.05, 0.028, 0.007]) },
    dragon: { grain: 'scales', shape: (l) => { l.limb(T6, [[0, 0.03, 0.05], [0, -0.02, 0.18], [0, -0.075, 0.36], [0, -0.1, 0.56], [0, -0.05, 0.78], [0, 0.05, 1.0]], [0.14, 0.12, 0.09, 0.062, 0.036, 0.01]); for (let i = 0; i < 6; i++) { const z = 0.2 + i * 0.12, y = [-0.02, -0.055, -0.085, -0.095, -0.075, -0.03][i], r = 0.115 - i * 0.014; l.limb(`tail${Math.min(4, 1 + Math.round(i * 0.7))}`, [[0, y + r * 0.7, z], [0, y + r * 1.75, z + 0.06]], [0.024, 0.003], { flat: 0.5, blend: 0.02, color: '#e8d8b0' }); } } },
    cat: { grain: 'hair', shape: (l) => l.limb(T6, [[0, 0.02, 0.08], [0, -0.01, 0.2], [0, -0.05, 0.36], [0, -0.06, 0.54], [0, 0.03, 0.72], [0, 0.17, 0.78]], [0.04, 0.036, 0.035, 0.035, 0.034, 0.024]) },
    fox: { grain: 'hair', shape: (l) => l.limb(T6, [[0, 0.02, 0.07], [0, -0.02, 0.2], [0, -0.07, 0.38], [0, -0.09, 0.58], [0, -0.02, 0.78], [0, 0.09, 0.94]], [0.045, 0.075, 0.12, 0.14, 0.1, 0.01], {}), tip: 0.68 },
    bushy: { grain: 'hair', shape: (l) => l.limb(['hips', 'tail1', 'tail2', 'tail3', 'tail3'], [[0, 0.02, 0.07], [0, -0.04, 0.2], [0, -0.13, 0.36], [0, -0.2, 0.52], [0, -0.22, 0.68]], [0.045, 0.07, 0.092, 0.075, 0.008]), tip: 0.52 },
    puff: { grain: 'hair', shape: (l) => l.blob('tail1', [0, 0.02, 0.17], [0.075, 0.075, 0.07]).blob('tail1', [0, 0.05, 0.2], [0.045, 0.045, 0.04]) },
    mouse: { grain: 'skin', color: '#d89a88', shape: (l) => l.limb(T6, [[0, 0.0, 0.1], [0, -0.05, 0.22], [0, -0.11, 0.4], [0, -0.1, 0.6], [0, -0.02, 0.8], [0, 0.1, 0.96]], [0.026, 0.023, 0.02, 0.017, 0.013, 0.004]) },
    spade: { grain: 'skin', shape: (l) => l.limb(T6, [[0, 0.02, 0.08], [0, -0.03, 0.2], [0, -0.1, 0.36], [0, -0.1, 0.56], [0, 0.0, 0.74], [0, 0.1, 0.8]], [0.042, 0.034, 0.028, 0.023, 0.019, 0.016]).limb('tail4', [[0, 0.09, 0.8], [0, 0.16, 0.83], [0, 0.23, 0.87]], [0.062, 0.05, 0.004], { flat: 0.35, blend: 0.02 }) },
    tuft: { grain: 'hair', shape: (l) => l.limb(T6, [[0, 0.04, 0.09], [0, -0.03, 0.17], [0, -0.13, 0.27], [0, -0.23, 0.36], [0, -0.32, 0.42], [0, -0.4, 0.44]], [0.03, 0.024, 0.02, 0.018, 0.018, 0.016]).limb('tail4', [[0, -0.36, 0.43], [0, -0.43, 0.45], [0, -0.51, 0.45]], [0.03, 0.048, 0.006], { color: '#4a3a34' }) },
    feathers: { grain: 'hair', shape: (l) => { for (const [x, d] of [[0, 0.03], [0.07, 0.015], [-0.07, 0.015], [0.13, -0.01], [-0.13, -0.01]]) l.limb(['tail1', 'tail1', 'tail2'], [[x * 0.3, 0.0 + d, 0.12], [x * 0.8, -0.09 + d, 0.27], [x * 1.25, -0.2 + d, 0.44]], [0.036, 0.052, 0.02], { flat: 0.4, blend: 0.012 }); } },
  },
  hair: {
    short: (l) => cap(l).limb('head', [[-0.12, 0.15, -0.14], [0, 0.185, -0.165], [0.13, 0.14, -0.14]], [0.04, 0.05, 0.03]).limb('head', [[0.19, 0.06, -0.06], [0.2, -0.03, -0.03]], [0.035, 0.018], { mirror: true }),
    long: (l) => cap(l).limb('head', [[0.02, 0.2, -0.13], [0.11, 0.15, -0.155], [0.18, 0.04, -0.12]], [0.035, 0.04, 0.02], { mirror: true }).limb('head', [[0.17, 0.08, 0.0], [0.205, -0.08, 0.02], [0.17, -0.24, 0.05], [0.13, -0.38, 0.09]], [0.06, 0.062, 0.055, 0.012], { mirror: true }).limb('head', [[0, 0.08, 0.14], [0, -0.1, 0.18], [0, -0.28, 0.17], [0, -0.44, 0.16]], [0.12, 0.13, 0.1, 0.02], { flat: 0.6 }),
    swept: (l) => cap(l).limb('head', [[0.0, 0.17, -0.15], [0.0, 0.25, -0.06], [0.0, 0.24, 0.12], [0, 0.16, 0.26]], [0.05, 0.07, 0.07, 0.01]).limb('head', [[0.09, 0.17, -0.12], [0.12, 0.22, 0.02], [0.13, 0.15, 0.2]], [0.045, 0.055, 0.008], { mirror: true }),
    mohawk: (l) => { for (let i = 0; i < 6; i++) { const a = -0.75 + i * 0.42; l.limb('head', [[0, 0.03 + Math.cos(a) * 0.17, Math.sin(a) * 0.17], [0, 0.03 + Math.cos(a) * 0.29, Math.sin(a) * 0.27 + 0.03], [0, 0.03 + Math.cos(a) * 0.37, Math.sin(a) * 0.35 + 0.08]], [0.05, 0.045, 0.006], { flat: 1, blend: 0.03 }); } },
    topknot: (l) => cap(l, 0.7).limb('head', [[0, 0.19, 0.06], [0, 0.27, 0.08], [0, 0.32, 0.13]], [0.05, 0.036, 0.05]).limb('head', [[0, 0.32, 0.13], [0, 0.29, 0.24], [0, 0.14, 0.29], [0, 0.0, 0.27]], [0.05, 0.055, 0.045, 0.006]),
    bun: (l) => cap(l).blob('head', [0, 0.23, 0.12], [0.09, 0.08, 0.085], { blend: 0.02 }).limb('head', [[-0.13, 0.13, -0.14], [0, 0.17, -0.175], [0.13, 0.13, -0.14]], [0.026, 0.036, 0.026]),
    curls: (l) => { cap(l); for (let i = 0; i < 22; i++) { const a = i * 2.4, y = 0.22 - i * 0.0125, r = Math.sqrt(Math.max(0, 0.05 - (y - 0.03) ** 2)) + 0.015; if (Math.sin(a) * 1 < -0.55 && y < 0.14) continue; l.blob('head', [Math.cos(a) * r, y + 0.03, Math.sin(a) * r + 0.02], 0.058, { blend: 0.018 }); } },
    crest: (l) => { for (let i = 0; i < 5; i++) { const x = (i - 2) * 0.045; l.limb('head', [[x, 0.17, -0.05], [x * 1.4, 0.25 - Math.abs(x) * 0.4, 0.09], [x * 1.9, 0.27 - Math.abs(x), 0.25 - Math.abs(x) * 0.6]], [0.035, 0.036, 0.004], { blend: 0.014 }); } },
  },
  beard: {
    short: (l) => l.limb('head', [[-0.17, -0.06, -0.09], [-0.12, -0.16, -0.14], [0, -0.2, -0.165], [0.12, -0.16, -0.14], [0.17, -0.06, -0.09]], [0.02, 0.042, 0.05, 0.042, 0.02]).limb('head', [[0.0, -0.095, -0.225], [0.06, -0.105, -0.205], [0.11, -0.135, -0.17]], [0.016, 0.02, 0.012], { mirror: true }),
    braided: (l) => { PIECES.beard.short(l); l.limb('head', [[0, -0.18, -0.16], [0, -0.3, -0.19], [0, -0.42, -0.18]], [0.09, 0.075, 0.02], { flat: 0.7 }); l.limb('head', [[0.085, -0.17, -0.15], [0.11, -0.3, -0.18], [0.1, -0.44, -0.18]], [0.045, 0.036, 0.024], { mirror: true, blend: 0.02 }); },
    long: (l) => { PIECES.beard.short(l); l.limb('head', [[0, -0.17, -0.15], [0, -0.32, -0.19], [0, -0.48, -0.18], [0.01, -0.62, -0.15]], [0.11, 0.105, 0.07, 0.006], { flat: 0.6 }); },
    goatee: (l) => l.limb('head', [[0, -0.15, -0.2], [0, -0.25, -0.22], [0.01, -0.36, -0.2]], [0.036, 0.036, 0.005]),
  },
};
const T6 = ['hips', 'tail1', 'tail2', 'tail3', 'tail4', 'tail4'];
const cap = (l, k = 1) => l.blob('head', [0, 0.055, 0.025], [0.215, 0.195 * k + 0.012, 0.212]).blob('head', [0, -0.05, -0.17], [0.19, 0.17, 0.13], { cut: true, blend: 0.05 }).blob('head', [0, -0.2, 0], [0.25, 0.13, 0.25], { cut: true, blend: 0.04 });

const pieces = new Map();
/** One sculpted part: { clay, geometry }, with the hips or the middle of the head at the origin. */
function pieceOf(group, name) {
  const key = `${group} ${name}`;
  if (pieces.has(key)) return pieces.get(key);
  const spec = PIECES[group][name];
  if (!spec) { pieces.set(key, null); return null; }
  const bones = { hips: { at: [0, 0, 0] }, head: { at: [0, 0, 0] } };
  TAIL.forEach((at, i) => { bones[`tail${i + 1}`] = { at, parent: i ? `tail${i}` : 'hips' }; });
  const clay = new Clay(bones, 0.0155), white = to('#fbf3e6');
  const layer = clay.layer({ color: spec.color ?? '#8a7a6a', grain: spec.grain ?? 'hair', blend: 0.03, paint: spec.tip ? (p, n, c) => white(c, smooth(spec.tip, spec.tip + 0.08, p.z) * 0.9) : null });
  (spec.shape ?? spec)(layer);
  const piece = { names: clay.names, geometry: bodyOf(key, clay), dyed: !spec.color };
  pieces.set(key, piece);
  return piece;
}

export const CHOICES = { horns: Object.keys(HORNS), ears: Object.keys(EARS), tail: ['none', ...Object.keys(PIECES.tails)], hair: ['none', ...Object.keys(PIECES.hair)], beard: ['none', ...Object.keys(PIECES.beard)] };
/** What has to be loaded before a creature with these parts can be made. */
export const partsNeeded = (look) => { const p = { ...DEFAULTS, ...SPECIES[look.kind] }, need = SPECIES[look.kind] ? [look.kind] : []; for (const [group, key] of [['tails', 'tail'], ['hair', 'hair'], ['beard', 'beard']]) { const v = look[key] ?? p[key]; if (PIECES[group][v]) need.push(`${group} ${v}`); } return need; };
export const allParts = () => [...Object.keys(SPECIES), ...Object.entries(PIECES).flatMap(([g, list]) => Object.keys(list).map((n) => `${g} ${n}`))];

/** A sculpted part for a body with this skeleton. at: where its origin goes. */
export function pieceFor(group, name, clay, at, scale, color, own) {
  const piece = pieceOf(group, name);
  if (!piece) return null;
  const from = piece.geometry, g = from.clone();
  g.scale(scale, scale, scale).translate(...at);
  const index = g.attributes.skinIndex, weight = from.attributes.skinWeight;
  for (let i = 0; i < index.count; i++) for (let k = 0; k < 4; k++) index.setComponent(i, k, weight.getComponent(i, k) > 0 ? clay.names.indexOf(piece.names[from.attributes.skinIndex.getComponent(i, k)]) : 0);
  if (own || piece.dyed) {
    // Light and dark places stay lighter and darker, and white tips stay white.
    const c = g.attributes.color, base = new THREE.Color('#8a7a6a'), want = new THREE.Color(color), light = (r, gg, b) => r * 0.3 + gg * 0.6 + b * 0.1, middle = light(base.r, base.g, base.b);
    for (let i = 0; i < c.count; i++) { const l = light(c.getX(i), c.getY(i), c.getZ(i)) / middle; if (l > 2.6) continue; const k = Math.min(1.5, l); c.setXYZ(i, Math.min(1, want.r * k), Math.min(1, want.g * k), Math.min(1, want.b * k)); }
  }
  return g;
}

/** Horns or ears for a head: middle and h, its size. */
export function addHead(kit, group, name, { at, h, color }) {
  const part = new Kit(), c = new THREE.Color(color), d = `#${c.clone().multiplyScalar(0.55).getHexString()}`;
  (group === 'horns' ? HORNS : EARS)[name]?.(part, group === 'horns' ? color : `#${c.getHexString()}`, group === 'horns' ? '' : d);
  if (part.parts.size) kit.include(part, { at, scale: h });
  return kit;
}

const bodies = new Map();
const bodyFor = (name) => { if (!bodies.has(name)) { const p = { ...DEFAULTS, ...SPECIES[name] }; bodies.set(name, { p, ...sculptBody(name, p) }); } return bodies.get(name); };

/** What one of the SPECIES is made of, the same form as a hero has in heroes.js. look: { skin, eye } colours and the names of parts. */
export function critter(name, look = {}) {
  const { p, clay, skin, H, S, E, W, lx, hips, middle, neck } = bodyFor(name), { h, sh, t } = p, color = look.skin ?? p.tones[0], tint = new THREE.Color(color), deep = `#${tint.clone().multiplyScalar(0.5).getHexString()}`, eye = look.eye ?? p.eye, up = (v) => middle + v * h;
  const head = new Kit(), on = (x, y, lift = 0) => Clay.onto(skin, [x * h, up(y), -0.9], [0, 0, 1], lift);
  const lidColor = `#${tint.clone().lerp(new THREE.Color('#fff'), 0.08).getHexString()}`;
  let sight, hat = { y: middle + 0.12 * h - neck, z: 0.02, size: 0.2 * h };
  if (p.head === 'round') {
    const e = { x: 0.086 * h, y: up(0.0), z: -0.158 * h, size: 0.052 * h, turn: 0.28 };
    sight = e;
    eyes(head, { ...e, white: p.glow ? '#2a1a20' : '#f6f0e6', iris: eye, glowing: p.glow, pupil: p.cap ? [0.6, 0.7] : [0.42, 0.5], lid: lidColor, lidOpen: p.tusks ? 0.55 : 0.3, lidTilt: p.tusks ? 0.3 : 0.1 });
    head.add(limb([on(-0.07, -0.118, 0.001), on(-0.035, -0.129, 0.001), on(0, -0.131, 0.001), on(0.035, -0.129, 0.001), on(0.07, -0.118, 0.001)], [0.002, 0.005, 0.006, 0.005, 0.002].map((v) => v * h * p.jaw), 7), '#5a2420');
    const brow = look.hairColor && p.hair !== 'none' ? look.hairColor : deep;
    head.add(limb([[0.04 * h, up(0.075), -0.198 * h], [0.09 * h, up(0.094), -0.193 * h], [0.148 * h, up(0.07), -0.15 * h]], [0.005 * h, 0.011 * h * p.jaw, 0.004 * h], 8), brow, { mirror: true, finish: 'hair' });
    if (p.tusks) head.add(limb([on(0.07, -0.125, -0.012), [0.085 * h, up(-0.085), on(0.07, -0.12)[2] - 0.022], [0.088 * h, up(-0.03 - (1 - p.tusks) * 0.1), on(0.07, -0.12)[2] - 0.018]], [0.016 * h, 0.014 * h, 0.002], 9), BONE, { mirror: true, finish: 'gloss' });
    if (p.cap) {
      const c = look.hairColor ?? '#c8402c', top = `#${new THREE.Color(c).lerp(new THREE.Color('#ffd0a0'), 0.25).getHexString()}`;
      head.add(lathe([[0, 0.3], [0.13, 0.285], [0.25, 0.22], [0.33, 0.11], [0.345, 0.045], [0.32, 0.015], [0.2, 0.03], [0.1, 0.05]], 36), c, { at: [0, up(0.03), 0.015], scale: h, top, finish: 'gloss' });
      for (let i = 0; i < 11; i++) { const a = i * 2.4, q = 0.12 + (i / 11) * 0.95, r = Math.sin(q) * 0.335, y = Math.cos(q) * 0.27 + 0.028; head.add(ball(12, 8), '#fdf4e4', { at: [Math.cos(a) * r * h, up(0.03 + y), (Math.sin(a) * r + 0.015) * h], rot: [Math.sin(a) * q, 0, -Math.cos(a) * q], scale: [0.04 * h * (0.7 + (i % 3) * 0.25), 0.012 * h, 0.04 * h * (0.7 + (i % 3) * 0.25)] }); }
      hat = { y: up(0.3) - neck, z: 0.015, size: 0.17 * h };
    }
  } else if (p.head === 'muzzle') {
    const [l, w, tall, drop] = p.snout, e = { x: 0.094 * h, y: up(0.025), z: -0.128 * h, size: 0.055 * h, turn: 0.5 };
    sight = e;
    eyes(head, { ...e, ...(p.glow || p.slit ? { iris: eye } : { white: '#f4ece0', iris: eye }), pupil: p.slit ? [0.2, 0.78] : [0.55, 0.62], lid: lidColor, lidOpen: 0.35, lidTilt: p.slit ? 0.18 : 0.06 });
    const tip = -(0.185 + l) * h - 0.062 * h * w * mix(1, tall, 0.5), ny = up(-0.03 - drop * 1.3);
    if (p.grain === 'hair') {
      const n = p.ring ? 1.9 : 1;
      head.add(ball(16, 12), name === 'rabbit' || name === 'mouse' ? '#d88a84' : '#2c2024', { at: [0, ny + 0.012 * h, tip + 0.012 * h], scale: [0.034 * h * w * n, 0.024 * h * n * 0.8, 0.02 * h], finish: 'gloss' });
      if (p.ring) head.add(ring(0.04 * h, 0.008 * h), BRASS, { at: [0, ny - 0.045 * h, tip - 0.002], finish: 'metal' });
    } else head.add(ball(10, 8), '#2a1a18', { at: [0.026 * h * w, ny + 0.02 * h, tip + 0.02 * h], scale: [0.009 * h, 0.007 * h, 0.009 * h], mirror: true });
    // The line of the mouth along the side of the muzzle
    const side = (y, z) => Clay.onto(skin, [0.5, up(y), z * h], [-1, 0, 0], 0.0008);
    const m0 = -0.083 - drop * 1.2;
    head.add(limb([[0, up(m0 + 0.006), tip + 0.02 * h], side(m0, -0.165 - l), side(m0 - 0.004, -0.14 - l * 0.6), side(m0 - 0.002, -0.13 - l * 0.2), side(m0 + 0.016, -0.09)], [0.004, 0.0045, 0.005, 0.005, 0.002].map((v) => v * h), 6), '#3a1816', { mirror: true });
    if (p.teeth) head.add(box(), '#fffaf0', { at: [0.0105 * h, up(m0 - 0.022), tip + 0.022 * h], scale: [0.019 * h, 0.034 * h, 0.008 * h], mirror: true });
    else if (!p.ring && name !== 'goat') for (const [z, s] of [[-0.15 - l * 0.85, 0.038], [-0.14 - l * 0.35, 0.026]]) { const [x, y] = side(m0, z); head.add(cone(0.0095 * h, s * h, 7), BONE, { at: [x - 0.003, y - s * h * 0.35, z * h], rot: [Math.PI, 0, 0], mirror: true }); }
    if (p.whiskers) for (const [y, a] of [[0.012, 0.2], [0, 0], [-0.012, -0.22]]) { const [x, , z] = side(-0.06 - drop + y, -0.15 - l * 0.6); head.add(limb([[x - 0.004, up(-0.06 - drop + y), z], [x + 0.08 * h, up(-0.06 - drop + y * 1.5 + a * 0.12), z - 0.005], [x + 0.17 * h, up(-0.075 - drop + y * 2 + a * 0.22), z + 0.03]], [0.0022, 0.0018, 0.0008], 5), '#fff6ea', { mirror: true }); }
    if (p.grain === 'scales') for (let i = 0; i < 5; i++) { const a = i * 0.36; head.add(cone(0.022 * h, (0.1 - i * 0.01) * h, 6), deep, { at: [0, up(0.025 + Math.cos(a) * 0.185), Math.sin(a) * 0.2 * h], rot: [a + 0.35, 0, 0], top: color }); }
  } else if (p.head === 'frog') {
    const e = { x: 0.128 * h, y: up(0.128), z: -0.095 * h, size: 0.066 * h, turn: 0.35 };
    sight = e;
    eyes(head, { ...e, iris: eye, pupil: [0.72, 0.3], lid: lidColor, lidOpen: 0.25, lidTilt: 0.05 });
    const lip = (a, y) => Clay.onto(skin, [Math.sin(a) * 0.6, up(y), -Math.cos(a) * 0.6], [-Math.sin(a), 0, Math.cos(a)], 0.001);
    head.add(limb([lip(-1.25, -0.028), lip(-0.8, -0.055), lip(-0.35, -0.062), lip(0, -0.06), lip(0.35, -0.062), lip(0.8, -0.055), lip(1.25, -0.028)], [0.003, 0.006, 0.007, 0.007, 0.007, 0.006, 0.003].map((v) => v * h), 7), '#3a2a18');
    head.add(ball(8, 6), '#2a2a18', { at: on(0.03, 0.02, -0.002), scale: [0.008 * h, 0.006 * h, 0.006 * h], mirror: true });
    hat = { y: up(0.13) - neck, z: 0.04, size: 0.17 * h };
  } else {
    const e = { x: 0.092 * h, y: up(0.03), z: -0.125 * h, size: 0.056 * h, turn: 0.55 };
    sight = e;
    eyes(head, { ...e, white: '#1c1a22', iris: eye, glowing: true, pupil: [0.4, 0.45], lid: lidColor, lidOpen: 0.38, lidTilt: 0.16 });
    head.add(limb([[0, up(-0.0), -0.13 * h], [0, up(-0.005), -0.24 * h], [0, up(-0.045), -0.36 * h], [0, up(-0.1), -0.43 * h]], [0.07 * h, 0.056 * h, 0.034 * h, 0.004], 14), '#3c3a42', { top: '#6a6670', finish: 'gloss' });
    head.add(limb([[0, up(-0.055), -0.12 * h], [0, up(-0.07), -0.22 * h], [0, up(-0.095), -0.33 * h]], [0.052 * h, 0.036 * h, 0.005], 12), '#2c2a32', { finish: 'gloss' });
  }
  addHead(head, 'ears', look.ears ?? p.ears, { at: [0, middle, 0], h, color });
  addHead(head, 'horns', look.horns ?? p.horns, { at: [0, middle, 0], h, color: look.hornColor ?? '#5a4a42' });

  // What is buckled and hung over the clothes
  const chest = new Kit(), hipKit = new Kit(), foot = new Kit(), arm = new Kit(), waist = hips + 0.05, wide = 0.178 * t + 0.012;
  belt(hipKit, waist, wide + 0.006, 0.93);
  hipKit.add(new THREE.TorusGeometry(0.038, 0.01, 6, 4), BRASS, { at: [0, waist, -wide * 0.94 - 0.012], rot: [0, 0, Math.PI / 4], finish: 'metal' });
  pouch(hipKit, [wide + 0.012, waist - 0.05, -0.07], 0.046, -1.1);
  if (p.wear === 'robe') hipKit.add(limb([[-0.03, waist, -wide - 0.012], [-0.05, waist - 0.12, -wide - 0.045], [-0.045, waist - 0.24, -wide - 0.07]], [0.02, 0.024, 0.018], 8), '#d8c8a4', { finish: 'cloth' });
  if (p.wear === 'straps' || p.wear === 'vest') {
    const across = (s) => { const q = (x, y, z) => Clay.onto(skin, [x, y, z], [0, 0, z < 0 ? 1 : -1], 0.018); return limb([[-s * p.sw * 0.82, sh + 0.055, -0.02], q(-s * p.sw * 0.45, sh - 0.03, -0.7), q(0, mix(waist, sh, 0.5), -0.7), q(s * wide * 0.55, waist + 0.06, -0.7), [s * (wide - 0.01), waist + 0.01, -0.03]], [0.02, 0.022, 0.022, 0.022, 0.02], 8); };
    chest.add(across(1), DARK, { finish: 'leather' });
    const [bx, by, bz] = Clay.onto(skin, [0, mix(waist, sh, 0.5), -0.7], [0, 0, 1], 0.036);
    chest.add(ring(0.03, 0.009), BRASS, { at: [bx, by, bz], rot: [0, 0, 0.6], scale: [1.2, 0.95, 1], finish: 'metal' });
  }
  if (p.wear === 'plate') {
    for (let i = 0; i < 3; i++) arm.add(new THREE.SphereGeometry(1, 20, 8, 0, Math.PI * 2, 0, Math.PI * 0.5), i % 2 ? '#8792a3' : IRON, { at: [S[0] + 0.02 + i * 0.032, sh + 0.012 - i * 0.034, 0], rot: [0, 0, -0.6 - i * 0.1], scale: [(0.112 - i * 0.006) * mix(1, p.at, 0.6), 0.076, (0.12 - i * 0.005) * mix(1, p.at, 0.6)], finish: 'metal' });
    arm.add(ball(12, 8), BRASS, { at: [S[0] + 0.055, sh + 0.085, 0], scale: 0.018, finish: 'metal' });
    chest.add(new THREE.SphereGeometry(1, 26, 14, 0, Math.PI, 0.25, Math.PI * 0.72), IRON, { at: [0, mix(waist, sh, 0.56), 0.0], rot: [0, Math.PI, 0], scale: [0.176 * t + 0.012, (sh - waist) * 0.62, 0.158 * t + 0.02], finish: 'metal' });
    chest.add(new THREE.OctahedronGeometry(1), BRASS, { at: [0, mix(waist, sh, 0.62), -0.158 * t - 0.022], scale: [0.03, 0.044, 0.014], finish: 'metal' });
  }
  const x = lx + 0.014;
  if (p.feet === 'claw') for (const [dx, dz] of [[-0.055, -0.205], [0.006, -0.242], [0.066, -0.195]]) foot.add(limb([[x + dx, 0.038, dz], [x + dx * 1.05, 0.034, dz - 0.03], [x + dx * 1.08, 0.012, dz - 0.056]], [0.018, 0.014, 0.003], 8), name === 'raven' ? '#2a2628' : BONE, { finish: 'gloss' });
  const lids = closedLids(sight, lidColor), rigid = { head, chest, hips: hipKit, ...(p.wear === 'plate' ? { armR: arm } : {}), ...(p.feet === 'claw' ? { footR: foot } : {}) };
  return {
    species: p, size: 1.02, clay, geometry: bodyOf(name, clay), grain: p.grain, rigid, lids, head: { at: [0, middle, 0], h }, hips: [0, hips, 0], girth: mix(1, t, 0.7),
    fit: { eyes: { ...sight, y: sight.y - neck, z: sight.z + 0.01 }, hat, neck: { y: sh + 0.045, r: 0.13 * mix(1, t, 0.6), front: -0.14 * mix(1, t, 0.6) } },
  };
}
