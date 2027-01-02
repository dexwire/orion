// What foes learn. They buy abilities from the same tree as the heroes, at the same prices, and their level is what that cost them, just as for a hero.
import { TOP, fitsFoe, foeById } from './foes.js';
import { GIFTS } from './gifts.js';
import { HEAD, canLearn, levelFor, levelOf, spender, spentOn } from './hero.js';
import { MOVES } from './moves.js';
import { PATHS } from './traits.js';
import { wayTo } from './tree.js';
import { CROWD, crowdOf } from './worldboss.js';

/** The paths that suit each of them, the most fitting first. The first is where all of its kind begin, the others come in another order for each. */
const TAUGHT = {
  raider: 'wpn.melee str.fury dex.reaction cha.fear', slinger: 'wpn.ranged dex.mobility wpn.throwing dex.precision', brute: 'str.might str.fury str.giant-blood con.pain', hexer: 'mag.shadow mag.mind con.venom cha.fear',
  wolfkin: 'dex.power-moves dex.mobility con.blood wpn.unarmed', bearkin: 'str.might con.regeneration str.giant-blood str.grappling', ratling: 'dex.precision dex.reaction con.venom wpn.throwing', croaker: 'con.venom mag.water str.giant-blood dex.mobility', sporeling: 'mag.growth con.venom con.regeneration mag.mind',
  sandscale: 'wpn.melee mag.stone dex.power-moves mag.fire', frosthorn: 'mag.ice str.might dex.power-moves con.armor', cinderling: 'mag.fire str.fury con.pain mag.storm', restless: 'wpn.melee con.armor mag.shadow con.mitigation', mourner: 'mag.shadow mag.sound cha.fear mag.storm', gloomhoot: 'mag.moon str.might mag.shadow dex.power-moves',
  strawman: 'wpn.polearms cha.fear dex.mobility mag.fire', antlered: 'dex.power-moves mag.growth dex.mobility mag.moon', thornbark: 'mag.growth str.giant-blood con.regeneration mag.stone', snapjaw: 'str.grappling con.blood mag.water str.fury', ooze: 'con.venom con.regeneration mag.water str.giant-blood', shellback: 'str.might con.armor con.mitigation mag.water',
  icefur: 'mag.ice str.giant-blood str.might con.endurance', snowhunter: 'wpn.ranged mag.ice dex.precision dex.mobility', wrapped: 'mag.shadow cha.fear con.mitigation con.endurance', djinn: 'mag.light mag.teleporting mag.time dex.mobility', rustguard: 'str.might con.armor mag.fire con.mitigation', digger: 'mag.stone str.might wpn.throwing con.endurance', perched: 'mag.stone dex.power-moves con.armor str.might',
  ashscale: 'mag.fire str.fury wpn.polearms con.armor', boneguard: 'wpn.polearms wpn.melee mag.shadow con.mitigation', hareblade: 'dex.mobility wpn.melee dex.reaction dex.precision', petalwitch: 'mag.growth mag.mind mag.light con.regeneration', leafblade: 'dex.power-moves wpn.melee dex.mobility mag.growth', tusker: 'str.might str.giant-blood dex.power-moves con.endurance',
  stalker: 'dex.precision wpn.unarmed con.blood dex.mobility', mossback: 'str.giant-blood con.venom con.regeneration mag.growth', capbrute: 'str.might con.venom mag.growth con.regeneration', shardguard: 'mag.moon mag.stone con.armor mag.mind', nightfang: 'mag.shadow con.blood dex.power-moves cha.fear', gravecaller: 'mag.shadow mag.summoning cha.fear mag.sound', meddler: 'wpn.improvising wpn.throwing mag.storm dex.mobility',
  rocky: 'mag.stone str.might con.armor str.giant-blood', rockgiant: 'mag.stone str.might str.giant-blood con.armor',
  oldpetal: 'mag.growth mag.light con.regeneration str.giant-blood', oldreaper: 'mag.fire cha.fear wpn.polearms str.fury', oldivory: 'str.might str.giant-blood con.endurance dex.power-moves', oldcap: 'con.venom mag.growth mag.mind con.regeneration', oldbarrow: 'mag.shadow wpn.melee con.armor cha.fear', oldhorn: 'mag.ice str.might dex.power-moves con.armor',
  olddune: 'mag.stone wpn.ranged str.fury mag.fire', oldember: 'mag.fire str.fury con.armor mag.storm', oldstraw: 'cha.fear wpn.polearms mag.storm mag.shadow', oldbark: 'mag.growth mag.stone con.regeneration str.giant-blood', oldjaw: 'con.venom str.grappling mag.water con.blood',
  shroomlair: 'con.venom mag.growth mag.mind con.regeneration', grottolair: 'mag.water mag.sound str.giant-blood con.venom', icelair: 'mag.ice mag.stone con.armor mag.storm', crystallair: 'mag.moon mag.sound mag.stone mag.mind', goldlair: 'str.might con.armor mag.fire mag.light', firelair: 'mag.fire str.might con.armor mag.storm', cryptlair: 'mag.shadow mag.ice wpn.melee cha.fear', tomblair: 'mag.light mag.shadow con.venom mag.time',
  denlair: 'str.might str.fury con.regeneration str.giant-blood', rimelair: 'mag.ice mag.storm mag.mind con.mitigation', drakelair: 'mag.fire dex.power-moves str.fury con.armor', foremanlair: 'mag.stone str.might con.endurance mag.fire', drownedlair: 'mag.water str.grappling con.blood con.armor', rotlair: 'con.venom mag.growth mag.shadow con.regeneration', oraclelair: 'mag.mind mag.shadow mag.moon cha.fear', ravenlair: 'mag.shadow mag.sound mag.storm mag.teleporting', jackallair: 'mag.light wpn.polearms cha.conviction mag.shadow',
};
/** What any of them may turn to when they know their own paths. */
const ANY = 'str.might str.fury str.giant-blood str.grappling dex.reaction dex.power-moves dex.mobility con.mitigation con.regeneration con.armor con.endurance con.pain con.blood cha.leadership cha.conviction wis.survival wpn.unarmed wpn.shields wpn.melee mag.time mag.moon'.split(' ');

// Who answers when one of them calls for help with an ability
const COMES = { wolf: 'wolfkin', fox: 'leafblade', bear: 'bearkin', squire: 'raider', guardian: 'rocky', elemental: 'cinderling', raised: 'boneguard', shade: 'nightfang', tree: 'thornbark', sprout: 'sporeling', spirit: 'sporeling', ghost: 'restless', beast: 'bearkin', deep: 'croaker', owl: 'gloomhoot', image: null };
/** Those who call their own people: the old ones of their own kind, and whoever follows them. */
const OWN = { ghost: true, squire: true };
// What an ability that holds or weakens foes does to a hero. Much shorter, so that nobody has to watch their own fight.
const DOES = { stun: 'root', sleep: 'root', root: 'root', lift: 'root', slow: 'ice', fear: 'ice', weak: 'weak', blind: 'soft', soft: 'soft', charm: 'soft', silence: 'hush', venom: 'poison', burn: 'fire', bleed: 'blood' };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), tenth = (v) => Math.round(v * 10) / 10;
function doesTo(m) {
  const out = {}; for (const [k, v] of Object.entries(m.fx ?? {})) { const to = DOES[k]; if (k === 'push' || k === 'pull') out.push = k === 'push' ? Math.min(12, 5 + v) : -7; else if (to) out[to] = tenth(Math.max(out[to] ?? 0, to === 'root' ? clamp(v * 0.5, 0.5, 1) : clamp(v * 0.6, 1.5, 4))); }
  return Object.keys(out).length ? out : null;
}
const REACHES = /^(mag|wis|cha|int|cra)\.|^wpn\.(ranged|throwing)|^con\.venom/;
/**
 * An ability the way a foe uses it: [move, share of its usual damage, wait, rest, reach, more], or null if it would make no sense for one.
 * Foes give a warning before every one of them, so that it can be dodged.
 */
function translate(a) {
  const m = MOVES.get(a.id); if (!m?.do || m.form || m.mount || m.revive || m.hide || m.brew || m.give) return null;
  const fx = doesTo(m), strong = [0, 0.9, 1, 1.1, 1.3][a.tier], hurts = m.dmg > 0, wide = m.r ?? 3, more = { el: m.el, id: a.id, cool: clamp(m.cool ?? 8, 6, 18), ...(fx && { fx }), ...(m.drain && hurts && { drain: true }) }, hit = (share) => (hurts ? share * strong : 0.35);
  if (!hurts && !fx && !['buff', 'heal', 'pet', 'blink'].includes(m.do)) return null;
  switch (m.do) {
    case 'bolt': return m.lob || m.r > 2.5 ? ['pool', hit(0.95), 1, 1.3, 15, { ...more, r: clamp(wide, 2, 3.4) }] : ['shoot', hit(m.n > 1 ? 0.65 : 0.9), 0.7, 1.2, 15, { ...more, n: clamp(m.n ?? 1, 1, 5) }];
    case 'chain': return ['shoot', hit(0.65), 0.75, 1.3, 14, { ...more, n: 3 }];
    case 'nova': return wide > 6.5 ? ['ring', hit(0.9), 1.15, 1.6, clamp(wide + 3, 9, 14), more] : ['slam', hit(1), 0.95, 1.3, clamp(wide, 2.8, 5), more];
    case 'cone': return ['cone', hit(0.95), 0.9, 1.3, clamp(m.r, 4, 8), more];
    case 'line': return ['line', hit(1), 0.95, 1.4, clamp(m.far, 8, 13), more];
    case 'rush': return hurts ? ['charge', hit(1), 0.85, 1.4, clamp(m.far, 8, 13), more] : null;
    case 'leap': return hurts ? ['leap', hit(1.05), 0.75, 1.4, clamp(m.far ?? 9, 8, 13), { ...more, r: clamp(wide, 2, 3.4) }] : null;
    case 'blink': return hurts ? ['leap', hit(0.95), 0.9, 1.4, 12, { ...more, r: clamp(wide, 2, 3), blink: true }] : null;
    case 'strike': return REACHES.test(a.id) || m.far > 5 ? ['pool', hit(0.95), 0.85, 1.3, 13, { ...more, r: clamp(m.r ?? 1.5, 1.5, 3) }] : ['bite', hit(1.15), 0.7, 1.1, 2.4, more];
    case 'zone': case 'rain': return hurts ? ['pool', hit(0.55), 1.1, 1.5, 13, { ...more, r: clamp(wide, 2, 3.2), time: clamp(m.time ?? 3, 2, 4.5), ...(m.do === 'rain' && { n: 3 }) }] : null;
    case 'pet': { const kind = COMES[m.pet]; return kind ? ['call', 0, 1.2, 2, 30, { ...more, cool: 18, kind, n: 1, ...(OWN[m.pet] && { own: true, ghost: m.pet === 'ghost' }) }] : null; }
    case 'heal': return m.heal > 0 ? ['mend', 0, 1.3, 1.2, 99, { ...more, cool: clamp(m.cool, 12, 24), share: clamp(0.08 + m.heal / 500, 0.1, 0.22), ...(m.all && { all: true }) }] : null;
    case 'buff': {
      const s = m.self ?? {}, guard = clamp((s.guard ?? 0) + (s.armor ?? 0) * 0.04 + (s.dodge ?? 0) + (m.shield || m.blocks ? 0.4 : 0), 0, 0.5), might = clamp((s.might ?? 0) + (s.melee ?? 0) * 0.5 + (s.spell ?? 0) + (s.ranged ?? 0) + (m.next ?? 0) * 0.3, 0, 0.4), speed = clamp((s.speed ?? 0) * 0.7, 0, 0.35), quick = clamp(s.quick ?? 0, 0, 0.3);
      if (guard + might + speed + quick < 0.12) return null;
      return ['boon', 0, 0.9, 0.5, 99, { ...more, cool: clamp(m.cool, 14, 30), time: clamp(m.time ?? 6, 4, 8), guard, might, speed, quick, ...(m.all && { all: true }) }];
    }
  }
  return null;
}
const SELF = ['boon', 'mend', 'call'];

// What a passive ability is worth to a foe: [how much it takes, how hard it hits, how fast it is, how soon it strikes again]
const WORTH = { hp: [0.006], guard: [1], armor: [0.02], ward: [0.003], dodge: [0.7], regen: [0.05], eproof: [0.25], wideproof: [0.2], shotproof: [0.2], aura: [0.5], melee: [0, 0.6], ranged: [0, 0.6], spell: [0, 0.6], might: [0, 1], crit: [0, 0.6], auraMight: [0, 0.5], finish: [0, 0.2], first: [0, 0.15], speed: [0, 0, 0.7], quick: [0, 0, 0, 1], cool: [0, 0, 0, 1] };
const MOST = [0.45, 0.35, 0.18, 0.25], KEYS = ['tough', 'might', 'pace', 'quick'];
function worth(m) { const out = [0, 0, 0, 0]; if (!m || m.do) return null; for (const k in WORTH) if (m[k] > 0) WORTH[k].forEach((v, i) => { out[i] += v * m[k]; }); return out.some((v) => v > 0) ? out : null; }

const cached = (make) => { const made = new Map(); return (...key) => { const k = key.join('|'); if (!made.has(k)) made.set(k, make(...key)); return made.get(k); }; };
const actives = cached((id) => translate(abilityOf(id))), passives = cached((id) => worth(MOVES.get(id))), gifts = cached((id) => worth(GIFTS[id]));
const abilityOf = (id) => PATHS.get(id.slice(0, id.lastIndexOf('.'))).abilities.find((a) => a.id === id);
/** Whether an ability does anything for a foe. kind: for this one, which has nothing to do with the elements of others. */
export const suits = (id, kind) => !!((kind && actives(id) && !fitsFoe(kind, actives(id)[5].el) ? null : actives(id)) ?? passives(id));

/** Foes of one kind do not all learn the same. Which way one goes, from its id, which is the same on every computer. */
export const WAYS = 4;
export const wayOf = (id = '') => { let h = 7; for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0; return ((h ^ (h >>> 7)) >>> 0) % WAYS; };

const TOP_COST = 6 * 21 ** 2 + HEAD;
/** Everything one of them learns, in order: what it knows at a level is the first part of this, so it only ever learns more. */
const course = cached((kind, way) => {
  let seed = (wayOf(kind) + 1) * 7919 + way * 104729; for (const c of kind) seed = (seed * 33 + c.charCodeAt(0)) >>> 0;
  const rand = () => { seed = (seed + 0x6d2b79f5) >>> 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const shuffle = (l) => { for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; }, [first, ...rest] = TAUGHT[kind].split(' '), own = [first, ...shuffle(rest)], paths = [...own, ...shuffle(ANY.filter((p) => !own.includes(p))), ...shuffle([...PATHS.keys()].filter((p) => !/^(mag|cra)\./.test(p) && !ANY.includes(p) && !own.includes(p)))].filter((p) => !p.startsWith('mag.') || PATHS.get(p).abilities.some((a) => actives(a.id) && MOVES.get(a.id).el && !['steel', 'force', 'gold'].includes(MOVES.get(a.id).el) && fitsFoe(kind, MOVES.get(a.id).el))).map((p) => PATHS.get(p)), active = (id) => (suits(id, kind) ? actives(id) : null), pupil = { owned: [] }, out = [];
  let spent = 0, fights = false; const price = spender();
  for (const [path, most] of [...paths.map((p) => [p, 9]), ...paths.map((p) => [p, 14])]) for (let n = path.abilities.filter((a) => pupil.owned.includes(a.id)).length; n < most && spent < TOP_COST; n++) { // what leads to something useful has to be bought too, as by anyone
    const can = path.abilities.filter((a) => canLearn(pupil, a) && (suits(a.id, kind) || path.abilities.some((b) => b.needs === a && suits(b.id, kind)))); if (!can.length) break;
    const weigh = can.map((a) => (active(a.id) ? 3 : passives(a.id) ? 2 : 0.7) * (a.mastery ? 0.6 : 1) * (fights || !(active(a.id) || path.abilities.some((b) => b.needs === a && active(b.id))) ? 1 : 6)); let r = rand() * weigh.reduce((s, v) => s + v, 0), i = 0; while ((r -= weigh[i]) > 0 && i < can.length - 1) i++;
    pupil.owned.push(can[i].id); fights ||= !!active(can[i].id); spent = price(can[i]); out.push([can[i], spent]);
  }
  return out;
});

/** How many abilities with a button of their own, so to say, it uses at a level. Heroes have six too. */
export const slotsAt = (level, boss) => (level < 2 ? 0 : clamp(1 + Math.floor((level + (boss ? 2 : 0)) / 4), 1, 6));
/**
 * What a foe knows at a level: { owned: ids, spent: XP, level, moves: abilities it uses, as in foes.js, tough, might, pace, quick: what the others bring }.
 * It buys until it has spent what a hero of that level has.
 */
/** What one that learns nothing knows: the boss at the end of a world has only what it was born with. */
const UNTAUGHT = (level) => ({ owned: [], spent: 0, level, moves: [], others: [], tough: 0, might: 0, pace: 0, quick: 0 });
export const loadoutOf = cached((kind, level, way) => {
  if (!TAUGHT[kind]) return UNTAUGHT(level);
  const f = foeById(kind), list = course(kind, way), need = level > 1 ? 6 * (level - 1) ** 2 + HEAD : 0, n = need ? list.findIndex(([, spent]) => spent >= need) + 1 || list.length : 0, known = list.slice(0, n).map(([a]) => a), owned = known.map((a) => a.id), sum = [0, 0, 0, 0];
  const usual = f.moves.filter((m) => m[1] > 0), base = usual.reduce((s, m) => s + m[1], 0) / usual.length, moves = [], kinds = {}, slots = slotsAt(level, f.boss || f.big), own = TAUGHT[kind].split(' '), rank = (a) => a.tier + (own.includes(a.path.id) ? 1.5 : 0);
  for (const a of [...known].sort((p, q) => rank(q) - rank(p))) { // the best of what it knows, of its own paths first, but not five of one sort
    const t = suits(a.id, kind) ? actives(a.id) : null; if (!t || moves.length >= slots) continue; const sort = SELF.includes(t[0]) ? 'self' : t[0]; if ((kinds[sort] ?? 0) >= (sort === 'self' ? Math.ceil(slots / 3) : 2) || (sort === 'self' && !moves.length && slots > 1)) continue;
    kinds[sort] = (kinds[sort] ?? 0) + 1; const big = (f.scale ?? 1) ** 0.5, [move, share, wait, rest, reach, more] = t;
    moves.push([move, tenth(share * base), wait, rest, move === 'slam' || move === 'bite' ? tenth(reach * big) : move === 'cone' && f.far ? 12 : reach, more]); // those who keep away sweep further
  }
  if (!moves.length) { const a = known.find((q) => actives(q.id) && suits(q.id, kind)); if (a) { const [move, share, wait, rest, reach, more] = actives(a.id); moves.push([move, tenth(share * base), wait, rest, reach, more]); } }
  for (const id of owned) passives(id)?.forEach((v, i) => { sum[i] += v; });
  for (const id of wayTo(owned)) gifts(id)?.forEach((v, i) => { sum[i] += v; }); // what every choice on the way gives
  const spent = spentOn({ owned });
  return { owned, spent, level: levelOf({ owned }), moves, others: owned.filter((id) => !(actives(id) && suits(id, kind)) && passives(id)), ...Object.fromEntries(KEYS.map((k, i) => [k, MOST[i] * (1 - Math.exp(-sum[i] / MOST[i]))])) };
});

// How much stronger foes get, level by level. Heroes grow fastest in their first levels, so foes do too. tools/fights.mjs works out how long fights take and what they cost: the aim is that both stay close to what they are at level 2. Level 1 is easier, because nobody has learned anything yet. Blows of the big ones grow less, or two of them would be the end of a hero who knows only spells.
//   at these levels, how many times what it takes at level 1, and how many times harder it hits
const GROWS = [[1, 0.85, 0.75], [2, 1.3, 1.15], [3, 2.3, 2], [5, 3.6, 2.7], [7, 5.3, 3.5], [10, 8.3, 4.4], [14, 11.5, 5.7], [20, 13.5, 6.2]];
const grown = (level, k) => { level = Math.min(level, TOP); const i = Math.max(1, GROWS.findIndex(([l]) => l >= level)), a = GROWS[i - 1], b = GROWS[i]; return a[k] + (b[k] - a[k]) * clamp((level - a[0]) / (b[0] - a[0]), 0, 1); };
/** How much more a foe can take for every further hero near it. From level 4 on it takes about as much longer as they are faster together. */
const shared = (level) => 0.55 + 0.12 * clamp(level - 1, 0, 3);
/** Heroes reach the end of a world with two levels less than they once did, and fewer abilities. The boss there has come down with them, in health and in how hard it hits. */
const SMALLER = 0.87, SOFTER = 0.74; // its health and its blows. Played through with heroes of level 7, who have less to lose than those it was first made for
/** How much a foe can take, with so many players near, and how many times harder it hits than at level 1. id: which one it is, or the way it went. */
export const healthOf = (kind, level, players = 1, id = '') => Math.round(foeById(kind).hp * grown(level, 1) * (1 + loadoutOf(kind, level, typeof id === 'number' ? id : wayOf(id)).tough) * (foeById(kind).world ? SMALLER * crowdOf(players) : 1 + shared(level) * (players - 1)));
export const hurtsOf = (kind, level, way = 0, players = 1) => grown(level, 2) ** (foeById(kind).big || foeById(kind).boss ? 0.85 : 1) * (foeById(kind).world ? SOFTER : 1 + 0.12 * clamp(level - 1, 0, 3) * (players - 1)) * (1 + loadoutOf(kind, level, way).might);
/** How much sooner foes strike again: a little from level 3 on, and more if they have several heroes to deal with, who share the blows. */
export const hasteOf = (level, players = 1) => clamp((level - 1) * 0.1, 0, 0.9) + 0.1 * clamp(level - 1, 0, 3) * (players - 1);
/** How many players a foe was made for, from how much it can take. */
export const playersFor = (kind, level, most, id) => (foeById(kind).world ? 1 + CROWD.reduce((best, c, i) => { const off = (k) => Math.abs(most / healthOf(kind, level, 1, id) - CROWD[k]); return off(i) < off(best) ? i : best; }, 0) : clamp(Math.round(1 + (most / healthOf(kind, level, 1, id) - 1) / shared(level)), 1, 5));

// ---------------------------------------------------------------- What beating one is worth
/** XP for a fight against one of the own level: about 1 for a beginner, 4 for the strongest, and more for the big ones. */
export const xpOf = (kind, level) => { const f = foeById(kind), one = Math.min(3.8, 0.85 + 0.24 * (level - 1)); return f.world ? 20 + one * 8 : f.boss ? 7 + one * 3 : f.big ? 3 + one : one; };
const TEACHES = [0, 0.25, 0.5, 0.75, 1, 1, 1, 1.2, 1.5]; // four or more below, three, two, one below, the same, one above, two, three, four or more above
/** How much of that somebody learns from it: the full amount at their own level or one above, more above that, and nothing from those far below. */
export const learnsFrom = (hero, foe, top = 20) => TEACHES[clamp(foe - Math.min(hero, top), -4, 4) + 4];
/** How much of all XP, from foes and from work, a hero of such a level gets. The first level goes by quickly, and from then on each takes longer. */
const PACE = [1, 0.34, 0.31, 0.29, 0.27, 0.25, 0.25, 0.25, 0.25, 0.25];
export const paceAt = (level) => PACE[clamp(level, 1, PACE.length) - 1];
/** The same for a hero. XP that is not spent yet counts, so that nobody learns faster by saving it up. */
export const paceOf = (hero) => paceAt(levelFor(spentOn(hero) + hero.xp));
/** The XP that a finished job of a land gives a hero of such a level. It fades like that for foes, and is never more than what was promised. Trials, and jobs from before lands had levels, always give all of it. */
export const teaches = (j, hero) => (j.section === undefined || !j.level ? j.xp : j.xp * Math.min(1, learnsFrom(hero, j.level, 20)));
