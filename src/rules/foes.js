// Everything that fights back: what it looks like, how tough it is, and what it does.

// moves: bite (up close), slam (a circle around it), shoot (one or more shots), charge (runs through you), leap (jumps on you), pool (a circle under you that hurts a moment later), call (brings friends), ring (a wave that runs outwards)
//   [ move, damage, wait before it strikes, rest after it, reach, more ]
const FOES = {
  // people of the wild
  raider: { name: 'Raider', hp: 46, speed: 4.2, look: { kind: ['human', 'goblin', 'orc'], weapon: 0, cloth: ['#7a2f2a', '#5a4a3a'], hair: ['short', 'none'] }, moves: [['bite', 9, 0.5, 0.9, 2]] },
  slinger: { name: 'Slinger', hp: 32, speed: 3.8, far: 11, look: { kind: ['goblin', 'fox', 'lizard'], weapon: 2, cloth: ['#7a5a2a', '#4a5a3a'] }, moves: [['shoot', 7, 0.7, 1.3, 15, { el: 'force' }]] },
  brute: { name: 'Brute', hp: 92, speed: 3.2, look: { kind: ['orc', 'troll', 'bull'], weapon: 1, size: 3, cloth: ['#4a3a34'] }, moves: [['slam', 15, 0.9, 1.4, 3.1]] },
  hexer: { name: 'Hexer', hp: 38, speed: 3.4, far: 10, look: { kind: ['gnome', 'elf', 'devilkin'], weapon: 3, cloth: ['#4a2a6a', '#2a2a4a'] }, moves: [['pool', 12, 1.1, 1.9, 13, { el: 'shadow', r: 2.2 }], ['shoot', 8, 0.7, 1.4, 14, { el: 'shadow' }]] },
  // beasts that walk upright
  wolfkin: { name: 'Wolfkin', hp: 42, speed: 5.4, look: { kind: ['wolf'], weapon: 0, cloth: ['#5a4a3a'] }, moves: [['bite', 8, 0.42, 0.7, 2], ['leap', 11, 0.6, 1.4, 8, { r: 2 }]] },
  bearkin: { name: 'Bearkin', hp: 105, speed: 3.6, look: { kind: ['bear'], weapon: 1, size: 3, cloth: ['#3a4a3a'] }, moves: [['bite', 14, 0.6, 1, 2.4], ['slam', 18, 1, 1.6, 3.2]] },
  ratling: { name: 'Ratling', hp: 24, speed: 5, look: { kind: ['mouse'], weapon: 0, size: 1, skin: ['#5a5048', '#3a3a3a'], cloth: ['#4a3f2a'] }, moves: [['bite', 6, 0.35, 0.6, 1.7]] },
  croaker: { name: 'Croaker', hp: 50, speed: 3.6, look: { kind: ['frog'], weapon: 3, cloth: ['#4a5a2a'] }, moves: [['leap', 10, 0.7, 1.2, 9, { r: 2.3 }], ['shoot', 7, 0.6, 1.3, 13, { el: 'poison' }]] },
  sporeling: { name: 'Sporeling', hp: 44, speed: 3, look: { kind: ['mushroom'], weapon: 3, cloth: ['#6a5a7a', '#3a6a5a'], hairColor: ['#8a4ab0', '#2f8a8a', '#b84a8a'] }, moves: [['pool', 11, 1, 1.5, 11, { el: 'poison', r: 2.6 }], ['bite', 7, 0.5, 0.9, 1.9]] },
  sandscale: { name: 'Sandscale', hp: 54, speed: 4.6, look: { kind: ['lizard', 'dragonkin'], weapon: 0, skin: ['#c89a4a', '#b5703c'], cloth: ['#8a3a2a'] }, moves: [['bite', 10, 0.45, 0.8, 2.1], ['charge', 13, 0.8, 1.5, 9]] },
  frosthorn: { name: 'Frosthorn', hp: 66, speed: 4, look: { kind: ['goat', 'bull'], weapon: 1, skin: ['#d8e0ea', '#8a94a8'], cloth: ['#3a5a7a'] }, moves: [['charge', 15, 0.85, 1.4, 10], ['bite', 11, 0.55, 0.9, 2.2]] },
  cinderling: { name: 'Cinderling', hp: 48, speed: 4.4, look: { kind: ['devilkin'], weapon: 3, skin: ['#8a1f16', '#4a2020'], cloth: ['#2a2226'] }, moves: [['shoot', 9, 0.6, 1.2, 15, { el: 'fire', n: 2 }], ['pool', 14, 1, 1.6, 12, { el: 'fire', r: 2.3 }]] },
  restless: { name: 'Restless knight', hp: 58, speed: 3.2, look: { kind: ['human', 'elf', 'dwarf'], weapon: [0, 1], skin: ['#9ab8b0', '#8a9ab8'], eye: '#7affd8', cloth: ['#2f3a44', '#3a3444'], hair: ['none', 'long'], hairColor: '#d8e0e0' }, moves: [['bite', 11, 0.6, 1, 2.2]] },
  mourner: { name: 'Mourner', hp: 40, speed: 3, far: 10, look: { kind: ['raven'], weapon: 3, cloth: ['#241f2c'] }, moves: [['shoot', 8, 0.7, 1.2, 14, { el: 'shadow', n: 3 }], ['pool', 13, 1.1, 1.8, 12, { el: 'shadow', r: 2.4 }]] },
  gloomhoot: { name: 'Gloomhoot', hp: 70, speed: 3.8, look: { kind: ['owl'], weapon: 1, skin: ['#4a3a3a', '#5a6478'] }, moves: [['slam', 14, 0.8, 1.3, 3], ['leap', 13, 0.7, 1.5, 9, { r: 2.6 }]] },
  // loose stone, held together by a glow
  rocky: { name: 'Rockling', hp: 74, speed: 2.7, rock: true, moves: [['slam', 13, 0.85, 1.2, 2.7]] },
  rockgiant: { name: 'Rock giant', hp: 480, speed: 2.5, rock: true, scale: 1.9, big: true, moves: [['slam', 24, 1.05, 1.1, 5.4], ['ring', 18, 1.2, 1.6, 12], ['pool', 20, 1.2, 1, 16, { el: 'force', r: 3.4 }]] },
  // one in the last room of every dungeon
  shroomlair: { name: 'The Sporemother', hp: 780, speed: 2.6, rock: true, scale: 2.1, boss: true, moves: [['slam', 24, 1, 0.9, 5.6], ['pool', 20, 1.1, 0.8, 18, { el: 'poison', r: 3.2, n: 4 }], ['call', 0, 1, 2, 30, { kind: 'sporeling', n: 2 }], ['ring', 18, 1.1, 1.2, 14, { el: 'poison' }]] },
  grottolair: { name: 'Old Bellower', hp: 820, speed: 2.8, rock: true, scale: 2.1, boss: true, moves: [['leap', 26, 1, 1.1, 16, { r: 4.6 }], ['slam', 22, 0.95, 0.9, 5.4], ['shoot', 13, 0.8, 0.9, 20, { el: 'ice', n: 7 }], ['ring', 18, 1.1, 1.2, 14, { el: 'ice' }]] },
  icelair: { name: 'The Frostheart', hp: 820, speed: 2.6, rock: true, scale: 2.1, boss: true, moves: [['shoot', 14, 0.8, 0.8, 20, { el: 'ice', n: 9 }], ['slam', 24, 1, 0.9, 5.6], ['pool', 20, 1.1, 0.9, 18, { el: 'ice', r: 3, n: 5 }], ['ring', 20, 1.1, 1.2, 15, { el: 'ice' }]] },
  crystallair: { name: 'The Singing Shard', hp: 760, speed: 2.8, rock: true, scale: 2, boss: true, moves: [['shoot', 13, 0.7, 0.7, 20, { el: 'shadow', n: 12, all: true }], ['charge', 24, 1, 1.2, 16], ['slam', 22, 0.95, 0.9, 5.4], ['pool', 19, 1, 0.8, 18, { el: 'shadow', r: 2.8, n: 5 }]] },
  goldlair: { name: 'The Hoarder', hp: 900, speed: 2.4, rock: true, scale: 2.2, boss: true, moves: [['charge', 26, 1.1, 1.2, 16], ['slam', 26, 1.05, 0.9, 5.8], ['call', 0, 1, 2, 30, { kind: 'rocky', n: 2 }], ['ring', 20, 1.1, 1.2, 14, { el: 'gold' }]] },
  firelair: { name: 'The Furnace', hp: 860, speed: 2.7, rock: true, scale: 2.2, boss: true, moves: [['pool', 22, 1, 0.7, 18, { el: 'fire', r: 3.2, n: 5 }], ['ring', 22, 1.1, 1.1, 15, { el: 'fire' }], ['slam', 26, 1, 0.9, 5.8], ['shoot', 14, 0.7, 0.8, 20, { el: 'fire', n: 8 }]] },
  cryptlair: { name: 'The Pale Warden', hp: 760, speed: 3.3, scale: 1.75, boss: true, look: { kind: ['human'], weapon: 1, size: 4, skin: ['#a8c8c0'], eye: '#7affd8', horns: 'crown', hair: ['long'], hairColor: '#e8f0f0', beard: 'long', cloth: ['#241f2c'], hat: 'crown' }, moves: [['slam', 24, 0.95, 0.8, 5], ['charge', 24, 0.95, 1, 16], ['shoot', 13, 0.7, 0.8, 20, { el: 'shadow', n: 9 }], ['call', 0, 1, 2, 30, { kind: 'restless', n: 2 }]] },
};
for (const [id, f] of Object.entries(FOES)) f.id = id;
export const foeById = (id) => FOES[id];

const LIVES = {
  meadow: ['raider', 'slinger', 'ratling', 'rocky'], forest: ['wolfkin', 'raider', 'slinger', 'bearkin', 'rocky'], swamp: ['croaker', 'sporeling', 'hexer', 'rocky'], snow: ['frosthorn', 'wolfkin', 'hexer', 'rocky'],
  desert: ['sandscale', 'slinger', 'raider', 'rocky'], canyon: ['sandscale', 'brute', 'slinger', 'rocky'], volcano: ['cinderling', 'brute', 'rocky'],
  icecave: ['frosthorn', 'rocky', 'hexer'], magma: ['cinderling', 'rocky', 'brute'], goldmine: ['ratling', 'raider', 'brute', 'rocky'], grotto: ['croaker', 'rocky', 'sporeling'], shrooms: ['sporeling', 'croaker', 'rocky'], crystal: ['hexer', 'gloomhoot', 'rocky'], crypt: ['restless', 'mourner', 'gloomhoot'],
};
const LAIR = { icecave: 'icelair', magma: 'firelair', goldmine: 'goldlair', grotto: 'grottolair', shrooms: 'shroomlair', crystal: 'crystallair', crypt: 'cryptlair' };
/** Where a foe lives: { wild: biomes, caves: kinds of dungeon }. */
export function homesOf(id) {
  const wild = [], caves = []; for (const [b, list] of Object.entries(LIVES)) if (list.includes(id) || LAIR[b] === id) (LAIR[b] ? caves : wild).push(b);
  return id === 'rockgiant' ? { wild: Object.keys(LIVES).filter((b) => !LAIR[b]), caves } : { wild, caves };
}
export const bossOf = (kind) => FOES[LAIR[kind]];

const random = (seed) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
/** Who is in a pack of a zone: [{ id, kind, level, x, z, biome, seed }]. The same for everybody. */
export function membersOf(pack) {
  const rand = random(pack.seed ^ 0x51f15e), level = Math.max(1, Math.min(14, Math.round(pack.level)));
  if (pack.boss) return [{ id: `${pack.id}.0`, kind: LAIR[pack.biome], level, x: pack.x, z: pack.z, biome: pack.biome, seed: pack.seed }];
  if (pack.giant) return [{ id: `${pack.id}.0`, kind: 'rockgiant', level, x: pack.x, z: pack.z, biome: pack.biome, seed: pack.seed }];
  const lives = LIVES[pack.biome], main = lives[Math.floor(rand() * lives.length)], other = lives[Math.floor(rand() * lives.length)];
  const size = Math.min(pack.size, level + 1); // close to town they come in twos
  return Array.from({ length: size }, (_, i) => { const a = (i / size) * Math.PI * 2 + rand(), out = size > 1 ? 1.6 + rand() * 1.6 : 0; return { id: `${pack.id}.${i}`, kind: i && rand() < 0.45 ? other : main, level, x: pack.x + Math.cos(a) * out, z: pack.z + Math.sin(a) * out, biome: pack.biome, seed: Math.floor(rand() * 1e6) }; });
}
/** How a foe looks, worked out from its seed. */
export function lookOf(kind, seed) {
  const rand = random(seed), { look } = FOES[kind], out = {};
  for (const [k, v] of Object.entries(look)) out[k] = Array.isArray(v) ? v[Math.floor(rand() * v.length)] : v;
  return out;
}
export const healthOf = (kind, level, players = 1) => Math.round(FOES[kind].hp * (1 + 0.34 * (level - 1)) * (1 + 0.55 * (players - 1)));
export const hurtsOf = (level) => 1 + 0.2 * (level - 1);
/** XP for bringing it down: 1, 2 or 3 by how dangerous it is, and more for the big ones. */
export const xpOf = (kind, level) => { const f = FOES[kind], one = level < 3 ? 1 : level < 6 ? 2 : 3; return f.boss ? 9 + one * 3 : f.big ? 4 + one : one; };
export const FOE_IDS = Object.keys(FOES);
