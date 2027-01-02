// How everyone moves and sounds when they use an ability, worked out from what it does. One place for heroes, foes and the codex, so that abilities of one kind belong together.
import { MOVES } from '../rules/moves.js';

/** The motions, whose poses are in poses.js. hold: seconds of winding up before it can go off. lead: seconds from letting go until the hands arrive, which is when it happens. stay: seconds until the body is free again.
 * The order is how others are told of them, so new ones go at the end. */
export const ACTS = {
  cast: { hold: 0.1, lead: 0.05, stay: 0.3 }, // a palm pushed out: magic that flies
  toss: { hold: 0.12, lead: 0.06, stay: 0.3 }, // over the shoulder: flasks, rocks, knives
  aim: { hold: 0.12, lead: 0.03, stay: 0.3 }, // along the arm: arrows and bolts
  sweep: { hold: 0.12, lead: 0.06, stay: 0.32 }, // an arm flung across: gusts, sand, fans of blades
  breathe: { hold: 0.16, lead: 0.05, stay: 0.45 }, // chest full, then out with it
  slam: { hold: 0.16, lead: 0.09, stay: 0.36 }, // both hands high, then into the ground
  burst: { hold: 0.14, lead: 0.05, stay: 0.36 }, // curls up, then throws the arms open: magic all around
  roar: { hold: 0.14, lead: 0.04, stay: 0.5 }, // chest out, head up
  raise: { hold: 0.14, lead: 0.08, stay: 0.42 }, // lifts something up, or calls it down
  plant: { hold: 0.14, lead: 0.1, stay: 0.42 }, // kneels, a hand on the ground
  bless: { hold: 0.12, lead: 0.06, stay: 0.42 }, // hands from the heart to everyone
  mend: { hold: 0.1, lead: 0.05, stay: 0.42 }, // a hand on the own chest
  flex: { hold: 0.1, lead: 0.06, stay: 0.4 }, // fists up
  ward: { hold: 0.08, lead: 0.03, stay: 0.36 }, // behind the forearms
  rally: { hold: 0.12, lead: 0.07, stay: 0.45 }, // the weapon high, for everyone to see
  point: { hold: 0.1, lead: 0.04, stay: 0.34 }, // straight at someone: words, looks and curses
  pull: { hold: 0.14, lead: 0.02, stay: 0.32 }, // reaches out, and back with it
  hide: { hold: 0.08, lead: 0.04, stay: 0.3 }, // low, an arm before the face
  spring: { hold: 0.09, lead: 0, stay: 0 }, // gathers the legs. Then the leap or the rush takes over
  strike: { hold: 0.1, lead: 0, stay: 0 }, // draws the weapon back. Then the blow takes over
};
export const ACT_NAMES = Object.keys(ACTS);

const pathOf = (id) => id.split('.').slice(0, 2).join('.');
const near = (m) => m.do === 'strike' && !m.far;
/** What a buff is mostly for: 'hide', 'ward', 'run' or 'flex'. */
export function boonOf(m) {
  const s = m.self ?? {}; if (m.hide) return 'hide'; if (m.grow || m.form || m.next || m.pulse) return 'flex';
  const safe = (s.guard ?? 0) + (s.dodge ?? 0) * 0.5 + (s.armor ?? 0) * 0.05 + (s.thorns ?? 0) * 0.02 + (s.counter ?? 0) * 0.02 + (m.shield || m.blocks || m.reflect || m.noshots || (m.free && !m.self) ? 0.5 : 0), strong = (s.might ?? 0) + (s.melee ?? 0) + (s.ranged ?? 0) * 0.5 + (s.spell ?? 0) + (s.quick ?? 0) + (s.crit ?? 0) + (s.back ?? 0) + ((s.ember ?? 0) + (s.envenom ?? 0)) * 0.1, fast = (s.speed ?? 0) + (s.jump ?? 0);
  return safe >= strong && safe >= fast ? 'ward' : fast > strong ? 'run' : 'flex';
}
/** Which of the motions suits an ability. */
export function actOf(m) {
  const path = pathOf(m.id), { el } = m, thrown = ['blade', 'rock', 'flask', 'net', 'stone'].includes(m.look);
  switch (m.do) {
    case 'bolt': return path === 'wpn.ranged' || (m.fast && el === 'steel') ? 'aim' : thrown && m.n > 2 ? 'sweep' : thrown || m.lob ? 'toss' : 'cast';
    case 'chain': return el === 'steel' || path === 'cra.alchemy' ? 'toss' : 'cast';
    case 'cone': return /breath/.test(m.id) ? 'breathe' : path === 'dex.wings' || (el === 'sound' && !/paint/.test(path)) ? 'burst' : m.hits > 4 ? 'strike' : 'sweep';
    case 'line': return /breath/.test(m.id) ? 'breathe' : el === 'stone' ? 'slam' : path === 'wpn.polearms' ? 'strike' : 'cast';
    case 'nova':
      if (m.spin) return 'strike'; if (path === 'cra.gadgets' || /bomb/.test(m.id)) return 'toss'; if (m.late) return 'raise';
      if (m.far) return m.dmg >= 15 ? 'cast' : 'point'; if (m.fx?.lift) return 'raise'; if (m.fx?.sleep || m.drain && m.share) return 'bless';
      if (el === 'rage' || (el === 'sound' && !/paint/.test(path)) || (!m.dmg && /^(cha|int)\./.test(m.id))) return 'roar';
      return ['force', 'stone', 'steel'].includes(el) && m.dmg > 12 ? 'slam' : 'burst';
    case 'strike': return near(m) ? 'strike' : m.fx?.pull ? 'pull' : path === 'dex.rope-work' || el === 'web' ? 'sweep' : m.late || m.dmg < 15 ? 'point' : 'cast';
    case 'zone': return m.here || (m.stops && !m.far) ? 'plant' : m.follow ? 'burst' : 'cast';
    case 'rain': case 'wall': case 'home': return 'raise';
    case 'trap': return 'plant';
    case 'pet': return m.still ? 'plant' : 'raise';
    case 'heal': return m.all ? 'bless' : 'mend';
    case 'buff': { if (m.form) return 'burst'; if (m.mount) return 'raise'; const kind = boonOf(m); if (kind === 'hide') return 'hide'; if (m.all) return ['rage', 'sound', 'gold', 'force', 'steel'].includes(el) ? 'rally' : 'bless'; return path === 'cra.alchemy' && kind !== 'flex' ? 'mend' : kind === 'run' ? 'spring' : kind; }
    case 'hook': return 'aim';
    case 'pad': return 'plant';
    case 'leap': case 'rush': case 'blink': return 'spring';
    default: return 'cast';
  }
}
/** How a foe does one of its moves, or null if it swings what it holds. move: see rules/foes.js. */
export function foeAct(move, more = {}, weapon = 0) {
  if (move === 'bite') return null; if (move === 'charge') return 'spring'; if (move === 'leap') return more.blink ? 'cast' : null;
  const own = more.id && actOf(MOVES.get(more.id)); if (own && !['spring', 'strike', 'plant'].includes(own) && !(move === 'slam' && own === 'slam')) return own;
  return { shoot: weapon === 3 ? 'cast' : 'toss', pool: 'raise', call: 'roar', ring: 'slam', cone: 'sweep', line: 'slam', boon: 'rally', ward: 'bless', mend: 'bless' }[move] ?? null;
}

// ---------------------------------------------------------------- Sounds: [name, pitch, loudness], see sounds.js
/** What each thing that magic is made of sounds like. */
const VOICES = { fire: 'flare', ice: 'frost', storm: 'zap', force: 'thump', steel: 'clash', life: 'bloom', shadow: 'dark', poison: 'hiss', rage: 'roar', gold: 'glint', water: 'surge', stone: 'quake', light: 'shine', moon: 'lull', sound: 'chord', time: 'warp', mind: 'hum', blood: 'heart', web: 'catch', gravity: 'warp' };
/** The same when a lot of it goes off at once. */
const BLASTS = { fire: ['blaze'], storm: ['storm'], ice: ['nova'], force: ['slam'], stone: ['slam', 0.9], rage: ['roar', 0.85], light: ['nova', 1.25], water: ['surge', 0.75], steel: ['clash', 0.8], gravity: ['slam', 0.7] };
export const voiceOf = (el) => VOICES[el] ?? 'magic';
export const blastOf = (el, gain = 0.8) => { const [name, pitch = 0.8] = BLASTS[el] ?? [voiceOf(el)]; return [name, pitch, gain]; };
/** What it sounds like when it hits someone. */
export const hitSound = (el) => ({ steel: 'hitSword', blood: 'hitSword', force: 'hitPebble', stone: 'hitPebble', fire: 'singe', ice: 'hitIce', storm: 'zap' })[el] ?? 'hitMagic';
/** A swing of each weapon in rules/arms.js, and its blow. */
export const swingOfArm = (i) => ({ 1: ['swingHammer'], 4: ['swingFist'], 5: ['swingHammer', 1.25], 7: ['swingSword', 0.85], 8: ['swingHammer', 1.1], 11: ['swingHammer', 0.85], 13: ['swingHammer', 0.95] })[i] ?? ['swingSword'];
export const blowOfArm = (i) => ({ 1: ['hitHammer'], 4: ['hitFist'], 5: ['hitHammer', 1.25], 8: ['hitHammer', 1.35], 13: ['hitSword', 0.8] })[i] ?? ['hitSword'];
/** What is heard as an ability goes off. */
export function soundOf(m, power = 0) {
  const { el } = m, path = pathOf(m.id), big = (m.dmg ?? 0) >= 18 || power >= 1, own = (gain = 0.8, pitch = 1) => [voiceOf(el), pitch, gain];
  if (path === 'cha.performance' && ['buff', 'heal'].includes(m.do)) return el === 'rage' ? ['thump', 1.2, 1] : ['chord', m.do === 'heal' ? 0.84 : 1, 0.9]; // songs
  if (path === 'cra.alchemy' && m.do === 'buff' && !m.hide) return ['hiss', 1.2, 0.8]; // drunk, and it fizzes
  switch (m.do) {
    case 'bolt': return actOf(m) === 'aim' ? [m.fast ? 'crossbow' : 'bow', 1, 1] : m.look === 'blade' ? ['swingSword', 1.15, 1] : m.lob || m.look === 'rock' ? ['throw', 1, 0.9] : m.look === 'stone' || m.look === 'web' ? ['sling', m.look === 'web' ? 1.25 : 1, 1] : own(0.75, 1.1);
    case 'chain': return el === 'steel' ? ['swingSword', 1.1, 1] : own(1);
    case 'nova': return m.spin ? ['spinning', 1, 1] : m.late ? own(0.6, 0.8) : actOf(m) === 'toss' ? ['throw', 1, 0.8] : big ? blastOf(el) : own(0.8, 0.9);
    case 'cone': case 'line': return m.hits > 1 || actOf(m) === 'strike' ? ['swingSword', 1, 1] : big ? blastOf(el, 0.7) : own();
    case 'strike': return near(m) ? null : path === 'dex.rope-work' || el === 'web' ? ['swingSword', 1.25, 1] : own(0.7);
    case 'wall': return m.stops && ['stone', 'gold', 'force'].includes(el) ? ['rise', 1.2, 0.9] : own(0.9, 0.85);
    case 'zone': case 'rain': return own(0.9, 0.85);
    case 'trap': return ['setup', 1, 0.9];
    case 'pet': return m.still ? ['setup', 0.8, 1] : ['summon', m.big ? 0.75 : 1, 0.8];
    case 'heal': return ['heal', el === 'moon' ? 0.84 : el === 'gold' || el === 'light' ? 1.12 : 1, 0.8];
    case 'buff': { if (m.form) return ['change', 0.8, 1]; if (m.mount) return ['whistle', 1, 0.9]; const kind = boonOf(m); return kind === 'hide' ? ['vanish', 1, 0.9] : kind === 'ward' ? (el === 'steel' ? ['clash', 0.75, 0.8] : ['dome', el === 'stone' || el === 'force' ? 0.75 : 1, 0.8]) : kind === 'run' ? ['dash', 1.15, 0.5] : own(0.8); }
    case 'leap': return ['jump', 0.7, 1.4];
    case 'rush': return ['dash', 1, 0.8];
    case 'hook': return ['swingSword', 1.45, 1];
    case 'pad': return ['setup', 1.5, 0.7];
    case 'blink': return ['blink', 1, 0.9];
    case 'home': return ['summon', 0.85, 0.8];
    default: return null;
  }
}
