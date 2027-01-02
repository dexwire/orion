// Trials: for every path of the skill tree, one thing to do that suits those who walk it. The masters give them out, one master for each part of the tree.
import { PATHS } from './traits.js';

/**
 * path: [deed, how many, title, what to do]. A deed is something that the game counts while one plays, see deed() in play/game.js.
 * by: foes brought down with that path. use: its abilities, used near foes. Every other deed is the same for everyone.
 */
const DATA = {
  'str.might': ['by', 6, 'Heavy lifting', 'Bring down {n} foes with a hammer, or with anything else from Might.'],
  'str.fury': ['by', 6, 'See red', 'Bring down {n} foes with the abilities of Fury.'],
  'str.grappling': ['by', 6, 'Hands on', 'Bring down {n} foes with the abilities of Grappling.'],
  'str.climbing': ['climb', 120, 'Because it is there', 'Climb {n} metres in all. Any hill will do.'],
  'str.giant-blood': ['bigfoe', 2, 'Somebody your own size', 'Bring down {n} of the big ones. Giants and lords both count.'],
  'dex.reaction': ['evade', 8, 'Too slow', 'Dash while a foe near you is winding up, {n} times.'],
  'dex.stealth': ['unseen', 6, 'Nobody there', 'Strike {n} foes that have not seen you. Sneaking helps.'],
  'dex.precision': ['crit', 12, 'The right place', 'Land {n} hits that count double.'],
  'dex.mobility': ['run', 1200, 'Legs of wind', 'Run {n} metres. Nobody says where to.'],
  'dex.wings': ['fly', 400, 'Above it all', 'Glide or fly {n} metres.'],
  'dex.power-moves': ['full', 8, 'Wind up, let go', 'Strike with {n} fully charged attacks.'],
  'dex.riding': ['ride', 700, 'Long in the saddle', 'Ride {n} metres.'],
  'dex.webs': ['use', 10, 'Said the spider', 'Use abilities of Webs {n} times with foes near you.'],
  'dex.rope-work': ['use', 10, 'Show them the ropes', 'Use abilities of Rope Work {n} times with foes near you.'],
  'dex.thieving': ['pocket', 4, 'Light fingers', 'Sneak up on {n} foes and pick their pockets.'],
  'con.mitigation': ['hurt', 250, 'Take it standing', 'Take {n} damage in all, and get up every time.'],
  'con.regeneration': ['heal', 250, 'Good as new', 'Get back {n} health.'],
  'con.armor': ['hits', 20, 'Let them knock', 'Be hit {n} times.'],
  'con.endurance': ['kill', 15, 'The long day', 'Bring down {n} foes, in any way you like.'],
  'con.pain': ['lowkill', 4, 'It only hurts', 'Bring down {n} foes while you have less than half of your health.'],
  'con.blood': ['use', 10, 'Red ink', 'Use abilities of Blood {n} times with foes near you.'],
  'con.venom': ['poisonkill', 5, 'Slow and sure', 'Bring down {n} foes that are poisoned.'],
  'int.arcana': ['mana', 250, 'Practice', 'Spend {n} mana.'],
  'int.lore': ['kinds', 6, 'Field notes', 'Bring down {n} different kinds of foes.'],
  'int.tactics': ['heldkill', 6, 'Set up, knock down', 'Bring down {n} foes that are stunned, slowed or held.'],
  'int.investigation': ['place', 5, 'Ask the road', 'Visit {n} places that have a name.'],
  'int.planning': ['use', 8, 'According to plan', 'Use abilities of Planning {n} times with foes near you.'],
  'int.engineering': ['use', 10, 'Field test', 'Use abilities of Engineering {n} times with foes near you.'],
  'int.spellshaping': ['spellkill', 8, 'Shape and strike', 'Bring down {n} foes with spells.'],
  'wis.perception': ['find', 12, 'Eyes open', 'Gather {n} things that others walk past.'],
  'wis.foraging': ['find', 20, 'A full basket', 'Gather {n} things, whatever they are.'],
  'wis.survival': ['food', 12, 'Live off the land', 'Gather {n} things to eat.'],
  'wis.beast-bond': ['petkill', 5, 'Good animal', 'Let your helpers bring down {n} foes.'],
  'wis.medicine': ['herb', 10, 'The right leaf', 'Gather {n} herbs.'],
  'wis.insight': ['talk', 8, 'Listen', 'Talk to {n} different people.'],
  'wis.omens': ['use', 8, 'I saw this coming', 'Use abilities of Omens {n} times with foes near you.'],
  'wis.ancestors': ['use', 8, 'Ask the elders', 'Use abilities of Ancestors {n} times with foes near you.'],
  'cha.persuasion': ['talk', 10, 'A word with you', 'Talk to {n} different people.'],
  'cha.deception': ['unseen', 5, 'Not who you think', 'Strike {n} foes that do not know you are one.'],
  'cha.performance': ['use', 10, 'Take the stage', 'Use abilities of Performance {n} times with foes near you. Every show needs a crowd.'],
  'cha.conviction': ['by', 5, 'Keep your word', 'Bring down {n} foes with the abilities of Conviction.'],
  'cha.leadership': ['use', 8, 'Lead from the front', 'Use abilities of Leadership {n} times with foes near you.'],
  'cha.fear': ['use', 10, 'Boo', 'Use abilities of Fear {n} times with foes near you.'],
  'cha.fame': ['bigfoe', 2, 'Make a name', 'Bring down {n} foes that people tell stories about. Giants and lords both count.'],
  'mag.fire': ['by', 8, 'Trial of fire', 'Bring down {n} foes with the magic of Fire.'],
  'mag.ice': ['by', 8, 'Trial of ice', 'Bring down {n} foes with the magic of Ice.'],
  'mag.storm': ['by', 8, 'Trial of storms', 'Bring down {n} foes with the magic of Storms.'],
  'mag.stone': ['by', 8, 'Trial of stone', 'Bring down {n} foes with the magic of Stone.'],
  'mag.growth': ['by', 8, 'Trial of growth', 'Bring down {n} foes with the magic of Growth.'],
  'mag.moon': ['use', 10, 'Trial of the moon', 'Use the magic of the Moon {n} times with foes near you.'],
  'mag.light': ['by', 8, 'Trial of light', 'Bring down {n} foes with the magic of Light.'],
  'mag.shadow': ['by', 8, 'Trial of shadow', 'Bring down {n} foes with the magic of Shadow.'],
  'mag.summoning': ['petkill', 6, 'Trial of summoning', 'Let those you called bring down {n} foes.'],
  'mag.shapeshifting': ['formkill', 5, 'Trial of shapes', 'Bring down {n} foes while you are something else.'],
  'mag.mind': ['use', 10, 'Trial of the mind', 'Use the magic of the Mind {n} times with foes near you.'],
  'mag.water': ['by', 8, 'Trial of water', 'Bring down {n} foes with the magic of Water.'],
  'mag.sound': ['by', 8, 'Trial of sound', 'Bring down {n} foes with the magic of Sound.'],
  'mag.teleporting': ['use', 10, 'Trial of distance', 'Use the magic of Teleporting {n} times with foes near you.'],
  'mag.gravity': ['by', 8, 'Trial of weight', 'Bring down {n} foes with the magic of Gravity.'],
  'mag.time': ['use', 8, 'Trial of time', 'Use the magic of Time {n} times with foes near you.'],
  'wpn.melee': ['by', 8, 'Sword work', 'Bring down {n} foes with a sword, or with the abilities of Melee.'],
  'wpn.ranged': ['by', 8, 'From over there', 'Bring down {n} foes with a slingshot, or with the abilities of Ranged.'],
  'wpn.unarmed': ['by', 8, 'Bare hands', 'Bring down {n} foes with your fists.'],
  'wpn.shields': ['by', 6, 'The flat side', 'Bring down {n} foes with a shield in hand.'],
  'wpn.throwing': ['by', 8, 'Catch', 'Bring down {n} foes with what you throw.'],
  'wpn.polearms': ['by', 8, 'The pointy end', 'Bring down {n} foes with a spear.'],
  'wpn.improvising': ['by', 6, 'It was just lying there', 'Bring down {n} foes with whatever is at hand.'],
  'cra.smithing': ['ore', 10, 'Good metal', 'Gather {n} ores and stones.'],
  'cra.alchemy': ['potion', 5, 'Try it and see', 'Use {n} potions, bombs or other things from your bag.'],
  'cra.runes': ['use', 8, 'Written in stone', 'Use abilities of Runes {n} times with foes near you.'],
  'cra.gadgets': ['use', 8, 'It will probably work', 'Use abilities of Gadgets {n} times with foes near you.'],
  'cra.cooking': ['food', 12, 'An empty pot', 'Gather {n} things to eat.'],
  'cra.tailoring': ['fibre', 8, 'Thread and cloth', 'Gather {n} things to spin or sew with.'],
  'cra.painting': ['place', 6, 'The right view', 'Visit {n} places that have a name.'],
};
/** Every trial can be passed three times, and each time it asks for more. */
export const RANKS = [['', 1, 5], ['Harder: ', 2, 9], ['Hardest: ', 4, 16]]; // before the title, how much more, XP
/** The next trial of a path for a hero: { path, deed, need, name, text, xp, rank }, or null if they have passed them all. */
export function trialOf(path, hero) {
  const row = DATA[path], rank = hero?.trials?.[path] ?? 0; if (!row || rank >= RANKS.length) return null;
  const [deed, n, name, text] = row, [before, more, xp] = RANKS[rank], need = n * more;
  return { path, rank, need, xp, deed: deed === 'by' || deed === 'use' ? `${deed}.${path}` : deed, name: `${before}${name}`, text: text.replace('{n}', need) };
}
export const TRIALS = Object.keys(DATA);
/** The masters, one for each part of the tree: [what they are master of, creature, weapon, what they say]. */
export const MASTERS = {
  str: ['strength', 'bull', 1, 'Lift with the legs. Hit with everything.'], dex: ['speed', 'fox', 6, 'You are late. That is the first lesson.'], con: ['endurance', 'tortle', 5, 'Sit down. Good. Now stay standing for an hour.'], int: ['thought', 'owl', 3, 'Think first. Then think again, and then run.'], wis: ['the wild', 'deer', 3, 'Listen. No, not to me.'], cha: ['words', 'cat', 0, 'You walked in well. We can work with that.'],
  mag: ['magic', 'elf', 3, 'Magic is easy. Stopping it is the hard part.'], wpn: ['arms', 'human', 7, 'Show me your grip. Hm. We start at the beginning.'], cra: ['crafts', 'dwarf', 8, 'Everything good was made by somebody with dirty hands.'],
};
export const pathsOf = (disc) => [...PATHS.keys()].filter((id) => id.startsWith(`${disc}.`) && DATA[id]);
