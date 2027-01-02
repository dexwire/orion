// Everything that can be done without a fight, the trials of every path, and what foes are weak against.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { act } from '../src/net/logic.js';
import { makeTables } from '../src/net/local.js';
import { AGAIN, FINDS, GROWS } from '../src/rules/finds.js';
import { FOE_IDS, membersOf } from '../src/rules/foes.js';
import { HITS, LESS, MORE, biteOf, hitOf, mettle, sortOf } from '../src/rules/hits.js';
import { MOVES } from '../src/rules/moves.js';
import { MASTERS, TRIALS, pathsOf, trialOf } from '../src/rules/quests.js';
import { ABILITIES, PATHS } from '../src/rules/traits.js';
import { NODES, trailTo } from '../src/rules/tree.js';
import { canLearn, costOf, derive, levelOf } from '../src/rules/hero.js';
import { createLand } from '../src/world/land.js';

/** One player in a world of their own. */
function alone() {
  const db = makeTables(), clock = { now: 1e9 }, go = (kind, data) => act({ who: 'b', sure: true, now: clock.now, random: () => 0.5, db }, kind, data), hero = () => JSON.parse([...db.heroes.rows.values()][0].data);
  go('signup', { name: 'Ann' }); go('newHero', { name: 'Ann', look: { kind: 'fox' } }); go('newWorld', { name: 'Home', seed: 'abc' }); const world = [...db.worlds.rows.keys()][0]; go('enter', { world, zone: 'land', hero: [...db.heroes.rows.keys()][0] });
  return { db, clock, go, hero, world };
}

test('every foe is weak against something and strong against something else, and every kind of attack matters', () => {
  const weak = {}, strong = {};
  for (const id of FOE_IDS) { const m = mettle(id); assert.ok(m.weak.length && m.strong.length, id); assert.ok(!m.weak.some((k) => m.strong.includes(k)), id); for (const k of m.weak) { assert.equal(biteOf(id, k), MORE); weak[k] = 1; } for (const k of m.strong) { assert.equal(biteOf(id, k), LESS); strong[k] = 1; } }
  for (const k in HITS) assert.ok(weak[k] && strong[k], k);
  for (const m of MOVES.values()) if (m.dmg) assert.ok(HITS[hitOf(m.el, sortOf(m))], m.id);
});

test('every path of the tree has a trial that it can pass, and a master who gives it out', () => {
  assert.deepEqual([...TRIALS].sort(), [...PATHS.keys()].sort()); const given = Object.keys(MASTERS).flatMap(pathsOf); assert.equal(given.length, TRIALS.length);
  for (const [, kin] of Object.values(MASTERS)) assert.ok(readFileSync(new URL('../src/art/character.js', import.meta.url), 'utf8').match(/ORDER = '([^']+)'/)[1].split(' ').includes(kin), kin);
  for (const id of TRIALS) {
    const t = trialOf(id, {}), moves = PATHS.get(id).abilities.map((a) => MOVES.get(a.id)).filter((m) => m?.do); assert.ok(!t.text.includes('{') && t.name.length <= 48, id);
    if (t.deed.startsWith('use.')) assert.ok(moves.length > 1, `${id} has abilities to use`); if (t.deed.startsWith('by.')) assert.ok(moves.some((m) => m.dmg), `${id} can bring somebody down`);
    assert.ok(trialOf(id, { trials: { [id]: 2 } }).need > t.need); assert.equal(trialOf(id, { trials: { [id]: 3 } }), null);
  }
});

test('things to gather, stolen goods and masters in every world, where one can get at them', () => {
  for (const seed of ['orion', '979300048']) {
    const land = createLand(seed); assert.equal(JSON.stringify([land.finds, land.loot]), JSON.stringify([createLand(seed).finds, createLand(seed).loot]));
    assert.ok(land.finds.length > 200 && land.loot.length > 20); assert.equal(new Set([...land.finds, ...land.loot].map((f) => f.id)).size, land.finds.length + land.loot.length); assert.equal(land.folk.filter((f) => f.role === 'master').length, 9);
    for (const f of [...land.finds, ...land.loot]) {
      const at = { x: f.x, y: f.y, z: f.z }, moved = Math.hypot(...['x', 'z'].map((k) => { const p = { ...at }; land.push(p, 0.38, 1.6); return p[k] - f[k]; })); assert.ok(moved < 1.6, `${f.id} is not inside of something`); assert.ok(!land.burns(f.x, f.y, f.z));
      assert.equal(land.under({ ...at })?.id ?? undefined, f.cave, f.id); if (f.kind) assert.ok(GROWS[f.cave ? land.caves.find((d) => d.id === f.cave).kind : f.biome].includes(f.kind));
    }
    for (const d of land.caves) assert.ok(land.finds.filter((f) => f.cave === d.id).length >= 4, `${d.id} has enough to gather`);
  }
});

test('a hero who never fights still grows, by gathering and by what people pay for it', () => {
  const { clock, go, hero, world } = alone(), land = createLand('abc'); let level = levelOf(hero()), minutes = 0;
  for (let round = 0; round < 40; round++) {
    const kind = Object.keys(FINDS).filter((k) => land.finds.filter((f) => f.kind === k && !f.cave).length >= 8)[round % 3], spots = land.finds.filter((f) => f.kind === kind && !f.cave).slice(0, 8);
    go('bounty', { kind: 'gather', zone: kind, name: 'Gather', level: 1 }); for (const f of spots) { clock.now += 20e3; go('gather', { id: f.id, kind }); assert.throws(() => go('gather', { id: f.id, kind }), /grow/); }
    const j = hero().jobs[0]; if (j.have < j.need) for (const f of spots.slice(0, j.need - j.have)) { clock.now += AGAIN.find * 60e3 + 1; go('gather', { id: f.id, kind }); } go('payday', { id: j.id }); clock.now += AGAIN.find * 60e3; minutes += 3;
    for (const a of [...trailTo('wis.survival'), ...trailTo('con.regeneration'), ...(hero().xp > 40 ? NODES.keys() : [])].map((id) => NODES.get(id))) if (a.id !== 'start' && canLearn(hero(), a) && hero().xp) go('learn', { id: a.id });
    for (const a of ABILITIES.values()) if (canLearn(hero(), a) && hero().xp >= costOf(hero(), a) && (a.path.id === 'wis.survival' || a.path.id === 'con.regeneration' || hero().xp > 40)) go('learn', { id: a.id });
  }
  assert.equal(hero().kills, 0); assert.ok(levelOf(hero()) >= level + 4, `level ${levelOf(hero())}`); assert.ok(hero().gold > 500); assert.ok(Object.keys(hero().picked[world]).length < 60, 'forgets what is back');
});

test('stealing, pockets, listening and trials', () => {
  const { db, clock, go, hero, world } = alone(); assert.throws(() => go('bounty', { kind: 'gather', zone: 'gold', name: 'x' }), /asked/); assert.throws(() => go('bounty', { kind: 'trial', zone: 'mag.none' }), /asked/);
  go('claim', { list: [{ id: 'p0.0', kind: 'raider', level: 2 }] }); assert.throws(() => go('pocket', { id: 'p0.0' }), /learned/); assert.throws(() => go('pocket', { id: 'p0.0', asked: true }), /learned/); assert.ok(!derive(hero()).sneak);
  const poor = hero().gold; go('loot', { id: 'l9', level: 2 }); assert.ok(hero().gold > poor, 'anyone can take a bag');
  for (const id of [...trailTo('dex.thieving'), 'dex.thieving.light-touch', 'dex.thieving.palm-it']) { const row = [...db.heroes.rows.values()][0], h = JSON.parse(row.data); h.xp = 20; db.heroes.put({ ...row, data: JSON.stringify(h) }); go('learn', { id }); } assert.ok(derive(hero()).sneak);
  go('bounty', { kind: 'steal', zone: 'l4', name: 'Take back the cheese', level: 2 }); go('loot', { id: 'l8', level: 2 }); assert.equal(hero().jobs[0].have, 0); go('loot', { id: 'l4', level: 2 }); assert.equal(hero().jobs[0].have, 1); assert.throws(() => go('loot', { id: 'l4' }), /you/); const gold = hero().gold; go('payday', { id: hero().jobs[0].id }); assert.ok(hero().gold > gold);
  go('bounty', { kind: 'spy', zone: 'p3', name: 'Listen', level: 2 }); go('deed', { what: 'spy.p4' }); assert.equal(hero().jobs[0].have, 0); go('deed', { what: 'spy.p3' }); go('payday', { id: hero().jobs[0].id });
  go('bounty', { kind: 'trial', zone: 'dex.thieving' }); go('claim', { list: [{ id: 'p1.0', kind: 'raider', level: 2 }, { id: 'p1.1', kind: 'raider', level: 2 }] }); go('pocket', { id: 'p1.0' }); assert.throws(() => go('pocket', { id: 'p1.0' }), /nothing left/); go('pocket', { id: 'p1.1' }); assert.equal(hero().jobs[0].have, 2); assert.throws(() => go('pocket', { id: 'p9.0' }), /nobody/);
  go('bounty', { kind: 'trial', zone: 'cha.persuasion' }); for (const of of ['a', 'b', 'a']) go('deed', { what: 'talk', n: 1, of }); assert.equal(hero().jobs[1].have, 2, 'each one only once');
  go('bounty', { kind: 'trial', zone: 'mag.fire' }); go('deed', { what: 'by.mag.ice' }); go('deed', { what: 'by.mag.fire', n: 999 }); const j = hero().jobs[2]; assert.equal(j.have, j.need); go('payday', { id: j.id }); assert.equal(hero().trials['mag.fire'], 1); go('bounty', { kind: 'trial', zone: 'mag.fire' }); assert.equal(hero().jobs[2].need, 16);
  for (const id of [...trailTo('cha.persuasion'), 'cha.persuasion.friendly-face', 'cha.persuasion.good-first-word']) { const row = [...db.heroes.rows.values()][0], h = JSON.parse(row.data); h.xp = 40; db.heroes.put({ ...row, data: JSON.stringify(h) }); try { go('learn', { id }); } catch (e) { if (!h.nodes.includes(id)) throw e; } }
  go('claim', { list: [{ id: 'p2.0', kind: 'raider', level: 9 }] }); const [purse, learnt] = [hero().gold, hero().xp]; go('pocket', { id: 'p2.0', asked: true }); assert.ok(hero().gold > purse && hero().xp > learnt); assert.throws(() => go('pocket', { id: 'p2.0', asked: true }), /nothing left/);
  clock.now += 1e6; go('gather', { id: 'g1', kind: 'prism' }); const had = hero().gold; go('trade', {}); assert.equal(hero().gold, had + 3); assert.deepEqual(hero().stock, {}); assert.ok(world);
});
