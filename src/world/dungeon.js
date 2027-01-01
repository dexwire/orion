// Makes a dungeon from a seed: caverns joined by tunnels, what stands in them, who guards them and what lies hidden there.
// No drawing. view/cave.js turns the shape into rock.
import { CAP } from '../art/shape.js';
import { mix, noise, random, smooth } from '../art/noise.js';
import { Zone, seedOf } from './zone.js';
import { homeOf } from './homes.js';
import { kinOf, membersOf } from '../rules/foes.js';

const STEP = 0.5, REACH = 6, TURN = Math.PI * 2;
/** room: how high the caverns are, compared to the usual. */
const KINDS = { icecave: 1.1, magma: 1, goldmine: 0.95, grotto: 1, shrooms: 1.05, crystal: 1.1, crypt: 0.85, roots: 0.95 };

const ROOF = 1.4, OPEN = { r: 2.9, h: 5.2 }; // least thickness of the ground over a ceiling, and the size of the opening

/**
 * A dungeon in the ground of a world. It starts at its opening in the hills, at (x, y, z), leads in towards (dx, dz) and down from there.
 * level: how large and how well guarded it is. How strong the foes are depends on the heroes who come, see Zone.
 * around: what is above and beside it: { low(x, z, r): the lowest ground over a room, free(x, z, r): nothing else has been dug there, soft(x, z, r): the hills may grow there }.
 * under: not a dungeon but a town below the ground, with the wild caverns of that land behind it. kin: who built it.
 * Returns null where there is no room for it.
 */
export function createDungeon(worldSeed, door, around) {
  for (let go = 0; go < 26; go++) {
    const a = Math.atan2(door.dz, door.dx) + [0, 0, 0.45, -0.45, 0.9, -0.9, 1.4, -1.4][go % 8]; // another way in, if there is no room straight ahead
    const d = dig(worldSeed, { ...door, dx: Math.cos(a), dz: Math.sin(a) }, around, go); if (d) return d;
  }
  return null;
}
function dig(worldSeed, { id, kind, biome, level, name, x: mx, y: my, z: mz, dx, dz, lives, lord, look: trim, under, kin, clan }, { low, free, soft }, go) {
  const rand = random(seedOf(`dungeon ${worldSeed} ${id} ${kind} ${go}`));
  const rooms = [], tunnels = [], STEEP = 0.5;
  /** How deep a room has to lie, coming from height y0 over l metres. Null if the hills would have to grow where they must not. */
  const settle = (x, z, r, h, y0, wish, l) => {
    const deep = low(x, z, r + 3) - h - ROOF - 1.2, y = Math.max(Math.min(wish, deep), y0 - l * STEEP);
    return y > deep + (soft(x, z, r + 4) ? 7 : 0.4) ? null : y;
  };
  const add = (from, r, extra = {}) => {
    for (let tries = 0; tries < 200; tries++) {
      const a = (extra.way ?? from.way) + (rand() - 0.5) * (1.3 + tries * 0.02), l = from.r + r + 9 + rand() * 9, x = from.x + Math.cos(a) * l, z = from.z + Math.sin(a) * l, h = extra.h ?? (5.5 + r * 0.42) * KINDS[kind];
      if (!free(x, z, r) || Math.hypot(x - mx, z - mz) < r + 14) continue;
      if (rooms.some((o) => o !== from && (Math.hypot(o.x - x, o.z - z) < o.r + r + 6 || nearLine(o, from, { x, z }) < o.r + 4))) continue;
      if (tunnels.some((t) => t.points.some((p) => Math.hypot(p.x - x, p.z - z) < r + 5))) continue;
      if (![0.3, 0.5, 0.7].every((t) => free(mix(from.x, x, t), mix(from.z, z, t), 3))) continue;
      const y = settle(x, z, r, h, from.y, from.y + (rand() - 0.62) * 3.6, l - from.r - r + 6); if (y === null) continue;
      const room = { x, z, r, y, h, way: a, ...extra, name: `r${rooms.length}` };
      rooms.push(room); join(from, room);
      return room;
    }
    return null;
  };
  const join = (a, b, r = 2.6 + rand() * 0.5) => {
    const l = Math.hypot(b.x - a.x, b.z - a.z), vx = (b.x - a.x) / l, vz = (b.z - a.z) / l, bend = (rand() - 0.5) * 5;
    const p = (t, side = 0) => ({ x: a.x + vx * t - vz * side, z: a.z + vz * t + vx * side });
    const s0 = a.r - 3, s1 = l - b.r + 3, points = [{ ...p(s0), y: a.y }, { ...p(mix(s0, s1, 0.35), bend), y: mix(a.y, b.y, 0.35) }, { ...p(mix(s0, s1, 0.68), bend * 0.6), y: mix(a.y, b.y, 0.68) }, { ...p(s1), y: b.y }];
    const t = { a, b, r, h: r * 1.75, points };
    tunnels.push(t);
    return t;
  };

  // ---- The way through: in from the hills and down, a spine of caverns, side rooms with seals and treasure, and the lair
  const base = Math.atan2(dz, dx); let entry = null;
  for (let tries = 0; tries < 60 && !entry; tries++) {
    const r = 7.5, a = base + (rand() - 0.5) * 1.1, l = 32 + rand() * 9, x = mx + dx * 7 + Math.cos(a) * l, z = mz + dz * 7 + Math.sin(a) * l, h = (5.5 + r * 0.42) * KINDS[kind];
    if (!free(x, z, r) || !free((x + mx) / 2, (z + mz) / 2, 3)) continue;
    const y = settle(x, z, r, h, my, my - 6, l - r + 3); if (y === null) continue;
    entry = { x, z, r, y, h, way: a, role: 'entry', name: 'r0' };
  }
  if (!entry) return null;
  rooms.push(entry);
  const into = { x: mx + dx * 7, z: mz + dz * 7 }, el = Math.hypot(entry.x - into.x, entry.z - into.z), ex = (entry.x - into.x) / el, ez = (entry.z - into.z) / el, bow = (rand() < 0.5 ? -1 : 1) * (2.5 + rand() * 2.5), last0 = el - entry.r + 3, way = (t) => ({ x: into.x + ex * last0 * t - ez * bow * Math.sin(t * Math.PI), z: into.z + ez * last0 * t + ex * bow * Math.sin(t * Math.PI), y: mix(my, entry.y, t) });
  const gate0 = { a: null, b: entry, ...OPEN, mouth: true, points: [{ x: mx - dx * 4.5, z: mz - dz * 4.5, y: my }, { x: mx, z: mz, y: my }, { x: mx + dx * 3, z: mz + dz * 3, y: my }, { ...way(0), y: mix(my, entry.y, 0.06) }, way(0.33), way(0.67), way(1)] };
  tunnels.push(gate0);
  let last = entry;
  const town = under ? add(entry, go < 12 ? 18 : 16, { role: 'town', h: 12.5 }) : null; if (under && !town) return null; if (town) last = town;
  const spine = [], length = under ? 2 : 3 + (level > 4 ? 1 : 0);
  for (let i = 0; i < length; i++) { const r = add(last, (go < 12 ? 9 : 8) + rand() * 4.5, { role: 'fight' }); if (!r) break; spine.push(r); last = r; }
  if (spine.length < (go < 16 ? 2 : 1)) return null;
  const seals = [], sides = [];
  const lair = (under ? add(last, 12.5, { role: 'lair', h: 11.5 }) : add(last, 14.5, { role: 'lair', h: 13 * KINDS[kind] })) ?? add(last, 12.5, { role: 'lair', way: last.way + 2, h: 12 }) ?? add(last, 12, { role: 'lair', way: last.way - 2, h: 11 });
  if (!lair) return null;
  for (const s of [...spine].reverse()) {
    if (s === last && spine.length > 2) continue;
    for (const side of [1.5, -1.5]) {
      if (sides.length >= 4) break;
      const r = add(s, 6.5 + rand() * 2.5, { way: s.way + side });
      if (!r) continue;
      r.role = !under && seals.length < 2 ? 'seal' : 'treasure';
      (r.role === 'seal' ? seals : sides).push(r);
    }
  }
  if (!seals.length && !under && go < 9) return null;
  // One more way round, if two caverns lie close to each other
  for (const a of spine) for (const b of [...spine, ...sides]) if (tunnels.length < 13 && a !== b && !tunnels.some((t) => (t.a === a && t.b === b) || (t.a === b && t.b === a))) {
    const l = Math.hypot(a.x - b.x, a.z - b.z);
    if (l < a.r + b.r + 15 && Math.abs(a.y - b.y) < (l - a.r - b.r + 6) * 0.6 && rooms.every((o) => o === a || o === b || nearLine(o, a, b) > o.r + 4) && tunnels.every((t) => t.a === a || t.b === a || t.a === b || t.b === b || t.points.every((p) => nearLine(p, a, b) > t.r + 5))) { join(a, b, 2.2); break; }
  }

  // ---- The shape, on a grid of half metres
  const pad = 9, every = [...rooms, ...tunnels.flatMap((t) => t.points.map((p) => ({ ...p, r: t.r })))], xs = every.flatMap((c) => [c.x - c.r, c.x + c.r]), zs = every.flatMap((c) => [c.z - c.r, c.z + c.r]);
  const box = { x0: Math.floor(Math.min(...xs) - pad), x1: Math.ceil(Math.max(...xs) + pad), z0: Math.floor(Math.min(...zs) - pad), z1: Math.ceil(Math.max(...zs) + pad) };
  const nx = (box.x1 - box.x0) / STEP + 1, nz = (box.z1 - box.z0) / STEP + 1;
  const edge = new Float32Array(nx * nz).fill(99), floors = new Float32Array(nx * nz), ceils = new Float32Array(nx * nz), depth = new Float32Array(nx * nz);
  const toTunnel = (t, x, z) => { let d = Infinity; for (let k = 1; k < t.points.length; k++) d = Math.min(d, nearLine({ x, z }, t.points[k - 1], t.points[k])); return d; };
  const BLOCK = 16;
  for (let bj = 0; bj < nz; bj += BLOCK) for (let bi = 0; bi < nx; bi += BLOCK) {
    const bx = box.x0 + (bi + BLOCK / 2) * STEP, bz = box.z0 + (bj + BLOCK / 2) * STEP, far = REACH + 8 + BLOCK * STEP;
    const hall = rooms.filter((c) => Math.hypot(bx - c.x, bz - c.z) - c.r < far), ways = tunnels.filter((t) => toTunnel(t, bx, bz) - t.r < far);
    if (!hall.length && !ways.length) continue;
    for (let j = bj; j < Math.min(nz, bj + BLOCK); j++) for (let i = bi; i < Math.min(nx, bi + BLOCK); i++) {
      const x = box.x0 + i * STEP, z = box.z0 + j * STEP;
      let d = 99, sum = 0, y = 0, h = 0, r = 0, least = 99, first = false;
      const blend = (e, fy, fh, fr, mouth) => {
        if (e < least) { least = e; first = !!mouth; }
        const k = Math.max(3 - Math.abs(d - e), 0) / 3;
        d = Math.min(d, e) - k * k * 0.75 * (d < 90 ? 1 : 0);
        const w = Math.exp(-Math.max(-20, Math.min(20, e)) * 1.3);
        sum += w; y += fy * w; h += fh * w; r += fr * w;
      };
      for (const c of hall) {
        // A crypt is built, and has corners. Everything else has grown.
        const e = kind === 'crypt' ? Math.max(Math.abs(x - c.x), Math.abs(z - c.z)) - c.r * 0.86 + (noise(x * 0.3 + 90, z * 0.3 + 200) - 0.5) * 0.8 : Math.hypot(x - c.x, z - c.z) - c.r + (noise(x * 0.16 + 90, z * 0.16 + 200) - 0.5) * 3.4;
        blend(e, c.y, c.h, c.r);
      }
      for (const t of ways) {
        let best = Infinity, by = 0, all = 0;
        for (let k = 1; k < t.points.length; k++) {
          const a = t.points[k - 1], b = t.points[k], vx = b.x - a.x, vz = b.z - a.z, u = Math.min(1, Math.max(0, ((x - a.x) * vx + (z - a.z) * vz) / (vx * vx + vz * vz))), e = Math.hypot(x - a.x - vx * u, z - a.z - vz * u), w = Math.exp(-2.2 * Math.min(e, 60));
          best = Math.min(best, e); all += w; by += w * mix(a.y, b.y, u);
        }
        blend(best - t.r + (noise(x * 0.4 + 100, z * 0.4 + 250) - 0.5) * t.r * 0.16, by / all, t.h, t.r, t.mouth);
      }
      if (d > REACH) continue;
      const k = j * nx + i;
      edge[k] = d; floors[k] = y / sum; h /= sum; r /= sum;
      const to = Math.min(1, Math.max(0, -d / Math.min(r, h)));
      ceils[k] = floors[k] + h * (0.52 + 0.48 * Math.sqrt(1 - (1 - to) ** 2));
      // How far in from the opening. Below 0 is the open air in front of it.
      depth[k] = 30; if (first) { const s = (x - mx) * dx + (z - mz) * dz; depth[k] = s < 6 ? s : Math.min(30, Math.max(6, Math.hypot(x - mx, z - mz))); if (s < 0) floors[k] = my; }
    }
  }
  const NOWHERE = { d: 99, floor: 0, ceil: 0, roofed: false, inside: 0 };
  const read = (v, k, u, w) => mix(mix(v[k], v[k + 1], u), mix(v[k + nx], v[k + nx + 1], u), w);
  /** d: distance to the walls, below 0 between them. floor, ceil: heights. inside: metres in from the opening. roofed: false in the open air in front of it. */
  function sample(x, z) {
    const px = (x - box.x0) / STEP, pz = (z - box.z0) / STEP;
    if (!(px >= 0 && pz >= 0 && px < nx - 1 && pz < nz - 1)) return NOWHERE;
    const i = Math.floor(px), j = Math.floor(pz), k = j * nx + i, u = px - i, v = pz - j;
    if (edge[k] > 90 || edge[k + 1] > 90 || edge[k + nx] > 90 || edge[k + nx + 1] > 90) return NOWHERE;
    const inside = read(depth, k, u, v); return { d: read(edge, k, u, v), floor: read(floors, k, u, v), ceil: read(ceils, k, u, v), inside, roofed: inside > 0 };
  }
  /** How deep a point is in the rock that is seen: below 0 is air. */
  function skin(x, y, z, c = sample(x, z)) {
    const rough = ((noise(x * 0.5 + 100, y * 0.5 + 60, z * 0.5 + 100) - 0.5) * 0.9 + (noise(x * 1.3 + 250, y * 1.3 + 60, z * 1.3 + 250) - 0.5) * 0.35) * (kind === 'crypt' ? 0.35 : 1);
    return Math.max(c.d + 0.12 + rough * smooth(0, 1.5, y - c.floor), y - c.ceil + rough * 0.9);
  }
  /** The way out of a wall. */
  function away(x, z) {
    const gx = sample(x + 0.4, z).d - sample(x - 0.4, z).d, gz = sample(x, z + 0.4).d - sample(x, z - 0.4).d, l = Math.hypot(gx, gz) || 1;
    return { x: -gx / l, z: -gz / l };
  }

  // ---- What stands there
  const props = [], colliders = [], packs = [], chests = [], lakes = [], waterholes = [], kept = [];
  const put = (prop, shape) => {
    const c = sample(prop.x, prop.z), y = prop.y ?? c.floor + (prop.lift ?? 0);
    props.push({ yaw: rand() * TURN, scale: 1, seed: 0, ...prop, y });
    if (shape) { const { tall, peak, ...s } = shape; colliders.push({ of: prop.kind, x: prop.x, z: prop.z, ...s, endless: tall === undefined, top: y + (tall ?? 14), ...(peak && { peak: y + peak }) }); }
  };
  const onWay = (x, z, wide = 0.7) => tunnels.some((t) => toTunnel(t, x, z) < t.r * wide && rooms.every((c) => Math.hypot(x - c.x, z - c.z) > c.r - 4)) || kept.some((k) => Math.hypot(k.x - x, k.z - z) < k.r);
  /** Things along the walls of a cavern, big ones first, then small ones anywhere. */
  function fill(c, big, small, make) {
    for (let i = 0, tries = 0; i < big + small && tries < (big + small) * 25; tries++) {
      const large = i < big, a = rand() * TURN, d = Math.sqrt(rand()) * (c.r + 2), x = c.x + Math.cos(a) * d, z = c.z + Math.sin(a) * d, to = sample(x, z).d;
      if (large ? to > -0.4 || to < -2.6 : to > -0.3) continue;
      if (onWay(x, z) || (tunnels.some((t) => toTunnel(t, x, z) < t.r + (large ? 0.8 : 0)))) { if (large || c.role === 'town' || rand() < 0.8) { i += tries % 5 === 0 ? 1 : 0; continue; } }
      make(x, z, large ? 0.75 + rand() * 0.75 : 0.3 + rand() * 0.35, large, i);
      kept.push({ x, z, r: large ? 1.7 : 0.6 });
      i++;
    }
  }
  function above(c, count, make) {
    for (let i = 0, tries = 0; i < count && tries < count * 8; tries++) {
      const a = rand() * TURN, d = Math.sqrt(rand()) * c.r, x = c.x + Math.cos(a) * d, z = c.z + Math.sin(a) * d, s = sample(x, z);
      if (s.d > -1 || s.ceil - s.floor < 4.5) continue;
      props.push({ x, z, y: s.ceil + 0.25, yaw: rand() * TURN, hangs: true, seed: 0, scale: 1, ...make(i++) });
    }
  }
  const door = tunnels.find((t) => t.b === lair);
  for (let s = -5; s < 8; s += 2) kept.push({ x: mx + dx * s, z: mz + dz * s, r: 3.4 });

  // Fire and water in some caverns, away from the ways through
  if (['magma', 'grotto'].includes(kind)) for (const c of [...spine, lair]) {
    for (let tries = 0, got = 0; tries < 40 && got < (c === lair ? 2 : 1); tries++) {
      const r = c === lair ? 2.6 : 2.2 + rand() * 1.2, a = rand() * TURN, d = c === lair ? c.r * 0.62 : rand() * (c.r - r - 2.5), x = c.x + Math.cos(a) * d, z = c.z + Math.sin(a) * d;
      if (sample(x, z).d > -r - 1 || tunnels.some((t) => toTunnel(t, x, z) < t.r + r - 1) || [...lakes, ...waterholes].some((l) => Math.hypot(l.x - x, l.z - z) < l.r + r + 2)) continue;
      (kind === 'magma' ? lakes : waterholes).push({ x, z, r, y: sample(x, z).floor + (kind === 'magma' ? 0.06 : 0.16), fall: rand() < 0.6 });
      kept.push({ x, z, r: r + 1 }); got++;
    }
  }

  // ---- Homes, each as its people build them
  const homeAt = (people, at, size, seed) => { const h = homeOf(people), s = h.scale * size; put({ kind: h.kind, ...at, scale: s, seed, look: kind === 'icecave' ? 'snow' : undefined }, { r: h.r * s, tall: h.roof[0] * s, peak: h.roof[1] * s }); kept.push({ x: at.x, z: at.z, r: h.r * s + 0.9 }); };
  const people = [];
  if (town) {
    const h = homeOf(kin), r = h.r * h.scale, spin = rand() * TURN; let homes = 0;
    kept.push({ x: town.x, z: town.z, r: 7 }); put({ kind: 'campfire', x: town.x, z: town.z, scale: 1.25 }, { r: 0.75, tall: 0.5 });
    for (let i = 0; i < 14 && homes < 7; i++) { const a = spin + (i % 7) * (TURN / 7) + (i > 6 ? 0.45 : 0), out = town.r - r - 2.2, x = town.x + Math.cos(a) * out, z = town.z + Math.sin(a) * out, c = sample(x, z); if (c.d > -r * 0.8 || c.ceil - c.floor < h.roof[1] * h.scale + 0.4 || tunnels.some((t) => toTunnel(t, x, z) < t.r + r + 0.4) || kept.some((k) => k.r < 7 && Math.hypot(k.x - x, k.z - z) < k.r + r)) continue; homeAt(kin, { x, z, yaw: Math.atan2(x - town.x, z - town.z) }, 0.95 + rand() * 0.1, homes++ % 3); }
    for (let i = 0; i < 4; i++) { const a = spin + 0.45 + i * (TURN / 4); put({ kind: 'lantern', x: town.x + Math.cos(a) * 6.4, z: town.z + Math.sin(a) * 6.4 }, { r: 0.18 }); }
    const at = (a, out) => ({ x: town.x + Math.cos(spin + a) * out, z: town.z + Math.sin(spin + a) * out }), stall = at(1.2, 5.4), yaw = Math.atan2(stall.x - town.x, stall.z - town.z); put({ kind: 'stall', ...stall, yaw, seed: 3 }, { w: 3, d: 1.5, yaw, tall: 1.05 }); for (const [a, s] of [[2.5, 1], [2.68, 0.75], [4.6, 0.9]]) put({ kind: 'barrel', ...at(a, 6), scale: s }, { r: 0.45 * s, tall: s });
    const stand = (role, q, more) => { const c = sample(q.x, q.z); people.push({ role, ...q, y: c.floor, yaw: Math.atan2(q.x - town.x, q.z - town.z), ...more }); }; stand('elder', at(3.4, 3), { stays: true }); stand('trader', at(1.2, 3.7), { stays: true }); for (let i = 0; i < 5; i++) stand('folk', at(rand() * TURN, 2.6 + rand() * 2.6), { roam: 3.5 });
  }

  // Who lives here
  const den = under ? null : rooms.filter((c) => c.role === 'fight').sort((a, b) => b.r - a.r)[0];
  rooms.forEach((c, i) => {
    c.floor = sample(c.x, c.z).floor;
    if (c.role === 'entry' || c.role === 'town') return;
    const pack = { id: `${id}r${i}`, x: c.x, z: c.z, y: c.floor, cave: id, biome: kind, lives, size: c.role === 'fight' ? 3 + Math.floor(rand() * 2) : 2 + Math.floor(rand() * 2), seed: Math.floor(rand() * 1e6), reach: c.r - 2 };
    if (c.role === 'lair') Object.assign(pack, { size: 1, lord, ...(under ? { giant: true } : { boss: true }) });
    if (c.role === 'seal') Object.assign(pack, { seal: true, ...(level > 2 && rand() < 0.5 && { giant: true, lord: 'rockgiant', size: 1 }) });
    packs.push(pack);
    // Those who live in a dungeon have built all their homes in its widest cavern, in a ring by the wall
    const peoples = c === den ? [...new Set(membersOf(pack).map((m) => kinOf(m.kind, clan)))].slice(0, 2) : [];
    if (peoples.length) for (let n = 0; n < 5; n++) { const people = peoples[n < 3 ? 0 : peoples.length - 1];
      const h = homeOf(people), s = 0.88, r = h.r * h.scale * s; for (let k = 0; k < 30; k++) { const a = rand() * TURN, out = c.r - r - 0.5 - (k % 3) * 0.4, x = c.x + Math.cos(a) * out, z = c.z + Math.sin(a) * out, q = sample(x, z); if (q.d > -r * 0.7 || q.ceil - q.floor < h.roof[1] * h.scale * s + 0.2 || tunnels.some((t) => toTunnel(t, x, z) < t.r + r + 0.3) || Math.hypot(x - c.x, z - c.z) < r + 2.2 || [...kept, ...lakes, ...waterholes].some((o) => Math.hypot(o.x - x, o.z - z) < o.r + r)) continue; homeAt(people, { x, z, yaw: Math.atan2(x - c.x, z - c.z) }, s, Math.floor(rand() * 3)); break; }
    }
    if (c.role === 'fight') return;
    if (c.role === 'treasure' || c.role === 'seal') {
      const a = Math.atan2(c.z - tunnels.find((t) => t.b === c || t.a === c).points[1].z, c.x - tunnels.find((t) => t.b === c || t.a === c).points[1].x);
      const x = c.x + Math.cos(a) * (c.r - 3), z = c.z + Math.sin(a) * (c.r - 3);
      if (c.role === 'treasure') { chests.push({ id: `${id}c${i}`, x, z, yaw: Math.atan2(Math.cos(a), Math.sin(a)), level: level + 1 }); put({ kind: 'treasure', x, z, yaw: Math.atan2(Math.cos(a), Math.sin(a)), scale: 0.9 }, { r: 0.95, tall: 0.65 }); }
      kept.push({ x, z, r: 2.4 });
    } else {
      const a = c.way, x = c.x + Math.cos(a) * (c.r - 3.4), z = c.z + Math.sin(a) * (c.r - 3.4);
      chests.push({ id: `${id}boss`, x, z, yaw: Math.atan2(Math.cos(a), Math.sin(a)), level: level + 3, boss: true });
      put({ kind: 'treasure', x, z, yaw: Math.atan2(Math.cos(a), Math.sin(a)), scale: 1.4 }, { r: 1.45, tall: 1 });
      kept.push({ x, z, r: 3 });
    }
  });
  // The door of the lair stays shut until the guardians of the seals are down.
  const p = door.points[2], q = door.points[1], l = Math.hypot(p.x - q.x, p.z - q.z), gate = seals.length ? { x: (p.x + q.x) / 2, z: (p.z + q.z) / 2, yaw: Math.atan2((p.x - q.x) / l, (p.z - q.z) / l), r: door.r } : null;
  if (gate) { gate.y = sample(gate.x, gate.z).floor; gate.wall = { x: gate.x, z: gate.z, w: door.r * 2 + 2.4, d: 0.8, yaw: gate.yaw, top: gate.y + 9, endless: true }; colliders.push(gate.wall); kept.push({ x: gate.x, z: gate.z, r: 3 }); }

  const s3 = () => Math.floor(rand() * 3), torch = (x, z) => put({ kind: 'torch', x, z }, { r: 0.15 });
  const DRESS = {
    crystal: (c, w) => { fill(c, w ? 10 : 5, w ? 16 : 8, (x, z, scale, big, i) => put({ kind: 'crystals', x, z, scale, seed: i % 5 }, big ? { r: 0.85 * scale } : null)); above(c, w ? 14 : 7, (i) => (i % 3 ? { kind: 'stalactite', scale: 0.6 + rand() * 0.8 } : { kind: 'crystals', scale: 0.5 + rand() * 0.5, seed: i % 5 })); },
    icecave: (c, w) => { fill(c, w ? 11 : 6, w ? 16 : 8, (x, z, scale, big, i) => put({ kind: 'icespikes', x, z, scale, seed: i % 3 }, big ? { r: 0.8 * scale } : null)); above(c, w ? 24 : 12, () => ({ kind: 'icicle', scale: 0.7 + rand() * 0.9, seed: s3() })); },
    shrooms: (c, w) => { fill(c, w ? 8 : 4, w ? 22 : 12, (x, z, scale, big, i) => { if (!big) return put({ kind: 'glowshroom', x, z, scale: 0.6 + scale, seed: i % 2 }); const cap = CAP.up * scale; put({ kind: 'giantshroom', x, z, scale, seed: i % 3 }, { r: 0.62 * scale, tall: cap }); const y = sample(x, z).floor; colliders.push({ x, z, r: CAP.r * scale, bottom: y + cap - 0.3 * scale, top: y + cap, peak: y + (CAP.up + CAP.tall) * scale }); }); above(c, w ? 14 : 7, (i) => (i % 2 ? { kind: 'hangroot', scale: 0.5 + rand() * 0.6, seed: s3() } : { kind: 'glowvine', scale: 0.6 + rand() * 0.6, seed: i % 5 })); },
    magma: (c, w) => { fill(c, w ? 12 : 6, w ? 12 : 6, (x, z, scale, big, i) => { const tall = 0.9 + rand() * 1.6; if (big && i % 2) put({ kind: 'basalt', x, z, tall }, { r: 0.85, tall }); else put({ kind: 'crystals', x, z, scale, seed: 5 }, big ? { r: 0.85 * scale } : null); }); above(c, w ? 20 : 9, () => ({ kind: 'stalactite', scale: 0.7 + rand() * 0.8 })); },
    goldmine: (c, w) => { fill(c, w ? 9 : 5, w ? 12 : 7, (x, z, scale, big, i) => { if (big && i % 4 === 1) put({ kind: 'goldcart', x, z, yaw: rand() * 3 }, { r: 0.8, tall: 1.1 }); else if (big && i % 4 === 3) put({ kind: 'lantern', x, z }, { r: 0.18 }); else put({ kind: 'goldvein', x, z, scale, seed: i % 3 }, big ? { r: 0.85 * scale } : null); }); above(c, w ? 16 : 8, (i) => (i % 4 ? { kind: 'stalactite', scale: 0.7 + rand() * 0.8 } : { kind: 'goldvein', scale: 0.7, seed: i % 3 })); },
    grotto: (c, w) => { fill(c, w ? 8 : 5, w ? 20 : 12, (x, z, scale, big, i) => put(big ? { kind: i % 3 ? 'boulder' : 'stump', look: i % 3 ? 'moss' : undefined, x, z, scale, seed: i % 2 } : { kind: i % 3 ? 'glowlily' : 'reeds', x, z, scale: scale + 0.3, seed: i % 3 ? i % 3 : i % 2 }, big ? { r: 0.8 * scale, tall: 0.72 * scale } : null)); if (w) for (const a of [0.8, 3.1, 5]) { const x = c.x + Math.cos(a + c.way) * c.r * 0.55, z = c.z + Math.sin(a + c.way) * c.r * 0.55; if (!onWay(x, z) && sample(x, z).d < -1.5 && c.role !== 'lair') put({ kind: 'rootpillar', x, z, seed: a > 3 ? 1 : 0 }, { r: 1.15 }); } above(c, w ? 18 : 9, (i) => ({ kind: i % 3 ? 'hangroot' : 'glowvine', scale: 0.6 + rand() * 0.6, seed: i % (i % 3 ? 3 : 5) })); },
    roots: (c, w) => { fill(c, w ? 9 : 5, w ? 18 : 10, (x, z, scale, big, i) => put(big ? { kind: i % 3 ? 'stump' : 'boulder', look: i % 3 ? undefined : 'moss', x, z, scale, seed: i % 2 } : { kind: i % 3 ? 'mushroom' : 'glowshroom', x, z, scale: scale + 0.5, seed: i % 2 }, big ? { r: 0.65 * scale, tall: 0.72 * scale } : null)); if (w) for (const a of [0.8, 2.4, 4, 5.4]) { const x = c.x + Math.cos(a + c.way) * c.r * 0.7, z = c.z + Math.sin(a + c.way) * c.r * 0.7; if (!onWay(x, z) && sample(x, z).d < -1.5 && !kept.some((k) => Math.hypot(k.x - x, k.z - z) < k.r + 1.3)) put({ kind: 'rootpillar', x, z, seed: a > 3 ? 1 : 0 }, { r: 1.15 }); } above(c, w ? 24 : 12, (i) => ({ kind: i % 4 ? 'hangroot' : 'glowvine', scale: 0.7 + rand() * 0.8, seed: i % (i % 4 ? 3 : 5) })); },
    crypt: (c, w) => {
      const n = w ? 6 : 4;
      for (let i = 0; i < n; i++) { const a = c.way + ((i + 0.5) / n) * TURN, x = c.x + Math.cos(a) * c.r * 0.6, z = c.z + Math.sin(a) * c.r * 0.6; if (onWay(x, z) || tunnels.some((t) => toTunnel(t, x, z) < t.r)) continue; const tall = i % 3 === 2 ? 2 + rand() * 2 : 7, y = sample(x, z).floor - 0.2; props.push({ kind: 'ruin', x, y, z, yaw: 0, scale: 1, w: 1.3, d: 1.3, tall }); colliders.push({ x, z, w: 1.3, d: 1.3, yaw: 0, top: y + tall, endless: tall > 5 }); kept.push({ x, z, r: 1.6 }); }
      fill(c, w ? 8 : 5, w ? 8 : 5, (x, z, scale, big, i) => { if (big) { if (i % 3 === 0) put({ kind: 'plinth', x, z, seed: i % 8 }, { r: 0.46, tall: 0.9 }); else if (i % 3 === 1) torch(x, z); else put({ kind: 'bones', x, z, scale: 0.7, seed: i % 2 }); } else put({ kind: i % 2 ? 'bones' : 'boulder', look: 'moss', x, z, scale: 0.4 + rand() * 0.3, seed: i % 2 }); });
      above(c, w ? 6 : 3, () => ({ kind: 'hangroot', scale: 0.4 + rand() * 0.4, seed: s3() }));
    },
  };
  for (const c of rooms) DRESS[kind](c, c.r > 8.6);
  // Light for the way through the tunnels, now on one side and then on the other
  const light = { crystal: 'crystals', icecave: 'icespikes', shrooms: 'glowshroom', magma: 'crystals', goldmine: 'lantern', grotto: 'glowlily', crypt: 'torch', roots: 'glowshroom' }[kind];
  for (const t of tunnels) {
    let left = 3, side = 1;
    for (let k = 1; k < t.points.length; k++) {
      const a = t.points[k - 1], b = t.points[k], s1 = Math.hypot(b.x - a.x, b.z - a.z);
      let s = left;
      for (; s < s1; s += 5.5, side = -side) { const o = (t.r - 0.35) * side, x = mix(a.x, b.x, s / s1) - ((b.z - a.z) / s1) * o, z = mix(a.z, b.z, s / s1) + ((b.x - a.x) / s1) * o, c = sample(x, z); if (c.d < 0 && c.d > -0.95 && !kept.some((q) => q.r > 2.5 && Math.hypot(q.x - x, q.z - z) < 1.6)) put({ kind: light, x, z, scale: ['torch', 'lantern'].includes(light) ? 1 : light === 'glowshroom' ? 0.9 : 0.45, seed: kind === 'magma' ? 5 : s3() % (light === 'glowshroom' ? 2 : 3) }); }
      left = s - s1;
    }
  }

  /** How much of the kind of dungeon there is at a spot. The rest is plain tunnel. */
  const shares = (x, z) => { const c = sample(x, z); return { [kind]: smooth(4, 22, c.inside) }; };
  /** 0 at the way in, 1 in the lair. Caverns on the side count like those they lie next to. */
  const far = new Map([[entry, 0], ...(town ? [[town, 0.1]] : []), [lair, 1], ...spine.map((c, i) => [c, (i + 1) / (spine.length + 1)])]); for (const t of tunnels) for (const [a, b] of [[t.a, t.b], [t.b, t.a]]) if (!far.has(b) && far.has(a)) far.set(b, far.get(a));
  const deep = (x, z) => far.get(rooms.reduce((p, c) => (Math.hypot(c.x - x, c.z - z) - c.r < Math.hypot(p.x - x, p.z - z) - p.r ? c : p))) ?? 0.5;
  const wall = (at, r) => { const c = sample(at.x, at.z); if (c.roofed && at.y + 1.4 > c.ceil) at.y = Math.max(c.floor, c.ceil - 1.4); if (c.d < -r || c.d > 50) return false; const w = away(at.x, at.z); at.x += w.x * (c.d + r); at.z += w.z * (c.d + r); return true; };
  // The rocks that frame the opening
  for (const s of [-1, 1]) colliders.push({ x: mx - dz * s * (OPEN.r + 0.85), z: mz + dx * s * (OPEN.r + 0.85), r: 0.95, top: my + 5, endless: true });
  return new Zone({
    kind: 'cave', id, look: kind, town, people, trim, biome, name, deep, seed: worldSeed, props, colliders, packs, chests, rooms, tunnels, gate, seals: seals.map((c) => `${id}r${rooms.indexOf(c)}`), spawn: { x: mx - dx * 7, y: my, z: mz - dz * 7, yaw: Math.atan2(-dx, -dz) }, lair, mouth: { x: mx, y: my, z: mz, dx, dz },
    pools: lakes.map((p) => ({ ...p, r: p.r - 0.5 })), waters: waterholes.map((w) => ({ ...w, r: w.r - 0.2 })),
    caves: { sample, skin, box, away, shares, lakes, ponds: waterholes, kinds: [kind] },
    ground: (x, z) => sample(x, z).floor,
    ceiling: (x, z) => { const c = sample(x, z); return c.d < 1 && c.roofed ? c.ceil : Infinity; },
    /** Keeps someone out of the rock, and below it. */
    wall,
    /** True in the rock, or so close to it that a camera would look through. */
    rock(x, y, z, size) { const c = sample(x, z); return c.roofed && skin(x, y, z, c) > -size; },
    /** True for a point between the floor and the ceiling, or right in front of the opening. */
    holds(x, y, z) { const c = sample(x, z); return c.d < 0.4 && y < c.ceil + 0.6 && y > c.floor - 3; },
    /** How high the hills have to be for it: level in front of the opening, and thick enough everywhere else. h: their height without it. */
    cover(x, z, h) { const c = sample(x, z); if (c.d > REACH) return h; if (!c.roofed) return mix(c.floor, h, smooth(0, 6, c.d)); return Math.max(h, c.ceil + ROOF - Math.max(0, c.d - 1) * 1.05); },
    /** Everything it takes up, as circles seen from above. */
    dug: [...rooms.map(({ x, z, r }) => ({ x, z, r })), ...tunnels.flatMap((t) => t.points.slice(1).flatMap((p, i) => [0.25, 0.5, 0.75, 1].map((k) => ({ x: mix(t.points[i].x, p.x, k), z: mix(t.points[i].z, p.z, k), r: t.r }))))],
  });
}

function nearLine(p, a, b) {
  const vx = b.x - a.x, vz = b.z - a.z, u = Math.min(1, Math.max(0, ((p.x - a.x) * vx + (p.z - a.z) * vz) / (vx * vx + vz * vz || 1)));
  return Math.hypot(p.x - a.x - vx * u, p.z - a.z - vz * u);
}
