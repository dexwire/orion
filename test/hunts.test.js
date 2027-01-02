// Nobody waits to finish a quest: what a land has, and what comes back early when a job runs short.
import test from 'node:test';
import assert from 'node:assert/strict';
import { act } from '../src/net/logic.js';
import { makeTables } from '../src/net/local.js';
import { NEED, FINDS, AGAIN } from '../src/rules/finds.js';
import { membersOf } from '../src/rules/foes.js';
import { EARLY, DEEP, MANY, SOME, backOf, cleared, counts, eased, missing, needOf, plenty, prey, refill, spent } from '../src/rules/hunts.js';
import { readHero } from '../src/rules/hero.js';
import { LANDS, QUESTS } from '../src/rules/sections.js';
import { createLand } from '../src/world/land.js';

const START = 1e9, ZONE = (world) => `${world}/land`;
function alone() {
  const db = makeTables(), clock = { now: START }, go = (kind, data) => act({ who: 'A', sure: true, now: clock.now, random: () => 0.5, db }, kind, data);
  go('signup', { name: 'Ann' }); go('newHero', { name: 'Ann', look: { kind: 'fox' } }); go('newWorld', { name: 'Home', seed: 'abc' }); const world = [...db.worlds.rows.keys()][0], row = () => [...db.heroes.rows.values()][0];
  go('enter', { world, zone: 'land', hero: row().id }); return { db, clock, go, world, hero: () => JSON.parse(row().data), foe: (id) => db.foes.get(`${ZONE(world)}/${id}`) };
}

test('every land has enough for its quests from the start', () => {
  for (const seed of ['abc', 'one', 7]) {
    const land = createLand(seed);
    for (let s = 0; s < LANDS; s++) {
      const packs = land.packs.filter((p) => p.section === s), biome = land.folk.find((f) => f.role === 'keeper' && f.section === s).biome, wild = packs.flatMap((p) => membersOf(p)).filter((m) => counts({ kind: 'wild', zone: biome }, { foe: m.kind })).length, finds = {};
      for (const f of land.finds) if (!f.cave && f.section === s) finds[f.kind] = (finds[f.kind] ?? 0) + 1;
      const hunts = [...new Set(packs.filter((p) => !p.lord).map((p) => membersOf(p)[0].kind))].filter((k) => plenty(packs).has(k)), gather = Object.keys(finds).some((k) => finds[k] >= NEED[FINDS[k].tier]);
      assert.ok(wild >= MANY, `${seed}, land ${s}: ${wild} in the wild`); assert.ok(gather, `${seed}, land ${s}: something to gather`);
      assert.ok(Math.min(2, hunts.length) + 2 + packs.some((p) => p.lord) + land.dungeons.some((d) => d.section === s) >= QUESTS, `${seed}, land ${s}: ${hunts}`);
    }
    for (const d of land.caves) assert.ok(d.cave.packs.flatMap((p) => membersOf(p)).length >= DEEP, `${seed} ${d.id}`);
  }
});

test('foes are called back only for a job that would run short, and only where it asks for them', () => {
  const pack = (id, section, kind, n) => ({ id, section, members: Array.from({ length: n }, (_, i) => ({ id: `${id}.${i}`, kind })) }), packs = [pack('p1', 0, 'raider', 4), pack('p2', 0, 'raider', 4), pack('p3', 1, 'raider', 4), pack('p4', 0, 'hexer', 2)], dead = new Set(['p1.0', 'p1.1', 'p3.0', 'p4.0']), is = (id) => dead.has(id);
  const job = { kind: 'raider', zone: '', section: 0, have: 0, need: 6 }, ids = (j, open) => [...missing([j], packs, is, open)].sort(); assert.deepEqual(ids(job), [], 'six are left'); dead.add('p1.2'); assert.deepEqual(ids(job), ['p1.0', 'p1.1', 'p1.2']);
  assert.deepEqual(ids({ ...job, have: 1 }), [], 'five will do'); assert.deepEqual(ids({ ...job, have: 6 }), []); assert.deepEqual(ids({ kind: 'gather', zone: 'apple', have: 0, need: 8 }), []); assert.deepEqual(ids({ kind: 'spy', zone: 'p4', deed: 'spy.p4', have: 0, need: 1 }), [], 'one is still there'); dead.add('p4.1'); assert.deepEqual(ids({ kind: 'spy', zone: 'p4', deed: 'spy.p4', have: 0, need: 1 }), ['p4.0', 'p4.1']);
  assert.deepEqual(ids({ ...job, section: undefined }, (s) => s === 1), ['p3.0'], 'nobody behind a wall');
  const den = [{ id: 'd3r5', section: 2, members: [{ id: 'd3r5.0', kind: 'icelair' }] }]; assert.deepEqual([...missing([{ kind: 'boss', zone: 'd3', section: 2, have: 0, need: 1 }], den, () => true)], ['d3r5.0']);
});

test('a fallen foe stands up early only when asked, and not at once', () => {
  const { go, clock, foe } = alone(), claim = (early) => go('claim', { list: [{ id: 'p1.0', kind: 'raider', level: 2, state: '[5,0,5,0,0]', ...(early && { early }) }] }); claim(); go('hit', { list: [['p1.0', 4000]] }); assert.equal(foe('p1.0').dead, START + backOf('raider', 'p1.0'));
  clock.now += EARLY - 1; claim(true); assert.ok(foe('p1.0').dead, 'too soon'); clock.now += 1; claim(); assert.ok(foe('p1.0').dead, 'nobody needs it'); claim(true); assert.equal(foe('p1.0').dead, 0); assert.equal(foe('p1.0').hp, foe('p1.0').most);
});

test('what is carried counts for gathering, and what is missing grows back at once', () => {
  const { go, clock, hero, world } = alone(), kind = 'sunpetal', need = NEED[FINDS[kind].tier], spots = Array.from({ length: need + 1 }, (_, i) => `g${i}`), pick = (id) => { clock.now += 1000; go('gather', { id, kind }); }, ask = (section) => go('bounty', { kind: 'gather', zone: kind, name: 'x', level: 1, section, spots });
  for (const id of spots.slice(0, 4)) pick(id); go('trade', { kind }); const had = hero().stock?.[kind] ?? 0; ask(0); assert.equal(hero().jobs[0].have, had);
  const gone = Object.keys(hero().picked[world]), left = spots.filter((id) => !gone.includes(id)); assert.ok(left.length + had >= need); for (const id of left.slice(0, need - had)) pick(id);
  assert.ok(clock.now - START < AGAIN.find * 60e3); const held = hero().stock[kind]; ask(1); assert.equal(hero().jobs[1].have, held - hero().jobs[0].have, 'nothing counts twice'); go('payday', { id: hero().jobs[0].id }); assert.equal(hero().stock[kind] ?? 0, held - need);
});

test('a dungeon starts over once its lord has fallen, and not while it still rules', () => {
  const land = createLand('abc'); for (const d of land.caves) {
    const packs = d.cave.packs.map((p) => ({ ...p, members: membersOf(p) })), all = packs.flatMap((p) => p.members.map((m) => m.id)), lords = packs.filter((p) => p.boss), last = (lords.length ? lords : packs.filter((p) => p.lord)).flatMap((p) => p.members.map((m) => m.id)); assert.ok(last.length, d.id);
    assert.deepEqual(cleared(packs, (id) => !last.includes(id)), [], `${d.id}: the lord is still there`); assert.deepEqual(cleared(packs, () => true), all); assert.deepEqual(cleared(packs, (id) => last.includes(id)), last);
  }
});

test('what was taken back once can be stolen again for the next job', () => {
  const { go, clock, hero } = alone(), id = 'd1l2'; go('bounty', { kind: 'steal', zone: id, name: 'x', level: 1 }); go('loot', { id, level: 1 }); go('payday', { id: hero().jobs[0].id }); clock.now += 30e3; assert.throws(() => go('loot', { id, level: 1 }));
  go('bounty', { kind: 'steal', zone: id, name: 'x', level: 1 }); go('loot', { id, level: 1 }); assert.equal(hero().jobs[0].have, 1);
});

test('who falls in a dungeon stays down until its land is empty, and then a cleared one is full', () => {
  const pack = (id, kind, more) => ({ id, section: 2, ...more, members: [0, 1].map((i) => ({ id: `${id}.${i}`, kind })) }), packs = [pack('d3r1', 'rocky'), { id: 'd3r5', section: 2, boss: true, members: [{ id: 'd3r5.0', kind: 'icelair' }] }], down = new Map([['d3r1.0', 900], ['d3r1.1', 100]]), until = (id) => down.get(id) ?? 0, dead = (id) => until(id) > 0;
  assert.deepEqual(refill(packs, until, null, 500), ['d3r1.1'], 'not cleared: only who has been gone for long'); assert.deepEqual(refill(packs, until, new Set(['d3r1.0']), 500), ['d3r1.0', 'd3r1.1']); down.set('d3r5.0', 900); assert.deepEqual(refill(packs, until, null, 500), ['d3r1.0', 'd3r1.1', 'd3r5.0']);
  const job = { kind: 'boss', zone: 'd3', have: 0, need: needOf('boss') }; assert.ok(spent(job, packs, dead, undefined, () => false)); assert.ok(!spent(job, packs, dead, undefined, () => true), 'on its way'); down.delete('d3r5.0'); assert.ok(!spent(job, packs, dead, undefined, () => false));
});

test('a hunt asks for less when others were beaten before it or for another one', () => {
  const pack = (id, kind, n) => ({ id, section: 0, members: Array.from({ length: n }, (_, i) => ({ id: `${id}.${i}`, kind })) }), packs = [pack('p1', 'raider', 4), pack('p2', 'raider', 4), pack('d1r2', 'raider', 5)], down = new Set(), dead = (id) => down.has(id), job = (have, more) => ({ kind: 'raider', zone: '', section: 0, have, need: SOME, ...more });
  assert.equal(prey(job(0), packs, dead).much, 8, 'those in a dungeon do not count while there are some on the hills'); assert.equal(eased(job(0), packs, dead), null);
  for (const id of ['p1.0', 'p1.1', 'p1.2', 'p1.3', 'p2.0']) down.add(id); assert.equal(eased(job(0), packs, dead), 3); assert.equal(eased(job(1), packs, dead), null, 'three are enough for the other three'); for (const id of ['p2.1', 'p2.2', 'p2.3']) down.add(id);
  assert.equal(eased(job(1), packs, dead), 0, 'the last of them: done'); assert.equal(eased(job(0), packs, dead), null); assert.equal(missing([job(0)], packs, dead).size, 8, 'nobody is left and nothing was done: they come back'); assert.equal(eased({ kind: 'boss', zone: 'd1', have: 0, need: 1 }, packs, dead), null);
  const { go, db, hero } = alone(); go('bounty', { kind: 'raider', name: 'x', level: 1, section: 0 }); assert.equal(hero().jobs[0].need, SOME); go('ease', { id: hero().jobs[0].id, left: 2 }); assert.equal(hero().jobs[0].need, 2); go('ease', { id: hero().jobs[0].id, left: 9 }); assert.equal(hero().jobs[0].need, 2, 'never more');
  go('bounty', { kind: 'hexer', name: 'x', level: 1, section: 0, left: 1 }); assert.equal(hero().jobs[1].need, 1); go('bounty', { kind: 'gather', zone: 'sunpetal', name: 'x', level: 1, section: 0 }); assert.throws(() => go('ease', { id: hero().jobs[2].id, left: 0 }), /no hunt/);
  const row = [...db.heroes.rows.values()][0], h = JSON.parse(row.data); h.jobs = [{ id: 'j7', kind: 'wild', zone: 'forest', have: 9, need: 14 }, { id: 'j8', kind: 'raider', zone: '', have: 1, need: 8 }]; assert.deepEqual(readHero(JSON.stringify(h)).jobs.map((j) => [j.have, j.need]), [[MANY, MANY], [1, SOME]], 'those who have one already too');
});
