// The worlds that seeds make: the same for everyone, and with everything in them that a game needs.
import test from 'node:test';
import { register } from 'node:module';
import assert from 'node:assert/strict';
import { guardsOf, spare, toGo } from '../src/rules/doors.js';
import { LANDS, toughOf } from '../src/rules/sections.js';
import { createLand } from '../src/world/land.js';
import { BELOW, BIOMES, KINDS, folkOf } from '../src/world/biomes.js';
import { KIN, homeOf } from '../src/world/homes.js';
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
  for (const p of land.packs) assert.equal(land.levelAt(p.x, p.z, p.cave ? p.y + 1 : undefined), 1 + toughOf(p.section), 'easy for somebody new, and a little less so in the lands that open last');
  for (const p of land.packs) assert.ok(!land.haven(p.x, p.z, p.cave ? p.y + 1 : undefined), 'no foes in towns');
  land.sections.levels[3] = 9; for (const p of land.packs.filter((q) => q.section === 3)) assert.equal(land.levelAt(p.x, p.z, p.cave ? p.y + 1 : undefined), 9, 'a land has one level, its dungeons too');
  assert.equal(land.folk.filter((f) => f.role === 'warden').length, land.dungeons.length); assert.ok(land.dungeons.length >= 10);
  for (let i = 0; i < LANDS; i++) assert.equal(land.folk.filter((f) => f.role === 'keeper' && f.section === i).length, 1, `a quest giver in land ${i}`);
  // Below the ground there are towns in lands of their own, which are never met above
  assert.ok(land.unders.length >= 4); for (const b of Object.keys(BELOW)) assert.ok(!BIOMES.includes(b)); for (const b of ['fungal', 'shard']) assert.ok(!BIOMES.includes(b)); assert.ok(!land.props.some((p) => ['goldvein', 'icespikes', 'giantshroom'].includes(p.kind)), 'no mines, ice caves or giant mushrooms above');
  for (const d of land.unders) {
    const { cave } = d, here = land.folk.filter((f) => cave.people.some((q) => q.x === f.x && q.z === f.z)); assert.ok(here.length >= 6 && here.every((f) => f.kin === d.kin && land.within(f.x, f.y + 0.6, f.z) === cave && land.haven(f.x, f.z, f.y + 0.6)), `${d.name} has people`); for (const r of ['elder', 'trader']) assert.ok(here.some((f) => f.role === r), r);
    assert.ok(cave.props.filter((p) => p.kind === homeOf(d.kin).kind).length >= 4, `${d.name} has homes`); assert.ok(!cave.packs.some((p) => p.boss) && cave.packs.length >= 3 && !cave.gate); assert.ok(cave.packs.every((p) => Math.hypot(p.x - cave.town.x, p.z - cave.town.z) > cave.town.r + 5));
  }
  // Homes stand in villages only: for every land one of its foes, at most one of friendly folk, and all of them far apart
  const holds = land.places.filter((p) => p.hold), towns = [...holds, ...land.villages]; assert.ok(holds.length >= land.climate.kinds.length - 1); for (const list of [holds, land.villages]) assert.equal(new Set(list.map((p) => p.biome)).size, list.length);
  for (const a of towns) for (const b of towns) if (a !== b) assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > 60);
  const built = new Set(KIN.map((k) => homeOf(k).kind)), isles = [...land.isles, ...land.marks]; for (const q of land.props) if (built.has(q.kind) && Math.hypot(q.x, q.z) > 75) assert.ok(towns.some((v) => Math.hypot(v.x - q.x, v.z - q.z) < 16) || isles.some((v) => Math.hypot(v.x - q.x, v.z - q.z) < 36), `${q.kind} stands in a village`);
  for (const p of holds) {
    const here = land.packs.filter((q) => q.hold === p.name); assert.equal(here.length, 3); assert.ok(land.props.filter((q) => p.kins.some((k) => homeOf(k).kind === q.kind) && Math.hypot(q.x - p.x, q.z - p.z) < 15).length === 6, 'six homes around the fire');
    const kins = here.flatMap((q) => membersOf(q)).map((m) => { const kin = kinOf(m.kind, land.clan); if (kin !== 'golem') assert.equal(lookOf(m.kind, m.seed, land.clan).kind, kin); return kin; }); assert.ok(p.kins.every((k) => kins.includes(k)), 'foes live in the homes of their own people');
  }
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

// Everything that stands in a world can be drawn. One boulder that did not know its stone once shut more than half of all new worlds
test('everything in many worlds can be drawn', async () => {
  register('../tools/three-loader.mjs', import.meta.url); const { PROPS } = await import('../src/art/props.js');
  const seen = new Set();
  for (let i = 0; i < 10; i++) {
    const seed = i ? String(Math.imul(i, 2654435761) >>> 2) : '92893023', land = createLand(seed);
    for (const p of [...land.props, ...land.caves.flatMap((c) => c.cave.props)]) {
      const key = [p.kind, p.seed, p.look, p.w, p.d, p.wide, p.kind === 'ruin' ? p.tall : ''].join(); if (seen.has(key)) continue; seen.add(key);
      assert.ok(PROPS[p.kind], `${seed}: ${key}`); assert.doesNotThrow(() => PROPS[p.kind](p), `${seed}: ${key}`); if (p.kind === 'boulder') assert.ok(p.look, `${seed}: a boulder without a stone`);
    }
  }
});

test('the way to the boss opens with one or two foes left, and counts each of them once', () => {
  assert.equal(spare(5), 1); assert.equal(spare(20), 2); const all = Array.from({ length: 20 }, (_, i) => `d0r1.${i}`), fell = new Set();
  assert.equal(toGo(all, fell), 18); for (const id of all.slice(0, 18)) fell.add(id); assert.equal(toGo(all, fell), 0); assert.equal(toGo(all, new Set(all.slice(0, 17))), 1);
  for (const { cave } of createLand('orion').caves) if (cave.gate) { const guards = guardsOf(cave), boss = cave.packs.find((p) => p.boss); assert.ok(guards.length > 5 && !guards.some((id) => id.startsWith(`${boss.id}.`)) && new Set(guards).size === guards.length); }
});

test('two peoples can share a land, and both live in its village', () => {
  for (const b of BIOMES) for (const k of [folkOf(b), folkOf(b, 1)]) assert.ok(KIN.includes(k), k);
  const land = createLand('w6'), v = land.villages.find((q) => q.biome === 'gloom'), i = land.villages.indexOf(v), { kin, also } = KINDS.gloom; assert.equal(also, 'gremlin');
  for (const k of [kin, also]) { assert.ok(land.props.some((q) => q.kind === homeOf(k).kind && Math.hypot(q.x - v.x, q.z - v.z) < 15), `a home for a ${k}`); assert.ok(land.folk.some((f) => f.id.startsWith(`v${i}`) && f.kin === k), `a ${k} in the village`); }
});
