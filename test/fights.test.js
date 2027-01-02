// Fights stay as hard as they are for a beginner, for every level and for friends, and levels take longer and longer.
import test from 'node:test';
import assert from 'node:assert/strict';
import { BUILDS, measure } from '../tools/fights.mjs';
import { FOE_IDS } from '../src/rules/foes.js';
import { healthOf, paceAt, paceOf, playersFor, xpOf } from '../src/rules/loadout.js';
import { HEAD, newHero } from '../src/rules/hero.js';

const mean = (level, more) => { const all = Object.keys(BUILDS).map((b) => measure(b, level, more)), of = (k) => all.reduce((n, r) => n + r[k], 0) / all.length; return { time: of('time'), lost: of('lost') }; };
test('a fight at the own level costs as much at level 20 as at level 1, and does not take forever', () => {
  const first = mean(1); for (const level of [2, 3, 4, 5, 7, 10, 14, 20]) { const r = mean(level), say = `level ${level}: ${r.time.toFixed(1)} seconds, ${(r.lost * 100).toFixed(0)}% of health`; assert.ok(r.lost > first.lost * 0.85 && r.lost < first.lost * 1.5, say); assert.ok(r.time > first.time * 0.7 && r.time < first.time * 1.5, say); }
});
test('friends have to work for it too', () => {
  for (const level of [4, 10]) { const one = mean(level), two = mean(level, { heroes: 2 }); assert.ok(two.lost > one.lost * 0.55 && two.lost < one.lost, `${two.lost} of ${one.lost}`); assert.ok(two.time < one.time * 1.3); }
  for (const kind of FOE_IDS) for (const level of [1, 5, 20]) for (const n of [1, 2, 3, 5]) assert.equal(playersFor(kind, level, healthOf(kind, level, n, 'p1.0'), 'p1.0'), n);
});
test('every level takes longer than the one before', () => {
  const need = (level) => 6 * level ** 2 + HEAD - (level > 1 ? 6 * (level - 1) ** 2 + HEAD : 6), jobs = (level) => need(level) / ((6 * xpOf('raider', level) + 5) * paceAt(level)); // jobs of six foes until the next one
  for (let level = 2; level <= 19; level++) assert.ok(jobs(level) > jobs(level - 1), `${level}`); assert.ok(jobs(1) < 1 && jobs(2) < 2.5 && jobs(5) > 6 && jobs(10) > 10, [1, 2, 5, 10].map(jobs).join());
  const hero = newHero('x', { kind: 'fox' }); assert.equal(paceOf(hero), 1); hero.xp = 400; assert.ok(paceOf(hero) < 0.5, 'saving XP up does not make it come faster');
});
