// Everything that fights back: what it looks like, how tough it is, and what it does.

// moves: bite (up close), slam (a circle around it), shoot (one or more shots), charge (runs through you), leap (jumps on you), pool (a circle under you that hurts a moment later), call (brings friends), ring (a wave that runs outwards)
//   [ move, damage, wait before it strikes, rest after it, reach, more ]
const FOES = {
  // people of the wild
  raider: { name: 'Raider', hp: 46, speed: 4.2, look: { kind: ['human', 'goblin', 'orc'], weapon: 0, cloth: ['#7a2f2a', '#5a4a3a'], hair: ['short', 'none'] }, moves: [['bite', 9, 0.5, 0.9, 2]] },
  slinger: { name: 'Slinger', hp: 32, speed: 3.8, far: 11, look: { kind: ['goblin', 'fox', 'lizard'], weapon: 2, cloth: ['#7a5a2a', '#4a5a3a'] }, moves: [['shoot', 7, 0.7, 1.3, 15, { el: 'force' }]] },
  brute: { name: 'Brute', hp: 92, speed: 3.2, look: { kind: ['orc', 'troll', 'bull'], weapon: 13, stage: 2, size: 3, cloth: ['#4a3a34'] }, moves: [['slam', 15, 0.9, 1.4, 3.1]] },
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
  antlered: { name: 'Antlered', hp: 50, speed: 5, look: { kind: ['deer'], weapon: 9, stage: 1, cloth: ['#4a5a3a', '#6a4a2a'] }, moves: [['charge', 13, 0.75, 1.3, 10], ['bite', 8, 0.5, 0.8, 2.2]] },
  thornbark: { name: 'Thornbark', hp: 88, speed: 2.8, look: { kind: ['treefolk'], weapon: 3, size: 3, cloth: ['#4a5a2a', '#6a4a2a'], skin: ['#6a5238', '#4f4038'], hairColor: ['#4f7f2c', '#a8702c', '#7a8a2c'] }, moves: [['pool', 12, 1, 1.6, 12, { el: 'life', r: 2.5 }], ['slam', 14, 0.9, 1.3, 3]] },
  snapjaw: { name: 'Snapjaw', hp: 62, speed: 4.2, look: { kind: ['croc'], weapon: 0, cloth: ['#4a3a2a', '#5a5a3a'] }, moves: [['bite', 12, 0.5, 0.9, 2.2], ['charge', 14, 0.85, 1.6, 9]] },
  ooze: { name: 'Ooze', hp: 46, speed: 3.1, look: { kind: ['slime'], weapon: 4, outfit: 'sack', skin: ['#58a84a', '#7a9a2c', '#4a8a7a'] }, moves: [['leap', 9, 0.65, 1.1, 8, { r: 2.1 }], ['bite', 7, 0.5, 0.8, 1.8]] },
  shellback: { name: 'Shellback', hp: 96, speed: 2.6, look: { kind: ['tortle'], weapon: 1, size: 3, cloth: ['#8a4a2a', '#3a5a5a'] }, moves: [['slam', 14, 0.95, 1.3, 3.1], ['bite', 11, 0.6, 1, 2.3]] },
  icefur: { name: 'Icefur', hp: 92, speed: 3.6, look: { kind: ['bear'], weapon: 1, size: 3, skin: ['#e8eef4', '#b8c8d8'], cloth: ['#3a5a7a', '#5a6a8a'] }, moves: [['bite', 13, 0.6, 1, 2.4], ['slam', 16, 1, 1.5, 3.2, { el: 'ice' }]] },
  snowhunter: { name: 'Snow hunter', hp: 40, speed: 5.2, look: { kind: ['wolf', 'fox'], weapon: 9, stage: 2, skin: ['#e8e8ee', '#c8d4e0'], cloth: ['#3a5a7a', '#4a4a5a'] }, moves: [['bite', 8, 0.45, 0.8, 2.2], ['shoot', 7, 0.65, 1.3, 14, { el: 'ice' }]] },
  wrapped: { name: 'Mummy', hp: 64, speed: 2.9, look: { kind: ['mummy'], weapon: 0, cloth: ['#8a6a2a', '#2a5a6a'] }, moves: [['bite', 11, 0.65, 1, 2.1], ['pool', 11, 1.1, 1.8, 10, { el: 'shadow', r: 2.2 }]] },
  djinn: { name: 'Djinn', hp: 42, speed: 4, far: 10, look: { kind: ['genie'], weapon: 3, cloth: ['#8a2a5a', '#2a3a8a', '#c88a2c'] }, moves: [['shoot', 8, 0.65, 1.2, 15, { el: 'gold', n: 3 }], ['leap', 10, 0.7, 1.8, 10, { r: 2.3 }]] },
  rustguard: { name: 'Rustguard', hp: 84, speed: 3, look: { kind: ['warforged'], weapon: 11, stage: 2, size: 3, cloth: ['#6a4a2a', '#4a3a3a'], skin: ['#a8683c', '#54585f'] }, moves: [['slam', 14, 0.9, 1.2, 3], ['shoot', 9, 0.8, 1.6, 13, { el: 'fire' }]] },
  digger: { name: 'Digger', hp: 44, speed: 4.2, look: { kind: ['dwarf', 'kobold', 'mouse'], weapon: 1, size: 1, cloth: ['#8a5a2a', '#5a4a3a'], hat: 'miner' }, moves: [['bite', 9, 0.5, 0.9, 2], ['shoot', 8, 0.75, 1.7, 12, { el: 'force' }]] },
  perched: { name: 'Gargoyle', hp: 78, speed: 3.6, look: { kind: ['gargoyle'], weapon: 0, cloth: ['#4a2f2a', '#3a3a44'], wings: 'usual', skin: ['#8a8d92', '#6a5a52', '#4c484e'] }, moves: [['leap', 15, 0.7, 1.3, 11, { r: 2.6 }], ['bite', 11, 0.5, 0.9, 2.2]] },
  ashscale: { name: 'Ashscale', hp: 70, speed: 3.9, look: { kind: ['dragonkin'], weapon: 1, skin: ['#3a2a2a', '#7a2a1c'], cloth: ['#2a2226', '#6a2a1a'] }, moves: [['shoot', 9, 0.7, 1.3, 13, { el: 'fire', n: 3 }], ['bite', 12, 0.55, 0.9, 2.3]] },
  boneguard: { name: 'Boneguard', hp: 44, speed: 3.8, look: { kind: ['skeleton'], weapon: [0, 1, 2], cloth: ['#3a3444', '#4a2a2a', '#2f3a44'] }, moves: [['bite', 10, 0.5, 0.9, 2.3]] },
  // and those of the stranger lands
  hareblade: { name: 'Hareblade', hp: 36, speed: 5.6, look: { kind: ['rabbit'], weapon: 0, size: 1, cloth: ['#b85a7a', '#6a8a4a'] }, moves: [['leap', 9, 0.5, 0.9, 9, { r: 1.9 }], ['bite', 8, 0.4, 0.7, 2]] },
  petalwitch: { name: 'Petal witch', hp: 40, speed: 3.5, far: 10, look: { kind: ['deer', 'elf', 'fox'], weapon: 3, cloth: ['#c86a90', '#8a5aa8'], hairColor: ['#f0a0c0', '#e8d0e0'] }, moves: [['pool', 11, 1, 1.5, 13, { el: 'life', r: 2.5 }], ['shoot', 7, 0.65, 1.2, 14, { el: 'life', n: 3 }]] },
  leafblade: { name: 'Leafblade', hp: 46, speed: 5, look: { kind: ['fox', 'deer'], weapon: 0, cloth: ['#a8482a', '#b8862a', '#6a3a2a'] }, moves: [['charge', 12, 0.65, 1.1, 10], ['bite', 9, 0.45, 0.8, 2.1]] },
  tusker: { name: 'Tusker', hp: 110, speed: 3.3, look: { kind: ['elephant'], weapon: 1, size: 3, cloth: ['#8a4a2a', '#2f6a5a'] }, moves: [['charge', 17, 0.95, 1.5, 11], ['slam', 16, 1, 1.4, 3.3]] },
  stalker: { name: 'Jungle stalker', hp: 44, speed: 5.8, look: { kind: ['cat'], weapon: 0, skin: ['#2f2a2a', '#b87a34', '#8a6a3a'], cloth: ['#3a5a2a', '#6a3a2a'] }, moves: [['leap', 12, 0.5, 1.1, 11, { r: 2 }], ['bite', 9, 0.38, 0.7, 2]] },
  mossback: { name: 'Mossback', hp: 104, speed: 2.9, look: { kind: ['troll'], weapon: 1, size: 3, skin: ['#4a7a4a', '#5a6a4a'], cloth: ['#4a3a2a'] }, moves: [['slam', 15, 0.95, 1.3, 3.3, { el: 'poison' }], ['pool', 11, 1.1, 1.8, 11, { el: 'poison', r: 2.3 }]] },
  capbrute: { name: 'Capbrute', hp: 86, speed: 3, look: { kind: ['mushroom'], weapon: 1, size: 3, skin: ['#d8c8b8', '#b8a8c8'], hairColor: ['#b84a4a', '#5a4ab0', '#c87a2a'], cloth: ['#4a3a5a'] }, moves: [['slam', 14, 0.9, 1.2, 3.1], ['leap', 12, 0.8, 1.6, 8, { r: 2.5 }]] },
  shardguard: { name: 'Shardguard', hp: 82, speed: 3.1, look: { kind: ['gargoyle', 'warforged'], weapon: 0, size: 3, skin: ['#8a7ac8', '#6a8ac8'], eye: '#e0b0ff', cloth: ['#3a2f6a', '#4a4a8a'] }, moves: [['bite', 12, 0.6, 1, 2.4], ['shoot', 8, 0.75, 1.5, 14, { el: 'shadow', n: 4 }]] },
  nightfang: { name: 'Nightfang', hp: 48, speed: 5.6, look: { kind: ['wolf', 'raven'], weapon: 0, skin: ['#2a2a34', '#3a3440'], eye: '#ff5a4a', cloth: ['#2a1f2a', '#4a1f2a'] }, moves: [['leap', 11, 0.55, 1.1, 10, { r: 2 }], ['bite', 9, 0.4, 0.7, 2]] },
  gravecaller: { name: 'Gravecaller', hp: 44, speed: 3.1, far: 10, look: { kind: ['elf', 'human', 'skeleton'], weapon: 3, skin: ['#9ab8b0', '#c8c8b8'], eye: '#9affc8', cloth: ['#1f2a2a', '#2a1f34'] }, moves: [['pool', 12, 1, 1.6, 13, { el: 'shadow', r: 2.5 }], ['call', 0, 1.2, 4, 14, { kind: 'boneguard', n: 1 }]] },
  meddler: { name: 'Gremlin', hp: 38, speed: 5.2, look: { kind: ['gremlin'], weapon: 8, size: 1, cloth: ['#6a4a2a', '#4a4a5a', '#7a3a2a'], face: ['goggles', null] }, moves: [['pool', 10, 0.95, 1.4, 11, { el: 'storm', r: 2.1 }], ['bite', 8, 0.42, 0.8, 2]] },
  // the biggest of each place
  oldpetal: { name: 'The Bloom Mother', hp: 470, speed: 2.5, scale: 1.8, big: true, look: { kind: ['treefolk'], weapon: 3, size: 4, skin: ['#8a6a64'], hairColor: '#f0a0c0', cloth: ['#c86a90'] }, moves: [['pool', 18, 1.05, 1, 16, { el: 'life', r: 3, n: 5 }], ['slam', 21, 1, 1.1, 5], ['call', 0, 1, 2, 30, { kind: 'hareblade', n: 2 }]] },
  oldreaper: { name: 'The Harvest Reaper', hp: 450, speed: 3.2, scale: 1.8, big: true, look: { kind: ['scarecrow'], weapon: 13, stage: 4, size: 4, outfit: 'coat', cloth: ['#3a1f14'], eye: '#ff8a2a' }, moves: [['slam', 23, 0.95, 1, 5.2, { el: 'fire' }], ['shoot', 13, 0.8, 1.1, 18, { el: 'fire', n: 5 }], ['charge', 21, 1, 1.3, 14]] },
  oldivory: { name: 'Old Ivory', hp: 560, speed: 2.9, scale: 1.85, big: true, look: { kind: ['elephant'], weapon: 1, size: 4, outfit: 'straps', cloth: ['#8a5a1f'] }, moves: [['charge', 26, 1.1, 1.3, 17], ['slam', 24, 1.05, 1.1, 5.4], ['ring', 17, 1.2, 1.5, 13]] },
  oldcap: { name: 'The Great Cap', hp: 500, speed: 2.4, scale: 1.9, big: true, look: { kind: ['mushroom'], weapon: 3, size: 4, skin: ['#c8b8d8'], hairColor: '#4a6ad0', cloth: ['#3a3a5a'] }, moves: [['pool', 18, 1.1, 1, 16, { el: 'poison', r: 3.2, n: 4 }], ['leap', 22, 1, 1.3, 13, { r: 4.2 }], ['slam', 22, 1, 1.1, 5.2]] },
  oldbarrow: { name: 'The Barrow King', hp: 460, speed: 3.1, scale: 1.8, big: true, look: { kind: ['skeleton'], weapon: 0, size: 4, outfit: 'plate', eye: '#9affc8', cloth: ['#2f3a3a'], hat: 'viking' }, moves: [['slam', 22, 0.95, 1, 5], ['call', 0, 1, 2, 30, { kind: 'boneguard', n: 2 }], ['charge', 21, 0.95, 1.2, 15]] },
  oldhorn: { name: 'The White Ram', hp: 480, speed: 3.3, scale: 1.8, big: true, look: { kind: ['goat'], weapon: 1, size: 4, skin: ['#eef2f6'], outfit: 'straps', cloth: ['#3a5a8a'] }, moves: [['charge', 26, 1, 1.1, 18, { el: 'ice' }], ['slam', 22, 1, 1.1, 5, { el: 'ice' }], ['ring', 16, 1.2, 1.5, 12, { el: 'ice' }]] },
  olddune: { name: 'The Dune Tyrant', hp: 460, speed: 3.6, scale: 1.8, big: true, look: { kind: ['lizard'], weapon: 2, size: 4, skin: ['#d8a04a'], outfit: 'straps', cloth: ['#8a2a1f'] }, moves: [['charge', 23, 0.9, 1.1, 17], ['slam', 21, 0.95, 1, 5], ['shoot', 13, 0.75, 1.1, 18, { el: 'gold', n: 5 }]] },
  oldember: { name: 'Cinderjaw', hp: 480, speed: 3, scale: 1.85, big: true, look: { kind: ['dragonkin'], weapon: 1, size: 4, skin: ['#4a1f1a'], eye: '#ffb02a', cloth: ['#2a1a1a'] }, moves: [['shoot', 14, 0.8, 1, 18, { el: 'fire', n: 6 }], ['slam', 23, 1, 1.1, 5.2, { el: 'fire' }], ['ring', 18, 1.2, 1.5, 13, { el: 'fire' }]] },
  oldstraw: { name: 'The Crow King', hp: 430, speed: 3, scale: 1.75, big: true, look: { kind: ['scarecrow'], weapon: 2, size: 4, outfit: 'royal', cloth: ['#4a2a2a'] }, moves: [['slam', 22, 0.95, 1, 4.8], ['call', 0, 1, 2, 30, { kind: 'strawman', n: 2 }], ['charge', 20, 1, 1.3, 14]] },
  oldbark: { name: 'The Elder Oak', hp: 520, speed: 2.3, scale: 1.9, big: true, look: { kind: ['treefolk'], weapon: 3, size: 4, skin: ['#4f4038'], cloth: ['#3f4a2a'] }, moves: [['slam', 24, 1.05, 1.1, 5.4], ['pool', 18, 1.1, 1, 16, { el: 'life', r: 3, n: 4 }], ['ring', 17, 1.2, 1.6, 12, { el: 'life' }]] },
  oldjaw: { name: 'Old Mudjaw', hp: 470, speed: 3.2, scale: 1.8, big: true, look: { kind: ['croc'], weapon: 1, size: 4, skin: ['#3f5f3a'], cloth: ['#4a3626'] }, moves: [['charge', 24, 1, 1.2, 15], ['slam', 22, 1, 1.1, 5], ['ring', 16, 1.2, 1.6, 12, { el: 'poison' }]] },
  // loose stone, held together by a glow
  rocky: { name: 'Rockling', hp: 74, speed: 2.7, rock: true, moves: [['slam', 13, 0.85, 1.2, 2.7]] },
  rockgiant: { name: 'Rock giant', hp: 480, speed: 2.5, rock: true, scale: 1.9, big: true, moves: [['slam', 24, 1.05, 1.1, 5.4], ['ring', 18, 1.2, 1.6, 12], ['pool', 20, 1.2, 1, 16, { el: 'force', r: 3.4 }]] },
  // one in the last room of every dungeon
  shroomlair: { name: 'The Sporemother', hp: 780, speed: 2.6, scale: 1.8, boss: true, look: { kind: ['mushroom'], weapon: 3, size: 4, skin: ['#d8c8e8'], hairColor: '#7a3aa0', outfit: 'royal', cloth: ['#3a6a5a'] }, moves: [['slam', 24, 1, 0.9, 5.6], ['pool', 20, 1.1, 0.8, 18, { el: 'poison', r: 3.2, n: 4 }], ['call', 0, 1, 2, 30, { kind: 'sporeling', n: 2 }], ['ring', 18, 1.1, 1.2, 14, { el: 'poison' }]] },
  grottolair: { name: 'Old Bellower', hp: 820, speed: 2.8, scale: 1.85, boss: true, look: { kind: ['frog'], weapon: 1, size: 4, skin: ['#3f7a5a'], outfit: 'straps', cloth: ['#4a3a6a'], neck: 'medal', hat: 'crown' }, moves: [['leap', 26, 1, 1.1, 16, { r: 4.6 }], ['slam', 22, 0.95, 0.9, 5.4], ['call', 0, 1, 2, 30, { kind: 'croaker', n: 2 }], ['shoot', 13, 0.8, 0.9, 20, { el: 'water', n: 7 }], ['ring', 18, 1.1, 1.2, 14, { el: 'water' }]] },
  icelair: { name: 'The Frostheart', hp: 820, speed: 2.6, rock: true, scale: 2.1, boss: true, moves: [['shoot', 14, 0.8, 0.8, 20, { el: 'ice', n: 9 }], ['slam', 24, 1, 0.9, 5.6], ['pool', 20, 1.1, 0.9, 18, { el: 'ice', r: 3, n: 5 }], ['ring', 20, 1.1, 1.2, 15, { el: 'ice' }]] },
  crystallair: { name: 'The Singing Shard', hp: 760, speed: 2.8, rock: true, scale: 2, boss: true, moves: [['shoot', 13, 0.7, 0.7, 20, { el: 'shadow', n: 12, all: true }], ['charge', 24, 1, 1.2, 16], ['slam', 22, 0.95, 0.9, 5.4], ['pool', 19, 1, 0.8, 18, { el: 'shadow', r: 2.8, n: 5 }]] },
  goldlair: { name: 'The Hoarder', hp: 900, speed: 2.6, scale: 1.85, boss: true, look: { kind: ['dragonkin'], weapon: 1, size: 4, skin: ['#c89a3c'], outfit: 'plate', cloth: ['#7a2a1c'], hat: 'crown', neck: 'medal' }, moves: [['charge', 26, 1.1, 1.2, 16], ['slam', 26, 1.05, 0.9, 5.8], ['call', 0, 1, 2, 30, { kind: 'digger', n: 2 }], ['ring', 20, 1.1, 1.2, 14, { el: 'gold' }]] },
  firelair: { name: 'The Furnace', hp: 860, speed: 2.7, scale: 1.9, boss: true, look: { kind: ['warforged'], weapon: 1, size: 4, skin: ['#5a3a30'], eye: '#ff6a2a', cloth: ['#8a2a14'] }, moves: [['pool', 22, 1, 0.7, 18, { el: 'fire', r: 3.2, n: 5 }], ['ring', 22, 1.1, 1.1, 15, { el: 'fire' }], ['slam', 26, 1, 0.9, 5.8], ['shoot', 14, 0.7, 0.8, 20, { el: 'fire', n: 8 }]] },
  cryptlair: { name: 'The Pale Warden', hp: 760, speed: 3.3, scale: 1.8, boss: true, look: { kind: ['skeleton'], weapon: 1, size: 4, skin: ['#d8e0d0'], eye: '#7affd8', outfit: 'royal', cloth: ['#241f2c'], hat: 'crown' }, moves: [['slam', 24, 0.95, 0.8, 5], ['charge', 24, 0.95, 1, 16], ['shoot', 13, 0.7, 0.8, 20, { el: 'shadow', n: 9 }], ['call', 0, 1, 2, 30, { kind: 'boneguard', n: 2 }]] },
  tomblair: { name: 'The Buried King', hp: 800, speed: 2.9, scale: 1.8, boss: true, look: { kind: ['mummy'], weapon: 3, size: 4, skin: ['#d6c69e'], eye: '#ffd24a', outfit: 'royal', cloth: ['#1f5a6a'], hat: 'crown', neck: 'medal' }, moves: [['pool', 20, 1, 0.8, 18, { el: 'gold', r: 3, n: 5 }], ['slam', 24, 1, 0.9, 5.4], ['call', 0, 1, 2, 30, { kind: 'wrapped', n: 2 }], ['shoot', 13, 0.7, 0.8, 20, { el: 'gold', n: 10 }]] },
  denlair: { name: 'Old Grizzlemaw', hp: 860, speed: 3, scale: 1.85, boss: true, look: { kind: ['bear'], weapon: 1, size: 4, skin: ['#4a342a'], eye: '#ffb03c', outfit: 'straps', cloth: ['#5a6a2a'], neck: 'medal' }, moves: [['slam', 26, 1, 0.9, 5.6], ['charge', 25, 1, 1.1, 16], ['ring', 18, 1.1, 1.2, 14], ['call', 0, 1, 2, 30, { kind: 'bearkin', n: 2 }]] },
  // and those who took such a room for themselves
  rimelair: { name: 'The Rime Queen', hp: 760, speed: 3.2, scale: 1.75, boss: true, look: { kind: ['elf'], weapon: 3, size: 4, skin: ['#b8d0e8'], eye: '#8ae4ff', hair: 'long', hairColor: '#f0f8ff', outfit: 'royal', cloth: ['#3a6aa0'], hat: 'crown' }, moves: [['pool', 20, 1, 0.8, 18, { el: 'ice', r: 3, n: 6 }], ['shoot', 13, 0.7, 0.7, 20, { el: 'ice', n: 7 }], ['call', 0, 1, 2, 30, { kind: 'snowhunter', n: 2 }], ['ring', 19, 1.1, 1.2, 15, { el: 'ice' }]] },
  drakelair: { name: 'The Ember Tyrant', hp: 880, speed: 3, scale: 1.9, boss: true, look: { kind: ['dragonkin'], weapon: 0, size: 4, skin: ['#8a1f14'], eye: '#ffd24a', outfit: 'plate', cloth: ['#2a1414'], wings: 'usual' }, moves: [['leap', 26, 1, 1, 17, { r: 4.4, el: 'fire' }], ['shoot', 14, 0.75, 0.8, 20, { el: 'fire', n: 9 }], ['slam', 25, 1, 0.9, 5.6, { el: 'fire' }], ['call', 0, 1, 2, 30, { kind: 'ashscale', n: 2 }]] },
  foremanlair: { name: 'The Deep Foreman', hp: 840, speed: 3, scale: 1.8, boss: true, look: { kind: ['dwarf'], weapon: 1, size: 4, hat: 'miner', beard: 'long', outfit: 'straps', cloth: ['#8a5a2a'] }, moves: [['slam', 25, 1, 0.9, 5.4], ['pool', 20, 1.05, 0.9, 18, { el: 'force', r: 3, n: 5 }], ['call', 0, 1, 2, 30, { kind: 'rustguard', n: 2 }], ['ring', 19, 1.1, 1.1, 14]] },
  drownedlair: { name: 'The Drowned Jaw', hp: 860, speed: 3.1, scale: 1.85, boss: true, look: { kind: ['croc'], weapon: 0, size: 4, skin: ['#3a5a6a'], eye: '#7af0d8', outfit: 'plate', cloth: ['#1f3a44'] }, moves: [['charge', 26, 1, 1, 18], ['slam', 24, 0.95, 0.9, 5.4], ['shoot', 13, 0.75, 0.9, 20, { el: 'water', n: 5 }], ['call', 0, 1, 2, 30, { kind: 'snapjaw', n: 2 }]] },
  rotlair: { name: 'The Rot King', hp: 860, speed: 2.5, scale: 1.9, boss: true, look: { kind: ['treefolk'], weapon: 1, size: 4, skin: ['#3a342c'], hairColor: '#8a5ab0', cloth: ['#3a4a2a'], hat: 'crown' }, moves: [['ring', 20, 1.1, 1, 15, { el: 'poison' }], ['slam', 26, 1.05, 0.9, 5.8], ['pool', 19, 1, 0.8, 18, { el: 'poison', r: 3.2, n: 5 }], ['call', 0, 1, 2, 30, { kind: 'ooze', n: 2 }]] },
  oraclelair: { name: 'The Prism Oracle', hp: 740, speed: 3.3, scale: 1.8, boss: true, look: { kind: ['genie'], weapon: 3, size: 4, skin: ['#9a7ae8'], eye: '#ffffff', outfit: 'royal', cloth: ['#4a2f9a'], neck: 'medal' }, moves: [['shoot', 12, 0.65, 0.7, 20, { el: 'shadow', n: 14, all: true }], ['pool', 19, 0.95, 0.8, 18, { el: 'shadow', r: 2.7, n: 6 }], ['leap', 23, 0.95, 1, 18, { r: 4 }], ['call', 0, 1, 2, 30, { kind: 'hexer', n: 2 }]] },
  ravenlair: { name: 'The Last Mourner', hp: 740, speed: 3.4, scale: 1.8, boss: true, look: { kind: ['raven'], weapon: 3, size: 4, skin: ['#1f1a24'], eye: '#c8a0ff', outfit: 'coat', cloth: ['#1a1420'], wings: 'usual' }, moves: [['shoot', 13, 0.7, 0.7, 20, { el: 'shadow', n: 11 }], ['leap', 24, 0.95, 1, 18, { r: 4.2 }], ['pool', 19, 1, 0.8, 18, { el: 'shadow', r: 3, n: 5 }], ['call', 0, 1, 2, 30, { kind: 'mourner', n: 2 }]] },
  jackallair: { name: 'The Jackal Judge', hp: 800, speed: 3.5, scale: 1.8, boss: true, look: { kind: ['wolf'], weapon: 1, size: 4, skin: ['#2a2430'], eye: '#ffd24a', outfit: 'royal', cloth: ['#b8862a'], neck: 'medal' }, moves: [['charge', 24, 0.95, 1, 17], ['slam', 24, 0.95, 0.9, 5.2, { el: 'gold' }], ['shoot', 13, 0.7, 0.8, 20, { el: 'gold', n: 8 }], ['call', 0, 1, 2, 30, { kind: 'boneguard', n: 2 }]] },
  // and the one at the end of the world, see worldboss.js. from, to: the parts of the fight in which it does that. Its great attacks (rays, corona, night) burn the whole arena but for where it is safe
  worldend: { name: 'The Hollow Sun', hp: 3200, speed: 2.9, rock: true, scale: 3, boss: true, world: true, moves: [['slam', 24, 1, 0.9, 7, { el: 'light' }], ['rays', 23, 1.35, 1, 18, { el: 'light', n: 6, wide: 0.5, to: 2 }], ['ring', 22, 1.15, 0.9, 22, { el: 'light' }], ['leap', 26, 1.15, 1.1, 30, { el: 'light', r: 5, farthest: true }], ['shoot', 15, 0.9, 0.9, 26, { el: 'light', n: 18, all: true }], ['corona', 25, 2.1, 0.9, 30, { el: 'light', r: 6.6, from: 2, to: 2 }], ['pool', 21, 1.15, 0.8, 30, { el: 'light', r: 3.4, n: 6, from: 2 }], ['rays', 23, 1.35, 1.1, 18, { el: 'light', n: 7, wide: 0.5, then: 2, from: 3 }], ['corona', 25, 2, 1, 30, { el: 'light', r: 6.6, then: 1, from: 3 }], ['night', 52, 3.6, 0.4, 99, { el: 'light', r: 3.1, last: 0.9 }]] },
};
for (const [id, f] of Object.entries(FOES)) f.id = id;
export const foeById = (id) => FOES[id];

/** Who can live where: in the open land of each biome, and in each kind of dungeon. A tomb is a crypt under the sand. Each world picks some of them, see castOf. */
const LIVES = {
  meadow: ['strawman', 'ratling', 'hareblade', 'antlered', 'wolfkin', 'rocky'], forest: ['wolfkin', 'antlered', 'thornbark', 'bearkin', 'gloomhoot'], swamp: ['croaker', 'snapjaw', 'ooze', 'mossback', 'mourner'], snow: ['snowhunter', 'icefur', 'frosthorn', 'rocky', 'restless'],
  desert: ['sandscale', 'wrapped', 'djinn', 'boneguard', 'stalker', 'rocky'], canyon: ['rustguard', 'shellback', 'rocky', 'sandscale', 'perched'], volcano: ['cinderling', 'ashscale', 'perched', 'rocky', 'rustguard'],
  blossom: ['hareblade', 'petalwitch', 'antlered', 'ratling', 'shellback'], autumn: ['leafblade', 'strawman', 'bearkin', 'thornbark', 'gloomhoot'], jungle: ['stalker', 'tusker', 'snapjaw', 'croaker', 'mossback', 'thornbark'], savanna: ['tusker', 'stalker', 'hareblade', 'leafblade', 'sandscale'], gloom: ['nightfang', 'gravecaller', 'restless', 'boneguard', 'mourner', 'strawman', 'meddler'],
  icecave: ['frosthorn', 'icefur', 'snowhunter', 'rocky', 'restless'], magma: ['cinderling', 'ashscale', 'rustguard', 'rocky', 'perched'], goldmine: ['digger', 'rustguard', 'ratling', 'rocky', 'mossback'], grotto: ['croaker', 'snapjaw', 'ooze', 'shellback', 'mossback'], shrooms: ['sporeling', 'ooze', 'thornbark', 'capbrute'], crystal: ['shardguard', 'djinn', 'gloomhoot', 'rocky'], roots: ['ratling', 'bearkin', 'thornbark', 'hareblade', 'sporeling'], crypt: ['boneguard', 'restless', 'mourner', 'perched', 'gravecaller'], tomb: ['wrapped', 'boneguard', 'djinn', 'sandscale'],
};
const LAIR = { icecave: ['icelair', 'rimelair'], magma: ['firelair', 'drakelair'], goldmine: ['goldlair', 'foremanlair'], grotto: ['grottolair', 'drownedlair'], shrooms: ['shroomlair', 'rotlair'], crystal: ['crystallair', 'oraclelair'], roots: ['denlair', 'rotlair'], crypt: ['cryptlair', 'ravenlair'], tomb: ['tomblair', 'jackallair'] };
/** The big ones that can roam each biome, and the deepest cavern behind each town below. A world has one of them in each. */
const GIANTS = { meadow: ['oldstraw', 'rockgiant'], forest: ['oldbark', 'rockgiant'], swamp: ['oldjaw', 'oldbark'], snow: ['rockgiant', 'oldhorn'], desert: ['olddune', 'rockgiant'], canyon: ['rockgiant', 'olddune'], volcano: ['oldember', 'rockgiant'], blossom: ['oldpetal', 'oldstraw'], autumn: ['oldreaper', 'oldbark'], jungle: ['oldivory', 'oldjaw'], savanna: ['oldivory', 'olddune'], gloom: ['oldbarrow', 'oldreaper'], crystal: ['rockgiant'], icecave: ['oldhorn', 'rockgiant'], goldmine: ['rockgiant'], shrooms: ['oldcap'], grotto: ['oldjaw'], magma: ['oldember'], roots: ['oldbark'] };
/** Those who live in tents and take to the roads. In each world they are one people, and hold some of the land. */
export const CLAN = ['raider', 'slinger', 'brute', 'hexer'];
const PEOPLES = [['goblin', 'Goblin'], ['orc', 'Orc'], ['kobold', 'Kobold'], ['human', 'Bandit'], ['lizard', 'Lizard'], ['bull', 'Minotaur'], ['cat', 'Cat'], ['dwarf', 'Dwarf'], ['elf', 'Elf'], ['troll', 'Troll'], ['mouse', 'Mouse'], ['goat', 'Goat']];
const CLOTHS = ['#8a2f2a', '#2f4a7a', '#4a6a2a', '#6a3a7a', '#a8702a', '#2a5a5a', '#3a3a44', '#a84a6a'];
export const livesIn = (place) => [...(LIVES[place] ?? []), ...(LIVES[place] && !LAIR[place] ? CLAN : [])];
/** Who can be met in a dungeon: that of its kind, or of a tomb. */
export const insideOf = (dungeon) => (dungeon.kind === 'crypt' && ['desert', 'jungle'].includes(dungeon.biome) ? 'tomb' : dungeon.kind);
/** Where a foe lives: { wild: biomes, caves: kinds of dungeon }. */
export function homesOf(id) {
  const wild = [], caves = []; for (const b of Object.keys(LIVES)) if (livesIn(b).includes(id) || LAIR[b]?.includes(id) || GIANTS[b]?.includes(id)) (LAIR[b] ? caves : wild).push(b);
  return { wild, caves };
}
/** Who lives in one world: { lives: foes of every place, giants: one for every biome, clan: { kin, name, cloth } }. lord(dungeon): picks who rules there. */
export function castOf(rand, kinds) {
  const some = (list, n) => { const l = [...list], out = []; while (l.length && out.length < n) out.push(l.splice(Math.floor(rand() * l.length), 1)[0]); return out; }, one = (list) => list[Math.floor(rand() * list.length)];
  const lives = Object.fromEntries(Object.entries(LIVES).map(([place, list]) => [place, some(list, LAIR[place] ? 3 : 3 + Math.floor(rand() * 2))])), giants = Object.fromEntries(Object.entries(GIANTS).map(([b, list]) => [b, one(list)])), [kin, name] = one(PEOPLES), ruled = new Map();
  for (const b of some(kinds, 2 + Math.floor(rand() * 2))) lives[b] = [...lives[b].slice(0, 2), ...some(CLAN, 2 + Math.floor(rand() * 2))];
  const kins = Object.fromEntries(Object.values(FOES).filter((f) => f.look?.kind.length > 1 && !CLAN.includes(f.id)).map((f) => [f.id, one(f.look.kind)])); // in one world, a kind of foe is of one people
  return { lives, giants, clan: { kins, kin, name, cloth: some(CLOTHS, 2), lands: kinds.filter((b) => lives[b].some((id) => CLAN.includes(id))) }, lord(dungeon) { const place = insideOf(dungeon), last = ruled.get(place), id = one(LAIR[place].filter((q) => q !== last)); ruled.set(place, id); return id; } };
}

const random = (seed) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
/** No foe is of a higher level than this. */
export const TOP = 20;
export const foeLevel = (v) => Math.max(1, Math.min(TOP, Math.round(v) || 1));
/** Who is in a pack of a zone: [{ id, kind, level, x, z, biome, seed }]. The same for everybody, but for the level: that of the place they stand in, and a bit more for the big ones. lives: who can be in it. lord: the one big foe that it is. */
export function membersOf(pack, level = 1) {
  if (pack.lord) return [{ id: `${pack.id}.0`, kind: pack.lord, level: foeLevel(level + 1), x: pack.x, z: pack.z, biome: pack.biome, seed: pack.seed }];
  const rand = random(pack.seed ^ 0x51f15e), { size, lives } = pack, main = lives[Math.floor(rand() * lives.length)], other = lives[Math.floor(rand() * lives.length)];
  return Array.from({ length: size }, (_, i) => { const a = (i / size) * Math.PI * 2 + rand(), out = size > 1 ? 1.6 + rand() * 1.6 : 0; return { id: `${pack.id}.${i}`, kind: i && rand() < 0.45 ? other : main, level: foeLevel(level), x: pack.x + Math.cos(a) * out, z: pack.z + Math.sin(a) * out, biome: pack.biome, seed: Math.floor(rand() * 1e6) }; });
}
/** What each of them is made of or calls upon, the main one first. Its weapon, its attacks and what it learns all keep to that. Those who are not here fight with plain strength and steel. */
const STORY = {
  hexer: 'shadow mind', croaker: 'poison water', sporeling: 'poison life mind', frosthorn: 'ice', cinderling: 'fire', restless: 'shadow', mourner: 'shadow sound', gloomhoot: 'moon shadow', antlered: 'moon life', thornbark: 'life', snapjaw: 'water', ooze: 'poison', shellback: 'water', icefur: 'ice', snowhunter: 'ice', wrapped: 'shadow',
  djinn: 'gold light time', rustguard: 'fire', ashscale: 'fire', boneguard: 'shadow', petalwitch: 'life light mind', leafblade: 'life', mossback: 'poison life', capbrute: 'poison life', shardguard: 'shadow mind moon', nightfang: 'shadow', gravecaller: 'shadow sound', meddler: 'storm',
  oldpetal: 'life light', oldreaper: 'fire', oldcap: 'poison life mind', oldbarrow: 'shadow', oldhorn: 'ice', oldember: 'fire', oldstraw: 'shadow', oldbark: 'life', oldjaw: 'poison',
  shroomlair: 'poison life mind', grottolair: 'water sound', icelair: 'ice', crystallair: 'shadow mind moon sound', goldlair: 'gold light', firelair: 'fire', cryptlair: 'shadow', tomblair: 'gold light time', denlair: '', rimelair: 'ice', drakelair: 'fire', drownedlair: 'water', rotlair: 'poison life', oraclelair: 'shadow mind moon', ravenlair: 'shadow sound', jackallair: 'gold light',
};
const PLAIN = new Set(['steel', 'force', 'stone', 'rage', 'blood', 'gold']), told = Object.fromEntries(Object.keys(FOES).map((id) => [id, (STORY[id] ?? '').split(' ').filter(Boolean)]));
/** The element of a foe, or null for plain strength. */
export const elementOf = (kind) => told[kind][0] ?? null;
/** Whether an attack of such an element goes with a foe. */
export const fitsFoe = (kind, el) => !el || PLAIN.has(el) || told[kind].includes(el);
/** What creature it is in a world with such a clan. Living stone counts as golem. */
export const kinOf = (kind, clan) => (FOES[kind].rock ? 'golem' : clan && CLAN.includes(kind) ? clan.kin : clan?.kins[kind] ?? FOES[kind].look.kind[0]);
/** Who comes when a foe calls its own people: one like itself, or for a big one a smaller one of its kind of creature. or: who comes if there is none. */
export function ownOf(kind, clan, or) {
  const { boss, big } = FOES[kind]; if (!boss && !big) return kind;
  const kin = kinOf(kind, clan), same = FOE_IDS.filter((id) => !FOES[id].boss && !FOES[id].big && kinOf(id, clan) === kin); return same.find((id) => !CLAN.includes(id)) ?? same[0] ?? or;
}
/** How a foe looks, worked out from its seed. */
export function lookOf(kind, seed, clan) {
  const rand = random(seed), look = clan && CLAN.includes(kind) ? { ...FOES[kind].look, kind: clan.kin, cloth: clan.cloth } : FOES[kind].look, out = {};
  for (const [k, v] of Object.entries(look)) out[k] = Array.isArray(v) ? v[Math.floor(rand() * v.length)] : v;
  if (clan) out.kind = kinOf(kind, clan); out.gem = elementOf(kind); return out;
}
export const FOE_IDS = Object.keys(FOES);
/** What it is called in a world with such a clan. */
export const nameOf = (kind, clan) => (clan && CLAN.includes(kind) ? `${clan.name} ${FOES[kind].name.toLowerCase()}` : FOES[kind].name);
/** Which dungeon a foe belongs to, from its id. Those of the open land have none. */
export const denOf = (id) => /^(d\d+)r/.exec(id)?.[1] ?? null;
