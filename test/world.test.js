// The worlds that seeds make: the same for everyone, and with everything in them that a game needs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createLand } from '../src/world/land.js';
import { createDungeon } from '../src/world/dungeon.js';
import { membersOf } from '../src/rules/foes.js';

for (const seed of ['orion', '979300048']) test(`the world of the seed ${seed}`, () => {
  const land = createLand(seed), again = createLand(seed), brief = (z) => JSON.stringify([z.town, z.villages, z.dungeons, z.packs, z.chests, z.folk]);
  assert.equal(brief(land), brief(again), 'two players see the same world');
  assert.ok(land.dungeons.length >= 4 && land.villages.length >= 1);
  assert.equal(new Set(land.folk.map((f) => f.name)).size, land.folk.length, 'everybody has a name of their own');
  assert.ok(Math.hypot(land.town.glass.x, land.town.glass.z + 25) < 8); assert.equal(land.chests.length, 0); assert.ok(!land.props.some((q) => q.kind === 'treasure') && land.props.some((q) => q.kind === 'stall')); // the mirror hangs in the castle, and chests are out for now
  for (const role of ['steward', 'crier']) assert.ok(land.folk.some((f) => f.role === role), role);
  assert.ok(land.packs.every((p) => land.levelAt(p.x, p.z) === 1), 'easy for somebody new');
  for (const p of land.packs) assert.ok(!land.haven(p.x, p.z), 'no foes in towns');
  land.span = [3, 9]; const rim = Math.max(...land.packs.map((p) => land.levelAt(p.x, p.z))), near = Math.min(...land.packs.map((p) => land.levelAt(p.x, p.z)));
  assert.deepEqual([near, rim], [3, 9], 'the levels of the heroes, the lowest near the town and the highest far out');
  assert.equal(land.folk.filter((f) => f.role === 'warden').length, land.dungeons.length); for (const b of Object.keys(land.biomes(0, 0))) assert.ok(land.folk.some((f) => f.role === 'scout' && f.biome === b), `a scout on the road: ${b}`);
  for (const d of land.dungeons) {
    const cave = createDungeon(seed, { ...d, out: land.exits.find((e) => e.to === d.id).out });
    assert.equal(cave.packs.filter((p) => p.boss).length, 1, 'one boss'); assert.equal(cave.exits[0].to, 'land');
    assert.ok(cave.seals.every((id) => cave.packs.some((p) => p.id === id && !p.boss)), 'the guards of the lair exist');
  }
});
