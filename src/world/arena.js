// Where a world ends: a round floor of black glass in the land that opens last, with broken stones around it. The boss of that world waits there, see rules/worldboss.js. It is laid into a land that is made otherwise, so that nothing else moves. No drawing here, see view/arena.js.
import { random, smooth, mix } from '../art/noise.js';
import { WORLD_BOSS } from '../rules/worldboss.js';
import { seedOf } from './zone.js';

const TURN = Math.PI * 2;
/** How far the level floor reaches, and how far out the hills around it come down to it. */
export const ROUND = 20, SLOPE = 10;
/** Stones around the floor, and how many of them are missing, so that one can walk in from three sides. */
const STONES = 15, WAYS_IN = 3;

/** map, n, half: the heights of the land, one for every metre. trodden(x, z): metres to the nearest road. Gives land.arena, and the pack of one that waits there. */
export function layArena(land, { map, n, half, trodden }) {
  const { sections } = land, last = sections.list.length - 1, rand = random(seedOf(`arena ${land.seed}`)), far = ROUND + SLOPE, height = land.ground;
  // What has to stay as it is, with how much room it needs, and what may go, with how much it would be missed
  const firm = [...land.villages.map((v) => [v, v.r + 6]), ...land.places.map((p) => [p, (p.r ?? 10) + 5]), ...land.marks.map((m) => [m, (m.r ?? 6) + 3]), ...[...land.ponds, ...land.pools].map((p) => [p, p.r + 4]), ...land.folk.map((f) => [f, 3]), ...land.drums.map((d) => [d, 4]), ...land.isles.map((i) => [i, 26]),
    ...land.caves.flatMap(({ cave, x, z, dx, dz }) => [[{ x, z }, 14], [{ x: x + dx * 12, z: z + dz * 12 }, 17], [{ x: x - dx * 9, z: z - dz * 9 }, 6], ...cave.dug.map((c) => [c, c.r + 4 - SLOPE])])]; // over a cave there can be a slope, but not the floor
  const wild = land.packs.filter((p) => !p.cave && p.section === last), finds = land.finds.filter((f) => !f.cave && f.section === last), home = sections.list[last];
  /** How bad a spot is, or nothing if it does not go there. tight: how much closer to other things it may be. */
  const score = (x, z, tight) => {
    if (sections.at(x, z) !== last || Math.hypot(x, z) > land.rim - far - 1 || sections.inside(x, z) < ROUND + 5 - tight) return Infinity;
    for (const [o, r] of firm) if (Math.hypot(o.x - x, o.z - z) < r + far - tight) return Infinity;
    let low = Infinity, high = -Infinity; for (let i = 0; i < 24; i++) for (const d of [0.5, 0.8, 1.05].map((k) => k * far)) { const a = (i / 24) * TURN, h = height(x + Math.cos(a) * d, z + Math.sin(a) * d); low = Math.min(low, h); high = Math.max(high, h); }
    const gone = (list, r) => list.filter((o) => Math.hypot(o.x - x, o.z - z) < r), road = trodden(x, z);
    return (high - low) * 1.2 + gone(wild, ROUND + 6).reduce((s, p) => s + (p.giant ? 9 : 3), 0) + gone(finds, ROUND + 2).length * 1.2 + Math.abs(road - 30) * 0.06 + (road < 12 ? 2 : 0) + Math.hypot(x - home.x, z - home.z) * 0.02;
  };
  let spot = null, least = Infinity;
  for (let tight = 0; tight <= 24 && !spot; tight += 3) { for (let x = -land.rim; x <= land.rim; x += 5) for (let z = -land.rim; z <= land.rim; z += 5) { const s = score(x, z, tight); if (s < least) { least = s; spot = { x, z }; } } }
  spot ??= { x: home.x, z: home.z }; const { x, z } = spot;
  let sum = 0, many = 0; for (let i = 0; i < 32; i++) for (const d of [0.4, 0.7, 1]) { const a = (i / 32) * TURN; sum += height(x + Math.cos(a) * d * far, z + Math.sin(a) * d * far); many++; }
  const y = sum / many, out = (o) => Math.hypot(o.x - x, o.z - z);

  // Level ground, and whatever stood on the slope goes up or down with it
  const near = [...land.props, ...land.colliders, ...land.finds, ...land.loot].filter((o) => !o.cave && out(o) < far + 3).map((o) => [o, height(o.x, o.z)]);
  for (let j = Math.floor(z - far) + half; j <= z + far + 1 + half; j++) for (let i = Math.floor(x - far) + half; i <= x + far + 1 + half; i++) {
    const d = Math.hypot(i - half - x, j - half - z), k = j * n + i; let h = mix(y, map[k], smooth(ROUND + 1.5, far, d)); if (d > ROUND + 2) for (const { cave } of land.caves) h = cave.cover(i - half, j - half, h); map[k] = h;
  }
  const crowns = { oak: 11, tree: 7, mangrove: 8, palm: 6, snowpine: 6, pine: 6, deadtree: 5 }, under = new Set(land.props.filter((p) => crowns[p.kind] && out(p) < ROUND + crowns[p.kind] * (p.scale ?? 1)).map((p) => `${p.x},${p.z}`)); // no branches over the floor
  const clear = (o, r = o.r ?? 0) => under.has(`${o.x},${o.z}`) || out(o) < ROUND + 3 + Math.min(3, r), moved = new Map(near);
  for (const [o, was] of moved) { const by = height(o.x, o.z) - was; if (o.y !== undefined) o.y += by; for (const k of ['top', 'bottom', 'peak']) if (o[k] !== undefined) o[k] += by; }
  for (const c of land.colliders) if (clear(c, c.r ?? Math.max(c.w, c.d) / 2)) c.off = true;
  const drop = (list, gone) => { for (let i = list.length - 1; i >= 0; i--) if (gone(list[i])) list.splice(i, 1); }, lost = new Set();
  drop(land.packs, (p) => !p.cave && out(p) < ROUND + 6 && lost.add(p.id)); drop(land.camps, (p) => lost.has(p.id)); drop(land.loot, (o) => lost.has(o.pack) || (!o.cave && clear(o)));
  drop(land.finds, (f) => !f.cave && clear(f)); const left = new Set([...land.finds, ...land.loot].map((f) => f.id)); drop(land.props, (p) => clear(p) || (p.find && !p.cave && !left.has(p.find)));

  // The stones. One way in looks towards the town, the others lie evenly around
  const town = Math.atan2(-z, -x), stones = [];
  for (let i = 0; i < STONES; i++) {
    if (i % (STONES / WAYS_IN) === 0) continue; const a = town + (i / STONES) * TURN, d = ROUND + 1.6 + rand() * 0.8, s = { x: x + Math.cos(a) * d, z: z + Math.sin(a) * d }, scale = 0.8 + rand() * 0.45; s.y = height(s.x, s.z); stones.push(s);
    land.props.push({ kind: 'monolith', ...s, yaw: Math.PI / 2 - a + (rand() - 0.5) * 0.5, scale, seed: i % 3 }); land.add({ of: 'monolith', ...s, r: 1.15 * scale, endless: true, thin: true, top: s.y + 7 * scale });
  }
  const pack = { id: 'end', x, z, biome: land.biomeAt(x, z), size: 1, lives: [], lord: WORLD_BOSS, boss: true, world: true, reach: ROUND, seed: 1, section: last }; land.packs.push(pack);
  land.arena = { x, y, z, r: ROUND, section: last, pack: pack.id, stones, name: 'Where the world ends', /** Whether somebody is on its floor. */ holds: (o, more = 0) => Math.hypot(o.x - x, o.z - z) < ROUND + more };
  return land.arena;
}
