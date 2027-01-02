// Several players in one world, each with tables of their own, joined by lines that are only function calls here.
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { createLive } from '../src/net/live.js';
import { packer, unpacker } from '../src/net/pack.js';
import { makeTables } from '../src/net/local.js';
import { healthOf } from '../src/rules/loadout.js';

const pause = (ms) => new Promise((r) => setTimeout(r, ms)), ZONE = 'w1/land', at = (x, z = 0) => JSON.stringify([x, 0, z, 0, 0]);
function players(...names) {
  const all = {}, blocked = new Set(), roster = () => Object.values(all).filter((p) => p.row).map((p) => p.row), tell = () => { for (const p of Object.values(all)) if (p.row) p.live.people(roster()); };
  let n = 0;
  for (const name of names) {
    const db = makeTables(), p = all[name] = { name, db, won: [], news: [], bytes: 0, row: null };
    p.live = createLive({ db, me: () => name, won: (s) => p.won.push(s), news: (what, who) => p.news.push(`${what} ${who}`), dial: async (to, got, lost) => {
      const q = Object.values(all).find((o) => o.row?.page === to.page); if (!q || blocked.has(name)) throw new Error('no way through'); let open = true, on = null, dumb = false; const later = (f) => setTimeout(() => { if (open && !dumb) f(); }, 2); p.mute = () => { dumb = true; }; p.dials = (p.dials ?? 0) + 1;
      const shut = () => { if (!open) return; open = false; on?.lost(); lost(); }; p.shut = shut; on = q.live.welcome(name, { send: (t) => { q.bytes += t.length; later(() => got(t)); }, busy: () => p.full ?? 0, close: shut }); if (!on) throw new Error('not the keeper');
      return { send: (t) => later(() => on.got(t)), busy: () => 0, close: shut };
    } });
    p.come = async (x = 0) => { p.row = { id: name, world: 'w1', zone: ZONE, hero: `h${name}`, name, look: '{"level":1}', state: at(x), hp: 100, most: 100, at: ++n, page: `page${name}${n}`, who: name }; const known = p.live.enter('w1', ZONE); tell(); await known; };
    p.go = () => { p.row = null; p.live.leave(); tell(); }; p.move = (x, z) => p.live.act('move', { s: at(x, z), hp: 100, most: 100 }); p.foe = (id) => db.foes.get(`${ZONE}/${id}`); p.sees = () => [...db.actors.rows.keys()].sort().join('');
  }
  return { ...all, blocked, tell, end: () => { for (const p of Object.values(all)) p.live.leave(); } };
}
const CLAIM = (id, x, level = 4) => ({ list: [{ id, kind: 'raider', level, state: at(x) }] });

test('whoever came first keeps the world, and everyone sees the same foes and gets their share', async () => {
  const { A, B, C, end } = players('A', 'B', 'C'); await A.come(); A.live.act('claim', CLAIM('p1.0', 3)); await B.come(); await C.come(500); await pause(100);
  assert.ok(A.live.keeps && !B.live.keeps && !C.live.keeps); assert.equal(B.live.with, 'A'); for (const p of [A, B, C]) { assert.equal(p.sees(), 'ABC'); assert.equal(p.foe('p1.0').keeper, 'A'); }
  B.live.act('hit', { list: [['p1.0', 9]] }); await pause(120); assert.equal(C.foe('p1.0').hp, A.foe('p1.0').hp); assert.ok(A.foe('p1.0').hp < A.foe('p1.0').most);
  B.live.act('hit', { list: [['p1.0', 4000]] }); await pause(120); for (const p of [A, B, C]) assert.ok(p.foe('p1.0').dead > 0);
  assert.equal(B.won.length, 1); assert.equal(B.won[0].first, true); assert.equal(A.won.length, 1); assert.equal(A.won[0].first, false); assert.equal(C.won.length, 0, 'too far away to have helped'); end();
});

test('when the keeper leaves, the next one goes on with what is there', async () => {
  const { A, B, C, end } = players('A', 'B', 'C'); await A.come(); await B.come(); await C.come(); A.live.act('claim', CLAIM('p1.0', 3)); A.live.act('hit', { list: [['p1.0', 9]] }); await pause(120); const { hp } = A.foe('p1.0');
  A.go(); await pause(700); assert.ok(B.live.keeps); assert.equal(C.live.with, 'B'); for (const p of [B, C]) { assert.equal(p.sees(), 'BC'); assert.equal(p.foe('p1.0').hp, hp); }
  C.live.act('claim', CLAIM('p1.0', 3)); await pause(120); assert.equal(B.foe('p1.0').keeper, 'C', 'nobody thought for it any more'); await A.come(); await pause(100); assert.ok(B.live.keeps); assert.equal(A.live.with, 'B'); end();
});

test('everyone who is near a foe sees its attack, however far off the one is who thinks for it', async () => {
  const { A, B, C, end } = players('A', 'B', 'C'); await A.come(0); await B.come(110); await C.come(300); A.live.act('claim', CLAIM('p1.0', 65)); await pause(100); assert.equal(A.foe('p1.0').keeper, 'A');
  A.live.act('cast', { d: { k: 'foe', id: 'p1.0', i: 0, at: [65, 0], to: [70, 0], yaw: 1 } }); await pause(100); const seen = (p) => [...p.db.casts.rows.values()].filter((c) => JSON.parse(c.data).id === 'p1.0').length; assert.equal(seen(B), 1); assert.equal(seen(C), 0); end();
});

test('who cannot reach the keeper plays in a copy, and who loses the line comes back', async () => {
  const { A, B, C, blocked, end } = players('A', 'B', 'C'); blocked.add('C'); await A.come(); await B.come(); await C.come();
  assert.equal(C.sees(), 'C'); assert.deepEqual(C.news, ['alone A']); assert.equal(A.sees(), 'AB'); C.live.act('claim', CLAIM('p1.0', 3)); assert.equal(C.foe('p1.0').keeper, 'C'); assert.equal(A.foe('p1.0'), undefined);
  A.move(7); await pause(100); const left = []; for (const p of [A, B]) p.db.actors.ears.push((row, old) => { if (!row) left.push(`${p.name} lost ${old.id}`); });
  B.shut(); assert.equal(B.live.with, null); assert.equal(B.sees(), 'AB', 'a line that breaks is no reason to vanish'); await pause(900); assert.equal(B.live.with, 'A'); assert.equal(A.sees(), 'AB'); assert.deepEqual(left, []); assert.deepEqual(B.news, ['together A']); assert.equal(B.db.actors.get('A').state, at(7));
  B.shut(); A.go(); assert.equal(B.sees(), 'B', 'whoever leaves the world is gone at once'); end();
});

test('those far apart have foes of their own, and hear of each other now and then', async () => {
  const { A, B, end } = players('A', 'B'); await A.come(); await B.come(400); A.live.act('claim', CLAIM('p1.0', 3)); B.live.act('claim', CLAIM('p2.0', 403)); await pause(100);
  const most = (id, n) => healthOf('raider', 4, n, id); assert.equal(A.foe('p1.0').most, most('p1.0', 1)); assert.equal(B.foe('p2.0').most, most('p2.0', 1)); assert.equal(B.foe('p2.0').keeper, 'B');
  A.live.act('steer', { list: [['p1.0', at(5)]] }); await pause(120); A.live.act('steer', { list: [['p1.0', at(6)]] }); await pause(200); assert.notEqual(B.foe('p1.0').state, at(6), 'not worth telling');
  B.live.act('claim', CLAIM('p1.0', 3)); await pause(100); assert.equal(A.foe('p1.0').keeper, 'A', 'its keeper is right there');
  B.move(10); await pause(400); assert.equal(B.foe('p1.0').state, at(6), 'now it is'); A.move(300); B.live.act('claim', CLAIM('p1.0', 3)); await pause(150); assert.equal(A.foe('p1.0').keeper, 'B', 'the one who left does not keep it');
  B.live.act('claim', CLAIM('p3.0', 12)); await pause(50); A.move(20); await pause(100); B.live.act('claim', CLAIM('p4.0', 12)); await pause(100); assert.equal(B.foe('p3.0').most, most('p3.0', 1)); assert.equal(B.foe('p4.0').most, most('p4.0', 2), 'two are close to it'); end();
});

test('what is packed comes out as it was, takes little room, and nonsense is turned away', () => {
  const pack = packer(), unpack = unpacker(), state = '[123.45,-12.34,0.07,-2.13,6.5,1,12,1,["@",0,1.5,null],["wolf",1,2,3,-0.5]]', all = [0, -1, 199, 200, 65536.25, 1 / 3, -1e-9, 1767279600123, '', 'héllo 🌍', '[not json', '{"a": 1}', state, 'x'.repeat(300), null, true, false, [], {}, { t: 5, l: [[0, 'player1', { state, hp: 97, at: 1.5 }]], deep: [[[{ a: [1, { b: 'c' }] }]]] }];
  for (const v of [...all, all, ...all]) assert.deepEqual(unpack(pack(v)), v);
  for (let i = 0; i < 7000; i++) { const v = [`name${i % 3500}`, i]; assert.deepEqual(unpack(pack(v)), v); }
  const say = (x) => ({ t: 1767279600123, l: [[0, 'player17', { state: `[${x},1.25,-88.1,3.14,6.5,1,12,1]` }]] }); pack(say(1)); const { length } = pack(say(123.45)); assert.ok(length < JSON.stringify(say(123.45)).length * 0.5, `${length}`);
  for (const bad of [[], [11, 200, 1], [10, 250, 99], [8, 50, 1], [12, 56], [56, 56], Array(40).fill(13), [99999 & 255, 3]]) assert.throws(() => unpacker()(Uint8Array.from(bad)));
});

describe('lines that go wrong', { concurrency: true }, () => {
  test('a line that dies without a word gets another one next to it, and nobody vanishes', async () => {
    const { A, B, end } = players('A', 'B'); await A.come(); await B.come(); const left = []; for (const p of [A, B]) p.db.actors.ears.push((row) => { if (!row) left.push(p.name); });
    await pause(2500); assert.equal(B.dials, 1, 'quiet is not dead: there is a word every second'); B.mute(); await pause(4500); assert.equal(B.dials, 2); assert.equal(B.live.with, 'A'); assert.equal(A.live.lines, 1); A.move(9); B.move(4); await pause(150); assert.equal(B.db.actors.get('A').state, at(9)); assert.equal(A.db.actors.get('B').state, at(4)); assert.deepEqual(left, []); end();
  });
  test('who cannot be reached any more is gone after a while, and is found again when they can be', async () => {
    const { A, B, blocked, end } = players('A', 'B'); await A.come(); await B.come(); blocked.add('B'); B.mute(); await pause(9000); assert.equal(B.sees(), 'AB'); await pause(5000); assert.equal(B.sees(), 'B'); assert.equal(B.live.with, null);
    blocked.delete('B'); await pause(3500); assert.equal(B.live.with, 'A'); assert.equal(B.sees(), 'AB'); assert.equal(A.sees(), 'AB'); end();
  });
  test('a slow line does not fall behind: what waits is told as it is by then, and old blows are left out', async () => {
    const { A, B, end } = players('A', 'B'); await A.come(); await B.come(); await pause(100); let told = 0; B.db.actors.ears.push((row) => { if (row?.id === 'A') told++; }); B.full = 50_000;
    A.live.act('cast', { d: { k: 'swing', n: 1 } }); for (let i = 1; i <= 20; i++) { A.move(i); await pause(90); } A.live.act('cast', { d: { k: 'swing', n: 2 } }); assert.equal(told, 0);
    B.full = 0; await pause(400); assert.equal(told, 1); assert.equal(B.db.actors.get('A').state, at(20)); assert.deepEqual([...B.db.casts.rows.values()].map((c) => JSON.parse(c.data).n), [2]); end();
  });
});
