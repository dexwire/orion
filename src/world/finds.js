// What lies around in a world for those who look: things that grow or can be picked up, and stolen goods in the camps and below ground.
import { random } from '../art/noise.js';
import { FINDS, GROWS, LOOT } from '../rules/finds.js';
import { seedOf } from './zone.js';

const TURN = Math.PI * 2, LAND = 170, APART = 9;

/** Puts them into a land that is made otherwise, so that nothing else moves. free, steep, trodden: as in land.js. rim: how far out. Fills land.finds and land.loot, and adds what they look like to the props of the land or of the cave. */
export function layFinds(land, { free, steep, trodden, rim }) {
  const rand = random(seedOf(`finds ${land.seed}`)), finds = (land.finds = []), loot = (land.loot = []);
  const look = (kind) => { const f = FINDS[kind]; return { kind: f.prop, look: f.look, scale: f.scale, tint: f.color, seed: 1, yaw: rand() * TURN }; };
  const add = (list, zone, row, prop) => { list.push(row); zone.props.push({ ...prop, x: row.x, y: row.y, z: row.z, find: row.id }); };
  const clear = (x, z, r = 1) => land.near(x, z).every((c) => c.off || Math.hypot(c.x - x, c.z - z) > (c.r ?? Math.hypot(c.w, c.d) / 2) + r);
  // On the hills: some close to the town and its roads, the others everywhere
  for (let i = 0, tries = 0; i < LAND && tries < 9000; tries++) {
    const a = rand() * TURN, close = i < 30, d = Math.sqrt(close ? 50 * 50 + rand() * (100 * 100 - 50 * 50) : 78 * 78 + rand() * ((rim - 14) ** 2 - 78 * 78)), x = Math.cos(a) * d, z = Math.sin(a) * d, road = trodden(x, z);
    if (road < 2.4 || (close && road > 16) || !free(x, z, 0.9) || steep(x, z) > 0.5 || !clear(x, z) || finds.some((f) => Math.hypot(f.x - x, f.z - z) < APART)) continue;
    const y = land.ground(x, z), biome = land.biomeAt(x, z); if (!GROWS[biome] || land.within(x, y + 0.6, z) || land.wet(x, y, z) > 0.05 || land.burns(x, y, z)) continue;
    const [common, rare] = GROWS[biome], kind = rand() < 0.2 + 0.25 * land.deep(x, z) ? rare : common;
    add(finds, land, { id: `g${i}`, kind, x, y, z, biome }, look(kind)); i++;
  }
  // Below ground: one in every cavern but the first and the last, by the wall
  for (const { id, cave, under } of land.caves) cave.rooms.forEach((room, i) => {
    if (room.role === 'entry' || room.role === 'town' || (room.role === 'lair' && !under)) return;
    const spot = (out) => { const from = rand() * TURN; for (let k = 0; k < 24; k++) { const a = from + k * 2.4, d = room.r - out - (k % 3) * 1.1, p = { x: room.x + Math.cos(a) * d, z: room.z + Math.sin(a) * d }, s = cave.caves.sample(p.x, p.z), y = s.floor, q = { ...p, y }; if (!s.roofed || s.d > -1 || cave.push(q, 0.8, 1.5) || cave.wet(p.x, y, p.z) > 0.05 || cave.burns(p.x, y, p.z)) continue; return { ...p, y }; } return null; };
    for (let k = 0, tries = 0; k < (under ? 4 : cave.rooms.length < 7 ? 2 : 1) && tries < 14; tries++) { const at = spot(1.7), all = GROWS[cave.look]; if (!at || finds.some((f) => f.cave === id && Math.hypot(f.x - at.x, f.z - at.z) < 1.6)) continue; const kind = under ? all[Math.min(k >> 1, all.length - 1)] : all[0]; add(finds, cave, { id: `${id}g${i + k * 20}`, kind, ...at, cave: id }, look(kind)); k++; }
    if (room.role === 'treasure') { const s = spot(2.6); if (s) add(loot, cave, { id: `${id}l${i}`, what: Math.floor(rand() * LOOT.length), ...s, cave: id }, { kind: 'lootsack', scale: 1, yaw: rand() * TURN }); }
  });
  // In every fourth camp there is something that belongs to somebody else
  const camps = land.packs.filter((p) => !p.cave && !p.giant);
  camps.forEach((p, i) => {
    if (i % 4) return; for (let k = 0; k < 20; k++) { const a = rand() * TURN, x = p.x + Math.cos(a) * 2.4, z = p.z + Math.sin(a) * 2.4; if (!clear(x, z, 0.5) || steep(x, z) > 0.6) continue; add(loot, land, { id: `l${i}`, what: Math.floor(rand() * LOOT.length), x, y: land.ground(x, z), z, pack: p.id }, { kind: 'lootsack', scale: 1, yaw: rand() * TURN }); break; }
  });
}
