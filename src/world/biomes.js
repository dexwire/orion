// The kinds of land there are, and which of them a world has. Every world gets its own mix, its own sky and its own hills.
import { random } from '../art/noise.js';

/**
 * like: the old biome that it takes its shape, sounds and textures from. ground: two colours that run into each other. deep: the kinds of dungeon below it. mouth: what grows around their openings.
 * kin: who lives in its villages, each in a home as its people build them, see homes.js. also: a second people, who share the villages and the work with them. small: what stands in its small places. wild: what such land is called. map: its colour there.
 */
export const KINDS = {
  meadow: { name: 'Meadows', deep: ['crypt', 'crystal'], mouth: 'forest', kin: 'goblin', small: ['farm', 'circle', 'hamlet', 'camp', 'grove'], wild: ['Downs', 'Meadows', 'Fells', 'Lea'], map: [124, 160, 82] },
  forest: { name: 'Forests', deep: ['roots', 'shrooms', 'crypt'], mouth: 'forest', kin: 'deer', small: ['camp', 'grove', 'hamlet', 'tower', 'circle'], wild: ['Woods', 'Thicket', 'Greenwood', 'Tangle'], map: [66, 112, 58] },
  swamp: { name: 'Swamps', deep: ['grotto', 'shrooms'], mouth: 'marsh', kin: 'frog', small: ['witch', 'sunken', 'grove', 'camp'], wild: ['Fen', 'Mire', 'Marshes', 'Sloughs'], map: [92, 104, 58] },
  snow: { name: 'Snowfields', deep: ['icecave', 'crypt'], mouth: 'snow', kin: 'goat', small: ['tower', 'hamlet', 'grove', 'circle', 'camp'], wild: ['Heights', 'Drifts', 'Snowfields', 'Tarn'], map: [226, 234, 242] },
  desert: { name: 'Deserts', deep: ['crystal', 'crypt'], mouth: 'desert', kin: 'genie', small: ['caravan', 'graves', 'tower', 'grove', 'camp'], wild: ['Sands', 'Dunes', 'Waste', 'Flats'], map: [222, 186, 122] },
  canyon: { name: 'Canyons', deep: ['goldmine', 'crystal'], mouth: 'canyon', kin: 'tortle', small: ['graves', 'tower', 'hamlet', 'camp', 'circle'], wild: ['Gorge', 'Mesas', 'Badlands', 'Cuts'], map: [188, 104, 66] },
  volcano: { name: 'Ashlands', deep: ['magma', 'goldmine'], mouth: 'volcano', kin: 'warforged', small: ['circle', 'tower', 'camp', 'graves'], wild: ['Scar', 'Ashlands', 'Slag', 'Forge'], map: [74, 62, 64] },
  blossom: { like: 'meadow', name: 'Blossom hills', ground: ['#86a24e', '#c9a3a0'], deep: ['crystal', 'grotto'], mouth: 'forest', kin: 'rabbit', small: ['hamlet', 'circle', 'farm', 'grove', 'camp'], wild: ['Orchards', 'Petal Hills', 'Blossoms', 'Gardens'], map: [226, 158, 178] },
  autumn: { like: 'forest', name: 'Autumn woods', ground: ['#8a6a2c', '#b5803a'], deep: ['crypt', 'roots', 'goldmine'], mouth: 'forest', kin: 'fox', small: ['hamlet', 'farm', 'tower', 'graves', 'camp'], wild: ['Goldwood', 'Rustwood', 'Harvest Woods', 'Copperleaf'], map: [196, 122, 50] },
  jungle: { like: 'forest', name: 'Jungles', ground: ['#2f6a2a', '#5f8f34'], deep: ['grotto', 'shrooms'], mouth: 'marsh', kin: 'elephant', small: ['sunken', 'camp', 'hamlet', 'grove', 'tower'], wild: ['Jungle', 'Canopy', 'Wilds', 'Vinelands'], map: [34, 122, 62] },
  savanna: { like: 'meadow', name: 'Savannas', ground: ['#a08a3a', '#cdb060'], deep: ['roots', 'crypt'], mouth: 'desert', kin: 'cat', small: ['caravan', 'circle', 'camp', 'hamlet', 'grove', 'tower'], wild: ['Savanna', 'Plains', 'Long Grass', 'Veld'], map: [206, 176, 84] },
  gloom: { like: 'swamp', name: 'Haunted moors', ground: ['#3f4648', '#6a6f62'], deep: ['crypt', 'icecave'], mouth: 'volcano', kin: 'raven', also: 'gremlin', small: ['graves', 'tower', 'witch', 'circle', 'camp'], wild: ['Moors', 'Barrows', 'Hollows', 'Graves'], map: [104, 108, 116] },
};
/** What lies below ground: who has built towns there, and who is found in them. Crystal, ice, gold and mushrooms are never met above. */
export const BELOW = {
  crystal: { name: 'Crystal caves', kin: ['gnome', 'elf'] }, icecave: { name: 'Ice caves', kin: ['goat', 'owl'] }, goldmine: { name: 'Gold mines', kin: ['dwarf', 'kobold'] }, shrooms: { name: 'Mushroom caverns', kin: ['mushroom', 'gnome'] },
  grotto: { name: 'Grottoes', kin: ['tortle', 'frog', 'croc'] }, magma: { name: 'Fire caves', kin: ['dragonkin', 'warforged'] }, roots: { name: 'Root hollows', kin: ['mouse', 'rabbit', 'treefolk'] },
};
/** The seven that everything else is made of. */
export const BASE = ['meadow', 'forest', 'swamp', 'snow', 'desert', 'canyon', 'volcano'];
export const BIOMES = Object.keys(KINDS);
/** Who lives there, the i-th of them. Where two peoples share a land they take turns. */
export const folkOf = (biome, i = 0) => (i % 2 && KINDS[biome].also) || KINDS[biome].kin;
export const likeOf = (biome) => KINDS[biome]?.like ?? biome;
/** What the living stone of a place is made of, where no stone is named after it. */
const STONES = { meadow: 'forest', blossom: 'forest', autumn: 'forest', jungle: 'swamp', savanna: 'canyon', roots: 'forest', gloom: 'volcano', crypt: 'crystal', tomb: 'desert' };
export const stoneOf = (place) => STONES[place] ?? place;

/** The light over a world. tint: a colour that haze, sky and sun are drawn to, and how much. power, fill: of the sun and of the sky. far: how far one sees. */
export const SKIES = [
  { id: 'clear', name: 'clear skies', tint: ['#ffffff', 0], power: 1, fill: 1, far: 1 },
  { id: 'golden', name: 'golden evenings', tint: ['#ffb45a', 0.3], power: 1.05, fill: 0.85, far: 1 },
  { id: 'misty', name: 'morning mist', tint: ['#dfe6e0', 0.42], power: 0.75, fill: 1.25, far: 0.68 },
  { id: 'rosy', name: 'rosy dawns', tint: ['#ff9fb0', 0.28], power: 0.92, fill: 1, far: 0.95 },
  { id: 'storm', name: 'heavy clouds', tint: ['#66747f', 0.5], power: 0.62, fill: 1.2, far: 0.85 },
  { id: 'dusk', name: 'long dusk', tint: ['#5a4f96', 0.46], power: 0.6, fill: 1.15, far: 0.92 },
  { id: 'crisp', name: 'bright, cold air', tint: ['#a8dcff', 0.22], power: 1.1, fill: 1.05, far: 1.2 },
];

/** What makes one world unlike the next: { mix: one biome for every land, kinds, sky, hills, steep, roads }. */
export function climateOf(rand, near) {
  const shuffle = (list) => { const l = [...list]; for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };
  // Five to eight kinds of land, and one of them rules
  const all = shuffle(BIOMES), some = all.slice(0, 5 + Math.floor(rand() * 4)), [main, second] = some, total = near.length, bag = [main, main, second];
  while (bag.length < total) bag.push(...shuffle(some)); bag.length = total;
  let mix = [], least = Infinity; // none next to another of its kind
  for (let tries = 0; tries < 60 && least; tries++) {
    const now = []; let rest = shuffle(bag), bad = 0;
    for (let i = 0; i < total; i++) { const taken = [...near[i]].map((k) => now[k]), fits = (b) => !taken.includes(b), at = rest.findIndex(fits), own = at < 0 ? some.find(fits) : rest[at]; if (!own) bad++; now.push(own ?? rest[0]); rest = rest.filter((_, k) => k !== Math.max(0, at)); }
    if (bad < least) { least = bad; mix = now; }
  }
  return { mix, kinds: some.filter((b) => mix.includes(b)), sky: SKIES[Math.floor(rand() * SKIES.length)], hills: 0.6 + rand() * 0.95, steep: 0.8 + rand() * 0.5, loose: 0.5 + rand() };
}
