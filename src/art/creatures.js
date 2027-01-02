// The many creatures one can be. Each has a skeleton and a sculpted body of its own; horns, ears, tails, hair and beards go on any of them.
// They only differ in looks: nobody is stronger for being a troll.
import * as THREE from 'three';
import { bodyOf, dressedOf } from './bodies.js';
import { OUTFITS, bareFoot, clothOf, clothe, trappings } from './clothes.js';
import { FINISH, Kit, ball, box, cone, lathe, limb, plume, ring, rod } from './kit.js';
import { mix, noise, smooth } from './noise.js';
import { Clay } from './sculpt.js';
import { closedLids, eyes, fist } from './heroes.js';

const LEATHER = '#6b4329', DARK = '#432a1c', BRASS = '#d9a441', BONE = '#efe3c8', IRON = '#9aa3b0';
const to = (hex) => { const c = new THREE.Color(hex); return (out, k) => out.lerp(c, Math.min(1, Math.max(0, k))); };
const spots = (p, scale, from, till) => smooth(from, till, noise(p.x * scale + 60, p.y * scale + 40, p.z * scale + 60));

/**
 * head: what shape it has. h: its size. leg, sh: heights of hips and shoulders. sw: half the width of the shoulders. t: girth. at, lt: how thick arms and legs are. al: how long the arms are.
 * grain: what the body is covered with. tones: colours to choose from; the first is the usual one. pale: belly and muzzle. wear: clothes. feet: boot, paw, hoof or claw.
 * ears, horns, tail, hair, beard: what it usually has. eye: colours. snout: [length, width, height, drop].
 */
export const SPECIES = {
  human: { name: 'Human', head: 'round', tones: ['#e0a67e', '#f2c9a4', '#c4855a', '#8d5a3a', '#5e3a28'], wear: 'tunic', ears: 'small', hair: 'short', eye: '#5a7a4a' },
  elf: { name: 'Elf', head: 'round', tones: ['#f0cba8', '#d9a67e', '#a8744e', '#b8c8e0', '#8a7ab8'], wear: 'robe', ears: 'leaf', hair: 'long', eye: '#4a9ac4', nose: 0.7 },
  dwarf: { name: 'Dwarf', head: 'round', tones: ['#dc9a74', '#efc09a', '#b87a54', '#7a4c34', '#9aa0a8'], wear: 'plate', ears: 'small', hair: 'short', beard: 'braided', eye: '#6a4a2a', nose: 1.6 },
  orc: { name: 'Orc', head: 'round', tones: ['#7f9a54', '#5f7f4a', '#8a8f86', '#a86a4a', '#4a6a6a'], wear: 'straps', ears: 'pointed', hair: 'topknot', eye: '#d8a02c', nose: 1.1, tusks: 1, jaw: 1.25 },
  troll: { name: 'Troll', head: 'round', tones: ['#5f8f9a', '#6f7fae', '#7a9a6a', '#9a7f9a', '#7f8a94'], wear: 'straps', ears: 'long', hair: 'mohawk', eye: '#ffcf4a', nose: 2.5, tusks: 0.8, jaw: 1.15, feet: 'claw' },
  devilkin: { name: 'Devilkin', head: 'round', tones: ['#b8443c', '#7a3a7a', '#4a5aa0', '#d88a6a', '#3f3a4a'], wear: 'vest', ears: 'pointed', horns: 'curled', tail: 'spade', hair: 'swept', eye: '#ffd23c', glow: true, feet: 'hoof' },
  mushroom: { name: 'Mushroom', head: 'round', tones: ['#efe0c8', '#d8c8e8', '#c8e0d0', '#e8b8a0', '#a89a8a'], wear: 'tunic', ears: 'none', hair: 'none', cap: true, eye: '#3a2a22', nose: 0.5, feet: 'paw' },
  cat: { name: 'Cat', head: 'muzzle', grain: 'hair', tones: ['#c87f42', '#8a8a92', '#3a3538', '#efe6d8', '#a87a54'], pale: '#f6ead6', wear: 'vest', ears: 'cat', tail: 'cat', eye: '#9ad04a', slit: true, snout: [0.05, 0.95, 0.8, 0.01], whiskers: true, stripes: 1, feet: 'paw' },
  wolf: { name: 'Wolf', head: 'muzzle', grain: 'hair', tones: ['#7d8088', '#4a4648', '#b8a68c', '#e8e8ee', '#8a5a40'], pale: '#e4e0da', wear: 'straps', ears: 'fox', tail: 'bushy', eye: '#ffc23c', snout: [0.17, 1.0, 1, 0], mask: 1, feet: 'paw' },
  fox: { name: 'Fox', head: 'muzzle', grain: 'hair', tones: ['#d8692c', '#efe8e0', '#5a5560', '#c89a5a', '#a03a2a'], pale: '#fbf1e2', wear: 'robe', ears: 'fox', tail: 'fox', eye: '#e8a02c', snout: [0.13, 0.72, 0.8, 0.01], mask: 1.2, socks: '#3a2a28', feet: 'paw' },
  rabbit: { name: 'Rabbit', head: 'muzzle', grain: 'hair', tones: ['#c8b098', '#f2eee8', '#8a7060', '#6a6870', '#e0b890'], pale: '#faf4ea', wear: 'tunic', ears: 'rabbit', tail: 'puff', eye: '#7a3a2a', snout: [0.045, 0.85, 0.85, 0.02], teeth: true, whiskers: true, feet: 'paw' },
  bear: { name: 'Bear', head: 'muzzle', grain: 'hair', tones: ['#7a4e30', '#3a3030', '#e8e2d6', '#a8764a', '#5a5a64'], pale: '#d0a478', wear: 'vest', ears: 'round', tail: 'puff', eye: '#4a2c1a', snout: [0.09, 1.05, 0.95, 0.02], feet: 'paw' },
  mouse: { name: 'Mouse', head: 'muzzle', grain: 'hair', tones: ['#a89888', '#e8e4e0', '#7a6a60', '#c8a070', '#5a5660'], pale: '#f0e4d6', wear: 'tunic', ears: 'mouse', tail: 'mouse', eye: '#2a1c18', snout: [0.1, 0.55, 0.65, 0.03], whiskers: true, teeth: true, feet: 'paw' },
  bull: { name: 'Minotaur', head: 'bull', grain: 'hair', tones: ['#6f4630', '#3a2c2a', '#b8906a', '#e8e0d4', '#5a5058'], pale: '#c9a283', wear: 'straps', ears: 'cow', horns: 'bull', tail: 'tuft', hair: 'shag', eye: '#8a5224', ring: true, feet: 'hoof' },
  goat: { name: 'Goat', head: 'muzzle', grain: 'hair', tones: ['#d8cab4', '#6a5444', '#f0ece4', '#a87c54', '#4a4648'], pale: '#f6efe2', wear: 'tunic', ears: 'cow', horns: 'ram', tail: 'puff', beard: 'goatee', eye: '#d8a83c', slit: true, snout: [0.14, 0.85, 0.95, 0.03], feet: 'hoof' },
  lizard: { name: 'Lizard', head: 'muzzle', grain: 'scales', tones: ['#4f8a54', '#3a8a8a', '#a8a04a', '#b8643a', '#5a6a8a'], pale: '#e0dca8', wear: 'straps', ears: 'fins', tail: 'lizard', eye: '#ffb23c', slit: true, snout: [0.2, 0.95, 0.85, 0.02], feet: 'claw' },
  dragonkin: { name: 'Dragonkin', head: 'muzzle', grain: 'scales', tones: ['#a83a34', '#2f6a5a', '#3a4a8a', '#c89a3c', '#4a4650'], pale: '#ecc88a', wear: 'plate', ears: 'fins', horns: 'crown', tail: 'dragon', eye: '#f0b030', slit: true, snout: [0.19, 1.12, 1.05, 0], feet: 'claw' },
  frog: { name: 'Frog', head: 'frog', tones: ['#6aa83f', '#3f9a8a', '#d89a2c', '#a85a8a', '#8a6a48'], pale: '#f0ecb8', wear: 'vest', ears: 'none', eye: '#e8b83c', slit: true, feet: 'web' },
  raven: { name: 'Raven', head: 'beak', grain: 'hair', tones: ['#2f2f3c', '#e8e6e0', '#5a6a8a', '#8a4a3a', '#4a6a4a'], pale: '#5a5a70', wear: 'robe', ears: 'none', tail: 'feathers', hair: 'crest', eye: '#7a4a26', feet: 'claw' },
  goblin: { name: 'Goblin', head: 'round', tones: ['#a9cf8c', '#7fae70', '#d8b85a', '#8ab8b0', '#b88a8a'], wear: 'vest', ears: 'long', hair: 'none', eye: '#ffc23c', nose: 1.9, jaw: 1.05 },
  gremlin: { name: 'Gremlin', head: 'round', grain: 'scales', tones: ['#5f8272', '#7a8a4a', '#6a6a8c', '#8f6248', '#4c5058'], pale: '#d9cf9c', wear: 'straps', ears: 'bat', tail: 'tuft', hair: 'none', eye: '#ffb42c', slit: true, nose: 0.55, jaw: 1.2, grin: true, eyes: { x: 0.088, y: 0.02, z: -0.136, size: 0.056, turn: 0.26 }, feet: 'claw' },
  gnome: { name: 'Gnome', head: 'round', tones: ['#e8b48e', '#c4855a', '#8d5a3a', '#b8c0d8', '#d89a9a'], wear: 'coat', ears: 'pointed', hair: 'swept', beard: 'long', tuft: '#e8e2d6', eye: '#4a9ac4', nose: 1.9 },
  kobold: { name: 'Kobold', head: 'muzzle', grain: 'scales', tones: ['#c04a2c', '#3f8a5a', '#4a6ab0', '#c89a34', '#6a4a7a'], pale: '#f3d49c', wear: 'straps', ears: 'fins', horns: 'swept', tail: 'lizard', eye: '#ffd24a', slit: true, snout: [0.11, 0.85, 0.85, 0.015], feet: 'claw' },
  owl: { name: 'Owl', head: 'beak', hook: true, grain: 'hair', tones: ['#8a5f3e', '#e6e2da', '#5a6478', '#b8763c', '#4a3a3a'], pale: '#ead9bc', wear: 'robe', ears: 'none', tail: 'feathers', hair: 'plumes', eye: '#f0a02c', eyes: { x: 0.08, y: 0.03, z: -0.14, size: 0.047, turn: 0.24 }, feet: 'claw' },
  elephant: { name: 'Elephantine', head: 'trunk', tones: ['#8d8f9a', '#6f6a70', '#b8a79a', '#9a8cae', '#5f7480'], pale: '#b9a8a6', wear: 'vest', ears: 'elephant', tail: 'tuft', eye: '#8a5a2c', feet: 'stump' },
  treefolk: { name: 'Treefolk', head: 'tree', grain: 'bark', tones: ['#7a5a3e', '#a08a70', '#4f4038', '#8a6a5a', '#d8cfc0'], wear: 'straps', ears: 'none', horns: 'branches', hair: 'leaves', beard: 'long', tuft: '#5f8f34', eye: '#ffd86a', glow: true, feet: 'root' },
  skeleton: { name: 'Skeleton', head: 'skull', grain: 'bone', tones: ['#e6d9bc', '#c4ad84', '#f2eee4', '#8a9a86', '#565060'], wear: 'straps', eye: '#7ae0ff', glow: true, feet: 'bones' },
  mummy: { name: 'Mummy', head: 'wrapped', grain: 'wrap', tones: ['#d6c69e', '#b39d80', '#ece6d8', '#8fa38e', '#7c6a58'], wear: 'straps', eye: '#9aff8a', glow: true, feet: 'wrapped' },
  scarecrow: { name: 'Scarecrow', head: 'burlap', grain: 'wrap', tones: ['#c49a5e', '#a8865e', '#d8c49a', '#8a7a4a', '#a8644a'], wear: 'coat', hair: 'straw', tuft: '#d8b04a', eye: '#2c2420', feet: 'stuffed' },
  slime: { name: 'Slime', head: 'slime', grain: 'jelly', tones: ['#58c864', '#48a4e0', '#e070ac', '#e8b438', '#8c68e0'], wear: 'vest', eye: '#1a2a24', feet: 'puddle' },
  genie: { name: 'Genie', head: 'round', tones: ['#4a86d8', '#7c58d0', '#38b09c', '#d8684a', '#d8a04a'], wear: 'vest', ears: 'pointed', hair: 'topknot', beard: 'goatee', eye: '#ffe08a', glow: true, nose: 1.2, jaw: 1.08, rings: true, feet: 'smoke' },
  croc: { name: 'Crocfolk', head: 'muzzle', grain: 'scales', tones: ['#5f7a3e', '#3f5f4a', '#8a7a4a', '#4a5a6a', '#d8d8c0'], pale: '#e2d8a4', wear: 'straps', tail: 'croc', eye: '#f0c030', slit: true, snout: [0.27, 1.34, 0.72, 0.012], eyes: { x: 0.092, y: 0.1, z: -0.1, size: 0.04, turn: 0.42 }, feet: 'claw' },
  tortle: { name: 'Tortle', head: 'turtle', grain: 'scales', tones: ['#7a9a52', '#4f8a7a', '#a89a5a', '#6a7a8a', '#b8785a'], pale: '#e8dca8', wear: 'straps', eye: '#5a3a1c', shell: '#6e5230', feet: 'claw' },
  gargoyle: { name: 'Gargoyle', head: 'round', grain: 'stone', tones: ['#8a8d92', '#6a6e7c', '#a89880', '#5f7068', '#4c484e'], wear: 'straps', ears: 'long', horns: 'swept', tail: 'spade', eye: '#ff8a3c', glow: true, nose: 1.7, tusks: 0.8, jaw: 1.2, feet: 'claw' },
  deer: { name: 'Deerfolk', head: 'muzzle', grain: 'hair', tones: ['#b4743f', '#8a5836', '#d8b084', '#efe6dc', '#5c4a42'], pale: '#f6ead8', wear: 'tunic', ears: 'cow', horns: 'antlers', tail: 'puff', eye: '#4a2c18', snout: [0.13, 0.66, 0.78, 0.02], dapple: true, feet: 'hoof' },
  warforged: { name: 'Warforged', head: 'metal', grain: 'steel', tones: ['#9a8c80', '#7f8fa4', '#a8683c', '#54585f', '#d8d2c4'], wear: 'straps', ears: 'gears', eye: '#ffb03c', glow: true, feet: 'metal' },
};

/** The body they all share: a hero with broad shoulders, a narrower waist and a head of its own. */
const HERO = { leg: 0.55, sh: 1.02, sw: 0.262, t: 1, at: 1.18, lt: 1.06, h: 0.93, al: 1.05 };
/** How each was built before they shared one body. Set ONE_BUILD to false and run `npm run bake` to get these back. */
const ONE_BUILD = true;
const BUILDS = {
  elf: { leg: 0.58, sh: 1.0, sw: 0.185, t: 0.86, at: 0.84, lt: 0.86, h: 0.92, al: 1.05 },
  dwarf: { leg: 0.34, sh: 0.74, sw: 0.235, t: 1.28, at: 1.35, lt: 1.25, h: 1.05, al: 0.92 },
  orc: { leg: 0.52, sh: 1.02, sw: 0.27, t: 1.26, at: 1.45, lt: 1.25, h: 0.98, al: 1.12 },
  troll: { leg: 0.46, sh: 0.98, sw: 0.25, t: 1.12, at: 1.2, lt: 1.0, h: 1.0, al: 1.35 },
  devilkin: { leg: 0.56, sh: 0.98, sw: 0.19, t: 0.92, at: 0.92, lt: 0.9, h: 0.95 },
  mushroom: { leg: 0.3, sh: 0.66, sw: 0.17, t: 1.1, at: 0.95, lt: 1.1, h: 0.95, al: 0.85 },
  cat: { leg: 0.52, sh: 0.92, t: 0.9, at: 0.9, lt: 0.95, h: 0.95 },
  wolf: { leg: 0.56, sh: 1.0, sw: 0.23, t: 1.05, at: 1.1, lt: 1.0, h: 1.02, al: 1.08 },
  fox: { leg: 0.5, sh: 0.88, sw: 0.18, t: 0.88, at: 0.86, lt: 0.86, h: 0.98 },
  rabbit: { leg: 0.46, sh: 0.82, sw: 0.17, t: 0.95, at: 0.85, lt: 1.1, h: 0.98, al: 0.92 },
  bear: { leg: 0.44, sh: 0.98, sw: 0.27, t: 1.42, at: 1.45, lt: 1.35, h: 1.05 },
  mouse: { leg: 0.34, sh: 0.68, sw: 0.15, t: 0.92, at: 0.78, lt: 0.85, h: 0.95, al: 0.88 },
  bull: { leg: 0.54, sh: 1.08, sw: 0.29, t: 1.36, at: 1.5, lt: 1.2, h: 1.05, al: 1.12 },
  goat: { leg: 0.56, sh: 0.96, sw: 0.19, t: 0.95, at: 0.92, lt: 0.9, h: 0.92 },
  lizard: { leg: 0.54, sh: 0.98, sw: 0.215, t: 0.98, at: 1.02, lt: 1.0, h: 0.92 },
  dragonkin: { leg: 0.58, sh: 1.08, sw: 0.26, t: 1.14, at: 1.22, lt: 1.1, h: 1.02, al: 1.08 },
  frog: { leg: 0.36, sh: 0.7, sw: 0.19, t: 1.15, at: 0.9, lt: 1.15, h: 1.0 },
  raven: { leg: 0.52, sh: 0.92, sw: 0.2, t: 0.96, at: 0.95, lt: 0.7, h: 0.95 },
};
const DEFAULTS = { leg: 0.5, sh: 0.92, sw: 0.2, t: 1, at: 1, lt: 1, h: 1, al: 1, nose: 1, jaw: 1, grain: 'skin', feet: 'boot', horns: 'none', tail: 'none', ears: 'none', hair: 'none', beard: 'none' };
const specOf = (name) => ({ ...DEFAULTS, ...SPECIES[name], ...(ONE_BUILD ? HERO : BUILDS[name]) });
const TAIL = [[0, -0.02, 0.13], [0, -0.07, 0.33], [0, -0.1, 0.55], [0, -0.05, 0.77]]; // from the hips

/** The skeleton of a species, and where its head is. */
function frameOf(p) {
  const { leg: L, sh, sw, al, h } = p, hips = L + 0.02, S = [sw, sh, 0.01], E = [S[0] + 0.152 * al, S[1] - 0.148 * al, 0.04], W = [E[0] + 0.136 * al, E[1] - 0.138 * al, 0], lx = 0.045 + sw * 0.19 + p.lt * 0.006, neck = sh + 0.1;
  const bones = {
    hips: { at: [0, hips, 0] }, chest: { at: [0, mix(hips, sh, 0.45), 0], parent: 'hips' }, head: { at: [0, neck, -0.01], parent: 'chest' },
    armR: { at: S, parent: 'chest' }, foreR: { at: E, parent: 'armR' }, handR: { at: W, parent: 'foreR' },
    legR: { at: [lx, L, 0], parent: 'hips' }, shinR: { at: [lx - 0.002, L * 0.5 + 0.045, -0.035], parent: 'legR' }, footR: { at: [lx - 0.002, 0.09, 0.02], parent: 'shinR' },
  };
  TAIL.forEach(([x, y, z], i) => { bones[`tail${i + 1}`] = { at: [x, hips + y, z], parent: i ? `tail${i}` : 'hips' }; });
  return { bones, S, E, W, lx, hips, chest: mix(hips, sh, 0.45), neck, middle: neck + 0.235 * h };
}

/** Everything sculpted: body and clothes. */
function sculptBody(name, p, wear) {
  const f = frameOf(p), { S, E, W, lx, hips, middle } = f, { sh, sw, t, at, lt, h, leg: L, grain } = p;
  const clay = new Clay(f.bones, 0.0172 * Math.max(0.92, Math.min(1.12, 0.6 + sh * 0.45)), 1), bony = p.head === 'skull', legless = p.feet === 'smoke', soft = ['jelly', 'wrap'].includes(grain);
  const H = (x, y, z) => [x * h, middle + y * h, z * h], base = p.tones[0], pale = to(p.pale ?? base), dark = to('#2a1c1a'), moss = to('#5f8a34'), white = to('#ffffff'), rust = to('#8a4a24'), blush = to('#d8604a'), sock = to(p.socks ?? base), furry = grain === 'hair', mixed = (a, b, k) => `#${new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString()}`, light = mixed(base, '#fff2dc', 0.22), lip = mixed(base, '#b0483c', 0.34);
  const lum = (c) => c.r * 0.3 + c.g * 0.6 + c.b * 0.1;
  // A skeleton gets the body it once had as well, though only for its clothes to lie on
  const skin = (bony ? new Clay(f.bones, clay.cell) : clay).layer({ color: p.head === 'wrapped' ? '#6b5845' : base, grain: p.head === 'wrapped' ? 'skin' : grain, blend: grain === 'jelly' ? 0.075 : 0.055, paint(q, n, c) {
    const y = (q.y - middle) / h, x = Math.abs(q.x) / h, z = q.z / h, up = q.y > f.neck + 0.02;
    if (p.pale) {
      // A pale front from the chin down, and a pale muzzle
      if (!up) pale(c, smooth(0.13 * t, 0.07 * t, Math.abs(q.x)) * smooth(0.1, -0.5, n.z) * (grain === 'scales' ? 0.92 - 0.25 * smooth(0.4, 0.95, Math.sin(q.y * 92)) : 0.85) * (Math.abs(q.x) < sh && q.y > L * 0.8 ? 1 : 0));
      else if (p.head === 'muzzle') pale(c, smooth(-0.02, -0.075, y + (p.mask ? smooth(0.05, 0.16, x) * 0.05 * p.mask - 0.015 : 0)) * smooth(0.03, -0.12, z) * 0.9 + smooth(0.05, 0.02, Math.hypot(x - 0.075, y - 0.108)) * smooth(-0.1, -0.15, z) * 0.55);
      else if (p.head === 'frog') pale(c, smooth(-0.03, -0.09, y) * smooth(0.1, -0.1, z));
      if (q.z > 0.16 && !up) pale(c, smooth(-0.35, -0.75, n.y) * 0.7);
    }
    if (grain === 'bark') { const v = noise(q.x * 38 + 50, q.y * 5 + 20, q.z * 38 + 50); dark(c, smooth(0.5, 0.68, v) * 0.62); pale(c, smooth(0.42, 0.3, v) * 0.1); moss(c, smooth(0.56, 0.72, noise(q.x * 7 + 30, q.y * 6, q.z * 7 + 30)) * smooth(-0.1, 0.7, n.y) * 0.8); }
    if (grain === 'stone') { const v = noise(q.x * 21 + 50, q.y * 21 + 20, q.z * 21 + 50); dark(c, smooth(0.035, 0.0, Math.abs(v - 0.5)) * 0.5); moss(c, smooth(0.55, 0.72, noise(q.x * 8 + 30, q.y * 7, q.z * 8 + 30)) * smooth(0.1, 0.8, n.y) * 0.6); }
    if (grain === 'jelly') { pale(c, smooth(0.5, -0.6, n.y) * 0.1); c.multiplyScalar(0.86 + 0.3 * smooth(0.3, 0.75, noise(q.x * 9 + 20, q.y * 9 + 20, q.z * 9 + 20))); const bub = noise(q.x * 34 + 70, q.y * 34 + 20, q.z * 34 + 50); white(c, smooth(0.84, 0.88, bub) * 0.3); white(c, smooth(0.22, 0.0, q.y) * 0.12); }
    if (p.head === 'burlap') { const seam = Math.abs(q.x - 0.012), stitch = Math.sin(q.y * 210) > -0.2; if (!up && n.z < 0) { if (seam < 0.026 && seam > 0.004 && stitch && q.y > hips) dark(c, 0.62 * smooth(0.026, 0.02, seam)); else if (seam <= 0.004) dark(c, 0.5); } dark(c, smooth(0.55, 0.75, noise(q.x * 8 + 30, q.y * 8, q.z * 8 + 30)) * 0.25); }
    if (p.dapple && !up && n.z > -0.3) pale(c, smooth(0.66, 0.74, noise(q.x * 22 + 40, q.y * 20 + 10, q.z * 22 + 40)) * 0.8);
    if (legless) white(c, smooth(hips - 0.05, 0.05, q.y) * 0.55);
    if (p.head === 'trunk' && up && z < -0.17) dark(c, smooth(0.35, 0.95, Math.sin((q.y + q.z * 0.5) * 210)) * smooth(-0.02, -0.12, y) * 0.3);
    if (p.head === 'trunk') dark(c, smooth(0.62, 0.72, noise(q.x * 22 + 40, q.y * 30, q.z * 22 + 40)) * 0.16);
    if (p.head === 'metal') { dark(c, spots(q, 11, 0.55, 0.75) * 0.3); rust(c, spots(q, 19, 0.6, 0.74) * 0.5); }
    if (p.hook && up && z < -0.05) { const d = Math.hypot(x - 0.08, y - 0.025); dark(c, smooth(0.085, 0.1, d) * smooth(0.122, 0.106, d) * 0.55 + smooth(0.065, 0.05, d) * 0.3); }
    if (p.stripes) dark(c, smooth(0.35, 0.8, Math.sin(q.y * 60 + noise(q.x * 14 + 40, q.y * 14, q.z * 14 + 40) * 7)) * smooth(-0.35, 0.25, n.z + (up ? smooth(0.02, 0.14, y) * 0.5 : 0)) * 0.42);
    if (p.socks) sock(c, Math.max(smooth(W[1] + 0.16, W[1] + 0.05, q.y) * smooth(S[0] + 0.1, S[0] + 0.16, Math.abs(q.x)), smooth(0.24, 0.12, q.y)) * 0.92);
    if (grain === 'scales' || p.head === 'frog') dark(c, spots(q, 17, 0.62, 0.76) * smooth(-0.2, 0.4, n.z) * 0.38);
    if (p.head === 'round' && up) {
      // Warm cheeks, nose and ears of a living face, and shade round the eyes
      if (grain === 'skin') blush(c, (legless ? 0.4 : 1) * smooth(0.07, 0.012, Math.hypot(x - 0.118, (y + 0.062) * 1.25)) * smooth(0, -0.4, n.z) * 0.34 + (legless ? 0.4 : 1) * smooth(0.06, 0.02, Math.hypot(x, (y + 0.06) * 1.1, z + 0.235 + p.nose * 0.02)) * 0.3 * Math.min(1.5, p.nose));
      pale(c, smooth(0.08, 0.17, y) * smooth(-0.1, -0.7, n.z) * 0.12);
    } else if (!up && grain === 'skin') {
      blush(c, smooth(W[1] + 0.02, W[1] - 0.06, q.y) * smooth(E[0], W[0], Math.abs(q.x)) * 0.14);
    }
  } });
  const a1 = mix(1, at, 0.9), l1 = mix(1, lt, 0.9), tt = mix(1, t, 0.6), deep = sh - hips, gut = p.gut ?? 0;
  // Trunk: hips, belly, ribs, shoulders and neck
  skin.blob('hips', [0, hips + 0.005, 0.004], [0.143 * t, 0.112, 0.132 * t])
    .blob('hips', [0, hips + deep * 0.3, -0.006 - gut * 0.035], [0.128 * t + gut * 0.03, deep * 0.34, 0.118 * t + gut * 0.045])
    .blob('chest', [0, sh - deep * 0.34, 0.002], [mix(0.148 * t, sw * 0.82, 0.55), deep * 0.35, 0.128 * t], { top: light })
    .limb('chest', [[sw * 0.72, sh - 0.065, 0.022], [sw * 0.6, sh - deep * 0.42, 0.018], [0.088 * t, hips + deep * 0.3, 0.008]], [0.066 * tt, 0.062 * tt, 0.04 * tt], { mirror: true, blend: 0.07 })
    .blob('chest', [sw * 0.38, sh - 0.082, -0.066 * tt], [0.088 * tt, 0.06, 0.054], { mirror: true, blend: 0.06, color: light })
    .limb('chest', [[0.02, sh + 0.07, 0.022], [sw * 0.58, sh + 0.024, 0.012], [sw * 0.96, sh - 0.01, 0.01]], [0.05 * tt, 0.054 * tt, 0.05 * a1], { mirror: true, blend: 0.06 });
  if (!soft && grain !== 'steel' && grain !== 'bark') { // a belly with muscles, and a line down the middle of the chest
    for (const [q, d] of [[0.2, 0.029], [0.34, 0.031], [0.47, 0.033]]) skin.blob(q > 0.4 ? 'chest' : 'hips', [0.032, hips + deep * q, -0.104 * t - q * 0.016], [d, 0.029, 0.02], { mirror: true, blend: 0.016 });
    skin.limb('chest', [[0, sh - 0.045, -0.155], [0, sh - 0.13, -0.158]], [0.011, 0.009], { cut: true, blend: 0.03 });
  }
  skin.limb(['chest', 'chest', 'head'], [[0, sh - 0.03, 0.015], [0, sh + 0.05, 0.01], [0, f.neck + 0.06, 0]], [0.09 * tt, 0.066 * mix(1, t, 0.7), 0.076 * tt]);
  const trunk = skin.shapes.length, along = (a, b, k, z) => [mix(a[0], b[0], k), mix(a[1], b[1], k), z];
  skin.limb(['chest', 'armR', 'armR', 'foreR', 'foreR'], [[S[0] - 0.055, sh - 0.002, 0.01], S, along(S, E, 0.62, 0.036), along(E, W, 0.3, 0.035), W], [0.058, 0.06, 0.046, 0.046, 0.032].map((v) => v * a1), { mirror: true })
    .blob('armR', [S[0] + 0.012, S[1] - 0.012, 0.008], [0.068 * a1, 0.066 * a1, 0.066 * a1], { mirror: true, blend: 0.05 })
    .blob('armR', along(S, E, 0.52, 0.006), [0.05 * a1, 0.056 * a1, 0.05 * a1], { mirror: true, blend: 0.05 })
    .blob('foreR', along(E, W, 0.26, 0.028), [0.05 * a1, 0.056 * a1, 0.05 * a1], { mirror: true, blend: 0.045 });
  const legs = skin.shapes.length, x = lx, k = mix(1, lt, 0.5);
  if (legless) skin.limb(['hips', 'hips', 'tail1', 'tail2', 'tail3', 'tail4'], [[0, hips, 0.004], [0.0, hips - 0.14, 0.01], [0.055, hips - 0.28, 0.02], [-0.03, hips - 0.4, 0.05], [-0.07, 0.09, 0.14], [0.05, 0.1, 0.27]], [0.15, 0.135, 0.1, 0.072, 0.045, 0.006], { per: 6 })
    .limb(['hips', 'tail1', 'tail2', 'tail3'], [[0.11, hips - 0.06, -0.05], [0.03, hips - 0.2, -0.115], [-0.09, hips - 0.3, -0.04], [-0.1, hips - 0.37, 0.07]], [0.035, 0.034, 0.026, 0.004], { blend: 0.02, per: 6 }).limb(['hips', 'tail1', 'tail2', 'tail3'], [[-0.1, hips - 0.08, 0.06], [-0.02, hips - 0.21, 0.13], [0.1, hips - 0.3, 0.08], [0.11, hips - 0.38, -0.03]], [0.035, 0.032, 0.024, 0.004], { blend: 0.02, per: 6 });
  else skin.limb(['hips', 'legR', 'legR', 'shinR', 'shinR'], [[lx * 0.72, hips + 0.01, 0], [lx, L * 0.88, 0], [lx - 0.002, L * 0.54 + 0.04, -0.034], [lx - 0.002, L * 0.4 + 0.02, -0.02], [lx - 0.002, 0.09, 0.02]], [0.086, 0.088, 0.06, 0.054, 0.038].map((v) => v * l1), { mirror: true })
    .blob('shinR', [lx + 0.002, L * 0.42 + 0.02, 0.012], [0.05 * l1, 0.07, 0.05 * l1], { mirror: true, blend: 0.04 });
  if (p.feet === 'paw') {
    skin.limb('footR', [[x, 0.08, 0.03], [x + 0.004, 0.064, -0.05], [x + 0.008, 0.05, -0.12]], [0.048 * k, 0.058 * k, 0.056 * k], { mirror: true });
    for (const [dx, dz, r] of [[-0.036, -0.163, 0.029], [0.004, -0.182, 0.031], [0.044, -0.166, 0.029]]) skin.blob('footR', [x + dx * k, 0.036, dz], [r * k, 0.031, 0.04], { mirror: true, blend: 0.012 });
  }
  if (['claw', 'web'].includes(p.feet)) for (const [dx, dz] of p.feet === 'web' ? [[-0.03, -0.195], [0.036, -0.222], [0.1, -0.175]] : [[-0.055, -0.19], [0.006, -0.225], [0.066, -0.18]]) skin.limb('footR', [[x, 0.08, 0.02], [x + dx * 0.5, 0.055, -0.09], [x + dx, 0.034, dz]], [0.045 * k, 0.042 * k, 0.03], { mirror: true, blend: p.feet === 'web' ? 0.034 : 0.02 }); // what touches the other foot grows together with it, and stretches with every step
  if (p.feet === 'hoof') {
    skin.limb('footR', [[x, 0.13, 0.016], [x, 0.085, -0.004]], [0.046 * k, 0.05 * k], { mirror: true });
    for (const [q, z] of [[-0.045, 0.0], [-0.02, -0.035], [0.02, -0.035], [0.045, 0.0], [0, 0.04]]) skin.limb('footR', [[x + q * 0.6, 0.135, z * 0.5 + 0.01], [x + q * 1.25, 0.1, z * 1.1 - 0.004], [x + q * 1.5, 0.058, z * 1.5 - 0.02]], [0.026, 0.026, 0.005], { mirror: true, blend: 0.014 }); // hair over the hoof
  }
  if (p.feet === 'stump') skin.limb('footR', [[x, 0.13, 0.02], [x + 0.002, 0.07, -0.005], [x + 0.002, 0.045, -0.035]], [0.062 * k, 0.078 * k, 0.082 * k], { mirror: true, blend: 0.04 });
  if (p.feet === 'root') for (const [dx, dz] of [[-0.062, -0.12], [-0.022, -0.2], [0.05, -0.185], [0.11, -0.09], [0.06, 0.13], [-0.05, 0.12]]) skin.limb('footR', [[x, 0.11, 0.015], [x + dx * 0.5, 0.05, dz * 0.45], [x + dx, 0.018, dz]], [0.046 * k, 0.038, 0.012], { mirror: true, blend: 0.025 });
  if (p.feet === 'metal') skin.limb('footR', [[x, 0.1, 0.03], [x, 0.062, 0.02], [x + 0.004, 0.05, -0.08], [x + 0.006, 0.042, -0.14]], [0.05, 0.056, 0.056, 0.048], { mirror: true, blend: 0.02, flat: 1 });
  if (['boot', 'wrapped'].includes(p.feet)) bareFoot(skin, x, k);
  if (p.feet === 'stuffed') skin.limb('footR', [[x, 0.1, 0.03], [x, 0.058, 0.025], [x + 0.004, 0.05, -0.08], [x + 0.008, 0.052, -0.155]], [0.05, 0.056, 0.055, 0.058], { mirror: true, blend: 0.03 });
  if (p.feet === 'puddle') { skin.limb('footR', [[x, 0.12, 0.015], [x + 0.008, 0.05, 0.0]], [0.058, 0.07], { mirror: true }).blob('footR', [x + 0.024, 0.022, -0.02], [0.092, 0.022, 0.135], { mirror: true, blend: 0.03 }); for (const [dx, dz, r] of [[0.1, -0.1, 0.03], [-0.02, -0.15, 0.024], [0.07, 0.11, 0.026]]) skin.blob('footR', [x + dx, 0.018, dz], [r, 0.018, r], { mirror: true, blend: 0.03 }); }

  // The head
  const head = skin.shapes.length, eye = eyeOf(p), fine = { blend: 0.02 * h };
  /** Lids round the eye: a ball over it, with an opening shaped like an almond. */
  const socket = (wide, tall, tilt = 0, drop = 0) => {
    const e = eye, o = (d) => H(e.x + Math.sin(e.turn) * d, e.y + drop, e.z - Math.cos(e.turn) * d);
    skin.blob('head', H(e.x, e.y, e.z), e.size * 1.17 * h, { mirror: true, blend: 0.04 * h, color: light }).blob('head', o(e.size * 1.16), [e.size * wide * h, e.size * tall * h, e.size * 0.92 * h], { cut: true, mirror: true, blend: 0.006 * h, rot: [0, -e.turn, tilt] });
  };
  if (p.head === 'round') {
    const j = p.jaw, n = p.nose, long = n > 2; // a troll's hangs down
    skin.blob('head', H(0, 0.04, 0.014), [0.2 * h, 0.19 * h, 0.2 * h], { top: light })
      .blob('head', H(0, -0.075, -0.045), [0.146 * h * j, 0.108 * h, 0.144 * h], { top: light })
      .blob('head', H(0.102 * j, -0.066, -0.108), [0.06 * h, 0.05 * h, 0.05 * h], { mirror: true, blend: 0.05 * h, color: light })
      .blob('head', H(0, -0.165, -0.125), [0.052 * h * j * j, 0.04 * h, 0.046 * h], { blend: 0.06 * h, color: light })
      .limb('head', [H(0.084 * j, -0.145, -0.02), H(0.05 * j, -0.162, -0.1)], [0.036 * h * j, 0.034 * h * j], { mirror: true, blend: 0.06 * h });
    socket(0.98, p.tusks ? 0.54 : p.cap ? 0.74 : p.grin ? 0.78 : 0.6, p.tusks ? 0.28 : p.grin ? 0.2 : 0.02);
    skin.limb('head', [H(0.032, 0.073, -0.19), H(0.086, 0.094 - (p.tusks ? 0.008 : 0), -0.186), H(0.15, 0.066, -0.142)], [0.013 * h * j, 0.017 * h * j * j, 0.01 * h], { mirror: true, blend: 0.035 * h, color: light });
    if (long) skin.limb('head', [H(0, 0.03, -0.18), H(0, -0.02, -0.25), H(0, -0.085, -0.305), H(0, -0.135, -0.3)], [0.022, 0.034, 0.046, 0.03].map((v) => v * h), { blend: 0.03 * h, color: light }).blob('head', H(0.03, -0.078, -0.262), [0.024 * h, 0.02 * h, 0.026 * h], { mirror: true, ...fine, color: light });
    else skin.limb('head', [H(0, 0.03, -0.185), H(0, -0.018, -0.2 - n * 0.014), H(0, -0.05, -0.207 - n * 0.022)], [0.012, 0.0135 + n * 0.004, 0.017 + n * 0.009].map((v) => v * h), { blend: 0.028 * h, color: light })
      .blob('head', H(0.02 * n ** 0.5, -0.058, -0.198 - n * 0.014), [0.0145 * n ** 0.5 * h, 0.013 * h, 0.018 * h], { mirror: true, blend: 0.014 * h, color: light })
      .blob('head', H(0.01 * n ** 0.5, -0.073, -0.206 - n * 0.018), [0.006 * n ** 0.5 * h, 0.006 * h, 0.009 * h], { cut: true, mirror: true, blend: 0.006 * h });
    // Lips, with the line of the mouth between them
    const m = MOUTH.map(([a, b, c]) => H(a * j, b, c)), to2 = (dy, dz) => m.map(([a, b, c]) => [a, b + dy * h, c + dz * h]);
    skin.limb('head', to2(0.009, 0.006), [0.005, 0.011, 0.012, 0.011, 0.005].map((v) => v * h), { blend: 0.014 * h, color: lip }).limb('head', to2(-0.0125, 0.007), [0.005, 0.013, 0.015, 0.013, 0.005].map((v) => v * h * mix(1, j, 0.7)), { blend: 0.014 * h, color: lip })
      .limb('head', to2(0, -0.014), [0.003, 0.0045, 0.005, 0.0045, 0.003].map((v) => v * h), { cut: true, blend: 0.006 * h });
  } else if (p.head === 'muzzle') {
    const [l, w, tall, drop] = p.snout;
    skin.blob('head', H(0, 0.04, 0.012), [0.196 * h, 0.178 * h, 0.19 * h], { top: light })
      .blob('head', H(0.102, -0.05, -0.05), [0.088 * h, 0.082 * h, 0.09 * h], { mirror: true })
      .limb('head', [H(0, -0.012, -0.09), H(0, -0.036 - drop, -0.17 - l * 0.45), H(0, -0.046 - drop * 1.4, -0.185 - l)], [0.105 * h, 0.076 * h * mix(1, w, 0.8), 0.056 * h * w * mix(1, tall, 0.5)], { blend: 0.06 * h })
      // Two round cheeks under the nose, and the chin
      .blob('head', H(0.036 * w, -0.062 - drop * 1.3, -0.182 - l), [0.044 * h * w, 0.036 * h, 0.046 * h], { mirror: true, blend: 0.018 * h, color: p.pale })
      .limb('head', [H(0, -0.1, -0.06), H(0, -0.112 - drop, -0.14 - l * 0.45), H(0, -0.106 - drop * 1.3, -0.166 - l * 0.9)], [0.085 * h, 0.054 * h * w, 0.032 * h * w], { blend: 0.022 * h, color: p.pale });
    if (name === 'croc') skin.blob('head', H(eye.x, eye.y + 0.004, eye.z + 0.035), [0.058 * h, 0.056 * h, 0.07 * h], { mirror: true, blend: 0.03 * h, top: light });
    socket(1, MEEKEST.test(name) ? 0.8 : 0.62, MEEKEST.test(name) ? 0.05 : 0.24);
    if (name !== 'croc') skin.limb('head', [H(0.04, 0.094, -0.168), H(0.098, 0.118, -0.14), H(0.15, 0.09, -0.07)], [0.014 * h, 0.02 * h, 0.012 * h], { mirror: true, blend: 0.035 * h, top: light });
    if (name === 'croc') {
      skin.blob('head', H(0.032, 0.024 - drop, -0.2 - l), [0.026 * h, 0.02 * h, 0.026 * h], { mirror: true, blend: 0.03 * h });
      for (let i = 0; i < 4; i++) skin.blob('head', H(0.018 + i * 0.008, 0.045 - i * 0.012, -0.2 - i * 0.055), [0.014 * h, 0.014 * h, 0.02 * h], { mirror: true, blend: 0.014 * h });
      for (let i = 0; i < 9; i++) for (const q of [0.03, 0.085]) { const y = mix(sh + 0.03, hips - 0.02, i / 8), z = 0.118 + 0.018 * Math.sin((i / 8) * 3.1) - q * 0.25; skin.limb(y > hips + deep * 0.45 ? 'chest' : 'hips', [[q, y, z - 0.01], [q * 1.05, y + 0.008, z + 0.045 - q * 0.15]], [0.026, 0.006], { mirror: true, blend: 0.012, color: light }); }
    }
    if (['bear', 'bull', 'mouse', 'rabbit'].includes(name)) skin.blob('head', H(0.13, -0.065, -0.05), [0.068 * h, 0.068 * h, 0.07 * h], { mirror: true, blend: 0.05 * h });
    else if (furry) for (const [y, z, r, out, fall] of [[-0.035, -0.02, 0.046, 0.075, 0.03], [-0.085, -0.03, 0.046, 0.075, 0.055], [-0.13, -0.045, 0.04, 0.05, 0.06]]) skin.limb('head', [H(0.13, y, z), H(0.175, y - fall * 0.4, z + 0.012), H(0.165 + out, y - fall, z + 0.045)], [r * h, r * 0.72 * h, 0.006 * h], { mirror: true, blend: 0.022 * h }); // tufts of fur
  } else if (p.head === 'frog') {
    skin.blob('head', H(0, -0.005, 0.0), [0.25 * h, 0.15 * h, 0.21 * h], { top: light }).blob('head', H(0, -0.088, -0.03), [0.232 * h, 0.092 * h, 0.195 * h], { color: p.pale, blend: 0.025 * h }).blob('head', H(eye.x, eye.y - 0.006, eye.z + 0.03), 0.07 * h, { mirror: true, blend: 0.05 * h, top: light });
    socket(1, 0.84, 0);
  } else if (p.head === 'bull') {
    const pale2 = p.pale;
    skin.blob('head', H(0, 0.06, 0.015), [0.178 * h, 0.16 * h, 0.18 * h], { top: light })
      .blob('head', H(0, 0.085, -0.1), [0.118 * h, 0.085 * h, 0.07 * h], { blend: 0.06 * h })
      .blob('head', H(0.105, -0.05, -0.045), [0.076 * h, 0.1 * h, 0.095 * h], { mirror: true, blend: 0.06 * h })
      .limb('head', [H(0, 0.04, -0.12), H(0, -0.02, -0.2), H(0, -0.07, -0.265)], [0.098 * h, 0.078 * h, 0.08 * h], { blend: 0.06 * h })
      .limb('head', [H(0, -0.105, -0.06), H(0, -0.14, -0.17), H(0, -0.142, -0.25)], [0.09 * h, 0.068 * h, 0.05 * h], { blend: 0.02 * h, color: pale2 })
      .blob('head', H(0, -0.082, -0.292), [0.096 * h, 0.056 * h, 0.05 * h], { blend: 0.03 * h, color: pale2 })
      .blob('head', H(0.054, -0.064, -0.322), [0.034 * h, 0.029 * h, 0.025 * h], { mirror: true, blend: 0.02 * h, color: pale2 })
      .blob('head', H(0.061, -0.066, -0.35), [0.015 * h, 0.012 * h, 0.022 * h], { cut: true, mirror: true, blend: 0.006 * h, rot: [0, 0, 0.4] });
    socket(1, 0.66, 0.24);
    skin.limb('head', [H(0.04, 0.072, -0.178), H(0.102, 0.088, -0.15), H(0.155, 0.072, -0.08)], [0.018 * h, 0.024 * h, 0.014 * h], { mirror: true, blend: 0.03 * h, top: light });
  } else if (p.head === 'trunk') {
    skin.blob('head', H(0, 0.05, 0.015), [0.18 * h, 0.175 * h, 0.185 * h], { top: light })
      .blob('head', H(0.06, 0.155, -0.045), [0.095 * h, 0.08 * h, 0.1 * h], { mirror: true, blend: 0.06 * h, top: light })
      .blob('head', H(0.1, -0.05, -0.07), [0.07 * h, 0.085 * h, 0.085 * h], { mirror: true, blend: 0.05 * h })
      .limb('head', [H(0, -0.11, -0.05), H(0, -0.16, -0.13)], [0.08 * h, 0.045 * h], { blend: 0.02 * h, color: p.pale })
      .limb('head', [H(0, 0.05, -0.13), H(0, -0.03, -0.235), H(0, -0.15, -0.3), H(0, -0.29, -0.31), H(0.004, -0.4, -0.325), H(0.012, -0.455, -0.375), H(0.02, -0.44, -0.43)], [0.095, 0.078, 0.06, 0.05, 0.042, 0.037, 0.034].map((v) => v * h), { blend: 0.045 * h })
      .blob('head', H(0.02, -0.425, -0.462), [0.018 * h, 0.016 * h, 0.014 * h], { cut: true, blend: 0.006 * h });
    socket(1, 0.68, 0.05);
    skin.limb('head', [H(0.05, 0.078, -0.172), H(0.108, 0.088, -0.15), H(0.155, 0.064, -0.08)], [0.014 * h, 0.019 * h, 0.01 * h], { mirror: true, blend: 0.03 * h, top: light });
  } else if (p.head === 'tree') {
    skin.blob('head', H(0, 0.035, 0.012), [0.168 * h, 0.2 * h, 0.172 * h], { top: light }).blob('head', H(0, -0.1, -0.05), [0.13 * h, 0.085 * h, 0.13 * h]);
    for (let i = 0; i < 13; i++) { const a = mix(0.72, Math.PI * 2 - 0.72, i / 12), w = noise(i * 3.1 + 4, 2.5, 8.1), q = (y, d) => H(Math.sin(a + w * 0.3) * d, y, 0.012 - Math.cos(a + w * 0.3) * d); skin.limb('head', [q(-0.17 - w * 0.04, 0.115), q(0.02, 0.176), q(0.19 + w * 0.06, 0.13)], [0.02 * h, 0.03 * h, 0.022 * h], { blend: 0.022 * h, color: i % 3 ? light : base }); }
    socket(1, 0.66, 0.22);
    skin.limb('head', [H(0.018, 0.058, -0.172), H(0.08, 0.085, -0.172), H(0.16, 0.1, -0.1)], [0.022 * h, 0.03 * h, 0.014 * h], { mirror: true, blend: 0.018 * h, color: light })
      .limb('head', [H(0, 0.03, -0.155), H(0.006, -0.02, -0.215), H(0.002, -0.045, -0.262)], [0.03 * h, 0.027 * h, 0.02 * h], { blend: 0.02 * h, color: light })
      .limb('head', [H(0.05, -0.055, -0.155), H(0.1, -0.03, -0.13), H(0.13, 0.0, -0.09)], [0.022 * h, 0.028 * h, 0.016 * h], { mirror: true, blend: 0.02 * h, color: light })
      .limb('head', [H(-0.072, -0.082, -0.18), H(0, -0.1, -0.2), H(0.072, -0.082, -0.18)], [0.005 * h, 0.013 * h, 0.005 * h], { cut: true, blend: 0.008 * h });
    skin.blob('chest', [-sw * 0.8, sh + 0.045, 0.03], [0.07, 0.036, 0.062], { blend: 0.02, color: '#6a8f3c' }).limb('foreR', [along(E, W, 0.3, 0.05), [mix(E[0], W[0], 0.2) + 0.075, mix(E[1], W[1], 0.3) + 0.04, 0.08]], [0.022, 0.005], { mirror: true, blend: 0.015 });
  } else if (p.head === 'wrapped' || p.head === 'burlap') {
    const sack = p.head === 'burlap';
    skin.blob('head', H(0, 0.04, 0.014), [(sack ? 0.19 : 0.18) * h, 0.19 * h, 0.19 * h], { top: light }).blob('head', H(0, -0.08, -0.04), [(sack ? 0.15 : 0.128) * h, 0.11 * h, 0.135 * h], { top: light });
    if (sack) { skin.limb('head', [H(0, 0.19, 0.03), H(0.02, 0.26, 0.05), H(0.06, 0.3, 0.09)], [0.09 * h, 0.05 * h, 0.03 * h]).blob('head', H(0, -0.01, -0.02), [0.19 * h, 0.05 * h, 0.17 * h], { blend: 0.05 * h }).limb('head', [H(0.03, 0.09, -0.17), H(0.1, 0.1, -0.16), H(0.16, 0.07, -0.1)], [0.01 * h, 0.014 * h, 0.006 * h], { mirror: true, blend: 0.03 * h }); for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2 + 0.3; skin.limb('head', [[Math.sin(a) * 0.11, f.neck + 0.1, 0.005 - Math.cos(a) * 0.11], [Math.sin(a) * 0.082, f.neck + 0.035, 0.005 - Math.cos(a) * 0.082], [Math.sin(a) * 0.12, f.neck - 0.005, 0.005 - Math.cos(a) * 0.12]], [0.016, 0.018, 0.01], { blend: 0.02 }); } }
    else { skin.limb('head', [H(0, 0.02, -0.17), H(0, -0.045, -0.2)], [0.016 * h, 0.024 * h], { blend: 0.03 * h }).limb('head', [H(0.03, 0.075, -0.185), H(0.09, 0.09, -0.17), H(0.15, 0.06, -0.12)], [0.014 * h, 0.018 * h, 0.01 * h], { mirror: true, blend: 0.03 * h }); socket(1, 0.66, 0.1); }
  } else if (p.head === 'slime') {
    skin.blob('head', H(0, 0.02, 0.0), [0.2 * h, 0.19 * h, 0.2 * h]).blob('head', H(0, -0.07, -0.01), [0.205 * h, 0.13 * h, 0.2 * h]).limb('head', [H(0, 0.18, 0.02), H(0.01, 0.27, 0.03), H(0.05, 0.325, 0.06), H(0.1, 0.31, 0.08)], [0.09 * h, 0.048 * h, 0.03 * h, 0.02 * h]);
    for (const [a, l, r] of [[0.5, 0.12, 0.03], [-0.85, 0.16, 0.034], [1.5, 0.15, 0.03], [-1.9, 0.11, 0.03], [2.5, 0.16, 0.034], [3.6, 0.13, 0.03]]) skin.limb('head', [H(Math.sin(a) * 0.17, -0.09, -Math.cos(a) * 0.17), H(Math.sin(a) * 0.18, -0.13 - l * 0.4, -Math.cos(a) * 0.18), H(Math.sin(a) * 0.17, -0.13 - l, -Math.cos(a) * 0.17)], [r * h, r * 0.7 * h, r * 0.9 * h], { blend: 0.04 * h });
    skin.limb('foreR', [[E[0], E[1] - 0.02, 0.04], [E[0] + 0.005, E[1] - 0.13, 0.045]], [0.03, 0.021], { mirror: true }).limb('armR', [[S[0] + 0.05, S[1] - 0.03, 0.0], [S[0] + 0.07, S[1] - 0.14, -0.02]], [0.04, 0.02], { blend: 0.03 }).limb('foreR', [along(E, W, 0.5, 0), [mix(E[0], W[0], 0.5), mix(E[1], W[1], 0.5) - 0.13, 0.0]], [0.028, 0.018], { mirror: true });
  } else if (p.head === 'turtle') {
    skin.blob('head', H(0, 0.035, 0.015), [0.168 * h, 0.155 * h, 0.19 * h], { top: light }).limb('head', [H(0, 0.0, -0.08), H(0, -0.025, -0.17), H(0, -0.04, -0.225)], [0.125 * h, 0.098 * h, 0.07 * h], { blend: 0.06 * h, top: light })
      .limb('head', [H(0, -0.09, -0.02), H(0, -0.11, -0.12), H(0, -0.105, -0.19)], [0.105 * h, 0.075 * h, 0.05 * h], { blend: 0.02 * h, color: p.pale })
      .limb('head', [H(-0.075, -0.07, -0.215), H(0, -0.055, -0.285), H(0.075, -0.07, -0.215)], [0.014 * h, 0.026 * h, 0.014 * h], { blend: 0.02 * h, color: '#c8b070' })
      .blob('head', H(0.022, -0.01, -0.298), [0.007 * h, 0.006 * h, 0.014 * h], { cut: true, mirror: true, blend: 0.005 * h });
    socket(1, 0.66, 0.05); skin.limb('head', [H(0.045, 0.082, -0.165), H(0.1, 0.1, -0.14), H(0.15, 0.08, -0.07)], [0.016 * h, 0.022 * h, 0.012 * h], { mirror: true, blend: 0.03 * h, top: light });
    for (const q of [0.1, 0.45, 0.8]) skin.limb('chest', Array.from({ length: 13 }, (_, i) => { const a = (i / 12) * Math.PI * 2; return [Math.sin(a) * 0.078, mix(sh + 0.04, f.neck + 0.04, q) + Math.cos(a) * 0.01, 0.006 - Math.cos(a) * 0.08]; }), 0.014, { per: 1, blend: 0.012, color: light });
  } else if (p.head === 'metal') {
    skin.blob('head', H(0, 0.055, 0.008), [0.162 * h, 0.165 * h, 0.172 * h], { top: light }).limb('head', [H(0, -0.01, -0.1), H(0, -0.055, -0.115)], [0.1 * h, 0.088 * h], { blend: 0.03 * h })
      .blob('head', H(0, -0.11, -0.05), [0.112 * h, 0.078 * h, 0.115 * h], { blend: 0.012 * h, color: light });
    skin.blob('head', H(eye.x, eye.y, eye.z - 0.022), [0.05 * h, 0.05 * h, 0.03 * h], { mirror: true, blend: 0.006 * h, color: light }).blob('head', H(eye.x + 0.004, eye.y, eye.z - 0.046), [0.037 * h, 0.037 * h, 0.03 * h], { cut: true, mirror: true, blend: 0.004 * h });
    skin.limb('head', [H(0, 0.222, 0.1), H(0, 0.222, -0.03), H(0, 0.16, -0.14), H(0, 0.065, -0.18)], [0.014, 0.02, 0.02, 0.012].map((v) => v * h), { blend: 0.008 * h, color: light });
    for (const q of [0.2, 0.5, 0.8]) skin.limb('chest', Array.from({ length: 13 }, (_, i) => { const a = (i / 12) * Math.PI * 2; return [Math.sin(a) * 0.072, mix(sh + 0.05, f.neck + 0.03, q), 0.006 - Math.cos(a) * 0.072]; }), 0.011, { per: 1, blend: 0.006, color: '#5a5048' });
  } else {
    if (p.hook) skin.blob('head', H(0.075, 0.02, -0.095), [0.1 * h, 0.108 * h, 0.07 * h], { mirror: true, blend: 0.03 * h, color: p.pale });
    skin.blob('head', H(0, 0.03, 0.0), [0.185 * h, 0.185 * h, 0.19 * h], { top: light }).blob('head', H(0, -0.07, -0.03), [0.15 * h, 0.12 * h, 0.15 * h]);
    socket(1, p.hook ? 0.8 : 0.7, 0.2); skin.limb('head', [H(0.035, 0.082, -0.175), H(0.1, 0.112, -0.15), H(0.16, 0.1, -0.07)], [0.016 * h, 0.022 * h, 0.01 * h], { mirror: true, blend: 0.03 * h });
    for (const [y, z] of [[-0.1, 0.02], [-0.14, -0.02]]) skin.limb('head', [H(0.1, y, z), H(0.15, y - 0.04, z + 0.02), H(0.18, y - 0.1, z + 0.05)], [0.045 * h, 0.03 * h, 0.004 * h], { mirror: true, blend: 0.02 * h });
  }
  if (furry) for (const [q, y, r] of [[0.05, sh + 0.02, 0.05], [-0.05, sh + 0.015, 0.05], [0, sh + 0.01, 0.055]]) skin.limb('chest', [[q * 0.8, y + 0.02, -0.06 * tt], [q * 1.1, y - 0.03, -0.096 * tt - 0.006], [q * 1.4, y - 0.072, -0.102 * tt - 0.012]], [r, r * 0.72, 0.006], { blend: 0.016, color: p.pale, tuft: true });
  const ruff = skin.shapes.length, hand = 0.056 * mix(1, at, 0.75);
  fist(clay, skin, 'handR', W, [0.7, -0.71], hand);
  skin.fine = [{ box: [-0.5, 0.5, f.neck + 0.045, 9, -0.9, 0.9], cell: 0.0112 * h }, ...[1, -1].map((s) => ({ box: [s > 0 ? W[0] - 0.02 : -9, s > 0 ? 9 : 0.02 - W[0], W[1] - 0.24, W[1] + 0.012, -0.24, 0.2], cell: 0.0098 }))];

  const real = bony ? bonesOf(clay, f, p, H, eye) : skin;
  if (p.head === 'wrapped') {
    // Two turns of linen: one that covers nearly all, and one over it in bands. Both leave the eyes free.
    const away = (q, y, z) => Math.min(0.03 * h - Math.abs(y - middle - eye.y * h + Math.abs(q) * 0.06), 0.02 - z, 0.15 * h - Math.abs(q)), lean = (q, y, z) => (Math.abs(q) > S[0] - 0.02 && y > hips * 0.6 && y < sh + 0.1 ? Math.hypot(q - Math.sign(q) * S[0], y - S[1]) * 1.25 + z * 0.3 : y + q * (y > f.neck ? 0.22 : y < L ? -0.35 : 0.42) + z * 0.18), worn = (q, n, c) => { dark(c, smooth(0.5, 0.75, noise(q.x * 9 + 30, q.y * 9, q.z * 9 + 30)) * 0.28); };
    const band = (q, y, z, w) => { const u = lean(q, y, z) / w + noise(q * 5 + 20, y * 5, z * 5 + 20) * 0.5; return Math.abs(u - Math.floor(u) - 0.5) * w; };
    clay.layer({ color: mixed(base, '#4a3a28', 0.2), grain: 'wrap', blend: 0.03, edge: 0.004, cell: 0.0128, paint: worn, inside: (q, y, z) => Math.max(away(q, y, z), (noise(q * 11 + 60, y * 11 + 9, z * 11 + 60) - 0.7) * 0.12) }).over(skin, 0.007);
    const top = clay.layer({ color: base, grain: 'wrap', blend: 0.03, edge: 0.004, cell: 0.0118, paint: (q, n, c) => { worn(q, n, c); dark(c, smooth(0.013, 0.019, band(q.x, q.y, q.z, 0.064)) * 0.3); }, inside: (q, y, z) => Math.max(away(q, y, z) + 0.008, band(q, y, z, 0.064) - 0.021, Math.abs(q) > W[0] - 0.03 ? W[1] - 0.005 - y : -1) }).over(skin, 0.0165);
    void top; const loose = clay.layer({ color: base, grain: 'wrap', blend: 0.01, cell: 0.0118, paint: worn });
    loose.limb('head', [H(0.12, 0.02, 0.15), H(0.17, -0.03, 0.22), H(0.16, -0.14, 0.25), H(0.2, -0.24, 0.27)], [0.024, 0.026, 0.024, 0.018], { flat: 0.4 }).limb('foreR', [along(E, W, 0.5, 0.06), [mix(E[0], W[0], 0.5) + 0.02, mix(E[1], W[1], 0.5) - 0.09, 0.09], [mix(E[0], W[0], 0.5) + 0.0, mix(E[1], W[1], 0.5) - 0.2, 0.08]], [0.02, 0.024, 0.016], { flat: 0.4, mirror: true });
  }
  if (p.head === 'burlap') {
    // Straw that comes out wherever there is an end
    const straw = clay.layer({ color: '#d2a83e', top: '#f0d070', grain: 'straw', blend: 0.004, cell: 0.0105 }), rand = (i) => noise(i * 3.3 + 5, 7.7, 2.2), sheaf = (bone, [cx, cy, cz], n, r, out, fall, o = {}) => { for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + rand(i) * 0.7, l = 0.7 + rand(i + 40) * 0.6; straw.limb(bone, [[cx + Math.sin(a) * r, cy, cz - Math.cos(a) * r], [cx + Math.sin(a) * (r + out * l * 0.6), cy + fall * l * 0.4, cz - Math.cos(a) * (r + out * l * 0.6)], [cx + Math.sin(a) * (r + out * l), cy + fall * l, cz - Math.cos(a) * (r + out * l)]], [0.012, 0.011, 0.003], { per: 2, ...o }); } };
    sheaf('head', [0, f.neck + 0.01, 0.005], 20, 0.07, 0.075, -0.05); sheaf('foreR', [W[0] - 0.012, W[1] + 0.02, W[2]], 13, 0.036, 0.045, -0.045, { mirror: true }); sheaf('shinR', [x - 0.002, 0.15, 0.015], 13, 0.05, 0.05, -0.06, { mirror: true });
    const rope = clay.layer({ color: '#7a5c34', top: '#a8865a', grain: 'linen', blend: 0.004, cell: 0.0105 }), tie = (bone, [cx, cy, cz], r, o) => rope.limb(bone, Array.from({ length: 17 }, (_, i) => { const a = (i / 16) * Math.PI * 2; return [cx + Math.sin(a) * r, cy, cz - Math.cos(a) * r]; }), 0.012, { per: 1, ...o }); tie('head', [0, f.neck + 0.035, 0.005], 0.094); tie('foreR', [W[0] - 0.02, W[1] + 0.035, W[2] + 0.004], 0.052, { mirror: true }); tie('shinR', [x - 0.002, 0.17, 0.008], 0.062, { mirror: true });
  }
  if (p.shell) {
    const mid = mix(hips, sh, 0.47), R = [0.262, 0.315, 0.19], plates = [[0, 0.66], [0, 0], [0, -0.66], [0.6, 0.38], [0.64, -0.24], [-0.6, 0.38], [-0.64, -0.24]], shell = clay.layer({ color: mixed(p.shell, '#1c120a', 0.45), grain: 'bone', blend: 0.02, paint: (q, n, c) => { dark(c, smooth(0.5, 0.75, noise(q.x * 14 + 30, q.y * 14, q.z * 14 + 30)) * 0.3); } }), on = (u, v) => Math.sqrt(Math.max(0, 1 - u * u - v * v));
    shell.blob('chest', [0, mid, 0.075], R); for (const [u, v] of plates) { const z = on(u, v); for (const [k2, lift, shade] of [[1, 0.0, 0], [0.62, 0.014, 0.18]]) shell.blob('chest', [u * R[0] * 0.98, mid + v * R[1] * 0.98, 0.075 + z * R[2] + lift - 0.012], [0.082 * k2, 0.098 * k2, 0.03], { rot: [-v * 0.75, u * 0.85, 0], blend: 0.008, color: mixed(p.shell, '#e0b870', shade), top: mixed(p.shell, '#e0b870', shade + 0.15) }); }
    shell.limb('chest', Array.from({ length: 25 }, (_, i) => { const a = (i / 24) * Math.PI * 2; return [Math.sin(a) * (R[0] + 0.006), mid + Math.cos(a) * (R[1] + 0.006), 0.085]; }), 0.03, { per: 1, color: mixed(p.shell, '#e8cf90', 0.45), blend: 0.012 }).blob('chest', [0, mid, -0.06], [0.3, 0.4, 0.14], { cut: true, blend: 0.01 });
  }
  if (p.feet === 'hoof') { // two toes, wider at the bottom, and flat where they stand
    const hoof = clay.layer({ color: '#2c211d', top: '#5f4a3c', grain: 'skin', blend: 0.008, cell: 0.0105, inside: (q, y) => 0.006 - y });
    for (const d of [-1, 1]) hoof.limb('footR', [[x + d * 0.019, 0.088, -0.014], [x + d * 0.026, 0.045, -0.042], [x + d * 0.031, 0.012, -0.066]], [0.035, 0.041, 0.047], { mirror: true });
  }
  if (p.feet === 'stump') { const nails = clay.layer({ color: '#d8c8b0', top: '#efe3cf', grain: 'skin', blend: 0.004, cell: 0.0105 }); for (const a of [-0.75, 0, 0.75]) nails.blob('footR', [x + 0.002 + Math.sin(a) * 0.076 * k, 0.03, -0.035 - Math.cos(a) * 0.076 * k], [0.02, 0.022, 0.016], { mirror: true }); }
  if (p.head === 'metal') {
    // Brass over the joints, with bands round arms and legs
    const brass = clay.layer({ color: '#a8702c', top: '#e0ab54', grain: 'gold', blend: 0.01, cell: 0.0115 }), at2 = (a, b, q, z) => along(a, b, q, z);
    brass.blob('armR', [S[0] + 0.022, S[1] + 0.012, 0.008], [0.09, 0.078, 0.086], { mirror: true }).blob('armR', [S[0] + 0.03, S[1] - 0.075, 0.008], [0.12, 0.055, 0.12], { cut: true, mirror: true, rot: [0, 0, -0.75] })
      .blob('foreR', [E[0], E[1], E[2]], [0.058, 0.058, 0.058], { mirror: true }).limb('foreR', [at2(E, W, 0.34, 0.034), at2(E, W, 0.84, 0.012)], [0.071, 0.056], { mirror: true, flat: 1 })
      .blob('shinR', [lx, L * 0.5 + 0.03, -0.072], [0.05, 0.062, 0.034], { mirror: true }).limb('shinR', [[x, 0.2, 0.01], [x, 0.135, 0.018]], [0.066, 0.066], { mirror: true })
      .blob('footR', [x + 0.006, 0.044, -0.145], [0.058, 0.04, 0.05], { mirror: true });
  }
  const bulky = p.head === 'wrapped' || grain === 'jelly', frame = { ...f, sh, sw, puff: bulky ? 0.016 : 0, t: t * (bulky ? 1.0 : 0.93), L, a1, l1: l1 * (bulky ? 1.08 : 1), tt, k, x, furry, feet: p.feet, legless }, skins = clay.layers.length;
  clothe(clay, skin, frame, wear);
  return { ...f, clay, skin: real, form: skin, H, eye, frame, skins };
}
/** The bones of a body, for a skeleton: every one of them where it belongs, a little thicker than life. */
function bonesOf(clay, { S, E, W, lx, hips, neck }, { sh, h, leg: L, tones }, H, eye) {
  const deep = sh - hips, age = to('#5a3f22'), dark = to('#1c120c'), base = tones[0], pale = `#${new THREE.Color(base).lerp(new THREE.Color('#fffaf0'), 0.35).getHexString()}`, M = { mirror: true }, half = (y) => (y > hips + deep * 0.42 ? 'chest' : 'hips');
  const b = clay.layer({ color: base, grain: 'bone', blend: 0.014, cell: 0.0115, paint: (q, n, c) => { age(c, smooth(0.5, 0.78, noise(q.x * 15 + 30, q.y * 15, q.z * 15 + 30)) * 0.45 + smooth(0.2, -0.9, n.y) * 0.14); if (q.y > neck + 0.06) { const r = Math.hypot(Math.abs(q.x) - eye.x * h, q.y - H(0, eye.y, 0)[1]) / h; dark(c, smooth(0.058, 0.036, r) * smooth(-0.06, -0.1, q.z / h) * 0.9); } } });
  // Spine, ribs, breastbone, shoulder blades and pelvis
  for (let i = 0; i < 12; i++) { const y = mix(hips - 0.01, neck + 0.05, i / 11), z = 0.045 - Math.sin((i / 11) * Math.PI) * -0.02, r = i < 5 ? 0.036 : i > 8 ? 0.027 : 0.03, bone = i > 10 ? 'head' : half(y); b.blob(bone, [0, y, z], [r * 1.15, 0.021, r], { blend: 0.01 }).limb(bone, [[0, y, z + r * 0.7], [0, y - 0.018, z + r + 0.02]], [0.012, 0.007]); }
  b.limb(['hips', 'chest', 'chest', 'head'], [[0, hips, 0.045], [0, mix(hips, sh, 0.5), 0.063], [0, sh, 0.055], [0, neck + 0.07, 0.03]], [0.021, 0.019, 0.018, 0.02]);
  for (let i = 0; i < 7; i++) { const rx = [0.105, 0.145, 0.17, 0.182, 0.182, 0.17, 0.145][i], rz = [0.082, 0.105, 0.122, 0.13, 0.13, 0.12, 0.1][i], y = sh + 0.02 - i * 0.042, end = i < 5 ? 0.16 : 0.5 + (i - 5) * 0.35, pts = []; for (let k = 0; k <= 7; k++) { const a = mix(2.95, end, k / 7), fore = (Math.cos(a) + 1) / 2; pts.push([Math.sin(a) * rx, y - fore * 0.055 + (i > 3 ? fore ** 4 * 0.05 : 0), 0.0 - Math.cos(a) * rz]); } b.limb('chest', pts, pts.map((_, k) => 0.0155 - Math.abs(k - 3) * 0.0006), M); }
  b.limb('chest', [[0, sh - 0.015, -0.088], [0, sh - 0.1, -0.125], [0, sh - 0.205, -0.138]], [0.026, 0.021, 0.014], { flat: 0.7, color: pale }).limb('chest', [[0.012, sh - 0.01, -0.088], [S[0] * 0.5, sh + 0.025, -0.072], [S[0] - 0.012, sh + 0.03, 0.005]], [0.02, 0.016, 0.022], { ...M, color: pale });
  b.blob('chest', [0.135, sh - 0.075, 0.088], [0.062, 0.088, 0.014], { ...M, rot: [0.1, 0.35, 0.16] }).limb('chest', [[0.07, sh - 0.03, 0.102], [S[0] - 0.02, sh + 0.02, 0.06]], [0.013, 0.018], M);
  b.limb('hips', [[0.02, hips + 0.02, 0.07], [0.11, hips + 0.075, 0.05], [0.142, hips + 0.045, -0.02], [0.1, hips - 0.03, -0.06], [0.03, hips - 0.055, -0.07]], [0.03, 0.03, 0.028, 0.024, 0.022], { ...M, blend: 0.03 }).blob('hips', [0.085, hips + 0.02, 0.03], [0.05, 0.055, 0.022], { ...M, rot: [0.2, 0.5, 0], blend: 0.03 }).blob('hips', [0, hips - 0.005, 0.07], [0.042, 0.06, 0.024], { blend: 0.02 }).limb('hips', [[lx, L - 0.01, -0.01], [0.055, hips - 0.095, -0.01], [0.03, hips - 0.055, -0.066]], [0.032, 0.02, 0.02], M);
  const between = (a, c, k, dx = 0, dz = 0) => [mix(a[0], c[0], k) + dx, mix(a[1], c[1], k), mix(a[2], c[2], k) + dz], knee = [lx - 0.002, L * 0.5 + 0.045, -0.035], ankle = [lx - 0.002, 0.09, 0.02];
  // Arms and legs: shafts with knobs at their ends
  b.blob('armR', S, 0.05, { ...M, color: pale }).limb('armR', [S, between(S, E, 0.3), between(S, E, 0.7), E], [0.036, 0.027, 0.026, 0.036], M).blob('armR', [E[0] - 0.02, E[1] - 0.012, E[2]], [0.026, 0.028, 0.03], { ...M, color: pale }).blob('foreR', [E[0] + 0.016, E[1] + 0.006, E[2] + 0.008], [0.03, 0.03, 0.034], { ...M, color: pale });
  for (const [k, r] of [[1, 0.0185], [-1, 0.0165]]) b.limb('foreR', [between(E, W, 0.02, 0.012 * k, 0.008 * k), between(E, W, 0.5, 0.019 * k, 0.016 * k), between(E, W, 0.98, 0.015 * k, 0.006 * k)], [r * 1.2, r, r * 1.3], M);
  b.blob('foreR', W, [0.034, 0.026, 0.03], { ...M, color: pale });
  b.blob('legR', [lx - 0.006, L + 0.005, 0], 0.048, { ...M, color: pale }).limb('legR', [[lx + 0.03, L - 0.02, 0], between([lx + 0.03, L, 0], knee, 0.35), between([lx + 0.01, L, 0], knee, 0.72), knee], [0.04, 0.031, 0.028, 0.038], M);
  for (const q of [-0.022, 0.022]) b.blob('legR', [knee[0] + q, knee[1] + 0.004, knee[2] + 0.006], [0.028, 0.034, 0.036], { ...M, color: pale }); b.blob('shinR', [knee[0], knee[1] - 0.004, knee[2] - 0.042], [0.026, 0.03, 0.016], { ...M, color: pale });
  b.limb('shinR', [[knee[0], knee[1] - 0.045, knee[2] + 0.004], between(knee, ankle, 0.5, 0, -0.01), ankle], [0.04, 0.0245, 0.032], M).limb('shinR', [[knee[0] + 0.034, knee[1] - 0.05, knee[2] + 0.012], between(knee, ankle, 0.5, 0.034, 0.008), [ankle[0] + 0.028, ankle[1] - 0.006, ankle[2] + 0.004]], [0.017, 0.0125, 0.02], M);
  const fx = ankle[0]; b.limb('footR', [[fx, 0.07, 0.025], [fx, 0.032, 0.06]], [0.034, 0.03], M).blob('footR', [fx, 0.058, -0.02], [0.04, 0.026, 0.04], M); for (const [dx, far] of [[-0.03, -0.17], [-0.006, -0.18], [0.018, -0.172], [0.042, -0.155]]) b.limb('footR', [[fx + dx * 0.5, 0.05, -0.03], [fx + dx, 0.036, -0.1], [fx + dx * 1.15, 0.018, far]], [0.016, 0.0135, 0.0165], { ...M, blend: 0.008 });
  // The skull
  b.blob('head', H(0, 0.065, 0.018), [0.176 * h, 0.165 * h, 0.188 * h], { top: pale }).blob('head', H(0, 0.02, -0.1), [0.135 * h, 0.085 * h, 0.085 * h], { blend: 0.05 * h }).limb('head', [H(0.0, 0.07, -0.178), H(0.075, 0.078, -0.172), H(0.135, 0.05, -0.12)], [0.02 * h, 0.024 * h, 0.016 * h], { ...M, blend: 0.03 * h, color: pale })
    .limb('head', [H(0.045, -0.045, -0.172), H(0.105, -0.032, -0.142), H(0.15, -0.012, -0.05)], [0.026 * h, 0.028 * h, 0.016 * h], { ...M, blend: 0.025 * h, color: pale }).blob('head', H(0, -0.065, -0.135), [0.076 * h, 0.045 * h, 0.066 * h], { blend: 0.03 * h })
    .blob('head', H(eye.x, eye.y + 0.002, eye.z - 0.045), [0.05 * h, 0.046 * h, 0.066 * h], { ...M, cut: true, blend: 0.014 * h, rot: [0, -0.25, 0.25] }).blob('head', H(0.014, -0.032, -0.212), [0.013 * h, 0.026 * h, 0.03 * h], { ...M, cut: true, blend: 0.008 * h, rot: [0, 0, 0.35] }).blob('head', H(0.168, 0.02, -0.08), [0.02 * h, 0.05 * h, 0.05 * h], { ...M, cut: true, blend: 0.03 * h })
    .limb('head', [H(0.13, -0.02, 0.0), H(0.122, -0.11, -0.02), H(0.088, -0.165, -0.09), H(0.03, -0.178, -0.165), H(0, -0.178, -0.172)], [0.026, 0.03, 0.03, 0.034, 0.034].map((v) => v * h), { ...M, blend: 0.02 * h, color: pale });
  fist(clay, b, 'handR', W, [0.7, -0.71], 0.053); b.fine = [1, -1].map((s) => ({ box: [s > 0 ? W[0] - 0.02 : -9, s > 0 ? 9 : 0.02 - W[0], W[1] - 0.24, W[1] + 0.012, -0.24, 0.2], cell: 0.0098 }));
  return b;
}
/** The corners and middle of a mouth that smiles a little, from left to right. */
const MOUTH = [[-0.07, -0.108, -0.176], [-0.036, -0.121, -0.198], [0, -0.124, -0.205], [0.036, -0.121, -0.198], [0.07, -0.108, -0.176]];
/** Where the eyes are, in sizes of the head. They lie in the face, not on it. */
const eyeOf = (p) => p.eyes ?? { round: { x: 0.077, y: 0.008, z: -0.143, size: 0.043, turn: 0.2 }, muzzle: { x: 0.084, y: 0.044, z: -0.133, size: 0.042, turn: 0.36 }, frog: { x: 0.115, y: 0.118, z: -0.088, size: 0.055, turn: 0.3 }, beak: { x: 0.086, y: 0.035, z: -0.13, size: 0.043, turn: 0.42 }, bull: { x: 0.11, y: 0.038, z: -0.112, size: 0.036, turn: 0.6 }, trunk: { x: 0.108, y: 0.03, z: -0.122, size: 0.034, turn: 0.55 }, tree: { x: 0.07, y: 0.02, z: -0.13, size: 0.036, turn: 0.2 }, metal: { x: 0.068, y: 0.02, z: -0.14, size: 0.036, turn: 0.16 }, skull: { x: 0.074, y: 0.014, z: -0.13, size: 0.036, turn: 0.2 }, wrapped: { x: 0.072, y: 0.015, z: -0.143, size: 0.038, turn: 0.2 }, burlap: { x: 0.08, y: 0.022, z: -0.156, size: 0.034, turn: 0.35 }, slime: { x: 0.078, y: -0.005, z: -0.164, size: 0.042, turn: 0.32 }, turtle: { x: 0.1, y: 0.038, z: -0.118, size: 0.037, turn: 0.62 } }[p.head];

// ---------------------------------------------------------------- Parts for everyone

/** Drawn around the middle of a head of radius 0.2. c: colour of the body, d: a darker one, l: a lighter one. */
const EARS = {
  none: () => null,
  small: (k, c) => k.add(ball(14, 10), c, { at: [0.2, -0.02, 0.02], rot: [0, 0.3, 0.12], scale: [0.026, 0.05, 0.036], mirror: true }).add(ball(10, 8), '#a8604a', { at: [0.217, -0.02, 0.005], rot: [0, 0.3, 0.12], scale: [0.012, 0.03, 0.02], mirror: true }),
  pointed: (k, c, d) => leaf(k, c, d, [[0.18, -0.03, 0.02], [0.25, 0.02, 0.045], [0.33, 0.09, 0.09]], [0.04, 0.045, 0.004]),
  leaf: (k, c, d) => leaf(k, c, d, [[0.18, -0.03, 0.02], [0.27, 0.03, 0.06], [0.35, 0.09, 0.11], [0.43, 0.13, 0.17]], [0.036, 0.046, 0.034, 0.003]),
  long: (k, c, d) => leaf(k, c, d, [[0.18, -0.02, 0.02], [0.3, 0.02, 0.05], [0.42, 0.03, 0.1], [0.52, -0.02, 0.15]], [0.045, 0.066, 0.05, 0.004]),
  // A bat's: wide, thin and ribbed, with a torn edge
  bat: (k, c, d) => {
    const sail = (s, z) => { const pts = [[0, -0.05], [0.13, -0.075], [0.19, -0.035], [0.25, -0.04], [0.285, 0.02], [0.345, 0.04], [0.35, 0.115], [0.42, 0.27], [0.27, 0.215], [0.13, 0.15], [0, 0.07]], g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(0.01 + x * s, y * s + (1 - s) * 0.03))), { depth: 0.008, bevelEnabled: true, bevelThickness: 0.005, bevelSize: 0.006, bevelSegments: 2 }); g.translate(0, 0, z); return g; }, at = [0.165, 0.0, 0.04], rot = [0, -0.42, 0.05];
    const pink = `#${new THREE.Color(c).lerp(new THREE.Color('#d8806c'), 0.5).getHexString()}`;
    k.add(sail(1, 0), c, { at, rot, skin: 'leather', mirror: true }).add(sail(0.84, -0.01), pink, { at, rot, top: d, skin: 'leather', mirror: true });
    for (const [x, y, r] of [[0.4, 0.255, 0.013], [0.325, 0.1, 0.009], [0.265, 0.01, 0.008], [0.17, -0.045, 0.008]]) k.add(limb([[0, 0.01, -0.012], [x * 0.5, y * 0.5 + 0.02, -0.02], [x, y, -0.008]], [r * 1.5, r, 0.003], 7), c, { at, rot, mirror: true });
  },
  cat: (k, c, d) => peak(k, c, d, 0.105, 0.14, 0.075, 0.15, 0.32),
  fox: (k, c, d) => peak(k, c, d, 0.11, 0.135, 0.08, 0.215, 0.26),
  round: (k, c, d) => k.add(ball(18, 12), c, { at: [0.135, 0.16, 0.01], scale: [0.07, 0.07, 0.035], finish: 'hair', mirror: true }).add(ball(14, 10), d, { at: [0.137, 0.16, -0.015], scale: [0.045, 0.045, 0.02], finish: 'hair', mirror: true }),
  mouse: (k, c, d) => k.add(ball(22, 14), c, { at: [0.185, 0.16, 0.02], rot: [0, -0.3, 0], scale: [0.115, 0.12, 0.028], finish: 'hair', mirror: true }).add(ball(18, 12), '#e0a090', { at: [0.18, 0.157, 0.0], rot: [0, -0.3, 0], scale: [0.086, 0.09, 0.018], mirror: true }),
  rabbit: (k, c, d) => k.add(limb([[0.07, 0.15, 0.02], [0.095, 0.3, 0.04], [0.12, 0.45, 0.075], [0.135, 0.56, 0.12]], [0.042, 0.062, 0.055, 0.012], 14), c, { scale: 1, finish: 'hair', mirror: true }).add(limb([[0.075, 0.2, -0.02], [0.097, 0.31, -0.012], [0.12, 0.43, 0.022]], [0.02, 0.036, 0.022], 10), '#e0a090', { mirror: true }),
  cow: (k, c, d) => leaf(k, c, d, [[0.16, 0.06, 0.03], [0.26, 0.055, 0.04], [0.36, 0.01, 0.06]], [0.04, 0.062, 0.012], 'hair'),
  floppy: (k, c, d) => k.add(limb([[0.13, 0.15, 0.02], [0.21, 0.12, 0.01], [0.235, 0.0, -0.005], [0.22, -0.13, -0.01]], [0.04, 0.05, 0.062, 0.03], 12), c, { finish: 'hair', mirror: true }),
  elephant: (k, c) => { k.add(fan(1.35), c, { at: [0.15, 0.04, 0.05], rot: [0, -0.5, 0], mirror: true }).add(fan(1.14), `#${new THREE.Color(c).lerp(new THREE.Color('#d08a80'), 0.5).getHexString()}`, { at: [0.158, 0.04, 0.036], rot: [0, -0.5, 0], mirror: true }); },
  gears: (k) => { for (const [x, r, n, c] of [[0.168, 0.07, 10, '#b07a34'], [0.186, 0.044, 8, '#e0ab54']]) { k.add(rod(r, r, 0.018, 22), c, { at: [x, 0.03, 0.01], rot: [0, 0, Math.PI / 2], finish: 'metal', mirror: true }); for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; k.add(box(), c, { at: [x, 0.03 + Math.cos(a) * r * 1.08, 0.01 + Math.sin(a) * r * 1.08], rot: [a, 0, 0], scale: [0.018, r * 0.28, r * 0.3], finish: 'metal', mirror: true }); } } k.add(ball(12, 8), '#5a4a3c', { at: [0.198, 0.03, 0.01], scale: 0.016, finish: 'metal', mirror: true }); },
  fins: (k, c, d) => { for (const [y, l, up] of [[0.05, 0.17, 0.09], [-0.01, 0.19, 0.03], [-0.065, 0.14, -0.04]]) k.add(limb([[0.14, y, 0.05], [0.14 + l * 0.6, y + up * 0.6, 0.11], [0.14 + l, y + up * 1.2, 0.18]], [0.032, 0.02, 0.003], 8), d, { top: c, mirror: true }); },
};
/** An elephant's ear: broad at the top, hanging to a point, and waved along its edge. It starts at the origin and reaches to +x. */
function fan(k) {
  const g = new THREE.SphereGeometry(1, 40, 14), p = g.attributes.position; g.rotateX(Math.PI / 2);
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(y, x), q = Math.min(1, Math.hypot(x, y)), w = (0.155 + 0.03 * Math.cos(a - 0.9)) * k, h = (0.17 + 0.06 * Math.max(0, -Math.sin(a)) * Math.max(0, 1 - Math.abs(a + 1.35))) * k; p.setXYZ(i, 0.17 + x * w, y * h - 0.01, z * 0.012 + q * q * (0.02 * Math.sin(a * 5) + 0.035 * x) - 0.012 * (1 - q)); }
  g.computeVertexNormals(); return g;
}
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
  bull: (k, c) => horn(k, [[0.1, 0.14, 0.0], [0.22, 0.175, 0.01], [0.34, 0.225, -0.02], [0.395, 0.34, -0.07], [0.37, 0.46, -0.1]], [0.056, 0.054, 0.044, 0.027, 0.004], c),
  branches: (k, c) => { const put = (pts, r) => k.add(limb(pts, r, 8), c, { skin: 'bark', mirror: true }), green = ['#4f7f2c', '#7aa83c', '#9abf4a']; put([[0.08, 0.14, 0.0], [0.15, 0.28, 0.03], [0.22, 0.38, 0.02], [0.23, 0.52, 0.05]], [0.034, 0.026, 0.019, 0.005]); put([[0.17, 0.31, 0.03], [0.28, 0.36, 0.0], [0.35, 0.45, -0.02]], [0.018, 0.014, 0.004]); put([[0.13, 0.25, 0.02], [0.11, 0.36, -0.04], [0.13, 0.44, -0.07]], [0.016, 0.012, 0.004]); [[0.23, 0.52, 0.05, 0], [0.35, 0.45, -0.02, 1], [0.13, 0.44, -0.07, 2], [0.225, 0.43, 0.03, 1], [0.29, 0.37, 0.0, 2], [0.115, 0.38, -0.05, 0]].forEach(([x, y, z, g], i) => { for (const a of [0, 1.1]) k.add(plume(0.05), green[g], { at: [x, y, z], rot: [0.5 - a, a * 2, Math.PI - 0.5 + i * 0.35 + a], scale: [0.24, 0.1, 0.24], finish: 'cloth', skin: 'leaf', mirror: true }); }); },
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
    croc: { grain: 'scales', shape: (l) => { l.limb(T6, [[0, 0.03, 0.05], [0, -0.02, 0.18], [0, -0.075, 0.36], [0, -0.1, 0.56], [0, -0.06, 0.78], [0, 0.02, 1.0]], [0.135, 0.115, 0.088, 0.064, 0.04, 0.01]); for (let i = 0; i < 9; i++) { const z = 0.14 + i * 0.09, y = [-0.01, -0.03, -0.055, -0.08, -0.095, -0.098, -0.085, -0.06, -0.02][i], r = 0.118 - i * 0.011, b = `tail${Math.min(4, 1 + Math.floor(i * 0.5))}`; for (const s of i < 5 ? [1, -1] : [0]) l.limb(b, [[s * r * 0.45, y + r * 0.72, z], [s * r * 0.55, y + r * 1.12 + 0.022, z + 0.03]], [0.03 - i * 0.0016, 0.005], { blend: 0.012, color: '#a8a088' }); } } },
    tuft: { grain: 'hair', shape: (l) => l.limb(T6, [[0, 0.04, 0.09], [0, -0.03, 0.17], [0, -0.13, 0.27], [0, -0.23, 0.36], [0, -0.32, 0.42], [0, -0.4, 0.44]], [0.03, 0.024, 0.02, 0.018, 0.018, 0.016]).limb('tail4', [[0, -0.36, 0.43], [0, -0.43, 0.45], [0, -0.51, 0.45]], [0.03, 0.048, 0.006], { color: '#4a3a34' }) },
    feathers: { grain: 'hair', shape: (l) => { for (const [x, d] of [[0, 0.03], [0.07, 0.015], [-0.07, 0.015], [0.13, -0.01], [-0.13, -0.01]]) l.limb(['tail1', 'tail1', 'tail2'], [[x * 0.3, 0.0 + d, 0.12], [x * 0.8, -0.09 + d, 0.27], [x * 1.25, -0.2 + d, 0.44]], [0.036, 0.052, 0.02], { flat: 0.4, blend: 0.012 }); } },
  },
  hair: {
    short: (l) => { cap(l, 0.96); lock(l, [-0.1, 0.19, -0.09], [-0.02, 0.2, -0.19], [0.075, 0.135, -0.205], 0.05); lock(l, [-0.03, 0.215, -0.08], [0.07, 0.205, -0.17], [0.155, 0.11, -0.155], 0.052); lock(l, [-0.1, 0.18, -0.08], [-0.15, 0.16, -0.14], [-0.155, 0.09, -0.14], 0.044); sides(l, 0.06, -0.02, 0.016); nape(l, -0.1, 6); crown(l, 7, 0.04); },
    long: (l) => { cap(l); for (const s of [1, -1]) { lock(l, [s * 0.01, 0.22, -0.09], [s * 0.1, 0.18, -0.175], [s * 0.185, 0.02, -0.135], 0.05); lock(l, [s * 0.16, 0.12, -0.05], [s * 0.215, -0.06, -0.05], [s * 0.15, -0.3, -0.06], 0.058, 0.9); lock(l, [s * 0.18, 0.08, 0.04], [s * 0.225, -0.12, 0.04], [s * 0.185, -0.38, 0.05], 0.062, 1); lock(l, [s * 0.13, 0.06, 0.13], [s * 0.15, -0.16, 0.15], [s * 0.13, -0.42, 0.13], 0.07, 1); lock(l, [s * 0.05, 0.06, 0.18], [s * 0.055, -0.18, 0.2], [s * 0.03, -0.46, 0.17], 0.07, 1); } crown(l, 7, 0.036); },
    swept: (l) => { cap(l); for (const [x, up, far] of [[0, 0.285, 0.33], [0.06, 0.27, 0.3], [-0.06, 0.27, 0.3], [0.115, 0.235, 0.26], [-0.115, 0.235, 0.26]]) lock(l, [x * 0.9, 0.16, -0.155], [x * 1.1, up, -0.03], [x * 1.3, 0.17 - Math.abs(x) * 0.3, far], 0.052, 0.8); sides(l, 0.08, -0.03, 0.05); nape(l, -0.14, 6); },
    mohawk: (l) => { for (let i = 0; i < 6; i++) { const a = -0.75 + i * 0.42; l.limb('head', [[0, 0.03 + Math.cos(a) * 0.17, Math.sin(a) * 0.17], [0, 0.03 + Math.cos(a) * 0.29, Math.sin(a) * 0.27 + 0.03], [0, 0.03 + Math.cos(a) * 0.37, Math.sin(a) * 0.35 + 0.08]], [0.05, 0.045, 0.006], { flat: 1, blend: 0.03 }); } },
    topknot: (l) => cap(l, 0.84).limb('head', [[0, 0.19, 0.06], [0, 0.27, 0.08], [0, 0.32, 0.13]], [0.07, 0.04, 0.05]).blob('head', [0, 0.215, 0.05], [0.1, 0.05, 0.1]).limb('head', [[0, 0.32, 0.13], [0, 0.29, 0.24], [0, 0.14, 0.29], [0, 0.0, 0.27]], [0.05, 0.055, 0.045, 0.006]),
    bun: (l) => { for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2; lock(l, [Math.cos(a) * 0.02, 0.31, 0.12 + Math.sin(a) * 0.02], [Math.cos(a) * 0.085, 0.26, 0.12 + Math.sin(a) * 0.08], [Math.cos(a + 0.9) * 0.03, 0.175, 0.11 + Math.sin(a + 0.9) * 0.03], 0.034, 0.9); } sides(l, 0.05, -0.04, 0.02); crown(l, 7, 0.032); return cap(l).limb('head', [[-0.13, 0.13, -0.14], [0, 0.17, -0.175], [0.13, 0.13, -0.14]], [0.026, 0.036, 0.026]); },
    curls: (l) => { cap(l); for (let i = 0; i < 22; i++) { const a = i * 2.4, y = 0.22 - i * 0.0125, r = Math.sqrt(Math.max(0, 0.05 - (y - 0.03) ** 2)) + 0.015; if (Math.sin(a) * 1 < -0.55 && y < 0.14) continue; l.blob('head', [Math.cos(a) * r, y + 0.03, Math.sin(a) * r + 0.02], 0.058, { blend: 0.018 }); } },
    plumes: (l) => { for (const s of [1, -1]) for (const [x, y, z, up, out, back, r] of [[0.07, 0.125, -0.165, 0.27, 0.16, -0.05, 0.034], [0.1, 0.12, -0.14, 0.235, 0.2, 0.0, 0.032], [0.05, 0.15, -0.145, 0.265, 0.105, 0.0, 0.03]]) l.limb('head', [[s * x * 0.45, y - 0.045, z - 0.012], [s * x, y + 0.02, z + 0.01], [s * (x + out) * 0.55, mix(y, up, 0.72), z + 0.05], [s * out, up, back]], [0.014, r, r * 0.85, 0.004], { blend: 0.012, flat: 0.8 }); for (let i = 0; i < 7; i++) { const x = (i - 3) * 0.04; l.limb('head', [[x, 0.19, -0.08], [x * 1.25, 0.232 - Math.abs(x) * 0.35, 0.05], [x * 1.5, 0.15 - Math.abs(x) * 0.3, 0.2]], [0.03, 0.036, 0.005], { blend: 0.014 }); } },
    shag: (l) => { for (const [x, d] of [[0, 0], [0.045, 1], [-0.045, 1], [0.09, 2], [-0.09, 2]]) { lock(l, [x * 0.8, 0.225 - d * 0.008, -0.03], [x * 1.15, 0.2 - d * 0.014, -0.16], [x * 1.3 + 0.008, 0.115 - d * 0.012 + Math.abs(x) * 0.2, -0.19 + d * 0.006], 0.046, 0.9); lock(l, [x, 0.215, 0.02], [x * 1.3, 0.2, 0.15], [x * 1.4, 0.08, 0.215], 0.056, 1); lock(l, [x, 0.1, 0.16], [x * 1.4, -0.03, 0.225], [x * 1.4, -0.16, 0.2], 0.056, 1); } },
    leaves: { grain: 'hair', shape: (l) => { for (let i = 0; i < 46; i++) { const q = (i + 0.5) / 46, y = mix(0.235, 0.02, q ** 1.25), a = i * 2.4, front = -Math.cos(a), r = Math.sqrt(Math.max(0, 0.042 - (y - 0.035) ** 2)); if (front < -0.35 && y < 0.15) continue; const [x, z] = [Math.sin(a), front], out = 0.085 + noise(i * 2.7 + 5, 3, 3) * 0.05; l.limb('head', [[x * r * 0.92, y, z * r * 0.92 + 0.015], [x * (r + out * 0.55), y + 0.035, z * (r + out * 0.55) + 0.02], [x * (r + out), y + 0.005 - q * 0.05, z * (r + out) + 0.025]], [0.018, 0.042, 0.004], { blend: 0.006, flat: 0.45, per: 3 }); } } },
    straw: { grain: 'straw', shape: (l) => { for (let i = 0; i < 34; i++) { const a = i * 2.4, front = -Math.cos(a), q = i / 34, y = mix(0.16, 0.06, q), r = 0.172, w = noise(i * 2.3 + 4, 5, 5); if (front < -0.55 && y < 0.13) continue; l.limb('head', [[Math.sin(a) * r * 0.9, y, front * r * 0.9 + 0.015], [Math.sin(a) * (r + 0.05), y - 0.02, front * (r + 0.05) + 0.02], [Math.sin(a) * (r + 0.07 + w * 0.05), y - 0.12 - w * 0.08, front * (r + 0.07 + w * 0.05) + 0.02]], [0.014, 0.015, 0.004], { blend: 0.003, per: 2 }); } } },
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

/** One lock of hair: from its root over a bend to a point. */
const lock = (l, a, b, c, r, full = 0.72) => l.limb('head', [a, b, c], [r * 0.8, r * full, 0.006], { blend: 0.012, flat: 1 });
const sides = (l, y, low, z) => { for (const s of [1, -1]) { lock(l, [s * 0.185, y + 0.05, -0.05], [s * 0.212, y - 0.02, -0.07], [s * 0.196, low - 0.05, -0.075], 0.032); lock(l, [s * 0.19, y + 0.04, 0.05], [s * 0.222, y - 0.06, z + 0.05], [s * 0.19, low - 0.11, z + 0.06], 0.042); } };
/** Ends of hair in the neck. */
const nape = (l, y, n) => { for (let i = 0; i < n; i++) { const a = mix(-1.15, 1.15, i / (n - 1)); lock(l, [Math.sin(a) * 0.185, 0.02, 0.03 + Math.cos(a) * 0.17], [Math.sin(a) * 0.205, y * 0.5, 0.03 + Math.cos(a) * 0.19], [Math.sin(a) * 0.15, y - 0.06 - (i % 2) * 0.02, 0.03 + Math.cos(a) * 0.17], 0.05); } };
/** Strands that run from the crown down the sides, so that it is no helmet. */
const crown = (l, n, r) => { for (let i = 0; i < n; i++) { const a = mix(-2.2, 2.2, i / (n - 1)); lock(l, [Math.sin(a) * 0.03, 0.252, 0.06 + Math.cos(a) * 0.03], [Math.sin(a) * 0.15, 0.195, 0.03 + Math.cos(a) * 0.15], [Math.sin(a) * 0.222, 0.05, 0.02 + Math.cos(a) * 0.2], r, 0.9); } };

const pieces = new Map();
/** One sculpted part: { clay, geometry }, with the hips or the middle of the head at the origin. */
function pieceOf(group, name) {
  const key = `${group} ${name}`;
  if (pieces.has(key)) return pieces.get(key);
  const spec = PIECES[group][name];
  if (!spec) { pieces.set(key, null); return null; }
  const bones = { hips: { at: [0, 0, 0] }, head: { at: [0, 0, 0] } };
  TAIL.forEach((at, i) => { bones[`tail${i + 1}`] = { at, parent: i ? `tail${i}` : 'hips' }; });
  const clay = new Clay(bones, group === 'tails' ? 0.0155 : 0.0125), white = to('#fbf3e6');
  const layer = clay.layer({ color: spec.color ?? '#8a7a6a', grain: spec.grain ?? 'hair', blend: 0.03, paint: spec.tip ? (p, n, c) => white(c, smooth(spec.tip, spec.tip + 0.08, p.z) * 0.9) : null });
  (spec.shape ?? spec)(layer);
  const piece = { names: clay.names, geometry: bodyOf(key, clay), dyed: !spec.color };
  pieces.set(key, piece);
  return piece;
}

export const CHOICES = { horns: Object.keys(HORNS), ears: Object.keys(EARS), tail: ['none', ...Object.keys(PIECES.tails)], hair: ['none', ...Object.keys(PIECES.hair)], beard: ['none', ...Object.keys(PIECES.beard)] };
/** What has to be loaded before a creature with these parts can be made. */
export const partsNeeded = (look) => { const p = specOf(look.kind), need = SPECIES[look.kind] ? [look.kind, `${look.kind} ${clothOf(wornBy(look.kind, look.outfit))}`] : []; for (const [group, key] of [['tails', 'tail'], ['hair', 'hair'], ['beard', 'beard']]) { const v = look[key] ?? p[key]; if (PIECES[group][v]) need.push(`${group} ${v}`); } return need; };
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

/** What eyes are like: iris is how much of the eye it covers, pupil how wide it opens, or the shape of it. People have whites in their eyes, and most animals show next to none. */
const MEEKEST = /rabbit|mouse|deer/, PEOPLE = { iris: 0.64, pupil: 0.3, white: '#f3ece0' }, BEAST = { iris: 0.9, pupil: 0.38, white: '#3a2a22' }, MEEK = { iris: 0.96, pupil: 0.58, white: '#2a1c18' }, SLIT = { iris: 0.96, pupil: [0.15, 0.74], white: '#3a2a18' }, BAR = { iris: 0.94, pupil: [0.6, 0.27], white: '#3a2a1c' };
const GAZES = { goblin: { ...PEOPLE, iris: 0.72, white: '#efe6b8' }, troll: { ...PEOPLE, iris: 0.68, white: '#e6dcb4' }, orc: { ...PEOPLE, white: '#ece0bc' }, mushroom: { iris: 1, pupil: 0.86, white: '#1c1412' }, rabbit: MEEK, mouse: MEEK, bear: MEEK, elephant: { iris: 0.8, pupil: 0.4, white: '#d8cabc' }, bull: { iris: 0.84, pupil: 0.42, white: '#cdbca8' }, goat: BAR, frog: BAR, raven: MEEK, deer: MEEK, slime: { iris: 1, pupil: 0.9, white: '#14201c' }, tortle: { iris: 0.86, pupil: 0.42, white: '#d8d0b0' }, genie: { ...PEOPLE, iris: 0.7 }, gargoyle: { iris: 0.94, pupil: 0.2, white: '#1c1210' }, mummy: { iris: 0.8, pupil: 0.24, white: '#14100c' }, owl: { iris: 0.97, pupil: 0.46, white: '#1c1410' } };
const gazeOf = (name, p) => GAZES[name] ?? (p.slit ? SLIT : p.head === 'round' ? PEOPLE : BEAST);
/** Eyes: the ball, a dark rim round the iris, which is lighter below, the pupil, a glint and a line of lashes. */
function gaze(kit, { x, y, z, size, turn }, { iris: color, how, glowing = false, lash = '#2a1a16', open = 0.74, tilt = 0 }) {
  const out = (d, side = 0) => [x + Math.sin(turn) * d + Math.cos(turn) * side, z - Math.cos(turn) * d + Math.sin(turn) * side], put = (g, c, d, scale, finish, dy = 0, side = 0, top) => { const [px, pz] = out(d, side); kit.add(g, c, { at: [px, y + dy, pz], rot: [0, -turn, 0], scale, finish, mirror: true, top }); };
  const c = new THREE.Color(color), rim = `#${c.clone().multiplyScalar(0.34).getHexString()}`, shade = `#${c.clone().multiplyScalar(0.72).getHexString()}`, bright = `#${c.clone().lerp(new THREE.Color('#fff'), 0.22).getHexString()}`, [pw, ph] = Array.isArray(how.pupil) ? how.pupil : [how.pupil, how.pupil];
  // Each is a thin cap on the ball, a little further out than the one below
  const look = how.iris < 0.8 ? -size * 0.1 : 0, cap = (wide, tall, color2, lift, finish, top) => { const r = Math.min(0.985, Math.max(wide, tall)), low = Math.sqrt(1 - r * r); put(ball(22, 14), color2, size * low, [size * wide, size * tall, size * (1 + lift - low)], finish, 0, look, top); };
  put(ball(24, 16), how.white, 0, size, 'gloss'); cap(how.iris, how.iris, rim, 0.02, 'gloss'); cap(how.iris * 0.88, how.iris * 0.88, bright, 0.04, glowing ? 'glow' : 'gloss', shade); cap(pw, ph, '#0e0a0c', 0.065, 'gloss');
  const [hx, hz] = out(size * 1.0); for (const s of [-1, 1]) kit.add(ball(10, 8), '#ffffff', { at: [s * hx + size * 0.22, y + size * 0.27, hz], scale: [size * 0.1, size * 0.12, size * 0.07], finish: 'gloss' });
  if (lash) kit.add(limb([-1, -0.5, 0, 0.5, 1].map((q) => { const [px, pz] = out(size * (1.2 - Math.abs(q) ** 2.4 * 0.3), q * size * 0.9); return [px, y + size * (open * (1 - q * q) * 0.98 + q * tilt + 0.02), pz]; }), [0.02, 0.075, 0.09, 0.08, 0.02].map((v) => v * size * (how.iris < 0.8 ? 0.62 : 1)), 7), lash, { mirror: true });
}

const bodies = new Map();
const bodyFor = (name, wear) => { const key = `${name} ${wear}`; if (!bodies.has(key)) { const p = specOf(name); bodies.set(key, { p, ...sculptBody(name, p, wear) }); } return bodies.get(key); };
/** What a creature wears: what was chosen, or what is usual for its kind. */
export const wornBy = (kind, outfit) => (OUTFITS[outfit] ? outfit : SPECIES[kind]?.wear ?? null);

/** What one of the SPECIES is made of, the same form as a hero has in heroes.js. look: { skin, eye } colours and the names of parts. */
export function critter(name, look = {}) {
  const wear = wornBy(name, look.outfit), { p, clay, skin, form, lx, hips, middle, neck, eye: e0, frame, skins } = bodyFor(name, wear), { h, sh, t, sw } = p, color = look.skin ?? p.tones[0], tint = new THREE.Color(color), deep = `#${tint.clone().multiplyScalar(0.5).getHexString()}`, eye = look.eye ?? p.eye, up = (v) => middle + v * h;
  const head = new Kit(), on = (x, y, lift = 0) => Clay.onto(skin, [x * h, up(y), -0.9], [0, 0, 1], lift);
  const lidColor = `#${tint.clone().lerp(new THREE.Color('#fff'), 0.08).getHexString()}`;
  const sight = { x: e0.x * h, y: up(e0.y), z: e0.z * h, size: e0.size * h, turn: e0.turn }, furry = p.grain === 'hair', how = gazeOf(name, p);
  let hat = { y: middle + 0.12 * h - neck, z: 0.02, size: 0.2 * h }, hatRigid;
  if (p.head === 'round') {
    gaze(head, sight, { iris: eye, how, glowing: p.glow, open: p.tusks ? 0.54 : p.cap ? 0.74 : p.grin ? 0.78 : 0.6, tilt: p.tusks ? -0.16 : p.grin ? -0.12 : 0.04 });
    const j = p.jaw, m = MOUTH.map(([x, y]) => on(x * 0.98 * j, y, -0.0015)); head.add(limb(m, [0.0015, 0.0035, 0.004, 0.0035, 0.0015].map((v) => v * h * j), 7), '#4a1c18');
    const brow = look.hairColor && p.hair !== 'none' ? look.hairColor : deep;
    if (p.grin) { // a mouth full of small teeth, none of them straight, and a ridge of spines over the head
      for (let i = 0; i < 9; i++) { const q = (i - 4) / 4, down = i % 2, l = (down ? 0.036 : 0.028) * (1 + 0.25 * Math.sin(i * 2.3)), [x, y, z] = on(q * 0.072 * j, mix(-0.124, -0.108, q * q), 0.002); head.add(cone(0.0095 * h, l * h, 6), BONE, { at: [x, y + (down ? -1 : 1) * l * h * 0.36, z], rot: [down ? Math.PI : 0, 0, Math.sin(i * 1.7) * 0.15], finish: 'gloss' }); }
      for (let i = 0; i < 6; i++) { const a = -0.35 + i * 0.4; head.add(cone(0.02 * h, (0.11 - Math.abs(i - 2) * 0.012) * h, 6), deep, { at: [0, up(0.035 + Math.cos(a) * 0.205), (0.014 + Math.sin(a) * 0.215) * h], rot: [a + 0.35, 0, 0], top: color }); }
    }
    const low = p.tusks ? 0.022 : 0; head.add(limb([on(0.034, 0.088 - low, 0.003), on(0.065, 0.107 - low * 0.6, 0.004), on(0.1, 0.112, 0.003), on(0.145, 0.088, 0.002)], [0.007 * h, 0.0125 * h * p.jaw, 0.011 * h, 0.002 * h], 8), brow, { mirror: true, finish: 'hair', scale: 1 });
    if (p.tusks) head.add(limb([on(0.066, -0.128, -0.016), [0.078 * h, up(-0.1), on(0.07, -0.12)[2] - 0.02], [0.082 * h, up(-0.055 - (1 - p.tusks) * 0.1), on(0.07, -0.12)[2] - 0.016]], [0.015 * h, 0.013 * h, 0.002], 9), BONE, { mirror: true, finish: 'gloss' });
    if (p.rings) { const [x0, y0] = look.ears === 'none' ? [0.196, -0.03] : [0.215, -0.045]; head.add(ring(0.034 * h, 0.007 * h), BRASS, { at: [x0 * h, up(y0 - 0.03), 0.03 * h], rot: [0, 0.5, 0], finish: 'metal', mirror: true }); }
    if (p.cap) {
      const c = look.hairColor ?? '#c8402c', top = `#${new THREE.Color(c).lerp(new THREE.Color('#ffd0a0'), 0.25).getHexString()}`;
      head.add(lathe([[0.1, 0.05], [0.2, 0.03], [0.32, 0.015], [0.345, 0.045], [0.34, 0.085], [0.318, 0.14], [0.27, 0.205], [0.2, 0.255], [0.12, 0.288], [0, 0.302]], 36), c, { at: [0, up(0.03), 0.015], scale: h, top, finish: 'gloss' });
      for (let i = 0; i < 11; i++) { const a = i * 2.4, q = 0.12 + (i / 11) * 0.95, r = Math.sin(q) * 0.335, y = Math.cos(q) * 0.27 + 0.028; head.add(ball(12, 8), '#fdf4e4', { at: [Math.cos(a) * r * h, up(0.03 + y), (Math.sin(a) * r + 0.015) * h], rot: [Math.sin(a) * q, 0, -Math.cos(a) * q], scale: [0.04 * h * (0.7 + (i % 3) * 0.25), 0.012 * h, 0.04 * h * (0.7 + (i % 3) * 0.25)] }); }
      hat = { y: up(0.3) - neck, z: 0.015, size: 0.17 * h };
    }
  } else if (p.head === 'muzzle') {
    const [l, w, tall, drop] = p.snout;
    gaze(head, sight, { iris: eye, how, open: MEEKEST.test(name) ? 0.8 : 0.62, tilt: MEEKEST.test(name) ? 0.04 : -0.14 });
    const tip = -(0.185 + l) * h - 0.056 * h * w * mix(1, tall, 0.5), ny = up(-0.022 - drop * 1.3);
    if (p.grain === 'hair') {
      const n = p.ring ? 1.9 : 1;
      head.add(ball(16, 12), name === 'rabbit' || name === 'mouse' ? '#d88a84' : '#2c2024', { at: [0, ny + 0.012 * h, tip + 0.012 * h], scale: [0.034 * h * w * n, 0.025 * h * n * 0.8, 0.021 * h], finish: 'gloss' }).add(limb([[0, ny - 0.005 * h, tip + 0.001 * h], Clay.onto(skin, [0, up(-0.065 - drop * 1.3), -0.9], [0, 0, 1], 0.001), Clay.onto(skin, [0, up(-0.088 - drop * 1.3), -0.9], [0, 0, 1], 0.001)], [0.003 * h, 0.003 * h, 0.002 * h], 6), '#3a1c1a');
      if (p.ring) head.add(ring(0.04 * h, 0.008 * h), BRASS, { at: [0, ny - 0.045 * h, tip - 0.002], finish: 'metal' });
    } else head.add(ball(10, 8), '#2a1a18', { at: [0.026 * h * w, ny + 0.02 * h, tip + 0.02 * h], scale: [0.009 * h, 0.007 * h, 0.009 * h], mirror: true });
    // The line of the mouth along the side of the muzzle
    const side = (y, z) => Clay.onto(skin, [0.5, up(y), z * h], [-1, 0, 0], 0.0008);
    const m0 = -0.091 - drop * 1.25;
    head.add(limb([Clay.onto(skin, [0, up(m0 + 0.004), -0.9], [0, 0, 1], 0.001), side(m0 - 0.006, -0.19 - l), side(m0 - 0.006, -0.15 - l * 0.6), side(m0, -0.13 - l * 0.2), side(m0 + 0.022, -0.1)], [0.003, 0.0036, 0.004, 0.004, 0.001].map((v) => v * h), 6), '#3a1816', { mirror: true });
    if (p.teeth) head.add(box(), '#fffaf0', { at: [0.0105 * h, up(m0 - 0.022), tip + 0.022 * h], scale: [0.019 * h, 0.034 * h, 0.008 * h], mirror: true });
    else if (name === 'croc') { for (let i = 0; i < 8; i++) { const z = -0.12 - l * 0.12 - i * (l * 0.95 + 0.02) / 8, [x, y] = side(m0 - 0.002, z), down = i % 2, s = (down ? 0.034 : 0.026) * (1 + 0.3 * Math.sin(i * 2.1)); head.add(cone(0.0085 * h, s * h, 7), BONE, { at: [x - 0.001, y + (down ? -1 : 1) * s * h * 0.36, z * h], rot: [down ? Math.PI : 0, 0, 0], finish: 'gloss', mirror: true }); } }
    else if (!p.ring && !['goat', 'deer'].includes(name)) for (const [z, s] of [[-0.15 - l * 0.85, 0.038], [-0.14 - l * 0.35, 0.026]]) { const [x, y] = side(m0, z); head.add(cone(0.0095 * h, s * h, 7), BONE, { at: [x - 0.003, y - s * h * 0.35, z * h], rot: [Math.PI, 0, 0], mirror: true }); }
    if (p.whiskers) for (const [y, a] of [[0.012, 0.2], [0, 0], [-0.012, -0.22]]) { const [x, , z] = side(-0.06 - drop + y, -0.15 - l * 0.6); head.add(limb([[x - 0.004, up(-0.06 - drop + y), z], [x + 0.08 * h, up(-0.06 - drop + y * 1.5 + a * 0.12), z - 0.005], [x + 0.17 * h, up(-0.075 - drop + y * 2 + a * 0.22), z + 0.03]], [0.0022, 0.0018, 0.0008], 5), '#fff6ea', { mirror: true }); }
    if (p.grain === 'scales') for (let i = 0; i < 5; i++) { const a = i * 0.36; head.add(cone(0.022 * h, (0.1 - i * 0.01) * h, 6), deep, { at: [0, up(0.025 + Math.cos(a) * 0.185), Math.sin(a) * 0.2 * h], rot: [a + 0.35, 0, 0], top: color }); }
  } else if (p.head === 'frog') {
    gaze(head, sight, { iris: eye, how, open: 0.84 });
    const lip = (a, y) => Clay.onto(skin, [Math.sin(a) * 0.6, up(y), -Math.cos(a) * 0.6], [-Math.sin(a), 0, Math.cos(a)], 0.001);
    head.add(limb([lip(-1.25, -0.028), lip(-0.8, -0.055), lip(-0.35, -0.062), lip(0, -0.06), lip(0.35, -0.062), lip(0.8, -0.055), lip(1.25, -0.028)], [0.003, 0.006, 0.007, 0.007, 0.007, 0.006, 0.003].map((v) => v * h), 7), '#3a2a18');
    head.add(ball(8, 6), '#2a2a18', { at: on(0.03, 0.02, -0.002), scale: [0.008 * h, 0.006 * h, 0.006 * h], mirror: true });
    hat = { y: up(0.13) - neck, z: 0.04, size: 0.17 * h };
  } else if (p.head === 'bull') {
    gaze(head, sight, { iris: eye, how, open: 0.66, tilt: -0.1 });
    const side = (y, z) => Clay.onto(skin, [0.5, up(y), z * h], [-1, 0, 0], 0.0008);
    head.add(limb([on(0, -0.114, 0.0005), side(-0.114, -0.285), side(-0.108, -0.23), side(-0.095, -0.17), side(-0.075, -0.13)], [0.0035, 0.004, 0.0042, 0.004, 0.001].map((v) => v * h), 6), '#2c1814', { mirror: true });
    if (p.ring) { const [, , z] = on(0, -0.082); head.add(ring(0.03 * h, 0.0065 * h), BRASS, { at: [0, up(-0.102), z - 0.004], rot: [-0.15, 0, 0], finish: 'metal' }); }
  } else if (p.head === 'trunk') {
    gaze(head, sight, { iris: eye, how, open: 0.68, tilt: 0.05 });
    head.add(limb([[0.07 * h, up(-0.075), -0.14 * h], [0.095 * h, up(-0.15), -0.225 * h], [0.11 * h, up(-0.17), -0.32 * h], [0.1 * h, up(-0.13), -0.41 * h]], [0.027 * h, 0.026 * h, 0.019 * h, 0.003], 12), BONE, { mirror: true, finish: 'gloss', top: '#fffaf0' });
    const g = (q, y, z) => [q * h, up(y), z * h]; head.add(limb([g(0.083, -0.1, -0.168), g(0.089, -0.115, -0.187)], [0.0305 * h, 0.03 * h], 14), BRASS, { mirror: true, finish: 'metal' });
  } else if (p.head === 'tree') {
    gaze(head, sight, { iris: eye, how: { iris: 0.8, pupil: 0.3, white: '#20160e' }, glowing: true, open: 0.7, tilt: -0.12, lash: null });
  } else if (p.head === 'skull') {
    for (const [d, s, c, finish] of [[-0.012, 0.03, '#0c0806', 'matte'], [0.006, 0.0165, eye, 'glow'], [0.013, 0.008, '#ffffff', 'glow']]) head.add(ball(14, 10), c, { at: [(e0.x + Math.sin(e0.turn) * d) * h, up(e0.y), (e0.z - Math.cos(e0.turn) * d) * h], scale: s * h, finish, mirror: true });
    for (const [y, r, n, tall] of [[-0.113, 0.074, 9, 0.026], [-0.14, 0.072, 9, 0.023]]) for (let i = 0; i < n; i++) { const a = (i / (n - 1) - 0.5) * 2.1; head.add(ball(8, 6), '#f6eed8', { at: [Math.sin(a) * r * h, up(y), (-0.122 - Math.cos(a) * r) * h], rot: [0, -a, 0], scale: [0.0105 * h, tall * 0.62 * h, 0.008 * h], finish: 'gloss', mirror: false }); }
    head.add(ball(16, 10), '#120c08', { at: [0, up(-0.125), -0.1 * h], scale: [0.072 * h, 0.03 * h, 0.07 * h] });
  } else if (p.head === 'wrapped') {
    gaze(head, sight, { iris: eye, how, glowing: true, open: 0.62, tilt: -0.1, lash: null });
  } else if (p.head === 'burlap') {
    const put = (x, y, lift = 0.004) => on(x, y, lift), [bx, by, bz] = put(e0.x, e0.y, 0.006), line = (pts, r, c = '#2a1c14') => head.add(limb(pts, pts.map(() => r * h), 6), c);
    head.add(rod(0.037 * h, 0.04 * h, 0.016, 20), eye, { at: [bx, by, bz], rot: [Math.PI / 2, 0, -0.35], finish: 'gloss', mirror: true }).add(ring(0.031 * h, 0.006 * h), `#${new THREE.Color(eye).lerp(new THREE.Color('#fff'), 0.28).getHexString()}`, { at: [bx - 0.002, by, bz - 0.009], rot: [0, -0.35, 0], finish: 'gloss', mirror: true });
    for (const a of [0.78, -0.78]) head.add(rod(0.0035 * h, 0.0035 * h, 0.034 * h, 6), '#e8d8a8', { at: [bx - 0.004, by, bz - 0.011], rot: [0, -0.35, a], mirror: true });
    const grin = [-0.1, -0.06, -0.02, 0.02, 0.06, 0.1].map((q) => put(q, -0.125 + Math.abs(q) ** 2 * 4.2, 0.002)); line(grin, 0.006); for (const q of [-0.085, -0.05, -0.017, 0.017, 0.05, 0.085]) { const y = -0.125 + q * q * 4.2; line([put(q - 0.004, y + 0.022, 0.004), put(q + 0.004, y - 0.022, 0.004)], 0.0045); }
    line([put(-0.006, 0.14, 0.002), put(0.0, 0.09, 0.002), put(0.008, 0.05, 0.002)], 0.0035); for (const y of [0.075, 0.105, 0.135]) line([put(-0.016, y + 0.003, 0.003), put(0.018, y - 0.003, 0.003)], 0.0035);
    head.add(limb([put(0, -0.01, -0.01), put(0, -0.03, 0.02), put(0, -0.045, 0.035)], [0.026 * h, 0.02 * h, 0.006 * h], 4), '#b85a2c');
    const straw = '#c89a3c', top = '#f0d070', cap = new Kit(); cap.add(lathe([[0.0, 0.33], [0.035, 0.32], [0.085, 0.2], [0.15, 0.085], [0.185, 0.03], [0.27, 0.012], [0.37, -0.03], [0.375, -0.022], [0.27, 0.024], [0.19, 0.045]].reverse(), 30), straw, { at: [0, up(0.125), 0.03 * h], rot: [0.12, 0, 0.04], scale: h, top, finish: 'hair' }).add(ring(0.176 * h, 0.014 * h), '#7a2f24', { at: [0, up(0.185), 0.037 * h], rot: [Math.PI / 2 + 0.12, 0, 0], finish: 'cloth' });
    for (let i = 0; i < 9; i++) { const a = i * 0.7; cap.add(limb([[Math.sin(a) * 0.34, 0, Math.cos(a) * 0.34], [Math.sin(a) * 0.4, -0.02, Math.cos(a) * 0.4], [Math.sin(a + 0.08) * 0.45, -0.05, Math.cos(a + 0.08) * 0.45]], [0.007, 0.006, 0.002], 5), top, { at: [0, up(0.11), 0.03 * h], scale: h }); }
    hatRigid = { head: cap };
  } else if (p.head === 'slime') {
    gaze(head, sight, { iris: eye, how, lash: null });
    const m = [-0.075, -0.04, 0, 0.04, 0.075].map((q) => on(q, -0.095 + q * q * 5.5, 0.001)); head.add(limb(m, [0.003, 0.008, 0.011, 0.008, 0.003].map((v) => v * h), 8), '#16302a'); head.add(ball(10, 8), '#ffffff', { at: on(0.07, 0.15, 0.001), scale: [0.03 * h, 0.018 * h, 0.006 * h], rot: [-0.5, 0, -0.5], finish: 'gloss' }).add(ball(8, 6), '#ffffff', { at: on(0.115, 0.1, 0.001), scale: [0.011 * h, 0.011 * h, 0.005 * h], finish: 'gloss' });
  } else if (p.head === 'turtle') {
    gaze(head, sight, { iris: eye, how, open: 0.66, tilt: 0.02 });
    const side = (y, z) => Clay.onto(skin, [0.5, up(y), z * h], [-1, 0, 0], 0.0008);
    head.add(limb([on(0, -0.083, 0.0006), side(-0.084, -0.235), side(-0.082, -0.18), side(-0.072, -0.12), side(-0.05, -0.07)], [0.003, 0.0038, 0.004, 0.0036, 0.001].map((v) => v * h), 6), '#2c2414', { mirror: true });
  } else if (p.head === 'metal') {
    const glass = (d, size, color, finish, flat = 0.4) => head.add(ball(18, 12), color, { at: [(e0.x + Math.sin(e0.turn) * d) * h, up(e0.y), (e0.z - Math.cos(e0.turn) * d) * h], rot: [0, -e0.turn, 0], scale: [size * h, size * h, size * flat * h], finish, mirror: true });
    glass(0.018, 0.036, '#3a1c0c', 'gloss'); glass(0.024, 0.027, eye, 'glow'); glass(0.032, 0.012, '#fff2cc', 'glow');
    head.add(ring(0.044 * h, 0.0095 * h), BRASS, { at: [(e0.x + 0.006) * h, up(e0.y), (e0.z - 0.046) * h], rot: [0, -e0.turn, 0], finish: 'metal', mirror: true });
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; head.add(ball(8, 6), '#f0cf86', { at: [(e0.x + 0.006 + Math.cos(a) * 0.045) * h, up(e0.y + Math.sin(a) * 0.045), (e0.z - 0.056) * h], scale: 0.0055 * h, finish: 'metal', mirror: true }); }
    const plate = new THREE.SphereGeometry(1, 24, 12, -Math.PI * 0.82, Math.PI * 0.64, Math.PI * 0.3, Math.PI * 0.4); head.add(plate, '#b07a34', { at: [0, up(-0.108), -0.05 * h], scale: [0.122 * h, 0.088 * h, 0.13 * h], finish: 'metal' });
    for (let i = -3; i <= 3; i++) { const a = i * 0.2; head.add(limb([-0.035, 0.035].map((y) => [Math.sin(a) * 0.121 * h, up(-0.108 + y), (-0.05 - Math.cos(a) * 0.129) * h]), [0.0075 * h, 0.0075 * h], 8), '#1c120c'); }
    for (const y of [-0.05, 0.05]) head.add(limb([-4, -2, 0, 2, 4].map((i) => { const a = i * 0.2, q = Math.sqrt(1 - (y / 0.088) ** 2) * 0.99; return [Math.sin(a) * 0.122 * q * h, up(-0.108 + y), (-0.05 - Math.cos(a) * 0.13 * q) * h]; }), Array(5).fill(0.0075 * h), 8), '#e0ab54', { finish: 'metal' });
    for (const [q, y] of [[0.1, 0.13], [0.06, 0.18], [0.11, -0.03]]) head.add(ball(8, 6), BRASS, { at: on(q, y, 0.001), scale: 0.009 * h, finish: 'metal', mirror: true });
    head.add(rod(0.026 * h, 0.03 * h, 0.1 * h, 14), '#8a5a2c', { at: [0.085 * h, up(0.235), 0.075 * h], rot: [0.12, 0, -0.16], finish: 'metal' }).add(ring(0.029 * h, 0.008 * h), BRASS, { at: [0.093 * h, up(0.283), 0.081 * h], rot: [Math.PI / 2 + 0.12, 0, 0], finish: 'metal' }).add(ball(10, 6), '#140e0a', { at: [0.093 * h, up(0.283), 0.081 * h], scale: [0.024 * h, 0.004, 0.024 * h] });
  } else {
    gaze(head, sight, { iris: eye, how, open: 0.76, tilt: -0.1 });
    if (p.hook) head.add(limb([[0, up(0.018), -0.15 * h], [0, up(-0.005), -0.19 * h], [0, up(-0.045), -0.218 * h], [0, up(-0.09), -0.2 * h]], [0.02 * h, 0.03 * h, 0.022 * h, 0.003], 12), '#d8a03c', { top: '#f0c870', finish: 'gloss' });
    else {
    head.add(limb([[0, up(-0.0), -0.13 * h], [0, up(-0.005), -0.24 * h], [0, up(-0.045), -0.36 * h], [0, up(-0.1), -0.43 * h]], [0.07 * h, 0.056 * h, 0.034 * h, 0.004], 14), '#3c3a42', { top: '#6a6670', finish: 'gloss' });
    head.add(limb([[0, up(-0.055), -0.12 * h], [0, up(-0.07), -0.22 * h], [0, up(-0.095), -0.33 * h]], [0.052 * h, 0.036 * h, 0.005], 12), '#2c2a32', { finish: 'gloss' });
    }
  }
  addHead(head, 'ears', look.ears ?? p.ears, { at: [0, middle, 0], h, color });
  addHead(head, 'horns', look.horns ?? p.horns, { at: [0, middle, 0], h, color: look.hornColor ?? '#5a4a42' });

  const { chest, hips: hipKit, arm } = trappings(wear, form, frame), foot = new Kit();
  const x = lx;
  if (p.head === 'metal') {
    const z = 0.165, y = sh - 0.14, pipe = (pts, r, c = '#a8682f') => chest.add(limb(pts, pts.map(() => r), 10), c, { finish: 'metal' });
    chest.add(rod(0.078, 0.078, 0.2, 22), '#6f6258', { at: [0, y, z], finish: 'metal' }).add(ball(20, 10), '#8a7a6c', { at: [0, y + 0.1, z], scale: [0.078, 0.036, 0.078], finish: 'metal' }).add(ball(20, 10), '#4a4038', { at: [0, y - 0.1, z], scale: [0.078, 0.03, 0.078], finish: 'metal' });
    for (const d of [-0.075, 0, 0.075]) chest.add(ring(0.08, 0.0085), BRASS, { at: [0, y + d, z], rot: [Math.PI / 2, 0, 0], finish: 'metal' });
    for (const q of [1, -1]) { pipe([[q * 0.06, y - 0.09, z + 0.03], [q * 0.125, y - 0.08, z + 0.02], [q * 0.13, y + 0.05, z + 0.02], [q * 0.12, y + 0.21 + (q > 0 ? 0.05 : 0), z + 0.03]], 0.021); const top = y + 0.215 + (q > 0 ? 0.05 : 0); chest.add(ring(0.024, 0.008), BRASS, { at: [q * 0.12, top, z + 0.03], rot: [Math.PI / 2, 0, 0], finish: 'metal' }).add(ball(10, 6), '#140e0a', { at: [q * 0.12, top, z + 0.03], scale: [0.02, 0.004, 0.02] }); }
    const [gx, gy, gz] = Clay.onto(skin, [-sw * 0.42, sh - 0.07, -0.7], [0, 0, 1], 0.046);
    chest.add(rod(0.037, 0.04, 0.03, 20), BRASS, { at: [gx, gy, gz + 0.006], rot: [Math.PI / 2, 0, 0], finish: 'metal' }).add(rod(0.03, 0.03, 0.006, 20), '#f4ead2', { at: [gx, gy, gz - 0.01], rot: [Math.PI / 2, 0, 0] }).add(box(), '#b02c1c', { at: [gx + 0.007, gy + 0.008, gz - 0.015], rot: [0, 0, -0.75], scale: [0.004, 0.026, 0.003] });
    for (let i = 0; i < 7; i++) { const a = -2 + i * 0.67; chest.add(box(), '#2a1c14', { at: [gx + Math.sin(a) * 0.024, gy + Math.cos(a) * 0.024, gz - 0.0135], rot: [0, 0, -a], scale: [0.003, 0.007, 0.002] }); }
  }
  if (p.feet === 'claw') for (const [dx, dz] of [[-0.055, -0.205], [0.006, -0.242], [0.066, -0.195]]) foot.add(limb([[x + dx, 0.038, dz], [x + dx * 1.05, 0.034, dz - 0.03], [x + dx * 1.08, 0.012, dz - 0.056]], [0.018, 0.014, 0.003], 8), name === 'raven' ? '#2a2628' : BONE, { finish: 'gloss' });
  const lids = closedLids(sight, p.head === 'skull' ? '#0c0806' : lidColor), rigid = { head, chest, hips: hipKit, ...(arm ? { armR: arm } : {}), ...(p.feet === 'claw' ? { footR: foot } : {}) };
  return {
    species: p, size: 1.02, clay, geometry: dressedOf(name, wear, clay, skins), grain: p.grain, rigid, lids, hatRigid, back: p.shell ? 0.12 : 0, head: { at: [0, middle, 0], h }, hips: [0, hips, 0], girth: mix(1, t, 0.7),
    fit: { eyes: { ...sight, y: sight.y - neck, z: sight.z + 0.01 }, hat, neck: { y: sh + 0.045, r: 0.13 * mix(1, t, 0.6), front: -0.14 * mix(1, t, 0.6) } },
  };
}
