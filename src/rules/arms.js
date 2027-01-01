// Weapons are learned, not found. The first ability of some paths gives a plain one, and every other ability of that path makes it hit harder. Now and then it also becomes a better one to look at.
import { MOVES } from './moves.js';
import { PATHS } from './traits.js';

const magic = [...PATHS.keys()].filter((id) => id.startsWith('mag.'));
/** By number, as a look holds them. a: what one gets. names: what it is called at each of its five looks. gives: what holding it does. each: what every ability of its path adds to that. hits: how hard a blow is. */
export const ARMS = [
  { name: 'Sword', a: 'a sword', from: ['wpn.melee'], icon: 'wpn.melee', el: 'steel', hits: 1, how: 'Quick cuts, and a spin that hits all around you', names: ['Training sword', 'Soldier’s sword', 'Runed longsword', 'Stormcutter', 'Dawnblade'] },
  { name: 'Hammer', a: 'a hammer', from: ['str.might'], icon: 'cra.smithing', el: 'storm', hits: 1.2, how: 'Slow and heavy, and shoves foes away', names: ['Wooden mallet', 'War maul', 'Runed warhammer', 'Mountain breaker', 'Falling star'] },
  { name: 'Slingshot', a: 'a slingshot', from: ['wpn.ranged'], icon: 'wpn.ranged', el: 'force', hits: 1, far: true, how: 'Stones from afar', names: ['Forked twig', 'Hunter’s slingshot', 'Horned slingshot', 'Dragonbone slingshot', 'Starcaster'] },
  { name: 'Staff', a: 'a staff', from: magic, icon: 'mystic', el: 'ice', hits: 1, far: true, how: 'Your kind of magic, from afar', names: ['Walking stick', 'Apprentice’s staff', 'Crystal staff', 'Archmage’s staff', 'Staff of the first light'] },
  { name: 'Fists', a: 'fighting wraps', from: ['wpn.unarmed'], icon: 'wpn.unarmed', el: 'force', hits: 0.9, each: { quick: 0.04 }, how: 'Only up close, and a little faster with every Unarmed ability you learn', names: ['Hand wraps', 'Leather gloves', 'Iron knuckles', 'Stone fists', 'Dragon fists'] },
  { name: 'Shield', a: 'a shield', from: ['wpn.shields'], icon: 'wpn.shields', el: 'steel', hits: 0.85, gives: { guard: 0.1 }, how: 'Bashes and shoves. Holding it takes 10% off all damage', names: ['Barrel lid', 'Round shield', 'Knight’s shield', 'Runed bulwark', 'Aegis of dawn'] },
  { name: 'Knives', a: 'throwing knives', from: ['wpn.throwing'], icon: 'wpn.throwing', el: 'steel', hits: 0.7, far: true, how: 'Thrown quickly, from a little way off', names: ['Kitchen knives', 'Throwing knives', 'Winged daggers', 'Shadow fangs', 'Comet blades'] },
  { name: 'Spear', a: 'a spear', from: ['wpn.polearms'], icon: 'wpn.polearms', el: 'gold', hits: 1, how: 'Long thrusts that keep foes away', names: ['Sharp stick', 'Guard’s spear', 'Halberd', 'Dragon lance', 'Sunspear'] },
  { name: 'Anything', a: 'a frying pan', from: ['wpn.improvising'], icon: 'wpn.improvising', el: 'stone', hits: 1.05, gives: { daze: 0.05 }, how: 'Whatever is at hand. It stuns now and then', names: ['Frying pan', 'Wooden chair', 'Ship’s anchor', 'Church bell', 'The great spoon'] },
];
export const BARE = 4, LOOKS = [1, 3, 6, 10]; // how many abilities of the path each look takes. The fifth takes its mastery.

const byStart = new Map(ARMS.flatMap((w, i) => w.from.map((id) => [PATHS.get(id).abilities[0].id, i]))), byPath = new Map(ARMS.flatMap((w, i) => w.from.map((id) => [id, i])));
/** The number of the weapon that an ability gives, if any. */
export const givenBy = (id) => byStart.get(id);
/** The number of the weapon that a path makes better, if any. */
export const weaponOf = (path) => byPath.get(path.id);

/** How good a weapon is in the hands of a hero: { rank, stage, el, path, known }, or null if it is not theirs. */
export function skillWith(hero, i) {
  let best = null;
  for (const id of ARMS[i].from) {
    const path = PATHS.get(id); if (!hero.owned.includes(path.abilities[0].id)) continue;
    const known = path.abilities.filter((a) => hero.owned.includes(a.id)).length, top = hero.owned.includes(path.abilities.at(-1).id);
    if (!best || known > best.known) best = { known, path, rank: 1 + (known - 1) * 0.55 + (top ? 2 : 0), stage: top ? 5 : LOOKS.filter((n) => known >= n).length, el: i === 3 ? path.abilities.map((a) => MOVES.get(a.id)?.el).find(Boolean) : ARMS[i].el };
  }
  const old = hero.gear.weapon; // from the time when weapons were found
  if (old?.type === i && old.tier > (best?.rank ?? 0)) best = { known: 0, path: null, el: ARMS[i].el, ...best, rank: old.tier, stage: Math.max(3, best?.stage ?? 0) };
  return best;
}
/** What a hero fights with: what they chose if they still know it, otherwise anything they know, otherwise their bare hands. */
export function inHand(hero) {
  for (const i of [hero.arm, hero.gear.weapon?.type, ...ARMS.keys()]) { const s = ARMS[i] && skillWith(hero, i); if (s) return { weapon: i, ...s }; }
  return { weapon: BARE, rank: 0, stage: 0, el: 'force', known: 0, path: null };
}
/** Puts the weapon into the look of a hero, so that everyone sees it. */
export function dress(hero) { const { weapon, stage, el } = inHand(hero); hero.look = { ...hero.look, weapon, stage, gem: weapon === 3 ? el : null }; return hero; }
