// What the abilities of the tree do in play. Each path has 14, in the order of traits.js: start, C1, A1, A2, B1, B2, C2, A3, A4, B3, B4, C3, C4, mastery.
//
// One without `do` always works. It adds to the stats of a hero, which are listed in STATS.
// One with `do` goes on a button. do: the shape it takes (see SHAPES), then its numbers:
//   dmg, heal, shield   how much            n        how many           r      how wide, in metres
//   far                 how far it reaches  time     how long it lasts  every  seconds between blows of something that lasts
//   mp, cool            mana, and seconds before it can be used again
//   el                  what it is made of, which gives its colour (see ELEMENTS)
//   fx                  what it does to foes: { stun, slow, root, fear, blind, weak, burn: seconds, push, pull, lift: metres }
//   self                stats it adds to you for `time` seconds. all: true gives them to friends near you too
// lock: true lets you keep a target in sight.
import { ABILITIES, PATHS } from './traits.js';

export const ELEMENTS = {
  fire: ['#ff7a1c', '#ffe08a'], ice: ['#5cc8ff', '#effbff'], storm: ['#6a8cff', '#e8f0ff'], force: ['#e8b86a', '#fff4d8'], steel: ['#c8d4e8', '#ffffff'], life: ['#5cf08a', '#efffe0'],
  shadow: ['#a04af0', '#f0c8ff'], poison: ['#9ae03c', '#f4ffc0'], rage: ['#ff3c3c', '#ffc0a0'], gold: ['#ffc23c', '#fff6c8'],
};
/** What each stat is called where it is explained. A share is shown in percent. */
export const STATS = {
  hp: ['health'], mp: ['mana'], regen: ['health a second'], mregen: ['mana a second'], armor: ['less damage from every hit'], guard: ['less damage taken', 1], dodge: ['chance that a hit misses you', 1],
  might: ['damage with everything', 1], melee: ['damage with swords and hammers', 1], ranged: ['damage with slingshots and staffs', 1], spell: ['spell damage', 1], crit: ['chance to hit twice as hard', 1],
  first: ['damage to foes that are not hurt yet', 1], finish: ['damage to foes below half health', 1], back: ['damage to foes that are not after you', 1], held: ['damage to foes that are stunned, slowed or held', 1],
  speed: ['speed', 1], jump: ['jump height', 1], push: ['harder shoves', 1], area: ['wider areas', 1], reach: ['reach with swords and hammers', 1], far: ['range', 1], cool: ['shorter waits', 1], quick: ['faster attacks', 1],
  shots: ['more shot with every attack', 0, 1], pierce: ['more foe that every shot goes through', 0, 1], leech: ['health whenever a sword or hammer hits'], killheal: ['health when a foe falls'], hurtheal: ['health back after every hit you take'], thorns: ['damage to whoever hits you up close'],
  petmight: ['damage by your helpers', 1], pethp: ['longer lives for your helpers', 1], healing: ['stronger healing', 1], potion: ['stronger potions', 1], potions: ['more potions in your belt', 0, 1], gold: ['gold found', 1], airjump: ['more jump in the air', 0, 1], thrift: ['mana back after every spell'],
};
export const SHAPES = ['bolt', 'nova', 'cone', 'line', 'chain', 'zone', 'wall', 'rain', 'buff', 'heal', 'pet', 'trap', 'leap', 'rush', 'blink', 'strike'];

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
    { dash: true, say: 'You can dash. If you know how already, two dashes in a row cost less breath.', dashes: 0.3 },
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
    { do: 'strike', dmg: 130, cool: S, el: 'steel', lock: true }],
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
    { eproof: 0.3, say: 'Fire, ice, storms and poison do 30% less damage.' },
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
    { twin: 0.5, say: 'Bolts that you cast bring a second one with half its damage.' },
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
    { eproof: 0.2, say: 'Fire, ice, storms and poison do 20% less damage.' },
    { cool: 0.05 },
    { healing: 0.2 },
    { healing: 0.2 },
    { do: 'zone', heal: 7, r: 4, time: 8, every: 1, here: true, cool: 24, el: 'life' },
    { do: 'bolt', dmg: 22, far: 18, cool: 6, el: 'poison', fx: { burn: 4 } },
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
    { lock: true, guard: 0.05, melee: 0.05 },
    { do: 'buff', time: 12, cool: S, el: 'steel', self: { quick: 0.4, reach: 0.6, melee: 0.35 } }],
  'wpn.ranged': [
    { ranged: 0.1 },
    { ranged: 0.1, far: 0.15 },
    { ranged: 0.14 },
    { ranged: 0.12, far: 0.25, lock: true },
    { quick: 0.12 },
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
    { do: 'bolt', dmg: 20, r: 2.4, far: 16, lob: true, cool: 9, el: 'poison', look: 'flask', fx: { weak: 8, burn: 3 } },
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
    { gold: 0.2, chests: true, say: 'Chests hold a third more gold.' },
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
for (const [id, list] of Object.entries(DATA)) PATHS.get(id).abilities.forEach((a, i) => MOVES.set(a.id, { ...list[i], id: a.id, name: a.name }));
export const works = (id) => MOVES.has(id);

const pct = (v) => `${Math.round(Math.abs(v) * 100)}%`, num = (v) => String(Math.round(v * 10) / 10), secs = (v) => `${num(v)} second${v === 1 ? '' : 's'}`;
export const statLine = (stats) => Object.entries(stats).filter(([k]) => STATS[k]).map(([k, v]) => {
  let [name, share, count] = STATS[k];
  if (count) return v === 1 ? `one ${name.replace('potions', 'potion')}` : `${v} ${name.replace('more jump', 'more jumps').replace('more foe', 'more foes')}`;
  if (v < 0 && name.startsWith('less')) name = name.replace('less', 'more'); // a drawback
  return `${share ? pct(v) : num(v)} ${/^(less|more|longer|stronger|faster|harder|wider|shorter|chance|health|mana|damage to whoever)/.test(name) ? '' : 'more '}${name}`;
});
const list = (parts) => (parts.length < 2 ? parts.join('') : `${parts.slice(0, -1).join(', ')} and ${parts.at(-1)}`);
const FX = { stun: (t) => `stuns for ${secs(t)}`, slow: (t) => `slows for ${secs(t)}`, root: (t) => `holds foes in place for ${secs(t)}`, fear: (t) => `scares foes off for ${secs(t)}`, blind: (t) => `makes foes miss for ${secs(t)}`, weak: (t) => `makes foes take 30% more damage for ${secs(t)}`, silence: (t) => `stops foes from attacking for ${secs(t)}`, burn: (t) => `keeps burning for ${secs(t)}`, push: () => 'shoves foes away', pull: () => 'drags foes together', lift: () => 'throws foes into the air', taunt: () => 'makes foes come after you' };
const PETS = { wolf: 'A wolf', fox: 'foxes', bear: 'A giant bear', squire: 'A squire', cog: 'A clockwork helper', turret: 'A turret', colossus: 'A clockwork giant' };
const WHAT = {
  bolt: (m) => (m.lob ? `Lobs something heavy up to ${m.far} metres. It bursts for ${m.dmg} damage` : `${m.n > 1 ? `Sends ${m.n} bolts that deal` : 'Sends a bolt that deals'} ${m.dmg} damage${m.n > 1 ? ' each' : ''}${m.r ? ' to everything near where it lands' : ''}${m.home ? ' and never lose their way'.replace('lose their', m.n > 1 ? 'lose their' : 'loses its') : ''}`),
  nova: (m) => (m.dmg ? `Hits everything within ${m.r} metres for ${m.dmg} damage` : `Reaches everything within ${m.r} metres`),
  cone: (m) => `Hits everything in front of you, up to ${m.r} metres, for ${m.dmg} damage`,
  line: (m) => `Goes through every foe in a line of ${m.far} metres for ${m.dmg} damage`,
  chain: (m) => `Leaps between ${m.n} foes for ${m.dmg} damage each`,
  zone: (m) => (m.heal ? `Marks a circle for ${secs(m.time)}. Everyone in it heals ${num(m.heal / m.every)} a second` : `${m.follow ? 'Surrounds you' : 'Covers a circle'} for ${secs(m.time)} and deals ${num(m.dmg / m.every)} damage a second in it`),
  wall: (m) => `Raises a wall ${m.len} metres long for ${secs(m.time)}. It deals ${num(m.dmg / m.every)} damage a second`,
  rain: (m) => `Rains down on a wide circle for ${secs(m.time)}. Every blow deals ${m.dmg} damage`,
  buff: (m) => { const has = [...statLine(m.self), m.say, m.hide && 'foes cannot see you', m.free && 'nothing slows you', m.fresh && 'your other abilities are ready at once', m.pulse && 'foes near you are hurt and run', m.grow && 'you grow huge'].filter(Boolean); return `For ${secs(m.time)}${m.all ? ', for you and friends near you' : ''}: ${list(has)}`; },
  heal: (m) => `Heals ${m.all ? 'you and friends near you' : 'you'} for ${m.heal}${m.tick ? ` now and ${m.tick} more every second for ${secs(m.time)}` : ''}${m.cure ? ', and takes away burns, poison and frost' : ''}${m.revive ? ', and brings back friends who were knocked out' : ''}${m.fresh ? ', and makes your other abilities ready at once' : ''}`,
  pet: (m) => `${m.n > 1 ? `${m.n} ${{ fox: 'foxes', squire: 'squires' }[m.pet]} fight` : `${PETS[m.pet]} fights`} beside you for ${secs(m.time)}. ${m.n > 1 ? 'Each of them deals' : 'It deals'} ${m.dmg} damage a hit`,
  trap: (m) => `Leaves ${m.n > 1 ? `${m.n} traps` : 'a trap'} on the ground. ${m.n > 1 ? 'Each bursts' : 'It bursts'} for ${m.dmg} damage when a foe comes near`,
  leap: (m) => (m.dmg ? `Leaps up to ${m.far} metres and lands for ${m.dmg} damage` : `Leaps up to ${m.far} metres`),
  rush: (m) => (m.dmg ? `Rushes ${m.far} metres through your foes for ${m.dmg} damage` : `Rushes ${m.far} metres before anything can hit you`),
  blink: (m) => `Jumps ${m.far} metres in a flash and hits what is there for ${m.dmg} damage`,
  strike: (m) => (m.dmg ? `Strikes one foe${m.far ? ` up to ${m.far} metres away` : ''} for ${m.dmg} damage` : 'Reaches one foe'),
};
/** An ability in words: what it does here. */
export function describe(id) {
  const m = MOVES.get(id);
  if (!m) return '';
  const out = [];
  if (m.do) {
    out.push(`${WHAT[m.do](m)}.`);
    if (m.fx) { const text = list(Object.entries(m.fx).map(([k, v]) => FX[k](v))); out.push(`It ${text}.`); }
    if (m.drain) out.push(m.share ? 'Friends near you heal by as much.' : 'You heal by as much.');
    if (m.self && m.do !== 'buff') out.push(`For ${secs(m.time)} it gives ${list(statLine(m.self))}.`);
  } else {
    const gives = statLine(m);
    if (gives.length) out.push(`Gives ${list(gives)}.`);
    if (m.say) out.push(m.say);
  }
  if (m.lock) out.push('Lets you lock on to a target.');
  return out.join(' ');
}
/** What it costs to use, in a few words. */
export const costLine = (id) => { const m = MOVES.get(id); return m?.do ? [m.mp && `${m.mp} mana`, `ready every ${secs(m.cool)}`].filter(Boolean).join(', ') : ''; };
export const abilityOf = (id) => ABILITIES.get(id);
