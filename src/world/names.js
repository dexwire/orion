// Names for worlds, towns, dungeons and people, from a seed.
import { KINDS } from './biomes.js';
const pick = (rand, list) => list[Math.floor(rand() * list.length)];
const FIRST = 'Amber Ash Briar Bramble Cinder Copper Dew Dusk Elder Ember Fern Frost Gale Glimmer Hazel Hollow Honey Iron Ivy Juniper Lantern Lark Maple Marrow Mist Moss Nettle Oak Otter Pebble Quill Raven Reed Rook Rowan Sable Sorrel Stone Thistle Thorn Timber Willow Wren'.split(' ');
const LAST = 'bridge brook burrow cairn cross dale fall fen field ford gate glade grove haven hearth hollow keep march mere mill moor perch point reach rest shade spire stead vale wake watch well wick wold'.split(' ');
const FACE = 'Abel Amity Anselm Aster Basil Betony Birch Blythe Bosco Bram Bryony Burdock Calla Caspian Cedric Cicely Conker Cosmo Damson Darrow Della Digby Drumlin Edda Eldon Elowen Esker Ezra Fable Fergus Flint Flora Garnet Gilly Goodwin Greta Gully Hamish Harrow Hemlock Hettie Hyssop Idony Ingram Jolyon Jonty Katla Kestrel Lavender Leopold Linnet Lovage Lupin Magda Mallow Marlow Medlar Milo Moxie Myrtle Nell Nimue Nutmeg Ogden Olwen Oswin Pascoe Pepper Petra Pippin Primrose Quince Ragna Rhubarb Rolf Roscoe Rue Saffron Sedge Selby Sigrid Skipper Sloe Sunniva Tamsin Teasel Thaddeus Tilda Tobias Toller Ulric Umbra Valerian Vika Walda Wendeline Wilf Winifred Wolfram Yann Ysolde Zelda Zinnia Bibble Corvo Dapple Elsin Fenn Gritta Hob Ilka Jory Kettle Lumo Mirrin Nettle Orlo Pim Quenna Rasp Sorrel Tansy Ulf Vesper Wick Xan Yarrow Zib Bramwell Dottle Figgis Grum Hesper Inkle Juna Knot Lister Moth Noll Oona Perrin Quillon Rudge Sable Tibb Umber Vetch Wren Yewla Zeph Alder Brindle Cobb Dilly Emmer Fitch Gorse Hollis Isolde Jasper Kindle Larkin Mottle Nib Osric Posy Ramsey Sprig Tuck Una Verity Wimble Bodkin Clover Dorrit Ferris Gant Hattie Iggy Jessamy Kip Lorn Merrow Anwen Bilberry Birdie Briony Campion Cinnabar Clary Cobnut Comfrey Corin Darnel Ebba Fennimore Figwort Gale Hazelnut Heron Hobb Lorrel Madder Maris Merrin Mossy Nim Oakley Odo Orla Pebble Quill Reed Rhona Russet Samphire Silvan Thistle Ursel Valda Wilmot Wisp Woodruff Yewan Zeb'.split(' ');
const DEEP = {
  icecave: [['Rimebound', 'Shivering', 'Blue', 'Glassfrost', 'Sleeping'], ['Hollow', 'Throat', 'Vault', 'Chancel']],
  magma: [['Molten', 'Cinder', 'Weeping', 'Roaring', 'Blackened'], ['Furnace', 'Maw', 'Crucible', 'Deep']],
  goldmine: [['Gilded', 'Forsaken', 'Bottomless', 'Greedy', 'Hundred-Lamp'], ['Diggings', 'Seam', 'Shaft', 'Delve']],
  grotto: [['Drowned', 'Lantern-Lily', 'Weeping', 'Murmuring', 'Green'], ['Grotto', 'Cistern', 'Pools', 'Sink']],
  shrooms: [['Whispering', 'Mouldering', 'Lamplit', 'Tangled', 'Soft'], ['Undergrove', 'Rot', 'Cellar', 'Roots']],
  crystal: [['Singing', 'Violet', 'Shattered', 'Thousandfold', 'Humming'], ['Geode', 'Prism', 'Gallery', 'Facets']],
  roots: [['Tangled', 'Snoring', 'Acorn', 'Deep-Rooted', 'Earthen'], ['Warren', 'Hollow', 'Burrows', 'Den']],
  crypt: [['Forgotten', 'Nameless', 'Unquiet', "King's", 'Dustbound'], ['Crypt', 'Barrow', 'Ossuary', 'Halls']],
};
/** What a wild place is called. */
export const regionName = (rand, biome) => `The ${pick(rand, FIRST)} ${pick(rand, KINDS[biome].wild)}`;
export const placeName = (rand) => pick(rand, FIRST) + pick(rand, LAST);
export const personName = (rand) => pick(rand, FACE);
/** The same, but nobody twice while there are names left. used: a Set. */
export const freshName = (rand, used) => { let i = Math.floor(rand() * FACE.length); for (let k = 0; k < FACE.length && used.has(FACE[i]); k++) i = (i + 1) % FACE.length; used.add(FACE[i]); return FACE[i]; };
export const dungeonName = (rand, kind) => `The ${pick(rand, DEEP[kind][0])} ${pick(rand, DEEP[kind][1])}`;
export const worldName = (rand) => `${pick(rand, FIRST)}${pick(rand, ['mark', 'lands', ' Reach', ' Isles', 'wild', ' March', 'deep', ' Vale'])}`;
