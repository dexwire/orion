// What blows and abilities do, once they are on their way. Everyone near sees them. Only the one who cast them deals the damage, and everyone heals themselves.
import { ELEMENTS, MOVES } from '../rules/moves.js';
import { ARMS, skillWith } from '../rules/arms.js';
import { actOf, blowOfArm, boonOf, hitSound, soundOf, swingOfArm, voiceOf } from '../art/manner.js';
import { breaksGuard } from '../rules/defences.js';
import { hitOf, hitWith, sortOf } from '../rules/hits.js';
import { overDistance } from '../rules/might.js';

const TAU = Math.PI * 2, WAIT = (m) => m.cool ?? 0;
const round = (v) => Math.round(v * 100) / 100;

/** w: the world around, as in game.js: { zone, effects, sound, foes, me, cast(data), pets, friends() } */
export function createPowers(w) {
  const flying = [], fields = [], later = [], { effects, zone } = w;
  const ground = (x, z, y) => zone.floor(x, z, y + 1.2);
  const after = (time, run, mark) => later.push({ time, run, mark });
  const mid = (f) => ({ x: f.x, y: f.y + (f.tall ?? 1.5) * 0.55, z: f.z });

  const hear = (s, at, k = 1) => { if (!s) return; const [name, pitch = 1, gain = 1] = [s].flat(); w.sound(name, at, { pitch, gain: gain * k }); };
  /** Hurts foes, as the hero here. as: what kind of attack it is, see hits.js. path: the path or paths it comes from, for the trials. */
  function strike(foe, base, sort, { fx, el = 'force', from = w.me, drain, share, path, as = hitOf(el, sort), plain, reel, single, full: whole } = {}) {
    const { damage: full, crit } = w.me.power(base, sort, foe), damage = full * (w.me.ails.soft ? 0.75 : 1) * (sort === 'ranged' || sort === 'spell' ? overDistance(Math.hypot(foe.x - w.me.x, foe.z - w.me.z) - foe.r, w.me.stat('far'), foe.kindOf?.world) : 1), more = { ...fx };
    for (const k in more) if (!['push', 'pull', 'lift'].includes(k)) more[k] = round(more[k] * (1 + w.me.stat('lasting')));
    if (reel && more.pull) more.pull = round(Math.min(60, Math.max(0, Math.hypot(foe.x - from.x, foe.z - from.z) - (reel === true ? foe.r + 1.1 : 0.4)) * 2.75 * (reel === true ? 1 : reel))); // all the way, and no farther
    if (el === 'web' && more.root) effects.bind(foe, more.root * (foe.kindOf?.boss ? 0.25 : foe.kindOf?.big ? 0.45 : 1)); if (more.push) more.push = round(more.push * (1 + w.me.stat('push')));
    const ember = w.me.stat('ember'), frost = w.me.stat('frostbite'); if (ember) more.burn = Math.max(more.burn ?? 0, 2); if (frost) more.slow = Math.max(more.slow ?? 0, frost);
    const venom = base > 0 && w.me.stat('envenom'); if (venom) more.venom = Math.max(more.venom ?? 0, venom); if (base > 0 && Math.random() < w.me.stat('daze')) more.stun = Math.max(more.stun ?? 0, 1);
    w.foes.strike(foe, base > 0 ? damage + ember : 0, Object.keys(more).length ? more : null, el, { crit, from, as, path, sort, plain, single, full: whole });
    if (drain) { const got = damage * drain; w.me.heal(got); if (share) w.cast({ k: 'help', heal: round(got), r: 12, at: [round(w.me.x), round(w.me.z)] }); }
    return damage;
  }
  /** A blow of the weapon in hand, on every frame it is out. */
  function blow(me, s, hurts, power) {
    const arm = ARMS[me.weapon], sort = arm.far ? 'ranged' : 'melee', fly = arm.shot, base = me.base.damage * hurts, reach = 1 + me.stat('reach') + Math.max(0, (me.big ?? 1) - 1) * 0.5, el = me.base.el ?? arm.el, as = hitWith(me.weapon, me.base.el ?? arm.el), path = me.weapon === 3 ? skillWith(me.hero, 3)?.path?.id : me.base.stage ? arm.from[0] : undefined;
    if (s.shot) {
      if (me.shot) return; me.shot = true; if (power >= 1) w.deed('full');
      const many = 1 + (me.stat('shots') | 0);
      shoot({ el, look: fly.look, back: fly.back, n: many, spread: many > 1 ? 0.22 * (many - 1) : 0, dmg: (base * (many > 2 ? 0.5 : many > 1 ? 0.62 : 1)) / me.base.scale, sort, far: fly.far * (1 + me.stat('far')), pierce: (me.stat('pierce') | 0) + (fly.pierce ?? 0) + (power >= 1 ? 3 : 0), size: (fly.size ?? 1) * (me.combo === 2 ? 1.3 : 1) + power * 1.1, r: power >= 1 ? 2.2 : 0, speed: fly.v, soft: true, full: power >= 1, path, as });
      w.sound(fly.sound, me); return;
    }
    const swish = swingOfArm(me.weapon); if (!me.shot) { me.shot = true; me.vx += -Math.sin(me.yaw) * s.lunge; me.vz += -Math.cos(me.yaw) * s.lunge; hear([swish[0], (swish[1] ?? 1) * (1 - me.combo * 0.08)], me); if (power >= 1) { w.deed('full'); const at = { x: me.x - Math.sin(me.yaw), y: me.y, z: me.z - Math.cos(me.yaw) }; effects.ring(at, 3.4, el); w.sound('finisher', me); w.cast({ k: 'ring', at: spot(at), r: 3.4, el: 'shadow', s: 'finisher' }); w.shake(0.6); } }
    const r = s.reach * reach * (1 + (power >= 1 ? 0.7 : 0)), arc = power >= 1 ? -1 : s.arc;
    for (const f of w.foes.near(me.x, me.z, r + 2.5)) {
      if (me.struck.has(f)) continue;
      const dx = f.x - me.x, dz = f.z - me.z, d = Math.hypot(dx, dz) || 1e-3, off = d - f.r; if (off > r || Math.abs(f.y - me.y) > 2.2 + f.tall * 0.4) continue;
      if (arc > -1 && off > 0.4 && (-dx * Math.sin(me.yaw) - dz * Math.cos(me.yaw)) / d < arc) continue;
      me.struck.add(f); strike(f, base, sort, { el, path, as, single: power < 1 && me.combo !== 2, full: power >= 1, fx: { push: s.push * (0.8 + power * 2) } }); me.freeze = 0.045 + power * 0.05; w.rumble(0.3 + power * 0.4, 0.4, 70); w.shake(0.16 + power * 0.4); hear(blowOfArm(me.weapon), f);
      const leech = me.stat('leech'); if (leech) me.heal(leech, true); if (me.base.manahit) me.mp = Math.min(me.base.mp, me.mp + me.base.manahit); if (me.has('hitgold') && Math.random() < me.base.hitgold) effects.gold(f, 1);
    }
  }
  const spot = (p) => [round(p.x), round(p.y), round(p.z)];

  /** Sends shots off. Others only see them. */
  function shoot(o) {
    const me = w.me, target = w.target(me, o.far + 2, true), twin = o.sort === 'spell' && me.has('twin') && !o.lob ? 1 : 0, n = (o.n ?? 1) + twin, from = { x: me.x - Math.sin(me.yaw) * 0.6, y: me.y + 1.05, z: me.z - Math.cos(me.yaw) * 0.6 };
    const at = target ? mid(target) : null, yaw = at ? Math.atan2(from.x - at.x, from.z - at.z) : w.camYaw(), flat = at ? Math.hypot(at.x - from.x, at.z - from.z) : 0, up = at ? Math.atan2(at.y - from.y, Math.max(1, flat)) : 0, all = o.home ? w.foes.near(me.x, me.z, o.far).filter((f) => f.hp > 0).sort((a, b) => Math.hypot(a.x - me.x, a.z - me.z) - Math.hypot(b.x - me.x, b.z - me.z)) : [];
    const soft = target && !o.lob && !o.home && !o.seek, wide = o.spread ?? (n > 1 ? 0.18 * (n - 1) : 0), shots = Array.from({ length: n }, (_, i) => { const a = yaw + (n > 1 ? (i / (n - 1) - 0.5) * wide : 0); return { a: round(a), aim: o.home || (o.seek && target) ? (all.length && o.home ? all[i % all.length] : target)?.id : soft && i === Math.floor(n / 2) ? target.id : undefined, half: twin && i === n - 1 }; });
    const v = o.speed ?? (o.fast ? 46 : 24), d = { k: 'shots', p: spot(from), up: round(up), v, el: o.el, look: o.look, size: round(o.size ?? 1), s: o.s ?? (o.look && ARMS[w.me.weapon].shot?.sound), far: round(o.far), list: shots.map((s) => [s.a, s.aim ?? 0]), lob: o.lob ? round(at ? flat : o.far * 0.6) : 0, r: o.r ?? 0, ...(o.lob && at && { h: round(at.y - from.y) }), ...(soft && { g: 1 }), ...(o.soft && { w: 1 }), ...(o.back && o.look === 'rang' && { back: 1 }) };
    launch(d, { ...o, shots }, w.me); w.cast(d);
  }
  function launch(d, mine, who) { // who: whoever sent it off, for what comes back to them
    d.list.forEach(([a, aim], i) => {
      const s = { x: d.p[0], y: d.p[1], z: d.p[2], a, v: d.v, el: d.el, far: d.far, gone: 0, aim, gentle: d.g, small: d.w, r: d.r, size: d.size, look: d.look, model: effects.flying.make(d.look, d.el, d.size), hit: new Set(), mine: mine ? { ...mine, dmg: mine.dmg * (mine.shots[i].half ? 0.5 : 1) } : null, pierce: mine?.pierce ?? 0, spin: d.look === 'blade' || d.look === 'rock' || d.look === 'flask', back: d.back ? who : null };
      if (d.lob) { const t = Math.max(0.35, d.lob / 17); s.vy = 9 * t + (d.h ?? -0.6) / t; s.vx = -Math.sin(a) * (d.lob / t); s.vz = -Math.cos(a) * (d.lob / t); s.lob = true; }
      else { s.vx = -Math.sin(a) * Math.cos(d.up) * d.v; s.vz = -Math.cos(a) * Math.cos(d.up) * d.v; s.vy = Math.sin(d.up) * d.v; }
      flying.push(s);
    });
  }
  function burstAt(at, r, dmg, sort, el, fx, more = {}) { // around a point, as the hero here
    r *= 1 + w.me.stat('area');
    for (const f of w.foes.near(at.x, at.z, r + 2.5)) if (Math.hypot(f.x - at.x, f.z - at.z) - f.r < r && Math.abs(f.y - at.y) < 4) strike(f, dmg, sort, { fx, el, from: at, ...more });
    return r;
  }
  /** plain: of a leap and the like, which raises dust and does not shine. */
  const spread = (at, r, el, plain) => (plain ? effects.land(at, r) : effects.ring(at, r, el));
  const show = (at, r, el, sound = null, plain = false, top = false) => { spread(at, r, el, plain); if (top) effects.spectacle.grand(at, r, el); hear(sound, at); w.cast({ k: 'ring', at: spot(at), r: round(r), el, s: sound, ...(plain && { q: 1 }), ...(top && { t: 1 }) }); };
  /** Whether it is one of the few that one waits long for, and made of magic. */
  const top = (m) => WAIT(m) >= 60 && !['steel', 'force', 'rage', 'stone', 'web'].includes(m.el);

  function field(d, mine) {
    const y = d.y ?? ground(d.x, d.z, w.me.y), f = { ...d, y, left: d.time, beat: 0, mine, spots: d.len ? Array.from({ length: Math.ceil(d.len / 1.5) }, (_, i, all = Math.ceil(d.len / 1.5)) => { const o = ((i + 0.5) / all - 0.5) * d.len; return { x: d.x + Math.cos(d.yaw) * o, z: d.z - Math.sin(d.yaw) * o }; }) : null };
    f.marks = (f.spots ?? [f]).map((s) => effects.circles.add(s.x, s.z, ground(s.x, s.z, y), f.spots ? 1 : d.r, ELEMENTS[d.el], 1)); f.age = 0; if (d.el === 'web') effects.web(f, d.r, d.time); if (!(f.stops && f.spots)) effects.spectacle.field(f); if (d.orbit) f.stones = Array.from({ length: d.orbit }, () => effects.flying.make('rock', d.el, 0.55)); if (f.stops && f.spots) { for (const s of f.spots) s.y = ground(s.x, s.z, y); f.rocks = effects.wall(f.spots, d.yaw, d.el === 'stone' ? 'rock' : 'stake'); for (const s of f.spots) effects.puff({ x: s.x, y: s.y + 0.2, z: s.z }, 4, 2, 0.3); } fields.push(f);
  }
  /** An ability of the hero here goes off. power: how far it was charged, 0 to 1. */
  function cast(m, power, again) {
    const me = w.me; if (again && me.hp <= 0) return;
    if (!again) {
      const path = MOVES.has(m.id) && m.id.split('.').slice(0, 2).join('.'); if (path && w.foes.near(me.x, me.z, 22).length) w.deed(`use.${path}`); if (power >= 1) w.deed('full'); if (m.mp) w.deed('mana', m.mp);
      if (m.pay) { const pay = Math.min(m.pay, me.hp - 1); me.hp -= pay; w.text(me, `-${Math.round(pay)}`, '#ff8a7a'); } if (m.mana) me.mp = Math.min(me.base.mp, me.mp + m.mana); if (m.brew) { const was = me.potions; me.potions = Math.max(was, Math.min(me.base.potions, was + m.brew)); }
      if (m.do !== 'again' && m.do !== 'home') me.before = m; for (let i = 1; i < (m.hits ?? 1); i++) after(i * 0.14, () => cast(m, power, true));
    }
    const big = 1 + 0.35 * power, dmg = (m.dmg ?? 0) * me.base.scale * (1 + 1.3 * power) * (power >= 1 ? 1 + me.stat('heavy') : 1), el = m.el, sort = sortOf(m);
    const far = (m.far ?? 0) * (1 + me.stat('far') + (el === 'web' ? me.stat('silk') : 0)), t = w.target(me, Math.max(far, 6), !!far && !['leap', 'rush', 'blink'].includes(m.do) && !(m.do === 'hook' && !m.dmg)), aimed = () => { if (t && Math.hypot(t.x - me.x, t.z - me.z) < far + 3) return { x: t.x, y: t.y, z: t.z }; const d = Math.min(far, 7), a = w.camYaw(), at = { x: me.x - Math.sin(a) * d, z: me.z - Math.cos(a) * d }; return { ...at, y: ground(at.x, at.z, me.y) }; };
    const path = m.id.split('.').slice(0, 2).join('.'), as = hitOf(m.el, sort), run = { fx: m.fx, el, drain: m.drain, share: m.share, path, as, full: power >= 1, reel: m.reel || (m.gather && 1.01), plain: m.plain || ['leap', 'rush', 'blink'].includes(m.do) };
    // Heard here, and told to others with the first thing that they see of it
    let said = soundOf(m, power); hear(said, me, again ? 0.6 : 1); const tell = (d) => { if (said && !d.s) d.s = said; said = null; w.cast(d); };
    if (m.self && m.do !== 'buff') me.buff(m.id, m.self, m.time);
    switch (m.do) {
      case 'bolt': shoot({ ...m, full: power >= 1, s: said, path, as, dmg, sort, el, far: far || 20, r: (m.r ?? (power >= 1 ? 1.8 : 0)) * big, size: (m.look === 'rock' ? 1 : 1.15) + power * 0.8, pierce: (sort === 'ranged' ? me.stat('pierce') | 0 : 0) + (power >= 1 && !m.r ? 2 : 0), seek: me.has('seek') }); said = null; break;
      case 'nova': { const at = m.far ? aimed() : { x: me.x, y: me.y, z: me.z }, go = () => { const r = burstAt(at, m.r * big, dmg, sort, el, m.fx, run); spread(at, r, el, m.plain); if (top(m)) effects.spectacle.grand(at, r, el); if (m.late) hear(['boom', 1, 0.8], at); tell({ k: 'ring', ...(m.plain && { q: 1 }), ...(top(m) && { t: 1 }), at: spot(at), r: round(r), el, s: m.late ? ['boom', 1, 0.8] : said ?? 0 }); w.shake(m.dmg ? 0.35 + power * 0.3 : 0.1); }; if (m.late) { const mark = effects.circles.add(at.x, at.z, at.y, m.r, ELEMENTS[el], 1); after(m.late, () => { mark.end(); go(); }, mark); } else go(); break; }
      case 'cone': case 'line': {
        const reach = (m.do === 'cone' ? m.r : far) * big * (m.do === 'cone' ? 1 + me.stat('area') : 1), sx = -Math.sin(me.yaw), sz = -Math.cos(me.yaw);
        for (const f of w.foes.near(me.x, me.z, reach + 2.5)) { const dx = f.x - me.x, dz = f.z - me.z, ahead = dx * sx + dz * sz, side = Math.abs(dx * sz - dz * sx); if (ahead < -0.6 || ahead - f.r > reach || Math.abs(f.y - me.y) > 3.5) continue; if (m.do === 'cone' ? side - f.r > 0.9 + ahead * 0.75 : side - f.r > (m.wide ?? 0.9) * big) continue; strike(f, dmg, sort, run); }
        const d = { k: 'fan', p: spot(me), a: round(me.yaw), r: round(reach), el, line: m.do === 'line' ? 1 : 0 }; fan(d); tell(d); w.shake(0.3); break;
      }
      case 'chain': { let at = mid(me), last = t && Math.hypot(t.x - me.x, t.z - me.z) < far + 2 ? t : w.foes.closest(me.x, me.z, far); const hit = new Set(), points = [spot(at)]; for (let i = 0; last && i < m.n + (power >= 1 ? 2 : 0); i++) { hit.add(last); points.push(spot(mid(last))); { const o = last; after(i * 0.07, () => w.sound(hitSound(el), o, { gain: 0.8 })); } strike(last, dmg, sort, run); at = last; last = w.foes.closest(at.x, at.z, 8, hit); } if (points.length < 2) points.push([round(me.x - Math.sin(me.yaw) * 6), round(me.y + 1), round(me.z - Math.cos(me.yaw) * 6)]); const d = { k: 'arc', points, el }; arcs(d); tell(d); break; }
      case 'strike': {
        const near = !m.far, f = near ? w.foes.front(me, 3.2 + me.stat('reach')) : t && Math.hypot(t.x - me.x, t.z - me.z) < far + 2 ? t : null; me.freeze = near ? 0.06 : 0;
        if (near) { const a = Math.sin(me.yaw), c = Math.cos(me.yaw); if (f) me.yaw = Math.atan2(me.x - f.x, me.z - f.z); me.vx -= a * 5; me.vz -= c * 5; me.combo = 2; me.attackTime = 0.13; me.shot = true; me.struck = new Set(w.foes.all()); hear(swingOfArm(me.weapon), me, 0.9); }
        if (!f) { if (!near) { w.say('No target near enough.'); if (again) break; me.cool[m.id] = Math.min(me.cool[m.id], 0.8); me.mp = Math.min(me.base.mp, me.mp + (m.mp ?? 0)); } break; }
        if (m.rob && !again) w.finds?.rob(f);
        if (m.r || m.late) { const land = () => { if (!w.foes.get(f.id)) return; const at = { x: f.x, y: f.y, z: f.z }; if (f.hp > 0) strike(f, dmg, sort, run); if (m.r) { for (const o of w.foes.near(at.x, at.z, m.r + 2)) if (o !== f && Math.hypot(o.x - at.x, o.z - at.z) - o.r < m.r) strike(o, dmg * 0.7, sort, { fx: m.fx, el, from: at, path, as }); } show(at, m.r ?? 1.8, el, m.late ? 'boom' : null, false, top(m)); }; if (m.late) { effects.lift(f, el); f.shown = 5; after(m.late, land); } else land(); } else strike(f, dmg, sort, { ...run, single: !breaksGuard(m.fx) });
        if (!m.late && dmg > 0) { w.sound(near && ['force', 'rage', 'gold'].includes(el) ? 'hitFist' : hitSound(el), f); if (near && !m.hits && !['steel', 'force', 'rage'].includes(el)) hear([voiceOf(el), 1.1, 0.6], f); } const d = { k: 'arc', s: near ? hitSound(el) : 0, points: [near ? spot(mid(f)) : [round(me.x - Math.sin(me.yaw) * 0.5), round(me.y + 1.2), round(me.z - Math.cos(me.yaw) * 0.5)], spot(mid(f))], el, big: 1, ...(el === 'web' && { foe: f.id }) }; arcs(d, me); tell(d); if (el === 'storm') effects.bolt(f, 1, 'storm'); w.shake(0.3); break;
      }
      case 'zone': case 'rain': case 'wall': {
        const at = m.here || m.follow ? { x: me.x, y: me.y, z: me.z } : m.do === 'wall' ? { x: me.x - Math.sin(me.yaw) * Math.min(m.far, 5), y: me.y, z: me.z - Math.cos(me.yaw) * Math.min(m.far, 5) } : aimed();
        const d = { k: 'field', x: round(at.x), y: round(ground(at.x, at.z, at.y)), z: round(at.z), r: round((m.r ?? 1) * big * (1 + me.stat('area'))), time: m.time, every: m.every, el, rain: m.do === 'rain' ? 1 : 0, bolts: m.bolts ? 1 : 0, stops: m.stops ? 1 : 0, give: m.give ? [m.id, m.give, m.name] : 0, heal: m.heal ? round(m.heal * (1 + me.stat('healing'))) : 0, len: m.len ? m.len * big : 0, yaw: round(me.yaw), who: m.follow ? w.id() : 0, ...(m.orbit && { orbit: m.orbit }) };
        field(d, { dmg, sort, fx: m.fx, path, as, reel: m.gather && 0.35 }); tell(d); break;
      }
      case 'buff': {
        const extra = { shield: m.shield && Math.round(m.shield * me.base.scale), blocks: m.blocks, reflect: m.reflect, next: m.next };
        me.buff(m.id, { ...m.self }, m.time, { form: m.form, mount: m.mount, hide: m.hide, free: m.free, noshots: m.noshots, pulse: m.pulse, grow: m.grow, el, name: m.name, ...extra });
        const kind = boonOf(m); effects.boon(me, kind, el); if (m.all) effects.wide(me, 6, el);
        if (m.form || m.mount) effects.puff({ x: me.x, y: me.y + 0.6, z: me.z }, 14, 2.5, 0.4);
        if (m.fresh) for (const id in me.cool) if (id !== m.id) me.cool[id] = 0; if (m.free) me.ails = {};
        tell({ k: 'help', at: [round(me.x), round(me.z)], r: 12, el, kind, buff: m.all ? [m.id, m.self ?? {}, m.time, m.name, extra] : 0 }); break;
      }
      case 'heal': {
        const much = m.heal ? m.heal * (1 + me.stat('healing')) + me.stat('hp') * 0.02 : 0; if (much) me.heal(much); if (m.cure) me.cure(); if (m.tick) me.buff(m.id, { regen: m.tick * (1 + me.stat('healing')) }, m.time, { el, name: m.name }); if (m.fresh) for (const id in me.cool) if (id !== m.id) me.cool[id] = 0;
        effects.lift(me, el); if (m.all) effects.wide(me, m.r, el); tell({ k: 'help', at: [round(me.x), round(me.z)], r: m.r ?? 0, el, heal: m.all ? round(much) : 0, cure: m.cure ? 1 : 0, wake: m.revive ? 1 : 0, buff: m.all && m.tick ? [m.id, { regen: m.tick }, m.time, m.name] : 0 }); break;
      }
      case 'pet': w.pets.call(m, dmg); break;
      case 'again': if (me.before) cast({ ...me.before, dmg: (me.before.dmg ?? 0) * 0.66, heal: (me.before.heal ?? 0) * 0.66, pay: 0, mana: 0 }, 0); else w.say('There is nothing to repeat yet.'); break;
      case 'home': w.home(); break;
      case 'trap': for (let i = 0; i < m.n; i++) { const a = (i / m.n) * TAU, out = m.n > 1 ? 2.6 : 1.4, x = m.n > 1 ? me.x + Math.sin(a) * out : me.x - Math.sin(me.yaw) * out, z = m.n > 1 ? me.z + Math.cos(a) * out : me.z - Math.cos(me.yaw) * out, y = ground(x, z, me.y); fields.push({ x, z, y, r: m.r, left: m.time, trap: { dmg, sort, fx: m.fx, path, as }, el, arm: 0.5, marks: [effects.circles.add(x, z, y, 0.7, ELEMENTS[el], 2)] }); } break;
      case 'leap': { const at = t && Math.hypot(t.x - me.x, t.z - me.z) < m.far + 2 ? { x: t.x, z: t.z } : { x: me.x - Math.sin(me.yaw) * m.far, z: me.z - Math.cos(me.yaw) * m.far }, d = Math.max(0.1, Math.hypot(at.x - me.x, at.z - me.z) - (t ? 1 : 0)), time = 0.62, v = Math.min(d, m.far) / time; me.runs = { x: (at.x - me.x) / d, z: (at.z - me.z) / d, v: Math.min(v, 24), left: time }; me.vy = 9; me.grounded = false; me.safe = time; effects.dash(me); if (m.dmg) me.leapt = () => { const r = burstAt(me, m.r * big, dmg, sort, el, m.fx, run); show({ x: me.x, y: me.y, z: me.z }, r, el, ['slam', 1, 0.9], true); w.shake(0.6); }; else me.leapt = null; break; }
      case 'rush': { const hit = new Set(), a = me.yaw, v = 26; me.safe = m.far / v + 0.1; me.runs = { x: -Math.sin(a), z: -Math.cos(a), v, left: (m.far * big) / v, step: () => { if (m.dmg) for (const f of w.foes.near(me.x, me.z, 4)) if (!hit.has(f) && Math.hypot(f.x - me.x, f.z - me.z) - f.r < 1.3) { hit.add(f); strike(f, dmg, sort, run); w.sound(el === 'steel' ? 'hitSword' : 'hitHammer', f, { gain: 0.8 }); } } }; effects.dash(me); break; }
      case 'pad': { const d = { k: 'pad', at: [round(me.x), round(ground(me.x, me.z, me.y)), round(me.z)], r: m.r, time: m.time, el }; pad(d); tell(d); break; }
      case 'hook': {
        const at = m.dmg ? t && Math.hypot(t.x - me.x, t.z - me.z) < far + 2 && t : hold(far);
        if (!at) { w.say(m.dmg ? 'No target near enough.' : 'There is nothing to hold on to.'); me.cool[m.id] = Math.min(me.cool[m.id], 0.6); said = null; break; }
        const l = Math.hypot(at.x - me.x, at.y - me.y, at.z - me.z), v = 24, time = l / v + 0.1, d = { k: 'arc', points: [spot(mid(me)), m.dmg ? spot(mid(at)) : spot(at.at ?? at)], el, mine: round(time + 0.15), ...(m.dmg && { foe: at.id }) };
        me.fast = 0; delete me.ails.root; me.runs = null; me.leapt = null; me.grounded = false; if (m.dmg) me.safe = time + 0.2;
        me.reel = { to: at, foe: m.dmg ? at : null, ledge: at.ledge, v, left: l / v + 1.3, end: (there) => { if (!m.dmg || !there) return; const r = burstAt(me, m.r * big, dmg, sort, el, m.fx, { ...run, plain: true }); show({ x: me.x, y: me.y, z: me.z }, r, el, ['slam', 1.1, 0.9], true); w.shake(0.5); } };
        arcs(d, me); tell(d); break;
      }
      case 'blink': { const from = { x: me.x, y: me.y, z: me.z }, aims = t && m.dmg && !m.leave, a = aims ? Math.atan2(me.x - t.x, me.z - t.z) : me.yaw, want = Math.min(m.far, aims ? Math.max(1, Math.hypot(t.x - me.x, t.z - me.z) - 1.2) : m.far), to = { x: me.x - Math.sin(a) * want, y: me.y + 1, z: me.z - Math.cos(a) * want }, k = zone.sight({ ...from, y: from.y + 1 }, to, 0.4, false); me.x += (to.x - me.x) * k; me.z += (to.z - me.z) * k; me.y = Math.max(me.y, zone.floor(me.x, me.z, me.y + 1)); zone.push(me, 0.4, 1.6); const d = { k: 'wisp', points: [spot(from), spot(me)], el }; wisps(d); tell(d); const at = m.leave ? from : { x: me.x, y: me.y, z: me.z }; if (m.dmg || m.fx) show(at, burstAt(at, m.r * big, dmg, sort, el, m.fx, run), el, m.dmg >= 20 ? [voiceOf(el), 0.85, 1] : null, true); break; }
    }
    if (said && !again) w.cast({ k: 'hear', at: spot(me), s: said });
  }
  function fan(d) { const at = { x: d.p[0], y: d.p[1], z: d.p[2] }; for (let i = 1; i <= 5; i++) after(i * 0.035, () => { const o = (d.r * i) / 5, x = at.x - Math.sin(d.a) * o, z = at.z - Math.cos(d.a) * o, n = d.line ? 1 : 1 + Math.floor(i * 0.7); for (let j = 0; j < n; j++) { const side = n > 1 ? (j / (n - 1) - 0.5) * o * 1.3 : 0, p = { x: x + Math.cos(d.a) * side, z: z - Math.sin(d.a) * side }; p.y = ground(p.x, p.z, at.y); effects.hit({ ...p, y: p.y + 0.7 }, d.el, 0.8, true); effects.spectacle.ahead(p, d.a, d.el, i / 5); if (d.el === 'fire') effects.fire(p, 0.9); if (d.el === 'force' || d.el === 'steel') effects.puff(p, 3, 2, 0.2); } }); }
  /** Where a line sticks if it is shot now: a wall, a cliff, a tree or a roof in front of the camera. Near the top of something, it is a place to stand up there. open: there was nothing, and it only holds on to the ground. */
  function hold(far) {
    const me = w.me, yaw = w.camYaw(), base = Math.max(-0.5, Math.min(1.3, (0.36 - w.camPitch()) * 1.25)), c = { x: me.x, y: me.y + 1.2, z: me.z }, dx = -Math.sin(yaw), dz = -Math.cos(yaw); let best = null, much = 5;
    for (const off of [0, 0.13, -0.1, 0.3, 0.5]) {
      const a = Math.min(1.4, base + off), to = { x: c.x + dx * Math.cos(a) * far, y: c.y + Math.sin(a) * far, z: c.z + dz * Math.cos(a) * far }, k = zone.sight(c, to, 0.12, false); if (k >= 1) continue;
      const d = k * far, v = d + Math.sin(a) * d * 1.5 - Math.abs(off) * 14; if (d < 3.5 || v < much) continue; much = v; best = { x: c.x + (to.x - c.x) * k, y: c.y + (to.y - c.y) * k, z: c.z + (to.z - c.z) * k };
    }
    if (!best) { const d = far * 0.55, x = me.x + dx * d, z = me.z + dz * d, y = ground(x, z, me.y + 2); return Math.abs(y - me.y) < 8 && zone.sight(c, { x, y: y + 1, z }, 0.12, false) >= 1 ? { x, y, z, open: true, ledge: true } : null; }
    for (const out of [0.5, 1, 1.6, 2.4]) { const x = best.x + dx * out, z = best.z + dz * out, y = zone.floor(x, z, best.y + 2.8); if (y > best.y - 0.6 && y < best.y + 3.1 && !zone.solid(x, y + 1, z, 0.3) && zone.slope(x, z, y).much < 1) return { x, y: y + 0.1, z, ledge: true, at: best }; }
    const x = best.x - dx * 0.5, z = best.z - dz * 0.5; return { x, y: Math.max(best.y - 1, ground(x, z, best.y)), z, at: best };
  }
  /** What holds them is made of this, if something does. */
  const caught = (at, r, el) => { for (const f of w.foes.near(at.x, at.z, r + 1)) f.heldEl = el; };
  /** Webs to bounce on, for everyone. See hero.js for who stands on one. */
  const pads = [];
  function pad(d) { const [x, y, z] = d.at, p = { x, y, z, r: d.r, speed: 21, left: d.time, web: effects.pad({ x, y, z }, d.r) }; pads.push(p); effects.hit({ x, y: y + 0.3, z }, 'web', 0.8, true); }
  const wisps = (d) => d.points.forEach(([x, y, z]) => effects.wisp({ x, y, z }, d.el));
  /** Silk does not spark: it is a line, from the hand that threw it to what it holds. who: whose it is. */
  function silk(d, who) {
    const [a, b] = d.points.map(([x, y, z]) => ({ x, y, z })), f = d.foe && w.foes.get(d.foe);
    effects.silk(() => (who ? { x: who.x - Math.sin(who.yaw) * 0.4, y: who.y + 1.05 * Math.min(1.6, who.big ?? 1), z: who.z - Math.cos(who.yaw) * 0.4 } : a), () => (f && f.hp > 0 ? mid(f) : b), d.mine || 0.5); effects.hit(b, 'web', 0.6, true);
  }
  function arcs(d, who) { if (d.el === 'web') return silk(d, who); for (let i = 1; i < d.points.length; i++) { const [a, b] = [d.points[i - 1], d.points[i]].map(([x, y, z]) => ({ x, y, z })); after((i - 1) * 0.07, () => { if (!who) caught(b, 0.6, d.el); effects.arc(a, b, d.el, d.big ? 1.6 : 1); effects.hit(b, d.el, 1.2); effects.spectacle.impact({ ...b, y: ground(b.x, b.z, b.y - 0.8) }, d.el, d.big ? 1.1 : 0.7); }); } }

  /** What somebody else did. */
  function see(d, from) {
    const at = d.p ?? (d.at?.length === 3 && d.at) ?? d.points?.[0], who = w.friend(from), where = at ? { x: at[0], y: at[1], z: at[2] } : d.k === 'field' ? d : who; if (d.s && where) hear(d.s, where, 0.8);
    if (d.k === 'shots') launch(d, null, w.friend(from));
    else if (d.k === 'ring') { const at = { x: d.at[0], y: d.at[1], z: d.at[2] }; spread(at, d.r, d.el, d.q); if (d.t) effects.spectacle.grand(at, d.r, d.el); caught(at, d.r, d.el); }
    else if (d.k === 'fan') fan(d);
    else if (d.k === 'arc') arcs(d, who);
    else if (d.k === 'wisp') wisps(d);
    else if (d.k === 'pad') pad(d);
    else if (d.k === 'field') field(d, null);
    else if (d.k === 'help') {
      if (who && d.el) { if (d.kind) effects.boon(who, d.kind, d.el); else effects.lift(who, d.el); }
      if (Math.hypot(w.me.x - d.at[0], w.me.z - d.at[1]) > d.r) return;
      if (d.wake && w.me.fallen) w.me.rise(0.5); if (d.heal) w.me.heal(d.heal); if (d.cure) w.me.cure(); if (d.buff) { w.me.buff(d.buff[0], d.buff[1], d.buff[2], { el: d.el, name: d.buff[3], ...d.buff[4] }); effects.lift(w.me, d.el); }
    }
  }
  let spot_ = null, seek = 0;
  function update(dt) {
    { const me = w.me, m = me.hp > 0 && !me.reel && me.hero.slots.map((id) => MOVES.get(id)).find((q) => q?.do === 'hook' && !q.dmg && me.wait(q.id) <= 0); if ((seek -= dt) <= 0) { seek = 0.12; spot_ = m ? hold(m.far * (1 + me.stat('far') + me.stat('silk'))) : null; } effects.mark(m && spot_ && !spot_.open ? spot_.at ?? spot_ : null, dt); } // where the line would stick
    for (let i = pads.length - 1; i >= 0; i--) { const p = pads[i]; p.left -= dt; p.web.show(Math.min(1, p.left * 4), dt); if (p.left <= 0) { p.web.end(); pads.splice(i, 1); } }
    for (let i = later.length - 1; i >= 0; i--) if ((later[i].time -= dt) <= 0) { const [l] = later.splice(i, 1); l.run(); }
    for (let i = flying.length - 1; i >= 0; i--) {
      const s = flying[i]; let done = false; s.gone += (s.lob ? 0 : s.v) * dt; s.age = (s.age ?? 0) + dt;
      if (s.home) { // on its way back to the hand that threw it
        const dx = s.back.x - s.x, dy = s.back.y + 1 - s.y, dz = s.back.z - s.z, l = Math.hypot(dx, dy, dz) || 1; if (l < 0.9 || s.age > 5) { if (s.mine) w.sound('catch', s.back); effects.flying.drop(s.model); flying.splice(i, 1); continue; }
        const k = 1 - Math.exp(-9 * dt), v = s.v * 1.15; s.vx += ((dx / l) * v - s.vx) * k; s.vy += ((dy / l) * v - s.vy) * k; s.vz += ((dz / l) * v - s.vz) * k;
      } else if (s.back && s.gone > s.far * 0.6) { const k = Math.exp(-5 * dt); s.vx *= k; s.vy *= k; s.vz *= k; } // it slows down before it turns
      if (s.lob) s.vy -= 18 * dt;
      else if (s.aim) { const f = w.foes.get(s.aim); if (f && f.hp > 0) { const p = mid(f), dx = p.x - s.x, dy = p.y - s.y, dz = p.z - s.z, l = Math.hypot(dx, dy, dz) || 1, k = s.gentle ? (dx * s.vx + dz * s.vz < 0 || s.hit.has(f) || s.home ? 0 : 1 - Math.exp(-4 * dt)) : 1 - Math.exp(-7 * dt); s.vx += ((dx / l) * s.v - s.vx) * k; s.vy += ((dy / l) * s.v - s.vy) * k; s.vz += ((dz / l) * s.v - s.vz) * k; } }
      const steps = Math.max(1, Math.ceil((Math.hypot(s.vx, s.vy, s.vz) * dt) / 0.5));
      for (let j = 0; j < steps && !done; j++) {
        s.x += (s.vx * dt) / steps; s.y += (s.vy * dt) / steps; s.z += (s.vz * dt) / steps;
        for (const f of w.foes.near(s.x, s.z, 3)) { if (s.hit.has(f) || f.hp <= 0) continue; const p = mid(f); if (Math.hypot(s.x - f.x, s.z - f.z) > f.r + 0.25 * s.size || s.y < f.y - 0.3 || s.y > f.y + f.tall + 0.4) continue; s.hit.add(f); if (s.mine && !s.r) { strike(f, s.mine.dmg * (s.mine.soft ? w.me.base.scale : 1), s.mine.sort, { single: !s.mine.home && !breaksGuard(s.mine.fx), full: s.mine.full, fx: s.mine.fx, drain: s.mine.drain, el: s.el, path: s.mine.path, as: s.mine.as, from: { x: s.x - s.vx * 0.1, z: s.z - s.vz * 0.1 } }); w.sound(s.look === 'rang' ? 'hitPebble' : ['arrow', 'bolt', 'blade'].includes(s.look) ? 'hitSword' : s.look === 'stone' ? 'hitPebble' : hitSound(s.el), f); } else { effects.hit(p, s.el); f.heldEl = s.el; } if (!s.look && !s.small && !s.r) effects.spectacle.impact({ x: f.x, y: f.y, z: f.z }, s.el, 0.75); if (s.r || s.pierce-- <= 0) { done = true; break; } }
        if (!done && !s.home && (zone.solid(s.x, s.y, s.z, 0.08) || s.gone > s.far || s.age > 5)) done = true;
      }
      if (done && s.back && !s.home && !s.r) { done = false; s.home = true; s.hit.clear(); s.pierce = 99; s.vx *= -0.2; s.vy *= -0.2; s.vz *= -0.2; }
      s.model.position.set(s.x, s.y, s.z); if (s.look === 'rang') s.model.rotation.set(0.12, s.age * 22, 0.1); else if (s.spin) s.model.rotation.set(s.age * -11, s.a, 0); else s.model.rotation.set(Math.asin(Math.max(-1, Math.min(1, s.vy / (Math.hypot(s.vx, s.vy, s.vz) || 1)))), Math.atan2(-s.vx, -s.vz), 0, 'YXZ');
      s.model.userData.spin?.(s.age); effects.trail(s, s.el, s.size);
      if (done) { if (s.r) { const at = { x: s.x, y: ground(s.x, s.z, s.y), z: s.z }; if (Math.abs(at.y - s.y) > 2) at.y = s.y; effects.ring(at, s.r, s.el); w.sound(s.el === 'fire' ? 'boom' : s.look === 'rock' ? 'slam' : voiceOf(s.el), at, { gain: 0.8 }); if (s.look === 'flask' && s.el !== 'fire') w.sound('hitIce', at, { pitch: 1.2, gain: 0.7 }); if (s.mine) { burstAt(at, s.r, s.mine.dmg * (s.mine.soft ? w.me.base.scale : 1), s.mine.sort, s.el, s.mine.fx, { path: s.mine.path, as: s.mine.as, full: s.mine.full }); w.shake(0.35); } } else effects.hit(s, s.el, 0.7); effects.flying.drop(s.model); flying.splice(i, 1); }
    }
    for (let i = fields.length - 1; i >= 0; i--) {
      const f = fields[i]; f.left -= dt; f.beat = (f.beat ?? 0) - dt;
      if (f.who) { const who = f.mine ? w.me : w.friend(f.who); if (who) { f.x = who.x; f.z = who.z; f.y = ground(f.x, f.z, who.y); f.marks[0].move(f.x, f.z, f.y); } }
      f.marks.forEach((m) => m.show(Math.min(1, f.left * 1.5) * (f.trap ? 1 : 0.55))); f.age = (f.age ?? 0) + dt; f.rocks?.show(Math.min(1, f.left * 2), f.age); f.stones?.forEach((s, j) => { const a = f.age * 3.1 + (j / f.stones.length) * TAU, d = f.r * 0.75, up = Math.min(1, f.age * 3, f.left * 3); s.position.set(f.x + Math.cos(a) * d, f.y - 0.4 + (1.4 + Math.sin(a * 2 + j) * 0.3) * up, f.z + Math.sin(a) * d); s.rotation.set(f.age * 2 + j, a, 0); }); if (f.stops && !f.spots && (f.pulse = (f.pulse ?? 0) - dt) <= 0) { f.pulse = 0.6; effects.dome(f, f.r); }
      if (!f.trap && !f.rain && (f.hum = (f.hum ?? 1.4) - dt) <= 0) { f.hum = 1.5 + Math.random() * 0.4; w.sound(f.el === 'fire' ? 'singe' : voiceOf(f.el), f, { gain: f.el === 'fire' ? 0.8 : 0.28, pitch: 0.9 }); } // it goes on quietly
      if (f.trap) { f.arm -= dt; if (f.arm <= 0 && w.foes.near(f.x, f.z, 3).some((e) => Math.hypot(e.x - f.x, e.z - f.z) - e.r < 0.9)) { burstAt(f, f.r, f.trap.dmg, f.trap.sort, f.el, f.trap.fx, { path: f.trap.path, as: f.trap.as }); show(f, f.r, f.el, f.el === 'fire' ? 'boom' : [voiceOf(f.el), 0.85, 1]); w.sound('setup', f, { pitch: 1.4 }); f.left = 0; } }
      else {
        const spots = f.spots ?? [f]; for (const s of spots) if (Math.random() < dt * (f.spots ? 14 : 8 + f.r * 5)) effects.field(s.x, s.z, f.y, f.spots ? 0.9 : f.r, f.el);
        if (f.beat <= 0) {
          f.beat = f.every;
          if (f.rain) { const a = Math.random() * TAU, d = f.r * Math.sqrt(Math.random()), all = f.mine ? w.foes.near(f.x, f.z, f.r + 1) : [], aim = all[Math.floor(Math.random() * all.length)], at = aim ? { x: aim.x, z: aim.z } : { x: f.x + Math.cos(a) * d, z: f.z + Math.sin(a) * d }; at.y = ground(at.x, at.z, f.y); if (f.bolts) { effects.bolt(at, 1, f.el); if (f.age - (f.rolled ?? -9) > 2.2) { f.rolled = f.age; w.sound('storm', at, { gain: 0.5 }); } else w.sound('zap', at, { gain: 0.8 }); } else { w.sound(f.el === 'steel' ? 'hitPebble' : hitSound(f.el), at, { gain: 0.5 }); if (!effects.spectacle.fall(at, f.el)) { effects.arc({ x: at.x, y: at.y + 9, z: at.z }, at, f.el, 1.4); effects.spectacle.impact(at, f.el, 0.7); } after(0.15, () => effects.hit({ ...at, y: at.y + 0.3 }, f.el, 1, true)); } if (f.mine) burstAt(at, 2, f.mine.dmg, f.mine.sort, f.el, f.mine.fx, { path: f.mine.path, as: f.mine.as }); }
          else if ((f.heal || f.give) && Math.hypot(w.me.x - f.x, w.me.z - f.z) < f.r) { if (f.heal) w.me.heal(f.heal); if (f.give) w.me.buff(f.give[0], f.give[1], f.every + 0.4, { el: f.el, name: f.give[2] }); }
          if (f.mine && !f.rain && (f.mine.dmg || f.mine.fx)) for (const e of w.foes.near(f.x, f.z, (f.len || f.r) + 2)) if (spots.some((s) => Math.hypot(e.x - s.x, e.z - s.z) - e.r < (f.spots ? 1 : f.r)) && Math.abs(e.y - f.y) < 3) strike(e, f.mine.dmg, f.mine.sort, { fx: f.mine.fx, el: f.el, path: f.mine.path, as: f.mine.as, ...(f.mine.reel && { from: f, reel: f.mine.reel }) });
        }
      }
      if (f.left <= 0) { f.marks.forEach((m) => m.end()); f.rocks?.end(); f.stones?.forEach((s) => effects.flying.drop(s)); fields.splice(i, 1); }
    }
  }
  /** Whether a wall or a dome keeps a shot of a foe from going on. */
  const stops = (x, z, y) => fields.some((f) => f.stops && Math.abs(y - f.y) < 4.5 && (f.spots ? f.spots.some((s) => Math.hypot(x - s.x, z - s.z) < 1.1) : Math.hypot(x - f.x, z - f.z) < f.r));
  /** Nothing is left of anything, for a clip that begins again. */
  function clear() { for (const l of later.splice(0)) l.mark?.end(); for (const s of flying.splice(0)) effects.flying.drop(s.model); for (const p of pads.splice(0)) p.web.end(); for (const f of fields.splice(0)) { f.marks.forEach((m) => m.end()); f.rocks?.end(); f.stones?.forEach((s) => effects.flying.drop(s)); } }
  return { clear, traps: () => fields.filter((f) => f.trap), cast, pads, blow, hold, see, stops, update, strike, burst(at, r, dmg, el, fx) { show({ x: at.x, y: at.y, z: at.z }, burstAt(at, r, dmg, 'spell', el, fx), el); }, count: () => flying.length + fields.length };
}
