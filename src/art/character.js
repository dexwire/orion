// Puts a character together from how it is meant to look: the body of any creature in any colour, parts of others, clothes, size, weapon and wings.
import * as THREE from 'three';
import { loadBodies } from './bodies.js';
import { CHOICES, SPECIES, addHead, critter, partsNeeded, pieceFor } from './creatures.js';
import { OUTFITS, clothOf } from './clothes.js';
import { armOf } from './arms.js';
import { modelOf } from './heroes.js';
import { Kit, ball, limb, plume, ring } from './kit.js';
import { ACT_POSES, ARM_POSES, POSES } from './poses.js';
import { ELEMENTS } from '../rules/moves.js';
import { createRig } from './rig.js';
import { growthOf } from '../rules/hero.js';
import { rockBody } from './rockbody.js';
import { GRAIN } from './sculpt.js';
import { WRIST } from './gear.js';

/** The golem is built of stones, so it keeps the body and the head it has. */
const GOLEM = { id: 'golem', name: 'Golem', tones: ['#7f6e60', '#5a6a7a', '#a8644a', '#6a7a5a', '#8a8494'], own: ['ears', 'hair', 'beard'], usual: { horns: 'none', ears: 'none', tail: 'none', hair: 'none', beard: 'none' } };
const ORDER = 'human elf dwarf gnome goblin gremlin orc troll kobold dragonkin lizard frog cat wolf fox rabbit mouse bear bull elephant goat owl raven deer croc tortle treefolk mushroom slime golem gargoyle warforged scarecrow mummy skeleton genie'.split(' ');
const EVERY = [...Object.entries(SPECIES).map(([id, s]) => ({ id, name: s.name, tones: s.tones, own: s.cap ? ['hair'] : [], cap: s.cap, tuft: s.tuft, grain: s.grain, usual: { horns: s.horns ?? 'none', ears: s.ears ?? 'none', tail: s.tail ?? 'none', hair: s.cap ? 'none' : s.hair ?? 'none', beard: s.beard ?? 'none' } })), GOLEM];
/** Every creature one can be: { id, name, tones, own }. own: the parts that cannot be changed on it. Devilkin can no longer be chosen, but whoever is one stays one. */
export const CREATURES = ORDER.map((id) => EVERY.find((c) => c.id === id));
export const creatureById = (id) => EVERY.find((c) => c.id === id) ?? CREATURES[0];
/** How large foes and townsfolk are. Heroes grow with their health instead, see growthOf. */
export const SIZES = [0.68, 0.84, 1, 1.18, 1.38];
/** The first is what suits the creature. */
export const WINGS = ['usual', 'feather', 'bat', 'fur', 'fairy', 'leaf', 'brass'];
export const PARTS = CHOICES;
export const COLORS = ['#c8402c', '#e07a2c', '#e8b83c', '#8aa83c', '#3f8a4a', '#2f8a8a', '#3f7fc4', '#4a55b0', '#7a4ab0', '#b84a8a', '#e88aa8', '#6a4630', '#d8c8a4', '#f0ece4', '#8a8f98', '#33313a'];
export const EYES = ['#5a7a4a', '#4a9ac4', '#6a4a2a', '#ffc23c', '#e0582c', '#b04ad0', '#3fc8a0', '#d8d8e8'];

/** Feathers for birds and for people, fur for the furry, leaves for what grows, brass for what was built, and bare skin for the rest. */
export const usualWings = (kind) => (['owl', 'raven', 'human', 'elf', 'dwarf', 'gnome', 'genie', 'scarecrow'].includes(kind) ? 'feather' : ['treefolk', 'mushroom'].includes(kind) ? 'leaf' : kind === 'warforged' ? 'brass' : SPECIES[kind]?.grain === 'hair' ? 'fur' : 'bat');

const wingsOf = (look) => (look.wings === 'usual' ? usualWings(look.kind) : look.wings);

/** A look for a creature, with anything missing filled in as is usual for it. */
export function wholeLook(look = {}) {
  const c = creatureById(look.kind), usual = c.usual, out = { kind: c.id, skin: look.skin ?? c.tones[0], cloth: look.cloth ?? '#3f7fc4', hairColor: look.hairColor ?? (c.cap ? '#c8402c' : c.tuft ?? '#5a3a26'), eye: look.eye ?? null, hornColor: look.hornColor ?? '#5a4a42', size: SIZES[look.size] ? look.size : 2, ...(look.health ? { health: look.health, bulk: look.bulk } : {}), weapon: ARM_POSES[look.weapon] ? look.weapon : 0, stage: look.stage ?? null, gem: look.gem ?? null, wings: WINGS.includes(look.wings) ? look.wings : null, wingColor: look.wingColor ?? null, outfit: OUTFITS[look.outfit] ? look.outfit : null, hat: look.hat ?? null, face: look.face ?? null, neck: look.neck ?? null };
  for (const part of Object.keys(PARTS)) out[part] = PARTS[part].includes(look[part]) && !(c.own.includes(part)) ? look[part] : usual[part];
  return out;
}
/** The same for townsfolk and foes, who never have a mohawk or a topknot, not even where it is usual for their kind. */
export const plainLook = (look) => { const out = wholeLook(look); return /mohawk|topknot|spik/.test(out.hair) || (out.hair === 'crest' && creatureById(out.kind).usual.hair !== 'crest') ? { ...out, hair: 'short' } : out; };
/** Loads what is needed to make a character. */
export const loadLook = (look) => { const whole = wholeLook(look), wear = whole.outfit && clothOf(whole.outfit); return loadBodies([...partsNeeded(whole), ...(wear && wear !== 'sack' && whole.kind === 'golem' ? [`Rock ${wear}`] : [])]); };

// ---------------------------------------------------------------- Colour

const light = (r, g, b) => r * 0.3 + g * 0.6 + b * 0.1, hsl = { h: 0, s: 0, l: 0 }, tint = new THREE.Color();
const degrees = (h) => h * 360;

/** A copy of a kit with some of its colours changed. Light and dark places stay lighter and darker. */
function dyeKit(kit, color, which = () => true) {
  const want = new THREE.Color(color), out = new Kit(), picked = [];
  let sum = 0;
  for (const [finish, data] of kit.parts) {
    const colors = data.colors.slice();
    out.parts.set(finish, { ...data, colors });
    for (let i = 0; i < colors.length; i += 3) {
      tint.setRGB(colors[i], colors[i + 1], colors[i + 2]).getHSL(hsl);
      if (!which(hsl, finish)) continue;
      const l = light(tint.r, tint.g, tint.b);
      picked.push([colors, i, l]); sum += l;
    }
  }
  for (const [colors, i, l] of picked) { const k = 0.35 + 0.65 * Math.min(2, (l * picked.length) / sum); colors[i] = Math.min(1, want.r * k); colors[i + 1] = Math.min(1, want.g * k); colors[i + 2] = Math.min(1, want.b * k); }
  return out;
}

/** Colours parts of a sculpted body anew: { grain: colour }. */
function dye(geometry, dyes, keeps) {
  const g = new THREE.BufferGeometry();
  for (const [name, a] of Object.entries(geometry.attributes)) g.setAttribute(name, a); // shared
  g.setIndex(geometry.index);
  const from = geometry.attributes.color.array, grain = geometry.attributes.grain.array, at = geometry.attributes.position, colors = from.slice(), l = (i) => light(from[i * 3], from[i * 3 + 1], from[i * 3 + 2]);
  for (const [name, color] of Object.entries(dyes)) {
    if (!color) continue;
    const kind = GRAIN[name], want = new THREE.Color(color), skip = (i) => grain[i] !== kind || keeps?.(name, at.getX(i), at.getY(i), at.getZ(i), i, from);
    let sum = 0, n = 0;
    for (let i = 0; i < grain.length; i++) if (!skip(i)) { sum += l(i); n++; }
    for (let i = 0; i < grain.length; i++) {
      if (skip(i)) continue;
      const v = (l(i) * n) / sum;
      if (v > 3.2) continue; // linen and pale bellies stay as they are
      const k = 0.35 + 0.65 * Math.min(2, v);
      colors[i * 3] = Math.min(1, want.r * k); colors[i * 3 + 1] = Math.min(1, want.g * k); colors[i * 3 + 2] = Math.min(1, want.b * k);
    }
  }
  g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return g;
}

const STONES = ['head', 'chest', 'hips', 'armR', 'foreR', 'handR', 'legR', 'footR'];
/** The golem in the chosen colours. */
function golem(look) {
  const body = rockBody(look.outfit === 'sack' ? null : look.outfit), { clay, fit } = body, own = look.skin !== GOLEM.tones[0], paint = (g) => g && dye(g, { cloth: look.cloth }), stone = ({ h }, finish) => finish === 'stone' && degrees(h) < 50;
  if (!clay.bones.tail1) [[0, -0.02, 0.13], [0, -0.07, 0.33], [0, -0.1, 0.55], [0, -0.05, 0.77]].forEach(([x, y, z], i) => { const h = clay.bones.hips.at; clay.bones[`tail${i + 1}`] = { at: [x, h[1] + y, z], parent: i ? `tail${i}` : 'hips' }; clay.names.push(`tail${i + 1}`); });
  return {
    ...body, geometry: paint(body.geometry),
    rigid: { ...body.rigid, ...(own ? Object.fromEntries(STONES.map((k) => [k, dyeKit(body.rigid[k], look.skin, stone)])) : {}) },
    lids: own ? dyeKit(body.lids, look.skin, ({ l }) => l > 0.03) : body.lids,
    head: { at: [0, clay.bones.head.at[1] + fit.hat.y - 0.12 * (fit.hat.size / 0.2), fit.hat.z - 0.02], h: fit.hat.size / 0.2 }, hips: clay.bones.hips.at, girth: 1.35, wing: undefined, map: undefined, bomb: undefined,
  };
}

// ---------------------------------------------------------------- Poses

/** Heights and lengths that matter for a pose. */
function measure({ clay: { bones } }) {
  const far = (a, b) => Math.hypot(...bones[a].at.map((v, i) => v - bones[b].at[i]));
  return { shoulder: bones.armR.at[1], arm: far('armR', 'foreR') + far('foreR', 'handR'), leg: bones.legR.at[1] - bones.footR.at[1] };
}
/** A pose of one body for another: hands as far from the shoulders, and feet as far apart, for the length of its arms and legs. */
function fitted(pose, from, to, twoHands) {
  const arm = to.arm / from.arm, leg = to.leg / from.leg, out = { ...pose };
  for (const k of ['x', 'z', 'lx', 'lz']) out[k] *= arm;
  for (const k of ['y', 'ly']) out[k] = to.shoulder + (pose[k] - from.shoulder) * arm;
  for (const k of ['dip', 'sx', 'sz', 'rx', 'ry', 'rz', 'fx', 'fy', 'fz']) if (out[k] !== undefined) out[k] *= leg;
  for (const k of ['rx', 'fx']) if (out[k] !== undefined) out[k] *= 0.5; // feet under the hips, also when ready to fight
  if (!twoHands) out.two = 0;
  return out;
}
const ALL = { ...ACT_POSES, fly: POSES[1].fly };
function posesFor(body, weapon) {
  const to = measure(body), poses = {};
  const take = (hero, names, set = POSES[hero]) => {
    const from = measure(modelOf(hero)), fit = (pose) => fitted(pose, from, to, ![2, 3].includes(weapon));
    for (const name of names) { const pose = set[name]; poses[name] = name === 'swings' ? pose.map((s) => ({ ...s, windup: fit(s.windup), middle: fit(s.middle), end: fit(s.end) })) : fit(pose); }
  };
  const [whose, own] = ARM_POSES[weapon]; take(whose, ['idle', 'ready', 'run', 'air', 'swings'], own);
  take(0, ['dash', 'spin']); take(1, ['fly', 'slam0', 'slam1'], ALL); take(2, ['toss0', 'toss1'], ALL); take(3, ['block']); take(0, Object.keys(ACT_POSES).filter((n) => !/^(slam|toss)/.test(n)), ALL);
  return poses;
}

// ---------------------------------------------------------------- Wings

function sheet(points) {
  const s = new THREE.Shape();
  points.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
  return new THREE.ShapeGeometry(s);
}
/** The same with a back to it, for finishes that only show their front. */
function twoSided(points) {
  const g = sheet(points), n = g.attributes.position.count, both = new THREE.BufferGeometry();
  for (const [name, size] of [['position', 3], ['normal', 3], ['uv', 2]]) { const a = [...g.attributes[name].array]; both.setAttribute(name, new THREE.Float32BufferAttribute([...a, ...a.map((v, i) => (name === 'normal' ? -v : name === 'position' && i % 3 === 2 ? v - 0.003 : v))], size)); }
  const at = [...g.index.array]; both.setIndex([...at, ...at.map((_, i) => n + at[i - (i % 3) + 2 - (i % 3)])]);
  return both;
}
const WING = {
  feather(color) { const owl = modelOf(1); return [owl.wing, owl.wingTip].map((k) => (color ? dyeKit(k, color) : k)); },
  bat(color = '#6a2f3a') {
    const dark = `#${new THREE.Color(color).multiplyScalar(0.45).getHexString()}`, wing = new Kit(), tip = new Kit(), [wx, wy] = WRIST;
    wing.add(limb([[0, 0, 0], [0.16, 0.09, 0], [wx, wy, 0]], [0.045, 0.036, 0.03], 9), dark).add(limb([[0.02, -0.02, 0], [0.05, -0.28, 0.01], [0.08, -0.46, 0.02]], [0.02, 0.013, 0.004], 7), dark).add(limb([[wx, wy, 0], [0.33, -0.2, 0.01], [0.3, -0.52, 0.02]], [0.022, 0.014, 0.004], 7), dark);
    wing.add(sheet([[0, 0], [0.16, 0.09], [wx, wy], [0.33, -0.2], [0.3, -0.5], [0.23, -0.4], [0.16, -0.38], [0.08, -0.45], [0.05, -0.28]]), color, { at: [0, 0, 0.004], finish: 'cloth', top: dark });
    tip.add(limb([[0, 0, 0], [0.2, 0.08, 0], [0.5, 0.0, 0.01]], [0.028, 0.02, 0.003], 8), dark).add(limb([[0, 0, 0], [0.17, -0.22, 0.01], [0.3, -0.46, 0.02]], [0.02, 0.013, 0.003], 7), dark).add(limb([[-0.01, 0.02, 0], [0.0, 0.1, -0.01]], [0.02, 0.003], 7), BONE_TIP);
    tip.add(sheet([[0, 0], [0.2, 0.08], [0.5, 0], [0.4, -0.16], [0.36, -0.3], [0.3, -0.45], [0.18, -0.42], [0.08, -0.48], [-0.02, -0.62], [0.01, -0.3]]), color, { at: [0, 0, 0.012], finish: 'cloth', top: dark });
    return [wing, tip];
  },
  /** Like a bat's, but thick with fur, which hangs over the edges in tufts. */
  fur(color = '#8a5f3e') {
    const c = new THREE.Color(color), dark = `#${c.clone().multiplyScalar(0.55).getHexString()}`, pale = `#${c.clone().lerp(new THREE.Color('#fff2dc'), 0.4).getHexString()}`, wing = new Kit(), tip = new Kit(), [wx, wy] = WRIST;
    const tuft = (kit, x, y, long, turn, q, r = 0.05) => kit.add(limb([[0, 0.02, 0], [0.004, -long * 0.45, 0.004], [0.012, -long, 0]], [r * 0.7, r, 0.004], 8), q, { at: [x, y, 0], rot: [0, 0, turn], scale: [1, 1, 0.42], finish: 'hair' });
    const arm = (kit, points, radii) => kit.add(limb(points, radii, 10), color, { finish: 'hair' });
    arm(wing, [[-0.01, 0, 0], [0.16, 0.09, 0], [wx, wy, 0]], [0.055, 0.05, 0.045]); arm(tip, [[-0.01, 0, 0], [0.2, 0.07, 0], [0.48, -0.02, 0.01]], [0.045, 0.036, 0.006]);
    for (let i = 0; i < 7; i++) { const t = i / 6, x = 0.01 + t * 0.3, y = 0.03 + Math.sin(t * 2) * 0.07; tuft(wing, x, y - 0.17, 0.3 + (i % 2) * 0.05, t * 0.12, i % 2 ? dark : color, 0.05); tuft(wing, x + 0.01, y, 0.26, t * 0.16, i % 2 ? color : pale, 0.046); }
    for (let i = 0; i < 7; i++) { const t = i / 6, a = 0.08 + t * 1.15, x = 0.0 + t * 0.36, y = 0.02 + Math.sin(t * 2.6) * 0.045; tuft(tip, x + Math.sin(a) * 0.15, y - Math.cos(a) * 0.15, 0.34 - t * 0.12, a, i % 2 ? dark : color, 0.05 - t * 0.014); tuft(tip, x, y, 0.27 - t * 0.07, a, i % 2 ? color : pale, 0.046 - t * 0.012); }
    return [wing, tip];
  },
  /** Blades of beaten brass on rods, with a cog at each joint. */
  brass(color = '#c8883c') {
    const wing = new Kit(), tip = new Kit(), dark = `#${new THREE.Color(color).multiplyScalar(0.5).getHexString()}`, pale = `#${new THREE.Color(color).lerp(new THREE.Color('#fff0c8'), 0.45).getHexString()}`, metal = { finish: 'metal' }, blade = twoSided([[-0.032, 0], [0.032, 0], [0.036, -0.34], [0.0, -0.43], [-0.032, -0.36]]);
    const cog = (kit, x, y, r) => { kit.add(ring(r, r * 0.3), pale, { at: [x, y, 0], ...metal }).add(ball(12, 8), dark, { at: [x, y, 0], scale: [r * 0.6, r * 0.6, r * 0.5], ...metal }); for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; kit.add(ball(6, 4), pale, { at: [x + Math.cos(a) * r * 1.35, y + Math.sin(a) * r * 1.35, 0], scale: r * 0.24, ...metal }); } };
    wing.add(limb([[0, 0, 0], [0.16, 0.09, 0], [WRIST[0], WRIST[1], 0]], [0.026, 0.022, 0.02], 10), dark, metal); tip.add(limb([[0, 0, 0], [0.18, 0.06, 0], [0.4, 0.0, 0]], [0.019, 0.015, 0.006], 10), dark, metal); cog(wing, 0.02, 0.01, 0.04); cog(wing, 0.17, 0.095, 0.03); cog(tip, 0, 0, 0.038);
    const put = (kit, x, y, turn, long, i) => { kit.add(blade, i % 2 ? color : pale, { at: [x, y, 0], rot: [0, 0.3, turn], order: 'ZYX', scale: [1, long, 1], top: dark, ...metal }); for (const q of [0.05, 0.12]) kit.add(ball(6, 4), '#fff0c8', { at: [x + Math.sin(turn) * q * long, y - Math.cos(turn) * q * long, 0.012], scale: 0.006, ...metal }); };
    for (let i = 0; i < 6; i++) { const t = i / 5; put(wing, 0.02 + t * 0.29, 0.03 + Math.sin(t * 2) * 0.07, t * 0.15, 1 + t * 0.2, i); }
    for (let i = 0; i < 7; i++) { const t = i / 6; put(tip, 0.02 + t * 0.35, 0.02 + Math.sin(t * 2.6) * 0.03, 0.15 + t * 1.15, 1.3 - t * 0.4, i); }
    return [wing, tip];
  },
  fairy(color = '#8ae0e8') {
    const pale = `#${new THREE.Color(color).lerp(new THREE.Color('#fff'), 0.6).getHexString()}`, wing = new Kit(), tip = new Kit();
    const lobe = (kit, at, turn, long, wide) => {
      const pts = [], n = 18; for (let i = 0; i <= n; i++) { const t = i / n; pts.push([t * long, wide * Math.sin(Math.PI * t ** 0.75) * (0.4 + 0.6 * t)]); } for (let i = n - 1; i > 0; i--) { const t = i / n; pts.push([t * long, -wide * 0.6 * Math.sin(Math.PI * t ** 0.75) * (0.4 + 0.6 * t)]); }
      kit.add(twoSided(pts), color, { at, rot: [0, 0, turn], finish: 'crystal', top: pale });
      for (const [k, b] of [[0.55, 0.5], [0, 0], [-0.35, -0.4]]) kit.add(limb([[0, 0, 0.004], [long * 0.5, wide * k * 0.8, 0.006], [long * 0.94, wide * b * 0.7, 0.004]], [0.009, 0.006, 0.002], 5), pale, { at, rot: [0, 0, turn], finish: 'glow' });
    };
    lobe(wing, [0, 0, 0], 0.42, 0.86, 0.2); lobe(wing, [0, -0.02, 0.012], -0.62, 0.56, 0.17);
    tip.add(ring(0.012, 0.003), pale, { finish: 'glow' });
    return [wing, tip];
  },
  leaf(color = '#7aa83c') {
    const leafy = plume(0.05), wing = new Kit(), tip = new Kit(), dark = `#${new THREE.Color(color).multiplyScalar(0.5).getHexString()}`, autumn = `#${new THREE.Color(color).lerp(new THREE.Color('#e0a03c'), 0.55).getHexString()}`;
    wing.add(limb([[0, 0, 0], [0.17, 0.08, 0], [WRIST[0], WRIST[1], 0]], [0.03, 0.026, 0.02], 8), '#6a4a30'); tip.add(limb([[0, 0, 0], [0.14, 0.02, 0], [0.32, -0.04, 0]], [0.022, 0.016, 0.004], 8), '#6a4a30');
    for (let i = 0; i < 6; i++) { const t = i / 5; wing.add(leafy, i % 2 ? color : dark, { at: [0.03 + t * 0.28, 0.04 + Math.sin(t * 2) * 0.07, 0], rot: [0, 0.3, t * 0.5 - 0.1], order: 'ZYX', scale: [0.2, 0.5 + t * 0.1, 0.06], finish: 'cloth', skin: 'vane', top: autumn }); }
    for (let i = 0; i < 6; i++) { const t = i / 5; tip.add(leafy, i % 2 ? color : dark, { at: [0.02 + t * 0.3, 0.01 - t * 0.04, 0], rot: [0, 0.3, 0.35 + t * 1.15], order: 'ZYX', scale: [0.2, 0.62 - t * 0.12, 0.06], finish: 'cloth', skin: 'vane', top: autumn }); }
    return [wing, tip];
  },
};
const BONE_TIP = '#efe3c8';

// ---------------------------------------------------------------- All together

/** Makes a character. Load its parts with loadLook first. Returns what createRig in rig.js does, and tall: its height in metres. */
export function createCharacter(some) {
  const look = wholeLook(some), special = SPECIES[look.kind], body = special ? critter(look.kind, look) : golem(look), arm = armOf(look.weapon, look.stage, ELEMENTS[look.gem]?.[0], look.cloth), { clay } = body, extras = [];
  let { geometry, rigid } = body;
  if (special) {
    const usual = body.species.tones[0];
    geometry = dye(geometry, { ...(look.skin !== usual ? { [body.grain]: look.skin } : {}), cloth: look.cloth });
  } else {
    const head = new Kit().include(rigid.head);
    if (look.horns !== 'none') addHead(head, 'horns', look.horns, { ...body.head, color: look.hornColor });
    rigid = { ...rigid, head };
  }
  if (look.tail !== 'none') extras.push(pieceFor('tails', look.tail, clay, body.hips, body.girth ** 0.5, look.skin));
  if (look.hair !== 'none') extras.push(pieceFor('hair', look.hair, clay, body.head.at, body.head.h, look.hair === 'crest' ? look.skin : look.hairColor));
  if (look.beard !== 'none') extras.push(pieceFor('beard', look.beard, clay, body.head.at, body.head.h, look.hairColor));
  if (arm.hands) { const [x, y, z] = clay.bones.handR.at, [ex, ey] = clay.bones.foreR.at, s = body.girth ** 0.5; rigid = { ...rigid, handR: new Kit().include(rigid.handR ?? new Kit()).include(arm.hands, { at: [x, y, z], rot: [0, 0, Math.atan2(x - ex, ey - y)], scale: s }) }; }
  for (const g of extras) if (g) g.userData.own = true;
  const to = measure(body), from = measure(modelOf(ARM_POSES[look.weapon][0])), k = (to.shoulder / from.shoulder) ** 0.75, scale = look.health ? growthOf(look.health, look.bulk) : SIZES[look.size];
  let wings = {};
  if (look.wings) {
    const [wing, wingTip] = WING[wingsOf(look)](look.wingColor ?? (['bat', 'fur'].includes(wingsOf(look)) || look.kind === 'raven' || (look.kind === 'owl' && look.skin !== SPECIES.owl.tones[0]) ? look.skin : undefined)), c = clay.bones.chest.at, w = (to.shoulder / 1.2) ** 0.6;
    wings = { wing, wingTip, wingDrop: wingsOf(look) === 'fairy' ? 0.75 : 0, // gauzy ones hang down below the hair
       wingAt: [0.1, mix(c[1], to.shoulder, 0.85), c[2] + 0.145 * body.girth + (body.back ?? 0)], wingScale: w };
  }
  const rig = createRig(Math.max(0, ORDER.indexOf(look.kind)), look.cloth, {
    size: body.size * scale, clay, geometry, extras: extras.filter(Boolean), hatGeometry: body.hatGeometry, hatRigid: body.hatRigid, rigid, lids: body.lids, fit: body.fit, ...wings,
    weapon: arm.kit, weaponScale: k, ends: arm.ends.map((v) => v * k), edge: arm.edge, fork: arm.fork && { ...arm.fork, x: (arm.fork.x ?? 0) * k, y: (arm.fork.y ?? 0) * k, z: arm.fork.z * k }, chain: arm.chain, second: (arm.second ?? 0.17 / k) * k, thrown: arm.thrown,
    glow: arm.glow, dome: '#7ad8ff', domeSize: 1,
    poses: posesFor(body, look.weapon),
  });
  rig.wear({ hat: look.hat, face: look.face, neck: look.neck });
  const tall = (clay.bones.head.at[1] + body.fit.hat.y + 0.08) * body.size * scale;
  return Object.assign(rig, { tall, look, scale });
}
const mix = (a, b, t) => a + (b - a) * t;
