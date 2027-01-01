// A hero who plays with a journal: this browser on one side, the database on the other.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createJournal } from '../src/net/journal.js';
import { makeTables } from '../src/net/local.js';
import { act, readLog } from '../src/net/logic.js';

const shelf = () => { const m = new Map(); return { get length() { return m.size; }, key: (i) => [...m.keys()][i], getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: (k) => m.delete(k) }; };
function setup() {
  const clock = { now: Date.now() }, db = makeTables(), calls = [], go = (kind, data, who = 'b') => { calls.push(kind); act({ who, now: clock.now, random: Math.random, page: '', db }, kind, JSON.parse(JSON.stringify(data ?? {}))); };
  go('signup', { name: 'Ann', code: 'one-two-three-4' }); go('newHero', { name: 'Ann', look: { kind: 'fox' } }); go('newWorld', { name: 'Home', seed: 'x' }); const hero = [...db.heroes.rows.keys()][0], world = [...db.worlds.rows.keys()][0], account = db.sessions.get('b').account; calls.length = 0;
  /** One browser that has this hero open. */
  const browser = (store = shelf()) => { const own = makeTables(), b = { db: own, store, off: false, told: [] }; for (const t of ['worlds', 'friends', 'marks']) for (const r of db[t].rows.values()) own[t].put(r);
    b.j = createJournal({ db: own, me: () => account, now: () => clock.now, store, told: (r) => b.told.push(JSON.parse(r.data)), call: async (k, d) => { if (b.off) throw new Error('gone'); go(k, d); } }); db.heroes.ears.push((r, o) => { if (!b.dead) b.j.row(r, o); }); b.j.row(db.heroes.get(hero)); b.hero = () => JSON.parse(own.heroes.get(hero).data); b.do = (k, d) => b.j.add(hero, world, k, d); return b; };
  return { clock, db, calls, go, hero, world, browser, saved: () => JSON.parse(db.heroes.get(hero).data) };
}
const KILL = (n, kind = 'raider', level = 1) => ({ list: [{ id: `p${n}.0`, kind, level, at: [1, 2], first: true }] }), bare = ({ log, ...h }) => h;

test('what a hero does counts at once, and comes out the same in the database', async () => {
  const s = setup(), a = s.browser(); for (let i = 0; i < 30; i++) { a.do('slay', KILL(i)); s.clock.now += 3000; } a.do('gather', { id: 'g1', kind: 'prism' }); s.clock.now += 1000; a.do('gather', { id: 'g2', kind: 'prism' }); assert.throws(() => a.do('gather', { id: 'g2', kind: 'prism' }), /grow back/); a.do('useItem', { id: 'heal' }); a.do('fell');
  assert.ok(a.hero().xp > 15 && a.hero().gold > 50 && a.hero().kills === 30); assert.equal(a.told.length, 32); assert.equal(s.saved().kills, 0); assert.equal(s.calls.length, 0);
  const now = bare(a.hero()); await a.j.flush(); assert.deepEqual(s.calls, ['play']); assert.deepEqual(bare(s.saved()), now); assert.deepEqual(bare(a.hero()), now); await a.j.flush(); assert.equal(s.calls.length, 1);
  a.do('slay', KILL(99)); assert.equal(a.hero().kills, 31); assert.equal(s.saved().kills, 30); s.db.heroes.put(s.db.heroes.get(s.hero)); assert.equal(a.hero().kills, 31, 'news from the database takes nothing away');
});

test('a crash loses nothing, and nothing counts twice or undoes what another device did', async () => {
  const s = setup(), a = s.browser(); for (let i = 0; i < 5; i++) a.do('slay', KILL(i)); await a.j.flush(); for (let i = 5; i < 9; i++) a.do('slay', KILL(i)); const copy = a.store.getItem(a.store.key(0)), name = a.store.key(0); a.dead = true; // the crash
  const phone = s.browser(); phone.do('slay', KILL(20)); await phone.j.flush(); assert.equal(s.saved().kills, 6);
  const b = s.browser(a.store); await b.j.recover(); assert.equal(s.saved().kills, 10); assert.equal(b.hero().kills, 10); assert.equal(a.store.length, 0);
  a.store.setItem(name, copy); await s.browser(a.store).j.recover(); assert.equal(s.saved().kills, 10, 'the same journal again'); const { xp } = s.saved();
  for (let i = 0; i < 20; i++) { s.clock.now += 1; const c = s.browser(); c.do('slay', KILL(30 + i)); await c.j.flush(); await new Promise((r) => setTimeout(r, 2)); } assert.equal(Object.keys(readLog(s.db.heroes.get(s.hero)).at).length, 12); assert.ok(s.saved().xp >= xp);
  a.store.setItem(name, copy); await s.browser(a.store).j.recover(); assert.equal(s.saved().kills, 30, 'not even when it is long forgotten');
});

test('without a line the journal waits, and a cleared dungeon is told at once', async () => {
  const s = setup(), a = s.browser(); a.off = true; a.do('slay', KILL(1)); await a.j.flush(); a.do('slay', KILL(2)); assert.equal(a.hero().kills, 2); a.off = false; await a.j.flush(); assert.equal(s.saved().kills, 2);
  a.do('slay', { list: [{ id: 'd3r4.0', kind: 'icelair', level: 3, at: [0, 0], first: true }] }); await new Promise((r) => setTimeout(r, 5)); assert.ok([...s.db.marks.rows.keys()].some((k) => k.endsWith('cleared:d3'))); assert.equal(s.saved().kills, 3);
  assert.throws(() => s.go('play', { hero: s.hero, j: 'x', n: 1, list: [] })); s.go('play', { hero: s.hero, j: 'mk1abcde-abcdef', n: 1, list: [['learn', { id: 'x' }, 1, s.clock.now, s.world], null, 7] }); assert.equal(s.saved().kills, 3); for (const b of [a]) b.j.close();
});
