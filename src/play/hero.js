// The hero at these controls: running, jumping, dashing, wings, and the blows of their weapon. The moves and their numbers follow the Dungeon game. A new hero can run, jump and strike. The rest is bought with XP.
import { FOOTING } from '../rules/sections.js';
import { ACTS, actOf } from '../art/manner.js';
import { COMBOS, HOP } from '../art/shape.js';
import { critOf, quickOf, tapered } from '../rules/might.js';
import { MOVES } from '../rules/moves.js';
import { ARMS } from '../rules/arms.js';
import { ITEMS, itemById } from '../rules/goods.js';
import { SLOTS, derive } from '../rules/hero.js';

export const TUNE = {
  run: 6.2, walk: 2.2, gravity: 17, jump: 7.4, airSpeed: 6.4, step: 0.45, early: 0.14, coyote: 0.1,
  dashSpeed: 15, dashTime: 0.42, dashRest: 0.12, stamina: 100, dashCost: 30, breath: 22, breathWait: 0.7,
  glideSink: -1.2, glideSpeed: 9.6, flySpeed: 7, climb: 4.4, flyHold: 0.18, ceiling: 26, wind: 100, windUse: 11, windClimb: 20,
  dive: 30, tap: 0.22, charge: 0.95, charged: 2.3, wider: 1.4, mercy: 0.6, regen: 5, regenWait: 6, combo: 0.55, revive: 3,
};
export const BODY = { r: 0.38, tall: 1.6 }; // the same for every creature. Only giants need more room, see wide
// How fast somebody is on foot while they shoot or cast, and for a moment after it, so that nobody wins just by walking backwards. Dashing is as fast as ever. Those who swing something are a bit faster.
const SHOOTS = 0.3, AFTER = 0.5, STILL = 0.8;
/** How much of a blow reaches somebody with a weapon for close up. They take far more of them than those who keep away. */
const CLOSE = 0.75;
const HURTS = [1, 1.2, 1.9], wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), clamp = (v, a, b) => Math.min(b, Math.max(a, v));

let quick = 'heal', w_ = (me) => me.world.foes.near(me.x, me.z, 7); try { quick = itemById(localStorage.getItem('orion.item'))?.id ?? 'heal'; } catch { /* nothing kept */ }

export class Me {
  /** world: what is around: { zone, effects, sound, foes, powers, aim(), say } */
  constructor(world) {
    this.world = world; this.cool = {}; this.waits = {}; this.buffs = []; this.spent = {};
    Object.assign(this, { kind: 'player', weapon: 0, combo: 0, x: 0, y: 0, z: 0, yaw: 0, speed: 0, vx: 0, vy: 0, vz: 0, grounded: true, gliding: false, flying: false, airJumps: 0, attackTime: -1, blockedFlash: 0, charge: 0, domeless: 0, stun: 0, down: 0, stats: { downTime: 3 }, freeze: 0, hearts: 5, dash: 0, dashKind: 'dash', dashX: 0, dashZ: 0, spin: 0, act: null, actTime: 0, actOut: -1, tall: 1.5 });
    this.reset();
  }
  /** Takes over what the server knows about the hero. */
  become(hero) {
    const fresh = !this.hero; this.hero = hero; this.base = derive(hero); const most = this.most ?? 0; this.weapon = this.base.weapon; if (!this.base.sneak) this.sneak = false;
    if (fresh) { this.hp = this.stat('hp'); this.mp = this.base.mp; } else { if (this.hp > 0) this.hp += Math.max(0, this.stat('hp') - most); this.mp = Math.min(this.base.mp, this.mp + Math.max(0, this.base.mp - (this.mostMp ?? 0))); }
    this.most = this.stat('hp'); this.hp = Math.min(this.hp, this.most); this.mostMp = this.base.mp;
    this.potions ??= this.base.potions; this.potions = Math.max(this.potions, Math.min(this.potions + Math.max(0, this.base.potions - (this.mostPotions ?? this.base.potions)), this.base.potions)); this.mostPotions = this.base.potions;
  }
  get wide() { return BODY.r * clamp(this.big ?? 1, 1, 1.7); }
  reset() { Object.assign(this, { stamina: TUNE.stamina, wind: TUNE.wind, quiet: 9, hurtT: 9, knockX: 0, knockZ: 0, pressed: {}, since: 9, held: null, flash: 0, lastAt: 9, ward: 0, ails: {}, shield: 0, lastWait: 0, fallen: null, airTime: 0, diving: null, reel: null, jumpT: 9, foeT: 9, sneak: false, bent: false }); }
  place(x, y, z, yaw) { Object.assign(this, { ride: null, x, y, z, yaw, vx: 0, vy: 0, vz: 0, speed: 0, grounded: true, gliding: false, flying: false, attackTime: -1, act: null, held: null, dash: 0, diving: null, reel: null }); }
  stat(name) { let v = this.base?.[name] ?? 0; for (const b of this.buffs) { const s = b.stats[name]; if (s) v += s; } return name === 'hp' ? v * (1 + (this.blessing ?? 0)) : v; }
  has(flag) { return !!this.base?.[flag]; }
  hidden() { return this.buffs.some((b) => b.hide); }
  guarded() { return this.free || this.buffs.some((b) => b.free); }
  buff(id, stats, time, more = {}) { const old = more.mount && this.buffs.find((b) => b.mount && b.id !== id); if (old) { this.buffs = this.buffs.filter((b) => b !== old); this.rest(MOVES.get(old.id)); } this.buffs = this.buffs.filter((b) => b.id !== id); this.buffs.push({ id, stats, left: time, time, ...more }); const m = this.stat('hp'); if (m > this.most) this.hp += m - this.most; this.most = m; }

  /** How much stronger the quests done in this land make the hero here. */
  footing(foe) { return foe?.kindOf?.world ? 0 : FOOTING * (this.world.footing?.() ?? 0); }

  /** All the ways damage grows. sort: melee, ranged or spell. */
  power(base, sort, foe) {
    let k = this.stat('might') + this.stat(sort) + (this.world.auraMight?.() ?? 0);
    if (foe) { if (foe.hp >= foe.most * 0.98) k += this.stat('first'); if (foe.hp < foe.most / 2) k += this.stat('finish'); if (foe.target !== this) k += this.stat('back'); if (foe.held()) k += this.stat('held'); }
    if (this.hurtT < 4) k += this.stat('revenge'); if (this.hp < this.most / 2) k += this.stat('grit'); k = 1 + tapered(k); const next = this.buffs.find((b) => b.next); if (next && foe) { k += next.next; next.next = 0; if (!next.shield && !next.blocks) next.left = 0; }
    const crit = Math.random() < 0.03 + critOf(this.stat('crit'));
    k *= 1 + this.footing(foe);
    return { damage: base * k * (crit ? 2 : 1) * (0.94 + Math.random() * 0.12), crit };
  }

  // ---------------------------------------------------------------- Being hit
  /** from: where it came from. kind: 'near', 'shot' or 'ground'. Returns whether it hurt. */
  hurt(amount, from, { kind = 'near', el, foe, shove = 5, at, fx } = {}) {
    if (this.hp <= 0 || this.dash > 0 || this.safe > 0 || this.diving || this.hurtT < TUNE.mercy) return false;
    if (kind === 'shot' && this.buffs.some((b) => b.noshots)) { this.world.effects.dome(this, 1.6); return false; }
    this.foeT = 0;
    if (this.has('ward') && this.ward <= 0) { this.ward = this.base.ward; this.world.effects.dome(this, 1.5); this.world.sound('dome', this); this.hurtT = 0; return false; }
    if (kind === 'shot' && foe && this.buffs.some((b) => b.reflect)) { this.world.effects.dome(this, 1.6); this.world.effects.arc({ x: this.x, y: this.y + 1, z: this.z }, { x: foe.x, y: foe.y + 1, z: foe.z }, el ?? 'light'); this.world.powers.strike(foe, amount * 1.5, 'spell', { el: el ?? 'light' }); this.hurtT = 0.3; return false; }
    const block = this.buffs.find((b) => b.blocks > 0); if (block) { block.blocks--; if (!block.blocks && !Object.keys(block.stats).length && !block.shield) block.left = 0; this.world.effects.dome(this, 1.4); this.world.sound('dome', this); this.hurtT = 0; return false; }
    const back = kind === 'near' && !at && foe ? this.stat('counter') : 0;
    if (Math.random() < this.stat('dodge') + (kind === 'shot' ? this.stat('shotproof') : 0)) { this.world.text(this, 'Missed', '#c8d4e8'); this.hurtT = 0.2; if (back) this.world.powers.strike(foe, back * this.base.scale, 'melee', { el: 'steel' }); return false; }
    let d = amount * (ARMS[this.weapon].far ? 1 : CLOSE) * (1 - this.footing(foe)) * (this.ails.weak ? 1.2 : 1) * Math.max(0.15, 1 - this.stat('guard') - (this.charging() ? this.stat('brace') : 0) - this.world.aura() - (this.world.petsNear() ? this.stat('petguard') : 0)); if (el && el !== 'force') d *= 1 - this.stat('eproof'); if (kind === 'ground' || (at && kind !== 'shot')) d *= 1 - this.stat('wideproof');
    d = Math.max(1, d - this.stat('armor') - (this.speed < 0.3 ? this.stat('still') : 0)); this.ward = this.base.ward ?? 0; if (this.base.cap) d = Math.min(d, this.most * this.base.cap);
    for (const b of this.buffs) if (b.shield > 0) { const took = Math.min(b.shield, d); b.shield -= took; d -= took; } if (d <= 0) { this.world.effects.dome(this, 1.4); this.world.sound('dome', this); this.quiet = this.hurtT = 0; return false; }
    this.quiet = this.hurtT = 0; this.hearts -= 0.01; this.flash = 1;
    if (!this.has('steady') && !this.guarded()) { const dx = this.x - from.x, dz = this.z - from.z, l = Math.hypot(dx, dz) || 1; this.knockX = (dx / l) * shove; this.knockZ = (dz / l) * shove; }
    if (el === 'fire' || el === 'poison') this.ails[el] = { left: 3, every: 0.5, hurts: Math.max(1, amount * 0.07) }; if (el === 'ice') this.ails.ice = { left: 2 }; if (fx) this.suffer(fx, amount);
    if (kind === 'near' && foe) { const back = this.stat('thorns'); if (back) this.world.foes.strike(foe, back, this.has('chill') ? { slow: this.base.chill } : null, 'steel'); }
    this.world.deed('hits'); this.world.sound('hitHero', this); this.world.shake(Math.min(1, d / 22)); this.world.rumble(0.5, 0.6, 140); this.lose(d);
    if (this.hp > 0 && this.has('hurtheal')) this.heal(this.stat('hurtheal'), true);
    return true;
  }
  /** What the ability of a foe does besides hurting: { root, ice, weak, soft, hush, poison, fire, blood: seconds }. */
  suffer(fx, amount) {
    if (this.guarded()) return;
    for (const [k, v] of Object.entries(fx)) {
      if (k === 'push' || (k === 'root' && (this.has('steady') || this.rooted > 0))) continue;
      const hurts = ['poison', 'fire', 'blood'].includes(k); this.ails[k] = { left: Math.max(v, this.ails[k]?.left ?? 0), ...(hurts && { every: 0.5, hurts: Math.max(1, amount * 0.07) }) }; if (k === 'root') this.rooted = v + 4; // not again right after
    }
  }
  lose(d) {
    this.sneak = false; this.world.deed('hurt', Math.round(d));
    this.hp -= d; this.world.text(this, `-${Math.round(d)}`, '#ff8a7a');
    if (this.hp > 0) return;
    if (this.base.last && this.lastWait <= 0) {
      this.lastWait = this.base.last; this.hp = this.base.wake ? this.stat('hp') : 1; this.hurtT = -1; this.world.effects.lift(this, 'gold'); this.world.say('You refuse to fall.');
      if (this.base.burst) this.world.powers.burst(this, 5, this.base.burst * this.base.scale, 'fire');
      return;
    }
    if (this.count('feather')) { this.spend('feather'); this.rise(0.6); this.world.say('Your phoenix feather burns up, and you stand again.'); this.world.powers.burst(this, 5, 30 * this.base.scale, 'fire', { push: 5 }); return; }
    this.hp = 0; this.fallen = { t: 0, help: 0 }; this.act = this.held = this.due = null; this.attackTime = -1; this.gliding = this.flying = false; this.dash = 0; this.diving = this.reel = null; this.world.sound('heroDown', this); this.world.fell();
  }
  heal(amount, quiet) { if (this.hp <= 0) return 0; const was = this.hp, most = this.stat('hp'); this.hp = Math.min(most, this.hp + amount); const got = this.hp - was; if (got > 0) this.world.deed('heal', got); if (!quiet && got >= 1) this.world.text(this, `+${Math.round(got)}`, '#8af0a0'); return got; }
  cure() { this.ails = {}; }
  rise(share = 0.5) { this.fallen = null; this.hp = Math.max(1, this.stat('hp') * share); this.hurtT = -1.5; this.world.sound('heroBack', this); this.world.effects.lift(this, 'life'); }
  /** How many one has of something that is used up. Potions that an ability puts in the belt count as healing potions. */
  count(id) { return Math.max(0, (this.hero.items[id] ?? 0) - (this.spent[id] ?? 0)) + (id === 'heal' ? this.potions : 0); }
  /** What the quick button uses. */
  get item() { return quick; }
  set item(id) { quick = id; try { localStorage.setItem('orion.item', id); } catch { /* not kept then */ } }
  nextItem() { const have = ITEMS.filter((i) => !i.wakes && (this.count(i.id) || i.id === this.item)), n = have.findIndex((i) => i.id === this.item); this.item = have[(n + 1) % have.length]?.id ?? 'heal'; this.world.sound('pickup', this, { pitch: 1.5, gain: 0.5 }); }
  /** Takes one away: first from the belt, which fills up again in town. */
  spend(id) { if (id === 'heal' && this.potions > 0) { this.potions--; return; } this.spent[id] = (this.spent[id] ?? 0) + 1; this.world.spend(id).catch(() => {}).then(() => { this.spent[id]--; }); }
  useItem(id = this.item) {
    const i = itemById(id), w = this.world; if (this.busy() || this.itemRest > 0 || !i || i.wakes) return false;
    if (!this.count(id)) { w.deny('potion', `You have no ${i.name.toLowerCase()} left. The trader sells them.`); return false; }
    if (i.drink?.hp && this.hp >= this.stat('hp') - 1) { w.say('You are not hurt.'); return false; }
    if (i.drink?.mp && this.mp >= this.base.mp - 1) { w.say(this.base.mp ? 'You have all your mana.' : 'You do not use mana yet.'); return false; }
    this.spend(id); this.itemRest = 0.5; w.deed('potion');
    if (i.drink) { const { hp, mp } = i.drink; if (hp) this.heal(hp[0] * (1 + this.stat('potion')) + this.stat('hp') * hp[1]); if (mp) this.mp = Math.min(this.base.mp, this.mp + mp[0] * (1 + this.stat('potion')) + this.base.mp * mp[1]); w.effects.lift(this, mp ? 'water' : 'life'); w.sound('heroBack', this, { pitch: 1.3 }); } else { this.act ??= i.move.do === 'bolt' ? 'throw' : 'call'; this.actTime = 0; this.actOut = 0; w.powers.cast({ id: `item.${id}`, name: i.name, ...i.move }, 0); }
    return true;
  }

  // ---------------------------------------------------------------- What can be done
  charging() { return this.held?.power > 0 || (this.attackTime >= 0 && this.power1 > 0 && !this.shot); }
  busy() { return this.hp <= 0 || this.stun > 0 || !!this.diving; }
  wait(id) { return Math.max(0, this.cool[id] ?? 0); }
  jump() {
    this.jumpT = 9; this.held2 = 0; if (this.ails.root || (this.slips && !this.flying && !this.gliding)) return;
    if (this.grounded || this.airTime < TUNE.coyote) { this.vy = TUNE.jump * Math.sqrt(1 + this.stat('jump')); this.grounded = false; this.airTime = 1; this.gliding = this.flying = false; this.world.sound('jump', this); this.world.effects.step(this); return true; }
    if (this.flying || this.gliding) return false;
    if (this.airJumps < this.stat('airjump')) { this.airJumps++; this.vy = TUNE.jump * 0.95; this.world.sound('jump', this, { pitch: 1.3 }); this.world.effects.dash(this); return true; }
    return false;
  }
  startDash(dir) {
    const cost = TUNE.dashCost * (1 - this.stat('dashes'));
    if (this.busy() || this.dash > 0 || this.dashRest > 0) return false;
    if (this.stamina < cost) { this.world.deny('dash'); return false; }
    if (w_(this).some((f) => f.attack && !f.attack.done)) this.world.deed('evade'); this.sneak = false; this.stamina -= cost; this.rested = 0; const l = Math.hypot(dir.x, dir.z), x = l > 0.1 ? dir.x / l : -Math.sin(this.yaw), z = l > 0.1 ? dir.z / l : -Math.cos(this.yaw), ahead = -x * Math.sin(this.yaw) - z * Math.cos(this.yaw);
    delete this.ails.root; this.cancel(); this.dash = TUNE.dashTime; this.dashAt = { x, z }; const locked = this.world.aim(); this.dashKind = locked && ahead < 0.5 ? 'hop' : 'dash'; if (this.dashKind === 'dash') this.yaw = Math.atan2(-x, -z); this.dashX = x; this.dashZ = z; this.vy = this.grounded ? (this.dashKind === 'hop' ? 2.2 : 0) : Math.max(this.vy, 1); this.runs = null;
    this.world.effects.dash(this); this.world.sound('dash', this); return true;
  }
  cancel() { this.attackTime = -1; this.act = null; this.held = null; this.next = false; }
  attack() {
    if (this.busy() || this.held || (this.act && this.actOut < 0.12)) return;
    const c = COMBOS[this.weapon];
    if (this.attackTime >= 0) { const s = c[this.combo]; if (this.attackTime > s.windup) this.next = true; return; }
    this.combo = this.since < TUNE.combo ? (this.combo + 1) % 3 : 0; this.swing();
  }
  swing() { this.attackTime = 0; this.next = false; this.struck = new Set(); this.shot = false; this.power1 = 0; this.act = null; const t = ARMS[this.weapon].far && this.world.target(this, 7); if (t) this.yaw = Math.atan2(this.x - t.x, this.z - t.z); this.foeT = Math.min(this.foeT, 3); }
  /** Whether something that one switches on and off is on. */
  on(id) { const m = MOVES.get(id); return m?.move ? { sneak: this.sneak, glide: this.gliding && !this.flying && !this.diving, fly: this.flying, dive: !!this.diving, dash: this.dash > 0 && !this.runs }[m.move] : !!m?.mount && this.buffs.some((b) => b.id === id); }
  fold() { this.gliding = this.flying = false; this.world.sound('wings', this, { pitch: 0.8 }); }
  /** A way to move that sits on a button. */
  go(m, slot) {
    const w = this.world, no = (why) => w.deny(`s${slot}`, why); if (this.busy()) return;
    if (this.wait(m.id) > 0) return no();
    if (m.move === 'dash') { if (this.startDash(this.way ?? { x: 0, z: 0 }) === false && this.stamina < TUNE.dashCost * (1 - this.stat('dashes'))) no(); return; }
    if (m.move === 'sneak') { if (!this.sneak && !this.grounded) return no('You can sneak on the ground.'); if (!this.sneak && this.buffs.some((b) => b.mount)) return no('Get off first.'); this.sneak = !this.sneak; w.sound('vanish', this, { pitch: this.sneak ? 0.9 : 1.3, gain: 0.35 }); return; }
    if (m.move === 'dive') { if (this.grounded || this.y - w.zone.floor(this.x, this.z, this.y) < 1.5) return no('This works from up in the air.'); this.startDive(m); return; }
    if (this.on(m.id)) return this.fold();
    if (this.buffs.some((b) => b.mount)) return no('Get off first.');
    if (m.move === 'glide') { if (this.grounded) return no('Jump first, and then glide.'); this.gliding = true; this.flying = false; } else { if (this.wind < 8 || this.winded) return no('Your wings are tired. They rest on the ground.'); if (this.grounded) { this.vy = TUNE.jump; this.grounded = false; this.airTime = 1; } this.gliding = this.flying = true; }
    this.sneak = false; w.sound('wings', this);
  }
  /** An ability goes on its way, or starts to charge. */
  use(slot, input) {
    const id = this.hero.slots[slot], m = MOVES.get(id);
    if (!m) return this.world.deny(`s${slot}`, 'Nothing is on this button yet. Learn an ability with a button of its own.');
    if (m.move) return this.go(m, slot);
    if (this.ails.hush) return this.world.deny(`s${slot}`, 'You are silenced for a moment.');
    if (this.busy() || this.held || this.due || (this.act && this.actOut < 0.28)) return;
    const ridden = m.mount && this.buffs.find((b) => b.id === id); if (ridden) { this.buffs = this.buffs.filter((b) => b !== ridden); this.getOff(ridden); return; }
    if (this.wait(id) > 0) return this.world.deny(`s${slot}`);
    if (m.mp && this.mp < m.mp) return this.world.deny('mp', 'Not enough mana.');
    this.attackTime = -1; this.next = false; this.foeT = Math.min(this.foeT, 3);
    this.held = { slot, m, t: 0, power: 0, can: this.has('chargeall') && !!m.dmg && m.do !== 'pet' }; this.act = actOf(m); this.stay = ACTS[this.act].stay; this.actTime = 0; this.actOut = -1;
  }
  rest(m, power = 0) { this.cool[m.id] = this.waits[m.id] = m.cool * (1 - Math.min(0.6, this.stat('cool') + (m.el === 'web' && this.stat('silk') ? 0.25 : 0))) * (1 + 0.25 * power); }
  /** Off the horse. Only now does the wait for it begin. */
  getOff(b) { this.rest(MOVES.get(b.id)); this.world.effects.puff({ x: this.x, y: this.y + 0.6, z: this.z }, 14, 2.5, 0.4); this.world.sound('land', this); }
  letGo() {
    const { m, power } = this.held; this.held = null; this.actOut = 0; this.mp -= m.mp ?? 0; if (m.mp) this.mp = Math.min(this.base.mp, this.mp + this.stat('thrift'));
    if (!m.mount) this.rest(m, power); if (this.stat('castheal')) this.heal(this.stat('castheal'), true); if (m.slow) this.stunned = 0.25; if (m.spin) this.spin = 0.46;
    const { lead, stay } = ACTS[this.act]; if (!stay) this.act = null; if (lead) this.due = { m, power, left: lead }; else this.world.powers.cast(m, power);
  }

  // ---------------------------------------------------------------- Every frame
  update(dt, input, camYaw) {
    const { zone, effects } = this.world, w = this.world;
    for (const id in this.cool) this.cool[id] = Math.max(0, this.cool[id] - dt);
    for (const b of this.buffs) { b.left -= dt; if (b.pulse && (b.beat = (b.beat ?? 0) - dt) <= 0) { b.beat = b.pulse.every; w.powers.burst(this, b.pulse.r, b.pulse.dmg * this.base.scale, b.el ?? 'shadow', b.pulse.fx); } } const over = this.buffs.filter((b) => b.left <= 0); if (over.length) { this.buffs = this.buffs.filter((b) => b.left > 0); for (const b of over) if (b.mount) this.getOff(b); }
    this.most = this.stat('hp'); this.hp = Math.min(this.hp, this.most);
    for (const k of ['hurtT', 'quiet', 'since', 'airTime', 'jumpT', 'foeT']) this[k] += dt; this.rested = (this.rested ?? 9) + dt; this.flash = Math.max(0, this.flash - dt * 4); this.settle = this.act || (this.attackTime >= 0 && ARMS[this.weapon].far) ? STILL : Math.max(0, (this.settle ?? 0) - dt);
    for (const k of ['rooted', 'ward', 'lastWait', 'dashRest', 'safe', 'spin', 'stun', 'domeless', 'freeze', 'fast', 'itemRest']) this[k] = Math.max(0, (this[k] ?? 0) - dt);
    if (this.rested > TUNE.breathWait) this.stamina = Math.min(TUNE.stamina, this.stamina + TUNE.breath * (1 + this.stat('breath')) * dt);
    for (const [k, a] of Object.entries(this.ails)) { a.left -= dt * (this.has('free') ? 3 : 1); if (a.hurts && (a.beat = (a.beat ?? a.every) - dt) <= 0) { a.beat = a.every; if (this.hp > 0) this.lose(a.hurts); } if (a.left <= 0) delete this.ails[k]; }
    if (this.hp > 0) {
      const was = this.hp; this.hp = Math.min(this.most, this.hp + (this.stat('regen') + (this.quiet > TUNE.regenWait / (this.has('calm') ? 2 : 1) ? TUNE.regen * (this.base.calm ?? 1) : 0)) * dt); this.mp = Math.min(this.base.mp, this.mp + this.stat('mregen') * (this.foeT > 6 ? 3 : 1) * dt); if (this.hp > was) w.deed('heal', this.hp - was);
    } else if (this.fallen) this.fallen.t += dt;

    if (this.ride) return this.carried(dt);
    const c = Math.cos(camYaw), s = Math.sin(camYaw), mx = input.move.x, my = input.move.y, dir = { x: mx * c - my * s, z: -mx * s - my * c }, mag = this.busy() ? 0 : Math.min(1, Math.hypot(mx, my));
    this.way = dir; if (this.sneak && !this.hero.slots.some((id) => MOVES.get(id)?.move === 'sneak')) this.sneak = false;
    // Buttons
    if (input.pressed('jump')) this.jumpT = 0;
    if (!this.busy()) {
      if (this.jumpT < TUNE.early) this.jump();
      if (input.pressed('attack')) { this.attack(); this.attackHeld = 0; } else if (input.held('attack') && this.attackTime < 0 && !this.act && this.since > 0.05 && ARMS[this.weapon].far) this.attack();
      for (let i = 0; i < SLOTS; i++) if (input.pressed(`s${i}`)) this.use(i, input);
      if (input.pressed('potion')) this.itemHeld = 0;
      if (input.pressed('swap')) this.nextItem();
      if (this.itemHeld !== undefined) { if (input.held('potion')) { this.itemHeld += dt; if (this.itemHeld > 0.4) { this.nextItem(); this.itemHeld = -0.15; this.itemTurned = true; } } else { if (!this.itemTurned) this.useItem(); this.itemHeld = undefined; this.itemTurned = false; } }
    }
    if (this.due && (this.due.left -= dt) <= 0) { const { m, power } = this.due; this.due = null; w.powers.cast(m, power); } // the hands have arrived
    // Holding an ability
    if (this.act) {
      this.actTime += dt;
      if (this.held) {
        const h = this.held, was = h.power; h.t += dt; if (h.can) h.power = clamp(((h.t - TUNE.tap) * (1 + this.stat('quickcharge'))) / TUNE.charge, 0, 1);
        if (h.t > 0.08) effects.gather({ x: this.x, y: this.y + 1.1, z: this.z }, h.power >= 1 ? 'gold' : h.m.el, h.power);
        if (h.power >= 1 && was < 1) { w.sound('charge', this, { pitch: 1.3 }); w.rumble(0.2, 0.5, 90); }
        if (h.t > ACTS[this.act].hold && (!h.can || !input.held(`s${h.slot}`))) this.letGo();
      } else { this.actOut += dt; if (this.actOut > this.stay) this.act = null; }
    }
    this.aimAt(dt); this.strike(dt, input);

    // Which way
    const slow = (this.ails.root && this.grounded ? 0.02 : 1) * (this.ails.ice && !this.guarded() && !this.has('steady') ? 0.6 : 1) * (this.held?.power > 0 && !this.has('chargemove') ? 0.45 : 1) * ((this.attackTime >= 0 || this.act) && this.grounded && !this.has('runhit') && !(this.charging() && this.has('chargemove')) ? (ARMS[this.weapon].far || this.act ? SHOOTS : 0.7) : this.settle > 0 && this.grounded && !this.has('runhit') ? AFTER : 1), locked = w.aim();
    const facing = this.attackTime >= 0 || this.act, rate = this.gliding ? 3 : 13; let want = null;
    if (facing && locked) want = Math.atan2(this.x - locked.x, this.z - locked.z); else if (facing && (this.act || ARMS[this.weapon].far)) want = this.wantYaw ?? null; else if (facing) want = mag > 0.05 ? Math.atan2(-dir.x, -dir.z) : w.camYaw(); else if (locked && this.dash <= 0 && !this.gliding && mag < 0.05) want = Math.atan2(this.x - locked.x, this.z - locked.z); else if (mag > 0.05) want = Math.atan2(-dir.x, -dir.z);
    if (want !== null && this.dash <= 0) this.yaw = wrap(this.yaw + wrap(want - this.yaw) * (1 - Math.exp(-rate * dt)));
    // Wings. Staying up takes breath, whatever else one does up there. Without any left, one falls.
    if (this.flying) {
      const climbs = input.held('jump') && !this.busy() && this.dash <= 0; this.wind -= ((climbs ? TUNE.windClimb : TUNE.windUse) / (1 + this.stat('lungs'))) * dt;
      if (this.wind <= 0) { this.wind = 0; this.winded = true; this.fold(); this.world.say('Out of breath.'); }
    }
    if (!this.grounded && !this.busy() && this.dash <= 0) {
      this.held2 = input.held('jump') ? (this.held2 ?? 0) + dt : 0;
      if (this.flying) this.vy = damp(this.vy, this.held2 > 0 ? TUNE.climb : 0, 4, dt); else if (this.gliding) { this.vy = damp(this.vy, TUNE.glideSink, 3.2, dt); }
    }
    if (this.grounded) { this.wind = Math.min(TUNE.wind, this.wind + 45 * dt); if (this.wind > 30) this.winded = false; this.airJumps = 0; }
    const wet = zone.wet(this.x, this.y, this.z), pace = (1 + this.stat('speed') + (this.fast > 0 ? 0.3 : 0)) * (wet > 0.25 && !this.has('wade') ? 0.72 : 1) * (this.sneak && this.grounded ? 0.5 + this.stat('speed') * 0.3 : 1) * slow, high = zone.under(this) ? 12 : TUNE.ceiling;
    const top = this.gliding ? (this.flying ? TUNE.flySpeed * (this.has('swift') ? 1.3 : 1) : TUNE.glideSpeed) : this.grounded ? TUNE.run : TUNE.airSpeed, goal = (this.gliding && !this.flying ? Math.max(0.55, mag) : mag) * top * pace;
    const gx = this.gliding && !this.flying ? -Math.sin(this.yaw) * goal : (mag > 0 ? dir.x / Math.max(mag, 0.001) : 0) * goal, gz = this.gliding && !this.flying ? -Math.cos(this.yaw) * goal : (mag > 0 ? dir.z / Math.max(mag, 0.001) : 0) * goal, grip = this.grounded ? 14 : 5;
    this.vx = damp(this.vx, gx, grip, dt); this.vz = damp(this.vz, gz, grip, dt);
    let px = this.vx, pz = this.vz;
    if (this.dash > 0) { const k = 1 - this.dash / TUNE.dashTime, v = TUNE.dashSpeed * (1 - k) ** 1.1 + 4; px = this.dashAt.x * v; pz = this.dashAt.z * v; this.dash -= dt; if (this.dashKind === 'hop') this.dash = Math.min(this.dash, HOP.time); effects.streak(this, dt); if (this.dash <= 0) { this.dash = 0; this.dashRest = TUNE.dashRest; this.vx = px * 0.6; this.vz = pz * 0.6; } }
    if (this.runs) { const r = this.runs; r.left -= dt; px = r.x * r.v; pz = r.z * r.v; this.dash = Math.max(this.dash, 0.05); this.dashKind = 'dash'; this.dashAt = r; effects.streak(this, dt); r.step?.(); if (r.left <= 0) { this.runs = null; this.dash = 0; r.end?.(); } }
    if (this.reel) [px, pz] = this.reeling(dt);
    if (this.stunned > 0) this.stunned -= dt;
    px += this.knockX; pz += this.knockZ; const fade = Math.exp(-7 * dt); this.knockX *= fade; this.knockZ *= fade;
    const ox = this.x, oz = this.z, oy = this.y, parts = Math.max(1, Math.ceil((Math.hypot(px, pz) * dt) / 0.3)); // never through a thin wall
    // Nobody runs up a cliff, or jumps up it bit by bit. That takes climbing or wings
    const meant = Math.hypot(px, pz); if (this.grounded) { const s = zone.slope(this.x, this.z, this.y); this.slips = s.much > 1.08; [px, pz] = zone.onFoot(s, px, pz); if (this.slips) { this.vx = damp(this.vx, px, 8, dt); this.vz = damp(this.vz, pz, 8, dt); } } else if (this.gliding || this.climbing > 0 || this.ride) this.slips = false;
    for (let i = 0; i < parts; i++) { this.x += (px * dt) / parts; this.z += (pz * dt) / parts; const ax = this.x - (px * dt) / parts, az = this.z - (pz * dt) / parts; zone.push(this, this.wide, BODY.tall, this.grounded ? TUNE.step : 0.25); if (!this.grounded) this.meetHill(zone, ax, az); }
    if (this.reel) { const r = this.reel, gone = Math.hypot(this.x - ox, this.z - oz); r.stuck = meant > 2 && gone < meant * dt * 0.35 ? (r.stuck ?? 0) + dt : 0; if (r.stuck) this.vy = Math.max(this.vy, 11); } // hauled up whatever is in the way
    this.climbing = Math.max(0, (this.climbing ?? 0) - dt);
    if (this.has('climb') && mag > 0.3 && input.held('jump') && !this.gliding && !this.runs && this.stamina > 0 && Math.hypot(this.x - ox, this.z - oz) < meant * dt * 0.5) { this.vy = Math.max(this.vy, 4.4); this.grounded = false; this.airTime = 1; this.climbing = 0.3; this.stamina -= 12 * dt; this.rested = 0; if (Math.random() < dt * 8) effects.step(this); }
    // Up and down
    if (!this.grounded || this.vy > 0) {
      if (this.diving) this.dive(dt); else if (!this.gliding) this.vy = Math.max(-24, this.vy - TUNE.gravity * (this.dash > 0 && !this.runs ? 0.4 : this.vy > 0 && !this.thrown && !input.held('jump') ? 1.5 : 1) * dt);
      const floorNow = zone.floor(this.x, this.z, this.y); if (this.y - floorNow > high) this.vy = Math.min(this.vy, 0);
      const was = this.y, roof = zone.roof(this.x, this.z, this.y, BODY.tall); this.y += this.vy * dt; if (this.y + BODY.tall > roof && this.vy > 0) { this.y = Math.max(was - 0.05, roof - BODY.tall); this.vy = Math.min(this.vy, 0); }
      const floor = zone.floor(this.x, this.z, Math.max(was, this.y), 0.12, BODY.r);
      if (this.y < floor && this.vy > 0.05) this.y = floor; // still on the way up, along the slope
      if (this.y <= floor && this.vy <= 0.05) {
        const hard = -this.vy; this.y = floor; this.vy = 0; this.grounded = true; this.gliding = this.flying = false;
        if (this.diving) this.crash(); else { if (hard > 3) { w.sound('land', this); effects.step(this); } if (hard > 17 && !this.has('softland') && !w.powers.pads.some((p) => Math.hypot(this.x - p.x, this.z - p.z) < p.r) && this.hp > 0) this.lose((hard - 15) * 4); this.leapt?.(); this.leapt = null; }
      }
    } else {
      const floor = zone.floor(this.x, this.z, this.y, TUNE.step, BODY.r);
      if (floor < this.y - 0.5) { this.grounded = false; this.vy = 0; this.airTime = 0; } else this.y = floor > this.y ? Math.max(floor - TUNE.step, damp(this.y, floor, 22, dt)) : Math.max(floor, this.y - 14 * dt);
    }
    if (this.grounded && this.hp > 0) for (const d of [...(zone.drums ?? []), ...w.powers.pads]) if (Math.hypot(this.x - d.x, this.z - d.z) < d.r && Math.abs(this.y - d.y) < 0.45) {
      if (d.ride && !zone.sections.open(d.ride.section)) { w.barred(d.ride.section); break; } // it leads into a land that is still closed
      if (d.ride) { this.cancel(); this.ride = { ...d.ride, from: { x: this.x, y: this.y, z: this.z }, t: 0 }; this.yaw = Math.atan2(this.x - d.ride.to.x, this.z - d.ride.to.z); } else { this.vy = d.speed * 0.86; this.thrown = true; d.web?.sink(); }
      this.grounded = false; this.airTime = 1; this.airJumps = 0; w.sound(d.ride ? 'jump' : 'bounce', this, { pitch: d.ride ? 0.7 : 1 }); effects.step(this); break;
    }
    if (this.grounded) this.thrown = false;
    if (wet > 0.3 && !(this.soaked > 0)) { w.sound('splash', this, { gain: this.vy < -3 || !this.grounded ? 0.9 : 0.4 }); effects.splash({ x: this.x, y: this.y + wet, z: this.z }, 0.6); } this.soaked = wet > 0.3 ? 1 : Math.max(0, (this.soaked ?? 0) - dt);
    if (wet > 0.1) { if (this.speed > 1 && Math.random() < dt * 9) effects.splash({ x: this.x, y: this.y + wet, z: this.z }, 0.15); }
    if (zone.burns(this.x, this.y, this.z) && this.hp > 0 && this.hurtT > 0.5) { this.hurtT = 0.2; this.quiet = 0; this.lose(12); this.vy = 7; this.grounded = false; effects.hit(this, 'fire', 1.4); w.sound('burn', this); }
    const went = Math.hypot(this.x - ox, this.z - oz), up = this.y - oy, mounted = this.buffs.some((b) => b.mount); if (mounted || this.gliding) this.sneak = false;
    if (went > 0.005 && went < 2) { if (this.gliding) w.deed('fly', went); else if (mounted) w.deed('ride', went); else if (this.grounded && !this.sneak) w.deed('run', went); } if (up > 0.002 && up < 0.5 && !this.gliding && (this.grounded || this.climbing > 0)) w.deed('climb', up);
    this.speed = Math.hypot(this.vx, this.vz) * (this.grounded ? 1 : 0.6); if (this.dash > 0) this.speed = 7;
    this.down = this.hp > 0 ? Math.max(0, this.down - dt) : 1.6; this.blocking = this.buffs.some((b) => b.stats.guard >= 0.5);
  }
  /** The ground is solid from the side too. In the air, a gentle slope lifts the hero, and a steep one stops them, so that they slide along it. ax, az: where they were. */
  meetHill(zone, ax, az) {
    const y = this.y + 0.3, h = zone.height(this.x, this.z, y); if (h <= this.y) return;
    const e = 0.4, gx = (zone.height(this.x + e, this.z, y) - zone.height(this.x - e, this.z, y)) / (2 * e), gz = (zone.height(this.x, this.z + e, y) - zone.height(this.x, this.z - e, y)) / (2 * e), m = Math.hypot(gx, gz);
    if (m < 1 || (m < 1.3 && h - this.y < 0.12 && !this.slips)) { this.y = h; return; }
    const ux = gx / m, uz = gz / m, back = (h - this.y) / m + 0.02, into = this.vx * ux + this.vz * uz; this.x -= ux * back; this.z -= uz * back;
    if (into > 0) { this.vx -= ux * into; this.vz -= uz * into; }
    if (zone.height(this.x, this.z, y) > this.y + 0.05) { this.x = ax; this.z = az; this.y = Math.max(this.y, Math.min(zone.height(ax, az, y), this.y + 0.3)); }
  }
  /** On the way through the air to somewhere far, in an arc. */
  carried(dt) {
    const r = this.ride, k = Math.min(1, (r.t += dt) / r.time); this.x = r.from.x + (r.to.x - r.from.x) * k; this.z = r.from.z + (r.to.z - r.from.z) * k; this.y = r.from.y + (r.to.y - r.from.y) * k + r.arc * 4 * k * (1 - k); this.grounded = false; this.vx = this.vz = this.vy = 0; this.speed = 0; this.safe = 0.3;
    if (k < 1) return; this.ride = null; this.y = r.to.y; this.grounded = true; this.world.sound('land', this); this.world.effects.step(this);
  }
  /** On a line, on the way to what it holds on to: a spot, or a foe. Returns how fast it goes along the ground. */
  reeling(dt) {
    const r = this.reel, to = r.foe ? { x: r.foe.x, y: r.foe.y + 0.3, z: r.foe.z } : r.to, dx = to.x - this.x, dz = to.z - this.z, flat = Math.hypot(dx, dz) || 0.01, dy = to.y + (flat > 1.5 && !r.foe ? 0.9 : 0) - this.y, l = Math.hypot(flat, dy);
    r.left -= dt; if (flat < (r.foe ? r.foe.r + 0.9 : 0.5) && Math.abs(dy) < 1.2) r.there = true;
    if (r.there || r.left <= 0 || this.hp <= 0) { this.reel = null; this.dash = 0; this.vx = (dx / flat) * (r.ledge ? 2 : 4); this.vz = (dz / flat) * (r.ledge ? 2 : 4); this.vy = r.foe ? 0 : r.ledge ? 2 : 4.5; this.safe = Math.max(this.safe ?? 0, 0.15); r.end?.(r.there); return [this.vx, this.vz]; }
    this.grounded = false; this.airTime = 1; this.gliding = this.flying = false; this.runs = null; this.dash = Math.max(this.dash, 0.05); this.dashKind = 'dash'; this.dashAt = { x: dx / flat, z: dz / flat }; this.yaw = Math.atan2(-dx, -dz);
    const v = Math.min(r.v, l / dt); this.vy = (dy / l) * v; return [(dx / l) * v, (dz / l) * v];
  }
  /** Whether what the hero is doing flies to where it is aimed. */
  aims() { const m = this.held?.m; if (m?.do === 'hook' && !m.dmg) return false; return !!(ARMS[this.weapon].far || (m && (m.far || m.do === 'bolt'))); }
  aimAt() { if ((this.attackTime < 0 && !this.act) || (this.attackTime >= 0 && !ARMS[this.weapon].far)) { this.wantYaw = null; return; } const m = this.held?.m ?? this.due?.m, far = ARMS[this.weapon].far, leaps = m && ['leap', 'rush', 'blink', 'move'].includes(m.do); if (this.act && !m && this.attackTime < 0) return; // it is on its way already
    const t = m?.do === 'hook' && !m.dmg ? null : leaps ? this.world.target(this, m.far || 6) : m ? this.world.target(this, m.far || (m.do === 'bolt' ? 20 : 6), !!(m.far || m.do === 'bolt')) : this.world.target(this, far ? ARMS[this.weapon].shot.far * (1 + this.stat('far')) + 2 : 6, far); this.wantYaw = t ? Math.atan2(this.x - t.x, this.z - t.z) : ARMS[this.weapon].far || this.held ? this.world.camYaw() : null; }

  /** The swing under way. Held back at the top of it, it charges, for someone who has learned that. */
  strike(dt, input) {
    if (this.attackTime < 0) return;
    const s = COMBOS[this.weapon][this.combo], quick = 1 + quickOf(this.stat('quick'));
    this.attackHeld = input.held('attack') ? (this.attackHeld ?? 0) + dt : -1e9;
    const top = s.windup * 0.92, may = this.has('charge') && this.attackHeld > TUNE.tap * 0.6 && !this.shot && this.attackTime < s.windup;
    if (may && this.attackTime + dt * quick >= top) {
      if (this.combo !== 2) { this.combo = 2; this.attackTime = COMBOS[this.weapon][2].windup * 0.9; }
      const was = this.power1; this.attackTime = COMBOS[this.weapon][2].windup * 0.9; this.power1 = clamp(((this.attackHeld - TUNE.tap) * (1 + this.stat('quickcharge'))) / (TUNE.charge * 0.9), 0, 1);
      this.world.effects.gather({ x: this.x, y: this.y + 1.2, z: this.z }, this.power1 >= 1 ? 'gold' : this.base.el, this.power1); if (this.power1 >= 1 && was < 1) { this.world.sound('charge', this, { pitch: 1.3 }); this.world.rumble(0.2, 0.5, 90); }
      return;
    }
    this.attackTime += dt * quick; const { windup, active, recover } = s;
    if (this.attackTime >= windup && this.attackTime <= windup + active) this.world.powers.blow(this, s, HURTS[this.combo] * (1 + (TUNE.charged - 1) * this.power1) * (this.power1 >= 1 ? 1 + this.stat('heavy') : 1), this.power1);
    if (this.next && this.attackTime > windup + active + recover * 0.35) { this.combo = (this.combo + 1) % 3; this.swing(); return; }
    if (this.attackTime > windup + active + recover) { this.attackTime = -1; this.since = 0; }
  }
  startDive(m) { this.cancel(); this.diving = { m, from: this.y, t: 0 }; this.gliding = true; this.flying = false; this.vy = 2.5; this.world.sound('call', this, { pitch: 1.2 }); }
  dive(dt) { this.diving.t += dt; this.vx = damp(this.vx, -Math.sin(this.yaw) * 7, 6, dt); this.vz = damp(this.vz, -Math.cos(this.yaw) * 7, 6, dt); this.vy = damp(this.vy, this.diving.t < 0.16 ? 2 : -TUNE.dive, this.diving.t < 0.16 ? 6 : 9, dt); this.world.effects.streak(this, dt); }
  crash() { const fell = clamp((this.diving.from - this.y) / 9, 0.35, 1.6); this.rest(this.diving.m); this.diving = null; this.world.powers.cast({ id: 'dive', do: 'nova', dmg: 34 * fell, r: 3.6 + fell * 1.4, el: 'stone', plain: true, fx: { push: 4, stun: 0.6 } }, 0); this.world.shake(0.9); }
}
