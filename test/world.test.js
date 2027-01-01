// The worlds that seeds make: the same for everyone, and with everything in them that a game needs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createLand } from '../src/world/land.js';
import { BELOW, BIOMES } from '../src/world/biomes.js';
import { homeOf } from '../src/world/homes.js';
import { Me } from '../src/play/hero.js';
import { newHero } from '../src/rules/hero.js';
import { denOf, foeById, kinOf, lookOf, membersOf } from '../src/rules/foes.js';

for (const seed of ['orion', '979300048']) test(`the world of the seed ${seed}`, () => {
  const land = createLand(seed), again = createLand(seed), brief = (z) => JSON.stringify([z.town, z.villages, z.dungeons, z.packs, z.chests, z.folk]);
  assert.equal(brief(land), brief(again), 'two players see the same world');
  assert.ok(land.dungeons.length >= 4 && land.villages.length >= 1);
  assert.equal(new Set(land.folk.map((f) => f.name)).size, land.folk.length, 'everybody has a name of their own');
  assert.ok(Math.hypot(land.town.glass.x, land.town.glass.z + 25) < 8); assert.equal(land.chests.length, 0); assert.ok(!land.props.some((q) => q.kind === 'treasure') && land.props.some((q) => q.kind === 'stall')); // the mirror hangs in the castle, and chests are out for now
  for (const role of ['steward', 'crier']) assert.ok(land.folk.some((f) => f.role === role), role);
  assert.ok(land.packs.every((p) => land.levelAt(p.x, p.z, p.cave ? p.y + 1 : undefined) === 1), 'easy for somebody new');
  for (const p of land.packs) assert.ok(!land.haven(p.x, p.z, p.cave ? p.y + 1 : undefined), 'no foes in towns');
  land.span = [3, 9]; const rim = Math.max(...land.packs.map((p) => land.levelAt(p.x, p.z, p.cave ? p.y + 1 : undefined))), near = Math.min(...land.packs.map((p) => land.levelAt(p.x, p.z, p.cave ? p.y + 1 : undefined)));
  assert.deepEqual([near, rim], [3, 9], 'the levels of the heroes, the lowest near the town and the highest far out');
  assert.equal(land.folk.filter((f) => f.role === 'warden').length, land.dungeons.length); assert.ok(land.dungeons.length >= 10);
  for (let i = 0; i < 7; i++) assert.ok(land.folk.some((f) => f.role === 'scout' && f.id === `s${i}`), `a scout behind gate ${i}`);
  // Below the ground there are towns in lands of their own, which are never met above
  assert.ok(land.unders.length >= 4); for (const b of Object.keys(BELOW)) assert.ok(!BIOMES.includes(b)); for (const b of ['fungal', 'shard']) assert.ok(!BIOMES.includes(b)); assert.ok(!land.props.some((p) => ['goldvein', 'icespikes', 'giantshroom'].includes(p.kind)), 'no mines, ice caves or giant mushrooms above');
  for (const d of land.unders) {
    const { cave } = d, here = land.folk.filter((f) => cave.people.some((q) => q.x === f.x && q.z === f.z)); assert.ok(here.length >= 6 && here.every((f) => f.kin === d.kin && land.within(f.x, f.y + 0.6, f.z) === cave && land.haven(f.x, f.z, f.y + 0.6)), `${d.name} has people`); for (const r of ['elder', 'trader']) assert.ok(here.some((f) => f.role === r), r);
    assert.ok(cave.props.filter((p) => p.kind === homeOf(d.kin).kind).length >= 4, `${d.name} has homes`); assert.ok(!cave.packs.some((p) => p.boss) && cave.packs.length >= 3 && !cave.gate); assert.ok(cave.packs.every((p) => Math.hypot(p.x - cave.town.x, p.z - cave.town.z) > cave.town.r + 5));
  }
  // Foes live in the homes of their own people
  const wild = land.packs.filter((p) => !p.cave), housed = wild.filter((p) => p.homes); assert.ok(housed.length > wild.length * 0.85); for (const p of housed) { const kins = membersOf(p).map((m) => { const kin = kinOf(m.kind, land.clan); if (kin !== 'golem') assert.equal(lookOf(m.kind, m.seed, land.clan).kind, kin); return kin; }); for (const k of p.homes) { assert.ok(kins.includes(k)); assert.ok(land.props.some((q) => q.kind === homeOf(k).kind && Math.hypot(q.x - p.x, q.z - p.z) < 16)); } }
  for (const d of land.caves) {
    const { cave } = d, lords = cave.packs.filter((p) => (d.under ? p.giant : p.boss)); assert.equal(lords.length, 1, 'one lord'); assert.ok(foeById(d.lord)[d.under ? 'big' : 'boss'] && lords[0].lord === d.lord);
    assert.ok(cave.seals.every((id) => cave.packs.some((p) => p.id === id && !p.boss)), 'the guards of the lair exist'); assert.ok(cave.packs.every((p) => membersOf(p).every((m) => denOf(m.id) === d.id && foeById(m.kind))));
    for (let x = cave.caves.box.x0; x <= cave.caves.box.x1; x += 3) for (let z = cave.caves.box.z0; z <= cave.caves.box.z1; z += 3) { const c = cave.caves.sample(x, z); if (c.roofed && c.d < 0) assert.ok(land.height(x, z) > c.ceil + 0.3, `${d.id}: the hill covers the cave at ${x}, ${z}`); }
  }
});

test('no two worlds are alike, but for the town', () => {
  const lands = ['a', 'b', 'c', 'd'].map((s) => createLand(s)), texts = (f) => new Set(lands.map((l) => JSON.stringify(f(l)))).size;
  for (const f of [(l) => l.sites.map((s) => s.biome), (l) => l.dungeons.map((d) => [d.name, d.kind, d.lord]), (l) => l.places.map((p) => p.name), (l) => l.cast.lives, (l) => l.roads]) assert.equal(texts(f), 4);
  assert.equal(new Set(lands.map((l) => JSON.stringify(l.props.filter((p) => ['castlewall', 'stall', 'well'].includes(p.kind) && Math.hypot(p.x, p.z) < 44).map((p) => [p.kind, Math.round(p.x), Math.round(p.z)])))).size, 1, 'the town stays');
  for (const l of lands) for (const s of l.sites) assert.ok(BIOMES.includes(s.biome));
});

const quiet = new Proxy(() => quiet, { get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : quiet) });
test('walking into every dungeon, down to the lair and out again, without a break', () => {
  const zone = createLand('979300048'), world = { zone, effects: quiet, sound() {}, deed() {}, aim: () => null, aura: () => 0, petsNear: () => false, deny() {}, rumble() {}, shake() {}, say() {}, text() {}, powers: quiet, foes: quiet, fell() {}, target: () => null, camYaw: () => 0 };
  for (const { id, cave } of zone.caves) {
    if (cave.gate) { assert.ok(!cave.gate.wall.off); } const from = new Map([[cave.lair, null]]), line = [cave.lair]; for (const r of line) for (const t of cave.tunnels) { const o = t.a === r ? t.b : t.b === r ? t.a : null; if (o && !from.has(o)) { from.set(o, [t, r]); line.push(o); } }
    const way = [{ ...cave.spawn }], mouth = cave.tunnels.find((t) => t.mouth); way.push(...mouth.points.slice(1)); for (let r = mouth.b; from.get(r); r = from.get(r)[1]) { const [t] = from.get(r); way.push(...(t.a === r ? t.points : t.points.toReversed())); } way.push(cave.lair);
    const me = new Me(world); me.become(newHero('Ann', { kind: 'human' })); me.lose = () => {}; me.place(way[0].x, zone.height(way[0].x, way[0].z), way[0].z, 0);
    const go = (path, last) => { for (const [i, p] of path.entries()) { let t = 0, side = 0, was = 1e9; for (; t < 700 && Math.hypot(p.x - me.x, p.z - me.z) > 1.3; t++) {
      const d = Math.hypot(p.x - me.x, p.z - me.z); if (t % 15 === 14) { side = was - d < 0.6 ? (side > 0 ? -1.1 : 1.1) * (Math.random() < 0.3 ? 1.6 : 1) : 0; was = d; } const y = me.y; me.update(1 / 30, { move: { x: 0, y: 1 }, look: { x: 0, y: 0 }, held: () => false, pressed: (k) => k === 'jump' && side && t % 20 === 0 }, Math.atan2(me.x - p.x, me.z - p.z) + side); assert.ok(Math.abs(me.y - y) < 1.6, `${id}: a jump of ${(me.y - y).toFixed(1)} metres at step ${i}`);
    } assert.ok(t < 700, `${id}: stuck on the way to ${last}, ${i} of ${path.length}, ${Math.hypot(p.x - me.x, p.z - me.z).toFixed(1)} metres away`); } };
    if (cave.gate) cave.gate.wall.off = true;
    go(way, 'the lair'); assert.equal(zone.under(me), cave); assert.ok(Math.hypot(me.x - cave.lair.x, me.z - cave.lair.z) < cave.lair.r); go(way.toReversed(), 'the way out'); assert.equal(zone.under(me), null, 'outside again');
  }
});
