import { GROUPS, TOTAL, pageOf } from '../src/ui/codex.js';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { test } from 'node:test';
import { Refusal, act } from '../src/net/logic.js';
import { makeTables } from '../src/net/local.js';
import { sha256 } from '../src/net/sha256.js';
import { ELEMENTS, FLAGS, MOVES, PETS, SHAPES, STATS, describe } from '../src/rules/moves.js';
import { ARMS, BARE, givenBy, inHand, skillWith } from '../src/rules/arms.js';
import { OPEN } from '../src/rules/open.js';
import { ABILITIES, PATHS } from '../src/rules/traits.js';
import { canLearn, derive, learn, newHero, priceOf, sells, spentOn, unlearn, worth } from '../src/rules/hero.js';

const CODE = 'ABCD-EFGH-JKMN';
/** A server with some people on it. */
function server(...names) {
  const db = makeTables(), clock = { now: 1e6 };
  const as = (who) => (kind, data) => act({ who, now: clock.now, random: () => 0.5, db }, kind, data);
  const people = names.map((name) => { const go = as(`browser-${name}`); go('signup', { name, code: CODE }); go('newHero', { name: `${name}'s hero`, look: { kind: 'fox', weapon: 1, wings: 'bat', hat: 'crown' } }); return { go, account: db.players.where('name', name)[0].id }; });
  for (const p of people) p.hero = db.heroes.where('account', p.account)[0].id;
  return { db, clock, as, people };
}
const heroOf = (db, p) => JSON.parse(db.heroes.get(p.hero).data);
const makeWorld = (db, p) => { p.go('newWorld', { name: 'Home', seed: 'abc' }); return db.worlds.where('owner', p.account)[0].id; };

test('sha256 agrees with node', () => { for (const s of ['', 'abc', 'héllo 🌍', 'x'.repeat(200)]) assert.equal(sha256(s), createHash('sha256').update(s).digest('hex')); });

test('a new hero starts with no moves, no wings and nothing for its kind', () => {
  const { db, people: [a] } = server('Ann'), hero = heroOf(db, a), s = derive(hero);
  assert.equal(hero.look.wings, null); assert.equal(hero.look.hat, null); assert.deepEqual(hero.tech, []); assert.deepEqual(hero.owned, []);
  for (const k of ['dash', 'charge', 'glide', 'fly', 'dive', 'lock']) assert.ok(!s[k], k);
  const frog = derive(newHero('x', { kind: 'frog', weapon: 0 })), giant = derive(newHero('y', { kind: 'troll', size: 4, weapon: 0 }));
  assert.deepEqual(frog, giant);
});

test('signing in needs the right code, and too many wrong ones make you wait', () => {
  const { db, clock, as } = server('Ann'), other = as('new-browser');
  other('signin', { name: 'ann', code: 'WRONG-WRONG-1' }); assert.equal(db.sessions.get('new-browser'), undefined);
  other('signin', { name: 'ANN', code: CODE }); assert.equal(db.sessions.get('new-browser').account, db.sessions.get('browser-Ann').account);
  other('signout'); for (let i = 0; i < 5; i++) other('signin', { name: 'ann', code: 'WRONG-WRONG-1' });
  assert.throws(() => other('signin', { name: 'ann', code: CODE }), Refusal); clock.now += 61e3; other('signin', { name: 'ann', code: CODE }); assert.ok(db.sessions.get('new-browser'));
  assert.throws(() => as('b2')('signup', { name: 'aNN', code: CODE }), /name/);
  assert.ok(![...db.accounts.rows.values()].some((r) => JSON.stringify(r).includes(CODE)));
});

test('only friends can come into a world, and the hero comes along', () => {
  const { db, people: [a, b] } = server('Ann', 'Bob'), world = makeWorld(db, a);
  assert.throws(() => b.go('enter', { world, zone: 'land', hero: b.hero }), /friends/);
  b.go('friend', { name: 'ann' }); assert.throws(() => b.go('enter', { world, zone: 'land', hero: b.hero }), /friends/);
  const f = db.friends.where('b', b.account)[0]; assert.throws(() => b.go('accept', { id: f.id }), Refusal);
  a.go('accept', { id: f.id }); b.go('enter', { world, zone: 'land', hero: b.hero }); // its owner is not even there
  assert.equal(db.actors.get(b.account).world, world);
  assert.throws(() => b.go('enter', { world, zone: 'land', hero: a.hero }), /not yours/);
  a.go('unfriend', { id: f.id }); assert.equal(db.actors.get(b.account), undefined);
});

test('a foe that falls gives XP to everyone who fought it, once', () => {
  const { db, clock, people: [a, b] } = server('Ann', 'Bob'), world = makeWorld(db, a);
  a.go('friend', { name: 'Bob' }); b.go('friend', { name: 'Ann' });
  for (const p of [a, b]) p.go('enter', { world, zone: 'land', hero: p.hero });
  a.go('claim', { list: [{ id: 'p1.0', kind: 'raider', level: 4, state: '[1,0,1]' }] }); b.go('claim', { list: [{ id: 'p1.0', kind: 'raider', level: 1 }] });
  const id = `${world}/land/p1.0`, foe = db.foes.get(id); assert.equal(foe.keeper, a.account); assert.equal(foe.level, 4); assert.ok(foe.hp > 46);
  b.go('steer', { list: [['p1.0', '[9,9,9]']] }); assert.equal(db.foes.get(id).state, '[1,0,1]');
  b.go('hit', { list: [['p1.0', 10]] }); a.go('hit', { list: [['p1.0', 3000]] }); a.go('hit', { list: [['p1.0', 3000]] });
  for (const p of [a, b]) { const h = heroOf(db, p); assert.equal(h.xp, 5); assert.ok(h.gold > 25); assert.deepEqual(h.slain, { raider: 1 }); }
  a.go('claim', { list: [{ id: 'p1.0', kind: 'raider', level: 4 }] }); assert.ok(db.foes.get(id).dead > 0, 'it stays down for a while');
  clock.now += 6 * 60e3; for (const p of [a, b]) p.go('move', { s: '[0,0,0,0]', hp: 100, most: 100 });
  b.go('claim', { list: [{ id: 'p1.0', kind: 'raider', level: 4 }] }); assert.equal(db.foes.get(id).dead, 0); assert.equal(db.foes.get(id).keeper, b.account);
});

test('the codex has a full page for every foe', () => {
  assert.equal(GROUPS.flatMap((g) => g.list).length, TOTAL);
  for (const f of GROUPS.flatMap((g) => g.list)) { const p = pageOf(f.id, 3); assert.ok(p.about && p.tip && p.homes.length && p.homes.every(Boolean) && p.first && p.attacks.length, f.id); assert.ok(!JSON.stringify(p.attacks).includes('undefined'), f.id); }
});

test('XP buys moves and abilities in order, and can be taken back', () => {
  const { db, people: [a] } = server('Ann'), world = makeWorld(db, a); a.go('enter', { world, zone: 'land', hero: a.hero });
  const xp = (n) => { const row = db.heroes.get(a.hero); db.heroes.put({ ...row, data: JSON.stringify({ ...JSON.parse(row.data), xp: n, earned: n + spentOn(JSON.parse(row.data)) }) }); };
  assert.ok(!derive(heroOf(db, a)).dash); assert.throws(() => a.go('technique', { id: 'dash' }), /XP/); // nobody starts with it, nor with enough to buy it
  xp(8); assert.throws(() => a.go('technique', { id: 'fly' }), /Wings/); a.go('technique', { id: 'dash' }); assert.ok(derive(heroOf(db, a)).dash); assert.equal(heroOf(db, a).xp, 0);
  assert.throws(() => a.go('learn', { id: 'mag.fire.spark' }), /XP/);
  xp(20);
  assert.throws(() => a.go('learn', { id: 'mag.fire.fire-tornado' }), /cannot/);
  a.go('learn', { id: 'mag.fire.spark' }); a.go('learn', { id: 'mag.fire.fire-tornado' }); assert.deepEqual(heroOf(db, a).slots.slice(0, 2), ['mag.fire.spark', 'mag.fire.fire-tornado']);
  assert.throws(() => a.go('unlearn', { id: 'mag.fire.spark' }), /builds/); a.go('unlearn', { id: 'mag.fire.fire-tornado' }); assert.equal(heroOf(db, a).xp, 19);
  const old = { ...newHero('x', { weapon: 0 }), xp: 0, earned: 14, owned: ABILITIES.get('mag.fire.spark').path.abilities.slice(0, 3).map((q) => q.id) }; // bought at other prices
  assert.equal(spentOn(old), 9); old.earned = 5; for (const id of [...old.owned].reverse()) assert.ok(unlearn(old, ABILITIES.get(id))); assert.equal(old.xp, 5);
  const wide = newHero('x', { weapon: 0 }), firsts = [...ABILITIES.values()].filter((q) => q.tier === 1).slice(0, 12); wide.xp = wide.earned = 100;
  assert.ok(firsts.every((q) => learn(wide, q))); assert.equal(wide.xp, 100 - 55 - 20); assert.equal(spentOn(wide), 75); for (const q of firsts) assert.ok(unlearn(wide, q)); assert.equal(wide.xp, 100);
  for (const p of new Set([...ABILITIES.values()].map((q) => q.path))) for (const q of p.abilities) assert.ok(!q.needs || q.cost >= q.needs.cost * 2.5, q.id);
  a.go('look', { look: { wings: 'bat' } }); assert.equal(heroOf(db, a).look.wings, null); a.go('technique', { id: 'glide' }); a.go('look', { look: { wings: 'bat' } }); assert.equal(heroOf(db, a).look.wings, 'bat');
});

test('chests, shops, bounties and town projects', (t) => {
  Object.assign(OPEN, { chests: true, shops: true }); t.after(() => Object.assign(OPEN, { chests: false, shops: false })); // they are out for now, but still work
  const { db, people: [a] } = server('Ann'), world = makeWorld(db, a); a.go('enter', { world, zone: 'd0', hero: a.hero });
  a.go('chest', { id: 'c1', level: 3 }); assert.throws(() => a.go('chest', { id: 'c1', level: 3 }), /already/);
  let h = heroOf(db, a); assert.equal(h.bag.length, 1); assert.ok(h.gold > 40); const [item] = h.bag, before = h.gold;
  a.go('equip', { uid: item.uid }); h = heroOf(db, a); assert.equal(h.gear[item.kind].uid, item.uid);
  a.go('bounty', { kind: 'raider', name: 'raiders', level: 2 });
  for (let i = 0; i < 6; i++) { a.go('claim', { list: [{ id: `x.${i}`, kind: 'raider', level: 1 }] }); a.go('hit', { list: [[`x.${i}`, 999]] }); }
  a.go('payday'); assert.throws(() => a.go('payday'), Refusal); assert.ok(heroOf(db, a).gold > before);
  const row = db.heroes.get(a.hero); h = JSON.parse(row.data); h.gold = 130; db.heroes.put({ ...row, data: JSON.stringify(h) });
  a.go('build', { id: 'forge' }); assert.equal(db.marks.get(`${world}/town:forge`).value, 1); assert.throws(() => a.go('build', { id: 'forge' }), /gold/);
});

test('every ability of the open paths can be learned, says what it does, and a few bring target lock', () => {
  const hero = newHero('x', { weapon: 0 }); hero.xp = 99999; let left = [...MOVES.keys()];
  for (let i = 0; i < 20 && left.length; i++) left = left.filter((id) => !(canLearn(hero, ABILITIES.get(id)) && learn(hero, ABILITIES.get(id))));
  assert.deepEqual(left, []); assert.equal(MOVES.size, 966); assert.ok(derive(hero).lock);
  for (const [id, m] of MOVES) { const text = describe(id); assert.ok(text.length > 12 && !/undefined|NaN/.test(text), `${id}: ${text}`); if (m.do) assert.ok(m.cool > 0, id); }
  const locks = [...MOVES.values()].filter((m) => m.lock).length; assert.ok(locks >= 10 && locks <= MOVES.size / 10);
  assert.equal(new Set([...MOVES.keys()].map((id) => id.split('.')[0])).size, 9); assert.equal(PATHS.size, 69);
});

test('every open path is whole, and every ability in it says what it does', () => {
  const fx = 'stun slow root fear blind weak silence burn venom bleed push pull lift taunt sleep soft charm'.split(' '), more = 'id name say lock says dash airjump burst wake hitgold petfx chill seek twin dashes'.split(' ');
  const shapes = new Set(SHAPES), known = (m, stats, where) => { for (const k of Object.keys(stats)) assert.ok(STATS[k] || (where && (FLAGS[k] || more.includes(k))) || ['ember', 'frostbite'].includes(k), `${m.id}: ${k}`); };
  for (const path of PATHS.values()) {
    const open = path.abilities.filter((a) => MOVES.has(a.id)).length; assert.ok(open === 0 || open === 14, `${path.id} has ${open}`);
    for (const a of path.abilities) {
      const m = MOVES.get(a.id); if (!m) continue; const text = describe(a.id); assert.ok(text.length > 12 && !/undefined|NaN|\[object/.test(text), `${a.id}: ${text}`);
      if (!m.do) { known(m, m, true); continue; } assert.ok(shapes.has(m.do) && m.cool > 0 && ELEMENTS[m.el], a.id); for (const k of Object.keys(m.fx ?? {})) assert.ok(fx.includes(k), `${a.id}: ${k}`);
      known(m, m.self ?? {}); known(m, m.give ?? {}); if (m.do === 'pet') assert.ok(PETS[m.pet], a.id); if (['zone', 'wall', 'rain'].includes(m.do)) assert.ok(m.every > 0 && m.time > 0, a.id); if (m.do === 'buff' || m.do === 'pet' || m.self) assert.ok(m.time > 0, a.id); if (['bolt', 'chain', 'line', 'leap', 'rush', 'blink'].includes(m.do)) assert.ok(m.far > 0, a.id); if (['nova', 'cone', 'trap', 'blink', 'zone', 'rain'].includes(m.do) || (m.do === 'leap' && m.dmg)) assert.ok(m.r > 0, a.id);
    }
  }
});

test('better prices, more XP and more finds come with the abilities for them', () => {
  const item = { tier: 4, rare: 1 }, plain = newHero('x', { kind: 'fox', weapon: 0 }); assert.equal(priceOf(item, plain), worth(item)); assert.equal(sells(item, plain), Math.round(worth(item) * 0.3));
});

test('a hero who rides as something else with seven helpers can still be told to others', () => {
  const row = ['elemental', -199.99, 12.34, -199.99, -3.14], me = [-199.99, 12.34, -199.99, -3.14, 12.34, 1023, 99, 2, ['@', ['dragonkin', 4, '#a83a34'], 1.5, '#8a5a34'], ...Array(7).fill(row)];
  const { db, people: [a] } = server('Ann'), world = makeWorld(db, a), s = JSON.stringify(me); a.go('enter', { world, zone: 'land', hero: a.hero }); a.go('move', { s, hp: 50, most: 100 }); assert.equal(db.actors.get(a.account).state, s);
});

test('weapons are learned: bare hands first, then better with every ability of the path', () => {
  const { db, people: [a] } = server('Ann'), world = makeWorld(db, a); a.go('enter', { world, zone: 'land', hero: a.hero });
  let h = heroOf(db, a); assert.equal(h.look.weapon, BARE); assert.equal(h.look.stage, 0); assert.equal(h.gear.weapon, null); const fists = derive(h).damage;
  assert.throws(() => a.go('arm', { weapon: 0 }), /learned/); assert.throws(() => a.go('chest', { id: 'c1', level: 3 }), Refusal); assert.throws(() => a.go('buy', { shop: 'smith', uid: 'x' }), /closed/);
  a.go('learn', { id: 'wpn.melee.common-weapons' }); h = heroOf(db, a); assert.equal(h.look.weapon, 0); assert.equal(h.look.stage, 1); assert.ok(derive(h).damage > fists); assert.equal(JSON.parse(db.actors.get(a.account).look).weapon, 0);
  for (const [n, w] of ARMS.entries()) for (const id of w.from) {
    const hero = newHero('x', { kind: 'fox' }), path = PATHS.get(id); let stage = 0; hero.xp = 999; assert.equal(givenBy(path.abilities[0].id), n);
    for (const q of path.abilities) { const was = derive(hero); assert.ok(learn(hero, q), q.id); const s = derive(hero); assert.equal(s.weapon, n); assert.ok(s.damage > (q.step ? was.damage : 0), q.id); assert.ok(hero.look.stage >= stage); stage = hero.look.stage; }
    assert.equal(stage, 5); assert.equal(w.names.length, 5); for (const q of [...path.abilities].reverse()) assert.ok(unlearn(hero, q)); assert.equal(inHand(hero).weapon, BARE);
  }
  const old = newHero('x', { kind: 'fox' }); old.gear.weapon = { uid: 'first', kind: 'weapon', type: 1, tier: 4, rare: 0, name: 'Old hammer', stats: {} }; assert.equal(derive(old).weapon, 1); assert.equal(skillWith(old, 1).rank, 4); // from before weapons were learned
});
