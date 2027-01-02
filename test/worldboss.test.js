// The boss at the end of a world: its arena, how the fight scales, where its light burns, and what winning gives.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { act } from '../src/net/logic.js';
import { makeTables } from '../src/net/local.js';
import { foeById } from '../src/rules/foes.js';
import { LOOKS } from '../src/rules/goods.js';
import { healthOf, hurtsOf, playersFor } from '../src/rules/loadout.js';
import { backOf } from '../src/rules/hunts.js';
import { LANDS } from '../src/rules/sections.js';
import { PRIZE, STEADY, TURNS, WON, WORLD_BOSS, beatsOf, burnt, carried, hardened, partOf, poolsOf, resized, scorch } from '../src/rules/worldboss.js';
import { createLand } from '../src/world/land.js';

const boss = foeById(WORLD_BOSS), moves = (name) => boss.moves.filter((m) => m[0] === name);

test('the last land of a world ends in a level, open arena with the boss in it, and keeps enough foes', () => {
  for (const seed of ['abc', 'w2', 'w7']) {
    const land = createLand(seed), { arena: a } = land, last = land.sections.list.length - 1; assert.ok(a, seed); assert.equal(last, LANDS - 1); assert.equal(a.section, last); assert.equal(land.sections.at(a.x, a.z), last, seed);
    for (let i = 0; i < 60; i++) { const d = (i / 60) * a.r, x = a.x + Math.cos(i * 2.4) * d, z = a.z + Math.sin(i * 2.4) * d; assert.ok(Math.abs(land.ground(x, z) - a.y) < 0.05, `${seed} is level`); const p = { x, y: a.y, z }; land.push(p, 0.4, 1.7); assert.ok(Math.hypot(p.x - x, p.z - z) < 0.01, `${seed} is open`); }
    const pack = land.packs.filter((p) => p.lord === WORLD_BOSS); assert.equal(pack.length, 1); assert.equal(pack[0].id, a.pack); assert.equal(pack[0].section, last); assert.ok(!pack[0].giant, 'never what a job asks for');
    const wild = land.packs.filter((p) => !p.cave && p.section === last && p !== pack[0]); assert.ok(wild.length >= 12, `${seed}: ${wild.length}`); assert.ok(wild.every((p) => !a.holds(p, 5)), seed);
  }
});

test('every friend makes it easier: it has more health, but less for each, and hits nobody harder', () => {
  const most = (n) => healthOf(WORLD_BOSS, 12, n, 0), each = (n) => most(n) / n;
  assert.ok(most(2) > most(1) && most(3) > most(2)); assert.ok(each(2) < each(1) * 0.8 && each(3) < each(2) * 0.9);
  for (const n of [1, 2, 3]) { assert.equal(hurtsOf(WORLD_BOSS, 12, 0, n), hurtsOf(WORLD_BOSS, 12, 0, 1)); assert.equal(playersFor(WORLD_BOSS, 12, healthOf(WORLD_BOSS, 12, n, 'end.0'), 'end.0'), n); }
  assert.deepEqual(resized(500, 1000, 1500), [750, 1500]); assert.deepEqual(resized(1, 3000, 1000), [1, 1000]); assert.deepEqual(resized(0, 1000, 1500), [0, 1500]);
});

test('nobody melts it away or wears it down from afar, and it is as dangerous for the strong', () => {
  assert.equal(hardened(0), 1); assert.equal(hardened(STEADY), 1); assert.ok(hardened(STEADY * 3) < 0.4); assert.ok(hardened(STEADY * 1.5, 3) > hardened(STEADY * 1.5), 'friends do not count against each other');
  assert.equal(carried(4), 1); assert.ok(carried(20) < 0.7 && carried(20) > 0.3); assert.ok(scorch(400) > scorch(200)); assert.ok(scorch(400) / 400 < scorch(200) / 200, 'more health still helps');
});

test('it has three parts, and each has attacks of its own', () => {
  assert.deepEqual([1, 0.68, 0.6, 0.35, 0.3, 0].map(partOf), [1, 1, 2, 2, 3, 3]); assert.equal(TURNS.length, 2); assert.equal(moves('night').length, 1);
  for (const part of [1, 2, 3]) assert.ok(boss.moves.filter(([m, , , , , more = {}]) => m !== 'night' && (more.from ?? 1) <= part && (more.to ?? 9) >= part).length >= 5, `part ${part}`);
});

test('every great attack leaves somewhere to stand, close enough to get there in time', () => {
  const RUN = 6.2, LATE = 0.45, cast = { at: [0, 0], yaw: 0.3 };
  for (const m of boss.moves.filter((q) => ['rays', 'corona', 'night'].includes(q[0]))) for (let k = 0; k < 40; k++) {
    const spots = m[0] === 'night' ? poolsOf({ x: 0, z: 0 }, { x: 0, z: 0 }, 20, Math.random) : undefined; if (spots) assert.ok(spots.length >= 2 && spots.every(([x, z]) => Math.hypot(x, z) < 18));
    const beats = beatsOf(m, { ...cast, spots }); let was = 0;
    for (const { at, shape } of beats) {
      assert.ok(at > was, 'one after the other'); was = at; if (k >= 20 && m[0] !== 'night') continue; // from wherever one fights, a few steps are enough
      const a = Math.random() * 7, d = 3 + Math.random() * (m[0] === 'night' ? 6 : 7), x = Math.cos(a) * d, z = Math.sin(a) * d, far = (at - (at > m[2] ? beats[beats.findIndex((b) => b.at === at) - 1].at : 0) - LATE) * RUN; if (m[0] === 'night') { assert.ok(Math.min(...shape.spots.map(([sx, sz]) => Math.hypot(sx - x, sz - z))) - shape.r < far, 'there is time to reach a light'); continue; }
      let near = Infinity; for (let r = 0; r < 20; r += 0.25) for (let i = 0; i < 48; i++) { const b = (i / 48) * Math.PI * 2; if (!burnt(shape, x + Math.cos(b) * r, z + Math.sin(b) * r)) near = Math.min(near, r); } assert.ok(near < far, `${m[0]}: ${near} of ${far}`);
    }
  }
});

test('beating it is written down for the world, and everyone who was there gets what nobody sells', () => {
  const db = makeTables(), clock = { now: 1e6 }, people = ['Ann', 'Bob'].map((name) => { const go = (kind, data) => act({ who: name, sure: true, now: clock.now, random: () => 0.5, db }, kind, data); go('signup', { name }); go('newHero', { name, look: { kind: 'fox' } }); const account = db.players.where('name', name)[0].id; return { go, account, hero: db.heroes.where('account', account)[0].id }; }), [a, b] = people;
  a.go('newWorld', { name: 'Home', seed: 'abc' }); const world = db.worlds.where('owner', a.account)[0].id, of = (p) => JSON.parse(db.heroes.get(p.hero).data), foe = () => db.foes.get(`${world}/land/end.0`), won = () => db.marks.get(`${world}/${WON}`)?.value ?? 0;
  a.go('friend', { name: 'Bob' }); b.go('accept', { id: db.friends.where('b', b.account)[0]?.id ?? db.friends.where('a', b.account)[0].id });
  a.go('enter', { world, zone: 'land', hero: a.hero, state: '[0,0,0,0]' }); a.go('claim', { list: [{ id: 'end.0', kind: WORLD_BOSS, level: 10, state: '[5,0,5,0,0]' }] }); const alone = foe().most; assert.equal(alone, healthOf(WORLD_BOSS, 10, 1, 'end.0'));
  a.go('hit', { list: [['end.0', 4000]] }); const share = foe().hp / foe().most; b.go('enter', { world, zone: 'land', hero: b.hero, state: '[0,0,0,0]' }); b.go('hit', { list: [['end.0', 1]] }); assert.ok(foe().most > alone, 'it grows when a friend joins in'); assert.ok(Math.abs(foe().hp / foe().most - share) < 0.01, 'with the same wounds');
  assert.throws(() => a.go('wear', { id: PRIZE })); assert.equal(won(), 0);
  for (let i = 0; i < 40 && foe().hp > 0; i++) a.go('hit', { list: [['end.0', 4000]] });
  assert.equal(foe().hp, 0); assert.equal(won(), 1); assert.ok(backOf(WORLD_BOSS, 'end.0') === foe().dead - clock.now && foe().dead - clock.now >= 25 * 60e3, 'it stays away for a while'); for (const p of people) { assert.ok(of(p).wear.includes(PRIZE)); assert.ok(of(p).gold > 300); assert.equal(of(p).slain[WORLD_BOSS], 1); }
  clock.now = foe().dead + 1000; a.go('move', { s: '[0,0,0,0]', hp: 100, most: 100 }); a.go('claim', { list: [{ id: 'end.0', kind: WORLD_BOSS, level: 10, state: '[5,0,5,0,0]' }] }); for (let i = 0; i < 40 && foe().hp > 0; i++) a.go('hit', { list: [['end.0', 4000]] }); assert.equal(won(), 2); assert.equal(of(a).wear.filter((w) => w === PRIZE).length, 1, 'only once');
  assert.ok(LOOKS.get(PRIZE).prize);
});
