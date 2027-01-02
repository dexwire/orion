// Kinds of attack, and which foes they work on. Every blow is of one kind. Every foe has some that hurt it more, and some that hurt it less.

/** id: [name, icon, how it is said about an attack] */
export const HITS = {
  blade: ['Blades', 'wpn.melee', 'a blade'], blunt: ['Blunt force', 'str.might', 'blunt force'], shot: ['Arrows and stones', 'wpn.ranged', 'a shot'], fire: ['Fire', 'mag.fire', 'fire'], ice: ['Ice and water', 'mag.ice', 'ice and water'],
  storm: ['Lightning and sound', 'mag.storm', 'lightning and sound'], shadow: ['Shadow and mind', 'mag.shadow', 'shadow and mind'], light: ['Light and gold', 'mag.light', 'light and gold'], nature: ['Poison and growth', 'mag.growth', 'poison and growth'],
};
const OF = { steel: 'blade', force: 'blunt', stone: 'blunt', rage: 'blunt', fire: 'fire', ice: 'ice', water: 'ice', storm: 'storm', sound: 'storm', shadow: 'shadow', mind: 'shadow', time: 'shadow', light: 'light', moon: 'light', gold: 'light', life: 'nature', poison: 'nature', blood: 'nature', web: 'nature', gravity: 'blunt' };
/** What kind an attack is, by its element and by how it is made: melee, ranged, spell or pet. */
export const hitOf = (el, sort) => { const kind = OF[el] ?? 'blunt'; return sort === 'ranged' && (kind === 'blade' || kind === 'blunt') ? 'shot' : kind; };
/** The same for blows with a weapon, by its number in arms.js. A staff strikes with the magic of its owner. */
export const hitWith = (weapon, el) => ['blade', 'blunt', 'shot', null, 'blunt', 'blunt', 'shot', 'blade', 'blunt', 'shot', 'shot', 'blunt', 'blunt', 'blade'][weapon] ?? hitOf(el, 'spell');

// What foes are made of: [weak against, strong against]
const STUFF = {
  folk: ['shadow nature', 'light'], archer: ['blade nature', 'shot'], big: ['shadow nature', 'blunt'], mage: ['blade shot', 'shadow'],
  fur: ['fire nature', 'ice'], icefur: ['fire blunt', 'ice'], quick: ['shot light', 'blunt'], feather: ['storm shot', 'shadow'], scale: ['ice nature', 'fire blade'], croc: ['ice shadow', 'blade nature'], shell: ['blunt storm', 'blade shot'], frog: ['storm blade', 'ice nature'],
  slime: ['ice light', 'blade blunt'], cap: ['fire blade', 'nature shadow'], plant: ['fire blade', 'storm ice'], straw: ['fire blade', 'shot blunt'], flower: ['ice shadow', 'nature light'],
  bone: ['blunt light', 'shot storm'], dead: ['light fire', 'shadow nature'], wraps: ['fire light', 'shot storm'], spirit: ['shadow light', 'blade blunt'], flame: ['ice shot', 'fire'],
  sun: ['ice shadow', 'fire light'], metal: ['storm blunt', 'blade fire'], stone: ['blunt nature', 'blade fire shot'], crystal: ['blunt storm', 'light shadow'], gold: ['storm shadow', 'light blade'], ice: ['fire blunt', 'ice shot'], ember: ['ice shadow', 'fire light'],
};
const MADE = {
  raider: 'folk', slinger: 'archer', brute: 'big', hexer: 'mage', wolfkin: 'fur', bearkin: 'fur', ratling: 'quick', croaker: 'frog', sporeling: 'cap', sandscale: 'scale', frosthorn: 'icefur', cinderling: 'flame', restless: 'dead', mourner: 'feather', gloomhoot: 'feather',
  strawman: 'straw', antlered: 'quick', thornbark: 'plant', snapjaw: 'croc', ooze: 'slime', shellback: 'shell', icefur: 'icefur', snowhunter: 'icefur', wrapped: 'wraps', djinn: 'spirit', rustguard: 'metal', digger: 'folk', perched: 'stone', ashscale: 'flame', boneguard: 'bone',
  hareblade: 'quick', petalwitch: 'flower', leafblade: 'quick', tusker: 'big', stalker: 'fur', mossback: 'plant', capbrute: 'cap', shardguard: 'crystal', nightfang: 'dead', gravecaller: 'dead', meddler: 'quick', rocky: 'stone', rockgiant: 'stone',
  oldpetal: 'flower', oldreaper: 'straw', oldivory: 'big', oldcap: 'cap', oldbarrow: 'bone', oldhorn: 'icefur', olddune: 'scale', oldember: 'ember', oldstraw: 'straw', oldbark: 'plant', oldjaw: 'croc',
  shroomlair: 'cap', rotlair: 'plant', denlair: 'fur', grottolair: 'frog', drownedlair: 'croc', icelair: 'ice', rimelair: 'ice', crystallair: 'crystal', oraclelair: 'spirit', goldlair: 'gold', foremanlair: 'metal', firelair: 'ember', drakelair: 'ember', cryptlair: 'bone', ravenlair: 'feather', tomblair: 'wraps', jackallair: 'gold', worldend: 'sun',
};
const split = (s) => s.split(' ');
/** { weak, strong }: the kinds of attack that hurt a foe more, and those that hurt it less. */
export const mettle = (id) => { const [weak, strong] = STUFF[MADE[id] ?? 'folk']; return { weak: split(weak), strong: split(strong) }; };
export const MORE = 1.5, LESS = 0.6;
/** How much more or less an attack does. */
export const biteOf = (id, hit) => { const { weak, strong } = mettle(id); return weak.includes(hit) ? MORE : strong.includes(hit) ? LESS : 1; };
const CLOSE = /^(str\.|dive$|dex\.riding|wpn\.(melee|unarmed|polearms|shields|improvising))/, THROWN = /^wpn\.(ranged|throwing)/;
/** Whether an ability counts as a spell, as a blow or as a shot. */
export const sortOf = (m) => (m.mp ? 'spell' : CLOSE.test(m.id) ? 'melee' : THROWN.test(m.id) ? 'ranged' : 'spell');
