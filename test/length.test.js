// A world is played through in an evening, and in less with friends.
import test from 'node:test';
import assert from 'node:assert/strict';
import { world } from '../tools/length.mjs';
import { createLand } from '../src/world/land.js';

test('on paper, a world takes one hero one to two hours, before they get lost or fall, and friends less', () => {
  for (const seed of ['abc', 'orion']) {
    const land = createLand(seed), one = world(land), two = world(land, { heroes: 2 }), say = (r) => `${seed}: ${r.minutes.toFixed(0)} minutes, level ${r.level}`; assert.ok(one.minutes > 60 && one.minutes < 120, say(one)); assert.ok(two.minutes < one.minutes * 0.85, say(two));
    assert.ok(one.level >= 8 && one.level <= 12, say(one)); assert.ok(two.level >= one.level - 2, say(two)); one.sections.forEach((s, i) => assert.ok(s.minutes > 4 && s.minutes < 20 && s.level >= (one.sections[i - 1]?.level ?? 1), `${i}: ${s.minutes}`));
  }
});
