// Nobody gets through a hill, whichever way they come through the air.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createLand } from '../src/world/land.js';
import { Me } from '../src/play/hero.js';
import { newHero } from '../src/rules/hero.js';
import { MOVES } from '../src/rules/moves.js';

const quiet = new Proxy(() => quiet, { get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : quiet) });
test('flying, gliding and dashing into hills', () => {
  const zone = createLand('979300048'), world = { zone, effects: quiet, sound() {}, deed() {}, aim: () => null, aura: () => 0, petsNear: () => false, deny() {}, rumble() {}, shake() {}, say() {}, text() {}, powers: quiet, foes: quiet, fell() {}, target: () => null, camYaw: () => 0 };
  let deepest = 0, stuck = 0, runs = 0;
  for (const way of ['fly', 'glide', 'climb', 'dash']) for (let i = 0; i < 40; i++) {
    const me = new Me(world), hero = newHero('Ann', { kind: 'human' }); hero.owned = ['dex.mobility.quick-feet', 'dex.mobility.dash', 'dex.wings.fledgling', 'dex.wings.glide', 'dex.wings.flight']; hero.slots[0] = 'dex.mobility.dash'; me.become(hero); me.lose = () => {};
    const a = (i / 40) * Math.PI * 2, d = 60 + (i % 5) * 45, x = Math.cos(a) * d, z = Math.sin(a) * d, yaw = Math.atan2(-x, -z); me.place(x, zone.height(x, z) + 2.5, z, yaw); me.grounded = false;
    const held = way === 'climb' ? 'jump' : way === 'fly' ? 'none' : 'jump', input = { move: { x: 0, y: 1 }, look: { x: 0, y: 0 }, held: (k) => k === held, pressed: (k) => way === 'dash' && k === 's0' };
    for (let t = 0; t < 240; t++) {
      if (way === 'fly' || way === 'climb') { me.gliding = me.flying = true; me.wind = 100; me.grounded = false; } if (way === 'fly' && t === 0) me.vy = 3; if (way === 'glide') { me.wind = 0; me.gliding ||= !me.grounded; }
      me.update(1 / 30, input, yaw); deepest = Math.max(deepest, zone.height(me.x, me.z, me.y + 0.5) - me.y);
    }
    runs++; if (Math.hypot(me.x - x, me.z - z) < 1) stuck++; assert.ok(Number.isFinite(me.x + me.y + me.z));
  }
  assert.ok(deepest < 0.6, `at most this deep in the ground: ${deepest.toFixed(2)}`); assert.ok(stuck < runs / 4, `${stuck} of ${runs} did not get anywhere`);
});

test('sneaking, gliding, flying and diving are switched from their buttons', () => {
  const said = [], zone = createLand('979300048'), world = { zone, effects: quiet, sound() {}, deed() {}, aim: () => null, aura: () => 0, petsNear: () => false, deny: (k, why) => { said.push(why); }, rumble() {}, shake() {}, say() {}, text() {}, powers: quiet, foes: quiet, fell() {}, target: () => null, camYaw: () => 0 };
  const me = new Me(world), hero = newHero('Ann', { kind: 'human' }); hero.owned = ['dex.stealth.sneaker', 'dex.wings.fledgling', 'dex.wings.glide', 'dex.wings.flight']; const ids = ['sneak', 'glide', 'fly', 'dive'].map((m) => [...MOVES.values()].find((q) => q.move === m).id); hero.owned = [...ids, 'dex.wings.fledgling']; hero.slots = [...ids, null, null]; me.become(hero); me.lose = () => {}; me.place(60, zone.height(60, 60), 60, 0);
  let press = null, hold = null; const input = { move: { x: 0, y: 0 }, look: { x: 0, y: 0 }, held: (k) => k === hold, pressed: (k) => k === press }, go = (k, t = 1) => { press = k; me.update(1 / 30, input, 0); press = null; for (let i = 1; i < t; i++) me.update(1 / 30, input, 0); }, on = () => ids.map((id) => +me.on(id)).join('');
  go(null, 5); go('s0'); assert.equal(on(), '1000'); go('s0'); assert.equal(on(), '0000'); go('s1'); assert.equal(on(), '0000'); assert.match(said.pop(), /Jump first/); go('s3'); assert.match(said.pop(), /air/);
  go('s2', 20); assert.equal(on(), '0010'); const y = me.y; hold = 'jump'; go(null, 30); assert.ok(me.y > y + 2, 'jump climbs'); hold = null; go('jump', 15); assert.equal(on(), '0010', 'jumping does not end it'); go('s2'); assert.equal(on(), '0000'); go('s1', 3); assert.equal(on(), '0100'); go(null, 10); assert.equal(on(), '0100', 'nothing has to be held');
  go(null, 120); go('s2', 20); me.wind = 3; me.attackTime = -1; const high = me.y; go(null, 20); assert.equal(on(), '0000', 'out of breath'); go('s2', 2); assert.equal(on(), '0000', 'not again in the air'); assert.match(said.pop(), /tired/); const hp = me.hp; go(null, 60); assert.ok(me.y < high && me.grounded && me.hp === hp, 'down without harm');
  go(null, 30); go('s2', 10); me.act = 'cast'; me.held = { m: {}, t: -99, power: 0, slot: 9 }; const wind = me.wind; for (let i = 0; i < 20 && me.flying; i++) { me.act = 'cast'; me.update(1 / 30, { ...input, held: () => true }, 0); } assert.ok(me.wind < wind - 5, 'also while busy'); me.cancel(); go('s2', 90);
  go('s2', 40); go('s3', 3); assert.equal(on()[3], '1'); go(null, 60); assert.ok(me.grounded && me.wait(ids[3]) > 0);
});

test('what is in the bag can be drunk once the belt is empty, also by someone who has rested their wings', () => {
  const spent = [], zone = { floor: () => 0 }, world = { zone, effects: quiet, sound() {}, deed() {}, deny() {}, say() {}, text() {}, spend: async (id) => { spent.push(id); } }, me = new Me(world), hero = newHero('Ann', { kind: 'human' }); hero.items = { heal: 2 }; me.become(hero);
  me.potions = 0; me.winded = false; me.hp = 5; assert.ok(me.useItem('heal')); assert.deepEqual(spent, ['heal']); assert.ok(me.hp > 5); assert.equal(me.count('heal'), 1);
});
