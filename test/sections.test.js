// Lands that open one by one: what it takes, who pays, and that nobody gets past the walls.
import test from 'node:test';
import assert from 'node:assert/strict';
import { act } from '../src/net/logic.js';
import { makeTables } from '../src/net/local.js';
import { LANDS, joined, landOf, QUESTS, landLevel, split, toughOf, wayOn } from '../src/rules/sections.js';
import { FINDS, NEED } from '../src/rules/finds.js';
import { foeById, membersOf } from '../src/rules/foes.js';
import { HEAD, levelFor, levelOf, readHero } from '../src/rules/hero.js';
import { learnsFrom, paceAt, teaches, xpOf } from '../src/rules/loadout.js';
import { worthOf } from '../src/rules/hunts.js';
import { PATHS } from '../src/rules/traits.js';
import { createLand } from '../src/world/land.js';
import { TOWN, touching } from '../src/world/sections.js';

/** Some friends in the world of the first one. */
function together(...names) {
  const db = makeTables(), go = names.map((name) => (kind, data) => act({ who: name, sure: true, now: 1e9, random: () => 0.5, db }, kind, data)), id = (i) => db.players.where('name', names[i])[0].id;
  go.forEach((g, i) => { g('signup', { name: names[i] }); g('newHero', { name: names[i], look: { kind: 'fox' } }); if (i) { g('friend', { name: names[0] }); go[0]('friend', { name: names[i] }); } });
  go[0]('newWorld', { name: 'Home', seed: 'abc' }); const world = [...db.worlds.rows.keys()][0]; const row = (i) => db.heroes.where('account', id(i))[0], hero = (i) => JSON.parse(row(i).data), purse = (i, gold) => db.heroes.put({ ...row(i), data: JSON.stringify({ ...hero(i), gold }) });
  go.forEach((g, i) => g('enter', { world, zone: 'land', hero: row(i).id }));
  /** Takes a job in a land, gets it done, and is paid. */
  const quest = (i, section, kind, zone = '') => { go[i]('bounty', { kind, zone, name: 'x', level: 1, section }); const h = hero(i), j = h.jobs.at(-1); j.have = j.need; db.heroes.put({ ...row(i), data: JSON.stringify(h) }); go[i]('payday', { id: j.id }); return j.gold; };
  return { db, go, world, hero, purse, quest, bought: () => db.marks.get(`${world}/open`)?.value ?? 0, way: () => wayOn(db.marks.get(`${world}/open`)?.value, db.marks.where('world', world)) };
}

test('three different quests of a land, and then half of what they paid opens the next', () => {
  const t = together('Ann'), [go] = t.go; assert.throws(() => go('unlock', { land: 0 }), /Finish 3/);
  let paid = t.quest(0, 0, 'raider'); t.quest(0, 0, 'raider'); assert.equal(t.way().done.length, 1, 'the same one counts once'); t.quest(0, 1, 'hexer'); go('bounty', { kind: 'trial', zone: 'mag.fire', section: 0 }); assert.equal(t.hero(0).jobs[0].section, undefined); go('dropBounty', { id: t.hero(0).jobs[0].id }); assert.equal(t.way().done.length, 1, 'only those of that land');
  paid += t.quest(0, 0, 'wild', 'forest') + t.quest(0, 0, 'gather', 'mooncap'); assert.equal(t.way().price, Math.ceil(paid / 2)); t.quest(0, 0, 'boss', 'd1'); assert.equal(t.way().price, Math.ceil(paid / 2), 'more quests do not make it dearer');
  t.purse(0, 999); assert.ok(!t.way().ready); assert.throws(() => go('unlock', { land: 0 }), /boss/); go('felled', { land: 1 }); assert.ok(!t.way().boss, 'the boss of another land does not help'); go('felled', { land: 0 }); assert.ok(t.way().boss && t.way().ready);
  t.purse(0, t.way().price - 1); assert.throws(() => go('unlock', { land: 0 }), /do not have/); assert.equal(t.bought(), 0); t.purse(0, t.way().price + 5); go('unlock', { land: 0 }); assert.equal(t.hero(0).gold, 5); assert.equal(t.bought(), 1); assert.equal(t.way().done.length, 0); assert.ok(!t.way().boss, 'every land has a boss of its own');
  assert.throws(() => go('unlock', { land: 0 }), /already/); assert.throws(() => go('unlock', { land: 1 }), /Finish/); for (const m of t.db.marks.where('world', t.world)) assert.ok(!/^(did|boss):/.test(m.name));
});

test('friends do the quests together and split what it costs', () => {
  const t = together('Ann', 'Ben', 'Cat'); t.quest(0, 0, 'raider'); t.quest(1, 0, 'raider'); t.quest(1, 0, 'hexer'); t.quest(2, 0, 'wild', 'forest'); t.go[2]('felled', { land: 0 }); const { price } = t.way(); assert.ok(price > 30);
  for (const [i, g] of [[0, 500], [1, 4], [2, 500]]) t.purse(i, g); t.go[1]('unlock', { land: 0 }); assert.equal(t.hero(1).gold, 0, 'who has less gives what they have'); const spent = [0, 2].map((i) => 500 - t.hero(i).gold); assert.ok(Math.abs(spent[0] - spent[1]) <= 1); assert.equal(spent[0] + spent[1] + 4, price); assert.equal(t.bought(), 1);
  assert.deepEqual(split(90, [100, 100, 100]), [30, 30, 30]); assert.equal(split(90, [10, 20]), null); assert.deepEqual(split(0, [0, 3]), [0, 0]); assert.equal(wayOn(LANDS - 1, []).land, null);
});

for (const seed of ['orion', '979300048', '7']) test(`the lands of the world ${seed}: closed ones stay closed, and there is enough to do in every open one`, () => {
  const land = createLand(seed), { sections } = land; assert.equal(sections.list.length, LANDS); let was = 12345; const rand = () => (was = (was * 16807) % 2147483647) / 2147483647;
  const size = 720, half = 360, h = new Float32Array(size * size), of = new Int8Array(size * size); for (let z = 0; z < size; z++) for (let x = 0; x < size; x++) { const k = z * size + x, far = Math.hypot(x - half, z - half) > 326; of[k] = far ? 99 : sections.at(x - half, z - half); h[k] = far ? 0 : land.ground(x - half, z - half); }
  const seen = new Uint8Array(size * size), edge = [(10 + half) * size + half]; seen[edge[0]] = 1; let waiting = []; const near = (x, z) => { for (let i = -2; i < 3; i++) for (let j = -2; j < 3; j++) if (seen[(Math.round(z) + half + j) * size + Math.round(x) + half + i]) return true; return false; };
  for (let k = 0; k < LANDS; k++) {
    sections.set(k);
    // On foot, without ever going through a land that is still closed
    for (const c of waiting) edge.push(c); waiting = []; while (edge.length) { const c = edge.pop(); for (const d of [1, -1, size, -size]) { const o = c + d; if (seen[o] || h[o] - h[c] > 1) continue; if (of[o] > k) { if (of[o] !== 99) waiting.push(c); continue; } seen[o] = 1; edge.push(o); } }
    const keeper = land.folk.find((f) => f.role === 'keeper' && f.section === k); assert.ok(near(keeper.x, keeper.z) && Math.hypot(keeper.x, keeper.z) > TOWN, `the way to the quest giver of ${k}`);
    const packs = land.packs.filter((p) => p.section === k && !p.cave && near(p.x, p.z)), kinds = new Set(packs.filter((p) => !p.giant).map((p) => membersOf(p)[0].kind)), finds = {}; for (const f of land.finds) if (f.section === k && !f.cave && near(f.x, f.z)) finds[f.kind] = (finds[f.kind] ?? 0) + 1;
    const gather = Object.entries(finds).some(([id, n]) => n >= NEED[FINDS[id].tier]), giant = packs.some((p) => foeById(membersOf(p)[0].kind).big); assert.ok(packs.reduce((n, p) => n + membersOf(p).length, 0) >= 10, `foes in ${k}`); assert.ok(gather, `something to gather in ${k}`); assert.ok(Math.min(2, kinds.size) + 1 + gather + giant > QUESTS, `enough to do in ${k}`);
    const { boss, biome } = sections.list[k]; if (k < LANDS - 1) { const p = land.packs.find((q) => q.id === boss.pack); assert.ok(p.section === k && near(p.x, p.z) && p.biome === biome && foeById(p.lord).big, `the boss of ${k}`); assert.equal(land.biomeAt(p.x, p.z), biome); } else assert.ok(!boss);
    // However somebody moves: running, flying, pulled on a line, or from one spot to another at once
    for (let i = 0; i < 12; i++) { const p = { x: 0, y: 5, z: 10 }; let free = { ...p }; const a = rand() * 6.28, v = [0.1, 0.4, 1, 9][i % 4]; for (let n = 0; n < 340 / v; n++) { p.x += Math.cos(a + Math.sin(n * v * 0.02)) * v; p.z += Math.sin(a + Math.sin(n * v * 0.02)) * v; const far = Math.hypot(p.x, p.z); if (far > 330) { p.x *= 330 / far; p.z *= 330 / far; } const by = sections.hold(p, free); assert.ok(sections.isOpen(p.x, p.z), `${k}: nobody gets in`); if (by === null) free = { ...p }; else assert.ok(!sections.open(by)); } }
    for (const line of sections.walls()) for (const [x, z] of line) { let open = 0, shut = 0; for (let i = 0; i < 12; i++) { const q = [x + Math.cos(i * 0.524) * 1.2, z + Math.sin(i * 0.524) * 1.2]; if (sections.isOpen(...q)) open++; else shut++; } assert.ok(open && shut, `a wall of ${k} stands on a border`); }
    if (k) { const p = sections.list[k]; assert.ok(sections.isOpen(p.x, p.z)); }
  }
  for (const [i, next] of touching(sections.list, 330).entries()) for (const o of next) assert.notEqual(sections.list[i].biome, sections.list[o].biome, `${i} and ${o} are not the same`);
  const big = sections.list.map(() => 0); for (const i of of) if (i >= 0 && i < 99) big[i]++; assert.ok(Math.min(...big) > 23000 && Math.max(...big) < 40000, `about as big as each other: ${big}`);
  assert.equal(sections.walls().length, 0); assert.ok(land.caves.every((d) => d.section >= 0 && d.cave.packs.every((p) => p.section === d.section)));
});

test('whoever plays alone starts anew once, and what they do after that is kept', async () => {
  const { createLocal } = await import('../src/net/local.js'), kept = new Map([['orion.alone', JSON.stringify({ heroes: [{ id: 'h1', account: 'p1', name: 'Old', data: '{}', made: 1 }] })], ['orion.settings', '{}']]), store = { getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, v), removeItem: (k) => kept.delete(k) };
  const first = createLocal(store); assert.equal(first.db.heroes.rows.size, 0); assert.ok(!kept.has('orion.alone') && kept.has('orion.settings')); await first.act('signup', { name: 'Traveller' }); await first.act('newHero', { name: 'New', look: { kind: 'fox' } }); first.close();
  const next = createLocal(store); assert.equal([...next.db.heroes.rows.values()][0].name, 'New'); next.close();
});

test('a land gets its level when somebody first comes there, and keeps it', () => {
  const t = together('Ann', 'Bob'), [go] = t.go, level = (i) => t.db.marks.get(`${t.world}/tier:${i}`)?.value, grow = (i, xp) => { const row = t.db.heroes.get(t.db.actors.get([...t.db.actors.rows.keys()][i]).hero), h = JSON.parse(row.data), path = [...PATHS.values()].slice(0, xp).flatMap((p) => p.abilities.map((a) => a.id)); t.db.heroes.put({ ...row, data: JSON.stringify({ ...h, owned: path }) }); return levelOf(t.hero(i)); };
  go('settle', { land: 0 }); assert.equal(level(0), 1 + toughOf(0)); assert.throws(() => go('settle', { land: 1 }), /closed/); assert.throws(() => go('settle', { land: 0.5 }), /closed/);
  const ann = grow(0, 3); assert.ok(ann > 4); go('settle', { land: 0 }); assert.equal(level(0), 1 + toughOf(0), 'it stays'); t.db.marks.put({ id: `${t.world}/open`, world: t.world, name: 'open', value: 3 });
  t.go[1]('settle', { land: 2 }); assert.equal(level(2), Math.round((ann + 1) / 2) + toughOf(2), 'between the two of them'); grow(0, 0); go('settle', { land: 3 }); assert.equal(level(3), level(2), 'never below the one before'); grow(0, 9); go('settle', { land: 1 }); assert.equal(level(1), level(2), 'nor above the one after');
  const marks = {}, fixed = (i) => marks[i] ?? 0; assert.equal(landLevel(3, fixed, [4]), 4 + toughOf(3)); assert.equal(landLevel(LANDS - 1, fixed, [4]), 4 + toughOf(LANDS - 1)); assert.equal(landLevel(LANDS - 1, fixed, [30]), 20); for (let i = 0; i < LANDS; i++) assert.ok(toughOf(i) >= 1, 'everyone feels weak at first');
});

test('a world that had other sections goes on where it was', () => {
  const of = (o) => { const r = joined(Object.entries(o).map(([name, value]) => ({ name, value }))); return r && Object.fromEntries(r.marks.map((m) => [m.name, m.value])); };
  assert.equal(of({ open: 2, 'cleared:d1': 1, 'cleared:old:d1': 1, 'did:2:raider:': 9, 'tier:0': 1, 'boss:2': 1 }), null, 'nothing to do'); assert.equal(landOf(0), 0); assert.equal(landOf(7), LANDS - 1); assert.equal(landOf(0, 17), 0); assert.equal(landOf(16, 17), LANDS - 1); for (const n of [8, 17]) for (let i = 1; i < n; i++) assert.ok(landOf(i, n) >= landOf(i - 1, n));
  assert.deepEqual(of({ 'done:0:raider:': 40, 'rank:0': 1, 'cleared:d3': 2, 'town:watch': 1 }), { 'did:0:raider:': 40, 'tier:0': 1, 'cleared:old:d3': 2 }); assert.deepEqual(of({ 'quest:0:raider:': 40, 'level:0': 1 }), { 'did:0:raider:': 40, 'tier:0': 1 });
  const half = of({ opened: 3, 'rank:0': 1, 'rank:1': 2, 'rank:2': 4, 'rank:3': 5, 'done:3:wild:snow': 30 }); assert.equal(half.open, landOf(3)); assert.equal(half[`did:${half.open}:wild:snow`], 30); for (let i = 1; i <= half.open; i++) assert.ok(half[`tier:${i}`] >= half[`tier:${i - 1}`]); assert.equal(half[`tier:${half.open}`], 5); assert.equal(of({ opened: 7 }).open, LANDS - 1);
  for (const [name, count, was] of [['opened', 8, true], ['lands', 17, undefined]]) {
    const t = together('Ann'), [go] = t.go, row = [...t.db.heroes.rows.values()][0], h = JSON.parse(row.data); h.joined = was; h.jobs = [{ id: 'j1', kind: 'raider', zone: '', world: t.world, section: 5, have: 0, need: 6, gold: 20, xp: 5 }, { id: 'j2', kind: 'trial', zone: 'mag.fire', world: t.world, have: 0, need: 1, gold: 1, xp: 1 }]; t.db.heroes.put({ ...row, data: JSON.stringify(h) }); t.db.marks.put({ id: `${t.world}/${name}`, world: t.world, name, value: 5 });
    for (const say of ['', 'once only']) { go('enter', { world: t.world, zone: 'land', hero: row.id }); assert.equal(t.bought(), landOf(5, count), say); assert.ok(!t.db.marks.get(`${t.world}/${name}`)); } const [j, trial] = readHero(t.db.heroes.get(row.id).data).jobs; assert.equal(j.section, landOf(5, count)); assert.equal(j.have, j.need, 'what it was about is gone, so it counts as done'); assert.equal(trial.have, 0);
  }
});

test('friends who split up learn from each other', () => {
  const t = together('Ann', 'Bob'), { xp } = t.hero(1), had = t.hero(1).gold; t.quest(0, 0, 'raider'); assert.ok(t.hero(1).xp > xp + 2); assert.equal(t.hero(1).gold, had, 'the gold is for whoever did it');
});

test('work in a land far below a hero teaches less and less, and the newest land is always worth it', () => {
  const pay = (hero, level) => teaches({ section: 0, level, xp: 10 }, hero); assert.deepEqual([1, 5, 6, 7, 8, 9, 15].map((h) => pay(h, 5)), [10, 10, 7.5, 5, 2.5, 0, 0]); assert.equal(teaches({ xp: 10, level: 1 }, 15), 10, 'trials');
  // somebody who does no more than they have to: three quests in every land, and the foes for them
  let xp = HEAD; const marks = {}, seen = []; for (let land = 0; land < LANDS; land++) {
    const level = marks[land] = landLevel(land, (i) => marks[i] ?? 0, [levelFor(xp)]), before = xp; for (let q = 0; q < QUESTS; q++) { for (let n = 0; n < 12; n++) xp += xpOf('raider', level) * learnsFrom(levelFor(xp), level) * paceAt(levelFor(xp)); xp += teaches({ section: land, level, xp: worthOf('hunt', level) }, levelFor(xp)) * paceAt(levelFor(xp)); }
    seen.push(level); assert.ok(level >= (seen.at(-2) ?? 1)); assert.ok(learnsFrom(levelFor(xp), level) >= 0.5, `land ${land}, level ${level}, hero ${levelFor(xp)}`); assert.ok(xp > before + 5);
  }
  assert.ok(seen.at(-1) >= seen[0] + 5, seen.join());
});
