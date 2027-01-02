// What each choice on the way to an ability gives by itself: a little of what it is named after. None of them is worth much, but none is for nothing. See STATS in moves.js for the words.
import { statLine } from './moves.js';

export const GIFTS = {
  body: { hp: 6 }, wits: { cool: 0.03 }, power: { might: 0.03 },

  str: { melee: 0.02, hp: 2 }, dex: { speed: 0.02 }, con: { hp: 5 }, int: { cool: 0.02 }, wis: { healing: 0.04, regen: 0.05 }, cha: { gold: 0.05 }, mag: { spell: 0.03 }, wpn: { melee: 0.02, ranged: 0.02 }, cra: { potion: 0.05 },

  muscle: { melee: 0.02 }, moving: { speed: 0.015 }, quick: { quick: 0.015 }, hands: { crit: 0.01 }, tough: { guard: 0.01 }, inside: { regen: 0.08 },
  study: { study: 0.02 }, design: { area: 0.03 }, wilds: { back: 0.03 }, inner: { eproof: 0.02 }, words: { haggle: 0.02 }, presence: { might: 0.01 },
  elements: { spell: 0.02 }, nature: { healing: 0.03 }, mystic: { cool: 0.015 }, waves: { spell: 0.015 }, beyond: { cool: 0.015 }, heavens: { spell: 0.015 },
  close: { melee: 0.02 }, unusual: { ranged: 0.015, melee: 0.015 }, workshop: { armor: 0.15 }, homely: { potion: 0.04 },

  'str.might': { push: 0.05, hp: 2 }, 'str.climbing': { jump: 0.03 }, 'str.giant-blood': { hp: 5 }, 'str.fury': { revenge: 0.03 }, 'str.grappling': { held: 0.04 },
  'dex.mobility': { speed: 0.015 }, 'dex.wings': { jump: 0.03 }, 'dex.power-moves': { first: 0.04 }, 'dex.reaction': { dodge: 0.01 }, 'dex.riding': { speed: 0.015 }, 'dex.stealth': { back: 0.04 }, 'dex.precision': { crit: 0.01 }, 'dex.thieving': { gold: 0.04 }, 'dex.rope-work': { held: 0.04 }, 'dex.webs': { held: 0.04 },
  'con.mitigation': { guard: 0.01 }, 'con.armor': { armor: 0.2 }, 'con.endurance': { hp: 5 }, 'con.regeneration': { regen: 0.1 }, 'con.pain': { grit: 0.04 }, 'con.blood': { killheal: 1 }, 'con.venom': { eproof: 0.02 },
  'int.arcana': { spell: 0.02 }, 'int.lore': { study: 0.02 }, 'int.investigation': { loot: 0.04 }, 'int.tactics': { first: 0.04 }, 'int.planning': { cool: 0.015 }, 'int.engineering': { pethp: 0.05 }, 'int.spellshaping': { area: 0.03 },
  'wis.perception': { crit: 0.01 }, 'wis.survival': { hp: 4 }, 'wis.foraging': { deft: 0.1 }, 'wis.beast-bond': { petmight: 0.04 }, 'wis.medicine': { healing: 0.04 }, 'wis.insight': { dodge: 0.01 }, 'wis.omens': { loot: 0.04 }, 'wis.ancestors': { pethp: 0.05 },
  'cha.persuasion': { haggle: 0.02 }, 'cha.deception': { back: 0.04 }, 'cha.performance': { gold: 0.04 }, 'cha.conviction': { might: 0.015 }, 'cha.leadership': { petmight: 0.04 }, 'cha.fear': { finish: 0.04 }, 'cha.fame': { gold: 0.04 },
  'mag.fire': { spell: 0.02 }, 'mag.ice': { held: 0.04 }, 'mag.storm': { crit: 0.01 }, 'mag.water': { healing: 0.04 }, 'mag.sound': { area: 0.03 }, 'mag.stone': { armor: 0.2 }, 'mag.growth': { regen: 0.1 }, 'mag.shapeshifting': { hp: 4 }, 'mag.mind': { cool: 0.015 },
  'mag.summoning': { pethp: 0.05 }, 'mag.teleporting': { far: 0.03 }, 'mag.time': { cool: 0.015 }, 'mag.gravity': { push: 0.05 }, 'mag.light': { healing: 0.04 }, 'mag.moon': { spell: 0.02 }, 'mag.shadow': { back: 0.04 },
  'wpn.melee': { melee: 0.02 }, 'wpn.unarmed': { quick: 0.015 }, 'wpn.shields': { guard: 0.01 }, 'wpn.ranged': { ranged: 0.02 }, 'wpn.throwing': { far: 0.03 }, 'wpn.polearms': { reach: 0.03 }, 'wpn.improvising': { daze: 0.01 },
  'cra.smithing': { armor: 0.2 }, 'cra.runes': { spell: 0.02 }, 'cra.gadgets': { pethp: 0.05 }, 'cra.alchemy': { potion: 0.05 }, 'cra.cooking': { hp: 4 }, 'cra.tailoring': { armor: 0.15 }, 'cra.painting': { gold: 0.04 },
};
/** The same in words: 'Gives +6 health'. */
export const giftLine = (id) => (GIFTS[id] ? statLine(GIFTS[id]).join(', ') : '');
