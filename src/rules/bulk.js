// What makes a body bigger and harder to bring down: [health, how much bigger in percent], for those abilities of the tree where it makes sense. Mostly Strength. Constitution still gives by far the most, see COUNTS and derive in hero.js.
// It counts for as long as one knows the ability, also for those that go on a button.
const DATA = {
  'str.might': { 'heavy-lifter': [4, 3], 'boulder-toss': [4, 2], 'door-crusher': [4, 2], earthshaker: [5, 3], unstoppable: [6, 2], 'bull-rush': [4, 2], 'tree-swing': [5, 3], 'mountain-lift': [8, 4], 'wall-breaker': [5, 2], 'heave-ho': [5, 2], unmatched: [12, 6] },
  'str.fury': { rage: [4, 1], 'terrifying-roar': [3, 2], 'last-one-standing': [6, 1], 'challenge-the-biggest': [5, 2], 'too-angry-to-die': [0, 2], 'living-storm': [8, 3] },
  'str.grappling': { 'iron-grip': [4, 1], takedown: [3, 1], 'human-missile': [3, 2], 'giant-wrestler': [5, 4], 'hurl-aside': [3, 1], 'crushing-weight': [6, 4], 'titan-s-embrace': [10, 5] },
  'str.climbing': { 'cliff-hanger': [0, 1], 'lungs-of-iron': [0, 1], 'bring-down-the-beast': [4, 2], 'top-of-the-world': [6, 2] },
  'str.giant-blood': { 'big-boned': [4, 5], loom: [4, 3], grow: [5, 4], towering: [8, 6], 'giant-s-reach': [3, 4], pluck: [3, 1], 'heavy-steps': [6, 5], 'stomp-flat': [5, 4], 'hard-to-hurt': [8, 3], backhand: [3, 2], 'shoulder-ride': [6, 4], 'voice-like-thunder': [3, 2], 'old-giant-tongue': [0, 3], 'walk-among-giants': [15, 10] },
  'dex.power-moves': { 'stand-firm': [0, 2] }, 'con.endurance': { tough: [0, 3], 'mountain-heart': [0, 5] }, 'con.mitigation': { hardened: [0, 2], 'human-wall': [4, 3], immovable: [8, 4] }, 'con.armor': { 'walking-fortress': [4, 3] }, 'con.pain': { scarred: [0, 1] },
  'wpn.unarmed': { 'iron-palm': [3, 1] }, 'wpn.melee': { 'giant-swing': [3, 1] }, 'cra.smithing': { repair: [3, 1], 'big-project': [4, 1] }, 'cra.cooking': { 'hearty-feast': [5, 3], 'second-helping': [5, 3] }, 'cra.alchemy': { 'giant-s-brew': [5, 3] }, 'int.engineering': { 'lever-and-pulley': [4, 1] },
  'mag.stone': { 'stone-skin': [5, 2], rooted: [6, 3] }, 'mag.shapeshifting': { 'beast-form': [4, 2], 'thick-hide': [3, 3], 'monster-form': [8, 5] },
};
export const BULK = new Map(Object.entries(DATA).flatMap(([path, list]) => Object.entries(list).map(([name, [hp, bulk]]) => [`${path}.${name}`, { ...(hp && { hp }), bulk: bulk / 100 }])));
