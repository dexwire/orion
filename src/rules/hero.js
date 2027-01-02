// What a hero is worth: their numbers from what they have learned and wear, what they can learn next, and the things they find. Used by the page and by the server.
import { needOf } from './hunts.js';
import { landOf } from './sections.js';
import { ARMS, dress, givenBy, inHand } from './arms.js';
import { ABILITIES, DISCIPLINES, MASTERY_NEEDS } from './traits.js';
import { NODES, wayTo } from './tree.js';
import { GIFTS } from './gifts.js';
import { OPEN } from './open.js';
import { MOVES, statLine, works } from './moves.js';
import { LOOKS, UNDYED, wornAs } from './goods.js';

export const START_XP = 6, NODE_COST = 1, HEAD = 4, SLOTS = 6, BAG = 30;
// START_XP: enough for the longest way to a first ability. NODE_COST: what each choice on the way costs. HEAD: what a usual way costs, which does not count for the level.

/** Moves that could be bought apart from the tree once, and the abilities that bring them now. */
const MOVED = { dash: ['dex.mobility.quick-feet', 'dex.mobility.dash'], charge: ['dex.power-moves.wind-up', 'dex.power-moves.gather-power'], glide: ['dex.wings.fledgling', 'dex.wings.glide'], fly: ['dex.wings.fledgling', 'dex.wings.glide', 'dex.wings.flight'], dive: ['dex.wings.fledgling', 'dex.wings.wing-beat', 'dex.wings.storm-dive'] };
export const WINGED = 'dex.wings.fledgling';
/** How many jobs one can have at once, and those a hero has. There was only one before. */
export const JOBS = 5;
export const jobsOf = (hero) => hero.jobs ?? (hero.bounty ? [{ id: 'j0', ...hero.bounty }] : []);
/** Brings a hero from an older version up to date. Nobody loses anything they had. */
/** The button with the same way to move, learned elsewhere, or -1. Wings that fly can glide too. */
export const sameMove = (hero, id) => { const m = MOVES.get(id)?.move; return !m ? -1 : hero.slots.findIndex((q) => { const o = q && q !== id && MOVES.get(q)?.move; return o && (o === m || (m === 'glide' && o === 'fly')); }); };
/** Puts something new on a free button. Flight takes the place of gliding, as it does both. */
function toButton(hero, id) { if (sameMove(hero, id) >= 0) return; const old = MOVES.get(id).move === 'fly' ? hero.slots.findIndex((q) => MOVES.get(q)?.move === 'glide') : -1, n = old >= 0 ? old : hero.slots.indexOf(null); if (n >= 0) hero.slots[n] = id; }
/** Abilities that gave way to another one: whoever had bought the old one has the new one. */
const RENAMED = { 'dex.webs.long-silk': 'dex.webs.web-trampoline' };
export function modern(hero) {
  hero.owned = hero.owned.map((id) => RENAMED[id] ?? id).filter((id) => ABILITIES.has(id)); hero.slots = hero.slots.map((id) => (ABILITIES.has(id) ? id : null)); if (hero.nodes) hero.nodes = hero.nodes.filter((id) => NODES.has(id)); // some are not in the tree any more
  if (hero.tech) { for (const t of hero.tech) for (const id of MOVED[t] ?? []) if (!hero.owned.includes(id)) hero.owned.push(id); delete hero.tech; }
  if (!hero.items) { hero.items = { heal: 3 }; hero.wear.push('usual'); if (hero.look.cloth) hero.wear.push(`dye-${hero.look.cloth.slice(1)}`); } // they keep the clothes they came in
  if (!hero.jobs) { hero.jobs = jobsOf(hero); delete hero.bounty; }
  for (const j of hero.jobs) if (!j.deed && !['gather', 'steal', 'spy', 'trial'].includes(j.kind)) { j.need = Math.min(j.need, needOf(j.kind)); j.have = Math.min(j.have, j.need); } // hunts once asked for more
  if (hero.joined !== 11) { for (const j of hero.jobs) if (j.kind !== 'trial' && !j.deed) { if (j.section !== undefined) j.section = landOf(j.section, hero.joined ? 8 : 17); j.have = j.need; } hero.joined = 11; } // worlds once had other sections, and what those quests were about is not there any more: they count as done
  if (!hero.nodes && OPEN.nodes) { hero.nodes = wayTo(hero.owned); hero.earned = (hero.earned ?? hero.xp) + hero.nodes.length * NODE_COST; if (!hero.owned.length && hero.xp < START_XP) { hero.earned += START_XP - hero.xp; hero.xp = START_XP; } } // what leads to what they know is theirs already
  while (hero.slots.length < SLOTS) hero.slots.push(null);
  if (!hero.moves) { hero.moves = true; for (const id of ['dex.mobility.dash', 'dex.wings.flight', ...hero.owned]) if (hero.owned.includes(id) && MOVES.get(id)?.move && !hero.slots.includes(id) && sameMove(hero, id) < 0) toButton(hero, id); } // dashing, sneaking and the like once had keys of their own
  return hero;
}
export const readHero = (text) => modern(JSON.parse(text));

/** Nobody starts with a weapon, or with anything nicer to wear than old shorts. */
export const newHero = (name, look) => dress({ name, look: { ...look, outfit: 'sack', cloth: UNDYED }, items: { heal: 3 }, xp: START_XP, earned: START_XP, owned: [], nodes: [], slots: Array(SLOTS).fill(null), gold: 25, gear: { weapon: null, armor: null, charm: null }, bag: [], wear: [], best: 1, chests: {}, jobs: [], joined: 11, kills: 0 });

/** Whether something is a choice on the way to abilities, and no ability. */
export const isNode = (a) => !!a && a === NODES.get(a.id) && a.id !== 'start';
/** The choices a hero has bought. Foes and heroes from before have what leads to their abilities. */
export const nodesOf = (hero) => hero.nodes ?? wayTo(hero.owned);
const led = (hero, id) => !hero.nodes || id === 'start' || hero.nodes.includes(id);
/** The first choice that is still missing on the way to something. */
const gap = (hero, a) => { let first = null; for (let n = isNode(a) ? a.parent : NODES.get(a.path.id); n && !led(hero, n.id); n = n.parent) first = n; return first; };
const known = (hero, path) => path.abilities.filter((a) => !a.mastery && hero.owned.includes(a.id)).length;
const workable = (path) => works(path.abilities[0].id);
/** How many branches, which are the paths of the tree, a hero has begun. */
export const begun = (hero) => hero.owned.filter((id) => ABILITIES.get(id)?.tier === 1).length;
/** What it costs to begin one's n-th branch: 1, 5, 10, 16, 23, 31 and so on. Each is a bigger step than the one before, so going deep is worth it. */
export const branchCost = (n) => ((n + 2) * (n + 3)) / 2 - 5;
/** What an ability costs this hero. For something known, what it was worth. */
export const costOf = (hero, a) => (isNode(a) ? NODE_COST : a.tier > 1 ? a.cost : branchCost(begun(hero) + (hero.owned.includes(a.id) ? 0 : 1)));
/** What everything a hero knows costs, with the choices that lead there. It does not matter in which order it was learned. */
export function spentOn(hero) {
  let n = nodesOf(hero).length * NODE_COST, paths = 0;
  for (const id of hero.owned) { const a = ABILITIES.get(id); if (a) n += a.tier > 1 ? a.cost : branchCost(++paths); }
  return n;
}
/** The same as spentOn for somebody without bought choices who learns one thing after another: call it with each, and it says what all of them cost. */
export function spender() { const way = new Set(); let n = 0, paths = 0; return (a) => { for (const k of wayTo([a.id])) if (!way.has(k)) { way.add(k); n += NODE_COST; } return (n += a.tier > 1 ? a.cost : branchCost(++paths)); }; }
/** What unlearning gives back: never more than the hero has paid, because some learned at older, lower prices. */
export const backFor = (hero, a) => Math.min(costOf(hero, a), Math.max(0, (hero.earned ?? 0) - hero.xp - spentOn({ ...hero, nodes: nodesOf(hero).filter((id) => id !== a.id), owned: hero.owned.filter((id) => id !== a.id) })));
/** The level that so much XP makes. */
export const levelFor = (spent) => 1 + Math.floor(Math.sqrt(Math.max(0, spent - HEAD) / 6));
export const levelOf = (hero) => levelFor(spentOn(hero));

export const canLearn = (hero, a) => (isNode(a) ? !!hero.nodes && !hero.nodes.includes(a.id) && !gap(hero, a) && a.paths.some(workable) : led(hero, a.path.id) && canStep(hero, a));
const canStep = (hero, a) => works(a.id) && !hero.owned.includes(a.id) && (a.mastery ? known(hero, a.path) >= MASTERY_NEEDS : !a.needs || hero.owned.includes(a.needs.id));
export const canUnlearn = (hero, a) => (isNode(a) ? !!hero.nodes?.includes(a.id) && !(a.children ?? []).some((c) => hero.nodes.includes(c.id)) && !(a.path && hero.owned.some((id) => id.startsWith(`${a.id}.`))) : canDrop(hero, a));
const canDrop = (hero, a) => hero.owned.includes(a.id) && (a.mastery || (!a.path.abilities.some((b) => b.needs === a && hero.owned.includes(b.id)) && (known(hero, a.path) > MASTERY_NEEDS || !hero.owned.includes(a.path.abilities.at(-1).id))));
/** Why an ability cannot be learned yet, or ''. */
export const missing = (hero, a) => (isNode(a) ? (!a.paths.some(workable) ? 'This path is not open yet.' : gap(hero, a) ? `Open ${gap(hero, a).name} first.` : hero.xp < NODE_COST ? `Needs ${NODE_COST} XP. You have ${hero.xp}.` : '') : !works(a.id) ? 'This path is not open yet.' : gap(hero, a) ? `Open ${gap(hero, a).name} first.` : a.mastery && known(hero, a.path) < MASTERY_NEEDS ? `Needs any ${MASTERY_NEEDS} others from ${a.path.name}. You know ${known(hero, a.path)}.` : a.needs && !hero.owned.includes(a.needs.id) ? `Needs ${a.needs.name}.` : hero.xp < costOf(hero, a) ? `Needs ${costOf(hero, a)} XP. You have ${hero.xp}.` : '');
export function learn(hero, a) {
  if (!a || !canLearn(hero, a) || hero.xp < costOf(hero, a)) return false;
  if (isNode(a)) { hero.xp -= NODE_COST; hero.nodes.push(a.id); return true; }
  const bare = !inHand(hero).stage;
  hero.xp -= costOf(hero, a); hero.owned.push(a.id); if (bare) hero.arm = givenBy(a.id) ?? hero.arm; dress(hero);
  if (MOVES.get(a.id).do) toButton(hero, a.id);
  if (a.id === WINGED) hero.look.wings ??= 'usual';
  return true;
}
export function unlearn(hero, a) {
  if (!a || !canUnlearn(hero, a)) return false;
  hero.xp += backFor(hero, a); if (isNode(a)) { hero.nodes = hero.nodes.filter((id) => id !== a.id); return true; }
  hero.owned = hero.owned.filter((id) => id !== a.id); hero.slots = hero.slots.map((id) => (id === a.id ? null : id)); if (a.id === WINGED) hero.look.wings = null; dress(hero);
  return true;
}
/** Damage of a blow. It grows with what one knows about the weapon, and a little with everything else. */
const blowOf = (arm, grown) => (11 + (Math.min(12, (arm.rank || Math.min(1, grown) * (1 + grown * 0.25)) + grown * 0.5) - 1) * 3.2) * ARMS[arm.weapon].hits; // whoever lives by something else learns to throw a punch too
export const damageWith = (hero, skill, weapon) => Math.round(blowOf({ ...skill, weapon }, levelOf(hero) - 1));
const COUNTS = { str: { melee: 0.012, push: 0.02 }, dex: { speed: 0.004, crit: 0.004 }, con: { hp: 3 }, int: { cool: 0.006, mp: 1 }, wis: { healing: 0.02, regen: 0.06 }, cha: { petmight: 0.02, gold: 0.02 }, mag: { spell: 0.012, mp: 3, mregen: 0.06 }, wpn: { melee: 0.008, ranged: 0.012 }, cra: { potion: 0.02, hp: 1 } };
/** Everything that adds up: the stats of a hero, and flags such as lock and dash. */
export function derive(hero) {
  const s = { hp: 100, mp: 0, regen: 0, mregen: 0, potions: 0, twin: 0, last: 0 };
  const add = (from) => { for (const [k, v] of Object.entries(from)) if (typeof v === 'number' && k !== 'last') s[k] = (s[k] ?? 0) + v; else if (v === true) s[k] = true; else if (k === 'petfx') s.petfx = v; };
  for (const d of DISCIPLINES) {
    const n = hero.owned.filter((id) => id.startsWith(`${d.key}.`)).length;
    for (const [k, v] of Object.entries(COUNTS[d.key])) s[k] = (s[k] ?? 0) + v * n;
    if (d.key === 'con') s.hp += n * n * 0.07; // the more of it one knows, the more each one adds. This is how heroes become giants
    if (d.key === 'mag' && n) { s.mp += 20; s.mregen += 1.1; }
  }
  for (const id of nodesOf(hero)) if (GIFTS[id]) add(GIFTS[id]); // every choice on the way gives a little
  for (const id of hero.owned) {
    const m = MOVES.get(id);
    if (!m) continue;
    if (m.lock) s.lock = true; if (m.begs) s.begs = true;
    if (m.body) add(m.body); // a big body stays big
    if (m.do && !m.move) continue;
    const { id: _, name, say, cool, body, ...rest } = m, stats = m.move ? rest : { ...rest, ...(cool && { cool }) };
    add(stats);
    if (m.last) { s.last = s.last ? Math.min(s.last, m.last) : m.last; if (m.wake) s.wake = true; if (m.burst) s.burst = m.burst; }
  }
  const arm = inHand(hero), old = hero.gear.weapon, grown = levelOf(hero) - 1, tier = old?.type === arm.weapon ? old.tier : 0;
  for (const item of Object.values(hero.gear)) if (item && (item !== old || tier)) add(item.stats);
  if (arm.stage) { const { gives = {}, each = {} } = ARMS[arm.weapon]; add(gives); add(Object.fromEntries(Object.entries(each).map(([k, v]) => [k, v * arm.known]))); }
  const worn = hero.gear.armor?.tier ?? 0, tough = Math.max(Math.min(11, grown), worn); s.hp += Math.max(Math.min(11, grown) * 3, worn * 6); s.armor = (s.armor ?? 0) + (tough - worn) * 0.35; // everyone gets tougher as they learn, as armor did once
  s.damage = blowOf(arm, grown);
  s.weapon = arm.weapon; s.stage = arm.stage; s.el = arm.el;
  s.scale = 1 + Math.max(tier - 1, Math.min(11, grown * 1.1)) * 0.13; // everything one has learned helps every ability
  s.hp = Math.round(s.hp); s.mp = Math.round(s.mp);
  return s;
}

// ---------------------------------------------------------------- Things

export const RARE = [['Plain', '#c8ccd4'], ['Fine', '#5cd07a'], ['Rare', '#5ca8ff'], ['Wondrous', '#c47aff']];
export const worth = (item) => Math.round((14 + item.tier * 11) * [1, 1.9, 3.6, 6.5][item.rare]);
const talk = (hero) => Math.min(0.5, derive(hero).haggle ?? 0);
/** What something costs this hero. market: how far the town has built its market. */
export const priceOf = (good, hero, market = 0) => (good.price ? Math.max(1, Math.round(good.price * (1 - talk(hero)) * (1 - 0.1 * market))) : 0);
export const sells = (item, hero) => Math.max(1, Math.round(worth(item) * 0.3 * (1 + talk(hero))));
/** Whether a look is theirs to wear. */
export const ownsLook = (hero, id) => !LOOKS.get(id)?.price && LOOKS.has(id) ? true : hero.wear.includes(id);
/** Keeps of a look only what the hero has. */
export function fitting(hero, look) {
  const old = hero.look, out = { ...old, ...look };
  if (out.outfit ? !LOOKS.has(out.outfit) || !ownsLook(hero, out.outfit) : !hero.wear.includes('usual')) out.outfit = old.outfit ?? (hero.wear.includes('usual') ? null : 'sack');
  if (!ownsLook(hero, `dye-${String(out.cloth).slice(1)}`)) out.cloth = old.cloth;
  for (const slot of ['hat', 'face', 'neck']) if (out[slot] && !(LOOKS.get(out[slot])?.slot === slot && hero.wear.includes(out[slot]))) out[slot] = null;
  out.wings = hero.owned.includes(WINGED) ? out.wings ?? old.wings ?? 'usual' : null;
  return out;
}
/** Puts on something that is theirs, or takes it off. */
export const putOn = (hero, id) => { const g = LOOKS.get(id), value = wornAs(g), off = ['hat', 'face', 'neck'].includes(g.slot) && hero.look[g.slot] === value; return { ...hero.look, [g.slot]: off ? null : value }; };
export function itemLines(item) {
  const lines = [];
  if (item.kind === 'weapon') lines.push(`${Math.round(11 + (item.tier - 1) * 3.2)} damage a blow`);
  if (item.kind === 'armor') lines.push(`${item.tier * 6} more health`);
  return [...lines, ...statLine(item.stats)];
}
export const openPaths = (paths) => paths.filter(workable);

/** Everyone starts out tiny at 100 health, and grows with every bit more. Slowly at first: as large as a grown person at about 270, and a giant from 450 on, which takes a lot of Constitution. */
export const growthOf = (health, bulk = 0) => { const x = (Math.max(0, (health || 100) - 100) / 340) ** 1.7 + (bulk || 0) * 0.37; return 0.66 + (1.8 * x) / (1 + x); };
/** How a hero looks on a pedestal: as large as they are in the world. */
export const sizedLook = (hero, look = hero.look) => { const { hp, bulk } = derive(hero); return { ...look, health: hp, bulk }; };
