// Weapons are learned, not found. Some abilities, mostly the first of a path, give a plain one, and every other ability of that path makes it hit harder. Now and then it also becomes a better one to look at.
import { MOVES } from './moves.js';
import { OPEN } from './open.js';
import { PATHS } from './traits.js';

const magic = [...PATHS.keys()].filter((id) => id.startsWith('mag.'));
/** By number, as a look holds them. a: what one gets. names: what it is called at each of its five looks. gives: what holding it does. each: what every ability of its path adds to that. hits: how hard a blow is. by: the ability that gives it, if that is not the first of its path. shot: what it sends off: look, speed, how far, its sound, whether it goes through foes and comes back. */
export const ARMS = [
  { name: 'Sword', a: 'a sword', from: ['wpn.melee'], icon: 'wpn.melee', el: 'steel', hits: 1, how: 'Quick cuts, and a spin that hits all around you', names: ['Training sword', 'Soldier’s sword', 'Runed longsword', 'Stormcutter', 'Dawnblade'] },
  { name: 'Hammer', a: 'a hammer', from: ['str.might'], icon: 'cra.smithing', el: 'steel', hits: 1.2, how: 'Slow and heavy, and shoves foes away', names: ['Wooden mallet', 'War maul', 'Runed warhammer', 'Mountain breaker', 'Falling star'] },
  { name: 'Slingshot', a: 'a slingshot', from: ['wpn.ranged'], icon: 'wpn.ranged', el: 'force', hits: 1, far: true, shot: { look: 'stone', v: 26, far: 18, sound: 'sling' }, how: 'Stones from afar', names: ['Forked twig', 'Hunter’s slingshot', 'Horned slingshot', 'Dragonbone slingshot', 'Starcaster'] },
  { name: 'Staff', a: 'a staff', from: magic, icon: 'mystic', el: 'ice', hits: 0.85, far: true, shot: { look: 'orb', v: 21, far: 18, sound: 'magic' }, how: 'Your kind of magic, from afar', names: ['Walking stick', 'Apprentice’s staff', 'Crystal staff', 'Archmage’s staff', 'Staff of the first light'] },
  { name: 'Fists', a: 'fighting wraps', from: ['wpn.unarmed'], icon: 'wpn.unarmed', el: 'force', hits: 0.9, each: { quick: 0.04 }, how: 'Only up close, and a little faster with every Unarmed ability you learn', names: ['Hand wraps', 'Leather gloves', 'Iron knuckles', 'Stone fists', 'Dragon fists'] },
  { name: 'Shield', a: 'a shield', from: ['wpn.shields'], icon: 'wpn.shields', el: 'steel', hits: 0.85, gives: { guard: 0.1 }, how: 'Bashes and shoves. Holding it takes 10% off all damage', names: ['Barrel lid', 'Round shield', 'Knight’s shield', 'Runed bulwark', 'Aegis of dawn'] },
  { name: 'Knives', a: 'throwing knives', from: ['wpn.throwing'], icon: 'wpn.throwing', el: 'steel', hits: 0.7, far: true, shot: { look: 'blade', v: 28, far: 13, size: 0.8, sound: 'swingSword' }, how: 'Thrown quickly, from a little way off', names: ['Kitchen knives', 'Throwing knives', 'Winged daggers', 'Shadow fangs', 'Comet blades'] },
  { name: 'Spear', a: 'a spear', from: ['wpn.polearms'], icon: 'wpn.polearms', el: 'steel', hits: 1, how: 'Long thrusts that keep foes away', names: ['Sharp stick', 'Guard’s spear', 'Halberd', 'Dragon lance', 'Sunspear'] },
  { name: 'Anything', a: 'a frying pan', from: ['wpn.improvising'], icon: 'wpn.improvising', el: 'steel', hits: 1.05, gives: { daze: 0.05 }, how: 'Whatever is at hand. It stuns now and then', names: ['Frying pan', 'Wooden chair', 'Ship’s anchor', 'Church bell', 'The great spoon'] },
  { name: 'Bow', a: 'a bow', from: ['wpn.ranged'], by: 'wpn.ranged.rare-range', icon: 'a.bow', el: 'steel', hits: 1.8, far: true, shot: { look: 'arrow', v: 40, far: 27, sound: 'bow' }, how: 'Takes a moment to draw. Its arrows are fast and fly the farthest', names: ['Bent branch', 'Hunter’s bow', 'Horn bow', 'Stormstring', 'Bow of the morning star'] },
  { name: 'Crossbow', a: 'a crossbow', from: ['wpn.ranged'], by: 'wpn.ranged.epic-range', icon: 'a.crossbow', el: 'steel', hits: 2.1, far: true, shot: { look: 'bolt', v: 54, far: 22, pierce: 1, sound: 'crossbow' }, how: 'Hits very hard and goes through a foe into the next one. Slow to load', names: ['Crooked crossbow', 'Guard’s crossbow', 'Steel arbalest', 'Dragon’s jaw', 'Sunpiercer'] },
  { name: 'Ball and chain', a: 'a ball and chain', from: ['dex.rope-work'], by: 'dex.rope-work.lash', icon: 'a.flail', el: 'steel', hits: 1.5, how: 'Slow, wide sweeps that hit everyone in front of you from far away', names: ['Stone on a rope', 'Iron ball', 'Spiked morning star', 'Ember wrecker', 'Fallen moon'] },
  { name: 'Boomerang', a: 'a boomerang', from: ['wpn.throwing'], by: 'wpn.throwing.boomerang', icon: 'a.boomerang', el: 'force', hits: 0.55, far: true, shot: { look: 'rang', v: 19, far: 11, pierce: 99, back: true, sound: 'rang' }, how: 'Flies through every foe in its way, and hits them again as it comes back', names: ['Curved stick', 'Hunter’s boomerang', 'Winged boomerang', 'Gale crescent', 'Halo of dawn'] },
  { name: 'Great axe', a: 'a great axe', from: ['str.fury'], by: 'str.fury.reckless-swing', icon: 'a.axe', el: 'steel', hits: 1.35, gives: { finish: 0.1 }, how: 'Slow, deep cuts that hurt foes below half health even more', names: ['Woodcutter’s axe', 'War axe', 'Runed great axe', 'Bloodmoon axe', 'Worldcleaver'] },
];
export const BARE = 4, LOOKS = [1, 3, 6, 10]; // how many abilities of the path each look takes. The fifth takes its mastery.

const startOf = (w, id) => w.by ?? PATHS.get(id).abilities[0].id, byStart = new Map(ARMS.flatMap((w, i) => w.from.map((id) => [startOf(w, id), i])));
/** The number of the weapon that an ability gives, if any. */
export const givenBy = (id) => byStart.get(id);
/** The ability that gives a weapon. For a staff, one of them. */
export const giverOf = (i) => startOf(ARMS[i], ARMS[i].from[0]);
/** The numbers of the weapons that a path makes better. */
export const weaponsOf = (path) => [...ARMS.keys()].filter((i) => ARMS[i].from.includes(path.id));
/** How many kinds there are. The database knew only the first nine once. */
export const armsOpen = () => (OPEN.arms ? ARMS.length : 9);

/** How good a weapon is in the hands of a hero: { rank, stage, el, path, known }, or null if it is not theirs. */
export function skillWith(hero, i) {
  let best = null; if (i >= armsOpen()) return null;
  for (const id of ARMS[i].from) {
    const path = PATHS.get(id); if (!hero.owned.includes(startOf(ARMS[i], id))) continue;
    const known = path.abilities.filter((a) => hero.owned.includes(a.id)).length, top = hero.owned.includes(path.abilities.at(-1).id);
    if (!best || known > best.known) best = { known, path, rank: 1 + (known - 1) * 0.4 + (top ? 2 : 0), stage: top ? 5 : LOOKS.filter((n) => known >= n).length, el: i === 3 ? path.abilities.map((a) => MOVES.get(a.id)?.el).find(Boolean) : ARMS[i].el };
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
