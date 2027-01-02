// What grows and lies around, for those who would rather gather than fight. Everyone finds their own: what one hero picks is still there for the next.

/** id: [name, what it is called in numbers, tier, sort, prop, its look, size, colour, icon]. tier: how rare it is, 1 to 3. sort: food, herb, ore or fibre. prop: what it looks like, from art/props.js. */
const DATA = {
  sunpetal: ['Sunpetal', 'sunpetals', 1, 'herb', 'bush', undefined, 0.62, '#ffd24a', 'mag.growth'], apple: ['Windfall apple', 'windfall apples', 1, 'food', 'mushroom', undefined, 0.7, '#ff6a5a', 'cra.cooking'],
  mooncap: ['Mooncap', 'mooncaps', 1, 'food', 'mushroom', undefined, 1.1, '#e8d8ff', 'r.Mushroomfolk'], resin: ['Amber resin', 'pieces of amber resin', 2, 'herb', 'stump', undefined, 0.6, '#ffb03c', 'r.Treefolk'],
  bogreed: ['Bog reed', 'bog reeds', 1, 'fibre', 'reeds', undefined, 0.9, '#b8c870', 'cra.tailoring'], marshlily: ['Marsh lily', 'marsh lilies', 2, 'herb', 'glowlily', undefined, 1, '#ff9ad0', 'mag.growth'],
  frostberry: ['Frostberry', 'frostberries', 1, 'food', 'bush', undefined, 0.6, '#8ad8ff', 'mag.ice'], snowiron: ['Snow iron', 'lumps of snow iron', 2, 'ore', 'boulder', 'snow', 0.5, '#c8e8ff', 'cra.smithing'],
  cactusfig: ['Cactus fig', 'cactus figs', 1, 'food', 'cactus', undefined, 0.5, '#ff7aa0', 'cra.cooking'], sunglass: ['Sun glass', 'pieces of sun glass', 2, 'ore', 'boulder', 'desert', 0.45, '#ffe08a', 'mag.light'],
  copper: ['Red copper', 'lumps of red copper', 1, 'ore', 'boulder', 'canyon', 0.5, '#ff9a5c', 'cra.smithing'], turquoise: ['Turquoise', 'turquoises', 2, 'ore', 'boulder', 'canyon', 0.45, '#5cf0d8', 'mag.stone'],
  cinderroot: ['Cinder root', 'cinder roots', 1, 'herb', 'drybush', undefined, 0.8, '#ff6a2a', 'mag.fire'], obsidian: ['Obsidian', 'pieces of obsidian', 2, 'ore', 'boulder', 'volcano', 0.5, '#a08ad8', 'mag.stone'],
  rosepetal: ['Blush petal', 'blush petals', 1, 'fibre', 'bush', 'blossom', 0.6, '#ffb0d0', 'mag.growth'], silkpod: ['Silk pod', 'silk pods', 2, 'fibre', 'bush', 'blossom', 0.66, '#ffffff', 'cra.tailoring'],
  chestnut: ['Chestnut', 'chestnuts', 1, 'food', 'log', undefined, 0.35, '#c87a3c', 'cra.cooking'], goldleaf: ['Gold leaf', 'gold leaves', 2, 'fibre', 'bush', 'autumn', 0.62, '#ffc23c', 'cra.painting'],
  moonfruit: ['Moonfruit', 'moonfruits', 1, 'food', 'bush', 'jungle', 0.62, '#c0ff8a', 'cra.cooking'], vinesilk: ['Vine silk', 'skeins of vine silk', 2, 'fibre', 'bush', 'jungle', 0.6, '#8affb0', 'cra.tailoring'],
  glowcap: ['Glowcap', 'glowcaps', 1, 'food', 'glowshroom', undefined, 0.9, '#7af0ff', 'r.Mushroomfolk'], sporedust: ['Spore dust', 'pinches of spore dust', 2, 'herb', 'glowshroom', undefined, 1.3, '#c89aff', 'cra.alchemy'],
  prism: ['Prism shard', 'prism shards', 1, 'ore', 'crystals', undefined, 0.35, '#c0a0ff', 'mag.sound'], voidglass: ['Void glass', 'pieces of void glass', 2, 'ore', 'crystals', undefined, 0.5, '#8a5cff', 'mag.shadow'],
  gravebloom: ['Gravebloom', 'gravebloom flowers', 1, 'herb', 'drybush', undefined, 0.7, '#b0ffd8', 'mag.moon'], oldcoin: ['Old coin', 'old coins', 2, 'ore', 'bones', undefined, 0.5, '#ffd88a', 'cha.fame'],
  goldgrass: ['Golden grass', 'sheaves of golden grass', 1, 'fibre', 'drybush', undefined, 0.9, '#f0d060', 'cra.tailoring'], ivorynut: ['Ivory nut', 'ivory nuts', 2, 'food', 'cactus', undefined, 0.4, '#fff0d0', 'cra.cooking'],
  // Only below ground
  amberroot: ['Amber root', 'amber roots', 3, 'herb', 'stump', undefined, 0.5, '#ffb45a', 'mag.growth'],
  frozentear: ['Frozen tear', 'frozen tears', 3, 'ore', 'icespikes', undefined, 0.4, '#d8f4ff', 'mag.ice'], fireopal: ['Fire opal', 'fire opals', 3, 'ore', 'boulder', 'volcano', 0.45, '#ff8a3c', 'mag.fire'], nugget: ['Gold nugget', 'gold nuggets', 3, 'ore', 'boulder', 'canyon', 0.4, '#ffd23c', 'cra.smithing'],
  pearl: ['Cave pearl', 'cave pearls', 3, 'ore', 'glowlily', undefined, 1.1, '#f0ffff', 'mag.water'], giantspore: ['Giant spore', 'giant spores', 3, 'food', 'glowshroom', undefined, 1.2, '#9affc0', 'cra.alchemy'], singingstone: ['Singing stone', 'singing stones', 3, 'ore', 'crystals', undefined, 0.45, '#ff9aff', 'mag.sound'], gravegold: ['Grave silver', 'pieces of grave silver', 3, 'ore', 'bones', undefined, 0.6, '#c8d8f0', 'cra.runes'],
};
export const FINDS = Object.fromEntries(Object.entries(DATA).map(([id, [name, many, tier, sort, prop, look, scale, color, icon]]) => [id, { id, name, many, tier, sort, prop, look, scale, color, icon, price: [0, 3, 6, 12][tier] }]));
export const findById = (id) => (Object.hasOwn(FINDS, id) ? FINDS[id] : undefined);
/** What there is in every kind of land, the common one first, and in every kind of dungeon. */
export const GROWS = {
  meadow: ['sunpetal', 'apple'], forest: ['mooncap', 'resin'], swamp: ['bogreed', 'marshlily'], snow: ['frostberry', 'snowiron'], desert: ['cactusfig', 'sunglass'], canyon: ['copper', 'turquoise'], volcano: ['cinderroot', 'obsidian'], blossom: ['rosepetal', 'silkpod'], autumn: ['chestnut', 'goldleaf'], jungle: ['moonfruit', 'vinesilk'], savanna: ['goldgrass', 'ivorynut'], gloom: ['gravebloom', 'oldcoin'],
  icecave: ['frozentear'], magma: ['fireopal'], goldmine: ['nugget'], grotto: ['pearl'], shrooms: ['giantspore', 'glowcap', 'sporedust'], crystal: ['singingstone', 'prism', 'voidglass'], roots: ['amberroot', 'glowcap', 'mooncap'], crypt: ['gravegold'],
};
/** How many points gathering one gives. Every POINTS of them are worth one XP. */
export const POINTS = 3;
/** Minutes until something grows back, and until somebody has something worth stealing again. Found things are back in half the time for who knows how (soon). */
export const AGAIN = { find: 8, loot: 20, pocket: 10 };
/** What has been stolen from people, and where it is now: in camps, and in the side rooms of dungeons. */
export const LOOT = ['the miller’s purse', 'a borrowed lute', 'the baker’s secret recipe', 'a silver cup', 'the plans of the bridge', 'a box of love letters', 'the elder’s ring', 'a map with marks on it', 'the good cheese', 'a music box', 'the town seal', 'somebody’s wooden leg', 'a jar of old coins', 'the brass bell', 'a painted portrait', 'the captain’s spyglass', 'a wedding dress', 'the last bottle of plum wine'];
/** How many of something a job asks for, and how many one can carry. */
export const NEED = [0, 8, 6, 4], CARRY = 99;
/** Whether something that was taken is there again. picked: what a hero took in this world and when, in minutes. */
export const isBack = (picked, id, now, soon) => !(picked?.[id] > now / 60e3 - (/l\d+$/.test(id) ? AGAIN.loot : soon ? AGAIN.find / 2 : AGAIN.find));
