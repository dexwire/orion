// What a clip of an ability shows, worked out from what the ability does: who stands where, and what the hero does when. clip.js plays it.
import { ARMS, giverOf, givenBy, weaponsOf } from '../rules/arms.js';
import { MOVES } from '../rules/moves.js';
import { ABILITIES } from '../rules/traits.js';

const any = (m, keys) => keys.split(' ').some((k) => m[k]);
const DEFENDS = 'armor guard dodge last thorns counter ward aura still eproof shotproof wideproof hurtheal revenge grit cap steady free petguard brace hp bulk regen calm', SPELLS = 'mp spell cool twin lasting thrift mregen castheal far seek area chill killburst';
/** A blow or a shot of the path itself, to show something that makes others better, or a plain spark. */
const sample = (path, fits) => path.abilities.map((a) => MOVES.get(a.id)).find((m) => m && fits(m)) ?? null;
const near = (r) => Math.max(1.5, Math.min(2.6, r * 0.6)), away = (far) => Math.max(2.6, Math.min(4.6, far * 0.6));
/** Three who stand together around a spot ahead. */
const three = (x, r = 2) => [[x, 0], [x + Math.min(1.3, r * 0.6), -Math.min(1.5, r * 0.65)], [x + Math.min(0.9, r * 0.5), Math.min(1.5, r * 0.65)]];
const around = (r) => [[near(r), 0], [-near(r) * 0.55, -near(r) * 0.85], [-near(r) * 0.6, near(r) * 0.8]];

/**
 * { show, foes, time, say, with, arm, start, hurt, block }. show: what happens, see clip.js. foes: where scarecrows stand, in metres in front of the hero and to the side.
 * with: the ability it is shown with, for one that always works. hurt: the share of health the hero begins with. say: the line under the clip. block: something to climb, at [x, height].
 */
export function clipOf(id) {
  const m = MOVES.get(id); if (!m) return null; const a = ABILITIES.get(id), own = weaponsOf(a.path), arm = givenBy(id) ?? (own.length ? own.find((i) => !ARMS[i].by) ?? own[0] : null), is = (show, more = {}) => ({ show, foes: [], time: 3.4, say: '', arm, ...more });
  return m.do ? active(m, is) : always(m, is, a.path, arm);
}
/** The abilities the hero of a clip knows: that one, what it is shown with, and whatever gives them their weapon. */
export const knownFor = (id, plan, arm) => [...new Set([id, plan.with, arm !== null && arm !== undefined && giverOf(arm)].filter(Boolean))];

function active(m, is) {
  const { r = 0, far = 0 } = m;
  switch (m.do) {
    case 'bolt': return is('cast', { foes: r || m.n > 1 ? three(away(far), r || 2.4) : [[away(far), 0]] });
    case 'nova': return is('cast', { foes: far ? three(away(far), r) : around(r) });
    case 'cone': return is('cast', { foes: three(Math.max(1.7, Math.min(3.4, r * 0.55)), r * 0.45) });
    case 'line': return is('cast', { foes: [0.3, 0.6, 0.9].map((k) => [Math.max(1.7, Math.min(8, far) * k), 0]) });
    case 'chain': return is('cast', { foes: [[3.6, 0], [5.6, -1.9], [7.2, 0.9]] });
    case 'strike': return is('cast', { foes: r ? three(far ? away(far) : 1.7, r) : [[far ? away(far) : 1.6, 0]], time: 3 + (m.late ?? 0) });
    case 'zone': case 'rain': return m.stops ? is('guarded', { foes: [[5.5, 0]], time: 4.6 }) : is('cast', { foes: m.here || m.follow ? around(r) : three(away(far), r), hurt: m.heal ? 0.4 : 1, time: 5 });
    case 'wall': return is(m.stops ? 'guarded' : 'cast', { foes: m.stops ? [[Math.min(far, 5) + 3.2, 0]] : [[Math.min(far, 5) + 0.5, 0], [Math.min(far, 5) + 0.5, -1.7], [Math.min(far, 5) + 0.5, 1.7]], time: 4.6 });
    case 'trap': return is('trap', { foes: [[6, 0]], time: 4.6 });
    case 'leap': return is('cast', { foes: m.dmg ? three(Math.min(6, far * 0.75), r) : [], time: 2.8 });
    case 'rush': return is('cast', { foes: m.dmg ? [[Math.min(3, far * 0.4), 0], [Math.min(5, far * 0.7), 0]] : [], time: 2.6 });
    case 'blink': return is('cast', { foes: m.leave ? around(r) : m.dmg || m.fx ? [[Math.min(6, far * 0.7), 0]] : [], time: 2.6 });
    case 'hook': return m.dmg ? is('cast', { foes: [[6.5, 0]], time: 3 }) : is('cast', { block: [7.5, 3.4], time: 3.2 });
    case 'pad': return is('cast', { time: 4.2 });
    case 'again': return is('again', { foes: [[5, 0]], with: 'mag.fire.spark', time: 4, say: 'Shown after Spark, which it does once more' });
    case 'home': return is('home', { time: 3.6 });
    case 'pet': return is('cast', { foes: m.dmg ? [[5, -0.5]] : [], hurt: m.heal ? 0.5 : 1, time: 6 });
    case 'heal': return is('heal', { hurt: 0.35, time: 3.2 });
    case 'move': return { dash: is('dash', { time: 3 }), sneak: is('sneak', { foes: [[5, 0]], time: 4.4 }), glide: is('glide', { time: 3.6 }), fly: is('fly', { time: 4.2 }), dive: is('dive', { foes: three(4.2, 2), time: 2.8 }) }[m.move];
    case 'buff': {
      const s = m.self ?? {}; if (m.pulse) return is('cast', { foes: around(m.pulse.r), time: 4.6 });
      if (m.mount) return is('ride', { time: 5 });
      if (m.hide) return is('ride', { foes: [], time: 4 });
      if (m.reflect || m.noshots || m.shield || m.blocks || s.guard > 0 || s.dodge || s.armor || s.eproof || s.shotproof || s.ward) return s.might || s.melee || s.ranged || s.spell || s.quick || m.next ? is('fight', { foes: [[1.6, 0]], time: 4.6 }) : is('guarded', { foes: [[4.2, 0]], time: 4.6 });
      if (s.thorns || s.counter) return is('guarded', { foes: [[1.8, 0]], time: 4.6 });
      if (s.regen && !s.might) return is('heal', { hurt: 0.4, time: 4 });
      if ((s.speed || s.jump || s.airjump || s.lungs) && !(s.might || s.melee || s.quick || s.ranged || s.spell || m.next)) return is('ride', { time: 4.4 });
      return is('fight', { foes: [[1.6, 0]], time: 4.6 });
    }
    default: return is('cast', { foes: [[2, 0]] });
  }
}
function always(m, is, path, arm) {
  const on = (what) => `Always on. Shown ${what}`, spark = MOVES.get('mag.fire.spark');
  const cast = (s = sample(path, (q) => q.do && q.dmg && ['bolt', 'nova', 'cone', 'line', 'chain', 'strike'].includes(q.do)) ?? spark) => ({ ...active(s, is), with: s.id, say: on(`with ${s.name}`) });
  if (m.charge || any(m, 'heavy quickcharge chargemove brace')) return is('charge', { foes: [[1.7, 0]], arm: arm ?? 0, say: on('with a charged attack') });
  if (m.chargeall) return { ...cast(spark), show: 'chargecast', say: on('with a charged Spark') };
  if (any(m, 'petmight pethp petfx petguard')) { const s = sample(path, (q) => q.do === 'pet' && q.dmg) ?? MOVES.get('wis.beast-bond.best-friend') ?? [...MOVES.values()].find((q) => q.do === 'pet' && q.dmg); return { ...active(s, is), with: s.id, say: on(`with ${s.name}`) }; }
  if (any(m, 'potions potion')) return is('drink', { hurt: 0.35, say: on('with a potion') });
  if (m.healing) { const s = sample(path, (q) => q.do === 'heal') ?? [...MOVES.values()].find((q) => q.do === 'heal' && q.heal); return is('heal', { with: s.id, hurt: 0.35, say: on(`with ${s.name}`) }); }
  if (any(m, 'harvest deft reap longpick spots busyhands regrow')) return is('gather', { say: on('while you gather') });
  if (any(m, 'purse goods sly alms tithe')) return is('pocket', { foes: [[1.3, 0]], say: on('at somebody’s pocket') });
  if (any(m, 'gold hitgold loot haggle chests study killheal killspeed killcool killburst')) return is('finish', { foes: [[1.6, 0]], say: on('when a foe falls') });
  if (m.climb) return is('climb', { block: [3.4, 3.2], time: 3.6, say: on('on a wall') });
  if (m.wings || m.softland || m.lungs || m.swift) return is('fall', { time: 3, say: on('on the way down') });
  if (any(m, 'speed jump airjump breath wade runhit timid') && !any(m, 'might melee ranged spell crit')) return is('run', { time: 3.6, say: on('on the run') });
  if (any(m, 'ranged shots pierce')) return is('fight', { foes: m.pierce ? [[4, 0], [5.6, 0]] : [[5, 0]], arm: arm !== null && ARMS[arm].far ? arm : 2, say: on('with what you shoot') });
  if (any(m, 'melee might crit first finish back held push reach quick leech envenom ember frostbite daze manahit')) return arm === 3 ? cast() : is('fight', { foes: arm !== null && ARMS[arm].far ? [[5, 0]] : [[1.6, 0]], hurt: m.leech ? 0.5 : 1, low: !!m.finish, say: on('with your weapon') });
  if (any(m, DEFENDS)) return is('guarded', { foes: [[any(m, 'thorns counter') ? 1.8 : 4.2, 0]], hurt: m.last ? 0.02 : m.regen || m.grit || m.calm ? 0.4 : 1, fights: !!(m.revenge || m.grit), time: 4.6, say: on('under attack') });
  if (any(m, SPELLS) || m.lock) return cast();
  return is('glow', { say: 'Always on, for friends near you' });
}
