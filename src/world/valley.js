// The valley of Perimeter: the old, hand-made map in the heart of every world. Only where things are, no drawing.
// land.js shapes the ground from this, and lays a new ring of land around it from the seed of the world.
import { mix } from '../art/noise.js';

export const TOWN_FLAT = 42, VILLAGE_FLAT = 27, CAMP_FLAT = 12;

/** The middles of its seven biomes, and how tough the foes there are. */
export const HEARTS = [
  { biome: 'forest', x: -140, z: -48, level: 2, name: 'The Old Oakwood' },
  { biome: 'swamp', x: -51, z: -141, level: 3, name: 'The Murkmire' },
  { biome: 'snow', x: 80.6, z: -124.1, level: 4, name: 'Frostpeak' },
  { biome: 'desert', x: 148.4, z: 0, level: 5, name: 'The Sunscorch Desert' },
  { biome: 'canyon', x: 94, z: 117, level: 6, name: 'Redspire Canyon' },
  { biome: 'volcano', x: -25.7, z: 145.8, level: 7, name: 'Cinder Mountain' },
  { biome: 'meadow', x: -127, z: 76, level: 1, name: 'The Tumbledown Hills' },
];
export const PEAK = HEARTS[2], CONE = HEARTS[5], TREE = { x: -132, z: -90 }, SPRING = { x: -78, z: 114 }, BALLOON = { x: 41, z: -75.5 };

/** Villages. homes: where they stand and their size. The doors face the fire. */
const ring = (list) => list.map(([degrees, out, scale]) => { const a = (degrees * Math.PI) / 180; return { x: Math.cos(a) * out, z: Math.sin(a) * out, scale }; });
export const VILLAGES = [
  { x: -48, z: -128, r: VILLAGE_FLAT, name: 'Grubble Green', biome: 'swamp', kin: 'goblin', home: 'house', homes: ring([[-62, 17.5, 1.05], [-24, 18.5, 1.15], [36, 18, 1.25], [76, 19, 1.05], [138, 18, 1.15], [180, 19.5, 1.25], [222, 17.5, 1.05]]), people: [[-5, -5], [6, -4], [9, 9], [-9, 9], [-12, -1], [13, -1]] },
  { x: -99, z: 59, r: VILLAGE_FLAT, name: 'Windmill Farm', biome: 'meadow', kin: 'goblin', home: 'house', homes: [{ x: -13, z: 11, scale: 1 }, { x: 17, z: 6, scale: 0.9 }], people: [[-4, 4], [6, 13], [3, -5]] },
  { x: 50, z: -82, r: CAMP_FLAT, name: 'Shiverwick', biome: 'snow', kin: 'goblin', home: 'house', look: 'snow', homes: ring([[-60, 10.5, 1], [10, 11, 0.95], [75, 10.5, 1.05]]), people: [[-4.6, 4.2], [4.4, -4.6], [5.2, 2.2]] },
  { x: 118, z: 126, r: CAMP_FLAT, name: 'Dusthorn', biome: 'canyon', kin: 'kobold', home: 'burrow', homes: ring([[-20, 11, 1.25], [50, 11, 1.1], [120, 10.8, 1.3]]), people: [[-4.4, 4], [4.2, -3.4]] },
  { x: 85, z: 62, r: 10, name: 'Highclaw', biome: 'canyon', kin: 'kobold', home: 'burrow', homes: ring([[178, 9.4, 1.15], [248, 9.6, 1.3], [322, 9.2, 1.05]]), people: [[-4, 2.6], [3.8, 3.4], [2.6, -4.4]] },
  { ...TREE, r: 11, name: 'Acorn Keep', biome: 'forest', kin: 'gnome', homes: [], people: [[-3, -9.6], [9.4, 4.4]] },
];
/** Small things in the villages: kind, number of the village, spots. */
export const TRINKETS = [
  ['barrel', 0, [[-13, 6.5], [12.5, 5.5], [13.2, 6.6], [-6.5, -12.5]]], ['lantern', 0, [[-6, 6], [6, 6], [-6, -4.5], [6.5, -5.5], [-19, 7], [18, 4], [-1.5, -17], [3, 21]]], ['totem', 0, [[-7.4, 14.2], [7.4, 14.6], [-15, 2]]], ['cauldron', 0, [[6.8, 3.2]]],
  ['barrel', 1, [[14, 11], [15, 12], [-9, 14.5]]], ['lantern', 1, [[-6, 6], [8, 9]]],
  ['totem', 2, [[-5, -8.6]]], ['lantern', 2, [[-4, -4], [4.6, 4]]], ['barrel', 2, [[7, -4.4], [-1.5, -9.6]]],
  ['torch', 3, [[-5, -5], [5, -5], [0.5, 6]]], ['barrel', 3, [[5.8, 4.4], [-8.6, 3]]],
  ['torch', 4, [[-4.6, 4.6], [5.4, 4.4]]], ['totem', 4, [[9.6, 1.4]]], ['barrel', 4, [[-8.4, 4.4], [-7.2, 5.4]]],
  ['mushroom', 5, [[-5.6, 7.7], [8.3, 5.6], [-9.5, -2.5]]], ['lantern', 5, [[-9.2, -3.8], [1.7, -9.9]]],
];

/** The caverns below the valley, and the lairs behind them. x, z: the opening. tx, tz: where it leads to. */
export const CAVERNS = [
  { name: 'The Glowcap Caverns', kind: 'shrooms', look: 'forest', biome: 'forest', x: -100.1, z: -40.2, tx: -112.1, tz: -39.3, level: 2 },
  { name: 'The Weeping Grotto', kind: 'grotto', look: 'marsh', biome: 'swamp', x: -88, z: -99, tx: -94, tz: -107, level: 3 },
  { name: 'The Frozen Halls', kind: 'icecave', look: 'snow', biome: 'snow', x: 75.1, z: -75.2, tx: 78.6, tz: -86.1, level: 4 },
  { name: 'The Crystal Hollow', kind: 'crystal', look: 'desert', biome: 'desert', x: 111, z: 14.9, tx: 114, tz: 3.2, level: 5 },
  { name: 'The Goldvein Diggings', kind: 'goldmine', look: 'canyon', biome: 'canyon', x: 68.5, z: 156.5, tx: 70.5, tz: 167, level: 7 },
  { name: 'The Molten Deep', kind: 'magma', look: 'volcano', biome: 'volcano', x: -12.6, z: 101.2, tx: -18.3, tz: 122.8, level: 8 },
  { name: 'The Sporelord\'s Hollow', kind: 'shrooms', look: 'forest', biome: 'forest', x: -163.8, z: 6.2, tx: -172.2, tz: -2.6, level: 5 },
  { name: 'The Croaking Deep', kind: 'grotto', look: 'marsh', biome: 'swamp', x: -34, z: -158, tx: -37, tz: -168, level: 6 },
  { name: 'The Howling Icepit', kind: 'icecave', look: 'snow', biome: 'snow', x: 36.4, z: -155.2, tx: 47.2, tz: -155.3, level: 7 },
  { name: 'The Shatterking\'s Vault', kind: 'crystal', look: 'desert', biome: 'desert', x: 179.1, z: 40.7, tx: 172.9, tz: 31.1, level: 8 },
  { name: 'The Hoard of Goldmaw', kind: 'goldmine', look: 'canyon', biome: 'volcano', x: 41, z: 189, tx: 52, tz: 190.5, level: 10 },
  { name: 'The Heart of Cinder', kind: 'magma', look: 'volcano', biome: 'volcano', x: -48.6, z: 192.5, tx: -40.1, tz: 176.6, level: 11 },
  // Below the old pyramid in the desert
  { name: 'The Sunken Tomb', kind: 'crypt', look: 'desert', biome: 'desert', x: 160, z: -66.4, tx: 160, tz: -78, level: 6, tomb: true },
];

// Waypoints. They leave the town through its seven gates and end in the middle of each biome.
export const PATHS = [
  // Forest, and to the caves below it
  [[-9, -3], [-22, -8], [-35, -12], [-60, -20], [-84, -27.5], [-105.9, -25.1], [-129.8, -35.5], [-124.2, -64.7], [-117.4, -86], [-121.5, -99.6], [-133.7, -99.7]],
  [[-84, -27.5], [-89.6, -37.7], [-95.6, -40.6]],
  [[-117.4, -86], [-122.9, -89.2]],
  [[-105.9, -25.1], [-131.1, -5], [-149, 10], [-160.2, 9.7]],
  // Swamp, with the goblins, and from there to the forest and to the snow
  [[-5, -6], [-11, -17], [-12.7, -34.8], [-20, -56], [-34, -76], [-41, -98], [-50.5, -110], [-48, -128], [-56, -150], [-62, -168], [-50, -190], [-28, -194]],
  [[-34, -76], [-62, -92], [-92, -92], [-117.4, -86]],
  [[-56, -150], [-44, -149], [-32.7, -151]],
  [[-43, -101], [-20, -114], [4, -110], [14.7, -114.5]],
  // Snow
  [[7, -6], [14, -19], [20.2, -31], [34, -50], [52, -60], [84.8, -49.8], [107, -54.5], [113.9, -76.3], [106.4, -97.8], [102.2, -124.4], [83.4, -124.7]],
  [[52, -60], [61, -62], [64, -70.5], [73.8, -71.3]],
  [[34, -50], [45, -68], [50, -82], [35.5, -91.4], [14.7, -114.5], [16.6, -139.4], [31.4, -154.9]],
  // Desert
  [[9, 0], [22, 0], [37, 0], [60, 0], [84.1, 0.7], [98.1, -22.3], [117.2, -58.8], [145.6, -62.5], [178.5, -47.7]],
  [[84.1, 0.7], [97.3, 11.8], [103.5, 21.3], [110.1, 19.5]],
  [[103.5, 21.3], [115.2, 37.4], [125.7, 44.3], [145.9, 54], [165.9, 55.6], [181.6, 44.7]],
  // Canyon, with ways out to the desert and to the volcano
  [[5, 5], [7, 15.5], [14, 21.5], [23.3, 28.8], [38, 47], [52, 66], [61, 73], [66, 84], [80, 96], [94, 116], [92, 140], [104, 160], [112, 176]],
  [[80, 96], [104, 90], [112, 72], [120, 58], [125.7, 44.3]],
  [[104, 90], [126, 98], [146, 108]],
  [[94, 116], [118, 126]],
  [[92, 140], [66, 146], [44, 152], [26.9, 172.5]],
  // Volcano, and to the hot spring
  [[0, 5], [-4, 22], [-6.4, 36.4], [-11, 62], [-20, 80], [-32.4, 98.6], [-42.7, 115.9], [-54.7, 134.6], [-51.3, 160.4], [-36.4, 180.6], [-38.3, 191.8], [-45.7, 198.3], [-51.1, 198]],
  [[-20, 80], [-15, 90], [-11.7, 96.1]],
  [[-38.3, 191.8], [-21.6, 196.3], [0.7, 195.6], [20.2, 187], [26.9, 172.5], [23.2, 168.6]],
  [[-42.7, 115.9], [-60, 115], [-73, 114]],
  // Hills: the farm, and on to the open field below the island
  [[-8, 5], [-31.7, 19], [-52, 31], [-73.1, 43.2], [-91, 54.5]],
  [[-104, 59.6], [-125.7, 62.2], [-140.2, 71.1], [-152.3, 77.3]],
  [[-104, 62], [-100, 86], [-86, 106], [-80, 111]],
];

// The way up to the kobolds on the plateau: a ramp through the cliff. [x, height, z]
export const RAMP = [[104, 0.4, 90.5], [95.5, 6.4, 81.5], [86, 13, 71]];

// Wide places in the canyon, for monsters and camps
export const HOLLOWS = [[56, 78, 8], [98, 149, 8], [84, 104, 9], [126, 98, 10], [66, 146, 9], [110, 170, 9], [118, 126, 17], [40, 50, 10], [148, 108, 9]].map(([x, z, r]) => ({ x, z, r }));

// Flat places cut into the slopes: lava pools, the crater lake, a frozen lake, an oasis and murky pools in the swamp
export const POOLS = [{ x: CONE.x, z: CONE.z, r: 9 }, { x: 12.3, z: 128.2, r: 4.6 }, { x: 1.7, z: 103.4, r: 3.6 }, { x: -4.1, z: 182.4, r: 5 }, { x: -74.9, z: 145, r: 3.6 }];
export const ICE = { x: 34.7, z: -115.8, r: 12, ice: true }, POND = { x: 183.8, z: 9, r: 8, oasis: true };
export const BOGS = [[-14, -92, 7.5], [-79, -112, 6], [-14, -166, 7], [-88, -172, 9], [-98, -136, 6.5], [-38, -208, 7], [4, -136, 6], [-56, -72, 5], [-8, -182, 6.5], [-68, -194, 6]].map(([x, z, r]) => ({ x, z, r, bog: true }));
/** Where fires burn in the wild. */
export const CAMPS = [[-94.8, -18.7], [-167, -92.5], [-30, -84], [-70, -160], [87.5, -57.6], [31, -139.6], [96.8, -6.3], [155.2, 62.8], [56, 78], [98, 149], [-12.9, 90], [-50.6, 182.8], [-143.2, 83.8]].map(([x, z]) => ({ x, z, r: 4 }));
// Level ground: for the gnomes, to rest on in the hills, for the three small tribes and around the hot spring
export const LAWNS = [{ ...TREE, r: 9.5 }, { x: -151, z: 75.4, r: 13, soft: 20, y: 5 }, { x: 50, z: -82, r: CAMP_FLAT, soft: 24 }, { x: 118, z: 126, r: CAMP_FLAT, soft: 16 }, { x: 85, z: 62, r: 10, soft: 14, y: 13 }, { ...SPRING, r: 5, soft: 14 }];
// A stream from below the rim down to the second pool.
export const STREAM = Array.from({ length: 18 }, (_, i) => {
  const t = i / 17;
  return [mix(-12, 9.2, t) + Math.sin(t * 7) * 0.8, mix(140.1, 130.1, t) + Math.sin(t * 5 + 1) * 1.6];
});
/** Where foes live. */
export const MONSTERS = Object.entries({
  forest: [[-116.5, -15.3], [-148.6, -26.5], [-107.8, -63.3], [-163.6, -70.8], [-147.4, -109.7], [-187.9, -44.7], [-185.5, -81.5]],
  swamp: [[-22, -72], [-58, -84], [-10, -113], [-88, -152], [-58, -186], [-18, -196], [-8, -152]],
  snow: [[112.9, -67.4], [51.4, -106], [115, -125.6], [57.8, -129.4], [133.9, -77.6], [96.2, -166.5], [42.9, -172.5]],
  desert: [[88, 27.1], [134, -10], [146, -48], [176.2, -67.9], [201.6, -11.6], [141.1, 39.5], [184, -41.2]],
  canyon: [[42, 52], [84, 104], [126, 98], [148, 108], [68, 146], [110, 170], [112, 74]],
  volcano: [[-36, 99.1], [-4, 120.6], [-55.2, 116.7], [0.6, 158.1], [-58.1, 170.4], [-29.7, 194.7], [19.1, 146.8]],
}).flatMap(([biome, spots]) => spots.map(([x, z]) => [biome, x, z]));

// ---------------------------------------------------------------- Kingshearth, the town in the middle

/** Angles of its gates, in degrees from east over south: desert, canyon, volcano, hills, forest, swamp, snow. */
export const GATES = [0, 51, 100, 149, 199, 250, 303];
export const COTTAGES = [-31, 17, 34, 68, 83, 124, 174, 225];
export const STALLS = [[-8.5, -8, 0.8, 0], [-12.5, 9, 2.19, 4], [13, 16.5, -2.47, 5], [8.5, -9.5, -0.7, 1], [15.5, 7, -2.1, 2], [-16.5, 3.5, 1.7, 3]];
export const BARRELS = [[13.2, 9.8, 1], [14, 10.8, 0.8], [-17.8, 6.2, 0.9], [-11.5, -10.4, 0.9], [20.6, -9.6, 1], [21.5, -8.9, 0.75], [-29.5, -2, 0.9]];
export const LANTERNS = [[-6, 6], [6, 6], [-6, -4.5], [4.5, -9], [-19, 8], [19.5, 2], [-4.4, 21], [4.4, 21], [-20, -14], [16, -19]];
export const TREES = [[-17.5, -20, 0.7], [12.5, -17, 0.72], [-27, 9.5, 0.75], [28.5, 13.5, 0.72], [-13, 28.5, 0.7], [30, -8, 0.7]];
export const KEEPERS = ['tailor', 'trader', 'hatter'];
/** Who lives there. The first five have work to do. */
export const PEOPLE = [
  { x: 12.7, z: 14.3, yaw: 2.4, kin: 'kobold', stays: true, role: 'tailor' }, { x: -10.3, z: 8.9, yaw: -2.2, kin: 'gnome', stays: true, role: 'trader' }, { x: -9.8, z: -5.6, yaw: Math.atan2(-9.8, -5.6), kin: 'goblin', stays: true, role: 'hatter' },
  { x: 0, z: -27.6, y: 0.56, yaw: Math.PI, kin: 'gnome', stays: true, role: 'steward' }, { x: 3.4, z: 4.6, yaw: 0.6, kin: 'owl', stays: true, role: 'crier' },
  { x: 6.2, z: -3.4, kin: 'goblin', roam: 1.5 }, { x: -18.5, z: 5.5, kin: 'owl', roam: 2 }, { x: 10.6, z: -7, kin: 'gnome', roam: 1.5 }, { x: -4, z: 17, kin: 'goblin', roam: 3 }, { x: -0.3, z: 31.4, yaw: Math.PI, kin: 'human', stays: true }, { x: -10.5, z: 29.6, yaw: Math.PI, kin: 'orc', stays: true },
  { x: 24, z: -6.4, roam: 4 }, { x: -23, z: -4, roam: 5 }, { x: 20.5, z: 10, kin: 'owl', roam: 2 }, { x: -15.5, z: -11.5, roam: 3 }, { x: 4, z: 19, kin: 'kobold', roam: 3 }, { x: -2.7, z: -23.6, yaw: Math.PI, kin: 'owl', stays: true },
];
