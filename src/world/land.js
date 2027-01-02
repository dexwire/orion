// Makes the open land of a world. Only the town in the middle (valley.js) is the same everywhere. All else comes from the seed: which biomes there are, the hills, the sky, roads, villages, landmarks, who lives there, and the dungeons, which lie in the ground below.
// No drawing here. view/land.js draws it, and the game walks on it.
import { layTrails } from './trails.js';
import { OPEN } from '../rules/open.js';
import { CAP, ISLE, KEEP, MIRROR, OAK_FORT, PYRAMID, SNOW_ISLE, WALL, WELL } from '../art/shape.js';
import { mix, noise, random, smooth } from '../art/noise.js';
import { castOf, insideOf, kinOf, membersOf } from '../rules/foes.js';
import { Zone, seedOf, turned } from './zone.js';
import { BASE, BELOW, KINDS, folkOf, climateOf, likeOf } from './biomes.js';
import { homeOf } from './homes.js';
import { createDungeon } from './dungeon.js';
import { layFinds } from './finds.js';
import { layArena } from './arena.js';
import { createSections, middles, touching } from './sections.js';
import { MASTERS } from '../rules/quests.js';
import { dungeonName, freshName, placeName, regionName } from './names.js';
import * as V from './valley.js';

export const SIZE = 720, HALF = SIZE / 2;
export const RADIUS = 330; // how far out heroes can go
const RIM = 322; // where the cliffs around the land begin
const RAD = Math.PI / 180, TURN = Math.PI * 2;
const TOWN_FLAT = V.TOWN_FLAT, VILLAGE_FLAT = 20, HOLD_FLAT = 17, INNER = V.GATES.length, OUTER = 10; // wild places: one behind each gate, and a ring of ten further out
const HALFWAY = 206; // metres

const segment = (x, z, a, b) => {
  const vx = b.x - a.x, vz = b.z - a.z, u = Math.min(1, Math.max(0, ((x - a.x) * vx + (z - a.z) * vz) / (vx * vx + vz * vz || 1)));
  return Math.hypot(x - a.x - vx * u, z - a.z - vz * u);
};

export function createLand(worldSeed) {
  const rand = random(seedOf(`land ${worldSeed}`)), pick = (list) => list[Math.floor(rand() * list.length)];
  const shuffle = (list) => { const l = [...list]; for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };
  // Every land is one biome, see sections.js. The wild places lie in them
  const cores = middles(rand, V.GATES[0] * RAD), climate = climateOf(rand, touching(cores, RADIUS)), { kinds, sky, hills, steep } = climate, cast = castOf(rand, kinds), BIOMES = kinds.includes('meadow') ? kinds : ['meadow', ...kinds]; // fields lie around every town
  const ox = 400 + rand() * 4000, oz = 400 + rand() * 4000;
  /** Noise of this world. f: how fine, before the world stretches it. */
  const grain = (x, z, f, k = 0) => noise((x + ox) * f * steep + k * 17.3, (z + oz) * f * steep + k * 31.7);

  // ---- Where everything is: seven wild places behind the gates, and ten further out
  const town = { x: 0, z: 0, yaw: 0, r: TOWN_FLAT, name: 'Kingshearth' };
  cores.forEach((c, i) => { c.biome = climate.mix[i]; do c.name = regionName(rand, c.biome); while (cores.some((q) => q !== c && q.name === c.name)); });
  const sections = createSections(cores, RADIUS), coreOf = (x, z) => sections.list[sections.cell(x, z)];
  const dungeons = [], villages = [], turn = rand() * TURN, sites = [];
  const what = [...shuffle(['dungeon', 'dungeon', 'dungeon', 'dungeon', 'dungeon', 'village', 'village']), ...shuffle(['dungeon', 'dungeon', 'dungeon', 'dungeon', 'dungeon', 'dungeon', 'village', 'village', 'village', 'ruins'])];
  for (let i = 0; i < INNER + OUTER; i++) {
    const near = i < INNER, a = near ? V.GATES[i] * RAD + (rand() - 0.5) * 0.36 : turn + ((i - INNER + (rand() - 0.5) * 0.4) / OUTER) * TURN, out = near ? 122 + rand() * 42 : 268 + rand() * 18, x = Math.cos(a) * out, z = Math.sin(a) * out, { biome, name } = coreOf(x, z);
    sites.push({ biome, x, z, a, near, level: near ? 1 + i % 5 : 7 + Math.floor(rand() * 5), name, what: what[i] });
  }
  // No land has more than one village of friendly folk
  for (const s of sites) if (s.what === 'village' && sites.some((q) => q !== s && q.what === 'village' && q.biome === s.biome)) {
    const other = sites.find((q) => q.near === s.near && q.what !== 'village' && !sites.some((o) => o.what === 'village' && o.biome === q.biome)); if (other) [s.what, other.what] = [other.what, s.what]; else s.what = 'dungeon';
  }
  const mouth = (s, x, z, dx, dz) => { const { biome } = coreOf(x, z), kind = pick(KINDS[biome].deep), d = { id: `d${dungeons.length}`, name: dungeonName(rand, kind), kind, look: KINDS[biome].mouth, biome, level: s.level + 1, x, z, dx, dz, r: 6 }; dungeons.push(d); return d; };
  const goals = sites.map((s) => {
    const dx = Math.cos(s.a), dz = Math.sin(s.a);
    if (s.what === 'dungeon') { const t = s.a + (s.near ? (rand() - 0.5) * 1.6 : Math.PI + (rand() - 0.5) * 2.2), d = mouth(s, s.x - dx * 14, s.z - dz * 14, Math.cos(t), Math.sin(t)); return { x: d.x - d.dx * 7, z: d.z - d.dz * 7 }; }
    if (s.what === 'village') { villages.push({ x: s.x, z: s.z, r: VILLAGE_FLAT, biome: s.biome, kin: KINDS[s.biome].kin, name: placeName(rand), level: s.level }); }
    return { x: s.x, z: s.z };
  });
  const away = (s, by) => ({ x: s.x + Math.cos(s.a) * by, z: s.z + Math.sin(s.a) * by }), wildSites = (like) => sections.list.filter((c) => likeOf(c.biome) === like).map((c) => sites.filter((s) => s.what !== 'village' && coreOf(s.x, s.z) === c).sort((p, q) => sections.inside(q.x, q.z) - sections.inside(p.x, p.z))[0]).filter(Boolean); // one in every such land
  const peaks = wildSites('snow').map((s) => ({ ...away(s, s.near ? 26 : 22), high: s.near ? 34 : 26, wide: s.near ? 66 : 56 })), cones = wildSites('volcano').map((s) => ({ ...away(s, s.near ? 30 : 20), high: s.near ? 27 : 22 }));
  // A few more dungeons in between, which no main road goes past
  for (let k = 0, tries = 0; k < 3 && tries < 400; tries++) {
    const a = rand() * TURN, out = 176 + rand() * 50, x = Math.cos(a) * out, z = Math.sin(a) * out, s = sites.reduce((p, q) => (Math.hypot(q.x - x, q.z - z) < Math.hypot(p.x - x, p.z - z) ? q : p)), t = a + (rand() - 0.5) * 5;
    if ([...sites, ...dungeons].some((q) => Math.hypot(q.x - x, q.z - z) < 52) || [...peaks, ...cones].some((q) => Math.hypot(q.x - x, q.z - z) < 50)) continue;
    const d = mouth(s, x, z, Math.cos(t), Math.sin(t)); goals.push({ x: x - d.dx * 7, z: z - d.dz * 7, side: true }); k++;
  }
  // And openings that lead to towns below the ground, each in another kind of land down there. What is never found above comes first
  const deeps = [...shuffle(['crystal', 'icecave', 'goldmine', 'shrooms']), pick(['grotto', 'magma', 'roots'])];
  for (let tries = 0; deeps.length && tries < 1600; tries++) {
    const a = rand() * TURN, out = 132 + rand() * 150, x = Math.cos(a) * out, z = Math.sin(a) * out, s = sites.reduce((p, q) => (Math.hypot(q.x - x, q.z - z) < Math.hypot(p.x - x, p.z - z) ? q : p)), t = a + (rand() - 0.5) * 6;
    if ([...sites, ...dungeons].some((q) => Math.hypot(q.x - x, q.z - z) < (tries < 800 ? 50 : 40)) || [...peaks, ...cones].some((q) => Math.hypot(q.x - x, q.z - z) < 50)) continue;
    const { biome } = coreOf(x, z), own = deeps.findIndex((k) => KINDS[biome].deep.includes(k)), kind = deeps.splice(Math.max(0, own), 1)[0]; dungeons.push({ id: `d${dungeons.length}`, name: placeName(rand), under: true, kin: pick(BELOW[kind].kin), kind, look: KINDS[biome].mouth, biome, level: s.level + 1, x, z, dx: Math.cos(t), dz: Math.sin(t), r: 6 });
    const d = dungeons.at(-1); goals.push({ x: x - d.dx * 7, z: z - d.dz * 7, side: true });
  }

  // ---- Roads. Streets from the well to the gates, and from there to every place, and from each place to the next
  const gates = V.GATES.map((g) => ({ x: Math.cos(g * RAD) * 57, z: Math.sin(g * RAD) * 57 })), roads = V.STREETS.map((p, i) => [...p.map(([x, z]) => ({ x, z })), gates[i]]), nodes = [];
  const hot = [...cones.map((p) => ({ ...p, r: 11 })), ...peaks.map((p) => ({ ...p, r: 12 })), { x: 0, z: 0, r: 46 }];
  const trouble = (points) => {
    let bad = 0;
    for (let i = 1; i < points.length; i++) { const a = points[i - 1], b = points[i], n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 3); for (let k = 0; k <= n; k++) { const x = mix(a.x, b.x, k / n), z = mix(a.z, b.z, k / n); if (Math.hypot(x, z) > RIM - 12 || hot.some((p) => Math.hypot(p.x - x, p.z - z) < p.r + 5)) bad += 40; if (dungeons.some((d) => Math.hypot(d.x + d.dx * 11 - x, d.z + d.dz * 11 - z) < 13)) bad += 40; if (villages.some((v) => Math.hypot(v.x - x, v.z - z) < v.r * 0.5 && ![points[0], points.at(-1)].some((e) => Math.hypot(v.x - e.x, v.z - e.z) < 1))) bad += 8; } }
    return bad;
  };
  const way = (froms, to) => {
    let best = null, least = Infinity;
    for (const from of froms) for (let k = 0; k < 9; k++) {
      const l = Math.hypot(to.x - from.x, to.z - from.z) || 1, n = Math.max(2, Math.round(l / 22)), nx = -(to.z - from.z) / l, nz = (to.x - from.x) / l, bend = (rand() - 0.5) * Math.min(100, l) * (k / 5), points = [{ x: from.x, z: from.z }];
      for (let i = 1; i < n; i++) { const t = i / n, side = Math.sin(t * Math.PI) * bend + (rand() - 0.5) * 7; points.push({ x: mix(from.x, to.x, t) + nx * side, z: mix(from.z, to.z, t) + nz * side }); }
      points.push({ x: to.x, z: to.z }); const cost = trouble(points) + l + Math.abs(bend) * 0.5; if (cost < least) { least = cost; best = points; }
    }
    return best;
  };
  const lead = (froms, to) => { const r = way(froms, to); roads.push(r); nodes.push(...r.slice(1)); };
  const close = (g, n = 4) => nodes.filter((p) => Math.hypot(p.x - g.x, p.z - g.z) > 1).sort((a, b) => Math.hypot(a.x - g.x, a.z - g.z) - Math.hypot(b.x - g.x, b.z - g.z)).slice(0, n);
  for (let i = 0; i < INNER; i++) lead([gates[i]], goals[i]);
  for (let i = 0; i < INNER; i++) if (rand() < climate.loose) lead([goals[i]], goals[(i + 1) % INNER]);
  for (const g of goals.slice(INNER)) lead(close(g), g);
  for (let i = 0; i < OUTER; i++) lead([goals[INNER + i]], goals[INNER + ((i + 1) % OUTER)]);
  const n = SIZE + 1;
  const trod = new Float32Array(n * n).fill(20); // metres to the closest road, up to 20
  const tread = (list) => { for (let i = 1; i < list.length; i++) {
    const a = list[i - 1], b = list[i];
    for (let z = Math.floor(Math.min(a.z, b.z) - 20); z <= Math.max(a.z, b.z) + 20; z++) for (let x = Math.floor(Math.min(a.x, b.x) - 20); x <= Math.max(a.x, b.x) + 20; x++) {
      if (Math.abs(x) > HALF || Math.abs(z) > HALF) continue;
      const k = (z + HALF) * n + x + HALF, d = segment(x, z, a, b);
      if (d < trod[k]) trod[k] = d;
    }
  } };
  roads.forEach(tread);
  /** Metres to the closest road, between the spots of the grid too. */
  const trodden = (x, z) => {
    const px = Math.min(SIZE - 0.001, Math.max(0, x + HALF)), pz = Math.min(SIZE - 0.001, Math.max(0, z + HALF)), i = Math.floor(px), j = Math.floor(pz), u = px - i, v = pz - j, k = j * n + i;
    return (trod[k] * (1 - u) + trod[k + 1] * u) * (1 - v) + (trod[k + n] * (1 - u) + trod[k + n + 1] * u) * v;
  };

  // ---- Biomes, looked up on a grid of two metres
  const B = SIZE / 2 + 1, Q = BIOMES.length, shares = new Float32Array(B * B * Q), fields = BIOMES.indexOf('meadow');
  const kindOf = sections.list.map((s) => BIOMES.indexOf(s.biome)), far = sections.list.map(() => 0);
  for (let j = 0; j < B; j++) for (let i = 0; i < B; i++) {
    const x = i * 2 - HALF, z = j * 2 - HALF, k = (j * B + i) * Q, r = Math.hypot(x, z);
    if (r > RADIUS + 34) { shares[k + fields] = 1; continue; }
    const w = r > 84 ? 1 : smooth(50, 64, r + (noise(x * 0.06 + 20, z * 0.06 + 50) - 0.5) * 12);
    let close = Infinity, least = Infinity, total = 0;
    sections.list.forEach((s, q) => { far[q] = Math.hypot(x - s.x, z - s.z); close = Math.min(close, far[q]); });
    sections.list.forEach((s, q) => { if (far[q] - close > 46) far[q] = Infinity; else least = Math.min(least, far[q] += (noise((x + ox) * 0.045 + q * 31, (z + oz) * 0.045 + 80) - 0.5) * 32); });
    const part = far.map((d) => { const v = smooth(12, 0, d - least); total += v; return v; });
    part.forEach((v, q) => { shares[k + kindOf[q]] += (v * w) / total; });
    shares[k + fields] += 1 - w;
  }
  /** How much of each kind of land a point belongs to, from 0 to 1, by its own name. */
  const lands = (x, z) => {
    const px = Math.min(B - 1.001, Math.max(0, (x + HALF) / 2)), pz = Math.min(B - 1.001, Math.max(0, (z + HALF) / 2)), i = Math.floor(px), j = Math.floor(pz), u = px - i, v = pz - j, out = {};
    const a = (j * B + i) * Q, b = a + B * Q;
    for (let q = 0; q < Q; q++) out[BIOMES[q]] = (shares[a + q] * (1 - u) + shares[a + Q + q] * u) * (1 - v) + (shares[b + q] * (1 - u) + shares[b + Q + q] * u) * v;
    return out;
  };
  /** The same, by the seven old biomes that the others take after. */
  const biomes = (x, z) => { const l = lands(x, z), out = { meadow: 0, forest: 0, swamp: 0, snow: 0, desert: 0, canyon: 0, volcano: 0 }; for (const k of BIOMES) out[likeOf(k)] += l[k]; return out; };
  const biomeAt = (x, z) => { const b = lands(x, z); return BIOMES.reduce((a, c) => (b[c] > b[a] ? c : a)); };
  // ---- Landmarks, where there is room for them
  const marks = [], spot = (r, suits, from = 92, to = 300) => {
    for (let i = 0; i < 400; i++) {
      const a = rand() * TURN, d = mix(from, to, Math.sqrt(rand())), x = Math.cos(a) * d, z = Math.sin(a) * d;
      if (trodden(x, z) < r + 3 || villages.some((v) => Math.hypot(v.x - x, v.z - z) < v.r + r + 12) || dungeons.some((q) => Math.hypot(q.x + q.dx * 8 - x, q.z + q.dz * 8 - z) < r + 24) || marks.some((q) => Math.hypot(q.x - x, q.z - z) < q.r + r + 20) || [...peaks, ...cones].some((q) => Math.hypot(q.x - x, q.z - z) < 44 + r) || Object.entries(lands(x, z)).every(([b, v]) => v < 0.85 || !suits(b))) continue;
      return { x, z, r };
    }
    return null;
  };
  const mark = (kind, r, suits, from, to) => { const at = spot(r, suits, from, to); if (at) marks.push({ kind, ...at }); return at; };
  const oak = mark('oak', 11, (b) => likeOf(b) === 'forest' || b === 'blossom'), tomb = mark('pyramid', 13, (b) => b === 'desert' || (b === 'jungle' && !kinds.includes('desert'))), cold = kinds.includes('snow') || rand() < 0.3, warm = !cold || rand() < 0.6;
  const spring = warm && mark('spring', 5, (b) => b !== 'snow'), landing = cold && mark('landing', 4, (b) => b === 'snow' || !kinds.includes('snow'));
  // ---- Between the big places lie many small ones, so that nobody walks far without meeting something
  const places = [], nextKind = Object.fromEntries(BIOMES.map((b) => [b, shuffle(KINDS[b].small)])), spin = rand() * TURN, AROUND = 30, WITHIN = 15;
  // The foes of every land have one village too, near a road and far from any other. Nobody else builds homes in the wild
  for (const biome of kinds) for (let tries = 0; tries < 1500; tries++) {
    const a = rand() * TURN, d = Math.sqrt(mix(100 ** 2, (RIM - 26) ** 2, rand())), x = Math.cos(a) * d, z = Math.sin(a) * d, apart = tries < 900 ? 85 : 64;
    if (trodden(x, z) < 19.5 || (tries < 1000 && ![0, 1, 2, 3, 4, 5, 6, 7].some((i) => trodden(x + Math.cos(i * 0.785) * 32, z + Math.sin(i * 0.785) * 32) < 12)) || (lands(x, z)[biome] ?? 0) < 0.8 || [...villages, ...places].some((q) => Math.hypot(q.x - x, q.z - z) < apart) || dungeons.some((q) => Math.hypot(q.x + q.dx * 8 - x, q.z + q.dz * 8 - z) < 44) || sites.some((s) => Math.hypot(s.x - x, s.z - z) < 30) || marks.some((q) => Math.hypot(q.x - x, q.z - z) < q.r + 30) || [...peaks, ...cones].some((q) => Math.hypot(q.x - x, q.z - z) < 50)) continue;
    // A path of its own leads there
    let way = null, much = Infinity; for (const list of roads) for (let i = 1; i < list.length; i++) for (const t of [0, 0.25, 0.5, 0.75, 1]) { const q = { x: mix(list[i - 1].x, list[i].x, t), z: mix(list[i - 1].z, list[i].z, t) }, e = Math.hypot(q.x - x, q.z - z); if (e < much) { much = e; way = q; } }
    if (much > 75) continue; const road = Math.atan2(way.z - z, way.x - x), lane = [way, { x: x + Math.cos(road) * 7, z: z + Math.sin(road) * 7 }]; if (dungeons.some((q) => segment(q.x + q.dx * 8, q.z + q.dz * 8, ...lane) < 22)) continue; roads.push(lane); tread(lane);
    places.push({ x, z, r: HOLD_FLAT, a, road, yaw: 0, biome, kind: 'hold', hold: true, haven: false, name: placeName(rand) }); break;
  }
  for (let k = 0; k < AROUND + WITHIN; k++) for (let tries = 0; tries < 24; tries++) {
    const a = spin + ((k + rand()) / (k < AROUND ? AROUND : WITHIN)) * TURN, d = k >= AROUND ? 90 + rand() * 118 : tries % 2 === k % 2 ? 240 + rand() * 24 : 286 + rand() * 18, x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (trodden(x, z) < 11 || villages.some((v) => Math.hypot(v.x - x, v.z - z) < v.r + 22) || dungeons.some((q) => Math.hypot(q.x + q.dx * 8 - x, q.z + q.dz * 8 - z) < 31) || sites.some((s) => Math.hypot(s.x - x, s.z - z) < 24) || places.some((q) => Math.hypot(q.x - x, q.z - z) < (q.hold ? 42 : 31)) || marks.some((q) => Math.hypot(q.x - x, q.z - z) < q.r + 20) || [...peaks, ...cones].some((q) => Math.hypot(q.x - x, q.z - z) < 30)) continue;
    const biome = biomeAt(x, z), kind = nextKind[biome].shift(); nextKind[biome].push(kind);
    places.push({ x, z, r: 9, a, yaw: rand() * TURN, biome, kind, haven: ['hamlet', 'farm', 'caravan'].includes(kind), name: placeName(rand) }); break;
  }
  const resting = (x, z, more = 0) => places.some((p) => p.haven && Math.hypot(x - p.x, z - p.z) < p.r + 3 + more);
  /** What the land there is called. */
  const regionAt = (x, z) => (Math.hypot(x, z) < 62 ? null : coreOf(x, z).name);

  // ---- Heights
  const raw = (x, z) => {
    const r = Math.hypot(x, z), b = biomes(x, z), path = trodden(x, z);
    let calm = smooth(TOWN_FLAT, 74, r);
    for (const v of villages) calm *= smooth(v.r, v.r + 26, Math.hypot(x - v.x, z - v.z));
    let h = (grain(x, z, 0.028, 0) - 0.42) * 7 * hills * (1 - b.desert * 0.7 - b.swamp * 0.8 - b.canyon * 0.6) + (grain(x, z, 0.09, 2) - 0.5) * 1.6 * (1 - b.desert);
    // Round hills, one behind the other
    h += (b.meadow + b.forest * 0.5) * Math.max(0, grain(x, z, 0.034, 5) - 0.2) * 17 * hills;
    if (b.desert > 0) {
      // Long dunes with a steep side, and tables of red rock between them. Those keep off the paths.
      const wave = x * 0.17 + z * 0.09 + grain(x, z, 0.025, 6) * 9;
      h += b.desert * (1.7 + 1.5 * Math.sin(wave + 0.5 * Math.sin(wave)));
      const table = smooth(0.655, 0.735, grain(x, z, 0.04, 7) + (Math.abs(grain(x, z, 0.16, 14) - 0.5) - 0.25) * 0.05);
      if (table > 0) h += b.desert * table * (6.2 + 4 * grain(x, z, 0.07, 15)) * smooth(8, 13, path);
    }
    h -= b.swamp * 1.2;
    if (b.canyon > 0) {
      // Tables of red clay in two steps, with a winding canyon between them. The paths run along its floor.
      const hollow = smooth(0.42, 0.6, grain(x, z, 0.03, 8)) * 14, fold = Math.abs(grain(x, z, 0.16, 14) - 0.5) * 2, wall = Math.min(path, 19 - hollow) + (grain(x, z, 0.07, 9) - 0.5) * 7 - (1 - fold) * 1.5;
      h += b.canyon * (smooth(8, 11, wall) * 6 + smooth(14.5, 17.8, wall) * (4.6 + 3 * grain(x, z, 0.045, 15)));
    }
    h *= calm;
    // Broad mountains with folds in their sides, and cones with a crater
    const folds = peaks.length ? Math.abs(grain(x, z, 0.05, 10) - 0.5) * 2 : 0;
    for (const p of peaks) { const d = Math.hypot(x - p.x, z - p.z); if (d < p.wide) h += (smooth(p.wide, 4, d) * p.high + folds * 6 * smooth(p.wide - 1, p.wide * 0.63, d) * smooth(3, 20, d)) * calm; }
    for (const p of cones) { const d = Math.hypot(x - p.x, z - p.z); h += (p.high * smooth(p.high + 30, 11, d) - 6.5 * smooth(14.5, 9, d)) * calm; }
    const edge = Math.max(0, r - RIM + (grain(x, z, 0.05, 11) - 0.5) * 7);
    return h + Math.min(edge ** 1.5 * 0.85, 22 + grain(x, z, 0.06, 12) * 16);
  };
  const level = (o) => ({ ...o, y: o.y ?? raw(o.x, o.z) });
  const clear = (x, z, r) => Math.hypot(x, z) > 74 + r && Math.hypot(x, z) < RIM - r - 6 && villages.every((v) => Math.hypot(x - v.x, z - v.z) > v.r + r + 8) && dungeons.every((d) => Math.hypot(x - d.x - d.dx * 8, z - d.z - d.dz * 8) > r + 22) && marks.every((m) => Math.hypot(x - m.x, z - m.z) > m.r + r + 8) && trodden(x, z) > r + 4;
  const pools = cones.map((p) => level({ ...p, r: 8.5 })), ponds = [];
  const lay = (list, most, suits, size, more) => { let got = 0; for (let i = 0; i < 500 && got < most; i++) { const a = rand() * TURN, d = mix(78, RIM, Math.sqrt(rand())), x = Math.cos(a) * d, z = Math.sin(a) * d, r = size(); if ((lands(x, z)[suits] ?? 0) < 0.75 || !clear(x, z, r) || [...pools, ...ponds].some((p) => Math.hypot(p.x - x, p.z - z) < p.r + r + 6) || places.some((p) => Math.hypot(p.x - x, p.z - z) < p.r + 9 + r)) continue; list.push(level({ x, z, r, ...more })); got++; } };
  lay(pools, 9, 'volcano', () => 3.4 + rand() * 1.8);
  for (const [b, most] of [['swamp', 14], ['jungle', 7], ['gloom', 6]]) lay(ponds, most, b, () => 5 + rand() * 4, { bog: true });
  for (const [b, most] of [['meadow', 4], ['blossom', 5], ['autumn', 4], ['forest', 2]]) lay(ponds, most, b, () => 6 + rand() * 5);
  lay(ponds, 3, 'desert', () => 7.5, { oasis: true }); lay(ponds, 3, 'savanna', () => 7, { oasis: true });
  lay(ponds, 4, 'snow', () => 8 + rand() * 4, { ice: true });
  for (const d of dungeons) Object.assign(d, level(d), { lives: cast.lives[insideOf(d)], lord: d.under ? cast.giants[d.kind] : cast.lord(d), clan: cast.clan });
  // The dungeons are dug first, each where nothing else has been dug. The hills have to cover them
  const dug = dungeons.map((d) => ({ x: d.x, z: d.z, r: 16, of: d })), flat = [...villages, ...places, ...marks, ...ponds, ...pools, town];
  for (const d of [...dungeons].sort((a, b) => !!b.under - !!a.under)) {
    const cave = createDungeon(worldSeed, d, {
      low: (x, z, r) => { let low = raw(x, z); for (let i = 0; i < 8; i++) { const a = i * 0.785; low = Math.min(low, raw(x + Math.cos(a) * r, z + Math.sin(a) * r), raw(x + Math.cos(a + 0.4) * r * 0.55, z + Math.sin(a + 0.4) * r * 0.55)); } return low; },
      free: (x, z, r) => Math.hypot(x, z) + r < RIM - 4 && dug.every((o) => o.of === d || Math.hypot(o.x - x, o.z - z) > o.r + r + 5),
      soft: (x, z, r) => trodden(x, z) > r * 0.6 && flat.every((f) => Math.hypot(f.x - x, f.z - z) > f.r + r + 4),
    });
    d.cave = cave; if (cave) { d.dx = cave.mouth.dx; d.dz = cave.mouth.dz; } if (cave) for (const c of cave.dug) dug.push({ ...c, of: d });
  }
  for (let i = dungeons.length - 1; i >= 0; i--) if (!dungeons[i].cave) dungeons.splice(i, 1);
  // A dungeon belongs to the land that its way in lies in, and to the later one if that reaches into two
  for (const d of dungeons) d.section = d.cave.section = sections.most([-12, -8, -4, 0, 4, 8].map((k) => ({ x: d.x + d.dx * k, z: d.z + d.dz * k })));
  // Level ground for camps and lawns
  const flats = [...marks, ...sites.filter((s) => s.what === 'ruins').map((s) => ({ x: s.x, z: s.z, r: 11 })), ...places.map((p) => ({ x: p.x, z: p.z, r: p.r }))].map(level);
  const map = new Float32Array(n * n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const x = i - HALF, z = j - HALF;
    if (x * x + z * z > (RADIUS + 26) ** 2) { map[j * n + i] = 26; continue; }
    let h = raw(x, z);
    for (const c of flats) {
      const edge = c.soft ? Math.max(c.soft, c.r + 6) : c.r + 9;
      if (Math.abs(x - c.x) < edge && Math.abs(z - c.z) < edge) h = mix(c.y, h, smooth(c.r, edge, Math.hypot(x - c.x, z - c.z)));
    }
    for (const d of dungeons) {
      const dx = x - d.x, dz = z - d.z;
      if (Math.abs(dx) > 26 || Math.abs(dz) > 26) continue;
      // Level in front of the opening, and a hill of rock behind it
      const s = dx * d.dx + dz * d.dz, t = Math.abs(dx * d.dz - dz * d.dx), l = Math.hypot(dx + d.dx * 4, dz + d.dz * 4);
      h = mix(d.y, h, smooth(8, 17, l));
      const bump = noise(x * 0.19 + 300, z * 0.19 + 300), round = (Math.abs((s - 10) / 15.5) ** 2.6 + (t / 13.5) ** 2.6) ** (1 / 2.6) + (bump - 0.5) * 0.24, hill = smooth(2, 4.8, s) * smooth(1.02, 0.42, round);
      if (hill > 0) h = Math.max(h, mix(h, d.y + 9.5 + 3.5 * noise(x * 0.15 + 400, z * 0.15 + 400) - 3 * smooth(0.2, 0.9, round), hill));
    }
    for (const p of ponds) {
      const d = Math.hypot(x - p.x, z - p.z);
      if (d > p.r + 9) continue;
      h = mix(p.y, h, smooth(p.r + 1, p.r + 8, d)) - (p.ice ? 0 : 0.95 * smooth(p.r, p.r - 3.5, d));
    }
    for (const p of pools) { const d = Math.hypot(x - p.x, z - p.z); if (d < p.r + 5) h = mix(p.y + 0.25, h, smooth(p.r + 0.6, p.r + 4, d)) - 1.1 * smooth(p.r + 0.4, p.r - 1, d); }
    map[j * n + i] = h;
  }
  const coverAll = () => { for (const { cave } of dungeons) { const { x0, x1, z0, z1 } = cave.caves.box; for (let z = Math.ceil(z0); z <= z1; z++) for (let x = Math.ceil(x0); x <= x1; x++) if (Math.abs(x) < HALF && Math.abs(z) < HALF) { const k = (z + HALF) * n + x + HALF; map[k] = cave.cover(x, z, map[k]); } } };
  coverAll();
  const still = [...ponds, ...pools, ...villages, ...flats.map((f) => ({ x: f.x, z: f.z, r: f.r })), ...dungeons.map((d) => ({ x: d.x, z: d.z, r: 15 }))], edged = new Uint8Array(n * n);
  for (const f of still) for (let z = Math.ceil(f.z - f.r - 1); z <= f.z + f.r + 1; z++) for (let x = Math.ceil(f.x - f.r - 1); x <= f.x + f.r + 1; x++) if (Math.hypot(x - f.x, z - f.z) < f.r + 1 && Math.abs(x) < HALF && Math.abs(z) < HALF) edged[(z + HALF) * n + x + HALF] = 1;
  layTrails(map, n, HALF, { reach: RIM - 3, keep: (x, z) => edged[(z + HALF) * n + x + HALF] === 1, from: [0, 10] }); coverAll();
  /** The same triangles as the drawn ground, so feet meet it exactly. */
  const height = (x, z) => {
    const px = Math.min(SIZE - 0.001, Math.max(0, x + HALF)), pz = Math.min(SIZE - 0.001, Math.max(0, z + HALF)), i = Math.floor(px), j = Math.floor(pz), u = px - i, v = pz - j;
    const a = map[j * n + i], d = map[j * n + i + 1], b = map[(j + 1) * n + i], c = map[(j + 1) * n + i + 1];
    return u + v <= 1 ? a + u * (d - a) + v * (b - a) : c + (1 - u) * (b - c) + (1 - v) * (d - c);
  };
  const steepness = (x, z) => Math.hypot(height(x + 1.5, z) - height(x - 1.5, z), height(x, z + 1.5) - height(x, z - 1.5)) / 3;

  // ---- What stands there
  const camps = [], props = [], colliders = [], folk = [], packs = [], chests = [], drums = [];
  const named = new Set();
  const taken = new Map(), KEY = 16;
  const take = (x, z, r) => { const t = { x, z, r }, w = r + 3; for (let i = Math.floor((x - w) / KEY); i <= (x + w) / KEY; i++) for (let j = Math.floor((z - w) / KEY); j <= (z + w) / KEY; j++) { const k = i * 1000 + j; if (!taken.has(k)) taken.set(k, []); taken.get(k).push(t); } };
  const free = (x, z, r) => (taken.get(Math.floor(x / KEY) * 1000 + Math.floor(z / KEY)) ?? []).every((t) => Math.hypot(t.x - x, t.z - z) > t.r + r);
  const put = (prop, shape) => {
    const y = prop.y ?? height(prop.x, prop.z);
    props.push({ yaw: rand() * TURN, scale: 1, ...prop, y });
    if (shape) { const { roof, tall, ...c } = shape, endless = tall === undefined && !roof; colliders.push({ of: prop.kind, x: prop.x, z: prop.z, ...c, endless, top: roof ? y + roof[0] : y + (tall ?? 14), ...(roof && { peak: y + roof[1] }) }); }
    return y;
  };
  /** A home as a people builds it. */
  const home = (kin, at, size, more = {}) => { const h = homeOf(kin), scale = h.scale * size; return put({ kind: h.kind, ...at, scale, look: (at.biome ?? biomeAt(at.x, at.z)) === 'snow' ? 'snow' : undefined, ...more }, { r: h.r * scale, roof: h.roof.map((v) => v * scale) }); };
  /** The village of the foes of a land: their homes in a ring, all doors to the fire in the middle, and the way in from the road. */
  const settle = (p) => {
    const mine = packs.filter((q) => q.hold === p.name), count = new Map(); for (const q of mine) for (const m of membersOf(q)) { const kin = kinOf(m.kind, cast.clan); count.set(kin, (count.get(kin) ?? 0) + 1); }
    const kins = [...count].sort((a, b) => b[1] - a[1]).map(([kin]) => kin), homes = 6, second = kins[1] ? 2 : 0; p.kins = kins.slice(0, 2);
    for (let k = 0; k < homes; k++) { const a = p.road + 0.6 + (k + 0.5) * ((TURN - 1.2) / homes), out = 12 + rand() * 0.8, x = p.x + Math.cos(a) * out, z = p.z + Math.sin(a) * out; home(k < homes - second ? kins[0] : kins[1], { x, z, biome: p.biome }, 0.95 + rand() * 0.15, { yaw: Math.atan2(x - p.x, z - p.z), seed: k % 3 }); }
    for (const q of mine) q.homes = p.kins;
  };
  /** It throws heroes up, onto the roofs. ride: or all the way to somewhere, in an arc. */
  const drum = (x, z, speed, { y = height(x, z), kind = 'drum', ride } = {}) => { props.push({ kind, x, y, z, yaw: x, scale: 1, seed: drums.length % 3 }); drums.push({ x, y: y + 0.28, z, r: kind === 'drum' ? 0.95 : 1.9, speed, ride }); if (kind === 'drum') colliders.push({ x, z, r: 0.95, top: y + 0.28, bottom: y - 0.4 }); };
  /** A drum beside a house, on whichever side has room. */
  const beside = (h, r, middle, speed) => { const a0 = Math.atan2(middle.z - h.z, middle.x - h.x), spot = [0.85, -0.85, 1.3, -1.3, 1.8, -1.8].map((a) => ({ x: h.x + Math.cos(a0 + a) * (r + 1.7), z: h.z + Math.sin(a0 + a) * (r + 1.7) })).find((s) => [...colliders, ...drums].every((c) => Math.hypot(c.x - s.x, c.z - s.z) > (c.r ?? Math.max(c.w, c.d) / 2) + 1.5)); if (spot) drum(spot.x, spot.z, speed); };

  buildTown();
  for (const [i, v] of villages.entries()) buildVillage(v, i);
  if (oak) buildOak(oak);
  if (tomb) buildTomb(tomb);
  for (const d of dungeons) {
    props.push({ kind: 'cavemouth', x: d.x, y: d.y, z: d.z, yaw: Math.atan2(-d.dx, -d.dz), scale: 1, look: d.look });
    for (const s of [-1, 1]) {
      colliders.push({ x: d.x - d.dz * s * 3.75, z: d.z + d.dx * s * 3.75, r: 0.95, top: d.y + 5, endless: true });
      put({ kind: 'torch', x: d.x - d.dx * 1.8 - d.dz * s * 4.1, z: d.z - d.dz * 1.8 + d.dx * s * 4.1 }, { r: 0.15 });
    }
    take(d.x, d.z, 9); take(d.x - d.dx * 8, d.z - d.dz * 8, 6); take(d.x + d.dx * 6, d.z + d.dz * 6, 6);
  }
  for (const p of [...pools, ...ponds]) take(p.x, p.z, p.r + 1.2);
  furnishPonds();
  // Islands of the owls, high in the air, each with a way up
  const isles = [];
  for (const [at, isle, kind, out, ride] of [[spring, ISLE, 'hotspring', 9, [6.6, -11.6, 3.4, 24]], [landing, SNOW_ISLE, 'landing', 4, [-5.4, -6.6, 4.4, 18]]]) {
    if (!at) continue; const a = Array.from({ length: 24 }, (_, i) => i * 0.262).map((a) => ({ a, x: at.x + Math.cos(a) * 64, z: at.z + Math.sin(a) * 64 })).reduce((p, q) => { const free = (o) => Math.min(...[...peaks, ...cones, ...isles].map((c) => Math.hypot(c.x - o.x, c.z - o.z)), 150, (RIM - 40 - Math.hypot(o.x, o.z)) * 3, Math.hypot(o.x, o.z)); return free(q) > free(p) ? q : p; });
    isles.push(layIsle(isle, a.x, a.z)); drum(at.x, at.z, 0, { kind, ride: { section: sections.most([at, ...Array.from({ length: 12 }, (_, i) => ({ x: a.x + Math.cos(i * 0.524) * 24, z: a.z + Math.sin(i * 0.524) * 24 }))]), to: { x: a.x + ride[0], y: isle.top, z: a.z + ride[1] }, time: ride[2], arc: ride[3] } }); take(at.x, at.z, out);
  }
  for (const p of places) buildPlace(p);
  layCamps();
  plant(0, 1); plant(HALFWAY, 0.6);
  postFolk();

  const waters = [{ x: 0, z: 0, r: 1.05, y: height(0, 0) + WELL.water }, ...ponds.filter((p) => !p.ice).map((p) => ({ x: p.x, z: p.z, r: p.r - 0.6, y: p.y - 0.2, bog: p.bog }))];
  // Which cave lies below a spot, looked up in squares of eight metres
  const below = new Map(); for (const { cave } of dungeons) for (const c of cave.dug) for (let i = Math.floor((c.x - c.r - 4) / 8); i <= (c.x + c.r + 4) / 8; i++) for (let j = Math.floor((c.z - c.r - 4) / 8); j <= (c.z + c.r + 4) / 8; j++) { const k = i * 1000 + j; if (!below.has(k)) below.set(k, []); if (!below.get(k).includes(cave)) below.get(k).push(cave); }
  const depth = (x, z) => Math.min(1, Math.max(0, (Math.hypot(x, z) - 64) / (RIM - 94)));
  for (const p of packs) p.section = sections.at(p.x, p.z); for (const d of dungeons) for (const p of d.cave.packs) p.section = d.section;
  for (const f of folk) f.section ??= sections.at(f.x, f.z);
  const land = new Zone({
    kind: 'land', sections, seed: worldSeed, size: SIZE, radius: RADIUS, rim: RIM, ground: height, biomes, lands, kinds: BIOMES, biomeAt, regionAt, places, marks, climate, sky, cast, clan: cast.clan, trodden, props, colliders, folk, packs: [...packs, ...dungeons.flatMap((d) => d.cave.packs)], chests, drums, camps, town, villages, dungeons: dungeons.filter((d) => !d.under), unders: dungeons.filter((d) => d.under), caves: dungeons, sites, pools, ponds, waters, roads, isles,
    within(x, y, z) { const all = below.get(Math.floor(x / 8) * 1000 + Math.floor(z / 8)); if (all) for (const c of all) if (c.holds(x, y, z)) return c; return null; },
    /** How far into the wild a spot is, from 0 to 1. A dungeon goes on from where its opening is. */
    deep(x, z, y) { const cave = y === undefined ? null : this.within(x, y, z); if (!cave) return depth(x, z); const from = Math.min(0.55, depth(cave.mouth.x, cave.mouth.z)); return from + (1 - from) * cave.deep(x, z); },
    /** The level of the land that a spot belongs to, above and below the ground. In town, that of the first. */
    levelAt(x, z, y) { const cave = y === undefined ? null : this.within(x, y, z); return sections.levels[Math.max(0, cave ? cave.section : sections.at(x, z))]; },
    spawn: { x: 0, z: 10, yaw: 0 },
    haven(x, z, y) { const cave = y === undefined ? null : land.within(x, y, z); if (cave) return !!cave.town && Math.hypot(x - cave.town.x, z - cave.town.z) < cave.town.r + 1; return (Math.hypot(x, z) < 44 || villages.some((v) => Math.hypot(x - v.x, z - v.z) < v.r + 2) || resting(x, z)); },
  });
  layFinds(land, { free, steep: steepness, trodden, rim: RIM });
  for (const f of [...land.finds, ...land.loot]) f.section = f.cave ? dungeons.find((d) => d.id === f.cave).section : sections.at(f.x, f.z);
  layArena(land, { map, n, half: HALF, trodden });
  return land;

  // ---------------------------------------------------------------- Kingshearth, as it always was

  function person(at, i, more = {}) { folk.push({ role: 'folk', yaw: i * 2.1, roam: 3, ...at, ...more, name: freshName(rand, named), seed: Math.floor(rand() * 1e6) }); }

  function buildTown() {
    const at = (kind, x, z, more, shape) => put({ kind, x, z, yaw: 0, ...more }, shape && { ...shape, ...(shape.w && { yaw: more?.yaw ?? 0 }) });
    const block = (x, z, c) => colliders.push({ x, z, ...c });
    take(0, 0, TOWN_FLAT + 3);
    const floor = height(0, 0);
    town.y = floor;
    // The well in the middle, with three steps over its rim
    at('well', 0, 0, {}, { r: 1, tall: WELL.floor });
    for (let i = 0; i < 12; i++) { const yaw = (i * Math.PI) / 6; block(Math.sin(yaw) * 1.2, Math.cos(yaw) * 1.2, { w: 0.74, d: 0.3, yaw, top: floor + WELL.rim, thin: true }); }
    for (const { z, top } of WELL.steps) block(0, z, { w: WELL.wide, d: 0.42, top: floor + top, thin: true });
    block(0, 0, { w: 3.1, d: 2, bottom: floor + 2.75, top: floor + 3.3, thin: true });

    // The wall from gate to gate, with a tower on each side of every gate
    const { r, deep, top, gate, tower, arch } = WALL, half = Math.asin(gate / r);
    V.GATES.forEach((from, i) => {
      const a = from * RAD + half, b = (V.GATES[i + 1] ?? V.GATES[0] + 360) * RAD - half, pieces = Math.ceil(((b - a) * r) / 6.6), step = (b - a) / pieces, w = 2 * r * Math.sin(step / 2);
      for (let k = 0; k < pieces; k++) {
        const m = a + step * (k + 0.5), out = r * Math.cos(step / 2), yaw = Math.PI / 2 - m, wide = Number((w + 0.5).toFixed(2));
        put({ kind: 'castlewall', x: Math.cos(m) * out, z: Math.sin(m) * out, y: floor, yaw, w: wide, seed: k % 2 }, { w: wide, d: deep, yaw, tall: top });
        const edge = out + deep / 2 - 0.2;
        colliders.push({ x: Math.cos(m) * edge, z: Math.sin(m) * edge, w: wide, d: 0.4, yaw, top: floor + top + 1, bottom: floor + top - 0.5, thin: true });
        if (k !== Math.floor(pieces / 2) || i % 2) continue;
        const steps = Math.ceil(top / WALL.step), inner = out - deep / 2 - WALL.wide / 2, along = { x: -Math.sin(m), z: Math.cos(m) };
        put({ kind: 'wallstairs', x: Math.cos(m) * inner, z: Math.sin(m) * inner, y: floor, yaw });
        for (let s = 0; s < steps; s++) { const by = (s - (steps - 1) / 2) * WALL.tread; colliders.push({ x: Math.cos(m) * inner + along.x * by, z: Math.sin(m) * inner + along.z * by, w: WALL.tread, d: WALL.wide, yaw, top: floor + ((s + 1) * top) / steps, thin: true }); }
      }
      const g = from * RAD, yaw = Math.PI / 2 - g, x = Math.cos(g) * r, z = Math.sin(g) * r;
      put({ kind: 'gatehouse', x, z, y: floor, yaw, seed: i });
      colliders.push({ x, z, w: gate * 2 + 1, d: deep, yaw, top: floor + top, bottom: floor + arch, thin: true });
      for (const s of [-1, 1]) { const out = r + 2.4, aside = (gate + tower + 0.2) * s; colliders.push({ x: Math.cos(g) * out - Math.sin(g) * aside, z: Math.sin(g) * out + Math.cos(g) * aside, r: tower, top: floor + 9, endless: true }); }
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

    // The Worldglass in the hall of the castle: the way to the worlds of friends
    const glass = MIRROR;
    at('mirror', glass.x, glass.z, { yaw: glass.yaw }, { r: glass.r, tall: glass.up });
    block(glass.x + Math.sin(glass.yaw) * glass.glass, glass.z + Math.cos(glass.yaw) * glass.glass, { w: 1.9, d: 0.3, yaw: glass.yaw, top: floor + 3.2 });
    town.glass = { x: glass.x, z: glass.z, y: floor + glass.up, yaw: glass.yaw };
    for (const s of [-1, 1]) for (const z of [-12.5, -16.5]) at('banner', s * 4.2, z, { seed: z < -15 ? 1 : 0 }, { r: 0.18 });

    const cottages = V.COTTAGES.map((degrees, i) => { const a = degrees * RAD, h = { x: Math.cos(a) * 26.5, z: Math.sin(a) * 26.5, scale: 1 + (i % 3) * 0.08 }; put({ kind: 'cottage', ...h, yaw: Math.atan2(h.x, h.z), seed: i % 4 }, { r: 2.6 * h.scale, roof: [2.6 * h.scale, 5.2 * h.scale] }); return h; });
    for (const [x, z, yaw, seed] of V.STALLS) at('stall', x, z, { yaw, seed }, { w: 3, d: 1.5, tall: 1.05 });
    for (const [x, z, s] of V.BARRELS) at('barrel', x, z, { scale: s }, { r: 0.45 * s, tall: s });
    for (const [x, z] of V.LANTERNS) at('lantern', x, z, {}, { r: 0.18 });
    for (const [x, z, s] of V.TREES) at('tree', x, z, { scale: s, seed: Math.abs(Math.round(x)) % 4 }, { r: 0.35 * s });
    for (const h of cottages) beside(h, 2.6 * h.scale, town, 15.5);
    drum(12.6, -23.5, 19.5);
    V.PEOPLE.forEach((p, i) => person({ id: `t${i}`, ...(!OPEN.shops && V.KEEPERS.includes(p.role) ? { ...p, role: undefined } : p), y: p.y && floor + p.y }, i));
  }

  /** The gnomes' oak: two round floors, with stairs around the trunk. Steps are boxes in the air. */
  function buildOak({ x, z }) {
    const y = height(x, z), F = OAK_FORT; take(x, z, 13);
    props.push({ kind: 'oakfort', x, y, z, yaw: 0, scale: 1 });
    colliders.push({ x, z, r: F.trunk, top: y + 30, thin: true, endless: true }, { x, z, r: F.foot.r, top: y + F.foot.up, thin: true });
    let base = y;
    F.decks.forEach((deck, k) => {
      const top = y + deck.up, { r, from, wide } = deck.stairs, turnBy = F.step / r;
      colliders.push({ x, z, r: deck.r, top, bottom: top - 0.35 });
      for (let i = 0; i < deck.steps; i++) { const a = from + turnBy * i, up = base + ((top - base) * (i + 1)) / deck.steps; colliders.push({ x: x + Math.cos(a) * r, z: z + Math.sin(a) * r, w: wide, d: 1, yaw: -a, top: up, bottom: up - 0.4, thin: true }); }
      const arrive = from + turnBy * (deck.steps - 1), posts = Math.round((deck.r * TURN) / 1.3);
      for (let i = 0; i < posts; i++) {
        const a = arrive + ((i + 0.5) / posts) * TURN;
        if (Math.min(i + 0.5, posts - i - 0.5) * 1.3 < 1.5 || (!k && Math.cos(a - F.drum.angle) > 0.96)) continue;
        const rail = { x: x + Math.cos(a) * (deck.r - 0.15), z: z + Math.sin(a) * (deck.r - 0.15), yaw: -a };
        colliders.push({ ...rail, w: 0.16, d: 1.32, top: top + 1, bottom: top - 0.35, thin: true }); props.push({ kind: 'railing', y: top, scale: 1, ...rail });
      }
      base = top;
    });
    const { angle, out, r } = F.hut, hut = { x: x + Math.cos(angle) * out, z: z + Math.sin(angle) * out }, up = y + F.decks[0].up;
    colliders.push({ ...hut, r, top: up + 2.6, bottom: up - 0.3 }); props.push({ kind: 'gnomehut', y: up, yaw: 1.7, scale: 1, ...hut });
    drum(x + Math.cos(F.drum.angle) * F.drum.out, z + Math.sin(F.drum.angle) * F.drum.out, 19);
    person({ id: 'k0', x: x + 0.3, z: z - 4.4, y: up, kin: 'gnome', stays: true }, 0); person({ id: 'k1', x: x + 0.6, z: z + 3.4, y: y + F.decks[1].up, kin: 'gnome', stays: true }, 3);
    chests.push({ id: 'ck', x: x - 1.2, y: y + F.decks[1].up, z: z - 3.5, yaw: 0, level: 3 }); put({ kind: 'treasure', x: x - 1.2, y: y + F.decks[1].up, z: z - 3.5, yaw: 0, scale: 0.7 });
  }

  /** An old pyramid. Every step can be climbed with one jump, and there is something on top. */
  function buildTomb({ x, z }) {
    const y = height(x, z); take(x, z, 13); props.push({ kind: 'pyramid', x, y, z, yaw: 0, scale: 1 });
    for (let i = 0; i < PYRAMID.steps; i++) { const w = PYRAMID.wide - i * PYRAMID.in; colliders.push({ x, z, w, d: w, yaw: 0, top: y + 0.6 + i * PYRAMID.step }); }
    const top = y + 0.6 + (PYRAMID.steps - 1) * PYRAMID.step; chests.push({ id: 'cp', x, y: top, z, yaw: 0, level: 6 }); put({ kind: 'treasure', x, y: top, z, yaw: 0, scale: 0.8 });
  }
  function ruin(x, z, w, d, tall) { const y = height(x, z) - 0.1; props.push({ kind: 'ruin', x, y, z, yaw: 0, scale: 1, w, d, tall }); colliders.push({ x, z, w, d, yaw: 0, top: y + tall }); }

  /** An island of the owls, high in the air. */
  function layIsle(isle, x, z) {
    const { top, thick, lobes, root, islets, roosts, perches, nests, owls, starglass } = isle, look = isle === SNOW_ISLE ? 'snow' : 'green';
    props.push({ kind: 'skyisle', x, y: top, z, yaw: 0, scale: 1, look });
    for (const [dx, dz, r] of lobes) colliders.push({ x: x + dx, z: z + dz, r, top, bottom: top - thick });
    let from = top - thick; for (const [r, deep] of root) { colliders.push({ x, z, r, top: from, bottom: top - deep }); from = top - deep; }
    islets.forEach(([dx, up, dz, r], seed) => { props.push({ kind: 'islet', x: x + dx, y: top + up, z: z + dz, yaw: seed * 1.9, scale: r / 3, seed, look }); colliders.push({ x: x + dx, z: z + dz, r: r * 0.92, top: top + up, bottom: top + up - r * 0.8 }); });
    const set = (kind, dx, dz, c, more = {}) => { props.push({ kind, x: x + dx, y: top, z: z + dz, yaw: 0, scale: 1, ...more }); colliders.push({ of: kind, x: x + dx, z: z + dz, bottom: top - 0.5, ...c, top: top + (c.tall ?? 12) }); };
    set('skytree', 0, 1, { r: 1.25 }, { look });
    roosts.forEach(([dx, dz, s], seed) => set('roost', dx, dz, { r: 1.75 * s, tall: 3.3 * s, peak: top + 4.55 * s }, { yaw: Math.atan2(dx, dz), scale: s, seed: look === 'snow' ? 3 : seed }));
    if (starglass) set('starglass', ...starglass, { r: 1, tall: 1.6 }, { yaw: 0.9 });
    for (const [dx, dz, s] of nests) set('nest', dx, dz, { r: s, tall: 0.6 * s }, { scale: s });
    for (const [dx, dz] of perches) set('perch', dx, dz, { r: 0.18, tall: 2.6 }, { yaw: Math.atan2(dx, dz) });
    owls.forEach(([dx, dz], i) => person({ id: `${look[0]}${i}`, x: x + dx, y: top, z: z + dz, kin: 'owl', roam: 1.6 }, i));
    const id = `c${look}`, cx = x - 4.6, cz = z - 7.4; chests.push({ id, x: cx, y: top, z: cz, yaw: 0.6, level: look === 'snow' ? 8 : 5 }); set('treasure', -4.6, -7.4, { r: 0.85, tall: 0.6 }, { yaw: 0.6, scale: 0.8 });
    return { x, z, top, name: look === 'snow' ? 'Snowfeather Isle' : 'Moonfeather Isle' };
  }

  // ---------------------------------------------------------------- The rest comes from the seed

  function buildVillage(v, i) {
    take(v.x, v.z, VILLAGE_FLAT);
    v.y = height(v.x, v.z);
    put({ kind: 'campfire', x: v.x, z: v.z }, { r: 0.6, tall: 0.4 });
    const road = Math.atan2(town.z - v.z, town.x - v.x), homes = 5 + Math.floor(rand() * 2);
    for (let k = 0; k < homes; k++) {
      const a = road + 0.55 + (k + 0.5) * ((TURN - 1.1) / homes), out = 11 + rand() * 1.5, x = v.x + Math.cos(a) * out, z = v.z + Math.sin(a) * out;
      home(folkOf(v.biome, k), { x, z, biome: v.biome }, 0.95 + rand() * 0.15, { yaw: Math.atan2(x - v.x, z - v.z), seed: k % 3 });
      if (k % 2) { const b = a + 0.42; drum(v.x + Math.cos(b) * (out - 1.5), v.z + Math.sin(b) * (out - 1.5), 15.5); }
    }
    for (const a of [0.4, 2.2, 4.1]) put({ kind: ['canyon', 'volcano', 'desert', 'jungle', 'savanna'].includes(v.biome) ? 'torch' : 'lantern', x: v.x + Math.cos(a + road) * 6, z: v.z + Math.sin(a + road) * 6 }, { r: 0.18 });
    for (const a of [1.2, 3.4]) { const s = 0.75 + rand() * 0.3; put({ kind: 'barrel', x: v.x + Math.cos(a + road) * 8, z: v.z + Math.sin(a + road) * 8, scale: s }, { r: 0.45 * s, tall: s }); }
    put({ kind: 'totem', x: v.x + Math.cos(road + 0.5) * 9, z: v.z + Math.sin(road + 0.5) * 9, yaw: Math.PI / 2 - road + Math.PI, seed: i % 2 }, { r: 0.4 });
    if (['meadow', 'blossom', 'desert', 'savanna'].includes(v.biome)) { const a = road + Math.PI, x = v.x + Math.cos(a) * 19, z = v.z + Math.sin(a) * 19; put({ kind: 'windmill', x, z, yaw: Math.atan2(x - v.x, z - v.z) + Math.PI }, { r: 2.5, tall: 1.95 }); colliders.push({ x, z, r: 1.95, top: height(x, z) + 8.3, peak: height(x, z) + 10.4 }); take(x, z, 4); }
    for (let k = 0; k < 5; k++) { const a = rand() * TURN, d = 3 + rand() * 5; folk.push({ id: `v${i}${k}`, x: v.x + Math.cos(a) * d, z: v.z + Math.sin(a) * d, yaw: a, role: k ? 'folk' : 'elder', stays: !k, roam: 4, kin: folkOf(v.biome, k), name: freshName(rand, named), seed: Math.floor(rand() * 1e6) }); }
    chests.push({ id: `cv${i}`, x: v.x + Math.cos(road + 2.6) * 7.4, z: v.z + Math.sin(road + 2.6) * 7.4, yaw: rand() * TURN, level: v.level });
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
    const treasure = (id, x, z, yaw, level) => { chests.push({ id, x, z, yaw, level }); put({ kind: 'treasure', x, z, yaw, scale: 0.8 }, { r: 0.85, tall: 0.6 }); };
    const fire = (x, z) => { put({ kind: 'campfire', x, z }, { r: 0.6, tall: 0.4 }); put({ kind: 'log', x: x + 2.6, z: z - 1.9, yaw: 0.6, scale: 0.55 }, { w: 2.4, d: 0.55, yaw: 0.6, tall: 0.5 }); };
    const pack = (x, z, biome, more) => { const out = Math.hypot(x, z), p = { id: `p${packs.length}`, x, z, biome, size: out < 110 ? 2 : 2 + Math.floor(rand() * (out < HALFWAY ? 2 : 3)), lives: cast.lives[biome], seed: Math.floor(rand() * 1e6), ...more, ...(more?.giant && { lord: cast.giants[biome] }) }; packs.push(p); camps.push(p); take(x, z, more?.giant ? 5 : 4.5); };
    for (const p of places) if (!p.haven) for (const [dx, dz] of p.packs ?? [[4.5, 3.5]]) { const q = turned(p, p.yaw, dx, dz); pack(q.x, q.z, p.biome, p.hold && { hold: p.name, size: 3, lives: p.lives }); }
    // Around the town and further out, wherever there is room
    const roomy = (x, z) => free(x, z, 5) && steepness(x, z) < 0.42 && !villages.some((v) => Math.hypot(x - v.x, z - v.z) < v.r + 16) && !resting(x, z, 14) && !dungeons.some((d) => Math.hypot(x - d.x + d.dx * 6, z - d.z + d.dz * 6) < 25) && !camps.some((c) => Math.hypot(x - c.x, z - c.z) < (Math.hypot(x, z) > HALFWAY ? 20 : 22));
    const some = (most, from, to, more) => { for (let i = 0, tries = 0; i < most && tries < 5000; tries++) { const a = rand() * TURN, d = Math.sqrt(mix(from * from, to * to, rand())), x = Math.cos(a) * d, z = Math.sin(a) * d; if (!roomy(x, z)) continue; pack(x, z, biomeAt(x, z)); more?.(i, x, z); i++; } };
    some(9, 56, 78);
    some(122, 78, RIM - 14, (i, x, z) => {
      if (i % 4 === 0) { const b = rand() * TURN; treasure(`r${i}`, x + Math.cos(b) * 3, z + Math.sin(b) * 3, b, 6); }
      else if (i % 4 === 1) fire(x, z);
      else if (i % 4 === 2 && biomeAt(x, z) !== 'volcano') stones(x, z);
    });
    // One giant in every wild place, and a ring of old stones in one of them, where three wait around a chest
    for (const s of sites) if (s.what === 'ruins') { for (let i = 0; i < 9; i++) { const a = (i / 9) * TURN; ruin(s.x + Math.cos(a) * 8.5, s.z + Math.sin(a) * 8.5, 1.3, 1.3, 1.6 + rand() * 3); } treasure('cs', s.x, s.z, s.a, s.level + 2); take(s.x, s.z, 11); pack(s.x + 4, s.z + 3, s.biome, { giant: true, size: 1 }); pack(s.x - 5, s.z - 2, s.biome); }
    for (const s of sites) for (let tries = 0; tries < 80; tries++) {
      const a = rand() * TURN, d = 14 + rand() * 36, x = s.x + Math.cos(a) * d, z = s.z + Math.sin(a) * d;
      if (Math.hypot(x, z) > RIM - 14 || Math.hypot(x, z) < 78 || !roomy(x, z) || !free(x, z, 6) || biomeAt(x, z) !== s.biome) continue;
      pack(x, z, s.biome, { giant: true, size: 1 }); break;
    }
    // The boss of every land: a giant out in the open, and if there was no room for one, in place of a camp
    sections.list.slice(0, -1).forEach((c, i) => {
      const own = packs.filter((p) => sections.at(p.x, p.z) === i), deep = (p) => sections.inside(p.x, p.z), giants = own.filter((p) => p.giant); let best = giants.sort((p, q) => deep(q) - deep(p))[0];
      if (!best) { best = own.filter((p) => !p.hold).sort((p, q) => deep(q) - deep(p))[0]; Object.assign(best, { giant: true, size: 1, lord: cast.giants[best.biome] }); }
      c.boss = { pack: best.id, lord: best.lord, x: best.x, z: best.z };
    });
    for (const p of places) if (p.hold) settle(p);
  }
  /** What is left of a building, with walls to jump onto. */
  function stones(x, z) { for (const [px, pz, w, d, tall] of [[-3, -3, 1.2, 1.2, 3.4], [3, -3, 1.2, 1.2, 1.9], [0, -3.2, 4.6, 0.9, 1.1], [-3.2, 0.6, 0.9, 4, 1.7], [3.3, 2.6, 1.2, 1.2, 2.6]]) if (rand() > 0.2) ruin(x + px, z + pz, w, d, tall); }

  /** One of the small places in the ring. p.kind says what it is. */
  function buildPlace(p) {
    const at = (dx, dz) => turned(p, p.yaw, dx, dz), set = (kind, dx, dz, more = {}, shape) => { const q = at(dx, dz), yaw = p.yaw + (more.turn ?? 0); put({ kind, ...q, ...more, yaw }, shape && { ...shape, ...(shape.w && { yaw }) }); return q; };
    const fire = (dx, dz) => { set('campfire', dx, dz, {}, { r: 0.6, tall: 0.4 }); set('log', dx + 2.4, dz - 1.4, { turn: 0.6, scale: 0.55 }, { w: 2.4, d: 0.55, tall: 0.5 }); }, barrel = (dx, dz, s = 0.9) => set('barrel', dx, dz, { scale: s }, { r: 0.45 * s, tall: s }), lamp = (dx, dz) => set(['canyon', 'volcano', 'desert', 'savanna', 'jungle'].includes(p.biome) ? 'torch' : 'lantern', dx, dz, {}, { r: 0.18 }), block = (dx, dz, w, d, tall) => { const q = at(dx, dz), y = height(q.x, q.z) - 0.1; props.push({ kind: 'ruin', ...q, y, yaw: p.yaw, scale: 1, w, d, tall }); colliders.push({ ...q, w, d, yaw: p.yaw, top: y + tall }); };
    const folks = (n) => { for (let i = 0; i < n; i++) { const a = rand() * TURN, d = 2.5 + rand() * 3; person({ id: `q${places.indexOf(p)}${i}`, ...at(Math.cos(a) * d, Math.sin(a) * d), kin: folkOf(p.biome, i), roam: 3 }, i); } };
    const small = (kind, n, from, to, size = 0.6, look) => { for (let i = 0; i < n; i++) { const a = rand() * TURN, d = mix(from, to, rand()); set(kind, Math.cos(a) * d, Math.sin(a) * d, { scale: size + rand() * 0.5, seed: Math.floor(rand() * 2), look }); } };
    take(p.x, p.z, p.hold ? HOLD_FLAT : p.haven ? 10 : 8.5);
    ({
      hold() {
        const on = (turn, out) => [Math.cos(p.road + turn) * out, Math.sin(p.road + turn) * out], own = shuffle(cast.lives[p.biome].filter((k) => kinOf(k, cast.clan) !== 'golem')).slice(0, 2); p.lives = own.length ? own : cast.lives[p.biome];
        fire(0, 0); for (const t of [0.3, -0.3]) { const [dx, dz] = on(t, 16); set('totem', dx, dz, { turn: Math.PI / 2 - p.road + Math.PI, seed: 1 }, { r: 0.4 }); } for (const t of [0.42, -0.42]) lamp(...on(t, 11)); for (const t of [1.9, -1.9, Math.PI]) lamp(...on(t, 7.6));
        { const [dx, dz] = on(2.6, 7.4); set('stall', dx, dz, { turn: Math.atan2(dx, dz), seed: 3 }, { w: 3, d: 1.5, tall: 1.05 }); } barrel(...on(-2.5, 8)); barrel(...on(-2.38, 8.6), 0.7); barrel(...on(1.2, 8)); set('bones', ...on(-1.1, 7.6), { scale: 0.7, seed: 0 }); p.packs = [on(0.9, 4.6), on(-1.3, 4.8), on(Math.PI, 4.6)];
      },
      hamlet() { fire(0, 0); set('log', -2.4, 1.6, { turn: 2.2, scale: 0.55 }, { w: 2.4, d: 0.55, tall: 0.5 }); set('stall', -4.6, -3, { turn: 0.9, seed: 2 }, { w: 3, d: 1.5, tall: 1.05 }); lamp(2, 5); lamp(-4.5, 2); barrel(4, 3.4); barrel(4.8, 3.9, 0.7); folks(3); },
      farm() { set('stall', -5.5, -4, { turn: 0.9, seed: 0 }, { w: 3, d: 1.5, tall: 1.05 }); const m = set('windmill', 6, -5, {}, { r: 2.5, tall: 1.95 }); colliders.push({ ...m, r: 1.95, top: height(m.x, m.z) + 8.3, peak: height(m.x, m.z) + 10.4 }); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) set('bush', -4.5 + i * 2, 2.6 + j * 1.7, { scale: 0.42 + rand() * 0.12, seed: i % 3 }); barrel(-1.4, -5.6); barrel(-0.6, -6, 0.7); lamp(1, -1.4); folks(2); },
      caravan() { fire(0, 0); set('stall', -4.6, -2, { turn: 1.1, seed: 1 }, { w: 3, d: 1.5, tall: 1.05 }); set('stall', 4.8, -1.6, { turn: -1.1, seed: 4 }, { w: 3, d: 1.5, tall: 1.05 }); for (const [dx, dz] of [[-6, 4], [6.4, 4.4], [0.6, 7.2], [-1, -7.6]]) set('palm', dx, dz, { scale: 0.9 + rand() * 0.3, seed: 1 }, { r: 0.35 }); barrel(-2.6, -5); barrel(-3.4, -5.4, 0.7); barrel(3, 5); lamp(3, -5); folks(3); },
      circle() { for (let i = 0; i < 9; i++) { const a = (i / 9) * TURN, tall = i % 4 === 3 ? 1.1 : 2.4 + rand() * 1.9; block(Math.cos(a) * 7, Math.sin(a) * 7, 1.25, 1.1, tall); } block(0, 0, 2.6, 2.6, 0.7); set('cauldron', 0, 0, { y: height(p.x, p.z) + 0.58 }); small('bones', 2, 3, 6, 0.5); p.packs = [[3.5, 2.6], [-4, -3]]; },
      tower() { block(0, 0, 5.4, 5.4, 3.2); block(0, 0, 3.6, 3.6, 5.3); block(-0.9, 0.9, 1.5, 1.5, 7.2); block(4.3, 0.6, 2.4, 2.4, 1.1); block(4.1, 3.4, 2.4, 2.8, 2.2); block(-5.6, -3.4, 1.4, 3, 1.5); block(-4.4, 5, 2.6, 1.1, 1); lamp(1.5, 6); lamp(6.5, -2.5); barrel(-3.6, -4.6); p.packs = [[-6, 1.5], [6.5, 5.5]]; },
      camp() { fire(-3, 0); fire(4, 3.4); for (const [dx, dz] of [[-7, 2], [1, -7], [7.4, -1]]) set('totem', dx, dz, { turn: Math.atan2(-dx, -dz), seed: dx > 0 ? 1 : 0 }, { r: 0.4 }); set('stall', -4.5, -5, { turn: 0.7, seed: 3 }, { w: 3, d: 1.5, tall: 1.05 }); barrel(-6.4, -3.2); barrel(-5.9, -2.2, 0.7); barrel(6, 6); lamp(0.6, 6.8); set('bones', 1.6, -3, { scale: 0.7, seed: 0 }); p.packs = [[-3.5, 3.4], [4, -1.5]]; },
      grove() { const big = { snow: 'snowpine', desert: 'palm', jungle: 'palm', swamp: 'mangrove', forest: 'oak', autumn: 'oak' }[p.biome] ?? 'tree', look = ['blossom', 'autumn'].includes(p.biome) ? p.biome : undefined; for (let i = 0; i < 8; i++) { const a = (i / 8) * TURN + rand() * 0.4, d = 4.5 + rand() * 3, dx = Math.cos(a) * d, dz = Math.sin(a) * d, s = 0.75 + rand() * 0.6; set(big, dx, dz, { scale: s, seed: i % 3, look }, { r: (big === 'oak' ? 1.1 : big === 'mangrove' ? 0.75 : 0.35) * s }); } small(p.biome === 'snow' ? 'boulder' : ['desert', 'savanna'].includes(p.biome) ? 'drybush' : 'mushroom', 12, 1.5, 8, 0.5, p.biome === 'snow' ? 'snow' : undefined); p.packs = [[0, 0]]; },
      witch() { set('cauldron', 1.6, 0.6, {}, { r: 0.8, tall: 0.9 }); for (const [dx, dz] of [[5.6, -3], [-6, 4]]) set('totem', dx, dz, { turn: Math.atan2(-dx, -dz), seed: 1 }, { r: 0.4 }); lamp(-1, -5.6); lamp(4.6, 3); small('glowshroom', 9, 3, 8); small('bones', 2, 3, 6, 0.5); p.packs = [[1.5, 4]]; },
      sunken() { for (const [dx, dz, w, d, tall] of [[-4, -4, 1.3, 1.3, 3.6], [4, -4, 1.3, 1.3, 1.4], [0, -4.4, 5.6, 1, 1.2], [-4.4, 1, 1, 5.4, 1.9], [4.4, 3.4, 1.3, 1.3, 2.8], [1, 4.8, 3.4, 1, 0.9]]) block(dx, dz, w, d, tall); small('reeds', 14, 2, 8.5); small('glowlily', 5, 2, 7); set('bones', 0, 0, { scale: 0.9, seed: 1 }); p.packs = [[1, 1]]; },
      graves() { for (let i = 0; i < 9; i++) block(-5 + (i % 3) * 4.4 + rand() * 0.6, -4.6 + Math.floor(i / 3) * 4.2, 1, 0.45, 0.9 + rand() * 0.5); block(6.4, -1, 1.2, 1.2, 3.2); block(6.4, 3, 1.2, 1.2, 2.1); small('bones', 5, 2, 8, 0.6); lamp(-7, 0); lamp(7.6, 5.4); p.packs = [[1, 2.2]]; },
    })[p.kind]();
  }

  /** Those who know the wild: one at the road into every biome, and one at the mouth of every dungeon. They all have work. */
  function postFolk() {
    /** The best spot beside a road, close to where somebody is wanted, well inside of one land and not in the middle of a camp. firm: it has to be all of that. */
    const beside = (near, out, own, firm = true) => { let best = null, much = 1e9; for (let i = 0; i < 260; i++) { const a = i * 2.4, r = Math.sqrt(i / 260) * out, x = near.x + Math.cos(a) * r, z = near.z + Math.sin(a) * r, road = trodden(x, z), d = r + (camps.some((c) => Math.hypot(c.x - x, c.z - z) < 15) ? 60 : 0) + (firm ? 0 : road * 2); if (d > much || (firm && (road < 2 || road > 3.8)) || sections.at(x, z) !== own || sections.inside(x, z) < 4 || Math.hypot(x, z) > RIM - 6 || steepness(x, z) > 0.5 || colliders.some((c) => Math.hypot(c.x - x, c.z - z) < (c.r ?? Math.max(c.w, c.d) / 2) + 1) || [...ponds, ...pools].some((p) => Math.hypot(p.x - x, p.z - z) < p.r + 1.5) || folk.some((f) => Math.hypot(f.x - x, f.z - z) < 2.5)) continue; much = d; best = { x, z }; } return best; };
    const post = (id, role, spot, yaw, more) => { const q = { x: spot.x + Math.cos(yaw) * 1.5, z: spot.z - Math.sin(yaw) * 1.5 }; put({ kind: 'lantern', ...q }, { r: 0.18 }); person({ id, role, x: spot.x, z: spot.z, stays: true, ...more }, 0); folk.at(-1).yaw = yaw; take(spot.x, spot.z, 2); };
    // One quest giver for every land, who also opens the next one: just outside of the gate, or by the road on the near side
    sections.list.forEach((s, i) => { const { name } = s, a = s.near && V.GATES.map((g) => g * RAD).filter((g) => sections.cell(Math.cos(g) * 60, Math.sin(g) * 60) === i).sort((p, q) => Math.cos(q - s.a) - Math.cos(p - s.a))[0], want = s.near ? { x: Math.cos(a) * 60, z: Math.sin(a) * 60 } : away(s, -36), spot = beside(want, 20, i) ?? beside(want, 44, i) ?? beside(s, 60, i, false); post(`s${i}`, 'keeper', spot, Math.atan2(spot.x, spot.z), { section: i, biome: s.biome, land: name, kin: folkOf(s.biome, i) }); });
    for (const d of dungeons) post(`w${d.id}`, d.under ? 'guide' : 'warden', { x: d.x - d.dx * 6.2 + d.dz * 3.9, z: d.z - d.dz * 6.2 - d.dx * 3.9 }, Math.atan2(d.dx, d.dz), { dungeon: d.id, section: d.section, biome: d.biome, kin: d.kin ?? { crypt: 'skeleton', magma: 'warforged', goldmine: 'dwarf', icecave: 'goat', grotto: 'frog', shrooms: 'mushroom', crystal: 'gnome', roots: 'mouse' }[d.kind] });
    for (const d of dungeons) d.cave.people.forEach((p, i) => person({ id: `u${d.id}${i}`, ...p, section: d.section, kin: d.kin, ...(p.role !== 'folk' && { dungeon: d.id, biome: d.biome }) }, i));
    // The masters, each of another part of the skill tree, in the villages and the other safe places. They have trials.
    const homes = [...villages, ...places.filter((p) => p.haven)].sort((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z)), crowd = (x, z) => folk.some((f) => Math.hypot(f.x - x, f.z - z) < 2.2);
    Object.entries(MASTERS).sort(() => rand() - 0.5).forEach(([disc, [, kin]], i) => {
      const home = homes[i % homes.length]; for (let k = 0; k < 200; k++) { const a = rand() * TURN, d = 3.5 + (k / 200) * 7, x = home.x + Math.cos(a) * d, z = home.z + Math.sin(a) * d; if (crowd(x, z) || steepness(x, z) > 0.5 || colliders.some((c) => Math.hypot(c.x - x, c.z - z) < (c.r ?? Math.hypot(c.w, c.d) / 2) + 0.9)) continue; post(`m${disc}`, 'master', { x, z }, Math.atan2(x - home.x, z - home.z), { disc, kin }); return; }
    });
  }

  /** Everything that grows, from some distance on. share: how much of it, compared to the whole land. */
  function plant(from, share) {
    const scatter = (kind, all, space, suits, make) => {
      let most = Math.round(all * share); const tries = most * 8;
      for (let i = 0; i < tries && most > 0; i++) {
        const a = rand() * TURN, d = Math.sqrt(mix(from * from, (RIM + 4) ** 2, rand())), x = Math.cos(a) * d, z = Math.sin(a) * d, l = lands(x, z), b = new Proxy(l, { get: (t, k) => t[k] ?? 0 });
        if (rand() > suits(b) || trodden(x, z) < 1.8 + space * 0.6 || !free(x, z, space) || steepness(x, z) > (kind === 'boulder' || kind === 'pine' ? 1 : 0.75)) continue;
        make(x, z, b); take(x, z, space * 0.55); most--;
      }
    };
    const seed = (k) => Math.floor(rand() * k), wood = (b) => b.forest + b.autumn, leaf = (b) => (b.blossom > 0.5 ? 'blossom' : b.autumn > 0.5 ? 'autumn' : b.jungle > 0.5 ? 'jungle' : b.gloom > 0.5 ? 'gloom' : undefined), some = (b, list) => list.reduce((v, k) => v + b[k], 0);
    scatter('oak', 300, 5, (b) => (wood(b) > 0.7 ? 1 : b.blossom > 0.7 ? 0.35 : b.jungle > 0.7 ? 0.8 : 0), (x, z, b) => { const scale = 0.85 + rand() * 0.45 + b.jungle * 0.25; put({ kind: 'oak', x, z, scale, seed: seed(4), look: leaf(b) }, { r: 1.1 * scale }); });
    scatter('pine', 722, 1.9, (b) => (b.snow > 0.4 ? 0.9 : b.forest * 0.1 + b.gloom * 0.12), (x, z, b) => { const scale = 0.8 + rand() * 0.6; put({ kind: b.snow > 0.4 ? 'snowpine' : 'pine', x, z, scale, seed: seed(3) }, { r: 0.35 * scale }); });
    scatter('tree', 700, 2.4, (b) => b.meadow * 0.5 + b.savanna * 0.14 + wood(b) * 0.35 + b.blossom * 0.9 + b.jungle * 0.3, (x, z, b) => { const scale = 0.8 + rand() * 0.5; put({ kind: 'tree', x, z, scale, seed: seed(4), look: leaf(b) }, { r: 0.35 * scale }); });
    scatter('deadtree', 240, 2.2, (b) => (b.volcano > 0.6 ? 0.8 : b.gloom > 0.5 ? 0.9 : b.swamp * 0.1), (x, z) => put({ kind: 'deadtree', x, z, scale: 0.8 + rand() * 0.6, seed: seed(2) }, { r: 0.3 }));
    scatter('basalt', 190, 1.7, (b) => (b.volcano > 0.6 ? 1 : 0), (x, z) => { const tall = 0.8 + rand() * 2.4; put({ kind: 'basalt', x, z, tall }, { r: 0.85, tall }); });
    scatter('ice', 161, 1.8, (b) => (b.snow > 0.7 ? 1 : 0), (x, z) => { const scale = 0.6 + rand() * 0.9; put({ kind: 'ice', x, z, scale, seed: seed(3) }, { r: 0.6 * scale }); });
    scatter('log', 60, 3, (b) => (wood(b) + b.jungle > 0.7 ? 1 : 0), (x, z) => { const yaw = rand() * 3; put({ kind: 'log', x, z, yaw }, { w: 4.4, d: 1, yaw, tall: 0.9 }); });
    scatter('cactus', 161, 2.2, (b) => (b.desert > 0.7 ? 1 : 0), (x, z) => { const scale = 0.8 + rand() * 0.6; put({ kind: 'cactus', x, z, scale, seed: seed(3) }, { r: 0.42 * scale }); });
    scatter('palm', 260, 2.6, (b) => (b.desert > 0.8 ? 0.16 : b.jungle > 0.6 ? 1 : 0), (x, z) => put({ kind: 'palm', x, z, scale: 0.8 + rand() * 0.6, seed: seed(3) }, { r: 0.35 }));
    scatter('mangrove', 200, 3.4, (b) => (b.swamp > 0.6 ? 1 : b.jungle > 0.7 ? 0.25 : 0), (x, z) => { const scale = 0.75 + rand() * 0.5; put({ kind: 'mangrove', x, z, scale, seed: seed(3) }, { r: 0.75 * scale }); });
    scatter('stump', 76, 1.5, (b) => some(b, ['swamp', 'gloom']) * 0.7 + wood(b) * 0.15, (x, z) => { const scale = 0.7 + rand() * 0.6; put({ kind: 'stump', x, z, scale, seed: seed(2) }, { r: 0.55 * scale, tall: 0.75 * scale }); });
    scatter('reeds', 260, 0.9, (b) => (b.swamp > 0.5 ? 1 : b.jungle > 0.5 ? 0.35 : 0), (x, z) => put({ kind: 'reeds', x, z, scale: 0.7 + rand() * 0.6, seed: seed(2) }));
    scatter('spire', 85, 3, (b) => (b.canyon > 0.7 ? 0.7 : 0), (x, z) => { const scale = 0.5 + rand() * 0.45; put({ kind: 'spire', x, z, scale, seed: seed(4) }, { r: 1.35 * scale, tall: 11 * scale }); });
    scatter('clay', 133, 1.8, (b) => (b.canyon > 0.6 ? 1 : 0), (x, z) => { const scale = 0.6 + rand() * 0.8; put({ kind: 'clay', x, z, scale, seed: seed(3) }, { r: 1.15 * scale, tall: 0.95 * scale }); });
    scatter('glowshroom', 420, 0.9, (b) => b.gloom * 0.12 + b.jungle * 0.08, (x, z) => put({ kind: 'glowshroom', x, z, scale: 0.7 + rand() * 0.9, seed: seed(2) }));
    scatter('ruin', 120, 1.7, (b) => (b.gloom > 0.6 ? 1 : 0), (x, z) => { const y = height(x, z) - 0.1, yaw = rand() * 3, tall = 0.8 + rand() * 0.6; props.push({ kind: 'ruin', x, y, z, yaw, scale: 1, w: 1, d: 0.45, tall }); colliders.push({ x, z, w: 1, d: 0.45, yaw, top: y + tall }); }); // headstones
    scatter('boulder', 722, 1.6, (b) => 0.6 - some(b, ['swamp', 'savanna']) * 0.45, (x, z, b) => { const scale = 0.5 + rand() ** 2 * 1.7; put({ kind: 'boulder', x, z, scale, seed: seed(4), look: b.snow > 0.5 ? 'snow' : b.volcano > 0.5 || b.gloom > 0.5 ? 'volcano' : b.desert > 0.5 ? 'desert' : b.canyon > 0.5 ? 'canyon' : 'moss' }, { r: scale * 0.85, tall: scale * 0.72 }); });
    scatter('mushroom', 420, 0.8, (b) => (wood(b) > 0.5 ? 1 : 0.03 * b.meadow), (x, z) => put({ kind: 'mushroom', x, z, scale: 0.6 + rand() * 0.9, seed: seed(2) }));
    scatter('bush', 700, 1.1, (b) => (wood(b) + b.jungle) * 0.7 + (b.meadow + b.blossom) * 0.4 + b.savanna * 0.15, (x, z, b) => put({ kind: 'bush', x, z, scale: 0.6 + rand() * 0.7 + b.jungle * 0.4, seed: seed(3), look: leaf(b) }));
    scatter('drybush', 150, 1.1, (b) => (b.desert + b.canyon + b.gloom > 0.7 ? 0.8 : b.savanna > 0.6 ? 1 : 0), (x, z) => put({ kind: 'drybush', x, z, scale: 0.7 + rand() * 0.6, seed: seed(2) }));
    scatter('bones', 40, 2, (b) => (b.desert + b.gloom > 0.7 ? 0.6 : 0), (x, z) => put({ kind: 'bones', x, z, scale: 0.8 + rand() * 0.5, seed: seed(2) }));
  }
}
