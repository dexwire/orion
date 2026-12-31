// Names for worlds, towns, dungeons and people, from a seed.
const pick = (rand, list) => list[Math.floor(rand() * list.length)];
const FIRST = 'Amber Ash Briar Bramble Cinder Copper Dew Dusk Elder Ember Fern Frost Gale Glimmer Hazel Hollow Honey Iron Ivy Juniper Lantern Lark Maple Marrow Mist Moss Nettle Oak Otter Pebble Quill Raven Reed Rook Rowan Sable Sorrel Stone Thistle Thorn Timber Willow Wren'.split(' ');
const LAST = 'bridge brook burrow cairn cross dale fall fen field ford gate glade grove haven hearth hollow keep march mere mill moor perch point reach rest shade spire stead vale wake watch well wick wold'.split(' ');
const FACE = 'Bibble Corvo Dapple Elsin Fenn Gritta Hob Ilka Jory Kettle Lumo Mirrin Nettle Orlo Pim Quenna Rasp Sorrel Tansy Ulf Vesper Wick Xan Yarrow Zib Bramwell Dottle Figgis Grum Hesper Inkle Juna Knot Lister Moth Noll'.split(' ');
const DEEP = {
  icecave: [['Rimebound', 'Shivering', 'Blue', 'Glassfrost', 'Sleeping'], ['Hollow', 'Throat', 'Vault', 'Chancel']],
  magma: [['Molten', 'Cinder', 'Weeping', 'Roaring', 'Blackened'], ['Furnace', 'Maw', 'Crucible', 'Deep']],
  goldmine: [['Gilded', 'Forsaken', 'Bottomless', 'Greedy', 'Hundred-Lamp'], ['Diggings', 'Seam', 'Shaft', 'Delve']],
  grotto: [['Drowned', 'Lantern-Lily', 'Weeping', 'Murmuring', 'Green'], ['Grotto', 'Cistern', 'Pools', 'Sink']],
  shrooms: [['Whispering', 'Mouldering', 'Lamplit', 'Tangled', 'Soft'], ['Undergrove', 'Rot', 'Cellar', 'Roots']],
  crystal: [['Singing', 'Violet', 'Shattered', 'Thousandfold', 'Humming'], ['Geode', 'Prism', 'Gallery', 'Facets']],
  crypt: [['Forgotten', 'Nameless', 'Unquiet', "King's", 'Dustbound'], ['Crypt', 'Barrow', 'Ossuary', 'Halls']],
};
export const placeName = (rand) => pick(rand, FIRST) + pick(rand, LAST);
export const personName = (rand) => pick(rand, FACE);
/** The same, but nobody twice while there are names left. used: a Set. */
export const freshName = (rand, used) => { let i = Math.floor(rand() * FACE.length); for (let k = 0; k < FACE.length && used.has(FACE[i]); k++) i = (i + 1) % FACE.length; used.add(FACE[i]); return FACE[i]; };
export const dungeonName = (rand, kind) => `The ${pick(rand, DEEP[kind][0])} ${pick(rand, DEEP[kind][1])}`;
export const worldName = (rand) => `${pick(rand, FIRST)}${pick(rand, ['mark', 'lands', ' Reach', ' Isles', 'wild', ' March', 'deep', ' Vale'])}`;
