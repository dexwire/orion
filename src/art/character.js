// Puts a character together from how it is meant to look: the body of any creature in any colour, parts of others, clothes, size, weapon and wings.
import * as THREE from 'three';
import { loadBodies } from './bodies.js';
import { CHOICES, SPECIES, addHead, critter, partsNeeded, pieceFor } from './creatures.js';
import { OUTFITS, clothOf } from './clothes.js';
import { armOf } from './arms.js';
import { modelOf } from './heroes.js';
import { Kit, limb, plume, ring } from './kit.js';
import { ARM_POSES, POSES } from './poses.js';
import { ELEMENTS } from '../rules/moves.js';
import { createRig } from './rig.js';
import { rockBody } from './rockbody.js';
import { GRAIN } from './sculpt.js';
import { WRIST } from './gear.js';

/** The five creatures of Perimeter, by the number of their body. They keep the head they have. */
const FIRST = {
  kobold: { hero: 0, name: 'Kobold', tones: ['#c04a2c', '#3f8a5a', '#4a6ab0', '#c89a34', '#6a4a7a'], own: ['horns', 'ears', 'tail', 'hair', 'beard'], names: ['Blinx'] },
  owl: { hero: 1, name: 'Owl', tones: ['#8a5f3e', '#e6e2da', '#5a6478', '#b8763c', '#4a3a3a'], own: ['ears', 'hair', 'beard'], tail: 'feathers', names: ['Sledge'] },
  goblin: { hero: 2, name: 'Goblin', tones: ['#a9cf8c', '#7fae70', '#d8b85a', '#8ab8b0', '#b88a8a'], own: ['ears', 'hair'], names: ['Gimpers'] },
  gnome: { hero: 3, name: 'Gnome', tones: ['#e8b48e', '#c4855a', '#8d5a3a', '#b8c0d8', '#d89a9a'], own: ['ears', 'hair', 'beard'], names: ['Muddletop', 'Muddletop hat'] },
  golem: { hero: 4, name: 'Golem', tones: ['#7f6e60', '#5a6a7a', '#a8644a', '#6a7a5a', '#8a8494'], own: ['ears', 'hair', 'beard'], names: [] },
};
const ORDER = 'human elf dwarf gnome goblin orc troll devilkin kobold dragonkin lizard frog cat wolf fox rabbit mouse bear bull goat owl raven mushroom golem'.split(' ');
/** Every creature one can be: { id, name, tones, own }. own: the parts that cannot be changed on it. */
export const CREATURES = [...Object.entries(SPECIES).map(([id, s]) => ({ id, name: s.name, tones: s.tones, own: s.cap ? ['hair'] : [], cap: s.cap, usual: { horns: s.horns ?? 'none', ears: s.ears ?? 'none', tail: s.tail ?? 'none', hair: s.cap ? 'none' : s.hair ?? 'none', beard: s.beard ?? 'none' } })), ...Object.entries(FIRST).map(([id, s]) => ({ id, name: s.name, tones: s.tones, own: s.own, usual: { horns: 'none', ears: 'none', tail: s.tail ?? 'none', hair: 'none', beard: 'none' } }))]
  .sort((a, b) => ORDER.indexOf(a.id) - ORDER.indexOf(b.id));
export const creatureById = (id) => CREATURES.find((c) => c.id === id) ?? CREATURES[0];
export const SIZES = [0.68, 0.84, 1, 1.18, 1.38];
export const SIZE_NAMES = ['Tiny', 'Small', 'Usual', 'Large', 'Huge'];
/** The first is what suits the creature. */
export const WINGS = ['usual', 'feather', 'bat', 'fairy', 'leaf'];
export const PARTS = CHOICES;
export const COLORS = ['#c8402c', '#e07a2c', '#e8b83c', '#8aa83c', '#3f8a4a', '#2f8a8a', '#3f7fc4', '#4a55b0', '#7a4ab0', '#b84a8a', '#e88aa8', '#6a4630', '#d8c8a4', '#f0ece4', '#8a8f98', '#33313a'];
export const EYES = ['#5a7a4a', '#4a9ac4', '#6a4a2a', '#ffc23c', '#e0582c', '#b04ad0', '#3fc8a0', '#d8d8e8'];

const usualWings = (kind) => (['dragonkin', 'lizard', 'kobold', 'troll', 'devilkin', 'golem'].includes(kind) ? 'bat' : ['mushroom', 'frog'].includes(kind) ? 'leaf' : 'feather');

/** A look for a creature, with anything missing filled in as is usual for it. */
export function wholeLook(look = {}) {
  const c = creatureById(look.kind), usual = c.usual, out = { kind: c.id, skin: look.skin ?? c.tones[0], cloth: look.cloth ?? '#3f7fc4', hairColor: look.hairColor ?? (c.cap ? '#c8402c' : '#5a3a26'), eye: look.eye ?? null, hornColor: look.hornColor ?? '#5a4a42', size: SIZES[look.size] ? look.size : 2, weapon: ARM_POSES[look.weapon] ? look.weapon : 0, stage: look.stage ?? null, gem: look.gem ?? null, wings: WINGS.includes(look.wings) ? look.wings : null, wingColor: look.wingColor ?? null, outfit: OUTFITS[look.outfit] ? look.outfit : null, hat: look.hat ?? null, face: look.face ?? null, neck: look.neck ?? null };
  for (const part of Object.keys(PARTS)) out[part] = PARTS[part].includes(look[part]) && !(c.own.includes(part)) ? look[part] : usual[part];
  return out;
}
/** The same for townsfolk and foes, who never have a mohawk or a topknot, not even where it is usual for their kind. */
export const plainLook = (look) => { const out = wholeLook(look); return /mohawk|topknot|spik/.test(out.hair) || (out.hair === 'crest' && creatureById(out.kind).usual.hair !== 'crest') ? { ...out, hair: 'short' } : out; };
/** Loads what is needed to make a character. */
export const loadLook = (look) => { const whole = wholeLook(look); const { names, hero } = FIRST[whole.kind] ?? {}, wear = whole.outfit && clothOf(whole.outfit);
  return loadBodies([...partsNeeded(whole), ...(wear && hero === 4 ? [`Rock ${wear}`] : wear && names ? [...names, `${names[0]} bare`, `${names[0]} bare ${wear}`] : names ?? [])]); };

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

const HERO_DYES = [
  { grain: 'scales', kits: ['head', 'tail1', 'tail2', 'tail3'], which: ({ h, s }) => degrees(h) < 24 && s > 0.55 },
  { grain: 'hair', keeps: (x, y, z) => y > 1.42 && z < -0.17, kits: ['head', 'chest', 'hips', 'legR', 'armR'], which: (_, finish) => finish === 'cloth' || finish === 'matte' },
  { grain: 'skin', kits: ['head'], which: ({ h }) => degrees(h) > 75 && degrees(h) < 140 },
  { grain: 'skin', kits: [], which: () => false },
  { grain: null, kits: ['head', 'chest', 'hips', 'armR', 'foreR', 'handR', 'legR', 'footR'], which: ({ h }, finish) => finish === 'stone' && degrees(h) < 50 },
];

/** One of the first five in the chosen colours. */
function firstBody(kind, look) {
  const { hero, tones } = FIRST[kind], body = hero === 4 ? rockBody(look.outfit) : modelOf(hero, look.outfit), { grain, kits, which, keeps } = HERO_DYES[hero], { clay, fit } = body;
  if (!clay.bones.tail1) [[0, -0.02, 0.13], [0, -0.07, 0.33], [0, -0.1, 0.55], [0, -0.05, 0.77]].forEach(([x, y, z], i) => { const h = clay.bones.hips.at; clay.bones[`tail${i + 1}`] = { at: [x, h[1] + y, z], parent: i ? `tail${i}` : 'hips' }; clay.names.push(`tail${i + 1}`); });
  const own = look.skin !== tones[0], paint = (g) => g && dye(g, { ...(own && grain ? { [grain]: look.skin } : {}), cloth: look.cloth }, keeps && ((name, x, y, z) => name === grain && keeps(x, y, z)));
  return {
    ...body, geometry: paint(body.geometry), hatGeometry: paint(body.hatGeometry),
    rigid: { ...body.rigid, ...(own ? Object.fromEntries(kits.map((k) => [k, dyeKit(body.rigid[k], look.skin, which)])) : {}) },
    lids: own && hero !== 3 ? dyeKit(body.lids, look.skin, ({ l }) => l > 0.03) : body.lids,
    head: { at: [0, clay.bones.head.at[1] + fit.hat.y - 0.12 * (fit.hat.size / 0.2), fit.hat.z - 0.02], h: fit.hat.size / 0.2 }, hips: clay.bones.hips.at, girth: hero === 4 ? 1.35 : 1.05, wing: undefined, map: undefined, bomb: undefined,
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
  if (!twoHands) out.two = 0;
  return out;
}
function posesFor(body, weapon) {
  const to = measure(body), poses = {};
  const take = (hero, names, set = POSES[hero]) => {
    const from = measure(modelOf(hero)), fit = (pose) => fitted(pose, from, to, ![2, 3].includes(weapon));
    for (const name of names) { const pose = set[name]; poses[name] = name === 'swings' ? pose.map((s) => ({ ...s, windup: fit(s.windup), middle: fit(s.middle), end: fit(s.end) })) : fit(pose); }
  };
  const [whose, own] = ARM_POSES[weapon]; take(whose, ['idle', 'ready', 'run', 'air', 'swings'], own);
  take(0, ['dash', 'spin']); take(1, ['fly', 'call', 'storm']); take(2, ['windThrow', 'throw']); take(3, ['block']);
  return poses;
}

// ---------------------------------------------------------------- Wings

function sheet(points) {
  const s = new THREE.Shape();
  points.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
  return new THREE.ShapeGeometry(s);
}
const WING = {
  feather(color) { const owl = modelOf(1); return [owl.wing, owl.wingTip].map((k) => (color ? dyeKit(k, color) : k)); },
  bat(color = '#6a2f3a') {
    const dark = `#${new THREE.Color(color).multiplyScalar(0.45).getHexString()}`, wing = new Kit(), tip = new Kit(), [wx, wy] = WRIST;
    wing.add(limb([[0, 0, 0], [0.16, 0.09, 0], [wx, wy, 0]], [0.045, 0.036, 0.03], 9), dark).add(limb([[0.02, -0.02, 0], [0.05, -0.28, 0.01], [0.08, -0.46, 0.02]], [0.02, 0.013, 0.004], 7), dark).add(limb([[wx, wy, 0], [0.33, -0.2, 0.01], [0.3, -0.52, 0.02]], [0.022, 0.014, 0.004], 7), dark);
    wing.add(sheet([[0, 0], [0.16, 0.09], [wx, wy], [0.33, -0.2], [0.3, -0.5], [0.23, -0.4], [0.16, -0.38], [0.08, -0.45], [0.05, -0.28]]), color, { at: [0, 0, 0.004], finish: 'cloth', top: dark });
    tip.add(limb([[0, 0, 0], [0.2, 0.08, 0], [0.5, 0.0, 0.01]], [0.028, 0.02, 0.003], 8), dark).add(limb([[0, 0, 0], [0.17, -0.22, 0.01], [0.3, -0.46, 0.02]], [0.02, 0.013, 0.003], 7), dark).add(limb([[-0.01, 0.02, 0], [0.0, 0.1, -0.01]], [0.02, 0.003], 7), BONE_TIP);
    tip.add(sheet([[0, 0], [0.2, 0.08], [0.5, 0], [0.4, -0.16], [0.36, -0.3], [0.3, -0.45], [0.18, -0.42], [0.08, -0.48], [-0.02, -0.62], [0.01, -0.3]]), color, { at: [0, 0, 0.004], finish: 'cloth', top: dark });
    return [wing, tip];
  },
  fairy(color = '#8ae0e8') {
    const pale = `#${new THREE.Color(color).lerp(new THREE.Color('#fff'), 0.6).getHexString()}`, wing = new Kit(), tip = new Kit();
    const lobe = (kit, at, turn, long, wide) => {
      const pts = [], n = 18; for (let i = 0; i <= n; i++) { const t = i / n; pts.push([t * long, wide * Math.sin(Math.PI * t ** 0.75) * (0.4 + 0.6 * t)]); } for (let i = n - 1; i > 0; i--) { const t = i / n; pts.push([t * long, -wide * 0.6 * Math.sin(Math.PI * t ** 0.75) * (0.4 + 0.6 * t)]); }
      kit.add(sheet(pts), color, { at, rot: [0, 0, turn], finish: 'crystal', top: pale });
      for (const [k, b] of [[0.55, 0.5], [0, 0], [-0.35, -0.4]]) kit.add(limb([[0, 0, 0.004], [long * 0.5, wide * k * 0.8, 0.006], [long * 0.94, wide * b * 0.7, 0.004]], [0.009, 0.006, 0.002], 5), pale, { at, rot: [0, 0, turn], finish: 'glow' });
    };
    lobe(wing, [0, 0, 0], 0.42, 0.86, 0.2); lobe(wing, [0, -0.02, 0.012], -0.62, 0.56, 0.17);
    tip.add(ring(0.012, 0.003), pale, { finish: 'glow' });
    return [wing, tip];
  },
  leaf(color = '#7aa83c') {
    const leafy = plume(0.05), wing = new Kit(), tip = new Kit(), dark = `#${new THREE.Color(color).multiplyScalar(0.5).getHexString()}`, autumn = `#${new THREE.Color(color).lerp(new THREE.Color('#e0a03c'), 0.55).getHexString()}`;
    wing.add(limb([[0, 0, 0], [0.17, 0.08, 0], [WRIST[0], WRIST[1], 0]], [0.03, 0.026, 0.02], 8), '#6a4a30'); tip.add(limb([[0, 0, 0], [0.14, 0.02, 0], [0.32, -0.04, 0]], [0.022, 0.016, 0.004], 8), '#6a4a30');
    for (let i = 0; i < 6; i++) { const t = i / 5; wing.add(leafy, i % 2 ? color : dark, { at: [0.03 + t * 0.28, 0.04 + Math.sin(t * 2) * 0.07, (i % 2) * 0.014], rot: [0, 0, t * 0.5 - 0.1], scale: [0.2, 0.5 + t * 0.1, 0.2], finish: 'cloth', skin: 'vane', top: autumn }); }
    for (let i = 0; i < 6; i++) { const t = i / 5; tip.add(leafy, i % 2 ? color : dark, { at: [0.02 + t * 0.3, 0.01 - t * 0.04, (i % 2) * 0.014], rot: [0, 0, 0.35 + t * 1.15], scale: [0.2, 0.62 - t * 0.12, 0.2], finish: 'cloth', skin: 'vane', top: autumn }); }
    return [wing, tip];
  },
};
const BONE_TIP = '#efe3c8';

// ---------------------------------------------------------------- All together

/** Makes a character. Load its parts with loadLook first. Returns what createRig in rig.js does, and tall: its height in metres. */
export function createCharacter(some) {
  const look = wholeLook(some), special = SPECIES[look.kind], body = special ? critter(look.kind, look) : firstBody(look.kind, look), arm = armOf(look.weapon, look.stage, ELEMENTS[look.gem]?.[0], look.cloth), { clay } = body, extras = [];
  let { geometry, rigid } = body;
  if (special) {
    const usual = body.species.tones[0];
    geometry = dye(geometry, { ...(look.skin !== usual ? { [body.grain]: look.skin } : {}), cloth: look.cloth });
  } else {
    const head = new Kit().include(rigid.head);
    if (look.horns !== 'none') addHead(head, 'horns', look.horns, { ...body.head, color: look.hornColor });
    rigid = { ...rigid, head };
  }
  if (look.tail !== 'none' && !(FIRST[look.kind]?.own.includes('tail'))) extras.push(pieceFor('tails', look.tail, clay, body.hips, body.girth ** 0.5, look.skin));
  if (look.hair !== 'none') extras.push(pieceFor('hair', look.hair, clay, body.head.at, body.head.h, look.hair === 'crest' ? look.skin : look.hairColor));
  if (look.beard !== 'none') extras.push(pieceFor('beard', look.beard, clay, body.head.at, body.head.h, look.hairColor));
  if (arm.hands) { const [x, y, z] = clay.bones.handR.at, [ex, ey] = clay.bones.foreR.at, s = body.girth ** 0.5; rigid = { ...rigid, handR: new Kit().include(rigid.handR ?? new Kit()).include(arm.hands, { at: [x, y, z], rot: [0, 0, Math.atan2(x - ex, ey - y)], scale: s }) }; }
  for (const g of extras) if (g) g.userData.own = true;
  const to = measure(body), from = measure(modelOf(ARM_POSES[look.weapon][0])), k = (to.shoulder / from.shoulder) ** 0.75, scale = SIZES[look.size];
  let wings = {};
  if (look.wings) {
    const [wing, wingTip] = WING[look.wings === 'usual' ? usualWings(look.kind) : look.wings](look.wingColor ?? undefined), c = clay.bones.chest.at, w = (to.shoulder / 1.2) ** 0.6;
    wings = { wing, wingTip, wingAt: [0.1, mix(c[1], to.shoulder, 0.85), c[2] + 0.145 * body.girth], wingScale: w };
  }
  const rig = createRig(CREATURES.findIndex((c) => c.id === look.kind), look.cloth, {
    size: body.size * scale, clay, geometry, extras: extras.filter(Boolean), hatGeometry: body.hatGeometry, hatRigid: body.hatRigid, rigid, lids: body.lids, fit: body.fit, ...wings,
    weapon: arm.kit, weaponScale: k, ends: arm.ends.map((v) => v * k), edge: arm.edge, lightning: arm.lightning, fork: arm.fork && { x: arm.fork.x * k, z: arm.fork.z * k },
    glow: arm.glow, streak: look.cloth, dome: '#7ad8ff', domeSize: 1,
    poses: posesFor(body, look.weapon),
  });
  rig.wear({ hat: look.hat, face: look.face, neck: look.neck });
  const tall = (clay.bones.head.at[1] + body.fit.hat.y + 0.08) * body.size * scale;
  return Object.assign(rig, { tall, look, scale });
}
const mix = (a, b, t) => a + (b - a) * t;
