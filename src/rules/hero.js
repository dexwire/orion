// What a hero is worth: their numbers from what they have learned and wear, what they can learn next, and the things they find. Used by the page and by the server.
import { ARMS, dress, givenBy, inHand } from './arms.js';
import { ABILITIES, DISCIPLINES, MASTERY_NEEDS } from './traits.js';
import { MOVES, statLine, works } from './moves.js';

export const START_XP = 3, SLOTS = 5, BAG = 30, NEW_PATH = 10;

/** Moves that belong to nobody's path. Anyone can buy them, and nobody starts with them. */
export const TECHNIQUES = [
  { id: 'dash', name: 'Dash', cost: 8, text: 'Dart in any direction. Nothing can hit you while you do. Each dash takes some breath, which comes back by itself.' },
  { id: 'charge', name: 'Charged attacks', cost: 4, text: 'Hold an attack or an ability to charge it. At full charge it turns purple, reaches further and hits more than twice as hard.' },
  { id: 'glide', name: 'Wings', cost: 8, text: 'You grow wings, in a shape and colour you choose. Hold jump in the air to glide.' },
  { id: 'fly', name: 'Flight', cost: 25, needs: 'glide', text: 'Beat your wings. Hold jump in the air to climb, and hover where you like.' },
  { id: 'dive', name: 'Storm dive', cost: 16, needs: 'glide', text: 'Drop out of the air onto your foes. The higher you were, the harder you land.' },
];
export const techniqueById = (id) => TECHNIQUES.find((t) => t.id === id);

/** Nobody starts with a weapon. */
export const newHero = (name, look) => dress({ name, look, xp: START_XP, earned: START_XP, owned: [], tech: [], slots: Array(SLOTS).fill(null), gold: 25, gear: { weapon: null, armor: null, charm: null }, bag: [], wear: [], best: 1, chests: {}, bounty: null, kills: 0 });

const known = (hero, path) => path.abilities.filter((a) => !a.mastery && hero.owned.includes(a.id)).length;
const workable = (path) => works(path.abilities[0].id);
const begun = (hero) => hero.owned.filter((id) => ABILITIES.get(id)?.tier === 1).length, entry = (n) => Math.min(NEW_PATH, n);
/** What an ability costs this hero. The first path costs 1 XP to begin, the second 2, and so on up to NEW_PATH. For something known, what it was worth. */
export const costOf = (hero, a) => (a.tier > 1 ? a.cost : entry(begun(hero) + (hero.owned.includes(a.id) ? 0 : 1)));
/** What everything a hero knows costs. It does not matter in which order it was learned. */
export function spentOn(hero) {
  let n = hero.tech.reduce((m, id) => m + techniqueById(id).cost, 0), paths = 0;
  for (const id of hero.owned) { const a = ABILITIES.get(id); if (a) n += a.tier > 1 ? a.cost : entry(++paths); }
  return n;
}
/** What unlearning gives back: never more than the hero has paid, because some learned at older, lower prices. */
export const backFor = (hero, a) => Math.min(costOf(hero, a), Math.max(0, (hero.earned ?? 0) - hero.xp - spentOn({ ...hero, owned: hero.owned.filter((id) => id !== a.id) })));
export const levelOf = (hero) => 1 + Math.floor(Math.sqrt(spentOn(hero) / 6));

export const canLearn = (hero, a) => works(a.id) && !hero.owned.includes(a.id) && (a.mastery ? known(hero, a.path) >= MASTERY_NEEDS : !a.needs || hero.owned.includes(a.needs.id));
export const canUnlearn = (hero, a) => hero.owned.includes(a.id) && (a.mastery || (!a.path.abilities.some((b) => b.needs === a && hero.owned.includes(b.id)) && (known(hero, a.path) > MASTERY_NEEDS || !hero.owned.includes(a.path.abilities.at(-1).id))));
/** Why an ability cannot be learned yet, or ''. */
export const missing = (hero, a) => (!works(a.id) ? 'This path is not open yet.' : a.mastery && known(hero, a.path) < MASTERY_NEEDS ? `Needs any ${MASTERY_NEEDS} others from ${a.path.name}. You know ${known(hero, a.path)}.` : a.needs && !hero.owned.includes(a.needs.id) ? `Needs ${a.needs.name}.` : hero.xp < costOf(hero, a) ? `Needs ${costOf(hero, a)} XP. You have ${hero.xp}.` : '');
export function learn(hero, a) {
  if (!a || !canLearn(hero, a) || hero.xp < costOf(hero, a)) return false;
  const bare = !inHand(hero).stage;
  hero.xp -= costOf(hero, a); hero.owned.push(a.id); if (bare) hero.arm = givenBy(a.id) ?? hero.arm; dress(hero);
  if (MOVES.get(a.id).do) { const free = hero.slots.indexOf(null); if (free >= 0) hero.slots[free] = a.id; }
  return true;
}
export function unlearn(hero, a) {
  if (!a || !canUnlearn(hero, a)) return false;
  hero.xp += backFor(hero, a); hero.owned = hero.owned.filter((id) => id !== a.id); hero.slots = hero.slots.map((id) => (id === a.id ? null : id)); dress(hero);
  return true;
}
export function learnTechnique(hero, id) {
  const t = techniqueById(id);
  if (!t || hero.tech.includes(id) || hero.xp < t.cost || (t.needs && !hero.tech.includes(t.needs))) return false;
  hero.xp -= t.cost; hero.tech.push(id);
  if (id === 'glide' && !hero.look.wings) hero.look.wings = 'feather';
  return true;
}

/** Damage of a blow. It grows with what one knows about the weapon, and a little with everything else. */
const blowOf = (arm, grown) => (11 + (Math.min(12, arm.rank + grown * 0.25) - 1) * 3.2) * ARMS[arm.weapon].hits;
export const damageWith = (hero, skill, weapon) => Math.round(blowOf({ ...skill, weapon }, levelOf(hero) - 1));
const COUNTS = { str: { melee: 0.012, push: 0.02 }, dex: { speed: 0.004, crit: 0.004 }, con: { hp: 5 }, int: { cool: 0.006, mp: 1 }, wis: { healing: 0.02, regen: 0.06 }, cha: { petmight: 0.02, gold: 0.02 }, mag: { spell: 0.012, mp: 3, mregen: 0.06 }, wpn: { melee: 0.008, ranged: 0.012 }, cra: { potion: 0.02, hp: 2 } };
/** Everything that adds up: the stats of a hero, and flags such as lock and dash. */
export function derive(hero) {
  const s = { hp: 100, mp: 0, regen: 0, mregen: 0, potions: 2, twin: 0, last: 0 };
  const add = (from) => { for (const [k, v] of Object.entries(from)) if (typeof v === 'number' && k !== 'last') s[k] = (s[k] ?? 0) + v; else if (v === true) s[k] = true; else if (k === 'petfx') s.petfx = v; };
  for (const d of DISCIPLINES) {
    const n = hero.owned.filter((id) => id.startsWith(`${d.key}.`)).length;
    for (const [k, v] of Object.entries(COUNTS[d.key])) s[k] = (s[k] ?? 0) + v * n;
    if (d.key === 'mag' && n) { s.mp += 20; s.mregen += 1.6; }
  }
  for (const id of hero.owned) {
    const m = MOVES.get(id);
    if (!m) continue;
    if (m.lock) s.lock = true;
    if (m.do) continue;
    const { id: _, name, say, ...stats } = m;
    add(stats);
    if (m.last) { s.last = s.last ? Math.min(s.last, m.last) : m.last; if (m.wake) s.wake = true; if (m.burst) s.burst = m.burst; }
  }
  const arm = inHand(hero), old = hero.gear.weapon, grown = levelOf(hero) - 1, tier = old?.type === arm.weapon ? old.tier : 0;
  for (const item of Object.values(hero.gear)) if (item && (item !== old || tier)) add(item.stats);
  if (arm.stage) add(ARMS[arm.weapon].gives ?? {});
  if (hero.gear.armor) s.hp += hero.gear.armor.tier * 6;
  s.dash ||= hero.tech.includes('dash');
  for (const t of ['charge', 'glide', 'fly', 'dive']) if (hero.tech.includes(t)) s[t] = true;
  s.damage = blowOf(arm, grown);
  s.weapon = arm.weapon; s.stage = arm.stage; s.el = arm.el;
  s.scale = 1 + Math.max(tier - 1, Math.min(11, grown * 1.1)) * 0.13; // everything one has learned helps every ability
  s.hp = Math.round(s.hp); s.mp = Math.round(s.mp);
  return s;
}

// ---------------------------------------------------------------- Things

export const RARE = [['Plain', '#c8ccd4'], ['Fine', '#5cd07a'], ['Rare', '#5ca8ff'], ['Wondrous', '#c47aff']];
const ARMOR = ['Leather', 'Studded', 'Ringmail', 'Scale', 'Banded', 'Plate', 'Runeplate', 'Dragonscale', 'Shadowmail', 'Starplate', 'Dawnplate', 'Everplate'];
const CHARM = ['Ring', 'Amulet', 'Charm', 'Brooch', 'Bracelet', 'Talisman'];
const CHARMS = { hp: [8, 'Bear'], regen: [0.5, 'Troll'], mp: [6, 'Moon'], mregen: [0.35, 'Tide'], might: [0.05, 'Giant'], melee: [0.08, 'Knight'], ranged: [0.08, 'Hawk'], spell: [0.08, 'Mage'], crit: [0.03, 'Fox'], speed: [0.04, 'Hare'], cool: [0.04, 'Clock'], leech: [0.7, 'Bat'], armor: [0.8, 'Turtle'], gold: [0.12, 'Magpie'], petmight: [0.14, 'Shepherd'], dodge: [0.03, 'Ghost'], area: [0.07, 'Storm'], finish: [0.1, 'Wolf'], jump: [0.08, 'Frog'], healing: [0.1, 'Healer'] };
/** Something to find or buy. Never a weapon: those are learned. rand gives numbers from 0 to 1. */
export function makeItem(rand, level, { kind, rare } = {}) {
  const pick = (list) => list[Math.floor(rand() * list.length) % list.length], tier = Math.max(1, Math.min(12, Math.round(level + (rand() - 0.5) * 1.6)));
  kind ??= pick(['armor', 'charm', 'charm']);
  rare ??= [0.55, 0.85, 0.97, 1].findIndex((v) => rand() < v); if (rare < 0) rare = 0;
  const stats = {}, sorts = Object.keys(CHARMS), names = [], much = 1 + (tier - 1) * 0.16;
  for (let i = 0, n = rare + (kind === 'charm' ? 1 : 0); i < n; i++) { const k = pick(sorts); if (!stats[k]) names.push(CHARMS[k][1]); stats[k] = Math.round(((stats[k] ?? 0) + CHARMS[k][0] * much * (0.8 + rand() * 0.4)) * 1000) / 1000; }
  const of = names.length ? ` of the ${names[0]}` : '', item = { uid: Math.floor(rand() * 2 ** 40).toString(36), kind, tier, rare, stats };
  if (kind === 'armor') { stats.armor = Math.round(((stats.armor ?? 0) + 0.35 * tier) * 100) / 100; item.name = `${ARMOR[tier - 1]} armor${of}`; }
  if (kind === 'charm') item.name = `${pick(CHARM)}${of}`;
  return item;
}
export const worth = (item) => Math.round((14 + item.tier * 11) * [1, 1.9, 3.6, 6.5][item.rare]);
const talk = (hero) => (hero ? Math.min(0.5, derive(hero).haggle ?? 0) : 0);
/** What a shop asks a hero for something, and what it pays for it. */
export const priceOf = (item, hero) => Math.max(1, Math.round(worth(item) * (1 - talk(hero))));
export const sells = (item, hero) => Math.max(1, Math.round(worth(item) * 0.3 * (1 + talk(hero))));
export function itemLines(item) {
  const lines = [];
  if (item.kind === 'weapon') lines.push(`${Math.round(11 + (item.tier - 1) * 3.2)} damage a blow`);
  if (item.kind === 'armor') lines.push(`${item.tier * 6} more health`);
  return [...lines, ...statLine(item.stats)];
}
/** What a shop has in it. It changes with the hour and gets better with the town. */
export function stockOf(seed, shop, hour, level) {
  let h = 2166136261;
  for (const c of `${seed}/${shop}/${hour}`) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  const rand = () => { h = Math.imul(h ^ (h >>> 15), 2246822507) + 0x9e3779b9 | 0; return ((h ^ (h >>> 13)) >>> 0) / 4294967296; };
  for (let i = 0; i < 4; i++) rand();
  const make = (o) => { const item = makeItem(rand, level, o); item.uid = `${shop}${hour}-${item.uid}`; return item; };
  return shop === 'smith' ? [0, 0, 1, 1, 2].map((rare) => make({ kind: 'armor', rare })).concat([make({ kind: 'charm', rare: 1 })]) : [0, 1, 2, 3, 4].map((i) => make({ kind: 'charm', rare: i > 3 ? 2 : i > 1 ? 1 : 0 }));
}
export const openPaths = (paths) => paths.filter(workable);
