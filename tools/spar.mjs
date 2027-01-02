// Fights as they are really fought: the foes, powers and hero of the game itself on a flat field, with a plain sort of player at the controls, and nothing drawn. Slower than fights.mjs, but it knows how long a foe takes to reach somebody who runs.
// `node tools/spar.mjs [level] [levels above] [build ...]` prints seconds, health lost and how often the hero falls, for packs of three. A build is one of BUILDS in fights.mjs or a list of paths.
import { register } from 'node:module';
import { BUILDS, heroAt } from './fights.mjs';
import { FOE_IDS, foeById } from '../src/rules/foes.js';
import { healthOf, wayOf } from '../src/rules/loadout.js';
import { MOVES } from '../src/rules/moves.js';
import { ARMS } from '../src/rules/arms.js';
register('./three-loader.mjs', import.meta.url);
const THREE = await import('three'), { Zone } = await import('../src/world/zone.js'), { createFoes } = await import('../src/play/foes.js'), { createPowers } = await import('../src/play/powers.js'), { Me } = await import('../src/play/hero.js');

const SMALL = FOE_IDS.filter((id) => !foeById(id).big && !foeById(id).boss), DT = 1 / 30;
/** Stands in for everything that is only to be seen or heard. */
const nothing = new Proxy(function () {}, { get: (_, k) => (k === Symbol.toPrimitive ? () => 0 : k === Symbol.iterator ? function* () {} : k === 'then' ? undefined : nothing), apply: () => nothing, construct: () => nothing, set: () => true });
/**
 * One fight. skill: how often the player gets out of the way of a blow that is announced. kites: whether somebody with shots or spells backs away.
 * Returns { time, lost, fell }: lost is how much of all their health the hero was down at the worst moment.
 */
export async function spar(hero, kinds, level, { skill = 0.6, kites = true, footing = 0, most = 90 } = {}) {
  const zone = new Zone({ ground: () => 0, spawn: { x: 0, z: 0, yaw: 0 }, caves: [], sections: { open: () => true, at: () => 0, levels: [level] } }), fresh = new Set(), input = { move: { x: 0, y: 0 }, pressed: (k) => fresh.has(k), held: (k) => fresh.has(k) }; let time = 0, yaw = 0, lock = null;
  const w = { zone, scene: new THREE.Scene(), effects: nothing, me: null, talking: null, sound() {}, time: () => time, say() {}, deny: () => false, shake() {}, rumble() {}, text() {}, camYaw: () => yaw, camPitch: () => 0.1, cast() {}, row: () => null, near: () => false, others: () => [], spend: async () => {}, friend() {}, id: () => 'me', aim: () => lock, fell() {}, deed() {}, riding: () => false, fallen() {}, barred() {}, aura: () => 0, footing: () => footing, home() {}, petsNear: () => foes.pets.list.length > 0, bodyOf: () => ({ root: new THREE.Object3D(), pose() {}, dispose() {} }),
    target: (me, r) => (lock && lock.hp > 0 && Math.hypot(lock.x - me.x, lock.z - me.z) - lock.r < r ? lock : foes.closest(me.x, me.z, r)), ask(kind, data) { if (kind === 'hit') for (const [id] of data.list) { const f = foes.get(id); if (f && f.hp <= 0 && !f.gone) { foes.row({ id: `s/${id}`, zone: 's', dead: 1 }); const k = me.stat('killheal'); if (k) me.heal(k, true); } } } };
  const foes = (w.foes = createFoes(w)), powers = (w.powers = createPowers(w)), me = (w.me = new Me(w)); w.pets = foes.pets; me.become(hero); me.potions = 0; me.place(0, 0, 0, 0);
  kinds.forEach((kind, i) => { const most = healthOf(kind, level, 1, String(i)); foes.row({ id: `s/${i}`, zone: 's', kind, level, keeper: 'me', state: JSON.stringify([(i - 1) * 2.5, 0, -17 - (i % 2) * 2, Math.PI, 0]), hp: most, most }); foes.get(String(i)).pack = { reach: 60 }; });
  const arm = () => ARMS[me.weapon], spells = hero.slots.filter(Boolean).map((id) => MOVES.get(id)), distant = arm().far || spells.filter((m) => m.dmg && ((m.far ?? 0) > 8 || m.do === 'bolt')).length > 1; let peak = 0, seen = new Map(), turn = 1, pause = 0;
  while (time < most && me.hp > 0) {
    time += DT; fresh.clear(); const all = foes.all(); if (!all.length) break; if (!lock || lock.hp <= 0 || !all.includes(lock)) lock = null; const near = all.reduce((a, b) => (Math.hypot(b.x - me.x, b.z - me.z) < Math.hypot(a.x - me.x, a.z - me.z) ? b : a)); if (!lock || (pause -= DT) < 0) { lock = near; pause = 1.2; }
    const dx = lock.x - me.x, dz = lock.z - me.z, d = Math.hypot(dx, dz) - lock.r, gap = Math.hypot(near.x - me.x, near.z - me.z) - near.r; yaw = Math.atan2(-dx, -dz); let side = 0, ahead = 0;
    if (distant && kites) { ahead = gap < 9 ? -1 : d > 15 ? 1 : 0; side = gap < 9 ? 0.5 * turn : 0.3 * turn; if (Math.hypot(me.x, me.z) > 40) turn = Math.sin(time / 3) > 0 ? 1 : -1; } else ahead = d > 1.2 ? 1 : 0;
    for (const f of all) { const a = f.attack; if (!a || a.done || !(a.dmg > 0) || seen.get(f) === a || a.t < a.wait - 0.3) continue; seen.set(f, a); const close = Math.hypot(f.x - me.x, f.z - me.z); if (close < a.reach + 2.5 && Math.random() < skill && me.stamina > 25) { side = turn; ahead = 0; input.move.x = side; input.move.y = 0; fresh.add('dash'); me.startDash({ x: Math.cos(yaw) * side, z: -Math.sin(yaw) * side }); turn = -turn; break; } }
    input.move.x = side; input.move.y = ahead;
    const ready = spells.map((m, i) => [m, hero.slots.indexOf(m.id)]).find(([m]) => me.wait(m.id) <= 0 && (m.mp ?? 0) <= me.mp && !(m.pay && (me.mp > me.base.mp * 0.5 || me.hp < me.most * 0.5)) && (m.do === 'heal' && m.heal ? me.hp < me.most * 0.7 : true) && d < (m.far && !['leap', 'rush', 'blink'].includes(m.do) ? m.far * 0.85 : m.do === 'pet' || m.do === 'buff' ? 20 : (m.r ?? 3) + 1));
    if (ready && !me.act && !me.held) fresh.add(`s${ready[1]}`); else if (d < (arm().far ? 15 : 2)) fresh.add('attack');
    me.update(DT, input, yaw); foes.update(DT); powers.update(DT); peak = Math.max(peak, 1 - me.hp / me.stat('hp')); if ((Math.round(time / DT) & 31) === 0) await null;
  }
  return { time, lost: peak, fell: me.hp <= 0, left: foes.all().length };
}
/** The mean of some packs. */
export async function bout(build, level, { above = 0, packs = 12, ...more } = {}) {
  const hero = typeof build === 'string' ? heroAt(build, level) : build, out = []; for (let i = 0; i < packs; i++) { const id = SMALL[(i * 5) % SMALL.length]; out.push(await spar(hero, [id, id, SMALL[(i * 7 + 3) % SMALL.length]], Math.max(1, level + above), more)); }
  const mean = (k) => out.reduce((n, r) => n + Number(r[k]), 0) / out.length; return { time: mean('time'), lost: mean('lost'), fell: mean('fell') };
}
if (import.meta.url === `file://${process.argv[1]}`) {
  const [level = 4, above = 0, ...builds] = process.argv.slice(2), error = console.error; console.error = (...a) => { if (!/fetch|load/i.test(String(a[0]))) error(...a); };
  for (const b of builds.length ? builds : Object.keys(BUILDS)) { const r = await bout(b, +level, { above: +above, footing: +(process.env.FOOTING ?? 0) }); console.log(b.padEnd(28), `${r.time.toFixed(0)} s, ${(r.lost * 100).toFixed(0)}% lost, falls ${(r.fell * 100).toFixed(0)}%`); } process.exit(0);
}
