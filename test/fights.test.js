// Fights stay about as hard at every level, for friends, for heroes who fight from afar and for the strongest builds, and levels take longer and longer.
import test from 'node:test';
import assert from 'node:assert/strict';
import { BUILDS, fight, heroAt, measure } from '../tools/fights.mjs';
import { FOE_IDS, foeById } from '../src/rules/foes.js';
import { DEFENCES, defenceOf } from '../src/rules/defences.js';
import { healthOf, paceAt, paceOf, playersFor, xpOf } from '../src/rules/loadout.js';
import { HEAD, newHero } from '../src/rules/hero.js';
import { QUESTS, footingOf, toughOf } from '../src/rules/sections.js';
import { bout } from '../tools/spar.mjs';
import { critOf, overDistance, quickOf, tapered, usedTo } from '../src/rules/might.js';

const mean = (level, more, builds = Object.keys(BUILDS)) => { const all = builds.map((b) => measure(b, level, more)), of = (k) => all.reduce((n, r) => n + r[k], 0) / all.length; return { time: of('time'), lost: of('lost') }; };
const say = (level, r) => `level ${level}: ${r.time.toFixed(1)} seconds, ${(r.lost * 100).toFixed(0)}% of health`;
test('a fight at the own level stays about as hard, and the first ones are the easiest', () => {
  assert.ok(mean(1).lost < 0.24, say(1, mean(1)));
  for (const level of [2, 3, 4, 5, 7, 10, 14, 20]) { const r = mean(level); assert.ok(r.lost > 0.18 && r.lost < 0.42, say(level, r)); assert.ok(r.time > 5 && r.time < 13, say(level, r)); }
});
test('whoever shoots or casts from afar gets hurt too', () => { for (const level of [4, 7, 10, 20]) { const r = mean(level, {}, ['archer', 'fire', 'ice']); assert.ok(r.lost > 0.18 && r.lost < 0.6, say(level, r)); } });
test('builds that hold, charm, hide or call helpers win about as well as strong ones', () => {
  for (const level of [5, 10]) for (const path of ['dex.webs', 'cha.deception', 'cha.persuasion', 'dex.stealth', 'dex.thieving', 'mag.summoning', 'wis.beast-bond']) { const r = measure(`${path} con.endurance con.regeneration`, level); assert.ok(r.lost < 0.85 && r.time < 21, `${path} ${say(level, r)}`); }
});
test('more of the same is worth less and less, and never nothing', () => {
  for (const f of [tapered, quickOf, critOf]) for (let b = 0; b < 3; b += 0.1) { assert.ok(f(b + 0.1) > f(b)); assert.ok(f(b + 0.2) - f(b + 0.1) < f(b + 0.1) - f(b) + 1e-9); } assert.equal(tapered(-0.1), -0.1);
  assert.equal(overDistance(5), 1); assert.ok(overDistance(14) < 1 && overDistance(14, 0.5) > overDistance(14)); assert.ok(overDistance(99) >= 0.4); assert.equal(usedTo(0), 1); assert.ok(usedTo(5) <= 0.5);
});
test('most foes defend themselves from the first levels on, in three ways', () => {
  for (const id of FOE_IDS) { assert.equal(defenceOf(id, 1), null); if (foeById(id).world) assert.equal(defenceOf(id, 20), null, 'it has other ways'); else if (foeById(id).boss || foeById(id).big) assert.equal(defenceOf(id, 3), 'ward'); } const all = new Set(FOE_IDS.map((id) => defenceOf(id, 5)).filter(Boolean)); assert.deepEqual([...all].sort(), Object.keys(DEFENCES).sort());
  const hero = heroAt('sword', 5), three = (kind) => fight(hero, [kind, kind, kind], 5).time; for (const kind of ['raider', 'wolfkin', 'hexer']) assert.ok(three(kind) < 20);
});
test('friends have to work for it too', () => {
  for (const level of [4, 10]) { const one = mean(level), two = mean(level, { heroes: 2 }); assert.ok(two.lost > one.lost * 0.55 && two.lost < one.lost * 1.4, `${two.lost} of ${one.lost}`); assert.ok(two.time < one.time * 1.4, `${two.time} of ${one.time}`); }
  for (const kind of FOE_IDS) for (const level of [1, 5, 20]) for (const n of [1, 2, 3, 5]) assert.equal(playersFor(kind, level, healthOf(kind, level, n, 'p1.0'), 'p1.0'), n);
});
test('every level takes longer than the one before', () => {
  const need = (level) => 6 * level ** 2 + HEAD - (level > 1 ? 6 * (level - 1) ** 2 + HEAD : 6), jobs = (level) => need(level) / ((6 * xpOf('raider', level) + 5) * paceAt(level)); // jobs of six foes until the next one
  for (let level = 2; level <= 19; level++) assert.ok(jobs(level) > jobs(level - 1), `${level}`); assert.ok(jobs(1) < 1 && jobs(2) < 5 && jobs(5) > 6 && jobs(10) > 10, [1, 2, 5, 10].map(jobs).join());
  const hero = newHero('x', { kind: 'fox' }); assert.equal(paceOf(hero), 1); hero.xp = 400; assert.ok(paceOf(hero) < 0.5, 'saving XP up does not make it come faster');
});
test('a plain player wins ordinary fights in the game itself, near and far', async () => {
  for (const build of ['shadow', 'fire', 'sword']) { const r = await bout(build, 3, { packs: 5 }); assert.ok(r.fell <= 0.4 && r.time > 3 && r.time < 30, `${build}: ${JSON.stringify(r)}`); }
});
test('levels come slower than they did, but the first one still at once', () => { assert.equal(paceAt(1), 1); for (let l = 2; l < 20; l++) assert.ok(paceAt(l) <= 0.7 && paceAt(l) >= 0.2 && paceAt(l + 1) <= paceAt(l)); });
test('a land is hard at first and fair at its end', async () => {
  const builds = ['fire', 'archer', 'sword', 'hammer'], all = async (level, above, footing) => { let lost = 0; for (const b of builds) lost += (await bout(b, level, { above, footing, packs: 8 })).lost / builds.length; return lost; };
  const [first, came, left] = [await all(1, toughOf(0), 0), await all(5, toughOf(4), 0), await all(6, toughOf(4) - 1, QUESTS)];
  assert.ok(first > 0.25 && first < 0.6, `first ${first}`); assert.ok(came > 0.27 && came < 0.7, `came ${came}`); assert.ok(left > 0.06 && left < 0.36 && left < came * 0.8, `left ${left}, came ${came}`);
});
test('quests done in a land give a firm footing there', () => {
  const marks = ['did:2:raider:', 'did:2:boss:d1', 'did:1:raider:'].map((name) => ({ name, value: 1 })); assert.equal(footingOf(2, 2, marks), 2); assert.equal(footingOf(1, 2, marks), QUESTS, 'what lies behind is known'); assert.equal(footingOf(3, 2, marks), 0); assert.equal(footingOf(-1, 2, marks), 0);
});
