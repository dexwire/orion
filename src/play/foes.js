// Foes and the helpers that fight for the hero. For every foe, the computer of one player near it does the thinking (its keeper). The others see where it is and what it winds up to do, and each one works out whether their own hero gets hit.
import { createCharacter, loadLook, plainLook } from '../art/character.js';
import { foeAct, hitSound, swingOfArm, voiceOf } from '../art/manner.js';
import { createRockMonster } from '../art/rockmonster.js';
import { SPIRIT, veil } from '../art/veil.js';
import { ELEMENTS, MOVES, PETS, petLook } from '../rules/moves.js';
import { denOf, foeById, foeLevel, lookOf, membersOf, nameOf, ownOf } from '../rules/foes.js';
import { ALOOF, APART, EARLY, backOf, eased, missing, prey, refill, spent } from '../rules/hunts.js';
import { DEFENCES, GUARDED, WARDED, breaksGuard, coolOf, defenceOf, wardOf } from '../rules/defences.js';
import { BLIND, FORGETS, OPENED, WEARS, exposed, tapered, usedTo } from '../rules/might.js';
import { hasteOf, hurtsOf, loadoutOf, playersFor, wayOf } from '../rules/loadout.js';
import { biteOf, hitOf } from '../rules/hits.js';
import { AGAIN, HURRY, NIGHT, OPEN, SPENT, beatsOf, burnt, carried, hardened, partOf, poolsOf, scorch } from '../rules/worldboss.js';
import { likeOf, stoneOf } from '../world/biomes.js';
import { createOmen } from './omen.js';

const TAU = Math.PI * 2, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), round = (v) => Math.round(v * 100) / 100;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const SEEN = 62, WAKE = 46, SIGHT = 13, HEARS = [1.2, 6, 7], LEASH = 34, STEER = 0.12;
const SPOTS = ['pool', 'cone', 'line'];
const IMMUNE = ['fear', 'charm', 'sleep', 'silence', 'lift', 'blind']; // what the boss at the end of a world shrugs off
const PACE = 8; // seconds over which it is counted how fast that boss loses health
const LEAVES = ['leap', 'charge']; // moves that take a foe somewhere else, blinks too: none of them works while something holds it
const DUST = { snow: 'ice', icecave: 'ice', volcano: 'fire', magma: 'fire', crypt: 'shadow', gloom: 'shadow', crystal: 'shadow', shard: 'shadow', swamp: 'poison', fungal: 'poison', shrooms: 'poison' }; // what is left of a foe, by where it lived

/** What the figure of anyone needs to be posed. */
const still = () => ({ kind: 'foe', weapon: 0, combo: 0, x: 0, y: 0, z: 0, yaw: 0, speed: 0, vy: 0, grounded: true, airJumps: 0, attackTime: -1, blockedFlash: 0, charge: 0, domeless: 0, stun: 0, down: 0, stats: { downTime: 1.6, windup: 0.5, active: 0.2, recover: 0.4 }, freeze: 0, hearts: 9, dash: 0, dashKind: 'dash', dashX: 0, dashZ: 0, spin: 0, act: null, actTime: 0, actOut: -1, pushX: 0, pushZ: 0, taunter: null });

class Foe {
  constructor(id, kind, level, m, clan) {
    Object.assign(this, still(), { id, type: kind, kindOf: { ...foeById(kind), name: nameOf(kind, clan) }, level, home: { x: m.x, z: m.z }, biome: m.biome, seed: m.seed, fx: {}, vx: 0, vz: 0, rest: 0.6 + Math.random(), attack: null, model: null, made: false, fade: 0, seen: 0, wander: 0, goal: null, target: null, mine: false, to: null, burnt: 0, stuck: 0, turnWay: 1 });
    const scale = this.kindOf.scale ?? 1; this.r = (this.kindOf.rock ? 0.75 : 0.42) * scale; this.tall = (this.kindOf.rock ? 1.9 : 1.55) * scale; this.kind = this.kindOf.rock ? 'rock' : 'foe'; this.x = m.x; this.z = m.z;
    this.way = wayOf(id); this.cools = []; this.boon = null; this.grows(level);
  }
  /** What it can do at a level: what its kind is born with, and then what it has learned. Every computer works out the same. */
  grows(level) { this.level = level; this.knows = loadoutOf(this.type, level, this.way); this.def = defenceOf(this.type, level); this.moves = [...this.kindOf.moves, ...this.knows.moves, ...(this.def ? [[this.def, 0, DEFENCES[this.def].wait, DEFENCES[this.def].rest, 99, {}]] : [])]; // how it defends itself always comes last
    this.pace = this.kindOf.speed * (1 + this.knows.pace); }
  held() { const f = this.fx; return f.stun > 0 || f.slow > 0 || f.root > 0 || f.fear > 0 || f.sleep > 0; }
  /** Whether its guard is up. It cannot strike and hide behind it at once. */
  guarding() { return this.guardT > 0 && !(this.attack?.dmg > 0); }
  /** Whether it has a ward that still takes hits. */
  warded() { return this.shell > 0 && this.shellT > 0; }
  /** Whether it cannot leave its place: in vines, webs, nets, ice or traps, or out cold. */
  tied() { const f = this.fx; return f.root > 0 || f.stun > 0 || f.sleep > 0; }
  /** Whatever it was up to ends here, a jump or a run in the middle too. */
  halt() { this.attack?.marks?.forEach((m) => m.end()); this.attack = null; this.attackTime = -1; this.act = null; this.dash = 0; this.rest = Math.max(this.rest, 0.6); if (this.figure) { this.figure.move = null; this.figure.tired = 0; } }
}

export function createFoes(w) {
  const { zone, effects, scene } = w, { arena } = zone, omen = arena ? createOmen(scene, arena) : null, foes = new Map(), packs = zone.packs.map((p) => ({ ...p, members: membersOf(p) })), born = new Map(), making = []; let frames = 0;
  let sent = 0, look = 0, blows = [], blowT = 0;
  const dens = new Map((zone.caves ?? []).map((d) => [d.id, packs.filter((p) => p.cave === d.id)])), anew = new Map(); // who stands up again in a dungeon since everyone left its land: the id, and when that one was due
  const caves = new Map((zone.caves ?? []).map((d) => [d.id, d.cave]));
  const members = new Map(packs.flatMap((p) => p.members.map((m) => [m.id, { ...m, pack: p }])));

  // ---------------------------------------------------------------- Coming and going
  function row(r) { // from the server
    const id = r.id.slice(r.zone.length + 1); let f = foes.get(id);
    if (r.dead) { if (f && !f.gone) fall(f); return; }
    const state = parse(r.state), m = members.get(id) ?? { x: state?.[0] ?? 0, z: state?.[2] ?? 0, biome: zone.biomeAt?.(state?.[0] ?? 0, state?.[2] ?? 0) ?? 'forest', seed: 7 };
    if (f && (f.gone || f.type !== r.kind)) { retire(f); f = null; }
    if (!f) { f = new Foe(id, r.kind, r.level, m, zone.clan); f.pack = m.pack; if (state) { f.x = state[0]; f.z = state[2]; } f.y = zone.floor(f.x, f.z, (state?.[1] ?? m.pack?.y ?? zone.height(f.x, f.z)) + 1); f.den = zone.within(f.x, f.y + 0.6, f.z); foes.set(id, f); f.hp = r.hp; making.push(f); }
    if (f.most !== r.most && f.most) f.hp *= r.most / f.most; f.most = r.most; if (f.level !== r.level) f.grows(r.level); f.crowd = playersFor(f.type, f.level, f.most, f.way); f.haste = f.kindOf.world ? HURRY[partOf(r.hp / r.most) - 1] : hasteOf(f.level, f.crowd); f.mine = r.keeper === w.id();
    f.hp = f.owed > 0 ? Math.min(r.hp, f.hp) : r.hp;
    if (!f.mine && state) f.to = { x: state[0], y: state[1], z: state[2], yaw: state[3], speed: state[4] }; f.eyes = state?.[5] ?? null; // whom it is after, or * for a helper
  }
  const parse = (s) => { try { const v = JSON.parse(s || 'null'); return Array.isArray(v) ? v : null; } catch { return null; } };
  function build(f) {
    f.made = true;
    const put = (model) => { if (!foes.has(f.id) || foes.get(f.id) !== f) { model.dispose?.(); return; } f.model = model; model.root.scale.multiplyScalar(f.kindOf.scale ?? 1); scene.add(model.root); f.seen = 0; };
    if (w.bodyOf) return put(w.bodyOf(f));
    if (f.kindOf.rock) { const boss = f.kindOf.boss ? f.type : null; put(createRockMonster(f.seed % 3, f.kindOf.world ? 'end' : stoneOf(f.biome), boss)); if (boss) f.figure = { move: null, left: 0, total: 1, tired: 0, ram: false, awake: true, most: 9 }; }
    else { const look = plainLook(lookOf(f.type, f.seed, zone.clan)); f.weapon = look.weapon ?? 0; loadLook(look).then(() => put(createCharacter(look))).catch((e) => console.error(e)); }
  }
  // The bodies of everyone who lives here are fetched before they are needed: those close by at once, the others one by one. In the middle of a fight that would be a jerk
  const unmet = packs.flatMap((p) => p.members.map((m) => ({ m, p }))).filter(({ m }) => !foeById(m.kind).rock); let meets = 1;
  async function meet(far = Infinity, most = Infinity) {
    const me = w.me, met = new Set(), list = []; unmet.sort((a, b) => Math.hypot(a.p.x - me.x, a.p.z - me.z) - Math.hypot(b.p.x - me.x, b.p.z - me.z));
    for (let i = 0; i < unmet.length && list.length < most; i++) { const { m, p } = unmet[i]; if (Math.hypot(p.x - me.x, p.z - me.z) > far) break; if (!met.has(m.kind)) { met.add(m.kind); list.push(m); } unmet.splice(i--, 1); }
    await Promise.all(list.map((m) => loadLook(plainLook(lookOf(m.kind, m.seed, zone.clan))))).catch((e) => console.warn(e));
  }
  function retire(f) { if (f.model) { scene.remove(f.model.root); f.model.dispose?.(); } f.attack?.marks?.forEach((m) => m.end()); foes.delete(f.id); }
  function fall(f) { f.gone = 0.01; f.hp = 0; f.hearts = 0; f.down = f.stats.downTime; f.attack?.marks?.forEach((m) => m.end()); f.attack = null; const big = f.kindOf.boss ? 2.4 : f.kindOf.big ? 1.8 : 1; effects.crumble(f, DUST[f.biome] ?? DUST[likeOf(f.biome)] ?? 'gold', big); w.sound(f.kindOf.rock || f.kindOf.boss ? 'crumble' : 'fall', f, { pitch: 1.2 / big ** 0.5 }); w.fallen(f); }
  /** Whether anything in a cave, or without one on the hills, can matter here: not through the rock. */
  function open(den) { const me = w.me, mine = zone.under(me); if (mine === den) return true; const by = (c) => !c || Math.hypot(c.mouth.x - me.x, c.mouth.z - me.z) < WAKE; return by(mine) && by(den); }
  const where = (r) => { try { const s = JSON.parse(r.state); return { x: s[0], z: s[2] }; } catch { return null; } };
  /** Whether one of them is down: below ground until the dungeon fills again, and on the hills for a time. */
  const fallen = (id) => { const dead = w.row(id)?.dead; return denOf(id) ? dead > 0 : dead > Date.now(); }, coming = (id) => { const r = w.row(id); return !!r?.dead && anew.get(id) === r.dead; };
  /** Asks for the foes that nobody close by thinks for yet. */
  function wake() {
    const list = [], me = w.me, now = Date.now(), jobs = w.jobs?.() ?? [], due = jobs.length ? missing(jobs, packs, fallen, (s) => zone.sections.open(s)) : null, all = [me, ...(w.others?.() ?? [])].map((o) => { const in_ = zone.within(o.x, o.y + 0.6, o.z); return { x: o.x, z: o.z, den: zone.under(o), section: in_ ? zone.caves.find((d) => d.cave === in_)?.section : zone.sections.at(o.x, o.z) }; });
    for (const j of jobs) { const left = eased(j, packs, fallen, (s) => zone.sections.open(s)); if (left !== null) w.ease?.(j, left); }
    for (const d of zone.caves ?? []) if (!all.some((o) => o.section === d.section)) for (const m of refill(dens.get(d.id), (id) => w.row(id)?.dead ?? 0, due, now)) anew.set(m, w.row(m).dead); // nobody is in that land any more
    const early = (m, r, den) => (den ? coming(m.id) : due?.has(m.id)) && r.dead - backOf(r.kind, m.id) < now - EARLY - 1000 && !all.some((o) => Math.hypot(o.x - m.x, o.z - m.z) < (o.den === den ? ALOOF : APART)); // back before its time, because a job would run short or the dungeon starts over
    for (const p of packs) {
      if (!zone.sections.open(p.section) || Math.hypot(p.x - me.x, p.z - me.z) > WAKE || !open(p.cave ? caves.get(p.cave) : null)) continue;
      const level = foeLevel(zone.sections.levels[p.section] + (p.boss || p.giant ? 1 : 0)), again = (m, r) => { const f = foes.get(m.id); return r.keeper === w.id() && !r.dead && (r.level !== level || r.kind !== m.kind) && r.hp >= r.most && !(f && (f.target || f.angry)); }; // those who are still unhurt go by who is here now
      for (const m of p.members) { const r = w.row(m.id); const down = !!r?.dead && (!!p.cave || r.dead > now), soon = down && early(m, r, p.cave ? caves.get(p.cave) : null); if (r && !soon && !again(m, r) && (down || (!r.dead && (r.keeper === w.id() || w.near(r.keeper, where(r)))))) continue; list.push({ id: m.id, kind: m.kind, level, ...(soon && { early: true }), state: r && !r.dead ? r.state : JSON.stringify([round(m.x), round(zone.height(m.x, m.z, p.y === undefined ? p.y : p.y + 1)), round(m.z), 0, 0]) }); }
    }
    for (const f of foes.values()) if (!members.has(f.id) && !f.gone) { const r = w.row(f.id); if (r && !r.dead && r.keeper !== w.id() && !w.near(r.keeper, where(r)) && Math.hypot(f.x - me.x, f.z - me.z) < WAKE) list.push({ id: f.id, kind: f.type, level: f.level, state: r.state }); }
    if (list.length) w.ask('claim', { list: list.slice(0, 12) });
  }

  // ---------------------------------------------------------------- Being hit
  /** The hero here lands a blow. */
  function strike(f, damage, fx, el, { crit, from = w.me, as = hitOf(el), path, sort, plain, single, full } = {}) {
    if (f.hp <= 0) return; if (damage > 0 && single && dodges(f, from)) { f.angry ??= w.id(); f.shown = 5; w.text({ x: f.x, y: f.y + f.tall, z: f.z, tall: 0 }, 'Dodged', '#c8d4e8'); return; } const bite = f.plain ? 1 : biteOf(f.type, as), unseen = !f.target && !f.angry, sly = unseen && w.me.sneak && sort !== 'pet' ? 1.5 : 1; damage = Math.round(damage * bite * sly * (f.fx.weak > 0 ? 1.3 : 1) * (1 - (f.boon?.guard ?? 0)) * (exposed(f.fx) ? OPENED : 1) * (f.kindOf.world ? through(f, from, damage) : 1)); damage = defend(f, damage, fx, from, full);
    f.by = { path, sort }; if (damage > 0) { if (crit) w.deed('crit'); if (unseen && sort !== 'pet') w.deed('unseen'); if (sly > 1) word(f, 'Sneak attack', '#c8a8ff'); else if (bite !== 1) word(f, bite > 1 ? 'Weak' : 'Resists', bite > 1 ? '#ffb03c' : '#9aa8b8'); } f.hp = Math.max(f.hp > 0 && damage < f.hp ? 1 : 0, f.hp - damage); f.owed = 0.8; f.shown = 5;
    blows.push([f.id, damage, fx, round(from.x), round(from.z)]); if (fx && (fx.root || fx.stun || fx.lift || fx.sleep)) f.heldEl = el; struck(f, fx, from, w.id(), damage > 0);
    const at = { x: f.x, y: f.y + f.tall * 0.6, z: f.z }; effects.hit(at, el, crit ? 1.7 : 1, plain); if (f.kindOf.rock) effects.chip(at); if (damage > 0) w.text({ x: f.x, y: f.y + f.tall, z: f.z, tall: 0 }, String(damage), crit ? '#ffd23c' : bite > 1 ? '#ffb86a' : bite < 1 ? '#a8b4c2' : '#ffffff', crit || sly > 1);
    if (blowT > 0.1 || f.hp <= 0) flush();
  }
  /** How much of a blow gets through to the boss at the end of a world: nothing from outside its arena, little from afar, and more while it is spent. */
  function through(f, from, damage) {
    if (!arena.holds(w.me, 2.5)) { if (damage > 0) word(f, 'Step inside', '#9aa8b8'); return 0; }
    const k = carried(Math.hypot(from.x - f.x, from.z - f.z, (from.y ?? f.y) - f.y)); if (k < 0.9 && damage > 0) word(f, 'Too far away', '#9aa8b8'); return k * (f.spent > 0 ? OPEN : hardened(f.losing ?? 0, f.crowd));
  }
  /** Jumps aside from one blow or shot, if it sees it coming and nothing holds it. Whoever strikes decides, and everyone sees it. */
  function dodges(f, from) {
    if (f.def !== 'dodge' || f.defT > w.time() || f.attack || !f.grounded || f.tied() || f.fx.slow > 0 || f.fx.blind > 0 || f.fx.fear > 0 || f.fx.charm > 0 || (!f.target && !f.angry)) return false;
    const dx = f.x - from.x, dz = f.z - from.z, l = Math.hypot(dx, dz) || 1, side = Math.random() < 0.5 ? 1 : -1, d = { k: 'foe', id: f.id, i: f.moves.length - 1, at: [round(f.x), round(f.z)], to: [round(f.x + (dz / l) * side * 3), round(f.z - (dx / l) * side * 3)], yaw: round(Math.atan2(dx, dz)) };
    wind(d); w.cast(d); return true;
  }
  /** What a guard or a ward leaves of a blow. full: a fully charged one, which breaks a guard. */
  function defend(f, damage, fx, from, full) {
    if (f.warded()) { if (fx?.weak || fx?.silence) { f.shell = 0; word(f, 'Ward gone', '#c8a8ff'); return damage; } if (damage <= 0) return damage; chip(f); return Math.max(1, Math.round(damage * (1 - WARDED))); }
    if (!f.guarding()) return damage; if (full || breaksGuard(fx)) { f.guardT = 0; f.fx.stun = Math.max(f.fx.stun ?? 0, full ? 1 : 0); word(f, 'Guard broken', '#ffb03c'); return damage; }
    const dx = from.x - f.x, dz = from.z - f.z, l = Math.hypot(dx, dz) || 1; if (damage <= 0 || (-dx * Math.sin(f.yaw) - dz * Math.cos(f.yaw)) / l < 0.1) return damage; // from behind, or from the side
    word(f, 'Guarded', '#9aa8b8'); w.sound('clash', f, { gain: 0.35, pitch: 1.1 }); return Math.max(1, Math.round(damage * (1 - GUARDED)));
  }
  /** One hit less that a ward takes. */
  function chip(f) { f.shell--; effects.dome(f, f.tall * 0.8, 'moon'); if (f.shell <= 0) word(f, 'Ward gone', '#c8a8ff'); else word(f, 'Warded', '#9aa8b8'); }
  /** Says now and then, above a foe, how well an attack works on it. */
  function word(f, text, color) { if (f.said === text && w.time() - f.saidAt < 2.5) return; f.said = text; f.saidAt = w.time(); w.text({ x: f.x, y: f.y + f.tall + 0.35, z: f.z, tall: 0 }, text, color); }
  function flush() { if (blows.length) w.ask('hit', { list: blows.splice(0) }); blowT = 0; }
  function struck(f, fx, from, who, hurt) {
    f.hearts -= 0.5; f.pushX = f.x - from.x; f.pushZ = f.z - from.z; if (hurt) { f.freeze = 0.05; f.angry = who; f.calm = 0; }
    if (hurt && !fx?.sleep) f.fx.sleep = 0;
    if (!fx) return; const fixed = f.fx.root > 0, firm = f.kindOf.boss ? 0.25 : f.kindOf.big ? 0.45 : 1, l = Math.hypot(f.pushX, f.pushZ) || 1;
    for (let [k, v] of Object.entries(fx)) {
      if (f.kindOf.world && IMMUNE.includes(k)) continue;
      if (WEARS.includes(k) && v > 0) { const all = v; v *= usedTo(f.inured ?? 0); f.inured = (f.inured ?? 0) + all; }
      if (k === 'push') { if (fixed) continue; f.vx += (f.pushX / l) * v * 2.6 * firm; f.vz += (f.pushZ / l) * v * 2.6 * firm; } else if (k === 'pull') { f.vx -= (f.pushX / l) * v * 2.2 * firm; f.vz -= (f.pushZ / l) * v * 2.2 * firm; } else if (k === 'lift') { if (firm === 1) { f.vy = 8; f.grounded = false; } f.fx.stun = Math.max(f.fx.stun ?? 0, v * firm); } else if (k === 'taunt') { f.taunt = { who, left: v }; } else if (k === 'burn' || k === 'venom' || k === 'bleed') { f.fx.burn = Math.max(f.fx.burn ?? 0, v); f.burner = who; f.burnEl = k === 'burn' ? 'fire' : k === 'venom' ? 'poison' : 'blood'; } else f.fx[k] = Math.max(f.fx[k] ?? 0, v * (k === 'weak' || k === 'soft' ? (f.kindOf.world ? 0.4 : 1) : firm));
      if (k === 'charm') { f.target = null; f.look = 0; }
    }
    if ((f.fx.stun > 0 || f.fx.sleep > 0 || fx.charm || f.fx.fear > 0 || f.fx.silence > 0) && f.attack && !f.attack.done && !f.kindOf.boss) f.halt();
    if (f.tied()) { if (LEAVES.includes(f.attack?.move) && !f.attack.done) f.halt(); if (!fx.pull && !fx.push) f.vx = f.vz = 0; }
  }
  /** Somebody else's blow did something. */
  function shake(list, who) { if (who === w.id()) return; for (const [id, fx, x, z] of list) { const f = foes.get(id); if (f && f.hp > 0) { if (f.warded()) { if (fx?.weak || fx?.silence) f.shell = 0; else f.shell--; } if (breaksGuard(fx)) f.guardT = 0; struck(f, fx || null, { x, z }, who, true); effects.hit({ x: f.x, y: f.y + f.tall * 0.6, z: f.z }, 'force'); f.shown = 4; } } }

  // ---------------------------------------------------------------- Thinking
  /** Whom it could go after. Nobody else follows a hero onto the floor where the world ends. */
  function targetsFor(f) { if (f.kindOf.world) return [w.me, ...w.others()].filter((o) => o.hp > 0 && arena.holds(o, 1.5) && !(o === w.me && o.hidden())).concat(pets.list.filter((p) => p.hp > 0 && arena.holds(p) && (!p.still || p.bait))); if (f.fx.charm > 0) return near(f.x, f.z, 16, f).filter((o) => o !== f); const all = [], safe = (o) => !!arena?.holds(o, 2); if (w.me.hp > 0 && !w.me.hidden() && !safe(w.me)) all.push(w.me); for (const o of w.others()) if (o.hp > 0 && !safe(o)) all.push(o); for (const p of pets.list) if (p.hp > 0 && (!p.still || p.bait)) all.push(p); return all; }
  function think(f, dt) {
    const weak = f.level <= Math.max(1, w.me.hero.best - 3) && !f.kindOf.boss, all = targetsFor(f), from = Math.hypot(f.x - f.home.x, f.z - f.home.z), leash = f.pack?.reach ? f.pack.reach + 5 : LEASH, bold = w.me.hero.bounty ? 1 : 1;
    f.look = (f.look ?? 0) - dt; if (f.taunt && (f.taunt.left -= dt) <= 0) f.taunt = null;
    if (f.look <= 0) {
      f.look = 0.3 + Math.random() * 0.2; let best = null, near = 1e9; const back = (t, d) => d > 0.1 && -(t.x - f.x) * Math.sin(f.yaw) - (t.z - f.z) * Math.cos(f.yaw) < (t.sneak ? 0.4 : 0.1) * d, sight = (t, d) => (f.kindOf.world ? 99 : f.angry ? 30 : f.kindOf.boss ? (t.sneak ? (back(t, d) ? 3 : 10) : 24) : t.sneak ? (back(t, d) ? HEARS[0] : HEARS[1]) : back(t, d) ? HEARS[2] : SIGHT * bold); // behind their backs they only hear
      for (const t of all) { let d = Math.hypot(t.x - f.x, t.z - f.z); const sees = sight(t, d); if (Math.abs(t.y - f.y) > (f.kindOf.world ? 40 : 9) || zone.apart(t, f) || Math.hypot(t.x - f.home.x, t.z - f.home.z) > leash + 6) continue; if (t === w.me && w.me.has('timid') && weak && f.angry !== w.id()) continue; if (f.taunt?.who === (t.id ?? w.id())) d = 0; else if (t.bait) d *= 0.3; else if (f.angry && f.angry === (t.id ?? w.id())) d *= 0.6; if (d < near && d < sees && (f.angry || (d < 5 && !t.sneak) || zone.sight({ x: f.x, y: f.y + 1.2, z: f.z }, { x: t.x, y: t.y + 1, z: t.z }, 0.1) > 0.95)) { near = d; best = t; } }
      if (best && !f.target) { cry(f); f.shown = 4; for (const o of foes.values()) if (o !== f && o.pack === f.pack && !o.angry) o.angry = f.angry ?? 'pack'; }
      if (from > leash) best = null; f.target = best;
      if (!best) { f.calm = (f.calm ?? 0) + 0.35; if (f.calm > 3) f.angry = null; if (f.calm > 6 && f.hp < f.most && from < 6) { f.full = true; f.hp = f.most; f.calm = 0; } } else f.calm = 0;
    }
    const t = f.target, sp = (t ? runs(f, t) : 1) * f.pace * (f.fx.slow > 0 ? 0.5 : 1) * (1 + (f.boon?.speed ?? 0)); let go = null, fast = sp;
    if (f.fx.fear > 0 && t) go = { x: f.x * 2 - t.x, z: f.z * 2 - t.z };
    else if (f.attack) return move(f, dt, null, 0);
    else if (t) {
      const dx = t.x - f.x, dz = t.z - f.z, d = Math.hypot(dx, dz) - f.r, far = f.kindOf.far; f.rest -= dt * (f.fx.slow > 0 ? 0.6 : 1) * (1 + f.knows.quick + (f.haste ?? 0) + (f.boon?.quick ?? 0));
      if (f.def && f.def !== 'dodge' && !(f.defT > w.time()) && !(f.fx.silence > 0) && !f.boon && d < (f.angry ? 26 : 7)) return begin(f, f.moves.length - 1, t);
      if (f.kindOf.world && f.rest <= 0 && (f.due || (f.part > 1 && w.time() > f.night))) { f.due = false; f.night = w.time() + AGAIN; return begin(f, f.moves.findIndex(([move]) => move === NIGHT), t); }
      if (f.rest <= 0 && !(f.fx.silence > 0)) { const can = f.moves.map((m, i) => [m, i]).filter(([m, i]) => useful(f, m, i, d)), learned = can.filter(([m]) => m[5]?.id), from = learned.length && Math.random() < 0.6 ? learned : can, last = from.filter(([, i]) => i !== f.last), list = last.length ? last : from; if (list.length) { const [m, i] = list[Math.floor(Math.random() * list.length)]; f.last = i; if (m[5]?.cool) f.cools[i] = w.time() + m[5].cool; return begin(f, i, t); } }
      f.face = Math.atan2(-dx, -dz);
      if (far && d < far * 0.55) go = { x: f.x - dx, z: f.z - dz }; else if (!far && d < 1.1 && f.rest > 0) { f.side = f.side ?? (Math.random() < 0.5 ? 1 : -1); go = { x: f.x + dz * f.side, z: f.z - dx * f.side }; fast = sp * 0.35; } else if (d > (far ? far * 0.85 : 0.9)) go = t; else if (far) { f.side = f.side ?? (Math.random() < 0.5 ? 1 : -1); go = { x: f.x + dz * f.side, z: f.z - dx * f.side }; fast = sp * 0.3; }
    } else if (from > 4) { go = f.home; fast = sp * (f.angry ? 1.2 : 0.6); }
    else { f.wander -= dt; if (f.wander < 0) { f.wander = 2 + Math.random() * 5; const a = Math.random() * TAU; f.goal = Math.random() < 0.6 ? { x: f.home.x + Math.cos(a) * 3, z: f.home.z + Math.sin(a) * 3 } : null; } if (f.goal && Math.hypot(f.goal.x - f.x, f.goal.z - f.z) > 0.6) { go = f.goal; fast = sp * 0.35; } }
    if (f.fx.root > 0) go = null; move(f, dt, go, fast);
  }
  /** From level 2 on, those who fight up close run at whoever keeps away from them. */
  const runs = (f, t) => (f.level < 2 || f.kindOf.far || f.held() ? 1 : 1 + clamp((Math.hypot(t.x - f.x, t.z - f.z) - f.r - 2.5) / 3, 0, 1) * clamp(7.2 / f.pace - 1, 0, 1));
  function move(f, dt, go, fast) {
    let sx = 0, sz = 0;
    if (go) {
      let dx = go.x - f.x, dz = go.z - f.z; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
      for (const o of near(f.x, f.z, 2.5, f)) if (o !== f && o.hp > 0) { const ox = f.x - o.x, oz = f.z - o.z, d = Math.hypot(ox, oz) || 0.01, over = f.r + o.r + 0.5 - d; if (over > 0) { dx += (ox / d) * over * 1.4; dz += (oz / d) * over * 1.4; } }
      if (f.stuck > 0.25) { const s = f.turnWay; [dx, dz] = [dx * 0.3 + dz * s, dz * 0.3 - dx * s]; f.stuck -= dt * 0.35; }
      const m = Math.hypot(dx, dz) || 1; sx = (dx / m) * fast; sz = (dz / m) * fast;
    }
    f.speed = damp(f.speed, go ? fast : 0, 9, dt); const ox = f.x, oz = f.z, k = go ? f.speed / (fast || 1) : 0;
    { const hill = zone.slope(f.x, f.z, f.y), [wx, wz] = f.grounded ? zone.onFoot(hill, sx * k, sz * k) : [sx * k, sz * k]; f.x += (wx + f.vx) * dt; f.z += (wz + f.vz) * dt; } const fade = Math.exp(-6 * dt); f.vx *= fade; f.vz *= fade;
    zone.push(f, f.r * 0.8, Math.min(f.tall, 1.8)); if (go && Math.hypot(f.x - ox, f.z - oz) < fast * k * dt * 0.35) { f.stuck += dt; if (f.stuck > 0.25 && f.stuck < 0.3) { f.turnWay = Math.random() < 0.5 ? 1 : -1; f.stuck = 1; } }
    const yaw = f.target && !(f.fx.fear > 0) ? f.face : go ? Math.atan2(-sx, -sz) : null; if (yaw !== null && yaw !== undefined) f.yaw = wrap(f.yaw + wrap(yaw - f.yaw) * (1 - Math.exp(-(f.guardT > 0 ? 2 : f.kindOf.big || f.kindOf.boss ? 4 : 8) * dt)));
  }
  /** Whether a move would do something now, with its target so far away. */
  function useful(f, [move, , , , reach, more = {}], i, d) {
    if (f.cools[i] > w.time() || (LEAVES.includes(move) && f.tied())) return false;
    if (move in DEFENCES || move === NIGHT || (more.from ?? 1) > (f.part ?? 1) || (more.to ?? 9) < (f.part ?? 1)) return false; // those have their own time
    if (move === 'mend') return f.hp < f.most * 0.65 || (more.all && near(f.x, f.z, 9, f).some((o) => o.mine && o.hp < o.most * 0.6));
    if (move === 'boon') return !f.boon && d < 12; if (move === 'call') return !(f.called >= (more.id ? 2 : 3)) && !f.id.includes('+');
    if (move === 'cone' || move === 'line') return d < reach * 0.8; if (move === 'ring') return d < reach * 0.7;
    return d < reach * (move === 'bite' || move === 'slam' ? 0.85 : 1) && !((move === 'charge' || (move === 'leap' && !more.blink)) && d < 3);
  }
  function begin(f, i, t) {
    if (f.moves[i][5]?.farthest) t = targetsFor(f).reduce((a, b) => (Math.hypot(b.x - f.x, b.z - f.z) > Math.hypot(a.x - f.x, a.z - f.z) ? b : a), t); // whoever keeps away is who it jumps at
    const [move, , , , reach, more = {}] = f.moves[i], led = 0.35, to = [round(t.x + (t.vx ?? 0) * led), round(t.z + (t.vz ?? 0) * led)], yaw = round(Math.atan2(f.x - to[0], f.z - to[1])), d = { k: 'foe', id: f.id, i, at: [round(f.x), round(f.z)], to, yaw };
    if (more.n && move === 'pool') d.spots = Array.from({ length: more.n - 1 }, () => { const a = Math.random() * TAU, o = 3 + Math.random() * 6; return [round(t.x + Math.cos(a) * o), round(t.z + Math.sin(a) * o)]; });
    if (move === 'cone' || move === 'line') { const out = (o) => [round(f.x - Math.sin(yaw) * (f.r + o)), round(f.z - Math.cos(yaw) * (f.r + o))], at = move === 'cone' ? [0.14, 0.42, 0.76].map((k) => out(reach * k)) : Array.from({ length: Math.round(reach / 2) }, (_, n) => out(1 + n * 2)); d.to = at[0]; d.spots = at.slice(1); }
    if (move === 'leap') { const l = Math.hypot(to[0] - f.x, to[1] - f.z), k = Math.min(1, reach / l); d.to = [round(f.x + (to[0] - f.x) * k), round(f.z + (to[1] - f.z) * k)]; }
    if (move === NIGHT) d.spots = poolsOf(arena, f, arena.r, Math.random); if (f.kindOf.world && move === 'leap') { const l = Math.hypot(d.to[0] - arena.x, d.to[1] - arena.z), k = Math.min(1, (arena.r - 4) / (l || 1)); d.to = [round(arena.x + (d.to[0] - arena.x) * k), round(arena.z + (d.to[1] - arena.z) * k)]; }
    wind(d); w.cast(d);
  }
  /** What a foe lets out. Stone and the very big growl, everyone else grunts. Never a whole pack at once, and never the same one over and over. */
  let lastCry = -9;
  function cry(f, gain = 1) {
    const now = w.time(), big = f.kindOf.boss || f.kindOf.big; if (now - (f.cried ?? -9) < (big ? 2.5 : 1.6) || (!big && now - lastCry < 0.3)) return; f.cried = lastCry = now; const size = (f.kindOf.scale ?? 1) ** 0.5;
    if (big || f.kindOf.rock) w.sound('growl', f, { gain: gain * (big ? 1.5 : 1), pitch: (big ? 0.75 : 1.1) / size }); else w.sound('grunt', f, { gain, pitch: (0.85 + ((f.seed ?? f.id.length * 7) % 5) * 0.09) / size });
  }
  /** A foe winds up: from its keeper, or from here. */
  function wind(d) {
    const f = foes.get(d.id); if (!f || f.hp <= 0 || !f.moves[d.i] || (LEAVES.includes(f.moves[d.i][0]) && f.tied())) return;
    const [move, dmg, wait, rest, reach, more = {}] = f.moves[d.i] ?? [], colors = f.kindOf.world ? ['#ff3c1c', '#ffc86a'] : more.el ? ELEMENTS[more.el] : ['#ff5a3c', '#ffd0a0'];
    f.attack?.marks?.forEach((m) => m.end()); f.yaw = d.yaw; const a = f.attack = { move, dmg: dmg * hurtsOf(f.type, f.level, f.way, f.crowd) * (1 + (f.boon?.might ?? 0)), wait, rest, reach, more, t: 0, to: d.to, spots: [d.to, ...(d.spots ?? [])], from: { x: f.x, z: f.z }, marks: [] }, warn = (x, z, r) => a.marks.push(effects.circles.add(x, z, zone.floor(x, z, f.y + 1.5), r, colors));
    if (move === 'slam') warn(f.x - Math.sin(f.yaw) * f.r * 0.6, f.z - Math.cos(f.yaw) * f.r * 0.6, reach); if (move === 'leap') warn(d.to[0], d.to[1], more.r); a.rs = a.spots.map((_, n) => (move === 'cone' ? reach * [0.16, 0.24, 0.34][n] : move === 'line' ? 1.15 : more.r)); if (SPOTS.includes(move)) a.spots.forEach(([x, z], n) => warn(x, z, a.rs[n])); if (more.id) { if (Math.hypot(f.x - w.me.x, f.z - w.me.z) < 26) w.text({ x: f.x, y: f.y + f.tall + 0.5, z: f.z, tall: 0 }, MOVES.get(more.id).name, colors[1]); f.shown = Math.max(f.shown ?? 0, 3); } if (move === 'charge') { a.marks.push(effects.circles.add(f.x - Math.sin(f.yaw) * 1.6, f.z - Math.cos(f.yaw) * 1.6, f.y, 1.1 + f.r * 0.5, colors)); } if (move === 'ring') warn(f.x, f.z, f.r + 1.2);
    if (move in DEFENCES) { f.defT = w.time() + coolOf(f.def, f.level); if (move === 'guard') { f.guardT = DEFENCES.guard.time; w.sound('clash', f, { gain: 0.3, pitch: 0.8 }); } else if (move === 'dodge') w.sound('dash', f, { pitch: 1.3, gain: 0.6 }); }
    f.combo = move === 'slam' || move === 'leap' || move === 'ring' ? 2 : f.combo === 0 ? 1 : 0; f.stats = { downTime: 1.6, windup: wait, active: 0.18, recover: 0.4 }; f.rest = rest;
    f.act = foeAct(move, more, f.weapon ?? 0); f.actOut = -1; if (move in DEFENCES) f.attackTime = -1; else if (!f.act || f.kindOf.rock) f.attackTime = 0;
    if (f.figure && !(move in DEFENCES)) Object.assign(f.figure, { move: move === 'ring' || move === 'leap' ? 'ring' : 'slam', left: wait + 0.25, total: wait });
    a.beats = beatsOf(f.moves[d.i], d); if (a.beats && omen) { a.beat = 0; omen.show(a.beats[0].shape); a.marks.push({ fill() {}, end: omen.hide }); w.sound(move === NIGHT ? 'dark' : 'charge', f, { pitch: move === NIGHT ? 0.5 : 0.7, gain: 1.4 }); if (move === NIGHT) { w.sound('roar', f, { pitch: 0.6, gain: 1.4 }); w.nightfall?.(); } }
    cry(f, 0.55);
  }
  const harm = (f, a, o) => !(f.fx.charm > 0) && w.me.hurt(a.dmg * (f.kindOf.world ? scorch(w.me.stat('hp')) : 1) * (f.fx.soft > 0 ? 0.5 : 1) * (0.9 + Math.random() * 0.2), o.at ?? f, { el: a.more.el, foe: f, ...o, ...(a.more.fx && { fx: a.more.fx, ...(a.more.fx.push && { shove: a.more.fx.push }) }) }) && (a.more.drain && f.mine && mend(f, 0.05), true);
  /** It gets some of its health back. */
  function mend(f, share) { const more = Math.min(f.most - f.hp, Math.round(f.most * share)); if (more <= 0) return; f.hp += more; f.healed = (f.healed ?? 0) + more; w.text({ x: f.x, y: f.y + f.tall, z: f.z, tall: 0 }, `+${more}`, '#7ae07a'); }
  function bitePets(f, a, x, z, r) { if (f.mine) for (const p of pets.list) if (Math.hypot(p.x - x, p.z - z) < r + 0.4) { p.hp -= a.dmg; p.hearts -= 0.5; } }
  function act(f, dt) {
    const a = f.attack, me = w.me; if (!a) return; a.t += dt; const blind = f.fx.blind > 0 && Math.random() < BLIND; for (const m of a.marks) m.fill(Math.min(1, a.t / a.wait));
    if (f.attackTime >= 0) f.attackTime = a.t; if (f.act) { f.actTime = a.t; f.actOut = a.t >= a.wait ? a.t - a.wait : -1; } if (f.figure) f.figure.left = Math.max(0, a.wait + 0.25 - a.t);
    if (a.beats) { burning(f, a, dt); return; }
    if (a.move === 'leap' && a.more.blink) { if (a.t >= a.wait && !a.done) { effects.wisp(f, a.more.el); if (f.mine || !f.to) { f.x = a.to[0]; f.z = a.to[1]; } } } else if (a.move === 'leap') { const k = Math.min(1, Math.max(0, (a.t - a.wait * 0.45) / (a.wait * 0.55))); if (f.mine || !f.to) { f.x = a.from.x + (a.to[0] - a.from.x) * k; f.z = a.from.z + (a.to[1] - a.from.z) * k; } f.hop = Math.sin(k * Math.PI) * 2.4; }
    if (a.move === 'dodge' && a.t < DEFENCES.dodge.time) { const k = Math.min(1, a.t / DEFENCES.dodge.time), q = 1 - (1 - k) ** 2, was = a.gone ?? 0; a.gone = q; if (f.mine || !f.to) { f.x += (a.to[0] - a.from.x) * (q - was); f.z += (a.to[1] - a.from.z) * (q - was); zone.push(f, f.r * 0.8, 1.6); } f.hop = Math.sin(k * Math.PI) * 0.5; return; }
    if (a.move === 'charge' && a.t > a.wait && a.t < a.wait + a.reach / 15) { if (!a.ran) { a.ran = true; a.marks.forEach((m) => m.end()); w.sound('dash', f, { pitch: 0.7, gain: 1.3 }); } f.dash = f.kindOf.rock ? 0 : 0.2; f.speed = 9; if (f.mine) { f.x -= Math.sin(f.yaw) * 15 * dt; f.z -= Math.cos(f.yaw) * 15 * dt; zone.push(f, f.r * 0.8, 1.6); } effects.puff(f, 1, 1.5, 0.25); if (!a.hit && !blind && Math.hypot(me.x - f.x, me.z - f.z) < f.r + 1.1 && Math.abs(me.y - f.y) < 1.8) a.hit = harm(f, a, { shove: 11 }); bitePets(f, { ...a, dmg: a.dmg * dt * 3 }, f.x, f.z, f.r + 1); if (a.t + dt >= a.wait + a.reach / 15) { f.dash = 0; f.attack = null; f.attackTime = -1; f.speed = 0; } return; }
    if (a.t >= a.wait && !a.done && a.move !== 'charge') {
      a.done = true; const d = Math.hypot(me.x - f.x, me.z - f.z);
      if (f.fx.charm > 0 && f.mine && a.dmg) for (const o of near(a.to[0], a.to[1], a.more.r ?? 1.6, f)) if (o !== f) w.powers.strike(o, a.dmg * 2.2, 'pet', { el: a.more.el ?? 'mind', from: f }); if (a.move !== 'ring') a.marks.forEach((m) => m.end());
      if (a.move === 'bite') { const [swish, tone = 1] = f.kindOf.rock ? ['swingHammer', 0.8] : swingOfArm(f.weapon ?? 4); w.sound(swish, f, { pitch: tone * 0.9, gain: 0.8 }); const ahead = (-(me.x - f.x) * Math.sin(f.yaw) - (me.z - f.z) * Math.cos(f.yaw)) / (d || 1); if (!blind && d < f.r + a.reach && (ahead > 0.25 || d < f.r + 0.6) && Math.abs(me.y - f.y) < 1.7) harm(f, a, {}); bitePets(f, a, f.x - Math.sin(f.yaw), f.z - Math.cos(f.yaw), a.reach * 0.7); }
      if (a.move === 'slam' || a.move === 'leap') { const at = a.move === 'leap' ? { x: a.to[0], z: a.to[1], y: f.y } : { x: f.x - Math.sin(f.yaw) * f.r * 0.6, z: f.z - Math.cos(f.yaw) * f.r * 0.6, y: f.y }, r = a.move === 'leap' ? a.more.r : a.reach; f.hop = 0; effects.slam(at, r); w.sound('slam', at, { gain: f.kindOf.boss ? 1.3 : 0.8 }); if (Math.hypot(me.x - at.x, me.z - at.z) < 18) w.shake(f.kindOf.boss ? 0.8 : 0.35); if (!blind && Math.hypot(me.x - at.x, me.z - at.z) < r + 0.2 && me.y - f.y < 1.3) harm(f, a, { at, shove: 9 }); bitePets(f, a, at.x, at.z, r); }
      if (SPOTS.includes(a.move)) a.spots.forEach(([x, z], n) => { const r = a.rs[n], y = zone.floor(x, z, f.y + 1.5), at = { x, y, z }; effects.ring(at, r, a.more.el ?? 'force', 0.7); if (!n) { w.sound(a.more.el ? voiceOf(a.more.el) : 'thump', at, { gain: 0.8, pitch: 0.9 }); w.sound('boom', at, { gain: 0.25, pitch: 1.4 }); } if (!a.hit && Math.hypot(me.x - x, me.z - z) < r && me.y - y < 1.6) { const was = harm(f, a, { at: a.move === 'pool' ? at : { x: f.x, y: f.y, z: f.z }, kind: 'ground' }); if (a.move !== 'pool') a.hit = was; } bitePets(f, a, x, z, r); if (a.more.time) { const s = { f, a, x, y, z, r, left: a.more.time, beat: 0.9, el: a.more.el ?? 'force', time: a.more.time }; stains.push(s); effects.spectacle.field(s); } });
      if (a.move === 'ward') { f.shell = wardOf(f.type); f.shellT = DEFENCES.ward.time; effects.boon(f, 'ward', a.more.el ?? 'moon'); w.sound('dome', f, { pitch: 1.2, gain: 0.7 }); }
      if (a.move === 'boon') { w.sound(a.more.el ? voiceOf(a.more.el) : 'dome', f, { pitch: 0.85, gain: 0.8 }); for (const o of a.more.all ? [f, ...near(f.x, f.z, 9, f).filter((q) => q !== f)] : [f]) { const { guard, might, speed, quick, time: left } = a.more; o.boon = { guard, might, speed, quick, left, el: a.more.el }; effects.boon(o, (guard ?? 0) >= (might ?? 0) + (quick ?? 0) + (speed ?? 0) ? 'ward' : 'flex', a.more.el ?? 'gold'); } }
      if (a.move === 'mend') { w.sound('heal', f, { pitch: 0.8 }); for (const o of a.more.all ? [f, ...near(f.x, f.z, 9, f).filter((q) => q !== f)] : [f]) { effects.lift(o, a.more.el); if (o.mine) mend(o, a.more.share * (o.kindOf.boss || o.kindOf.big ? 0.4 : 1)); } }
      if (a.move === 'shoot') { w.sound(a.more.el === 'force' || !a.more.el ? 'sling' : a.more.el === 'steel' ? 'swingSword' : voiceOf(a.more.el), f, { pitch: 0.9, gain: 0.7 }); const n = a.more.n ?? 1, yaw = Math.atan2(f.x - a.to[0], f.z - a.to[1]); for (let i = 0; i < n; i++) { const b = a.more.all ? yaw + (i / n) * TAU : yaw + (n > 1 ? (i / (n - 1) - 0.5) * Math.min(1.5, n * 0.17) : 0) + (blind ? 0.6 : 0); darts.push({ x: f.x - Math.sin(b) * f.r, y: f.y + Math.min(1.3, f.tall * 0.6), z: f.z - Math.cos(b) * f.r, a: b, v: f.kindOf.boss ? 11 : 13, left: a.reach + 5, foe: f, attack: a, model: effects.flying.make(a.more.el === 'force' ? 'stone' : 'orb', a.more.el ?? 'force', f.kindOf.boss ? 1.6 : 1.1), el: a.more.el ?? 'force' }); } }
      if (a.move === 'ring') { a.ring = 0; w.sound('boom', f, { pitch: 0.7 }); effects.slam(f, 3.5); }
      if (a.move === 'call' && f.mine) { f.called = (f.called ?? 0) + 1; f.cried = -9; cry(f, 1.6); w.ask('claim', { list: Array.from({ length: a.more.n }, (_, i) => { const b = Math.random() * TAU; return { id: `${f.id}+${a.more.ghost ? 'g' : ''}${f.called}${i}`, kind: a.more.own ? ownOf(f.type, zone.clan, a.more.kind) : a.more.kind, level: Math.max(1, f.level - 1), state: JSON.stringify([round(f.x + Math.cos(b) * 4), round(f.y), round(f.z + Math.sin(b) * 4), 0, 0]) }; }) }); }
    }
    if (a.ring !== undefined) { const was = a.ring; a.ring += dt * 8.5; if (Math.random() < dt * 60) for (let i = 0; i < 5; i++) { const b = Math.random() * TAU, p = { x: f.x + Math.cos(b) * a.ring, z: f.z + Math.sin(b) * a.ring }; p.y = zone.floor(p.x, p.z, f.y + 1) + 0.2; effects.trail(p, a.more.el ?? 'force', 3); effects.trail({ ...p, y: p.y + 0.3 }, a.more.el ?? 'force', 2); } const d = Math.hypot(me.x - f.x, me.z - f.z); if (!a.hit && d > was - 0.5 && d < a.ring + 0.3 && me.y - zone.height(me.x, me.z, me.y + 0.3) < 0.7 && a.ring < a.reach) a.hit = harm(f, a, { shove: 8, kind: 'ground' }); a.marks[0]?.end(); if (a.ring > a.reach) { f.attack = null; } }
    else if (a.t > a.wait + 0.45) f.attack = null;
    if (!f.attack || a.t > a.wait + 0.5) { f.attackTime = -1; f.act = null; if (f.figure) { f.figure.move = null; f.figure.tired = 0; } }
  }

  /** The great attacks of the boss at the end of a world: one after the other, each shows where it will burn, and then it does. Nothing but being somewhere else, or a dash at the right moment, helps against light. */
  function burning(f, a, dt) {
    const beat = a.beats[a.beat], last = a.more.last ?? 0.3, me = w.me, night = a.move === NIGHT; if (!beat) { a.marks.forEach((m) => m.end()); f.attack = null; f.attackTime = -1; if (night) { f.spent = SPENT; f.fx.stun = 0; w.worn?.(f); } return; }
    const from = a.beat ? a.beats[a.beat - 1].at + last : 0, over = a.t - beat.at; if (over < 0) { omen?.fill(Math.max(0, (a.t - from) / (beat.at - from))); if (night && Math.random() < dt * 30) { const b = Math.random() * TAU, d = Math.random() * 12 + 3; effects.trail({ x: f.x + Math.cos(b) * d, y: f.y + 1 + Math.random() * 5, z: f.z + Math.sin(b) * d }, 'light', 3); } return; }
    if (!beat.hot) { beat.hot = true; w.shake(night ? 1 : 0.6); w.sound('boom', f, { pitch: night ? 0.6 : 0.9, gain: 1.2 }); w.sound('blaze', f, { pitch: night ? 0.7 : 1, gain: 0.9 }); effects.wide(f, night ? 22 : 9, 'light'); }
    omen?.flash(Math.max(0.01, 1 - over / last)); if (!beat.hit && arena?.holds(me, 2) && burnt(beat.shape, me.x, me.z)) beat.hit = harm(f, a, { shove: 4, kind: 'light', at: { x: f.x, y: f.y, z: f.z } });
    if (f.mine) for (const p of pets.list) if (!p.lit?.includes(beat) && burnt(beat.shape, p.x, p.z)) { (p.lit ??= []).push(beat); p.hp -= a.dmg * 0.5; p.hearts -= 0.5; }
    if (over >= last) { a.beat++; if (a.beats[a.beat]) omen?.show(a.beats[a.beat].shape); }
  }
  /** What the boss at the end of a world goes through: it changes twice on the way down, and is spent for a moment after every night. */
  function changing(f, dt) {
    if (f.mine) { const dx = f.x - arena.x, dz = f.z - arena.z, k = (arena.r - 4) / (Math.hypot(dx, dz) || 1); if (k < 1) { f.x = arena.x + dx * k; f.z = arena.z + dz * k; } } // it stays away from the edge, so that nobody has to step outside to reach it
    if (f.mine) { if ([w.me, ...w.others()].some((o) => o.hp > 0 && arena.holds(o, 4))) f.left = 0; else if ((f.left = (f.left ?? 0) + dt) > 4 && f.hp < f.most) { f.full = true; f.hp = f.most; f.spent = 0; f.angry = null; f.halt(); } } // as soon as nobody is left in there, the fight is over
    const share = f.hp / f.most, over = Math.max(0, (f.share ?? share) - share); f.share = share; f.losing = (f.losing ?? 0) * Math.exp(-dt / PACE) + over / PACE; // how fast it loses health, over the last few seconds
    const part = partOf(share); if (f.part === undefined || part < f.part) { f.part = part; f.night = w.time() + AGAIN; f.due = false; }
    if (part > f.part) { f.part = part; f.due = true; f.haste = HURRY[part - 1]; effects.wide(f, 12, 'light'); effects.lift(f, 'light'); w.sound('roar', f, { pitch: 0.5, gain: 1.6 }); w.shake(1); w.changed?.(f, part); }
    if (f.spent > 0) { f.spent -= dt; f.stun = Math.max(f.stun, 0.1); f.shown = 3; if (Math.random() < dt * 20) effects.trail({ x: f.x + (Math.random() - 0.5) * f.r * 2, y: f.y + Math.random() * f.tall, z: f.z + (Math.random() - 0.5) * f.r * 2 }, 'light', 2); }
  }

  /** Places that go on hurting for a while. */
  const stains = [];
  function staining(dt) {
    for (const s of stains) {
      s.left -= dt; s.beat -= dt; if (Math.random() < dt * 14) effects.field(s.x, s.z, s.y, s.r, s.a.more.el ?? 'force');
      if (s.beat <= 0) { s.beat = 0.8; if (Math.hypot(w.me.x - s.x, w.me.z - s.z) < s.r && Math.abs(w.me.y - s.y) < 1.4) harm(s.f, { ...s.a, dmg: s.a.dmg * 0.5 }, { at: s, kind: 'ground', shove: 0 }); }
    }
    for (let i = stains.length - 1; i >= 0; i--) if (stains[i].left <= 0 || stains[i].f.hp <= 0) stains.splice(i, 1);
  }

  // ---------------------------------------------------------------- What foes throw
  const darts = [];
  function throwing(dt) {
    const me = w.me;
    for (let i = darts.length - 1; i >= 0; i--) {
      const s = darts[i]; s.x -= Math.sin(s.a) * s.v * dt; s.z -= Math.cos(s.a) * s.v * dt; s.left -= s.v * dt; const g = zone.height(s.x, s.z, s.y) + 0.8; if (s.y < g) s.y = damp(s.y, g, 9, dt); else if (s.y > g + 0.5) s.y = damp(s.y, g + 0.3, 1.6, dt);
      s.model.position.set(s.x, s.y, s.z); s.model.rotation.y = s.a; effects.trail(s, s.el, 1.1); let over = s.left <= 0 || zone.solid(s.x, s.y, s.z, 0.12) || w.powers.stops(s.x, s.z, s.y);
      if (!over && Math.hypot(me.x - s.x, me.z - s.z) < 0.62 && s.y > me.y - 0.2 && s.y < me.y + 1.8 && me.dash <= 0) { s.attack.dmg && harm(s.foe, s.attack, { at: { x: s.x + Math.sin(s.a), z: s.z + Math.cos(s.a) }, kind: 'shot', shove: 3 }); over = true; }
      for (const p of pets.list) if (!over && Math.hypot(p.x - s.x, p.z - s.z) < 0.7) { p.hp -= s.attack.dmg; over = true; }
      if (over) { w.sound(hitSound(s.el), s, { gain: 0.45 }); effects.hit(s, s.el, 0.8); effects.flying.drop(s.model); darts.splice(i, 1); }
    }
  }

  // ---------------------------------------------------------------- Helpers
  const pets = {
    list: [],
    call(m, dmg) {
      const me = w.me, [, , , speed, more] = PETS[m.pet], look = petLook(m.pet, me.hero.look), n = m.n ?? 1; for (const p of pets.list) if (p.from === m.id) p.left = 0;
      for (let i = 0; i < n; i++) { const a = me.yaw + (i / n) * TAU, p = Object.assign(still(), { pet: true, sort: m.pet, from: m.id, look, speed0: speed, x: me.x + Math.sin(a) * 1.6, y: me.y, z: me.z + Math.cos(a) * 1.6, yaw: me.yaw, r: 0.4, left: m.time, dmg: dmg * (1 + me.stat('petmight')), most: (60 + me.stat('hp') * 0.4) * (m.big ? 2.5 : 1) * (1 + me.stat('pethp')), still: m.still || more?.bait, bait: more?.bait, el: m.el, far: m.far ?? (look.weapon >= 2 && !m.big ? 11 : 0), wait: 0.4 + i * 0.15, weapon: look.weapon, big: m.big, slot: i }); p.hp = p.most; pets.list.push(p); figure(p); effects.lift(p, m.el); effects.puff({ x: p.x, y: p.y + 0.4, z: p.z }, 8, 1.8, 0.3); }
    },
    update(dt) {
      const me = w.me;
      for (const p of pets.list) {
        p.left -= dt; p.wait -= dt; p.freeze = 0; if (p.attackTime >= 0) { p.attackTime += dt; if (p.attackTime > 0.8) p.attackTime = -1; }
        const aim = w.aim(), t = !p.dmg ? null : aim && Math.hypot(aim.x - p.x, aim.z - p.z) < 18 ? aim : closest(p.x, p.z, p.far || 13), reach = p.far || 1.5 * (p.big ? 1.7 : 1); let go = null;
        if (t) { const d = Math.hypot(t.x - p.x, t.z - p.z) - t.r; if (d > reach) go = t; else if (p.wait <= 0) { p.wait = p.far ? 0.75 : p.big ? 1.5 : 1; p.attackTime = 0; p.combo = (p.combo + 1) % 2; p.stats = { downTime: 1, windup: 0.2, active: 0.15, recover: 0.3 }; if (p.far) { effects.arc({ x: p.x, y: p.y + 0.7, z: p.z }, { x: t.x, y: t.y + t.tall * 0.5, z: t.z }, p.el ?? 'gold'); w.sound(p.weapon === 3 || !p.weapon ? voiceOf(p.el) : 'sling', p, { gain: 0.4 }); } else if (p.big) { effects.slam(t, 2.2); w.sound('slam', t, { gain: 0.5 }); } else w.sound(...((s) => [s[0], p, { pitch: s[1] ?? 1, gain: 0.45 }])(swingOfArm(p.weapon ?? 4))); w.powers.strike(t, p.dmg, 'pet', { fx: me.base.petfx, el: p.el ?? 'steel', from: p }); if (p.big) for (const o of near(t.x, t.z, 2.4)) if (o !== t) w.powers.strike(o, p.dmg * 0.6, 'pet', { el: 'steel', from: p }); } p.yaw = wrap(p.yaw + wrap(Math.atan2(p.x - t.x, p.z - t.z) - p.yaw) * (1 - Math.exp(-10 * dt))); }
        else { const a = me.yaw + Math.PI * 0.75 + p.slot * 0.7, x = me.x - Math.sin(a) * 2, z = me.z - Math.cos(a) * 2; if (Math.hypot(x - p.x, z - p.z) > 1.4) go = { x, z }; }
        if (p.still) go = null; if (Math.hypot(me.x - p.x, me.z - p.z) > 26 && !p.still) { p.x = me.x + 1; p.z = me.z + 1; p.y = me.y; }
        if (go) { const dx = go.x - p.x, dz = go.z - p.z, l = Math.hypot(dx, dz) || 1; p.speed = damp(p.speed, p.speed0, 8, dt); { const [wx, wz] = zone.onFoot(zone.slope(p.x, p.z, p.y), (dx / l) * p.speed, (dz / l) * p.speed); p.x += wx * dt; p.z += wz * dt; } if (!t) p.yaw = wrap(p.yaw + wrap(Math.atan2(-dx, -dz) - p.yaw) * (1 - Math.exp(-10 * dt))); for (const o of pets.list) if (o !== p) { const ox = p.x - o.x, oz = p.z - o.z, d = Math.hypot(ox, oz) || 0.1; if (d < 0.9) { p.x += (ox / d) * dt * 2; p.z += (oz / d) * dt * 2; } } zone.push(p, 0.38, 1.4); } else p.speed = damp(p.speed, 0, 10, dt);
        p.y = damp(p.y, zone.floor(p.x, p.z, p.y + 0.6), 14, dt); p.model?.pose(p, dt, w.time()); if (p.model && p.sort === 'ghost') veil(p.model.root, SPIRIT[0], SPIRIT[1]);
        if (p.model) { p.model.root.position.set(p.x, p.y, p.z); p.model.root.rotation.y = p.yaw; }
      }
      for (const p of pets.list.filter((q) => q.left <= 0 || q.hp <= 0)) { effects.puff({ x: p.x, y: p.y + 0.5, z: p.z }, 9, 1.6, 0.3); drop(p); }
      pets.list = pets.list.filter((p) => !p.over);
    },
    clear() { pets.list.forEach(drop); pets.list = []; },
  };
  function figure(p) { loadLook(p.look).then(() => { if (p.over) return; p.model = createCharacter(p.look); scene.add(p.model.root); }).catch((e) => console.error(e)); }
  function drop(p) { p.over = true; if (p.model) { scene.remove(p.model.root); p.model.dispose(); } }

  // ---------------------------------------------------------------- Finding them
  /** Everyone around a spot, on the same side of the rock as the hero, or as who. */
  function near(x, z, r, who = w.me) { const out = []; for (const f of foes.values()) if (f.hp > 0 && Math.abs(f.x - x) < r + f.r && Math.abs(f.z - z) < r + f.r && !zone.apart(f, who)) out.push(f); return out; }
  function closest(x, z, r, but) { let best = null, d = r; for (const f of near(x, z, r)) { if (but?.has(f)) continue; const l = Math.hypot(f.x - x, f.z - z) - f.r; if (l < d) { d = l; best = f; } } return best; }
  function front(me, r) { let best = null, much = 1e9; for (const f of near(me.x, me.z, r + 2)) { const dx = f.x - me.x, dz = f.z - me.z, d = Math.hypot(dx, dz) || 0.01, ahead = (-dx * Math.sin(me.yaw) - dz * Math.cos(me.yaw)) / d; if (d - f.r > r || Math.abs(f.y - me.y) > 2.6 || (ahead < 0.1 && d - f.r > 0.7)) continue; const v = d - ahead * 2; if (v < much) { much = v; best = f; } } return best; }

  function update(dt) {
    const me = w.me; look -= dt; if (look <= 0) { look = 0.5; for (const f of foes.values()) { f.den = zone.within(f.x, f.y + 0.6, f.z); f.far = !open(f.den); } wake(); } sent += dt; blowT += dt; if (blowT > 0.1) flush();
    if ((meets -= dt) < 0) { meets = 0.5; if (unmet.length) meet(Infinity, 1); }
    if (making.length && ++frames % 3 === 0) { making.sort((a, b) => Math.hypot(b.x - me.x, b.z - me.z) - Math.hypot(a.x - me.x, a.z - me.z)); const k = making.findLastIndex((f) => !f.far), f = making[k]; if (f && !foes.has(f.id)) making.splice(k, 1); else if (f && Math.hypot(f.x - me.x, f.z - me.z) < SEEN) { making.splice(k, 1); build(f); } }
    const list = [];
    for (const f of foes.values()) {
      if (f.gone) { f.gone += dt; f.down = Math.max(0.95, f.down - dt * 0.4); if (f.gone > 1.5 && f.model) { f.model.root.position.y -= dt * 1.2; f.model.root.scale.multiplyScalar(1 - dt * 1.3); } else if (f.model) { f.model.pose(f, dt, w.time()); f.model.root.position.set(f.x, f.y, f.z); } if (f.gone > 3) retire(f); continue; }
      f.owed = Math.max(0, (f.owed ?? 0) - dt); f.freeze = Math.max(0, f.freeze - dt); f.shown = Math.max(0, (f.shown ?? 0) - dt);
      if (f.inured > 0) f.inured = Math.max(0, f.inured - dt * FORGETS);
      for (const k in f.fx) f.fx[k] = Math.max(0, f.fx[k] - dt); f.stun = Math.max(f.fx.stun ?? 0, f.fx.sleep ?? 0); if (f.kindOf.world) changing(f, dt);
      if (f.fx.burn > 0) { f.burnt += dt; if (Math.random() < dt * 8) effects.field(f.x, f.z, f.y + 0.4, f.r, f.burnEl ?? 'fire'); if (f.burnt > 0.5) { f.burnt = 0; if (f.burner === w.id()) { const d = Math.max(1, Math.round((3 + me.stat('ember')) * me.base.scale * (1 + tapered(me.stat('spell'))) * (f.plain ? 1 : biteOf(f.type, hitOf(f.burnEl ?? 'fire', 'spell'))))); if (f.warded()) chip(f); f.hp = Math.max(1, f.hp - d); blows.push([f.id, d, 0, f.x, f.z]); w.text({ x: f.x, y: f.y + f.tall, z: f.z, tall: 0 }, String(d), ELEMENTS[f.burnEl ?? 'fire'][0]); } } }
      if (f.fx.slow > 0 && Math.random() < dt * 4) effects.field(f.x, f.z, f.y + 0.3, f.r, 'ice'); 
      if (f.boon) { if ((f.boon.left -= dt) <= 0) f.boon = null; else if (Math.random() < dt * 9) effects.trail({ x: f.x, y: f.y + Math.random() * f.tall, z: f.z }, f.boon.el ?? 'gold', 1.6); }
      if (f.guardT > 0) { f.guardT = f.tied() ? 0 : f.guardT - dt; } f.blocking = f.guarding(); if (f.shellT > 0 && (f.shellT -= dt) > 0 && f.shell > 0 && Math.random() < dt * 14) { const b = Math.random() * TAU; effects.trail({ x: f.x + Math.cos(b) * f.r * 1.6, y: f.y + Math.random() * f.tall, z: f.z + Math.sin(b) * f.r * 1.6 }, 'moon', 2.2); }
      if (f.mine) { if (f.stun > 0) { move(f, dt, null, 0); } else think(f, dt); }
      else if (f.to) { const d = Math.hypot(f.to.x - f.x, f.to.z - f.z); if (d > 6) { f.x = f.to.x; f.z = f.to.z; } f.x = damp(f.x, f.to.x, 9, dt); f.z = damp(f.z, f.to.z, 9, dt); f.yaw = f.attack ? f.yaw : wrap(f.yaw + wrap(f.to.yaw - f.yaw) * (1 - Math.exp(-9 * dt))); f.speed = damp(f.speed, f.to.speed, 8, dt); f.target = f.shown > 0 ? 1 : f.target; }
      act(f, dt); if (f.hop > 0 && !['leap', 'dodge'].includes(f.attack?.move)) f.hop = Math.max(0, f.hop - dt * 9); // caught in the middle of a jump
      const floor = zone.floor(f.x, f.z, f.y + 0.6, 0.3, 0.2); if (!f.grounded || f.y > floor + 0.6) { f.vy -= 20 * dt; f.y += f.vy * dt; f.grounded = false; if (f.y <= floor) { f.y = floor; f.vy = 0; f.grounded = true; } } else f.y = damp(f.y, floor, 16, dt);
      const m = f.model, away = Math.hypot(f.x - me.x, f.z - me.z); if (m) { m.root.visible = away < SEEN + 8 && !f.far; f.seen = Math.min(1, f.seen + dt * 2.5); if (m.root.visible) { m.pose(f, dt, w.time()); if (f.id.includes('+g')) veil(m.root, SPIRIT[0], SPIRIT[1]); m.root.position.set(f.x, f.y + (f.hop ?? 0), f.z); m.root.rotation.y = f.yaw; } }
      if (away > SEEN + 25 && !f.kindOf.boss) { retire(f); continue; }
      if (f.mine && sent > STEER) { const s = JSON.stringify([round(f.x), round(f.y), round(f.z), round(f.yaw), round(f.speed), ...(f.target ? [f.target === w.me ? w.id() : f.target.id && !foes.has(f.target.id) ? f.target.id : '*'] : [])]); if (s !== f.told || f.full || f.healed) { f.told = s; list.push(f.full ? [f.id, s, 'full'] : f.healed ? [f.id, s, f.healed] : [f.id, s]); f.full = false; f.healed = 0; } }
    }
    omen?.update(w.time()); if (sent > STEER) { sent = 0; if (list.length) w.ask('steer', { list }); } throwing(dt); staining(dt); pets.update(dt);
  }
  return { omen, get: (id) => foes.get(id), all: () => [...foes.values()].filter((f) => f.hp > 0), near, closest, front, strike, row, wind, shake, meet, update, pets, packs, /** Who is about for a job, as in rules/hunts.js. */ prey: (j) => prey(j, packs, fallen, (s) => zone.sections.open(s)), /** The land to leave before the dungeon of a job fills again, or undefined. */ leave: (j) => (spent(j, packs, fallen, (s) => zone.sections.open(s), coming) ? zone.caves.find((d) => d.id === (/^d\d+/.exec(j.zone)?.[0]))?.section ?? j.section : undefined), lost(id) { const f = foes.get(id); if (f) retire(f); }, clear() { pets.clear(); for (const f of [...foes.values()]) retire(f); stains.length = 0; darts.splice(0).forEach((s) => effects.flying.drop(s.model)); } };
}

