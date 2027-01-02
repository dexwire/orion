import { GROUPS, TOTAL, pageOf } from '../src/ui/codex.js';
import { isBack } from '../src/rules/finds.js';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Refusal, act } from '../src/net/logic.js';
import { makeTables } from '../src/net/local.js';
import { CLIENT, ISSUER, isOurs } from '../src/net/mail.js';
import { ELEMENTS, FLAGS, MOVES, PETS, SHAPES, STATS, describe } from '../src/rules/moves.js';
import { armAt, legAt } from '../src/art/gait.js';
import { GIFTS, giftLine } from '../src/rules/gifts.js';
import { ARMS, BARE, dress, givenBy, giverOf, inHand, skillWith } from '../src/rules/arms.js';
import { BULK } from '../src/rules/bulk.js';
import { OPEN } from '../src/rules/open.js';
import { NODES, trailTo, wayTo } from '../src/rules/tree.js';
import { ABILITIES, PATHS } from '../src/rules/traits.js';
import { ITEMS, UNDYED, findOf } from '../src/rules/goods.js';
import { FOE_IDS, TOP, foeById } from '../src/rules/foes.js';
import { WAYS, healthOf, learnsFrom, loadoutOf, paceOf, slotsAt, suits, wayOf, xpOf } from '../src/rules/loadout.js';
import { canLearn, derive, fitting, growthOf, learn, newHero, levelOf, priceOf, readHero, sells, spentOn, unlearn, worth } from '../src/rules/hero.js';

const EVERY = () => [...NODES.keys()].filter((id) => id !== 'start');
/** A server with some people on it. */
function server(...names) {
  const db = makeTables(), clock = { now: 1e6 };
  const as = (who) => (kind, data) => act({ who, sure: true, now: clock.now, random: () => 0.5, db }, kind, data);
  const people = names.map((name) => { const go = as(`browser-${name}`); go('signup', { name }); go('newHero', { name: `${name}'s hero`, look: { kind: 'fox', weapon: 1, wings: 'bat', hat: 'crown' } }); return { go, account: db.players.where('name', name)[0].id }; });
  for (const p of people) p.hero = db.heroes.where('account', p.account)[0].id;
  return { db, clock, as, people };
}
const heroOf = (db, p) => JSON.parse(db.heroes.get(p.hero).data);
const makeWorld = (db, p) => { p.go('newWorld', { name: 'Home', seed: 'abc' }); return db.worlds.where('owner', p.account)[0].id; };

test('a hero from before the sixth button gets it empty', () => {
  const old = { ...newHero('x', { kind: 'fox' }), slots: ['mag.fire.spark', null, null, null, 'dex.mobility.dash'] }; assert.deepEqual(readHero(JSON.stringify(old)).slots, ['mag.fire.spark', null, null, null, 'dex.mobility.dash', null]);
});

test('a new hero starts with no moves, no wings and nothing for its kind', () => {
  const { db, people: [a] } = server('Ann'), hero = heroOf(db, a), s = derive(hero);
  assert.equal(hero.look.wings, null); assert.equal(hero.look.hat, null); assert.equal(hero.look.outfit, 'sack'); assert.deepEqual(hero.owned, []);
  for (const k of ['dash', 'charge', 'glide', 'fly', 'dive', 'lock']) assert.ok(!s[k], k);
  const frog = derive(newHero('x', { kind: 'frog', weapon: 0 })), giant = derive(newHero('y', { kind: 'troll', size: 4, weapon: 0 }));
  assert.deepEqual(frog, giant);
});

test('a name needs an email, is picked once, and is the same in every browser', () => {
  const { db, as } = server('Ann'), stranger = (kind, data) => act({ who: 'x', now: 1, random: () => 0.5, db }, kind, data);
  assert.throws(() => stranger('signup', { name: 'Eve' }), /email/); assert.equal(db.accounts.rows.size, 1);
  assert.throws(() => as('b2')('signup', { name: 'aNN' }), /already/); assert.throws(() => as('browser-Ann')('signup', { name: 'Ann Two' }), /already/);
  as('browser-Ann')('hello'); assert.throws(() => as('b2')('hello'), /Sign in/); assert.throws(() => as('b2')('signin', { name: 'Ann', code: 'x' }), /out of date/);
  assert.ok(isOurs({ issuer: ISSUER, audience: [CLIENT] })); assert.ok(!isOurs({ issuer: ISSUER, audience: ['other'] })); assert.ok(!isOurs({ issuer: 'https://evil.example', audience: [CLIENT] })); assert.ok(!isOurs(null));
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
  for (const p of [a, b]) { const h = heroOf(db, p); assert.equal(h.xp, 8); assert.ok(h.gold > 25); assert.deepEqual(h.slain, { raider: 1 }); }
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
  for (const id of trailTo('dex.mobility')) { assert.throws(() => a.go('learn', { id: 'dex.mobility.quick-feet' }), /cannot/); a.go('learn', { id }); }
  assert.ok(!derive(heroOf(db, a)).dash); a.go('learn', { id: 'dex.mobility.quick-feet' }); assert.throws(() => a.go('learn', { id: 'dex.mobility.dash' }), /XP/); // nobody starts with it, nor with enough to get it
  for (const id of EVERY()) if (!heroOf(db, a).nodes.includes(id)) { xp(1); a.go('learn', { id }); }
  xp(4); assert.throws(() => a.go('learn', { id: 'dex.wings.flight' }), /cannot/); a.go('learn', { id: 'dex.mobility.dash' }); assert.ok(derive(heroOf(db, a)).dash); assert.equal(heroOf(db, a).xp, 0); a.go('unlearn', { id: 'dex.mobility.dash' }); a.go('unlearn', { id: 'dex.mobility.quick-feet' }); xp(0);
  assert.throws(() => a.go('learn', { id: 'mag.fire.spark' }), /XP/);
  xp(20);
  assert.throws(() => a.go('learn', { id: 'mag.fire.fire-tornado' }), /cannot/);
  a.go('learn', { id: 'mag.fire.spark' }); a.go('learn', { id: 'mag.fire.fire-tornado' }); assert.deepEqual(heroOf(db, a).slots.slice(0, 2), ['mag.fire.spark', 'mag.fire.fire-tornado']);
  assert.throws(() => a.go('unlearn', { id: 'mag.fire.spark' }), /builds/); a.go('unlearn', { id: 'mag.fire.fire-tornado' }); assert.equal(heroOf(db, a).xp, 19);
  const old = { ...newHero('x', { weapon: 0 }), xp: 0, earned: 18, nodes: trailTo('mag.fire'), owned: ABILITIES.get('mag.fire.spark').path.abilities.slice(0, 3).map((q) => q.id) }; // bought at other prices
  assert.equal(spentOn(old), 13); old.earned = 9; for (const id of [...old.owned].reverse()) assert.ok(unlearn(old, ABILITIES.get(id))); assert.equal(old.xp, 5);
  const wide = { ...newHero('x', { weapon: 0 }), nodes: EVERY() }, firsts = [...ABILITIES.values()].filter((q) => q.tier === 1).slice(0, 12); wide.xp = 500; wide.earned = 500 + wide.nodes.length;
  assert.ok(firsts.every((q) => learn(wide, q))); assert.equal(wide.xp, 500 - 496); assert.equal(spentOn(wide), 496 + wide.nodes.length); for (const q of firsts) assert.ok(unlearn(wide, q)); assert.equal(wide.xp, 500);
  for (const p of new Set([...ABILITIES.values()].map((q) => q.path))) for (const q of p.abilities) assert.ok(!q.needs || q.cost >= q.needs.cost * 2.5, q.id);
  a.go('look', { look: { wings: 'bat' } }); assert.equal(heroOf(db, a).look.wings, null); a.go('learn', { id: 'dex.wings.fledgling' }); assert.equal(heroOf(db, a).look.wings, 'usual'); a.go('look', { look: { wings: 'bat' } }); assert.equal(heroOf(db, a).look.wings, 'bat');
});

test('five jobs at once, each counting what it asks for, and foes that go by who is there', () => {
  const { db, people: [a] } = server('Ann'), world = makeWorld(db, a), beat = (id, kind, level = 1) => { a.go('claim', { list: [{ id, kind, level }] }); a.go('hit', { list: [[id, 99999]] }); }, have = () => heroOf(db, a).jobs.map((j) => j.have);
  a.go('enter', { world, zone: 'land', hero: a.hero }); assert.throws(() => a.go('enter', { world, zone: 'd3', hero: a.hero }), /no such place/); assert.equal(JSON.parse(db.actors.get(a.account ?? [...db.actors.rows.keys()][0]).look).level, 1);
  a.go('bounty', { kind: 'boss', name: 'the lord', zone: 'd3', level: 2 }); a.go('bounty', { kind: 'any', name: 'all', zone: 'd3', level: 2 }); assert.throws(() => a.go('bounty', { kind: 'any', name: 'all', zone: 'd3' }), /already/); a.go('bounty', { kind: 'wild', name: 'forest', zone: 'forest', level: 2 }); a.go('bounty', { kind: 'gather', name: 'x', zone: 'prism' }); a.go('bounty', { kind: 'steal', name: 'x', zone: 'l4' }); assert.throws(() => a.go('bounty', { kind: 'raider', name: 'more' }), /jobs/); for (const j of heroOf(db, a).jobs.slice(3)) a.go('dropBounty', { id: j.id });
  beat('d3r0.0', 'wolfkin'); assert.deepEqual(have(), [0, 1, 0]); beat('d3r4.0', 'icelair'); assert.ok(db.marks.get(`${world}/cleared:d3`)); assert.deepEqual(have(), [1, 2, 0]);
  beat('p1.0', 'wolfkin'); beat('p2.0', 'djinn'); beat('d2r1.0', 'wolfkin'); assert.deepEqual(have(), [1, 2, 1]);
  const foe = () => [...db.foes.rows.values()].find((f) => f.id.endsWith('/e.0')); a.go('claim', { list: [{ id: 'e.0', kind: 'raider', level: 2 }] }); a.go('claim', { list: [{ id: 'e.0', kind: 'raider', level: 5 }] }); assert.equal(foe().level, 5, 'unhurt ones change'); a.go('hit', { list: [['e.0', 3]] }); a.go('claim', { list: [{ id: 'e.0', kind: 'raider', level: 2 }] }); assert.equal(foe().level, 5, 'hurt ones stay as they are');
});

test('chests, bounties and town projects', (t) => {
  OPEN.chests = true; t.after(() => { OPEN.chests = false; }); // they are out for now, but still work
  const { db, people: [a] } = server('Ann'), world = makeWorld(db, a); a.go('enter', { world, zone: 'land', hero: a.hero });
  a.go('chest', { id: 'c1', level: 3 }); assert.throws(() => a.go('chest', { id: 'c1', level: 3 }), /already/);
  let h = heroOf(db, a); assert.equal(h.bag.length, 0); assert.equal(Object.values(h.items).reduce((m, n) => m + n, 0), 4); assert.ok(h.gold > 40); const before = h.gold;
  a.go('bounty', { kind: 'raider', name: 'raiders', level: 2 });
  for (let i = 0; i < 8; i++) { a.go('claim', { list: [{ id: `x.${i}`, kind: 'raider', level: 1 }] }); a.go('hit', { list: [[`x.${i}`, 999]] }); }
  const job = heroOf(db, a).jobs[0].id; a.go('payday', { id: job }); assert.throws(() => a.go('payday', { id: job }), Refusal); assert.ok(heroOf(db, a).gold > before);
  const row = db.heroes.get(a.hero); h = JSON.parse(row.data); h.gold = 130; db.heroes.put({ ...row, data: JSON.stringify(h) });
  a.go('build', { id: 'forge' }); assert.equal(db.marks.get(`${world}/town:forge`).value, 1); assert.throws(() => a.go('build', { id: 'forge' }), /gold/);
});

test('every ability of the open paths can be learned, says what it does, and a few bring target lock', () => {
  const hero = { ...newHero('x', { weapon: 0 }), nodes: EVERY() }; hero.xp = 99999; let left = [...MOVES.keys()];
  for (let i = 0; i < 20 && left.length; i++) left = left.filter((id) => !(canLearn(hero, ABILITIES.get(id)) && learn(hero, ABILITIES.get(id))));
  assert.deepEqual(left, []); assert.equal(MOVES.size, ABILITIES.size); assert.ok(derive(hero).lock);
  for (const [id, m] of MOVES) { const text = describe(id); assert.ok(text.length > 12 && !/undefined|NaN/.test(text), `${id}: ${text}`); if (m.do) assert.ok(m.cool > 0, id); }
  const locks = [...MOVES.values()].filter((m) => m.lock).length; assert.ok(locks >= 10 && locks <= MOVES.size / 10);
  assert.equal(new Set([...MOVES.keys()].map((id) => id.split('.')[0])).size, 9); assert.equal(PATHS.size, 73);
});

test('every open path is whole, and every ability in it says what it does', () => {
  const fx = 'stun slow root fear blind weak silence burn venom bleed push pull lift taunt sleep soft charm'.split(' '), more = 'id name say lock says dash airjump burst wake hitgold petfx chill seek twin wings charge chargeall chargemove glide fly dive begs rob'.split(' ');
  const shapes = new Set(SHAPES), known = (m, stats, where) => { for (const k of Object.keys(stats)) assert.ok(STATS[k] || (where && (FLAGS[k] || more.includes(k))) || ['ember', 'frostbite'].includes(k), `${m.id}: ${k}`); };
  for (const path of PATHS.values()) {
    const open = path.abilities.filter((a) => MOVES.has(a.id)).length; assert.ok(open === 0 || open >= 9, `${path.id} has ${open}`);
    for (const a of path.abilities) {
      const m = MOVES.get(a.id); if (!m) continue; const text = describe(a.id); assert.ok(text.length > 12 && !/undefined|NaN|\[object/.test(text), `${a.id}: ${text}`);
      if (!m.do) { known(m, m, true); continue; } assert.ok(shapes.has(m.do) && m.cool > 0 && ELEMENTS[m.el], a.id); for (const k of Object.keys(m.fx ?? {})) assert.ok(fx.includes(k), `${a.id}: ${k}`);
      known(m, m.self ?? {}); known(m, m.give ?? {}); if (m.do === 'pet') assert.ok(PETS[m.pet], a.id); if (['zone', 'wall', 'rain'].includes(m.do)) assert.ok(m.every > 0 && m.time > 0, a.id); if (m.do === 'buff' || m.do === 'pet' || m.self) assert.ok(m.time > 0, a.id); if (['bolt', 'chain', 'line', 'leap', 'rush', 'blink'].includes(m.do)) assert.ok(m.far > 0, a.id); if (['nova', 'cone', 'trap', 'blink', 'zone', 'rain'].includes(m.do) || (m.do === 'leap' && m.dmg)) assert.ok(m.r > 0, a.id);
    }
  }
});

test('better prices, more XP and more finds come with the abilities for them', () => {
  const item = { tier: 4, rare: 1 }, plain = newHero('x', { kind: 'fox', weapon: 0 }), good = { price: 100 }; assert.equal(priceOf(good, plain), 100); assert.equal(priceOf(good, { ...plain, owned: [...[...MOVES.values()].filter((m) => m.haggle).slice(0, 1).map((m) => m.id)] }) < 100, true); assert.equal(priceOf(good, plain, 2), 80); assert.equal(sells(item, plain), Math.round(worth(item) * 0.3));
});

test('a hero who rides as something else with seven helpers can still be told to others', () => {
  const row = ['elemental', -199.99, 12.34, -199.99, -3.14], me = [-199.99, 12.34, -199.99, -3.14, 12.34, 1023, 99, 2, ['@', ['dragonkin', 4, '#a83a34'], 1.5, '#8a5a34'], ...Array(7).fill(row)];
  const { db, people: [a] } = server('Ann'), world = makeWorld(db, a), s = JSON.stringify(me); a.go('enter', { world, zone: 'land', hero: a.hero }); a.go('move', { s, hp: 50, most: 100 }); assert.equal(db.actors.get(a.account).state, s);
});

test('weapons are learned: bare hands first, then better with every ability of the path', () => {
  const { db, people: [a] } = server('Ann'), world = makeWorld(db, a); a.go('enter', { world, zone: 'land', hero: a.hero });
  let h = heroOf(db, a); assert.equal(h.look.weapon, BARE); assert.equal(h.look.stage, 0); assert.equal(h.gear.weapon, null); const fists = derive(h).damage;
  assert.throws(() => a.go('arm', { weapon: 0 }), /learned/); assert.throws(() => a.go('chest', { id: 'c1', level: 3 }), Refusal); assert.throws(() => a.go('buy', { id: 'sword' }), /sells/);
  for (const id of [...trailTo('wpn.melee'), 'wpn.melee.common-weapons']) a.go('learn', { id }); h = heroOf(db, a); assert.equal(h.look.weapon, 0); assert.equal(h.look.stage, 1); assert.ok(derive(h).damage > fists); assert.equal(JSON.parse(db.actors.get(a.account).look).weapon, 0);
  for (const [n, w] of ARMS.entries()) for (const id of w.from) {
    const hero = { ...newHero('x', { kind: 'fox' }), nodes: EVERY() }, path = PATHS.get(id), by = w.by ?? path.abilities[0].id; let stage = 0; hero.xp = 999; assert.equal(givenBy(by), n); assert.ok(path.abilities.some((q) => q.id === giverOf(n)) || n === 3);
    for (const q of path.abilities) { const was = derive(hero); assert.ok(learn(hero, q), q.id); if (q.id === by) { hero.arm = n; dress(hero); } const s = derive(hero); if (!hero.owned.includes(by)) { assert.notEqual(s.weapon, n); continue; } assert.equal(s.weapon, n); assert.ok(s.damage > (q.step && q.id !== by ? was.damage : 0), q.id); assert.ok(hero.look.stage >= stage); stage = hero.look.stage; }
    assert.equal(stage, 5); assert.equal(w.names.length, 5); for (const q of [...path.abilities].reverse()) assert.ok(unlearn(hero, q)); assert.equal(inHand(hero).weapon, BARE);
  }
  const old = newHero('x', { kind: 'fox' }); old.gear.weapon = { uid: 'first', kind: 'weapon', type: 1, tier: 4, rare: 0, name: 'Old hammer', stats: {} }; assert.equal(derive(old).weapon, 1); assert.equal(skillWith(old, 1).rank, 4); // from before weapons were learned
});

test('gold buys looks and things that are used up, and nothing that lasts', () => {
  const { db, people: [a] } = server('Ann'), world = makeWorld(db, a); a.go('enter', { world, zone: 'land', hero: a.hero }); const gold = (n) => { const row = db.heroes.get(a.hero); db.heroes.put({ ...row, data: JSON.stringify({ ...JSON.parse(row.data), gold: n }) }); }, was = JSON.stringify(derive(heroOf(db, a)));
  a.go('look', { look: { outfit: 'royal', cloth: '#7a4ab0', hat: 'crown', skin: '#c8402c' } }); let h = heroOf(db, a); assert.equal(h.look.outfit, 'sack'); assert.equal(h.look.cloth, UNDYED); assert.equal(h.look.hat, null); assert.equal(h.look.skin, '#c8402c');
  gold(59); assert.throws(() => a.go('wear', { id: 'tunic' }), /gold/); gold(1000); a.go('wear', { id: 'tunic' }); assert.throws(() => a.go('wear', { id: 'tunic' }), /already/); a.go('wear', { id: 'dye-7a4ab0' }); a.go('wear', { id: 'crown' }); h = heroOf(db, a);
  assert.deepEqual([h.look.outfit, h.look.cloth, h.look.hat], ['tunic', '#7a4ab0', 'crown']); assert.equal(h.gold, 1000 - 60 - 75 - 400); assert.equal(JSON.stringify(derive(h)), was); a.go('look', { look: { outfit: 'sack', hat: null } }); a.go('look', { look: { outfit: 'tunic', hat: 'crown' } }); assert.equal(heroOf(db, a).look.hat, 'crown');
  a.go('buy', { id: 'fire' }); assert.equal(heroOf(db, a).items.fire, 1); a.go('useItem', { id: 'fire' }); assert.throws(() => a.go('useItem', { id: 'fire' }), /none/); a.go('buy', { id: 'heal', n: 6 }); assert.throws(() => a.go('buy', { id: 'heal' }), /carry/); assert.equal(heroOf(db, a).gold, 465 - 20 - 72);
  for (const i of ITEMS) assert.ok(i.price > 0 && i.text && (i.wakes || i.drink || i.move), i.id); assert.ok(ITEMS.some((i) => i.id === findOf(0)) && findOf(0.999) === 'feather');
});

test('heroes from before keep their moves, their clothes and their strength', () => {
  const old = { ...newHero('x', { kind: 'fox' }), look: { kind: 'fox', cloth: '#123456', wings: 'bat' }, tech: ['dash', 'charge', 'glide', 'fly', 'dive'], wear: ['party'], xp: 2, earned: 80 }; delete old.items; old.gear.armor = { uid: 'a', kind: 'armor', tier: 9, rare: 0, stats: { armor: 3.15 }, name: 'Plate' };
  const h = readHero(JSON.stringify(old)), s = derive(h); assert.equal(h.tech, undefined); for (const k of ['dash', 'charge', 'chargeall', 'glide', 'fly', 'dive']) assert.ok(s[k], k); assert.deepEqual(h.slots.map((id) => MOVES.get(id)?.move).filter(Boolean).sort(), ['dash', 'dive', 'fly']); const bare = { ...h, slots: Array(6).fill(null) }; assert.deepEqual(readHero(JSON.stringify(bare)).slots, bare.slots, 'what was taken off stays off'); assert.ok(s.hp >= 154 && s.armor >= 3.15); assert.ok(h.items.heal > 0);
  for (const q of h.owned.map((id) => ABILITIES.get(id))) assert.ok(q && (!q.needs || h.owned.includes(q.needs.id)), q?.id); const l = fitting(h, { hat: 'party' }); assert.deepEqual([l.cloth, l.outfit ?? null, l.wings, l.hat], ['#123456', null, 'bat', 'party']); assert.equal(fitting(h, { outfit: 'royal' }).outfit ?? null, null); assert.equal(readHero(JSON.stringify(h)).wear.length, h.wear.length);
});

test('everyone starts out tiny and grows with their health, and nobody grows without end', () => {
  const small = growthOf(derive(newHero('x', { kind: 'bull' })).hp); assert.ok(small < 0.7); let last = small;
  for (const hp of [120, 200, 300, 500, 2000, 9000]) { const now = growthOf(hp); assert.ok(now > last && now < 2.46); last = now; }
  const size = (n, key) => growthOf(derive({ ...newHero('x', { kind: 'bull' }), owned: [...ABILITIES.keys()].filter((id) => id.startsWith(key)).slice(0, n) }).hp);
  assert.ok(size(60, 'mag.') < 0.9, 'others stay small'); assert.ok(size(14, 'con.') < 0.95); assert.ok(size(45, 'con.') > 1.5 && size(98, 'con.') > 2, 'much Constitution makes giants');
  for (const [id, b] of BULK) { const m = MOVES.get(id); assert.ok(ABILITIES.has(id) && b.bulk > 0, id); assert.match(describe(id), /bigger body/, id); assert.ok(m.do ? m.body : m.bulk, id); }
  const body = (key) => { const s = derive({ ...newHero('x', { kind: 'bull' }), owned: [...ABILITIES.keys()].filter((id) => id.startsWith(key)) }); return { hp: s.hp, size: growthOf(s.hp, s.bulk) }; }, giant = body('str.giant-blood.'), all = body('str.'), con = body('con.');
  assert.ok(giant.size > 0.66 * 1.2, `${giant.size}`); assert.ok(all.size > giant.size * 1.1 && all.hp > body('dex.').hp + 50); assert.ok(con.size > all.size * 1.3 && con.hp > all.hp * 1.5, 'Constitution is still the way to become a giant');
});

test('bare fists are slow, and learning to fight with them makes them fast', () => {
  const hero = { ...newHero('x', { kind: 'fox' }), nodes: EVERY() }; hero.xp = 999; assert.ok(derive(hero).quick < 0.05); let was = 0;
  for (const q of PATHS.get('wpn.unarmed').abilities) { learn(hero, q); const { quick } = derive(hero); assert.ok(quick > was, q.id); was = quick; } assert.ok(was > 0.7);
});

test('whoever walks or runs swings the hand farther than the elbow, and one foot is always down while walking', () => {
  for (const run of [0, 1]) { const arms = [], legs = []; for (let i = 0; i < 60; i++) { const a = armAt({}, i / 60, run, 1); const e = [Math.sin(a.arm), Math.cos(a.arm)]; arms.push([e, [e[0] + Math.sin(a.arm + a.elbow), e[1] + Math.cos(a.arm + a.elbow)]]); legs.push([0, 0.5].map((k) => legAt({}, i / 60 + k, run, 1).load)); }
    const span = (k) => Math.max(...arms.flatMap((a) => arms.map((b) => Math.hypot(a[k][0] - b[k][0], a[k][1] - b[k][1])))); assert.ok(span(1) > span(0) * 1.5); if (!run) assert.ok(legs.every(([a, b]) => Math.max(a, b) > 0.95)); }
});

test('foes buy abilities from the tree like heroes, and their level is what those cost', () => {
  const used = new Set();
  for (const kind of FOE_IDS.filter((id) => !foeById(id).world)) for (let way = 0; way < WAYS; way++) {
    let before = [];
    for (let level = 1; level <= TOP; level++) {
      const k = loadoutOf(kind, level, way); assert.equal(k.level, level, `${kind} ${way} ${level}`); assert.equal(levelOf({ owned: k.owned }), level);
      assert.deepEqual(k.owned.slice(0, before.length), before, 'it only ever learns more'); before = k.owned;
      assert.ok(k.moves.length <= slotsAt(level, true)); if (level > 3) assert.ok(k.moves.length, `${kind} ${way} ${level}`);
      for (const [move, damage, wait, rest, reach, more] of k.moves) { assert.ok(k.owned.includes(more.id)); assert.ok(wait >= 0.65 && rest > 0 && reach > 0 && damage >= 0 && more.cool > 0, more.id); assert.ok(['cone', 'line', 'boon', 'mend', ...foeMoves].includes(move)); if (move === 'call') assert.ok(foeById(more.kind)); used.add(more.id); }
    }
    const pupil = { owned: [], xp: 1e9 }; for (const id of before) { assert.ok(canLearn(pupil, ABILITIES.get(id)), `a hero could buy it too: ${id}`); pupil.owned.push(id); }
    assert.ok(loadoutOf(kind, TOP, way).moves.length > loadoutOf(kind, 5, way).moves.length, kind);
  }
  assert.ok(used.size > 150, `${used.size} abilities`);
  for (const a of ABILITIES.values()) { const m = MOVES.get(a.id); if (m.mount || m.form || m.revive || m.brew || ['home', 'again', 'wall', 'trap'].includes(m.do)) assert.ok(!suits(a.id), `${a.id} makes no sense for a foe`); } assert.equal(wayOf('p3.1'), wayOf('p3.1')); assert.ok(healthOf('brute', 9) > healthOf('brute', 8));
});
const foeMoves = ['bite', 'slam', 'shoot', 'charge', 'leap', 'pool', 'call', 'ring'];

test('XP goes by how a foe compares with who beats it', () => {
  assert.deepEqual([-9, -4, -3, -1, 0, 1, 2, 4, 9].map((d) => learnsFrom(10, 10 + d)), [0, 0, 0.25, 0.75, 1, 1, 1, 1.5, 1.5]); assert.equal(learnsFrom(40, TOP), 1, 'nobody runs out of foes to learn from');
  assert.ok(xpOf('denlair', 5) > xpOf('rockgiant', 5) && xpOf('rockgiant', 5) > xpOf('raider', 5));
  const { db, people: [a] } = server('Ann'), world = makeWorld(db, a); a.go('enter', { world, zone: 'land', hero: a.hero });
  const row = db.heroes.get(a.hero), path = ABILITIES.get('mag.fire.spark').path; db.heroes.put({ ...row, data: JSON.stringify({ ...JSON.parse(row.data), owned: path.abilities.map((q) => q.id) }) }); const level = levelOf(heroOf(db, a)); assert.equal(level, 5);
  const beat = (n, id, lv) => { const was = heroOf(db, a).xp; for (let i = 0; i < n; i++) { a.go('claim', { list: [{ id: `${id}${i}.0${id === 'c' ? '+1' : ''}`, kind: 'raider', level: lv }] }); a.go('hit', { list: [[`${id}${i}.0${id === 'c' ? '+1' : ''}`, 4000]] }); } return heroOf(db, a).xp - was; };
  assert.equal(beat(20, 'a', 1), 0, 'nothing from those far below'); const same = beat(20, 'b', 5), above = beat(20, 'd', 8); assert.ok(Math.abs(same - 20 * xpOf('raider', 5) * paceOf(heroOf(db, a))) <= 1, `${same}`); assert.ok(above > same * 1.5); assert.equal(beat(5, 'c', 5), 0, 'nor from those who were called to help');
});

test('every choice on the way is bought, and a new hero can pay for any first ability', () => {
  for (const p of PATHS.values()) {
    const hero = newHero('x', { kind: 'fox' }), way = trailTo(p.id), a = p.abilities[0]; assert.ok(!learn(hero, a) && !learn(hero, NODES.get(way[1])), 'not before what leads there');
    for (const id of way) assert.ok(learn(hero, NODES.get(id)), id); assert.ok(learn(hero, a), a.id); assert.ok(hero.xp >= 0 && hero.xp <= 2); assert.equal(levelOf(hero), 1); assert.ok(!learn(hero, NODES.get(way[0])), 'once is enough');
    assert.ok(!unlearn(hero, NODES.get(p.id)), 'something builds on it'); assert.ok(unlearn(hero, a)); for (const id of way.reverse()) assert.ok(unlearn(hero, NODES.get(id))); assert.equal(hero.xp, hero.earned); assert.deepEqual(hero.nodes, []);
  }
  const ids = ['mag.fire', 'dex.mobility'].flatMap((id) => PATHS.get(id).abilities.slice(0, 3).map((a) => a.id)), before = { ...newHero('y', { kind: 'fox' }), xp: 7, earned: 29, owned: ids, nodes: undefined }, now = readHero(JSON.stringify(before));
  assert.deepEqual(now.owned, ids); assert.deepEqual(now.nodes.sort(), wayTo(ids).sort()); assert.equal(now.xp, 7); assert.ok(levelOf(now) >= 1 + Math.floor(Math.sqrt(19 / 6))); assert.ok(unlearn(now, ABILITIES.get(ids[5]))); assert.equal(now.xp, 11, 'full price back');
  const idle = readHero(JSON.stringify({ ...newHero('z', { kind: 'fox' }), xp: 3, earned: 3, nodes: undefined })); assert.equal(idle.xp, 6);
});

test('every choice on the way gives something by itself, to heroes and to foes', () => {
  for (const [id, n] of NODES) if (id !== 'start') { assert.ok(GIFTS[id] && giftLine(id), id); for (const k of Object.keys(GIFTS[id])) assert.ok(STATS[k], `${id} ${k}`); assert.ok(n.name); }
  for (const id of Object.keys(GIFTS)) assert.ok(NODES.has(id), id);
  const none = newHero('x', { kind: 'fox' }), all = { ...none, nodes: EVERY() }, a = derive(none), b = derive({ ...none, nodes: ['body'] }), c = derive({ ...none, nodes: ['power'] }), d = derive({ ...none, nodes: ['wits'] }), e = derive(all);
  assert.equal(b.hp, a.hp + GIFTS.body.hp); assert.ok((c.might ?? 0) > (a.might ?? 0)); assert.ok((d.cool ?? 0) > (a.cool ?? 0)); // the three first ones
  assert.ok(e.hp < a.hp * 1.6 && e.might < 0.1 && e.cool < 0.15 && e.guard < 0.08, 'all of them together stay slight');
});

test('whoever knows Foraging brings home more, learns more from it, and finds it grown back sooner', () => {
  const { db, people: [a] } = server('Ann'), world = makeWorld(db, a), know = (...names) => { const row = db.heroes.get(a.hero), h = JSON.parse(row.data); h.owned = names.map((n) => `wis.foraging.${n}`); db.heroes.put({ ...row, data: JSON.stringify(h) }); };
  a.go('enter', { world, zone: 'land', hero: a.hero }); let n = 0; const pick = () => { db.heroes.put({ ...db.heroes.get(a.hero), data: JSON.stringify({ ...heroOf(db, a), pickedAt: 0 }) }); a.go('gather', { id: `g${n++}`, kind: 'apple' }); return heroOf(db, a).stock.apple; };
  for (let i = 0; i < 10; i++) pick(); assert.equal(heroOf(db, a).stock.apple, 10); know('green-thumb', 'harvest-moon'); for (let i = 0; i < 10; i++) pick(); assert.equal(heroOf(db, a).stock.apple, 28);
  assert.equal(isBack({ g1: 100 }, 'g1', 105 * 60e3), false); assert.equal(isBack({ g1: 100 }, 'g1', 105 * 60e3, true), true); assert.equal(isBack({ l1: 100 }, 'l1', 105 * 60e3, true), false);
});
