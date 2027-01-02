// Which home belongs to which creature, and how much room it takes. The models are in art/homes.js, and the older ones in art/dwellings.js, goldmine.js, owlery.js and masonry.js.

/** kin: [half its width, height of the eaves, height of the top, and the name of the model where it is an older one, with its size] */
const DATA = {
  human: [2.6, 2.6, 5.2, 'cottage'], goblin: [2.6, 2.5, 5.2, 'house'], kobold: [1.7, 1.45, 2.35, 'burrow', 1.3], gnome: [1.25, 2.5, 3.4, 'gnomehut', 1.3], dwarf: [1.45, 1.7, 3.3, 'delvehut', 1.4], owl: [1.75, 3.3, 4.55, 'roost', 1.1],
  gremlin: [2.1, 2.5, 4.4], elf: [1.55, 2.9, 5], orc: [2.3, 1, 4.2], troll: [2.6, 3.1, 3.7], mushroom: [1.6, 3, 4.3], cat: [1.9, 2.6, 4.7], wolf: [2.3, 2, 3.2], fox: [2.5, 1.2, 2.6], rabbit: [2.2, 1.6, 2.8], bear: [2.5, 2.6, 4.2], mouse: [1.9, 2, 2.9], bull: [2.5, 2.9, 3.5], goat: [2.35, 1.9, 3.3], lizard: [2.3, 2.1, 3.4],
  dragonkin: [2.2, 2.8, 4.4], frog: [1.9, 2.7, 3.6], raven: [1.8, 2.3, 4.2], elephant: [2.6, 2.2, 4.8], treefolk: [1.9, 3.2, 4.9], skeleton: [2.3, 2.4, 3.3], mummy: [2.3, 2.7, 4.2], scarecrow: [2.1, 2.7, 4.5], slime: [2.3, 1.7, 3.8], genie: [2.2, 2.2, 3.9], croc: [2.5, 1.5, 2.5], tortle: [2.7, 1.5, 3.5], gargoyle: [2.2, 3.1, 4.3], deer: [2.2, 1.7, 3.1], warforged: [2.1, 2.6, 3.5], golem: [2.4, 2.6, 3.4],
};
export const KIN = Object.keys(DATA);
/** { kind: the prop, scale, r, roof: [eaves, top] } for the home of a creature. */
export function homeOf(kin) { const [r, low, high, old, scale = 1] = DATA[kin] ?? DATA.goblin; return { kind: old ?? `home.${DATA[kin] ? kin : 'goblin'}`, scale, r, roof: [low, high] }; }
