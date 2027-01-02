// What the abilities of the tree do in play. Each path has 14, in the order of traits.js: start, C1, A1, A2, B1, B2, C2, A3, A4, B3, B4, C3, C4, mastery.
//
// One without `do` always works. It adds to the stats of a hero, which are listed in STATS.
// One with `do` goes on a button. do: the shape it takes (see SHAPES), then its numbers:
//   dmg, heal, shield   how much            n        how many           r      how wide, in metres
//   far                 how far it reaches  time     how long it lasts  every  seconds between blows of something that lasts
//   mp, cool            mana, and seconds before it can be used again
//   el                  what it is made of, which gives its colour (see ELEMENTS)
//   fx                  what it does to foes: { stun, slow, root, fear, blind, weak, burn: seconds, push, pull, lift: metres }
//                       burn, venom and bleed all hurt as time goes by. sleep ends at the next blow. soft: foes hit half as hard. charm: foes turn on each other
//   self                stats it adds to you for `time` seconds. all: true gives them to friends near you too
//   shield, blocks      a buff that takes this much damage for you, or this many whole hits. next: how much harder your next blow lands. reflect: shots fly back
//   pay, mana, brew     health it costs, mana it gives, potions it puts in your belt
//   hits, late          a strike, cone or blast that lands several times, or only after some seconds
//   stops, give         a zone or wall that foes' shots cannot pass, and stats for everyone inside
//   form, grow, mount   what you turn into, how big, and what you ride
//   reel, gather        what pulls brings them right to your feet, or right to the middle
//   orbit               stones that circle you as long as a zone lasts
//   move                one of MOVING: a way to get about that the hero does, with everything else it gives always on
// lock: true lets you keep a target in sight.
import { BULK } from './bulk.js';
import { OPEN } from './open.js';
import { ABILITIES, PATHS } from './traits.js';
import { BODY } from './paths/body.js';
import { CRAFT } from './paths/craft.js';
import { MAGIC } from './paths/magic.js';
import { MIND } from './paths/mind.js';
import { WEAPONS } from './paths/weapons.js';

export const ELEMENTS = {
  fire: ['#ff7a1c', '#ffe08a'], ice: ['#5cc8ff', '#effbff'], storm: ['#6a8cff', '#e8f0ff'], force: ['#e8b86a', '#fff4d8'], steel: ['#c8d4e8', '#ffffff'], life: ['#5cf08a', '#efffe0'],
  shadow: ['#a04af0', '#f0c8ff'], poison: ['#9ae03c', '#f4ffc0'], rage: ['#ff3c3c', '#ffc0a0'], gold: ['#ffc23c', '#fff6c8'],
  water: ['#2f8fe8', '#c8f0ff'], stone: ['#b07e4a', '#f4dcb4'], light: ['#ffe25c', '#fffdf0'], moon: ['#a0b0ff', '#f4f6ff'], sound: ['#ff5cc0', '#ffe0f4'], time: ['#3ce0d0', '#eaffff'], mind: ['#d878ff', '#ffe8ff'], web: ['#c4d2e4', '#ffffff'], gravity: ['#5a48f0', '#d8d2ff'], blood: ['#d01e3c', '#ff9a9a'],
};
/** What each stat is called where it is explained. A share is shown in percent. */
export const STATS = {
  hp: ['health'], bulk: ['bigger body', 1], mp: ['mana'], regen: ['health a second'], mregen: ['mana a second'], armor: ['less damage from every hit'], guard: ['less damage taken', 1], dodge: ['chance that a hit misses you', 1],
  might: ['damage with everything', 1], melee: ['damage with weapons you swing', 1], ranged: ['damage with weapons that shoot', 1], spell: ['spell damage', 1], crit: ['chance to hit twice as hard', 1],
  first: ['damage to foes that are not hurt yet', 1], finish: ['damage to foes below half health', 1], back: ['damage to foes that are not after you', 1], held: ['damage to foes that are stunned, slowed or held', 1],
  speed: ['speed', 1], jump: ['jump height', 1], push: ['harder shoves', 1], area: ['wider areas', 1], reach: ['reach with weapons you swing', 1], far: ['range', 1], cool: ['shorter waits', 1], quick: ['faster attacks', 1],
  shots: ['more shot with every attack', 0, 1], pierce: ['more foe that every shot goes through', 0, 1], leech: ['health whenever a sword or hammer hits'], killheal: ['health when a foe falls'], hurtheal: ['health back after every hit you take'], thorns: ['damage to whoever hits you up close'],
  petmight: ['damage by your helpers', 1], pethp: ['longer lives for your helpers', 1], healing: ['stronger healing', 1], potion: ['stronger potions', 1], potions: ['more potions in your belt', 0, 1], gold: ['gold found', 1], airjump: ['more jump in the air', 0, 1], thrift: ['mana back after every spell'],
  eproof: ['less damage from fire, ice, storms and poison', 1], revenge: ['damage for 4 seconds after you are hit', 1], grit: ['damage while you are below half health', 1], shotproof: ['chance that arrows and bolts miss you', 1], wideproof: ['less damage from slams, circles and waves', 1], counter: ['damage to whoever misses you up close'], daze: ['chance to stun with every hit', 1],
  envenom: ['seconds of poison with every hit'], breath: ['faster breath for dashes', 1], heavy: ['damage when fully charged', 1], quickcharge: ['faster charging', 1], brace: ['less damage taken while you charge', 1], lungs: ['longer flights', 1], castheal: ['health with every ability you use'], manahit: ['mana with every hit of your weapon'], killcool: ['seconds off every wait when a foe falls'], killburst: ['damage around every foe that falls'], study: ['XP from foes', 1], loot: ['better chance that foes drop something', 1], harvest: ['more from everything you gather', 1], deft: ['faster gathering', 1], reap: ['more XP from gathering', 1], haggle: [OPEN.shops ? 'better prices in shops' : 'better prices for what you sell', 1],
};
export const SHAPES = ['bolt', 'nova', 'cone', 'line', 'chain', 'zone', 'wall', 'rain', 'buff', 'heal', 'pet', 'trap', 'leap', 'rush', 'blink', 'strike', 'again', 'home', 'move', 'hook', 'pad'];

const S = 60; // seconds: a mastery's wait
const DATA = {
  'str.might': [
    { melee: 0.08, hp: 6 },
    { do: 'cone', dmg: 8, r: 3.2, cool: 4, el: 'force', fx: { push: 5 } },
    { do: 'bolt', dmg: 34, r: 2, far: 18, lob: true, cool: 8, el: 'force', look: 'rock', fx: { push: 3 } },
    { do: 'nova', dmg: 38, r: 5, cool: 14, el: 'force', fx: { stun: 1.2 } },
    { held: 0.25 },
    { speed: 0.08, steady: true, say: 'You are never slowed or shoved.' },
    { do: 'rush', dmg: 26, far: 8, cool: 9, el: 'force', fx: { push: 4 } },
    { do: 'nova', dmg: 30, r: 3.6, cool: 9, el: 'force', spin: true, fx: { push: 3 } },
    { do: 'buff', time: 6, cool: 24, el: 'force', self: { guard: 0.5 } },
    { do: 'rush', dmg: 14, far: 11, cool: 12, el: 'force', fx: { weak: 4 } },
    { do: 'strike', dmg: 22, cool: 8, el: 'steel', fx: { weak: 6 } },
    { push: 0.6, melee: 0.05 },
    { do: 'cone', dmg: 20, r: 4, cool: 8, el: 'force', fx: { push: 6, stun: 0.8 } },
    { do: 'buff', time: 12, cool: S, el: 'force', self: { melee: 0.8, push: 1, guard: 0.25 } }],
  'str.fury': [
    { do: 'buff', time: 10, cool: 20, el: 'rage', self: { melee: 0.3, guard: 0.2 } },
    { melee: 0.14, guard: -0.05 },
    { killspeed: 3, say: 'When a foe falls, you run 30% faster for 3 seconds.' },
    { last: 60, say: 'A hit that would knock you out leaves you with 1 health instead. Ready again after 60 seconds.' },
    { do: 'nova', dmg: 0, r: 7, cool: 16, el: 'rage', fx: { fear: 2.5 } },
    { do: 'buff', time: 8, cool: 20, el: 'rage', all: true, self: { might: 0.25 } },
    { do: 'strike', dmg: 60, cool: 16, el: 'rage', slow: true },
    { do: 'nova', dmg: 32, r: 3.4, cool: 9, el: 'rage', spin: true },
    { killheal: 6 },
    { do: 'nova', dmg: 0, r: 12, cool: 14, el: 'rage', lock: true, fx: { taunt: 5 }, self: { guard: 0.3 }, time: 5 },
    { do: 'nova', dmg: 10, r: 9, cool: 18, el: 'rage', fx: { blind: 4 } },
    { do: 'leap', dmg: 34, r: 3.4, far: 9, cool: 9, el: 'rage', fx: { push: 3 } },
    { last: 30, hp: 10, say: 'The wait before you can cheat a knockout again is halved.' },
    { do: 'buff', time: 15, cool: S, el: 'rage', self: { melee: 0.9, quick: 0.25 } }],
  'dex.mobility': [
    { speed: 0.1 },
    { softland: true, jump: 0.08, say: 'You land softly from any height.' },
    { do: 'move', move: 'dash', dash: true, cool: 0.5, el: 'steel', say: 'Dashes the way you run, and nothing can hit you while you do. Each dash takes some breath, which comes back by itself.' },
    { speed: 0.06, wade: true, say: 'Water does not slow you down.' },
    { dodge: 0.06 },
    { do: 'rush', dmg: 10, far: 7, cool: 6, el: 'steel', self: { might: 0.35 }, time: 3 },
    { do: 'leap', dmg: 0, r: 0, far: 13, cool: 6, el: 'steel' },
    { do: 'buff', time: 4, cool: 16, el: 'steel', self: { speed: 0.9 } },
    { runhit: true, say: 'Attacks no longer slow your steps.' },
    { do: 'buff', time: 3, cool: 16, el: 'steel', free: true, self: { dodge: 0.7 } },
    { do: 'rush', dmg: 0, far: 5, cool: 3.5, el: 'steel' },
    { jump: 0.2 },
    { airjump: 1 },
    { do: 'buff', time: 12, cool: S, el: 'steel', free: true, self: { speed: 0.6, dodge: 0.5 } }],
  'dex.wings': [
    { wings: true, softland: true, jump: 0.08, say: 'You grow wings, in a shape and colour you choose. They let you land softly from any height.' },
    { do: 'cone', dmg: 12, r: 4.5, cool: 7, el: 'steel', fx: { push: 7 } },
    { do: 'move', move: 'glide', glide: true, cool: 0.5, el: 'steel', say: 'Spreads your wings in the air, and you glide. Again folds them.' },
    { do: 'move', move: 'fly', fly: true, cool: 0.5, el: 'steel', say: 'Takes you off the ground, and you hover where you like. Hold jump to climb. Again folds your wings. Staying up takes breath. Without any you fall, and it only comes back on the ground.' },
    { do: 'bolt', dmg: 11, n: 5, far: 14, cool: 5, el: 'steel', look: 'blade' },
    { ranged: 0.1, crit: 0.04 },
    { do: 'move', move: 'dive', dive: true, cool: 5, el: 'stone', say: 'Drops you out of the air onto your foes. The higher you were, the harder you land.' },
    { lungs: 0.6 },
    { swift: true, speed: 0.05, say: 'You fly 30% faster.' },
    { do: 'buff', time: 5, cool: 20, el: 'steel', noshots: true, self: { guard: 0.4 } },
    { do: 'buff', time: 8, cool: 26, el: 'light', all: true, self: { guard: 0.2, regen: 2 } },
    { do: 'leap', dmg: 32, r: 3, far: 12, cool: 9, el: 'stone', fx: { stun: 0.6 } },
    { do: 'nova', dmg: 22, r: 5, cool: 13, el: 'steel', fx: { lift: 3, stun: 1 } },
    { do: 'buff', time: 15, cool: S, el: 'light', self: { lungs: 4, speed: 0.3, might: 0.5 } }],
  'dex.power-moves': [
    { charge: true, say: 'Hold an attack to charge it. At full charge it turns purple, reaches further and hits more than twice as hard.' },
    { brace: 0.3 },
    { chargeall: true, say: 'Hold the button of an ability that deals damage to charge it.' },
    { heavy: 0.35 },
    { quickcharge: 0.35 },
    { do: 'rush', dmg: 24, far: 8, cool: 8, el: 'force', fx: { push: 4 } },
    { chargemove: true, say: 'Charging no longer slows you down.' },
    { do: 'nova', dmg: 30, r: 5, cool: 10, el: 'force', fx: { slow: 2 } },
    { reach: 0.12, area: 0.1 },
    { quickcharge: 0.5 },
    { do: 'buff', time: 8, cool: 14, el: 'force', next: 1 },
    { steady: true, hp: 10, say: 'You are never slowed or shoved.' },
    { do: 'buff', time: 6, cool: 22, el: 'stone', self: { guard: 0.5 } },
    { do: 'buff', time: 12, cool: S, el: 'rage', self: { quickcharge: 2, heavy: 0.5, might: 0.4 } }],
  'dex.precision': [
    { back: 0.3, lock: true },
    { gold: 0.2 },
    { back: 0.3 },
    { first: 0.5 },
    { do: 'strike', dmg: 16, cool: 6, el: 'steel', fx: { slow: 6 } },
    { do: 'strike', dmg: 14, cool: 9, el: 'steel', fx: { stun: 2 } },
    { do: 'buff', time: 3, cool: 14, el: 'shadow', hide: true, self: { back: 0.6, speed: 0.2 } },
    { first: 0.3 },
    { do: 'strike', dmg: 48, cool: 13, el: 'steel' },
    { do: 'strike', dmg: 18, cool: 10, el: 'shadow', fx: { blind: 5 } },
    { do: 'strike', dmg: 18, cool: 10, el: 'shadow', fx: { silence: 5 } },
    { crit: 0.05 },
    { gold: 0.3, hitgold: 0.04, say: 'One hit in 25 also shakes a coin loose.' },
    { do: 'strike', dmg: 130, cool: S, el: 'steel' }],
  'con.mitigation': [
    { armor: 1 },
    { hp: 8, armor: 0.5 },
    { armor: 2 },
    { ward: 12, say: 'The first hit after 12 quiet seconds does nothing.' },
    { aura: 0.08, say: 'Friends near you take 8% less damage.' },
    { aura: 0.08, armor: 0.5, say: 'Friends near you take 8% less damage.' },
    { do: 'buff', time: 4, cool: 15, el: 'steel', self: { guard: 0.5 } },
    { guard: 0.06 },
    { still: 3, say: 'While you stand still, every hit does 3 less damage.' },
    { do: 'buff', time: 8, cool: 22, el: 'steel', all: true, self: { armor: 3 } },
    { do: 'nova', dmg: 6, r: 5, cool: 12, el: 'steel', fx: { slow: 4, taunt: 4 } },
    { guard: 0.06, steady: true, say: 'You are never slowed or shoved.' },
    { eproof: 0.3 },
    { do: 'buff', time: 12, cool: S, el: 'steel', self: { guard: 0.65 }, free: true }],
  'con.regeneration': [
    { regen: 0.8 },
    { do: 'heal', heal: 22, cool: 14, el: 'life' },
    { hurtheal: 1.5 },
    { do: 'heal', heal: 55, cool: 30, el: 'life' },
    { leech: 1 },
    { do: 'strike', dmg: 18, drain: 1, cool: 9, el: 'shadow' },
    { do: 'heal', heal: 10, time: 5, tick: 6, cool: 18, el: 'life' },
    { regen: 0.8 },
    { regen: 0.4, free: true, say: 'Burns, poison and frost leave you after a second.' },
    { do: 'strike', dmg: 34, drain: 1, cool: 16, el: 'shadow' },
    { do: 'nova', dmg: 14, r: 4.5, drain: 1, share: true, cool: 14, el: 'shadow' },
    { calm: 2, say: 'You start to heal by yourself sooner after a fight, and twice as fast.' },
    { healing: 0.15, regen: 0.4 },
    { last: 90, wake: 1, say: 'Once in 90 seconds, being knocked out fills your health instead.' }],
  'int.tactics': [
    { sight: true, far: 0.08, say: 'You see foes on the map.' },
    { do: 'strike', dmg: 6, far: 16, cool: 6, el: 'gold', lock: true, fx: { weak: 8 } },
    { do: 'buff', time: 6, cool: 18, el: 'gold', all: true, self: { quick: 0.25 } },
    { first: 0.35 },
    { dodge: 0.05 },
    { do: 'strike', dmg: 10, far: 18, cool: 14, el: 'gold', fx: { weak: 14 } },
    { do: 'buff', time: 10, cool: 24, el: 'gold', all: true, self: { crit: 0.12 } },
    { do: 'buff', time: 5, cool: 16, el: 'gold', all: true, self: { speed: 0.4 } },
    { held: 0.15 },
    { do: 'buff', time: 4, cool: 14, el: 'gold', self: { thorns: 20, guard: 0.3 } },
    { dodge: 0.05 },
    { do: 'nova', dmg: 0, r: 12, cool: 18, el: 'gold', fx: { weak: 5 } },
    { do: 'nova', dmg: 14, r: 6, cool: 13, el: 'gold', fx: { push: 5, slow: 2 } },
    { do: 'heal', heal: 80, all: true, r: 14, fresh: true, cool: 90, el: 'gold' }],
  'int.spellshaping': [
    { mp: 5, spell: 0.05 },
    { quick: 0.06 },
    { area: 0.2 },
    { twin: 0.5, shots: 1, say: 'Bolts that you cast bring a second one with half its damage.' },
    { lasting: 0.3, say: 'What your abilities do to foes lasts 30% longer.' },
    { spell: 0.18 },
    { cool: 0.06 },
    { area: 0.12, mp: 4 },
    { far: 0.35 },
    { seek: true, say: 'Bolts that you cast bend towards foes.' },
    { spell: 0.1 },
    { mp: 8 },
    { thrift: 2 },
    { do: 'buff', time: 12, cool: S, el: 'shadow', self: { spell: 0.5, cool: 0.4 }, fresh: true }],
  'wis.beast-bond': [
    { petmight: 0.15 },
    { do: 'strike', dmg: 0, far: 12, cool: 12, el: 'life', fx: { root: 4 } },
    { do: 'pet', pet: 'wolf', time: 40, dmg: 9, cool: 20, el: 'life', lock: true },
    { petmight: 0.4, pethp: 0.4 },
    { sight: true, speed: 0.04, say: 'You see foes on the map.' },
    { do: 'pet', pet: 'fox', n: 3, time: 16, dmg: 6, cool: 26, el: 'life' },
    { pethp: 0.3 },
    { petfx: { slow: 1.5 }, say: 'Your helpers slow whatever they bite.' },
    { petguard: 0.12, say: 'While a helper is with you, you take 12% less damage.' },
    { do: 'zone', dmg: 5, r: 4.5, far: 12, time: 5, every: 0.5, cool: 14, el: 'life', fx: { blind: 1.5 } },
    { do: 'bolt', dmg: 24, far: 26, cool: 7, el: 'life', home: true },
    { petmight: 0.2, pethp: 0.2 },
    { regen: 0.5, petmight: 0.1 },
    { do: 'pet', pet: 'bear', time: 30, dmg: 34, big: true, cool: S, el: 'life' }],
  'wis.medicine': [
    { rescue: 2, healing: 0.05, say: 'You help friends back on their feet twice as fast.' },
    { do: 'heal', heal: 20, all: true, r: 5, cool: 12, el: 'life' },
    { do: 'heal', heal: 12, all: true, r: 6, time: 6, tick: 6, cool: 20, el: 'life' },
    { do: 'heal', heal: 45, all: true, r: 8, revive: true, cool: 45, el: 'life' },
    { do: 'heal', heal: 12, all: true, r: 6, cure: true, cool: 10, el: 'life' },
    { eproof: 0.2 },
    { cool: 0.05 },
    { healing: 0.2 },
    { healing: 0.2 },
    { do: 'zone', heal: 7, r: 4, time: 8, every: 1, here: true, cool: 24, el: 'life' },
    { do: 'bolt', dmg: 22, far: 18, cool: 6, el: 'poison', fx: { venom: 4 } },
    { do: 'buff', time: 8, cool: 18, el: 'life', all: true, self: { crit: 0.15 } },
    { regen: 0.6, healing: 0.1 },
    { do: 'buff', time: 10, cool: S, el: 'life', all: true, self: { guard: 0.5, regen: 8 } }],
  'cha.leadership': [
    { auraMight: 0.06, say: 'Friends near you deal 6% more damage.' },
    { do: 'heal', heal: 16, all: true, r: 10, cure: true, cool: 12, el: 'gold' },
    { do: 'strike', dmg: 6, far: 18, cool: 9, el: 'gold', lock: true, fx: { weak: 6 } },
    { do: 'buff', time: 7, cool: 22, el: 'gold', all: true, self: { might: 0.25, quick: 0.15 } },
    { do: 'pet', pet: 'squire', time: 45, dmg: 8, cool: 24, el: 'gold' },
    { do: 'pet', pet: 'squire', n: 4, time: 18, dmg: 7, cool: 36, el: 'gold' },
    { do: 'heal', heal: 40, all: true, r: 12, cool: 36, el: 'gold' },
    { do: 'buff', time: 4, cool: 14, el: 'gold', all: true, self: { crit: 0.4 } },
    { cool: 0.06 },
    { gold: 0.15, sight: true, say: 'You see foes on the map.' },
    { petmight: 0.3 },
    { do: 'heal', heal: 30, all: true, r: 14, revive: true, cool: 40, el: 'gold' },
    { aura: 0.06, say: 'Friends near you take 6% less damage.' },
    { do: 'pet', pet: 'squire', n: 7, time: 25, dmg: 9, cool: 70, el: 'gold' }],
  'cha.fear': [
    { do: 'strike', dmg: 5, far: 14, cool: 7, el: 'shadow', lock: true, fx: { stun: 1.5 } },
    { first: 0.15 },
    { do: 'strike', dmg: 8, far: 14, cool: 9, el: 'shadow', fx: { fear: 4 } },
    { do: 'nova', dmg: 8, r: 8, cool: 18, el: 'shadow', fx: { fear: 3 } },
    { do: 'buff', time: 5, cool: 12, el: 'shadow', self: { thorns: 26 } },
    { held: 0.25 },
    { timid: true, say: 'Weak foes leave you alone unless you start it.' },
    { do: 'strike', dmg: 40, far: 16, cool: 12, el: 'shadow' },
    { killheal: 5 },
    { do: 'strike', dmg: 12, far: 14, cool: 10, el: 'shadow', fx: { silence: 5, weak: 5 } },
    { do: 'strike', dmg: 6, far: 16, cool: 9, el: 'shadow', fx: { blind: 4, weak: 4 } },
    { do: 'trap', dmg: 26, r: 3, n: 1, time: 40, cool: 11, el: 'shadow', fx: { fear: 3 } },
    { aura: 0.06, say: 'Friends near you take 6% less damage.' },
    { do: 'buff', time: 14, cool: S, el: 'shadow', pulse: { r: 6, every: 2, dmg: 14, fx: { fear: 1.5 } }, self: { might: 0.3, speed: 0.2 } }],
  'mag.fire': [
    { do: 'bolt', dmg: 18, far: 26, mp: 3, cool: 1.2, el: 'fire', fx: { burn: 2 } },
    { do: 'zone', dmg: 7, r: 3.4, far: 11, time: 6, every: 0.5, mp: 7, cool: 9, el: 'fire', fx: { burn: 1 } },
    { do: 'cone', dmg: 30, r: 6, mp: 7, cool: 7, el: 'fire', fx: { burn: 3 } },
    { do: 'bolt', dmg: 52, r: 4.4, far: 26, lob: true, mp: 12, cool: 10, el: 'fire', fx: { push: 3, burn: 2 } },
    { do: 'wall', dmg: 8, len: 8, far: 6, time: 7, every: 0.5, mp: 9, cool: 12, el: 'fire', fx: { burn: 1 } },
    { do: 'buff', time: 14, cool: 24, mp: 9, el: 'fire', all: true, self: { ember: 5 }, say: 'every hit burns for 5 more' },
    { do: 'zone', dmg: 7, r: 3, time: 7, every: 0.5, follow: true, mp: 9, cool: 14, el: 'fire' },
    { do: 'line', dmg: 36, far: 10, mp: 9, cool: 9, el: 'fire', fx: { burn: 3 } },
    { do: 'bolt', dmg: 20, n: 3, far: 28, home: true, mp: 9, cool: 7, el: 'fire', lock: true },
    { regen: 0.3, mregen: 0.3 },
    { last: 90, burst: 24, say: 'Once in 90 seconds, a hit that would knock you out leaves you on 1 health and bursts into flame.' },
    { do: 'strike', dmg: 24, far: 16, mp: 6, cool: 8, el: 'fire', fx: { weak: 5, burn: 3 } },
    { do: 'zone', dmg: 2, r: 5, far: 10, time: 6, every: 0.5, mp: 7, cool: 13, el: 'shadow', fx: { blind: 1.5, slow: 1 } },
    { do: 'zone', dmg: 16, r: 5, time: 12, every: 0.5, follow: true, mp: 20, cool: S, el: 'fire', fx: { burn: 1 } }],
  'mag.ice': [
    { do: 'bolt', dmg: 16, far: 22, mp: 2, cool: 0.9, el: 'ice', fx: { slow: 1.5 } },
    { do: 'strike', dmg: 14, far: 16, mp: 4, cool: 5, el: 'ice', fx: { slow: 5 } },
    { do: 'buff', time: 14, cool: 22, mp: 8, el: 'ice', self: { melee: 0.3, frostbite: 1.5 }, say: 'your hits slow foes' },
    { do: 'bolt', dmg: 13, n: 6, spread: 0.55, far: 18, mp: 8, cool: 6, el: 'ice' },
    { do: 'zone', dmg: 2, r: 4.6, far: 11, time: 8, every: 0.5, mp: 7, cool: 11, el: 'ice', fx: { slow: 1.2 } },
    { do: 'strike', dmg: 10, far: 16, mp: 8, cool: 13, el: 'ice', lock: true, fx: { stun: 3.5 } },
    { do: 'strike', dmg: 16, far: 16, mp: 6, cool: 9, el: 'ice', fx: { silence: 4, slow: 3 } },
    { do: 'line', dmg: 40, far: 14, mp: 9, cool: 8, el: 'ice', fx: { slow: 2 } },
    { melee: 0.08, ranged: 0.08 },
    { do: 'rain', dmg: 9, r: 6.5, far: 12, time: 7, every: 0.6, mp: 13, cool: 17, el: 'ice', fx: { slow: 1.5, blind: 1 } },
    { do: 'rush', dmg: 12, far: 10, mp: 5, cool: 8, el: 'ice', fx: { slow: 3 } },
    { held: 0.4 },
    { thorns: 6, chill: 2, say: 'Whoever hits you is slowed.' },
    { do: 'nova', dmg: 60, r: 11, mp: 20, cool: S, el: 'ice', fx: { stun: 4 } }],
  'mag.storm': [
    { do: 'strike', dmg: 20, far: 12, mp: 3, cool: 2.4, el: 'storm', lock: true, fx: { stun: 0.4 } },
    { do: 'cone', dmg: 10, r: 8, mp: 4, cool: 6, el: 'storm', fx: { push: 7 } },
    { do: 'chain', dmg: 26, n: 3, far: 16, mp: 7, cool: 6, el: 'storm' },
    { do: 'rain', dmg: 24, r: 7, far: 12, time: 8, every: 0.8, mp: 14, cool: 17, el: 'storm', bolts: true },
    { jump: 0.25, softland: true, say: 'You land softly from any height.' },
    { swift: true, speed: 0.05, say: 'If you have wings, you fly 30% faster.' },
    { do: 'nova', dmg: 24, r: 4.2, far: 10, mp: 9, cool: 11, el: 'storm', fx: { lift: 1.4 } },
    { do: 'nova', dmg: 20, r: 4.6, mp: 7, cool: 9, el: 'storm', fx: { push: 6, stun: 0.6 } },
    { do: 'blink', dmg: 24, r: 2.6, far: 12, mp: 6, cool: 7, el: 'storm' },
    { airjump: 1 },
    { spell: 0.06, mregen: 0.3 },
    { do: 'buff', time: 6, cool: 18, mp: 7, el: 'storm', noshots: true, self: { guard: 0.25 }, say: 'arrows and bolts cannot reach you' },
    { do: 'nova', dmg: 16, r: 5, far: 12, mp: 9, cool: 13, el: 'storm', fx: { pull: 5, silence: 4 } },
    { do: 'rain', dmg: 26, r: 11, time: 12, every: 0.45, here: true, follow: true, mp: 22, cool: S, el: 'storm', bolts: true, fx: { push: 1 } }],
  'wpn.melee': [
    { melee: 0.08 },
    { melee: 0.1, guard: 0.03 },
    { melee: 0.12 },
    { melee: 0.12, reach: 0.12 },
    { do: 'cone', dmg: 22, r: 2.8, cool: 4, el: 'steel' },
    { quick: 0.15 },
    { do: 'strike', dmg: 14, cool: 8, el: 'steel', fx: { silence: 4, weak: 3 } },
    { do: 'nova', dmg: 34, r: 3.8, cool: 9, el: 'steel', spin: true },
    { finish: 0.35 },
    { do: 'buff', time: 3, cool: 12, el: 'steel', self: { guard: 0.7, thorns: 12 } },
    { do: 'bolt', dmg: 26, far: 16, back: true, cool: 6, el: 'steel', look: 'blade' },
    { reach: 0.25 },
    { guard: 0.06, melee: 0.08 },
    { do: 'buff', time: 12, cool: S, el: 'steel', self: { quick: 0.4, reach: 0.6, melee: 0.35 } }],
  'wpn.ranged': [
    { ranged: 0.1 },
    { ranged: 0.1, far: 0.15 },
    { ranged: 0.14 },
    { ranged: 0.12, far: 0.25, lock: true },
    { shots: 1, quick: 0.05 },
    { do: 'rain', dmg: 12, r: 4.5, far: 16, time: 3, every: 0.35, cool: 13, el: 'steel' },
    { do: 'bolt', dmg: 16, far: 26, cool: 8, el: 'steel', fx: { root: 3 } },
    { do: 'bolt', dmg: 54, far: 40, fast: true, cool: 11, el: 'gold', lock: true, slow: true },
    { pierce: 1 },
    { runhit: true, say: 'Attacks no longer slow your steps.' },
    { do: 'cone', dmg: 26, r: 3.4, cool: 8, el: 'steel', fx: { push: 7 } },
    { do: 'bolt', dmg: 20, r: 2.6, far: 24, cool: 6, el: 'fire', fx: { burn: 3 } },
    { crit: 0.08 },
    { do: 'bolt', dmg: 150, far: 60, home: true, fast: true, cool: S, el: 'gold', lock: true }],
  'cra.alchemy': [
    { potions: 1 },
    { potion: 0.25 },
    { do: 'buff', time: 14, cool: 26, el: 'poison', self: { speed: 0.25, might: 0.15 } },
    { do: 'heal', heal: 50, all: true, r: 5, cure: true, cool: 40, el: 'life' },
    { do: 'bolt', dmg: 28, r: 3, far: 16, lob: true, cool: 6, el: 'fire', look: 'flask', fx: { burn: 2 } },
    { do: 'bolt', dmg: 20, r: 2.4, far: 16, lob: true, cool: 9, el: 'poison', look: 'flask', fx: { weak: 8, venom: 3 } },
    { potion: 0.35 },
    { do: 'buff', time: 12, cool: 34, el: 'poison', grow: 1.5, self: { melee: 0.4, reach: 0.4, hp: 40 } },
    { do: 'buff', time: 7, cool: 26, el: 'shadow', hide: true, self: { back: 0.4 } },
    { do: 'bolt', dmg: 6, r: 3.4, far: 16, lob: true, cool: 11, el: 'gold', look: 'flask', fx: { root: 4 } },
    { do: 'chain', dmg: 26, n: 3, far: 15, cool: 10, el: 'storm' },
    { potions: 2 },
    { gold: 0.25 },
    { do: 'heal', heal: 100, all: true, r: 8, cure: true, revive: true, cool: 80, el: 'gold', self: { might: 0.3 }, time: 12 }],
  'cra.gadgets': [
    { cool: 0.04, petmight: 0.05 },
    { gold: 0.15 },
    { do: 'pet', pet: 'cog', time: 45, dmg: 7, cool: 22, el: 'gold' },
    { do: 'pet', pet: 'turret', still: true, time: 20, dmg: 8, far: 15, cool: 18, el: 'gold' },
    { do: 'trap', dmg: 14, r: 2, n: 1, time: 60, cool: 8, el: 'gold', fx: { root: 4 } },
    { do: 'trap', dmg: 28, r: 2.4, n: 5, time: 40, cool: 18, el: 'fire', fx: { push: 2 } },
    { gold: 0.3, chests: true },
    { pethp: 0.3, petmight: 0.15 },
    { petmight: 0.35 },
    { do: 'bolt', dmg: 6, r: 3.6, far: 16, lob: true, cool: 12, el: 'steel', look: 'net', fx: { root: 3.5 } },
    { do: 'nova', dmg: 8, r: 7, cool: 14, el: 'gold', fx: { blind: 5, stun: 0.6 } },
    { sight: true, far: 0.12, lock: true, say: 'You see foes on the map.' },
    { do: 'rush', dmg: 0, far: 15, cool: 8, el: 'steel' },
    { do: 'pet', pet: 'colossus', time: 30, dmg: 32, big: true, cool: S, el: 'gold' }],
};

/** What each ability does, by its id. Ones that are missing do not work yet. */
export const MOVES = new Map();
for (const [id, list] of Object.entries({ ...DATA, ...BODY, ...CRAFT, ...MAGIC, ...MIND, ...WEAPONS })) PATHS.get(id).abilities.forEach((a, i) => MOVES.set(a.id, { ...list[i], id: a.id, name: a.name }));
for (const [id, { hp = 0, bulk }] of BULK) { const m = MOVES.get(id); if (m.do) m.body = { ...(hp && { hp }), bulk }; else Object.assign(m, { ...(hp && { hp: (m.hp ?? 0) + hp }), bulk }); }
export const works = (id) => MOVES.has(id);

const pct = (v) => `${Math.round(Math.abs(v) * 100)}%`, num = (v) => String(Math.round(v * 10) / 10), secs = (v) => `${num(v)} second${v === 1 ? '' : 's'}`;
export const statLine = (stats) => Object.entries(stats).filter(([k]) => STATS[k]).map(([k, v]) => {
  let [name, share, count] = STATS[k]; if (k === 'bulk') return `a ${pct(v)} bigger body`;
  if (count) return v === 1 ? `one ${name.replace('potions', 'potion')}` : `${v} ${name.replace('more jump', 'more jumps').replace('more foe', 'more foes')}`;
  if (v < 0 && name.startsWith('less')) name = name.replace('less', 'more'); // a drawback
  return `${share ? pct(v) : num(v)} ${/^(less|more|longer|stronger|faster|harder|wider|shorter|better|chance|health|mana|seconds|damage to whoever|damage around)/.test(name) ? '' : 'more '}${name}`;
});
const list = (parts) => (parts.length < 2 ? parts.join('') : `${parts.slice(0, -1).join(', ')} and ${parts.at(-1)}`);
const FX = { stun: (t) => `stuns for ${secs(t)}`, slow: (t) => `slows for ${secs(t)}`, root: (t) => `holds foes in place for ${secs(t)}`, fear: (t) => `scares foes off for ${secs(t)}`, blind: (t) => `makes foes miss for ${secs(t)}`, weak: (t) => `makes foes take 30% more damage for ${secs(t)}`, silence: (t) => `stops foes from attacking for ${secs(t)}`, burn: (t) => `keeps burning for ${secs(t)}`, push: () => 'shoves foes away', pull: () => 'drags foes together', lift: () => 'throws foes into the air', taunt: () => 'makes foes come after you',
  venom: (t) => `poisons for ${secs(t)}`, bleed: (t) => `makes foes bleed for ${secs(t)}`, sleep: (t) => `puts foes to sleep for ${secs(t)}, or until something hurts them`, soft: (t) => `halves the damage foes deal for ${secs(t)}`, charm: (t) => `turns foes against each other for ${secs(t)}` };
/** What the things say that are on or off. Left out where an ability says it in its own words. */
export const FLAGS = {
  sneak: () => 'You sneak until you use it again. Foes see only half as far, hardly notice what is behind them, and a blow they did not see coming does half as much again.', pockets: () => 'Sneak up behind a foe to pick its pocket. One that is stunned, held, or busy with somebody else can be robbed without sneaking.', goods: () => 'You can take stolen goods out of camps and dungeons, and no hand in a pocket is ever felt again.',
  silk: (v) => `Your webs reach ${pct(v)} farther, and are ready again a quarter sooner.`, spots: () => 'You see on the map whatever can be gathered.', longpick: () => 'You gather from five metres away.', busyhands: () => 'Being hit does not stop you from gathering.', regrow: () => 'What you gather is back in half the time.',
  sight: () => 'You see foes on the map.', softland: () => 'You land softly from any height.', wade: () => 'Water does not slow you down.', steady: () => 'You are never slowed or shoved.', timid: () => 'Weak foes leave you alone unless you start it.', runhit: () => 'Attacks no longer slow your steps.',
  climb: () => 'You can climb any wall or cliff: walk into it and hold jump. It takes breath.', cap: (v) => `No single hit can take more than ${pct(v)} of your health.`, aura: (v) => `Friends near you take ${pct(v)} less damage.`, auraMight: (v) => `Friends near you deal ${pct(v)} more damage.`, petguard: (v) => `While a helper is with you, you take ${pct(v)} less damage.`,
  ward: (v) => `The first hit after ${v} quiet seconds does nothing.`, killspeed: (v) => `When a foe falls, you run 30% faster for ${v} seconds.`, still: (v) => `While you stand still, every hit does ${v} less damage.`, calm: () => 'You start to heal by yourself sooner after a fight, and twice as fast.', rescue: () => 'You help friends back on their feet twice as fast.', free: () => 'Burns, poison and frost leave you sooner.',
  last: (v, m) => (m.wake ? `Once in ${v} seconds, being knocked out fills your health instead.` : `Once in ${v} seconds, a hit that would knock you out leaves you with 1 health.`), swift: () => 'If you have wings, you fly 30% faster.', chests: () => (OPEN.chests ? 'Chests hold a third more gold.' : ''), lasting: (v) => `What your abilities do to foes lasts ${pct(v)} longer.`,
};
/** Helpers: [ one, many, look, speed, more ]. mine: it looks like you, or is one of your own kind and wears this. bait: foes go for it first. */
export const PETS = {
  wolf: ['A wolf', 'wolves', { kind: 'wolf', weapon: 0, size: 1, cloth: '#5a7a4a' }, 7], fox: ['A fox', 'foxes', { kind: 'fox', weapon: 0, size: 0, cloth: '#7a8a3a' }, 7.5], bear: ['A giant bear', 'giant bears', { kind: 'bear', weapon: 1, size: 4, cloth: '#4a6a3a' }, 6], squire: ['A squire', 'squires', { kind: 'human', weapon: 0, size: 1, cloth: '#e8b83c' }, 6.4, { mine: { weapon: 0, stage: 1, outfit: 'straps', cloth: '#e8b83c', size: 1 } }],
  cog: ['A clockwork helper', 'clockwork helpers', { kind: 'warforged', weapon: 2, size: 0, skin: '#b08a4a' }, 6.6], turret: ['A turret', 'turrets', { kind: 'golem', weapon: 2, size: 1, skin: '#8a8f98' }, 0], colossus: ['A clockwork giant', 'clockwork giants', { kind: 'golem', weapon: 1, size: 4, skin: '#b08a4a' }, 5],
  spirit: ['A small spirit', 'small spirits', { kind: 'mushroom', weapon: 3, size: 0, skin: '#8ae0ff', hairColor: '#3f9ae0', cloth: '#5cc8ff' }, 7], elemental: ['An elemental', 'elementals', { kind: 'golem', weapon: 1, size: 2, skin: '#e0582c', cloth: '#ff9a3c' }, 5.6], guardian: ['A stone guardian', 'stone guardians', { kind: 'golem', weapon: 1, size: 3, skin: '#8a8378' }, 4.8],
  tree: ['A walking tree', 'walking trees', { kind: 'treefolk', weapon: 1, size: 4, skin: '#6a4a2c', hairColor: '#3f8a3a', cloth: '#4a6a2a' }, 4.6], sprout: ['A walking sapling', 'walking trees', { kind: 'treefolk', weapon: 0, size: 1, skin: '#7a5a34', hairColor: '#5aa83c', beard: 'none', cloth: '#4a6a2a' }, 6], ghost: ['An old warrior', 'old warriors', { kind: 'human', weapon: 0, size: 2, skin: '#a8c8f0', cloth: '#6a8ad0', hair: 'long', hairColor: '#e8f0ff', beard: 'long' }, 6.4, { mine: { weapon: 0, stage: 2, outfit: 'plate', cloth: '#6a8ad0', hairColor: '#e8f0ff' } }],
  raised: ['A raised warrior', 'raised warriors', { kind: 'human', weapon: 0, size: 2, skin: '#9ab8b0', eye: '#7affd8', cloth: '#2f3a44', hair: 'none' }, 5.4], shade: ['Your shadow', 'shadows', { kind: 'human', weapon: 0, size: 2, skin: '#1e1628', cloth: '#2a1a3a', hairColor: '#120c1a' }, 7, { mine: true }], image: ['An image of you', 'images of you', { kind: 'human', weapon: 0, size: 2 }, 0, { mine: true, bait: true }],
  beast: ['A huge beast', 'huge beasts', { kind: 'bull', weapon: 1, size: 4, skin: '#5a4ab0', cloth: '#3a2a7a' }, 6], ancient: ['Something ancient', 'ancient things', { kind: 'dragonkin', weapon: 1, size: 4, skin: '#4a2a7a', cloth: '#2a1a4a', wings: 'bat' }, 5.6], deep: ['Something from the deep', 'things from the deep', { kind: 'frog', weapon: 1, size: 4, skin: '#2f6a9a', cloth: '#1f3a5a' }, 5], owl: ['A small companion', 'small companions', { kind: 'owl', weapon: 3, size: 0, cloth: '#7a4ab0' }, 7.5], nightmare: ['A nightmare', 'nightmares', { kind: 'goat', weapon: 0, size: 3, skin: '#3a2050', eye: '#ff5a3c', beard: 'none', cloth: '#1a1024' }, 6.6], soldier: ['A soldier of light', 'soldiers that are not there', { kind: 'human', weapon: 0, size: 2, skin: '#d0b0ff', cloth: '#a06af0', hair: 'none' }, 6],
  hand: ['A hired hand', 'hired hands', { kind: 'orc', weapon: 1, size: 3, cloth: '#6a4630' }, 5.8], fan: ['A fan of yours', 'fans', { kind: 'goblin', weapon: 0, size: 1, cloth: '#e8b83c', hat: 'flowers' }, 7], critter: ['A painted cat', 'painted cats', { kind: 'cat', weapon: 0, size: 1, skin: '#ff7ac8', cloth: '#3fd0e0' }, 7.4], daub: ['A painted monster', 'painted monsters', { kind: 'troll', weapon: 1, size: 4, skin: '#3fc8e0', cloth: '#ff5ca8', hairColor: '#ffe03c', hair: 'long' }, 5.2],
};
/** What somebody looks like who has turned into something else. */
export const formLook = (look, form) => (form ? { kind: form.kind, size: form.size ?? 2, skin: form.skin, cloth: look.cloth, weapon: look.weapon, wings: look.wings, wingColor: look.wingColor } : { ...look, size: 2 });
/** What a helper looks like. mine: the look of the hero it belongs to. */
export const petLook = (sort, mine) => { const [, , look, , more] = PETS[sort] ?? PETS.wolf; if (!more?.mine || !mine) return look; mine = { ...mine, size: 2 }; if (more.mine !== true) { const { hat, face, neck, wings, wingColor, gem, health, bulk, ...kin } = mine; return { ...kin, hat: null, face: null, neck: null, wings: null, ...more.mine }; } return sort === 'shade' ? { ...mine, skin: look.skin, cloth: look.cloth, hairColor: look.hairColor } : mine; };
const WHAT = {
  bolt: (m) => (m.lob ? `Lobs something heavy up to ${m.far} metres. It bursts for ${m.dmg} damage` : `${m.n > 1 ? `Sends ${m.n} bolts that deal` : 'Sends a bolt that deals'} ${m.dmg} damage${m.n > 1 ? ' each' : ''}${m.r ? ' to everything near where it lands' : ''}${m.home ? ' and never lose their way'.replace('lose their', m.n > 1 ? 'lose their' : 'loses its') : ''}`),
  nova: (m) => (m.dmg ? `Hits everything within ${m.r} metres for ${m.dmg} damage` : `Reaches everything within ${m.r} metres`),
  cone: (m) => !m.dmg ? `Reaches everything in front of you, up to ${m.r} metres` : `Hits everything in front of you, up to ${m.r} metres, for ${m.dmg} damage`,
  line: (m) => `Goes through every foe in a line of ${m.far} metres for ${m.dmg} damage`,
  chain: (m) => `Leaps between ${m.n} foes for ${m.dmg} damage each`,
  zone: (m) => `${m.follow ? 'Surrounds you' : 'Marks a circle'} for ${secs(m.time)}${m.dmg ? ` and deals ${num(m.dmg / m.every)} damage a second in it` : ''}${m.heal ? `. Everyone in it heals ${num(m.heal / m.every)} a second` : ''}${m.give ? `. Everyone in it gets ${list(statLine(m.give))}` : ''}`,
  wall: (m) => `Raises a wall ${m.len} metres long for ${secs(m.time)}${m.dmg ? `. It deals ${num(m.dmg / m.every)} damage a second` : ''}`,
  rain: (m) => `Rains down on a wide circle for ${secs(m.time)}. Every blow deals ${m.dmg} damage`,
  again: () => 'Does once more what you used last, at two thirds of its strength',
  home: () => 'Takes you back to the way in, whole again',
  buff: (m) => { const has = [...statLine(m.self ?? {}), m.say, m.shield && `a shield that takes ${m.shield} damage`, m.blocks && `the next ${m.blocks > 1 ? `${m.blocks} hits do` : 'hit does'} nothing to you`, m.next && `your next blow deals ${pct(m.next)} more damage`, m.reflect && 'arrows and bolts fly back at whoever sent them', m.form && `you are ${/^[aeiou]/.test(m.form.name) ? 'an' : 'a'} ${m.form.name}`, m.mount && 'you ride', m.grow < 1 && 'you are tiny', m.hide && 'foes cannot see you', m.free && 'nothing slows you', m.fresh && 'your other abilities are ready at once', m.pulse && 'foes near you are hurt and run', m.grow > 1 && 'you grow huge'].filter(Boolean); return `For ${secs(m.time)}${m.all ? ', for you and friends near you' : ''}: ${list(has)}${m.mount ? '. Use it again to get off. The wait only starts once you are off' : ''}`; },
  heal: (m) => `${m.heal ? `Heals ${m.all ? 'you and friends near you' : 'you'} for ${m.heal}` : m.brew ? `Puts ${m.brew > 1 ? `${m.brew} potions` : 'a potion'} in your belt` : m.mana ? 'Draws power together' : 'Refreshes you'}${m.tick ? ` now and ${m.tick} more every second for ${secs(m.time)}` : ''}${m.cure ? ', and takes away burns, poison and frost' : ''}${m.revive ? ', and brings back friends who were knocked out' : ''}${m.fresh ? ', and makes your other abilities ready at once' : ''}`,
  pet: (m) => { const [one, many, , , more] = PETS[m.pet], n = m.n > 1; return `${n ? `${m.n} ${many}` : one} ${more?.bait ? `${n ? 'draw' : 'draws'} your foes away` : `${n ? 'fight' : 'fights'} beside you`} for ${secs(m.time)}${m.dmg ? `. ${n ? 'Each of them deals' : 'It deals'} ${m.dmg} damage a hit` : ''}`; },
  trap: (m) => `Leaves ${m.n > 1 ? `${m.n} traps` : 'a trap'} on the ground. ${m.n > 1 ? 'Each bursts' : 'It bursts'} for ${m.dmg} damage when a foe comes near`,
  leap: (m) => (m.dmg ? `Leaps up to ${m.far} metres and lands for ${m.dmg} damage` : `Leaps up to ${m.far} metres`),
  rush: (m) => (m.dmg ? `Rushes ${m.far} metres through your foes for ${m.dmg} damage` : `Rushes ${m.far} metres before anything can hit you`),
  blink: (m) => `Takes you ${m.far} metres away in a flash${m.dmg ? ` and hits what is ${m.leave ? 'around the spot you left' : 'there'} for ${m.dmg} damage` : ''}`,
  pad: (m) => `Spins a trampoline of web right under you, which throws you about 9 metres up. In the air, it catches you on the ground below. It stays for ${m.time} seconds, for friends too`,
  hook: (m) => (m.dmg ? `Pulls you to a foe up to ${m.far} metres away. You land for ${m.dmg} damage` : `Shoots a line at a wall, a cliff, a roof or a tree up to ${m.far} metres away, and pulls you there`),
  strike: (m) => (m.dmg ? `Strikes one foe${m.far ? ` up to ${m.far} metres away` : ''} for ${m.dmg} damage` : `Reaches one foe${m.far ? ` up to ${m.far} metres away` : ''}`),
};
/** What a way to move gives all the time, apart from the move itself. */
const always = ({ cool, body, ...m }) => ({ ...m, ...body });
/** An ability in words: what it does here. */
export function describe(id) {
  const m = MOVES.get(id);
  if (!m) return '';
  const out = [];
  if (m.do && m.do !== 'move') {
    out.push(`${WHAT[m.do](m)}.`); if (m.hits) out.push(`It lands ${m.hits} times.`); if (m.late) out.push(`The damage comes ${secs(m.late)} later.`); if (m.do === 'strike' && m.r) out.push(`So does everything within ${m.r} metres of it.`.replace('So does', 'It also hits'));
    if (m.fx) { const text = list(Object.entries(m.fx).map(([k, v]) => FX[k](v))), one = !m.r && (m.do === 'strike' || (m.do === 'bolt' && !m.n)); out.push(`It ${one ? text.replace('foes deal', 'it deals').replace('foes against each other', 'it against its friends').replace('foes together', 'it to you').replace('hurts them', 'hurts it').replaceAll('foes', 'it') : text}.`); }
    if (m.drain) out.push(`${m.share ? 'Friends near you heal' : 'You heal'} by ${m.drain < 1 ? `${pct(m.drain)} of that` : 'as much'}.`);
    if (m.stops) out.push('Arrows and bolts of foes cannot pass.'); if (m.say && m.do !== 'buff') out.push(m.say); if (m.heal && m.brew) out.push(`It also puts ${m.brew > 1 ? `${m.brew} potions` : 'a potion'} in your belt.`); if (m.pay) out.push(`It costs you ${m.pay} health.`); if (m.mana) out.push(`It gives you ${m.mana} mana.`);
    if (m.body) out.push(`Knowing it gives ${list(statLine(m.body))}, all the time.`);
    if (m.self && m.do !== 'buff') out.push(`For ${secs(m.time)} it gives ${list(statLine(m.self))}.`);
  } else {
    const gives = statLine(m.move ? always(m) : m);
    if (m.move && m.say) out.push(m.say); if (gives.length && !m.move) out.push(`Gives ${list(gives)}.`);
    if (m.say && !m.move) out.push(m.say);
    for (const k in FLAGS) if (m[k] && !m.says?.includes(k) && !(m.say && Object.keys(m).filter((q) => FLAGS[q]).length === 1)) out.push(FLAGS[k](m[k], m));
  }
  if (m.move && statLine(always(m)).length) out.push(`Knowing it gives ${list(statLine(always(m)))}, all the time.`);
  if (m.lock) out.push('Lets you lock on to a target with shots and spells.');
  return out.join(' ');
}
/** What it costs to use, in a few words. */
export const costLine = (id) => { const m = MOVES.get(id); return m?.move && m.move !== 'dive' ? (m.move === 'dash' ? 'takes breath' : 'on and off') : m?.do ? [m.mp && `${m.mp} mana`, `ready every ${secs(m.cool)}`].filter(Boolean).join(', ') : ''; };
export const abilityOf = (id) => ABILITIES.get(id);
