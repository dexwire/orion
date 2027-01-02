// How a player finds a path: every choice opens three or four more, until a
// choice is a path. Groups only help people browse. Each of them is
// bought once, and has to be before anything behind it (hero.js).
import { PATHS, DISCIPLINES } from './traits.js';

const path = (id) => ({ id, path: PATHS.get(id) });
const disc = (key, hint, ...children) => {
  const d = DISCIPLINES.find((x) => x.key === key);
  return { id: key, name: d.name, hint, hue: d.hue, children };
};
const group = (id, name, hint, ...children) => ({ id, name, hint, children });

export const ROOT = group('start', 'Start here', '',
  group('body', 'Body', 'Be strong, quick or tough',
    disc('str', 'Lift, break and grab',
      group('muscle', 'Muscle', 'Lift, climb and grow', path('str.might'), path('str.climbing'), path('str.giant-blood')),
      path('str.fury'), path('str.grappling')),
    disc('dex', 'Move, sneak and dodge',
      group('moving', 'Moves', 'Dash, fly and charge', path('dex.mobility'), path('dex.wings'), path('dex.power-moves')),
      group('quick', 'Quickness', 'React, ride and hide', path('dex.reaction'), path('dex.riding'), path('dex.stealth')),
      group('hands', 'Clever Hands', 'Strike, steal, tie and swing', path('dex.precision'), path('dex.thieving'), path('dex.rope-work'), path('dex.webs'))),
    disc('con', 'Take hits and heal',
      group('tough', 'Toughness', 'Get hurt less', path('con.mitigation'), path('con.armor'), path('con.endurance')),
      path('con.regeneration'),
      group('inside', 'Under the Skin', 'Pain, blood and poison', path('con.pain'), path('con.blood'), path('con.venom')))),
  group('wits', 'Mind', 'Be clever, aware or charming',
    disc('int', 'Know, plan and solve',
      group('study', 'Study', 'Know things others don’t', path('int.arcana'), path('int.lore'), path('int.investigation')),
      path('int.tactics'),
      group('design', 'Design', 'Plans, buildings and spells', path('int.planning'), path('int.engineering'), path('int.spellshaping'))),
    disc('wis', 'Notice, track and care',
      group('wilds', 'The Wild', 'Senses, trails, beasts and herbs', path('wis.perception'), path('wis.survival'), path('wis.beast-bond'), path('wis.foraging')),
      path('wis.medicine'),
      group('inner', 'Inner Eye', 'People, luck and the past', path('wis.insight'), path('wis.omens'), path('wis.ancestors'))),
    disc('cha', 'Talk, perform and lead',
      group('words', 'Words', 'Charm, trick or entertain', path('cha.persuasion'), path('cha.deception'), path('cha.performance')),
      path('cha.conviction'),
      group('presence', 'Presence', 'Lead, scare or impress', path('cha.leadership'), path('cha.fear'), path('cha.fame')))),
  group('power', 'Power', 'Use magic, weapons or tools',
    disc('mag', 'Cast spells',
      group('elements', 'Elements', 'Fire, ice, sea and sky', path('mag.fire'), path('mag.ice'),
        group('waves', 'Waves', 'Storm, water and sound', path('mag.storm'), path('mag.water'), path('mag.sound'))),
      group('nature', 'Nature', 'Stone, plants and beasts', path('mag.stone'), path('mag.growth'), path('mag.shapeshifting')),
      group('mystic', 'Mystic', 'Spirits, light and minds', path('mag.mind'),
        group('beyond', 'Beyond', 'Spirits, space, time and weight', path('mag.summoning'), path('mag.teleporting'), path('mag.time'), path('mag.gravity')),
        group('heavens', 'Light and Dark', 'Sun, moon and shadow', path('mag.light'), path('mag.moon'), path('mag.shadow')))),
    disc('wpn', 'Fight with skill',
      group('close', 'Up Close', 'Blades, fists and shields', path('wpn.melee'), path('wpn.unarmed'), path('wpn.shields')),
      path('wpn.ranged'),
      group('unusual', 'Unusual Arms', 'Knives, spears and chairs', path('wpn.throwing'), path('wpn.polearms'), path('wpn.improvising'))),
    disc('cra', 'Make useful things',
      group('workshop', 'Workshop', 'Metal, runes and machines', path('cra.smithing'), path('cra.runes'), path('cra.gadgets')),
      path('cra.alchemy'),
      group('homely', 'Fine Arts', 'Cook, sew and paint', path('cra.cooking'), path('cra.tailoring'), path('cra.painting')))));

export const NODES = new Map();
(function index(node, parent, hue) {
  node.parent = parent;
  node.hue = node.hue ?? hue;
  if (node.path) Object.assign(node, { name: node.path.name, hint: node.path.about, hue: node.path.hue });
  NODES.set(node.id, node);
  // Every path under this node, used to show how much of it has been learned.
  node.paths = node.path ? [node.path] : node.children.flatMap((c) => { index(c, node, node.hue); return c.paths; });
})(ROOT, null, undefined);
Object.assign(NODES.get('body'), { hue: 20 });
Object.assign(NODES.get('wits'), { hue: 225 });
Object.assign(NODES.get('power'), { hue: 262 });

// The choices that lead to a node, starting below the root.
const trails = new Map();
export function trailTo(id) {
  if (trails.has(id)) return trails.get(id); const trail = []; trails.set(id, trail);
  for (let n = NODES.get(id); n?.parent; n = n.parent) trail.unshift(n.id);
  return trail;
}
/** Everything on the way to some abilities, each once. */
export function wayTo(ids) { const way = new Set(); for (const id of ids) for (const n of trailTo(id.slice(0, id.lastIndexOf('.')))) way.add(n); return [...way]; }
