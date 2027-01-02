// Cliffs stop whoever is on foot, and still nobody is ever cut off.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createLand } from '../src/world/land.js';
import { Me } from '../src/play/hero.js';
import { newHero } from '../src/rules/hero.js';
import { MOVES } from '../src/rules/moves.js';

const quiet = new Proxy(() => quiet, { get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : quiet) });
const CLIMB = [...MOVES.values()].filter((m) => m.climb).slice(0, 1).map((m) => m.id);
const worldOf = (zone) => ({ zone, effects: quiet, sound() {}, deed() {}, aim: () => null, aura: () => 0, petsNear: () => false, deny() {}, rumble() {}, shake() {}, say() {}, text() {}, powers: quiet, foes: quiet, fell() {}, target: () => null, camYaw: () => 0 });

test('steep hills take climbing, gentle ones do not', () => {
  let climbs = 0, tried = 0; for (const seed of ['979300048', 'abc', '7']) {
  const zone = createLand(seed), cliffs = [], gentle = [];
  for (let i = 0; i < 60000 && (cliffs.length < 40 || gentle.length < 40); i++) {
    const a = i * 2.399, d = 60 + (i * 0.37) % 230, x = Math.cos(a) * d, z = Math.sin(a) * d, y = zone.height(x, z), s = zone.slope(x, z, y); if (!s.much) { const at = (k, q) => zone.height(x + Math.cos(q) * k, z + Math.sin(q) * k);
      for (let q = 0; q < 6.2; q += 0.5) { const rise = [2, 4, 6, 8].map((k) => at(k, q) - y), side = Math.min(at(6, q - 0.5), at(6, q + 0.5)) - y; if (rise[1] > 3.5 && rise[3] > 8 && side > 5 && cliffs.length < 40) { cliffs.push([x, z, q, y]); break; } if (rise[3] > 1.5 && rise[3] < 3.2 && rise.every((r, k) => k === 0 || Math.abs(r - rise[k - 1]) < 0.95) && gentle.length < 40) { gentle.push([x, z, q, y]); break; } } }
  }
  assert.ok(cliffs.length > 15 && gentle.length > 30, `${cliffs.length} ${gentle.length}`);
  const go = ([x, z, q, y], how, owned) => { const me = new Me(worldOf(zone)), hero = newHero('Ann', { kind: 'human' }); hero.owned = owned; hero.slots[0] = 'dex.mobility.dash'; me.become(hero); me.lose = () => {}; me.place(x, y, z, 0); const yaw = Math.atan2(-Math.cos(q), -Math.sin(q)); let t = 0, top = y; const input = { move: { x: 0, y: 1 }, look: { x: 0, y: 0 }, held: (k) => how === 'climb' && k === 'jump', pressed: (k) => (how === 'jump' && k === 'jump' && t % 6 === 0) || (how === 'dash' && k === 's0' && t % 9 === 0) || (how === 'climb' && k === 'jump' && t === 20) }; for (; t < 150; t++) { me.update(1 / 30, input, yaw); if (me.grounded || how === 'climb') top = Math.max(top, me.y); } return { up: top - y, far: Math.hypot(me.x - x, me.z - z) }; };
  const dash = ['dex.mobility.quick-feet', 'dex.mobility.dash'];
  for (const how of ['walk', 'jump', 'dash']) { const over = cliffs.filter((c) => go(c, how, dash).up > 5).length; assert.ok(over <= cliffs.length * 0.15, `${how}: ${over} of ${cliffs.length} got up`); }
  climbs += cliffs.filter((c) => go(c, 'climb', CLIMB).up > 4).length; tried += cliffs.length;
  const fine = gentle.filter((c) => go(c, 'walk', dash).far > 12).length; assert.ok(fine > gentle.length * 0.8, `${fine} of ${gentle.length}`);
  }
  assert.ok(climbs > tried * 0.5, `climbers: ${climbs} of ${tried}`); // how many spots can be climbed straight up goes by the world: between 4 and 7 in 10
});
