// Fights on paper: how long a hero of each level takes for a pack of their own level, and how much health it costs them.
// For several kinds of heroes, against every small foe. `node tools/fights.mjs` prints a table. Run it after any change to what abilities or foes are worth. test/fights.test.js holds the limits.
import { PATHS } from '../src/rules/traits.js';
import { MOVES } from '../src/rules/moves.js';
import { NODES, wayTo } from '../src/rules/tree.js';
import { ARMS } from '../src/rules/arms.js';
import { canLearn, derive, learn, levelOf, newHero } from '../src/rules/hero.js';
import { FOE_IDS, foeById } from '../src/rules/foes.js';
import { WAYS, hasteOf, healthOf, hurtsOf, loadoutOf } from '../src/rules/loadout.js';
import { sortOf } from '../src/rules/hits.js';
import { COMBOS } from '../src/art/shape.js';

/** What each kind of hero learns, path after path: the first eight of each, then the rest. */
export const BUILDS = {
  sword: 'wpn.melee str.might con.armor str.fury con.regeneration dex.power-moves con.endurance', hammer: 'str.might str.giant-blood con.armor con.mitigation str.fury con.endurance', fists: 'wpn.unarmed dex.reaction con.blood con.regeneration dex.power-moves str.fury',
  archer: 'wpn.ranged dex.precision dex.mobility dex.reaction con.endurance wpn.throwing', fire: 'mag.fire int.arcana mag.storm con.regeneration int.spellshaping mag.stone', ice: 'mag.ice con.armor mag.water int.arcana con.endurance mag.moon', shadow: 'mag.shadow mag.mind con.blood int.arcana con.venom cha.fear', healer: 'mag.growth con.regeneration mag.light con.mitigation wis.medicine int.arcana',
  wide: 'dex.mobility wpn.melee mag.fire con.regeneration str.might wis.survival int.tactics cha.fear mag.ice con.armor dex.precision wpn.ranged',
};
const HURTS = [1, 1.2, 1.9], FEW = 8;
/** A hero of this kind who has just reached a level. */
export function heroAt(build, level) {
  const hero = { ...newHero(build, { kind: 'fox' }), xp: 1e6, earned: 1e6 }, paths = BUILDS[build].split(' ').filter((id) => PATHS.has(id)).map((id) => PATHS.get(id)), most = build === 'wide' ? [3, 6, 14] : [FEW, 14];
  for (const top of most) for (const p of paths) {
    for (const id of wayTo([p.abilities[0].id])) if (levelOf(hero) < level) learn(hero, NODES.get(id));
    for (let n = p.abilities.filter((a) => hero.owned.includes(a.id)).length; n < top && levelOf(hero) < level; n++) { const can = p.abilities.filter((a) => canLearn(hero, a)).sort((a, b) => a.tier - b.tier); if (!can.length || !learn(hero, can[0])) break; }
  }
  // on the buttons: what does most
  const good = hero.owned.filter((id) => { const m = MOVES.get(id); return m?.do && !m.move; }), worth = (id) => { const m = MOVES.get(id); return ((m.dmg ?? 0) * (m.hits ?? 1) * (['nova', 'cone', 'line', 'chain', 'zone', 'rain'].includes(m.do) ? 2 : 1) + (m.heal ?? 0) * 0.7 + (m.shield ?? 0) * 0.7 + (m.do === 'buff' ? 25 : 0)) / Math.max(4, m.cool ?? 8); };
  hero.slots = good.sort((a, b) => worth(b) - worth(a)).slice(0, 6); return hero;
}
const SMALL = FOE_IDS.filter((id) => !foeById(id).big && !foeById(id).boss), MANY = { nova: 2, cone: 1.7, line: 1.6, chain: 2, zone: 1.7, rain: 1.7, wall: 1.3, trap: 1.3 };
/**
 * One fight, worked out step by step without luck. foes: kinds. at: their level. heroes: how many fight side by side, all alike.
 * dodges: the share of blows that a player gets out of the way of. Returns { time, lost }: seconds, and how much of all their health the heroes lost, which can be more than one.
 */
export function fight(hero, foes, at, { heroes = 1, dodges = 0.6, way = 0 } = {}) {
  const s = derive(hero), arm = ARMS[s.weapon], combo = COMBOS[s.weapon], sort = arm.far ? 'ranged' : 'melee', buffs = new Map(), stat = (k) => { let v = s[k] ?? 0; for (const b of buffs.values()) v += b.self?.[k] ?? 0; return v; };
  const list = foes.map((kind) => { const k = loadoutOf(kind, at, way), f = foeById(kind), moves = [...f.moves, ...k.moves].filter((m) => m[1] > 0), born = f.moves.filter((m) => m[1] > 0), learned = k.moves.filter((m) => m[1] > 0), mean = (l, i) => l.reduce((n, m) => n + m[i], 0) / l.length, mix = (i) => (learned.length ? 0.4 * mean(moves, i) + 0.6 * mean(learned, i) : mean(born, i)); return { hp: healthOf(kind, at, heroes, way), hits: mix(1) * hurtsOf(kind, at, way, heroes), every: (mix(2) + 0.45 + mix(3) / (1 + k.quick + hasteOf(at, heroes))), t: 1 }; });
  const grow = (kind) => 1 + stat('might') + stat(kind), crit = () => 1 + 0.03 + stat('crit'), strike = (dmg, many) => { dmg *= heroes; for (const f of list.filter((q) => q.hp > 0).slice(0, 3)) { if (many <= 0) break; f.hp -= dmg * Math.min(1, many); many -= 1; } };
  const cools = hero.slots.map(() => 0), dt = 0.05; let t = 0, lost = 0, swing = 0, next = 0, mp = s.mp, busy = 0, shield = 0; const healed = () => s.regen;
  while (list.some((f) => f.hp > 0) && t < 240) {
    t += dt; busy -= dt; mp = Math.min(s.mp, mp + s.mregen * dt); for (const [id, b] of buffs) if ((b.left -= dt) <= 0) buffs.delete(id);
    if (busy <= 0) {
      const i = hero.slots.findIndex((id, n) => { const m = MOVES.get(id); return cools[n] <= t && (m.mp ?? 0) <= mp && (m.dmg || m.self || m.shield || (m.heal && lost > m.heal)); });
      if (i >= 0) { // an ability
        const m = MOVES.get(hero.slots[i]), many = MANY[m.do] ?? (m.r > 2 ? 1.5 : 1), times = m.every && m.time ? Math.min(m.time, 6) / m.every * 0.6 : m.n > 1 && m.do !== 'chain' ? 1 + (m.n - 1) * 0.5 : 1; cools[i] = t + (m.cool ?? 0) * (1 - Math.min(0.6, stat('cool'))) + 0.5; mp -= m.mp ?? 0; busy = 0.5;
        if (m.do === 'pet') strike((m.dmg ?? 0) * s.scale * (1 + stat('petmight')) * Math.min(m.time ?? 10, 10) * 0.6 * (m.n ?? 1), 1); else if (m.dmg) strike(m.dmg * s.scale * (m.hits ?? 1) * times * grow(sortOf(m)) * crit() * 0.85, many);
        if (m.self) buffs.set(m.id, { self: m.self, left: m.time ?? 5 }); if (m.shield) shield = Math.max(shield, m.shield); if (m.heal) lost = Math.max(0, lost - m.heal * (1 + stat('healing')));
      } else { const c = combo[next]; busy = (c.windup + c.active + c.recover * 0.35) / (1 + stat('quick')); strike(s.damage * HURTS[next] * grow(sort) * crit() * 0.85, arm.far ? 1 : next === 2 ? 1.8 : 1.3); next = (next + 1) % 3; }
    }
    for (const f of list) if (f.hp > 0 && (f.t -= dt) <= 0) { f.t += f.every; let d = (f.hits * Math.max(0.15, 1 - stat('guard'))); d = Math.max(1, d - stat('armor')) * (1 - dodges) * (1 - stat('dodge')) / heroes; const took = Math.min(shield, d); shield -= took; lost += d - took; }
    lost = Math.max(0, lost - healed() * dt);
  }
  return { time: t, lost: lost / s.hp };
}
/** The mean over many packs of three. */
export function measure(build, level, more = {}) {
  const hero = heroAt(build, level), all = SMALL.map((id, i) => fight(hero, [id, id, SMALL[(i * 7 + 3) % SMALL.length]], level + (more.above ?? 0), { way: i % WAYS, ...more })), mean = (k) => all.reduce((n, r) => n + r[k], 0) / all.length;
  return { hero, time: mean('time'), lost: mean('lost') };
}
if (import.meta.url === `file://${process.argv[1]}`) {
  const levels = [1, 2, 3, 4, 5, 7, 10, 14, 20], heroes = Number(process.argv[2] ?? 1);
  console.log(`Packs of three, ${heroes} hero${heroes > 1 ? 'es' : ''}: seconds / health lost in percent`); console.log('level'.padEnd(8), ...levels.map((l) => String(l).padStart(9)));
  const sum = levels.map(() => [0, 0]), names = Object.keys(BUILDS);
  for (const b of names) console.log(b.padEnd(8), ...levels.map((l, i) => { const r = measure(b, l, { heroes }); sum[i][0] += r.time; sum[i][1] += r.lost; return `${r.time.toFixed(0)} / ${(r.lost * 100).toFixed(0)}`.padStart(9); }));
  console.log('mean'.padEnd(8), ...sum.map(([a, b]) => `${(a / names.length).toFixed(0)} / ${((b / names.length) * 100).toFixed(0)}`.padStart(9)));
}
