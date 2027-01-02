// Fights on paper: how long a hero of each level takes for a pack of their own level, and how much health it costs them.
// For several kinds of heroes, against every small foe. `node tools/fights.mjs` prints a table. Run it after any change to what abilities or foes are worth. test/fights.test.js holds the limits.
import { PATHS } from '../src/rules/traits.js';
import { MOVES } from '../src/rules/moves.js';
import { NODES, wayTo } from '../src/rules/tree.js';
import { ARMS } from '../src/rules/arms.js';
import { canLearn, derive, learn, levelOf, newHero } from '../src/rules/hero.js';
import { FOE_IDS, foeById } from '../src/rules/foes.js';
import { WAYS, hasteOf, healthOf, hurtsOf, loadoutOf } from '../src/rules/loadout.js';
import { sortOf } from '../src/rules/hits.js';
import { BLIND, FORGETS, OPENED, WEARS, usedTo, overDistance, critOf, exposed, quickOf, tapered } from '../src/rules/might.js';
import { DEFENCES, GUARDED, WARDED, coolOf, breaksGuard, defenceOf, wardOf } from '../src/rules/defences.js';
import { COMBOS } from '../src/art/shape.js';

/** What each kind of hero learns, path after path: the first eight of each, then the rest. */
export const BUILDS = {
  sword: 'wpn.melee str.might con.armor str.fury con.regeneration dex.power-moves con.endurance', hammer: 'str.might str.giant-blood con.armor con.mitigation str.fury con.endurance', fists: 'wpn.unarmed dex.reaction con.blood con.regeneration dex.power-moves str.fury',
  archer: 'wpn.ranged dex.precision dex.mobility dex.reaction con.endurance wpn.throwing', fire: 'mag.fire int.arcana mag.storm con.regeneration int.spellshaping mag.stone', ice: 'mag.ice con.armor mag.water int.arcana con.endurance mag.moon', shadow: 'mag.shadow mag.mind con.blood int.arcana con.venom cha.fear', healer: 'mag.growth con.regeneration mag.light con.mitigation wis.medicine int.arcana',
  wide: 'dex.mobility wpn.melee mag.fire con.regeneration str.might wis.survival int.tactics cha.fear mag.ice con.armor dex.precision wpn.ranged',
};
const HURTS = [1, 1.2, 1.9], FEW = 8;
const HOLDS = { stun: 9, sleep: 4, fear: 7, charm: 11, silence: 7, root: 4, soft: 4, blind: 5, slow: 2, weak: 3, lift: 8 };
/** A hero of this kind who has just reached a level. */
export function heroAt(build, level) {
  const hero = { ...newHero(build, { kind: 'fox' }), xp: 1e6, earned: 1e6 }, paths = (BUILDS[build] ?? build).split(' ').filter((id) => PATHS.has(id)).map((id) => PATHS.get(id)), most = build === 'wide' ? [3, 6, 14] : [FEW, 14];
  for (const top of most) for (const p of paths) {
    for (const id of wayTo([p.abilities[0].id])) if (levelOf(hero) < level) learn(hero, NODES.get(id));
    for (let n = p.abilities.filter((a) => hero.owned.includes(a.id)).length; n < top && levelOf(hero) < level; n++) { const can = p.abilities.filter((a) => canLearn(hero, a)).sort((a, b) => a.tier - b.tier); if (!can.length || !learn(hero, can[0])) break; }
  }
  // on the buttons: what does most
  const good = hero.owned.filter((id) => { const m = MOVES.get(id); return m?.do && !m.move; }), worth = (id) => { const m = MOVES.get(id); return ((m.dmg ?? 0) * (m.hits ?? 1) * (['nova', 'cone', 'line', 'chain', 'zone', 'rain'].includes(m.do) ? 2 : 1) + (m.heal ?? 0) * 0.7 + (m.shield ?? 0) * 0.7 + (m.do === 'buff' ? 25 : 0) + (m.do === 'pet' ? (m.dmg ?? 0) * (m.n ?? 1) * 8 + 15 : 0) + Object.entries(m.fx ?? {}).reduce((n, [k, v]) => n + (HOLDS[k] ?? 0) * Math.min(v, 8), 0) * (MANY[m.do] ?? 1)) / Math.max(4, m.cool ?? 8); };
  hero.slots = good.sort((a, b) => worth(b) - worth(a)).slice(0, 6); return hero;
}
const SMALL = FOE_IDS.filter((id) => !foeById(id).big && !foeById(id).boss), MANY = { nova: 2, cone: 1.7, line: 1.6, chain: 2, zone: 1.7, rain: 1.7, wall: 1.3, trap: 1.3 };
const KITES = 2; // how fast somebody gets away on foot while shooting, all in all
const STOPS = ['stun', 'lift', 'fear', 'silence', 'sleep', 'charm'], AREA = ['nova', 'cone', 'line', 'chain', 'zone', 'rain', 'wall', 'trap', 'leap'];
/**
 * One fight, worked out step by step without luck. foes: kinds. at: their level. heroes: how many fight side by side, all alike.
 * dodges: the share of blows that a player gets out of the way of. Returns { time, lost }: seconds, and how much of all their health the heroes were down at the worst moment, which can be more than one.
 */
export function fight(hero, foes, at, { heroes = 1, dodges = 0.6, way = 0, most = 120 } = {}) {
  const s = derive(hero), arm = ARMS[s.weapon], combo = COMBOS[s.weapon], sort = arm.far ? 'ranged' : 'melee', buffs = new Map(), stat = (k) => { let v = s[k] ?? 0; for (const b of buffs.values()) v += b.self?.[k] ?? 0; return v; }, dt = 0.05, distant = arm.far; let t = 0, lost = 0, peak = 0, hidden = 0, blocks = 0, shield = 0, next1 = 0, pets = [];
  const list = foes.map((kind) => {
    const k = loadoutOf(kind, at, way), f = foeById(kind), moves = [...f.moves, ...k.moves].filter((m) => m[1] > 0), born = f.moves.filter((m) => m[1] > 0), learned = k.moves.filter((m) => m[1] > 0), mean = (l, i) => l.reduce((n, m) => n + m[i], 0) / l.length, mix = (i) => (learned.length ? 0.4 * mean(moves, i) + 0.6 * mean(learned, i) : mean(born, i)), hp = healthOf(kind, at, heroes, way);
    return { kind, hp, all: hp, near: !f.far && !f.moves.some((m) => m[0] === 'shoot'), gap: distant ? 15 : 2, throws: learned.length ? 0.6 * learned.filter((m) => m[4] >= 8).length / learned.length : 0, inured: 0, pace: f.speed * (1 + k.pace), hits: mix(1) * hurtsOf(kind, at, way, heroes), every: mix(2) + 0.45 + mix(3) / (1 + k.quick + hasteOf(at, heroes)), t: 1, fx: {}, firm: f.boss ? 0.25 : f.big ? 0.45 : 1, def: defenceOf(kind, at), defT: 0.8, guard: 0, shell: 0 };
  });
  /* a hero with shots keeps away from those who only fight up close */ const held = (f) => STOPS.some((k) => f.fx[k] > 0) || f.fx.root > 0 || f.fx.slow > 0;
  /** One blow on one foe. area: cannot be dodged. breaks: gets through a guard. */
  function land(f, base, kind, { area, breaks, pet, tick } = {}) {
    if (f.hp <= 0) return; let extra = 0; if (!pet && distant) base *= overDistance(Math.min(16, f.near ? f.gap : 9), stat('far')); if (!pet) { extra = stat('might') + stat(kind); if (f.hp >= f.all * 0.98) extra += stat('first'); if (f.hp < f.all / 2) extra += stat('finish'); if (held(f)) extra += stat('held'); if (lost > s.hp / 2) extra += stat('grit'); extra += stat('revenge') * 0.6; if (hidden > 0) extra += stat('back'); }
    const burst = pet || tick ? 0 : next1; if (burst) next1 = 0; let d = heroes * base * (1 + tapered(extra) + burst) * (pet ? 1 : 1 + 0.03 + critOf(stat('crit'))) * (f.fx.weak > 0 ? 1.3 : 1) * (exposed(f.fx) ? OPENED : 1);
    if (f.shell > 0) { f.shell -= heroes; d *= 1 - WARDED; } else if (f.guard > 0 && !tick) { if (breaks) f.guard = 0; else d *= 1 - GUARDED; } else if (f.ready && !area && !tick && !held(f)) { f.ready = false; d = 0; }
    f.hp -= d; f.fx.sleep = 0; if (f.hp <= 0) lost = Math.max(0, lost - stat('killheal'));
  }
  const alive = () => list.filter((f) => f.hp > 0), spread = (n, run) => { const l = alive(); for (let i = 0; i < l.length && n > 0.05; i++, n--) run(l[i], Math.min(1, n)); };
  const cools = hero.slots.map(() => 0), dots = []; let swing = 0, busy = 0, mp = s.mp;
  while (alive().length && t < most) {
    t += dt; busy -= dt; hidden -= dt; mp = Math.min(s.mp, mp + s.mregen * dt); for (const [id, b] of buffs) if ((b.left -= dt) <= 0) buffs.delete(id);
    for (const d of dots) if ((d.left -= dt) > 0 && (d.beat -= dt) <= 0) { d.beat = d.every; if (d.pulse) spread(d.many, (f, k) => land(f, d.dmg * k, d.sort, { area: true, tick: true, pet: d.pet })); if (d.fx) spread(d.many, (f) => affect(f, d.fx)); if (d.heal) lost = Math.max(0, lost - d.heal); }
    for (const p of pets) { p.left -= dt; if (p.left > 0 && p.dmg && (p.beat -= dt) <= 0) { p.beat = p.big ? 1.9 : 1.25; const a = alive(); if (a[0]) land(a[(p.i ?? 0) % a.length], p.dmg, 'pet', { pet: true }); } } pets = pets.filter((p) => p.left > 0);
    if (busy <= 0) {
      const i = hero.slots.findIndex((id, n) => { const m = MOVES.get(id); if (!m || cools[n] > t || (m.mp ?? 0) > mp || (m.pay && lost > s.hp * 0.5)) return false; return m.dmg || m.fx || m.self || m.shield || m.blocks || m.next || m.hide || m.pulse || m.pet || (m.heal && lost > m.heal * 0.8); });
      if (i >= 0) {
        const m = MOVES.get(hero.slots[i]), many = MANY[m.do] ?? (m.r > 2 ? 1.5 : 1), kind = sortOf(m), dmg = (m.dmg ?? 0) * s.scale; cools[i] = t + (m.cool ?? 0) * (1 - Math.min(0.6, stat('cool'))) + 0.5; mp -= m.mp ?? 0; busy = 0.5; lost += m.pay ?? 0;
        if (m.do === 'pet') for (let n = 0; n < (m.n ?? 1); n++) pets.push({ i: n, dmg: dmg * (1 + stat('petmight')), left: Math.min(m.time ?? 10, 25) * (1 + stat('pethp')), beat: 0.8, big: m.big });
        else if (m.every && m.time) dots.push({ left: Math.min(m.time, 5), beat: 0.2, every: m.every, dmg: dmg * 0.7, sort: kind, many, pulse: !!m.dmg, fx: m.fx, heal: m.heal });
        else { for (let n = 0; n < (m.hits ?? (m.n > 1 && m.do !== 'chain' ? 1 + (m.n - 1) * 0.5 : 1)); n++) if (m.dmg) spread(many, (f, k) => land(f, dmg * k * 0.85, kind, { area: AREA.includes(m.do), breaks: breaksGuard(m.fx) })); if (m.fx) spread(many, (f) => affect(f, m.fx)); if (m.drain) lost = Math.max(0, lost - dmg * m.drain); }
        if (m.pulse) dots.push({ left: m.time, beat: 0.2, every: m.pulse.every, dmg: m.pulse.dmg * s.scale, sort: 'spell', many: 2, pulse: true, fx: m.pulse.fx });
        if (m.self) buffs.set(m.id, { self: m.self, left: m.time ?? 5 }); if (m.give) buffs.set(m.id, { self: m.give, left: m.time ?? 5 }); if (m.shield) shield = Math.max(shield, m.shield); if (m.blocks) blocks = Math.max(blocks, m.blocks); if (m.next) next1 = m.next; if (m.hide) hidden = m.time; if (m.reflect) buffs.set(m.id, { self: { dodge: 0.3, ...m.self }, left: m.time });
        if (m.heal) { if (m.tick) dots.push({ left: m.time, beat: 0, every: m.time / m.tick, heal: m.heal * (1 + stat('healing')) / (m.every ? 1 : 1), many: 1 }); else lost = Math.max(0, lost - m.heal * (1 + stat('healing'))); }
      } else {
        const c = combo[swing], charges = s.charge && swing === 2, k = charges ? 2.3 * (1 + stat('heavy')) : 1; busy = (c.windup + c.active + c.recover * 0.35) / (1 + quickOf(stat('quick'))) + (charges ? 0.9 / (1 + stat('quickcharge')) : 0);
        spread(arm.far ? 1 + (stat('pierce') ? 0.5 : 0) + (stat('shots') ? 0.4 : 0) : charges || swing === 2 ? 1.8 : 1.3 + stat('reach') * 0.5, (f, q) => { land(f, s.damage * HURTS[swing] * k * q * 0.85, sort, { breaks: charges }); if (s.envenom || s.ember) affect(f, { burn: Math.max(s.envenom ?? 0, s.ember ? 2 : 0) }); if (s.daze) affect(f, { stun: s.daze }); }); lost = Math.max(0, lost - stat('leech')); swing = (swing + 1) % 3;
      }
    }
    let n = 0; const friends = pets.length, sick = alive();
    for (const f of sick) {
      for (const k in f.fx) f.fx[k] = Math.max(0, f.fx[k] - dt); if (f.fx.burn > 0 && (f.burnt = (f.burnt ?? 0) + dt) > 0.5) { f.burnt = 0; land(f, 3 * s.scale, 'spell', { tick: true, area: true, pet: true }); }
      const stopped = STOPS.some((k) => f.fx[k] > 0) || (f.fx.root > 0 && (arm.far || !f.near ? false : f.fx.root % 1 > 0.5)); f.guard -= dt; f.inured = Math.max(0, f.inured - dt * FORGETS);
      if (f.fx.charm > 0 && sick.length > 1 && (f.charmT = (f.charmT ?? 0) + dt) > f.every) { f.charmT = 0; land(sick.find((q) => q !== f), f.hits * 2.2, 'pet', { pet: true }); }
      if (f.def && !stopped && (f.defT -= dt) <= 0) { const d = DEFENCES[f.def]; f.defT = coolOf(f.def, at); if (f.def === 'guard') f.guard = d.time; else if (f.def === 'ward') f.shell = wardOf(f.kind); else f.ready = true; }
      if (stopped || hidden > 0) continue;
      if (distant && f.near) { const fast = at > 1 && !held(f) ? Math.max(f.pace, Math.min(f.pace * 2, 7.2)) : f.pace; f.gap -= ((f.gap > 3.5 ? fast : f.pace) * (f.fx.slow > 0 ? 0.5 : 1) - KITES) * dt; if (f.gap > 1.5) { if (f.gap < 13) f.t -= dt * f.throws; if (f.t > 0) continue; } }
      f.t -= dt * (f.fx.slow > 0 ? 0.6 : 1); if (f.t > 0) continue; f.t += f.every; n++; if (friends) pets[n % friends].left -= f.hits / 25; if (distant && f.near && f.gap < 2) f.gap = 3.5;
      let d = f.hits * (f.fx.soft > 0 ? 0.5 : 1) * (f.fx.blind > 0 ? 1 - BLIND : 1) * Math.max(0.15, 1 - stat('guard') - (friends ? stat('petguard') : 0)) / (1 + Math.min(4, friends) * 0.5); if (blocks > 0 && d * (1 - dodges) > 1) { blocks -= 1 - dodges; continue; }
      d = Math.max(1, d - stat('armor')) * (1 - dodges) * (1 - Math.min(0.75, stat('dodge'))) / heroes; const took = Math.min(shield, d); shield -= took; lost += d - took; if (f.near && stat('thorns')) land(f, stat('thorns') * (1 - dodges), 'pet', { pet: true });
    }
    peak = Math.max(peak, lost); lost = Math.max(0, lost - stat('regen') * dt);
  }
  function affect(f, fx) { for (const [k, v] of Object.entries(fx)) { if (k === 'push' || k === 'pull') { if (k === 'push') f.t += Math.min(0.7, v * 0.1) * f.firm; continue; } const to = k === 'venom' || k === 'bleed' ? 'burn' : k; const wears = WEARS.includes(k) ? usedTo(f.inured) : 1; if (wears !== 1 || WEARS.includes(k)) f.inured += v; f.fx[to] = Math.max(f.fx[to] ?? 0, wears * v * (1 + stat('lasting')) * (['weak', 'soft', 'burn', 'venom', 'bleed'].includes(k) ? 1 : f.firm)); } if (breaksGuard(fx)) f.guard = 0; if (fx.silence || fx.weak) f.shell = 0; }
  return { time: t, lost: peak / s.hp };
}
/** The mean over many packs of three. */
export function measure(build, level, more = {}) {
  const hero = heroAt(build, level), all = SMALL.map((id, i) => fight(hero, [id, id, SMALL[(i * 7 + 3) % SMALL.length]], level + (more.above ?? 0), { way: i % WAYS, ...more })), mean = (k) => all.reduce((n, r) => n + r[k], 0) / all.length;
  return { hero, time: mean('time'), lost: mean('lost') };
}
if (import.meta.url === `file://${process.argv[1]}`) {
  const levels = [1, 2, 3, 4, 5, 7, 10, 14, 20], heroes = Number(process.argv[2] ?? 1);
  console.log(`Packs of three, ${heroes} hero${heroes > 1 ? 'es' : ''}: seconds / health lost in percent`); console.log('level'.padEnd(8), ...levels.map((l) => String(l).padStart(9)));
  const sum = levels.map(() => [0, 0]), names = Object.keys(BUILDS);
  for (const b of names) console.log(b.padEnd(8), ...levels.map((l, i) => { const r = measure(b, l, { heroes }); sum[i][0] += r.time; sum[i][1] += r.lost; return `${r.time.toFixed(0)} / ${(r.lost * 100).toFixed(0)}`.padStart(9); }));
  console.log('mean'.padEnd(8), ...sum.map(([a, b]) => `${(a / names.length).toFixed(0)} / ${((b / names.length) * 100).toFixed(0)}`.padStart(9)));
}
