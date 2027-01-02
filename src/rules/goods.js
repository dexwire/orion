// What gold buys: looks, which change nothing else, and things that are used up. Whatever lasts and makes a hero stronger is learned in the tree instead. The server takes its prices from here.

/** The first one is free: everyone starts in it. */
export const OUTFITS = [
  { id: 'sack', name: 'Old shorts', price: 0, text: 'More patch than cloth, held up by a bit of rope.' },
  { id: 'tunic', name: 'Tunic', price: 60, text: 'Plain, clean and comfortable.' },
  { id: 'vest', name: 'Open vest', price: 80, text: 'For those who do not feel the cold.' },
  { id: 'straps', name: 'Furs and kilt', price: 100, text: 'Worn in the far north, mostly to look good there.' },
  { id: 'coat', name: 'Long coat', price: 160, text: 'Brass buttons, deep pockets.' },
  { id: 'robe', name: 'Robe', price: 190, text: 'Swishes when you turn round.' },
  { id: 'plate', name: 'Breastplate', price: 280, text: 'Shining steel. It keeps nothing off, but nobody has to know.' },
  { id: 'royal', name: 'Royal robe', price: 600, text: 'Gold thread and white fur.' },
];
export const UNDYED = '#8a6a48';
/** Colours for clothes. The first one is how cloth comes. */
export const DYES = [[UNDYED, 'Undyed'], ['#d8c8a4', 'Cream'], ['#6a4630', 'Oak'], ['#8a8f98', 'Ash'], ['#8aa83c', 'Moss'], ['#3f8a4a', 'Forest'], ['#e07a2c', 'Pumpkin'], ['#c8402c', 'Poppy'], ['#3f7fc4', 'Sky'], ['#2f8a8a', 'Teal'], ['#4a55b0', 'Dusk'], ['#b84a8a', 'Berry'], ['#e88aa8', 'Blossom'], ['#e8b83c', 'Sun'], ['#7a4ab0', 'Royal purple'], ['#f0ece4', 'Snow'], ['#33313a', 'Midnight']].map(([color, name], i) => ({ id: `dye-${color.slice(1)}`, color, name: i ? `${name} dye` : name, price: !i ? 0 : i < 5 ? 25 : i < 13 ? 40 : 75 }));
/** Hats, faces and things for the neck: [slot, name, price]. And true for what nobody sells: it has to be won. */
export const TRINKETS = Object.entries({
  party: ['hat', 'Party hat', 40], flowers: ['hat', 'Flower crown', 50], bunny: ['hat', 'Bunny ears', 60], chef: ['hat', 'Chef hat', 70], cowboy: ['hat', 'Wide hat', 80], santa: ['hat', 'Winter hat', 90], pumpkin: ['hat', 'Pumpkin', 100], froghood: ['hat', 'Frog hood', 110], tophat: ['hat', 'Top hat', 120], miner: ['hat', 'Miner helm', 130], pirate: ['hat', 'Pirate hat', 140], viking: ['hat', 'Horned helm', 160], wizard: ['hat', 'Wizard hat', 180], crown: ['hat', 'Crown', 400], halo: ['hat', 'Crown of the sun', 2000, true],
  glasses: ['face', 'Glasses', 40], patch: ['face', 'Eye patch', 50], monocle: ['face', 'Monocle', 60], shades: ['face', 'Shades', 70], snorkel: ['face', 'Snorkel', 80], heartglasses: ['face', 'Heart glasses', 90], goggles: ['face', 'Goggles', 100], starglasses: ['face', 'Star glasses', 110],
  bow: ['neck', 'Bow', 30], bell: ['neck', 'Bell', 40], tie: ['neck', 'Tie', 50], scarf: ['neck', 'Scarf', 60], lei: ['neck', 'Flower garland', 80], pearls: ['neck', 'Pearls', 100], medal: ['neck', 'Medal', 120], chain: ['neck', 'Gold chain', 150],
}).map(([id, [slot, name, price, prize]]) => ({ id, slot, name, price, ...(prize && { prize }) }));
export const LOOKS = new Map([...OUTFITS.map((o) => ({ ...o, slot: 'outfit' })), ...DYES.map((d) => ({ ...d, slot: 'cloth' })), ...TRINKETS].map((g) => [g.id, g]));
/** What a look holds for something that is worn. */
export const wornAs = (g) => g.color ?? g.id;

/** Things that are used up. move: what happens then, in the words of moves.js. drink: what it gives back, as a number and a share of all you can have. */
export const ITEMS = [
  { id: 'heal', name: 'Healing potion', price: 12, color: '#ff5c6a', icon: 'k.heal', often: 8, drink: { hp: [45, 0.1] }, text: 'Gives back 45 health and a tenth of all you can have.' },
  { id: 'great', name: 'Great healing potion', price: 32, color: '#ff2e7a', icon: 'con.regeneration', often: 3, drink: { hp: [90, 0.35] }, text: 'Gives back 90 health and a third of all you can have.' },
  { id: 'mana', name: 'Mana draught', price: 15, color: '#5c9aff', icon: 'mag.water', often: 4, drink: { mp: [40, 0.35] }, text: 'Gives back 40 mana and a third of all you can have.' },
  { id: 'might', name: 'Potion of might', price: 30, color: '#ff8a3c', icon: 'str.might', often: 2, move: { do: 'buff', time: 30, el: 'rage', self: { might: 0.4 } }, text: 'You do 40% more damage for 30 seconds.' },
  { id: 'swift', name: 'Potion of swiftness', price: 22, color: '#8affd0', icon: 'dex.mobility', often: 2, move: { do: 'buff', time: 40, el: 'storm', self: { speed: 0.35, breath: 0.5 } }, text: 'You run 35% faster for 40 seconds.' },
  { id: 'stone', name: 'Potion of stoneskin', price: 30, color: '#c8a06a', icon: 'con.mitigation', often: 2, move: { do: 'buff', time: 30, el: 'stone', self: { guard: 0.3 } }, text: 'You take 30% less damage for 30 seconds.' },
  { id: 'fire', name: 'Fire bomb', price: 20, color: '#ff6a2a', icon: 'mag.fire', often: 3, move: { do: 'bolt', dmg: 48, r: 3.6, far: 16, lob: true, el: 'fire', look: 'flask', fx: { burn: 3 } }, text: 'Throw it. It bursts for 48 damage and sets foes alight.' },
  { id: 'frost', name: 'Frost bomb', price: 20, color: '#7ad8ff', icon: 'mag.ice', often: 3, move: { do: 'bolt', dmg: 18, r: 4.5, far: 16, lob: true, el: 'ice', look: 'flask', fx: { root: 3, slow: 6 } }, text: 'Throw it. It freezes foes to the spot for 3 seconds.' },
  { id: 'smoke', name: 'Smoke bomb', price: 24, color: '#a8a0c0', icon: 'dex.stealth', often: 1, move: { do: 'buff', time: 6, el: 'shadow', hide: true, self: { speed: 0.2 } }, text: 'Foes lose sight of you for 6 seconds.' },
  { id: 'scroll', name: 'Way home scroll', price: 15, color: '#ffe08a', icon: 'mag.teleporting', often: 2, move: { do: 'home', el: 'light' }, text: 'Takes you back to town.' },
  { id: 'feather', name: 'Phoenix feather', price: 120, color: '#ffc23c', icon: 'o.feather', often: 1, wakes: true, text: 'When you are knocked out, it burns up and you stand again at once.' },
];
export const itemById = (id) => ITEMS.find((i) => i.id === id);
export const STACK = 9;
/** What a foe or a chest leaves behind, for a number from 0 to 1. */
export function findOf(r) { let n = r * ITEMS.reduce((m, i) => m + i.often, 0); for (const i of ITEMS) if ((n -= i.often) < 0) return i.id; return 'heal'; }
/** Puts things in the bag. What does not fit is worth a little gold. */
export function give(hero, id, n = 1) { const has = hero.items[id] ?? 0, fits = Math.min(n, STACK - has); hero.items[id] = has + fits; hero.gold += Math.round((n - fits) * itemById(id).price * 0.3); return fits; }
