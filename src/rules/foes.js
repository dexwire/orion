// Everything that fights back: what it looks like, how tough it is, and what it does.

// moves: bite (up close), slam (a circle around it), shoot (one or more shots), charge (runs through you), leap (jumps on you), pool (a circle under you that hurts a moment later), call (brings friends), ring (a wave that runs outwards)
//   [ move, damage, wait before it strikes, rest after it, reach, more ]
const FOES = {
  // people of the wild
  raider: { name: 'Raider', hp: 46, speed: 4.2, look: { kind: ['human', 'goblin', 'orc'], weapon: 0, cloth: ['#7a2f2a', '#5a4a3a'], hair: ['short', 'none'] }, moves: [['bite', 9, 0.5, 0.9, 2]] },
  slinger: { name: 'Slinger', hp: 32, speed: 3.8, far: 11, look: { kind: ['goblin', 'fox', 'lizard'], weapon: 2, cloth: ['#7a5a2a', '#4a5a3a'] }, moves: [['shoot', 7, 0.7, 1.3, 15, { el: 'force' }]] },
  brute: { name: 'Brute', hp: 92, speed: 3.2, look: { kind: ['orc', 'troll', 'bull'], weapon: 1, size: 3, cloth: ['#4a3a34'] }, moves: [['slam', 15, 0.9, 1.4, 3.1]] },
  hexer: { name: 'Hexer', hp: 38, speed: 3.4, far: 10, look: { kind: ['gnome', 'elf', 'goblin'], weapon: 3, cloth: ['#4a2a6a', '#2a2a4a'] }, moves: [['pool', 12, 1.1, 1.9, 13, { el: 'shadow', r: 2.2 }], ['shoot', 8, 0.7, 1.4, 14, { el: 'shadow' }]] },
  // beasts that walk upright
  wolfkin: { name: 'Wolfkin', hp: 42, speed: 5.4, look: { kind: ['wolf'], weapon: 0, cloth: ['#5a4a3a'] }, moves: [['bite', 8, 0.42, 0.7, 2], ['leap', 11, 0.6, 1.4, 8, { r: 2 }]] },
  bearkin: { name: 'Bearkin', hp: 105, speed: 3.6, look: { kind: ['bear'], weapon: 1, size: 3, cloth: ['#3a4a3a'] }, moves: [['bite', 14, 0.6, 1, 2.4], ['slam', 18, 1, 1.6, 3.2]] },
  ratling: { name: 'Ratling', hp: 24, speed: 5, look: { kind: ['mouse'], weapon: 0, size: 1, skin: ['#5a5048', '#3a3a3a'], cloth: ['#4a3f2a'] }, moves: [['bite', 6, 0.35, 0.6, 1.7]] },
  croaker: { name: 'Croaker', hp: 50, speed: 3.6, look: { kind: ['frog'], weapon: 3, cloth: ['#4a5a2a'] }, moves: [['leap', 10, 0.7, 1.2, 9, { r: 2.3 }], ['shoot', 7, 0.6, 1.3, 13, { el: 'poison' }]] },
  sporeling: { name: 'Sporeling', hp: 44, speed: 3, look: { kind: ['mushroom'], weapon: 3, cloth: ['#6a5a7a', '#3a6a5a'], hairColor: ['#8a4ab0', '#2f8a8a', '#b84a8a'] }, moves: [['pool', 11, 1, 1.5, 11, { el: 'poison', r: 2.6 }], ['bite', 7, 0.5, 0.9, 1.9]] },
  sandscale: { name: 'Sandscale', hp: 54, speed: 4.6, look: { kind: ['lizard', 'dragonkin'], weapon: 0, skin: ['#c89a4a', '#b5703c'], cloth: ['#8a3a2a'] }, moves: [['bite', 10, 0.45, 0.8, 2.1], ['charge', 13, 0.8, 1.5, 9]] },
  frosthorn: { name: 'Frosthorn', hp: 66, speed: 4, look: { kind: ['goat', 'bull'], weapon: 1, skin: ['#d8e0ea', '#8a94a8'], cloth: ['#3a5a7a'] }, moves: [['charge', 15, 0.85, 1.4, 10], ['bite', 11, 0.55, 0.9, 2.2]] },
  cinderling: { name: 'Cinderling', hp: 48, speed: 4.4, look: { kind: ['kobold'], weapon: 3, skin: ['#8a1f16', '#4a2020'], cloth: ['#2a2226'] }, moves: [['shoot', 9, 0.6, 1.2, 15, { el: 'fire', n: 2 }], ['pool', 14, 1, 1.6, 12, { el: 'fire', r: 2.3 }]] },
  restless: { name: 'Restless knight', hp: 58, speed: 3.2, look: { kind: ['human', 'elf', 'dwarf'], weapon: [0, 1], skin: ['#9ab8b0', '#8a9ab8'], eye: '#7affd8', cloth: ['#2f3a44', '#3a3444'], hair: ['none', 'long'], hairColor: '#d8e0e0' }, moves: [['bite', 11, 0.6, 1, 2.2]] },
  mourner: { name: 'Mourner', hp: 40, speed: 3, far: 10, look: { kind: ['raven'], weapon: 3, cloth: ['#241f2c'] }, moves: [['shoot', 8, 0.7, 1.2, 14, { el: 'shadow', n: 3 }], ['pool', 13, 1.1, 1.8, 12, { el: 'shadow', r: 2.4 }]] },
  gloomhoot: { name: 'Gloomhoot', hp: 70, speed: 3.8, look: { kind: ['owl'], weapon: 1, skin: ['#4a3a3a', '#5a6478'] }, moves: [['slam', 14, 0.8, 1.3, 3], ['leap', 13, 0.7, 1.5, 9, { r: 2.6 }]] },
  // and some that belong to one kind of place
  strawman: { name: 'Strawman', hp: 40, speed: 3.6, look: { kind: ['scarecrow'], weapon: 2, cloth: ['#7a4a2a', '#4a5a6a', '#6a3a3a'] }, moves: [['bite', 9, 0.55, 0.9, 2.5], ['leap', 9, 0.7, 1.6, 7, { r: 1.9 }]] },
  antlered: { name: 'Antlered', hp: 50, speed: 5, look: { kind: ['deer'], weapon: 2, cloth: ['#4a5a3a', '#6a4a2a'] }, moves: [['charge', 13, 0.75, 1.3, 10], ['bite', 8, 0.5, 0.8, 2.2]] },
  thornbark: { name: 'Thornbark', hp: 88, speed: 2.8, look: { kind: ['treefolk'], weapon: 3, size: 3, cloth: ['#4a5a2a', '#6a4a2a'], skin: ['#6a5238', '#4f4038'], hairColor: ['#4f7f2c', '#a8702c', '#7a8a2c'] }, moves: [['pool', 12, 1, 1.6, 12, { el: 'life', r: 2.5 }], ['slam', 14, 0.9, 1.3, 3]] },
  snapjaw: { name: 'Snapjaw', hp: 62, speed: 4.2, look: { kind: ['croc'], weapon: 0, cloth: ['#4a3a2a', '#5a5a3a'] }, moves: [['bite', 12, 0.5, 0.9, 2.2], ['charge', 14, 0.85, 1.6, 9]] },
  ooze: { name: 'Ooze', hp: 46, speed: 3.1, look: { kind: ['slime'], weapon: 4, outfit: 'sack', skin: ['#58a84a', '#7a9a2c', '#4a8a7a'] }, moves: [['leap', 9, 0.65, 1.1, 8, { r: 2.1 }], ['bite', 7, 0.5, 0.8, 1.8]] },
  shellback: { name: 'Shellback', hp: 96, speed: 2.6, look: { kind: ['tortle'], weapon: 1, size: 3, cloth: ['#8a4a2a', '#3a5a5a'] }, moves: [['slam', 14, 0.95, 1.3, 3.1], ['bite', 11, 0.6, 1, 2.3]] },
  icefur: { name: 'Icefur', hp: 92, speed: 3.6, look: { kind: ['bear'], weapon: 1, size: 3, skin: ['#e8eef4', '#b8c8d8'], cloth: ['#3a5a7a', '#5a6a8a'] }, moves: [['bite', 13, 0.6, 1, 2.4], ['slam', 16, 1, 1.5, 3.2, { el: 'ice' }]] },
  snowhunter: { name: 'Snow hunter', hp: 40, speed: 5.2, look: { kind: ['wolf', 'fox'], weapon: 2, skin: ['#e8e8ee', '#c8d4e0'], cloth: ['#3a5a7a', '#4a4a5a'] }, moves: [['bite', 8, 0.45, 0.8, 2.2], ['shoot', 7, 0.65, 1.3, 14, { el: 'ice' }]] },
  wrapped: { name: 'Mummy', hp: 64, speed: 2.9, look: { kind: ['mummy'], weapon: 0, cloth: ['#8a6a2a', '#2a5a6a'] }, moves: [['bite', 11, 0.65, 1, 2.1], ['pool', 11, 1.1, 1.8, 10, { el: 'poison', r: 2.2 }]] },
  djinn: { name: 'Djinn', hp: 42, speed: 4, far: 10, look: { kind: ['genie'], weapon: 3, cloth: ['#8a2a5a', '#2a3a8a', '#c88a2c'] }, moves: [['shoot', 8, 0.65, 1.2, 15, { el: 'gold', n: 3 }], ['leap', 10, 0.7, 1.8, 10, { r: 2.3 }]] },
  rustguard: { name: 'Rustguard', hp: 84, speed: 3, look: { kind: ['warforged'], weapon: 1, size: 3, cloth: ['#6a4a2a', '#4a3a3a'], skin: ['#a8683c', '#54585f'] }, moves: [['slam', 14, 0.9, 1.2, 3], ['shoot', 9, 0.8, 1.6, 13, { el: 'fire' }]] },
  digger: { name: 'Digger', hp: 44, speed: 4.2, look: { kind: ['dwarf', 'kobold', 'mouse'], weapon: 1, size: 1, cloth: ['#8a5a2a', '#5a4a3a'], hat: 'miner' }, moves: [['bite', 9, 0.5, 0.9, 2], ['shoot', 8, 0.75, 1.7, 12, { el: 'force' }]] },
  perched: { name: 'Gargoyle', hp: 78, speed: 3.6, look: { kind: ['gargoyle'], weapon: 0, cloth: ['#4a2f2a', '#3a3a44'], wings: 'usual', skin: ['#8a8d92', '#6a5a52', '#4c484e'] }, moves: [['leap', 15, 0.7, 1.3, 11, { r: 2.6 }], ['bite', 11, 0.5, 0.9, 2.2]] },
  ashscale: { name: 'Ashscale', hp: 70, speed: 3.9, look: { kind: ['dragonkin'], weapon: 1, skin: ['#3a2a2a', '#7a2a1c'], cloth: ['#2a2226', '#6a2a1a'] }, moves: [['shoot', 9, 0.7, 1.3, 13, { el: 'fire', n: 3 }], ['bite', 12, 0.55, 0.9, 2.3]] },
  boneguard: { name: 'Boneguard', hp: 44, speed: 3.8, look: { kind: ['skeleton'], weapon: [0, 1, 2], cloth: ['#3a3444', '#4a2a2a', '#2f3a44'] }, moves: [['bite', 10, 0.5, 0.9, 2.3]] },
  // the biggest of each place
  oldstraw: { name: 'The Crow King', hp: 430, speed: 3, scale: 1.75, big: true, look: { kind: ['scarecrow'], weapon: 2, size: 4, outfit: 'royal', cloth: ['#4a2a2a'] }, moves: [['slam', 22, 0.95, 1, 4.8], ['call', 0, 1, 2, 30, { kind: 'strawman', n: 2 }], ['charge', 20, 1, 1.3, 14]] },
  oldbark: { name: 'The Elder Oak', hp: 520, speed: 2.3, scale: 1.9, big: true, look: { kind: ['treefolk'], weapon: 3, size: 4, skin: ['#4f4038'], cloth: ['#3f4a2a'] }, moves: [['slam', 24, 1.05, 1.1, 5.4], ['pool', 18, 1.1, 1, 16, { el: 'life', r: 3, n: 4 }], ['ring', 17, 1.2, 1.6, 12, { el: 'life' }]] },
  oldjaw: { name: 'Old Mudjaw', hp: 470, speed: 3.2, scale: 1.8, big: true, look: { kind: ['croc'], weapon: 1, size: 4, skin: ['#3f5f3a'], cloth: ['#4a3626'] }, moves: [['charge', 24, 1, 1.2, 15], ['slam', 22, 1, 1.1, 5], ['ring', 16, 1.2, 1.6, 12, { el: 'poison' }]] },
  // loose stone, held together by a glow
  rocky: { name: 'Rockling', hp: 74, speed: 2.7, rock: true, moves: [['slam', 13, 0.85, 1.2, 2.7]] },
  rockgiant: { name: 'Rock giant', hp: 480, speed: 2.5, rock: true, scale: 1.9, big: true, moves: [['slam', 24, 1.05, 1.1, 5.4], ['ring', 18, 1.2, 1.6, 12], ['pool', 20, 1.2, 1, 16, { el: 'force', r: 3.4 }]] },
  // one in the last room of every dungeon
  shroomlair: { name: 'The Sporemother', hp: 780, speed: 2.6, scale: 1.8, boss: true, look: { kind: ['mushroom'], weapon: 3, size: 4, skin: ['#d8c8e8'], hairColor: '#7a3aa0', outfit: 'royal', cloth: ['#3a6a5a'] }, moves: [['slam', 24, 1, 0.9, 5.6], ['pool', 20, 1.1, 0.8, 18, { el: 'poison', r: 3.2, n: 4 }], ['call', 0, 1, 2, 30, { kind: 'sporeling', n: 2 }], ['ring', 18, 1.1, 1.2, 14, { el: 'poison' }]] },
  grottolair: { name: 'Old Bellower', hp: 820, speed: 2.8, scale: 1.85, boss: true, look: { kind: ['frog'], weapon: 1, size: 4, skin: ['#3f7a5a'], outfit: 'straps', cloth: ['#4a3a6a'], neck: 'medal', hat: 'crown' }, moves: [['leap', 26, 1, 1.1, 16, { r: 4.6 }], ['slam', 22, 0.95, 0.9, 5.4], ['call', 0, 1, 2, 30, { kind: 'croaker', n: 2 }], ['shoot', 13, 0.8, 0.9, 20, { el: 'ice', n: 7 }], ['ring', 18, 1.1, 1.2, 14, { el: 'ice' }]] },
  icelair: { name: 'The Frostheart', hp: 820, speed: 2.6, rock: true, scale: 2.1, boss: true, moves: [['shoot', 14, 0.8, 0.8, 20, { el: 'ice', n: 9 }], ['slam', 24, 1, 0.9, 5.6], ['pool', 20, 1.1, 0.9, 18, { el: 'ice', r: 3, n: 5 }], ['ring', 20, 1.1, 1.2, 15, { el: 'ice' }]] },
  crystallair: { name: 'The Singing Shard', hp: 760, speed: 2.8, rock: true, scale: 2, boss: true, moves: [['shoot', 13, 0.7, 0.7, 20, { el: 'shadow', n: 12, all: true }], ['charge', 24, 1, 1.2, 16], ['slam', 22, 0.95, 0.9, 5.4], ['pool', 19, 1, 0.8, 18, { el: 'shadow', r: 2.8, n: 5 }]] },
  goldlair: { name: 'The Hoarder', hp: 900, speed: 2.6, scale: 1.85, boss: true, look: { kind: ['dragonkin'], weapon: 1, size: 4, skin: ['#c89a3c'], outfit: 'plate', cloth: ['#7a2a1c'], hat: 'crown', neck: 'medal' }, moves: [['charge', 26, 1.1, 1.2, 16], ['slam', 26, 1.05, 0.9, 5.8], ['call', 0, 1, 2, 30, { kind: 'digger', n: 2 }], ['ring', 20, 1.1, 1.2, 14, { el: 'gold' }]] },
  firelair: { name: 'The Furnace', hp: 860, speed: 2.7, scale: 1.9, boss: true, look: { kind: ['warforged'], weapon: 1, size: 4, skin: ['#5a3a30'], eye: '#ff6a2a', cloth: ['#8a2a14'] }, moves: [['pool', 22, 1, 0.7, 18, { el: 'fire', r: 3.2, n: 5 }], ['ring', 22, 1.1, 1.1, 15, { el: 'fire' }], ['slam', 26, 1, 0.9, 5.8], ['shoot', 14, 0.7, 0.8, 20, { el: 'fire', n: 8 }]] },
  cryptlair: { name: 'The Pale Warden', hp: 760, speed: 3.3, scale: 1.8, boss: true, look: { kind: ['skeleton'], weapon: 1, size: 4, skin: ['#d8e0d0'], eye: '#7affd8', outfit: 'royal', cloth: ['#241f2c'], hat: 'crown' }, moves: [['slam', 24, 0.95, 0.8, 5], ['charge', 24, 0.95, 1, 16], ['shoot', 13, 0.7, 0.8, 20, { el: 'shadow', n: 9 }], ['call', 0, 1, 2, 30, { kind: 'boneguard', n: 2 }]] },
  tomblair: { name: 'The Buried King', hp: 800, speed: 2.9, scale: 1.8, boss: true, look: { kind: ['mummy'], weapon: 3, size: 4, skin: ['#d6c69e'], eye: '#ffd24a', outfit: 'royal', cloth: ['#1f5a6a'], hat: 'crown', neck: 'medal' }, moves: [['pool', 20, 1, 0.8, 18, { el: 'poison', r: 3, n: 5 }], ['slam', 24, 1, 0.9, 5.4], ['call', 0, 1, 2, 30, { kind: 'wrapped', n: 2 }], ['shoot', 13, 0.7, 0.8, 20, { el: 'gold', n: 10 }]] },
};
for (const [id, f] of Object.entries(FOES)) f.id = id;
export const foeById = (id) => FOES[id];

/** Who lives where: in the open land of each biome, and in each kind of dungeon. A tomb is a crypt under the sand. */
const LIVES = {
  meadow: ['strawman', 'raider', 'ratling', 'slinger'], forest: ['wolfkin', 'antlered', 'thornbark', 'bearkin'], swamp: ['croaker', 'snapjaw', 'ooze', 'hexer'], snow: ['snowhunter', 'icefur', 'frosthorn', 'rocky'],
  desert: ['sandscale', 'wrapped', 'djinn', 'boneguard'], canyon: ['brute', 'rustguard', 'digger', 'shellback', 'rocky'], volcano: ['cinderling', 'ashscale', 'perched', 'rocky'],
  icecave: ['frosthorn', 'icefur', 'snowhunter', 'rocky'], magma: ['cinderling', 'ashscale', 'rustguard', 'rocky'], goldmine: ['digger', 'rustguard', 'brute', 'rocky'], grotto: ['croaker', 'snapjaw', 'ooze', 'shellback'], shrooms: ['sporeling', 'ooze', 'thornbark'], crystal: ['hexer', 'djinn', 'gloomhoot', 'rocky'], crypt: ['boneguard', 'restless', 'mourner', 'perched'], tomb: ['wrapped', 'boneguard', 'djinn'],
};
const LAIR = { icecave: 'icelair', magma: 'firelair', goldmine: 'goldlair', grotto: 'grottolair', shrooms: 'shroomlair', crystal: 'crystallair', crypt: 'cryptlair', tomb: 'tomblair' };
/** The big one that roams each biome. */
const GIANTS = { meadow: 'oldstraw', forest: 'oldbark', swamp: 'oldjaw', snow: 'rockgiant', desert: 'rockgiant', canyon: 'rockgiant', volcano: 'rockgiant' };
export const giantOf = (biome) => FOES[GIANTS[biome] ?? 'rockgiant'];
export const livesIn = (place) => LIVES[place] ?? [];
/** Who can be met in a dungeon: that of its kind, or of a tomb. */
export const insideOf = (dungeon) => (dungeon.kind === 'crypt' && dungeon.biome === 'desert' ? 'tomb' : dungeon.kind);
/** Where a foe lives: { wild: biomes, caves: kinds of dungeon }. */
export function homesOf(id) {
  const wild = [], caves = []; for (const [b, list] of Object.entries(LIVES)) if (list.includes(id) || LAIR[b] === id || GIANTS[b] === id) (LAIR[b] ? caves : wild).push(b);
  return { wild, caves };
}
export const bossOf = (dungeon) => FOES[LAIR[insideOf(dungeon)]];

const random = (seed) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
/** No foe is of a higher level than this. */
export const TOP = 20;
export const foeLevel = (v) => Math.max(1, Math.min(TOP, Math.round(v) || 1));
/** Who is in a pack of a zone: [{ id, kind, level, x, z, biome, seed }]. The same for everybody, but for the level: that of the place they stand in, and a bit more for the big ones. */
export function membersOf(pack, level = 1) {
  const rand = random(pack.seed ^ 0x51f15e), one = (kind) => [{ id: `${pack.id}.0`, kind, level: foeLevel(level + 1), x: pack.x, z: pack.z, biome: pack.biome, seed: pack.seed }], place = pack.lives ?? pack.biome;
  if (pack.boss) return one(LAIR[place]); if (pack.giant) return one(LAIR[place] ? 'rockgiant' : GIANTS[place]);
  const lives = LIVES[place], main = lives[Math.floor(rand() * lives.length)], other = lives[Math.floor(rand() * lives.length)], { size } = pack;
  return Array.from({ length: size }, (_, i) => { const a = (i / size) * Math.PI * 2 + rand(), out = size > 1 ? 1.6 + rand() * 1.6 : 0; return { id: `${pack.id}.${i}`, kind: i && rand() < 0.45 ? other : main, level: foeLevel(level), x: pack.x + Math.cos(a) * out, z: pack.z + Math.sin(a) * out, biome: pack.biome, seed: Math.floor(rand() * 1e6) }; });
}
/** How a foe looks, worked out from its seed. */
export function lookOf(kind, seed) {
  const rand = random(seed), { look } = FOES[kind], out = {};
  for (const [k, v] of Object.entries(look)) out[k] = Array.isArray(v) ? v[Math.floor(rand() * v.length)] : v;
  return out;
}
export const healthOf = (kind, level, players = 1) => Math.round(FOES[kind].hp * (1 + 0.34 * (level - 1)) * (1 + 0.55 * (players - 1)));
export const hurtsOf = (level) => 1 + 0.16 * (level - 1);
/** XP for bringing it down: 1 to 4 by how dangerous it is, and more for the big ones. */
export const xpOf = (kind, level) => { const f = FOES[kind], one = level < 3 ? 1 : level < 6 ? 2 : level < 11 ? 3 : 4; return f.boss ? 9 + one * 3 : f.big ? 4 + one : one; };
export const FOE_IDS = Object.keys(FOES);
