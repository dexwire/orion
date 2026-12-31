// Makes the open land of a world from its seed: hills, biomes, a walled town, villages, roads, the ways into dungeons, and everything that stands around.
// No drawing here. view/land.js draws it, and the game walks on it.
import { KEEP, MIRROR, WALL, WELL } from '../art/shape.js';
import { mix, noise, random, smooth } from '../art/noise.js';
import { Zone, seedOf, turned } from './zone.js';
import { dungeonName, freshName, placeName } from './names.js';

export const SIZE = 512, HALF = SIZE / 2;
export const RADIUS = 232; // how far out heroes can go
const RIM = 224; // where the cliffs around the land begin
export const BIOMES = ['meadow', 'forest', 'swamp', 'snow', 'desert', 'canyon', 'volcano'];
/** The kind of dungeon below each biome. */
const DEEP = { meadow: ['crypt', 'crystal'], forest: ['shrooms', 'crypt'], swamp: ['grotto', 'shrooms'], snow: ['icecave'], desert: ['crystal', 'crypt'], canyon: ['goldmine'], volcano: ['magma'] };
const MOUTH = { meadow: 'forest', forest: 'forest', swamp: 'marsh', snow: 'snow', desert: 'desert', canyon: 'canyon', volcano: 'volcano' };
const HOMES = { house: { r: 2.6, roof: [2.5, 5.2] }, burrow: { r: 1.7, roof: [1.45, 2.35] }, gnomehut: { r: 1.25, roof: [2.5, 3.4] }, roost: { r: 1.75, roof: [3.3, 4.55] } };
const RAD = Math.PI / 180, TURN = Math.PI * 2;
const TOWN_FLAT = 43, VILLAGE_FLAT = 20;

const segment = (x, z, a, b) => {
  const vx = b.x - a.x, vz = b.z - a.z, u = Math.min(1, Math.max(0, ((x - a.x) * vx + (z - a.z) * vz) / (vx * vx + vz * vz || 1)));
  return Math.hypot(x - a.x - vx * u, z - a.z - vz * u);
};
const gap = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));

export function createLand(worldSeed) {
  const rand = random(seedOf(`land ${worldSeed}`)), pick = (list) => list[Math.floor(rand() * list.length)];
  const shuffle = (list) => { const l = [...list]; for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };
  const ox = 200 + rand() * 4000, oz = 200 + rand() * 4000;
  const rough = (x, z, f, k = 0) => noise((x + ox) * f + k * 17.3, (z + oz) * f + k * 31.7);

  // ---- Where everything is
  const town = { x: (rand() - 0.5) * 70, z: (rand() - 0.5) * 70, yaw: rand() * TURN, r: TOWN_FLAT, name: placeName(rand) };
  const wild = shuffle(BIOMES.slice(1));
  const names = [...wild, 'meadow', pick(BIOMES)], turn = rand() * TURN, count = names.length;
  // Levels go up from one side of the town to the other, so there is always an easy way to begin with.
  const levels = shuffle([1, 2, 3, 4, 5, 6, 7, 8]);
  const sites = names.map((biome, i) => {
    const a = turn + ((i + (rand() - 0.5) * 0.35) / count) * TURN, out = 138 + rand() * 38;
    return { biome, x: Math.cos(a) * out, z: Math.sin(a) * out, a, level: levels[i] };
  });
  // Five ways down, and two villages where there is none
  const order = shuffle(sites), dungeons = [], villages = [];
  const low = sites.find((s) => s.level === 1);
  order.sort((a, b) => (a === low ? -1 : b === low ? 1 : 0));
  for (const s of order) {
    const home = Math.atan2(town.z - s.z, town.x - s.x);
    if (dungeons.length < 5) {
      const kind = pick(DEEP[s.biome]), at = { x: s.x + Math.cos(home) * 22, z: s.z + Math.sin(home) * 22 };
      // dx, dz: the way in, away from the town
      dungeons.push({ id: `d${dungeons.length}`, kind, look: MOUTH[s.biome], biome: s.biome, level: s.level + 1, name: dungeonName(rand, kind), ...at, dx: -Math.cos(home), dz: -Math.sin(home), site: s });
    } else if (villages.length < 2) {
      const home = { snow: 'house', swamp: 'house', canyon: 'burrow', desert: 'burrow', volcano: 'burrow', forest: 'gnomehut', meadow: 'roost' }[s.biome];
      villages.push({ x: s.x * 0.92, z: s.z * 0.92, r: VILLAGE_FLAT, home, look: s.biome === 'snow' ? 'snow' : undefined, biome: s.biome, name: placeName(rand), site: s });
    }
  }
  const snowy = sites.filter((s) => s.biome === 'snow'), fiery = sites.filter((s) => s.biome === 'volcano');
  const away = (s, by) => ({ x: s.x + Math.cos(s.a) * by, z: s.z + Math.sin(s.a) * by });
  const peaks = snowy.map((s) => away(s, 26)), cones = fiery.map((s) => away(s, 24));

  // ---- Gates and roads: one gate for every few places that lie in the same direction
  const goals = [...dungeons.map((d) => ({ x: d.x - d.dx * 7, z: d.z - d.dz * 7 })), ...villages.map((v) => ({ ...v, stop: 7 }))];
  const gates = [];
  for (const g of goals) {
    const a = Math.atan2(g.z - town.z, g.x - town.x);
    let gate = gates.find((q) => gap(q.a, a) < 58 * RAD);
    if (!gate) gates.push(gate = { a, goals: [] });
    gate.goals.push(g);
  }
  const back = Math.atan2(-Math.cos(town.yaw), -Math.sin(town.yaw)); // where the castle stands
  for (const g of gates) if (gap(g.a, back) < 0.75) town.yaw += Math.PI - 0.1; // no gate behind the castle, if that helps
  const castle = Math.atan2(-Math.cos(town.yaw), -Math.sin(town.yaw));
  gates.sort((a, b) => ((a.a % TURN) + TURN) % TURN - ((b.a % TURN) + TURN) % TURN);
  const roads = [];
  for (const g of gates) {
    const out = (r) => ({ x: town.x + Math.cos(g.a) * r, z: town.z + Math.sin(g.a) * r });
    roads.push([out(9), out(50)]);
    for (const to of g.goals) {
      const from = out(50), l = Math.hypot(to.x - from.x, to.z - from.z), n = Math.max(2, Math.round(l / 26)), nx = -(to.z - from.z) / l, nz = (to.x - from.x) / l, bend = (rand() - 0.5) * 20, points = [from];
      for (let i = 1; i < n; i++) {
        const t = i / n, side = Math.sin(t * Math.PI) * bend + (rand() - 0.5) * 9;
        points.push({ x: mix(from.x, to.x, t) + nx * side, z: mix(from.z, to.z, t) + nz * side });
      }
      points.push({ x: to.x, z: to.z });
      roads.push(points);
    }
  }
  const n = SIZE + 1;
  const trod = new Float32Array(n * n).fill(20); // metres to the closest road, up to 20
  for (const r of roads) for (let i = 1; i < r.length; i++) {
    const a = r[i - 1], b = r[i];
    for (let z = Math.floor(Math.min(a.z, b.z) - 20); z <= Math.max(a.z, b.z) + 20; z++) for (let x = Math.floor(Math.min(a.x, b.x) - 20); x <= Math.max(a.x, b.x) + 20; x++) {
      if (Math.abs(x) > HALF || Math.abs(z) > HALF) continue;
      const k = (z + HALF) * n + x + HALF, d = segment(x, z, a, b);
      if (d < trod[k]) trod[k] = d;
    }
  }
  const spot = (x, z) => Math.min(n - 1, Math.max(0, Math.round(z + HALF))) * n + Math.min(n - 1, Math.max(0, Math.round(x + HALF)));
  const trodden = (x, z) => trod[spot(x, z)];

  // ---- Biomes, looked up on a grid of two metres
  const B = SIZE / 2 + 1, shares = new Float32Array(B * B * BIOMES.length);
  const kindOf = sites.map((s) => BIOMES.indexOf(s.biome)), far = sites.map(() => 0);
  for (let j = 0; j < B; j++) for (let i = 0; i < B; i++) {
    const x = i * 2 - HALF, z = j * 2 - HALF, k = (j * B + i) * BIOMES.length;
    const w = smooth(54, 68, Math.hypot(x - town.x, z - town.z) + (rough(x, z, 0.06, 1) - 0.5) * 14);
    let close = Infinity, least = Infinity, total = 0;
    sites.forEach((s, q) => { far[q] = Math.hypot(x - s.x, z - s.z); close = Math.min(close, far[q]); });
    sites.forEach((s, q) => { if (far[q] - close > 44) far[q] = Infinity; else least = Math.min(least, far[q] += (rough(x, z, 0.045, 3 + q) - 0.5) * 28); });
    const part = far.map((d) => { const v = smooth(12, 0, d - least); total += v; return v; });
    part.forEach((v, q) => { shares[k + kindOf[q]] += (v * w) / total; });
    shares[k] += 1 - w;
  }
  /** How much of each biome a point belongs to, from 0 to 1. */
  const biomes = (x, z) => {
    const px = Math.min(B - 1.001, Math.max(0, (x + HALF) / 2)), pz = Math.min(B - 1.001, Math.max(0, (z + HALF) / 2)), i = Math.floor(px), j = Math.floor(pz), u = px - i, v = pz - j, out = {};
    const a = (j * B + i) * 7, b = a + B * 7;
    for (let q = 0; q < 7; q++) out[BIOMES[q]] = (shares[a + q] * (1 - u) + shares[a + 7 + q] * u) * (1 - v) + (shares[b + q] * (1 - u) + shares[b + 7 + q] * u) * v;
    return out;
  };
  const biomeAt = (x, z) => { const b = biomes(x, z); return BIOMES.reduce((a, c) => (b[c] > b[a] ? c : a)); };
  const levelAt = (x, z) => {
    if (Math.hypot(x - town.x, z - town.z) < 74) return 1;
    let best = sites[0], d = Infinity;
    for (const s of sites) { const e = Math.hypot(x - s.x, z - s.z); if (e < d) { d = e; best = s; } }
    return best.level;
  };

  // ---- Heights
  const raw = (x, z) => {
    let calm = smooth(TOWN_FLAT + 1, 74, Math.hypot(x - town.x, z - town.z));
    for (const v of villages) calm *= smooth(v.r, v.r + 26, Math.hypot(x - v.x, z - v.z));
    const b = biomes(x, z), path = trodden(x, z);
    let h = (rough(x, z, 0.028) - 0.42) * 8 * (1 - b.desert * 0.7 - b.swamp * 0.8 - b.canyon * 0.6) + (rough(x, z, 0.09, 2) - 0.5) * 1.6 * (1 - b.desert);
    h += (b.meadow + b.forest * 0.5) * Math.max(0, rough(x, z, 0.034, 5) - 0.22) * 17;
    if (b.desert > 0) {
      const wave = x * 0.17 + z * 0.09 + rough(x, z, 0.025, 6) * 9;
      h += b.desert * (1.7 + 1.5 * Math.sin(wave + 0.5 * Math.sin(wave)));
      const table = smooth(0.62, 0.69, rough(x, z, 0.04, 7));
      if (table > 0) h += b.desert * table * 8 * smooth(8, 13, path);
    }
    h -= b.swamp * 1.2;
    if (b.canyon > 0) {
      const hollow = smooth(0.42, 0.6, rough(x, z, 0.03, 8)) * 14; // wide places between the tables
      const wall = Math.min(path, 16 - hollow + 3) + (rough(x, z, 0.07, 9) - 0.5) * 7;
      h += b.canyon * (smooth(8, 10.5, wall) * 6 + smooth(14.5, 17, wall) * 6);
    }
    h *= calm;
    for (const p of peaks) {
      const d = Math.hypot(x - p.x, z - p.z), folds = Math.abs(rough(x, z, 0.05, 10) - 0.5) * 2;
      h += smooth(66, 4, d) * 32 + folds * 6 * smooth(65, 42, d) * smooth(3, 20, d);
    }
    for (const p of cones) { const d = Math.hypot(x - p.x, z - p.z); h += 27 * smooth(58, 12, d) - 7 * smooth(15.5, 9.5, d); }
    const edge = Math.max(0, Math.hypot(x, z) - RIM + (rough(x, z, 0.05, 11) - 0.5) * 7);
    return h + Math.min(edge ** 1.5 * 0.85, 22 + rough(x, z, 0.06, 12) * 16);
  };
  const level = (o) => Object.assign(o, { y: raw(o.x, o.z) });
  // Lava in the craters and around them, water in the low places
  const clear = (x, z, r) => Math.hypot(x, z) < RIM - r - 6 && Math.hypot(x - town.x, z - town.z) > 58 + r && villages.every((v) => Math.hypot(x - v.x, z - v.z) > v.r + r + 8) && dungeons.every((d) => Math.hypot(x - d.x, z - d.z) > r + 16) && trodden(x, z) > r + 4;
  const pools = cones.map((p) => level({ ...p, r: 9 })), ponds = [];
  const lay = (list, tries, most, suits, size, more) => { let got = 0; for (let i = 0; i < tries && got < most; i++) { const a = rand() * TURN, d = Math.sqrt(rand()) * RIM, x = Math.cos(a) * d, z = Math.sin(a) * d, r = size(); if (biomes(x, z)[suits] < 0.75 || !clear(x, z, r) || [...pools, ...ponds].some((p) => Math.hypot(p.x - x, p.z - z) < p.r + r + 6)) continue; list.push(level({ x, z, r, ...more })); got++; } };
  lay(pools, 200, 3, 'volcano', () => 3.4 + rand() * 1.6);
  lay(ponds, 300, 7, 'swamp', () => 5 + rand() * 3.5, { bog: true });
  lay(ponds, 200, 2, 'meadow', () => 6 + rand() * 4);
  lay(ponds, 200, 1, 'desert', () => 7.5, { oasis: true });
  lay(ponds, 200, 1, 'snow', () => 9 + rand() * 3, { ice: true });
  for (const d of dungeons) level(Object.assign(d, { r: 6 }));
  const camps = [];
  const map = new Float32Array(n * n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const x = i - HALF, z = j - HALF;
    let h = raw(x, z);
    for (const d of dungeons) {
      const dx = x - d.x, dz = z - d.z;
      if (Math.abs(dx) > 26 || Math.abs(dz) > 26) continue;
      // Level in front of the opening, and a hill of rock behind it
      const s = dx * d.dx + dz * d.dz, t = Math.abs(dx * d.dz - dz * d.dx), l = Math.hypot(dx + d.dx * 4, dz + d.dz * 4);
      h = mix(d.y, h, smooth(8, 17, l));
      const hill = smooth(2, 4.6, s) * smooth(25, 10, s) * smooth(13, 6, t);
      h = Math.max(h, d.y + hill * (8.5 + 3 * rough(x, z, 0.15, 13)));
    }
    for (const p of ponds) {
      const d = Math.hypot(x - p.x, z - p.z);
      if (d > p.r + 9) continue;
      h = mix(p.y, h, smooth(p.r + 1, p.r + 8, d)) - (p.ice ? 0 : 0.95 * smooth(p.r, p.r - 3.5, d));
    }
    for (const p of pools) { const d = Math.hypot(x - p.x, z - p.z); if (d < p.r + 5) h = mix(p.y + 0.25, h, smooth(p.r + 0.6, p.r + 4, d)) - 1.1 * smooth(p.r + 0.4, p.r - 1, d); }
    map[j * n + i] = h;
  }
  /** The same triangles as the drawn ground, so feet meet it exactly. */
  const height = (x, z) => {
    const px = Math.min(SIZE - 0.001, Math.max(0, x + HALF)), pz = Math.min(SIZE - 0.001, Math.max(0, z + HALF)), i = Math.floor(px), j = Math.floor(pz), u = px - i, v = pz - j;
    const a = map[j * n + i], d = map[j * n + i + 1], b = map[(j + 1) * n + i], c = map[(j + 1) * n + i + 1];
    return u + v <= 1 ? a + u * (d - a) + v * (b - a) : c + (1 - u) * (b - c) + (1 - v) * (d - c);
  };
  const steepness = (x, z) => Math.hypot(height(x + 1.5, z) - height(x - 1.5, z), height(x, z + 1.5) - height(x, z - 1.5)) / 3;

  // ---- What stands there
  const props = [], colliders = [], folk = [], packs = [], chests = [], exits = [], drums = [];
  const named = new Set();
  const taken = new Map(), KEY = 16;
  const take = (x, z, r) => { const t = { x, z, r }, w = r + 3; for (let i = Math.floor((x - w) / KEY); i <= (x + w) / KEY; i++) for (let j = Math.floor((z - w) / KEY); j <= (z + w) / KEY; j++) { const k = i * 1000 + j; if (!taken.has(k)) taken.set(k, []); taken.get(k).push(t); } };
  const free = (x, z, r) => (taken.get(Math.floor(x / KEY) * 1000 + Math.floor(z / KEY)) ?? []).every((t) => Math.hypot(t.x - x, t.z - z) > t.r + r);
  const put = (prop, shape) => {
    const y = prop.y ?? height(prop.x, prop.z);
    props.push({ yaw: rand() * TURN, scale: 1, ...prop, y });
    if (shape) { const { roof, tall, ...c } = shape, endless = tall === undefined && !roof; colliders.push({ x: prop.x, z: prop.z, ...c, endless, top: roof ? y + roof[0] : y + (tall ?? 14), ...(roof && { peak: y + roof[1] }) }); }
    return y;
  };
  const home = (kind, at, scale, more = {}) => put({ kind, ...at, scale, ...more }, { r: HOMES[kind].r * scale, roof: HOMES[kind].roof.map((v) => v * scale) });
  const drum = (x, z, speed) => { const y = height(x, z); props.push({ kind: 'drum', x, y, z, yaw: 0, scale: 1 }); drums.push({ x, y: y + 0.6, z, r: 0.95, speed }); };

  buildTown();
  for (const [i, v] of villages.entries()) buildVillage(v, i);
  for (const d of dungeons) {
    props.push({ kind: 'cavemouth', x: d.x, y: d.y, z: d.z, yaw: Math.atan2(-d.dx, -d.dz), scale: 1, look: d.look });
    for (const s of [-1, 1]) {
      colliders.push({ x: d.x - d.dz * s * 3.75, z: d.z + d.dx * s * 3.75, r: 0.95, top: d.y + 5, endless: true });
      put({ kind: 'torch', x: d.x - d.dx * 1.8 - d.dz * s * 4.1, z: d.z - d.dz * 1.8 + d.dx * s * 4.1 }, { r: 0.15 });
    }
    colliders.push({ x: d.x + d.dx * 2.4, z: d.z + d.dz * 2.4, w: 7, d: 1, yaw: Math.atan2(d.dx, d.dz), top: d.y + 8, endless: true });
    exits.push({ x: d.x + d.dx * 0.6, y: d.y, z: d.z + d.dz * 0.6, r: 2.4, to: d.id, name: d.name, level: d.level, kind: d.kind, yaw: Math.atan2(d.dx, d.dz), out: { x: d.x - d.dx * 6, z: d.z - d.dz * 6, yaw: Math.atan2(d.dx, d.dz) } });
    take(d.x, d.z, 9); take(d.x - d.dx * 8, d.z - d.dz * 8, 6);
  }
  for (const p of [...pools, ...ponds]) take(p.x, p.z, p.r + 1.2);
  furnishPonds();
  layCamps();
  plant();

  const waters = [{ ...turned(town, town.yaw, 0, 0), r: 1.05, y: height(town.x, town.z) + WELL.water }, ...ponds.filter((p) => !p.ice).map((p) => ({ x: p.x, z: p.z, r: p.r - 0.6, y: p.y - 0.2, bog: p.bog }))];
  return new Zone({
    kind: 'land', seed: worldSeed, size: SIZE, radius: RADIUS, rim: RIM, height, biomes, biomeAt, levelAt, trodden, props, colliders, folk, packs, chests, exits, drums, camps, town, villages, dungeons, sites, pools, ponds, waters, roads,
    spawn: { ...turned(town, town.yaw, 0, 9), yaw: town.yaw },
    haven: (x, z) => Math.hypot(x - town.x, z - town.z) < 44 || villages.some((v) => Math.hypot(x - v.x, z - v.z) < v.r + 2),
  });

  function buildTown() {
    const T = (x, z) => turned(town, town.yaw, x, z), at = (kind, x, z, more, shape) => put({ kind, ...T(x, z), ...more, yaw: town.yaw + (more?.yaw ?? 0) }, shape && { ...shape, ...(shape.w && { yaw: town.yaw + (more?.yaw ?? 0) }) });
    const block = (x, z, c) => colliders.push({ ...T(x, z), ...c, yaw: town.yaw + (c.yaw ?? 0) });
    take(town.x, town.z, TOWN_FLAT + 3);
    const floor = height(town.x, town.z), stairs = [];
    town.y = floor;
    // The well in the middle, with three steps over its rim
    at('well', 0, 0, {}, { r: 1, tall: WELL.floor });
    for (let i = 0; i < 12; i++) { const yaw = (i * Math.PI) / 6; block(Math.sin(yaw) * 1.2, Math.cos(yaw) * 1.2, { w: 0.74, d: 0.3, yaw, top: floor + WELL.rim, thin: true }); }
    for (const { z, top } of WELL.steps) block(0, z, { w: WELL.wide, d: 0.42, top: floor + top, thin: true });
    block(0, 0, { w: 3.1, d: 2, bottom: floor + 2.75, top: floor + 3.3, thin: true });

    // The wall from gate to gate, with a tower on each side of every gate
    const { r, deep, top, gate, tower, arch } = WALL, half = Math.asin(gate / r);
    gates.forEach((g, i) => {
      const next = gates[(i + 1) % gates.length].a, a = g.a + half; let b = next - half;
      while (b <= a) b += TURN;
      const pieces = Math.max(1, Math.ceil(((b - a) * r) / 6.6)), step = (b - a) / pieces, w = 2 * r * Math.sin(step / 2);
      for (let k = 0; k < pieces; k++) {
        const m = a + step * (k + 0.5), out = r * Math.cos(step / 2), yaw = Math.PI / 2 - m, wide = Number((w + 0.5).toFixed(2));
        put({ kind: 'castlewall', x: town.x + Math.cos(m) * out, z: town.z + Math.sin(m) * out, y: floor, yaw, w: wide, seed: k % 2 }, { w: wide, d: deep, yaw, tall: top });
        const edge = out + deep / 2 - 0.2;
        colliders.push({ x: town.x + Math.cos(m) * edge, z: town.z + Math.sin(m) * edge, w: wide, d: 0.4, yaw, top: floor + top + 1, bottom: floor + top - 0.5, thin: true });
        if (k !== Math.floor(pieces / 2) || pieces < 4 || gap(m, castle) < 0.5) continue;
        const steps = Math.ceil(top / WALL.step), inner = out - deep / 2 - WALL.wide / 2, along = { x: -Math.sin(m), z: Math.cos(m) };
        put({ kind: 'wallstairs', x: town.x + Math.cos(m) * inner, z: town.z + Math.sin(m) * inner, y: floor, yaw });
        for (let s = 0; s < steps; s++) { const by = (s - (steps - 1) / 2) * WALL.tread; colliders.push({ x: town.x + Math.cos(m) * inner + along.x * by, z: town.z + Math.sin(m) * inner + along.z * by, w: WALL.tread, d: WALL.wide, yaw, top: floor + ((s + 1) * top) / steps, thin: true }); }
        stairs.push(m);
      }
      const yaw = Math.PI / 2 - g.a, x = town.x + Math.cos(g.a) * r, z = town.z + Math.sin(g.a) * r;
      put({ kind: 'gatehouse', x, z, y: floor, yaw, seed: i % 7 });
      colliders.push({ x, z, w: gate * 2 + 1, d: deep, yaw, top: floor + top, bottom: floor + arch, thin: true });
      for (const s of [-1, 1]) { const out = r + 2.4, aside = (gate + tower + 0.2) * s; colliders.push({ x: town.x + Math.cos(g.a) * out - Math.sin(g.a) * aside, z: town.z + Math.sin(g.a) * out + Math.cos(g.a) * aside, r: tower, top: floor + 9, endless: true }); }
    });

    // The castle: walls around an open hall, with a roof to walk on
    const K = KEEP;
    at('castle', K.x, K.z, {});
    const wall = (dx, dz, w, d, more = {}) => block(K.x + dx, K.z + dz, { w, d, top: floor + K.top, ...more });
    wall(0, -(K.d - K.thick) / 2, K.w, K.thick);
    for (const s of [-1, 1]) {
      const front = K.w / 2 - K.arch;
      wall((s * (K.w - K.thick)) / 2, 0, K.thick, K.d);
      wall(s * (K.arch + front / 2), (K.d - K.thick) / 2, front, K.thick);
      for (const e of [-1, 1]) block(K.x + (s * K.w) / 2, K.z + (e * K.d) / 2, { r: K.tower, top: floor + 10.5, endless: true });
    }
    wall(0, 0, K.w, K.d, { bottom: floor + K.bottom });
    wall(0, -(K.d - K.back.d) / 2, K.back.w, K.back.d, { bottom: floor + K.bottom, top: floor + K.back.top });
    for (const [sx, sz, up] of K.dais) wall(0, -K.d / 2 + K.thick + sz / 2, sx, sz, { top: floor + up });
    wall(0, -K.d / 2 + K.thick + 0.5, 1.3, 0.8, { top: floor + 2.4 });

    // The Worldglass on the square: the way to the worlds of friends
    const glass = { x: 0, z: -10.5 };
    at('mirror', glass.x, glass.z, {}, { r: MIRROR.r, tall: MIRROR.up });
    block(glass.x, glass.z + MIRROR.glass, { w: 1.9, d: 0.3, top: floor + 3.2 });
    town.glass = { ...T(glass.x, glass.z), y: floor + MIRROR.up, yaw: town.yaw };
    for (const s of [-1, 1]) at('banner', s * 3.4, -10.5, { seed: s > 0 ? 1 : 0 }, { r: 0.18 });

    // Houses in a ring inside the wall, wherever there is no gate, castle or stairs
    const kinds = shuffle(['cottage', 'cottage', 'cottage', pick(['house', 'burrow', 'gnomehut', 'roost'])]);
    const homes = [];
    for (let i = 0, a = rand() * TURN, end = a + TURN - 0.24; a < end; a += 0.27 + rand() * 0.14) {
      if (gap(a, castle) < 0.68 || gates.some((g) => gap(g.a, a) < 0.25) || stairs.some((s) => gap(s, a) < 0.24)) continue;
      const out = 25.6 + rand() * 1.6, kind = kinds[i % kinds.length], scale = 0.98 + rand() * 0.18, spot = { x: town.x + Math.cos(a) * out, z: town.z + Math.sin(a) * out }, yaw = Math.atan2(Math.cos(a), Math.sin(a));
      if (kind === 'cottage') put({ kind, ...spot, yaw, scale, seed: i % 4 }, { r: 2.6 * scale, roof: [2.6 * scale, 5.2 * scale] });
      else home(kind, spot, scale * (kind === 'burrow' ? 1.3 : 1.05), { yaw, seed: i % 3 });
      homes.push({ ...spot, a, r: 2.7 }); i++;
    }
    // The market around the square
    const busy = [{ ...town.glass, r: 3.6 }, { ...T(0, 9), r: 4.5 }, { ...T(0, 5), r: 3.5 }, ...homes];
    const roomy = (x, z, r) => { const p = T(x, z), a = Math.atan2(p.z - town.z, p.x - town.x); return busy.every((b) => Math.hypot(b.x - p.x, b.z - p.z) > b.r + r) && gates.every((g) => gap(g.a, a) * Math.hypot(x, z) > 2.6 + r) && !(Math.abs(x) < 10 && z < -15); };
    const stalls = [];
    for (let k = 0, tries = 0; k < 6 && tries < 200; tries++) {
      const a = rand() * TURN, out = 11 + rand() * 5.5, x = Math.cos(a) * out, z = Math.sin(a) * out;
      if (!roomy(x, z, 2.4)) continue;
      const yaw = Math.atan2(-x, -z) + Math.PI;
      at('stall', x, z, { yaw, seed: k }, { w: 3, d: 1.5, tall: 1.05 });
      const spot = T(x, z); busy.push({ ...spot, r: 2.2 }); stalls.push({ ...spot, a, x0: x, z0: z }); k++;
    }
    for (let k = 0, tries = 0; k < 22 && tries < 300; tries++) {
      const a = rand() * TURN, out = 8 + rand() * 24, x = Math.cos(a) * out, z = Math.sin(a) * out, what = k < 9 ? 'lantern' : k < 16 ? 'barrel' : 'tree', s = what === 'barrel' ? 0.7 + rand() * 0.35 : what === 'tree' ? 0.7 : 1;
      if (!roomy(x, z, what === 'tree' ? 1.4 : 0.8) || (what === 'tree' && out < 14)) continue;
      at(what, x, z, { scale: s, seed: k % 4 }, what === 'lantern' ? { r: 0.18 } : what === 'barrel' ? { r: 0.45 * s, tall: s } : { r: 0.35 * s });
      busy.push({ ...T(x, z), r: 0.6 }); k++;
    }
    // People. Three of them keep the stalls.
    const roles = ['smith', 'trader', 'hatter'];
    stalls.slice(0, 3).forEach((s, i) => { const p = T(s.x0 * 1.16, s.z0 * 1.16); folk.push({ ...p, yaw: Math.atan2(p.x - s.x, p.z - s.z) , role: roles[i], stays: true }); });
    folk.push({ ...T(0, K.z - 2.6), y: floor + 0.56, yaw: town.yaw + Math.PI, role: 'steward', stays: true });
    folk.push({ ...T(3.4, 4.2), yaw: town.yaw + 0.6, role: 'crier', stays: true });
    for (let i = 0; i < 9; i++) { const a = rand() * TURN, out = 8 + rand() * 11, p = T(Math.cos(a) * out, Math.sin(a) * out); folk.push({ ...p, yaw: a, role: 'folk', roam: 5 }); }
    folk.forEach((f, i) => Object.assign(f, { id: `t${i}`, name: freshName(rand, named), seed: Math.floor(rand() * 1e6) }));
  }

  function buildVillage(v, i) {
    take(v.x, v.z, VILLAGE_FLAT);
    v.y = height(v.x, v.z);
    put({ kind: 'campfire', x: v.x, z: v.z }, { r: 0.6, tall: 0.4 });
    const road = Math.atan2(town.z - v.z, town.x - v.x), homes = 5 + Math.floor(rand() * 2);
    for (let k = 0; k < homes; k++) {
      const a = road + 0.55 + (k + 0.5) * ((TURN - 1.1) / homes), out = 11 + rand() * 1.5, x = v.x + Math.cos(a) * out, z = v.z + Math.sin(a) * out;
      home(v.home, { x, z }, (v.home === 'burrow' ? 1.25 : v.home === 'gnomehut' ? 1.2 : 1) * (0.92 + rand() * 0.2), { yaw: Math.atan2(x - v.x, z - v.z), seed: k % 3, look: v.look });
      if (k % 2) { const b = a + 0.42; drum(v.x + Math.cos(b) * (out - 1.5), v.z + Math.sin(b) * (out - 1.5), 15.5); }
    }
    for (const a of [0.4, 2.2, 4.1]) put({ kind: v.home === 'burrow' ? 'torch' : 'lantern', x: v.x + Math.cos(a + road) * 6, z: v.z + Math.sin(a + road) * 6 }, { r: 0.18 });
    for (const a of [1.2, 3.4]) { const s = 0.75 + rand() * 0.3; put({ kind: 'barrel', x: v.x + Math.cos(a + road) * 8, z: v.z + Math.sin(a + road) * 8, scale: s }, { r: 0.45 * s, tall: s }); }
    if (v.home !== 'roost') put({ kind: 'totem', x: v.x + Math.cos(road + 0.5) * 9, z: v.z + Math.sin(road + 0.5) * 9, yaw: Math.PI / 2 - road + Math.PI, seed: i % 2 }, { r: 0.4 });
    if (['meadow', 'desert'].includes(v.biome)) { const a = road + Math.PI, x = v.x + Math.cos(a) * 19, z = v.z + Math.sin(a) * 19; put({ kind: 'windmill', x, z, yaw: Math.atan2(x - v.x, z - v.z) + Math.PI }, { r: 2.5, tall: 1.95 }); colliders.push({ x, z, r: 1.95, top: height(x, z) + 8.3, peak: height(x, z) + 10.4 }); take(x, z, 4); }
    const who = { house: 'goblin', burrow: 'kobold', gnomehut: 'gnome', roost: 'owl' }[v.home];
    for (let k = 0; k < 5; k++) { const a = rand() * TURN, d = 3 + rand() * 5; folk.push({ id: `v${i}${k}`, x: v.x + Math.cos(a) * d, z: v.z + Math.sin(a) * d, yaw: a, role: k ? 'folk' : 'elder', stays: !k, roam: 4, kin: who, name: freshName(rand, named), seed: Math.floor(rand() * 1e6) }); }
    chests.push({ id: `cv${i}`, x: v.x + Math.cos(road + 2.6) * 7.4, z: v.z + Math.sin(road + 2.6) * 7.4, yaw: rand() * TURN, level: v.site.level });
    put({ kind: 'treasure', x: chests.at(-1).x, z: chests.at(-1).z, yaw: chests.at(-1).yaw, scale: 0.8 }, { r: 0.85, tall: 0.6 });
  }

  function furnishPonds() {
    for (const p of ponds) {
      if (p.ice) continue;
      for (let i = 0; i < p.r * 1.6; i++) {
        const a = rand() * TURN, out = p.r * (0.55 + rand() * 0.4);
        if (p.oasis) { if (i < 9) { const o = p.r + 1.5 + rand() * 3.5; put({ kind: i % 4 === 3 ? 'bush' : 'palm', x: p.x + Math.cos(a) * o, z: p.z + Math.sin(a) * o, scale: 0.85 + rand() * 0.4, seed: i % 3 }, i % 4 === 3 ? null : { r: 0.35 }); } continue; }
        const lily = i % 3 === 0;
        props.push({ kind: lily ? 'lilypads' : 'reeds', x: p.x + Math.cos(a) * out, z: p.z + Math.sin(a) * out, y: lily ? p.y - 0.18 : height(p.x + Math.cos(a) * out, p.z + Math.sin(a) * out), yaw: a, scale: 0.7 + rand() * 0.5, seed: i % 2 });
      }
    }
  }

  function layCamps() {
    // Where foes live. Every pack has a spot, and some guard a chest.
    for (let i = 0, tries = 0; i < 40 && tries < 4000; tries++) {
      const a = rand() * TURN, d = Math.sqrt(rand()) * (RIM - 14), x = Math.cos(a) * d, z = Math.sin(a) * d;
      if (Math.hypot(x - town.x, z - town.z) < 60 || villages.some((v) => Math.hypot(x - v.x, z - v.z) < v.r + 22) || camps.some((c) => Math.hypot(x - c.x, z - c.z) < 25) || !free(x, z, 5) || steepness(x, z) > 0.4) continue;
      const biome = biomeAt(x, z), level = levelAt(x, z), camp = { id: `p${i}`, x, z, biome, level, size: 2 + Math.floor(rand() * 3), seed: Math.floor(rand() * 1e6) };
      camps.push(camp); packs.push(camp); take(x, z, 4.5);
      if (i % 4 === 0) {
        const id = `c${i}`, b = rand() * TURN, cx = x + Math.cos(b) * 3, cz = z + Math.sin(b) * 3;
        chests.push({ id, x: cx, z: cz, yaw: b, level });
        put({ kind: 'treasure', x: cx, z: cz, yaw: b, scale: 0.8 }, { r: 0.85, tall: 0.6 });
      } else if (i % 4 === 1) {
        put({ kind: 'campfire', x, z }, { r: 0.6, tall: 0.4 });
        put({ kind: 'log', x: x + 2.6, z: z - 1.9, yaw: 0.6, scale: 0.55 }, { w: 2.4, d: 0.55, yaw: 0.6, tall: 0.5 });
      } else if (i % 4 === 2 && biome !== 'volcano') {
        // What is left of a building, with walls to jump onto
        const parts = [[-3, -3, 1.2, 1.2, 3.4], [3, -3, 1.2, 1.2, 1.9], [0, -3.2, 4.6, 0.9, 1.1], [-3.2, 0.6, 0.9, 4, 1.7], [3.3, 2.6, 1.2, 1.2, 2.6]];
        for (const [px, pz, w, dd, tall] of parts) { if (rand() < 0.2) continue; const y = height(x + px, z + pz) - 0.2; props.push({ kind: 'ruin', x: x + px, y, z: z + pz, yaw: 0, scale: 1, w, d: dd, tall }); colliders.push({ x: x + px, z: z + pz, w, d: dd, yaw: 0, top: y + tall }); }
      }
      i++;
    }
    // One giant in every wild place
    for (const s of sites) {
      for (let tries = 0; tries < 60; tries++) {
        const a = rand() * TURN, d = 20 + rand() * 34, x = s.x + Math.cos(a) * d, z = s.z + Math.sin(a) * d;
        if (Math.hypot(x, z) > RIM - 14 || !free(x, z, 6) || steepness(x, z) > 0.4 || biomeAt(x, z) !== s.biome) continue;
        packs.push({ id: `g${sites.indexOf(s)}`, x, z, biome: s.biome, level: s.level + 1, size: 1, giant: true, seed: Math.floor(rand() * 1e6) }); take(x, z, 5); break;
      }
    }
  }

  function plant() {
    const scatter = (kind, most, space, suits, make) => {
      for (let i = 0; i < most * 3 && most > 0; i++) {
        const a = rand() * TURN, d = Math.sqrt(rand()) * (RIM + 4), x = Math.cos(a) * d, z = Math.sin(a) * d, b = biomes(x, z);
        if (rand() > suits(b) || trodden(x, z) < 1.8 + space * 0.6 || !free(x, z, space) || steepness(x, z) > (kind === 'boulder' || kind === 'pine' ? 1 : 0.75)) continue;
        make(x, z, b); take(x, z, space * 0.55); most--;
      }
    };
    const seed = (k) => Math.floor(rand() * k);
    scatter('oak', 130, 5, (b) => (b.forest > 0.7 ? 1 : 0), (x, z) => { const scale = 0.85 + rand() * 0.45; put({ kind: 'oak', x, z, scale, seed: seed(4) }, { r: 1.1 * scale }); });
    scatter('pine', 380, 1.9, (b) => (b.snow > 0.4 ? 0.9 : b.forest * 0.1), (x, z, b) => { const scale = 0.8 + rand() * 0.6; put({ kind: b.snow > 0.4 ? 'snowpine' : 'pine', x, z, scale, seed: seed(3) }, { r: 0.35 * scale }); });
    scatter('tree', 280, 2.4, (b) => b.meadow * 0.5 + b.forest * 0.35, (x, z) => { const scale = 0.8 + rand() * 0.5; put({ kind: 'tree', x, z, scale, seed: seed(4) }, { r: 0.35 * scale }); });
    scatter('deadtree', 75, 2.2, (b) => (b.volcano > 0.6 ? 0.8 : b.swamp * 0.1), (x, z) => put({ kind: 'deadtree', x, z, scale: 0.8 + rand() * 0.6, seed: seed(2) }, { r: 0.3 }));
    scatter('basalt', 100, 1.7, (b) => (b.volcano > 0.6 ? 1 : 0), (x, z) => { const tall = 0.8 + rand() * 2.4; put({ kind: 'basalt', x, z, tall }, { r: 0.85, tall }); });
    scatter('ice', 85, 1.8, (b) => (b.snow > 0.7 ? 1 : 0), (x, z) => { const scale = 0.6 + rand() * 0.9; put({ kind: 'ice', x, z, scale, seed: seed(3) }, { r: 0.6 * scale }); });
    scatter('log', 24, 3, (b) => (b.forest > 0.7 ? 1 : 0), (x, z) => { const yaw = rand() * 3; put({ kind: 'log', x, z, yaw }, { w: 4.4, d: 1, yaw, tall: 0.9 }); });
    scatter('cactus', 85, 2.2, (b) => (b.desert > 0.7 ? 1 : 0), (x, z) => { const scale = 0.8 + rand() * 0.6; put({ kind: 'cactus', x, z, scale, seed: seed(3) }, { r: 0.42 * scale }); });
    scatter('palm', 24, 3, (b) => (b.desert > 0.8 ? 0.6 : 0), (x, z) => put({ kind: 'palm', x, z, scale: 0.8 + rand() * 0.4, seed: seed(3) }, { r: 0.35 }));
    scatter('mangrove', 95, 3.4, (b) => (b.swamp > 0.6 ? 1 : 0), (x, z) => { const scale = 0.75 + rand() * 0.5; put({ kind: 'mangrove', x, z, scale, seed: seed(3) }, { r: 0.75 * scale }); });
    scatter('stump', 40, 1.5, (b) => b.swamp * 0.7 + b.forest * 0.15, (x, z) => { const scale = 0.7 + rand() * 0.6; put({ kind: 'stump', x, z, scale, seed: seed(2) }, { r: 0.55 * scale, tall: 0.75 * scale }); });
    scatter('reeds', 120, 0.9, (b) => (b.swamp > 0.5 ? 1 : 0), (x, z) => put({ kind: 'reeds', x, z, scale: 0.7 + rand() * 0.6, seed: seed(2) }));
    scatter('spire', 45, 3, (b) => (b.canyon > 0.7 ? 0.7 : 0), (x, z) => { const scale = 0.5 + rand() * 0.45; put({ kind: 'spire', x, z, scale, seed: seed(4) }, { r: 1.35 * scale, tall: 11 * scale }); });
    scatter('clay', 70, 1.8, (b) => (b.canyon > 0.6 ? 1 : 0), (x, z) => { const scale = 0.6 + rand() * 0.8; put({ kind: 'clay', x, z, scale, seed: seed(3) }, { r: 1.15 * scale, tall: 0.95 * scale }); });
    scatter('boulder', 380, 1.6, (b) => 0.6 - b.swamp * 0.45, (x, z, b) => { const scale = 0.5 + rand() ** 2 * 1.7; put({ kind: 'boulder', x, z, scale, seed: seed(4), look: b.snow > 0.5 ? 'snow' : b.volcano > 0.5 ? 'volcano' : b.desert > 0.5 ? 'desert' : b.canyon > 0.5 ? 'canyon' : 'moss' }, { r: scale * 0.85, tall: scale * 0.72 }); });
    scatter('mushroom', 190, 0.8, (b) => (b.forest > 0.5 ? 1 : 0.03 * b.meadow), (x, z) => put({ kind: 'mushroom', x, z, scale: 0.6 + rand() * 0.9, seed: seed(2) }));
    scatter('bush', 280, 1.1, (b) => b.forest * 0.7 + b.meadow * 0.4, (x, z) => put({ kind: 'bush', x, z, scale: 0.6 + rand() * 0.7, seed: seed(3) }));
    scatter('drybush', 60, 1.1, (b) => (b.desert + b.canyon > 0.7 ? 0.8 : 0), (x, z) => put({ kind: 'drybush', x, z, scale: 0.7 + rand() * 0.6, seed: seed(2) }));
    scatter('bones', 14, 2, (b) => (b.desert > 0.7 ? 0.6 : 0), (x, z) => put({ kind: 'bones', x, z, scale: 0.8 + rand() * 0.5, seed: seed(2) }));
  }
}
