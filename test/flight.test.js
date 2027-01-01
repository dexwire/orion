// Nobody gets through a hill, whichever way they come through the air.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createLand } from '../src/world/land.js';
import { Me } from '../src/play/hero.js';
import { newHero } from '../src/rules/hero.js';

const quiet = new Proxy(() => quiet, { get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : quiet) });
test('flying, gliding and dashing into hills', () => {
  const zone = createLand('979300048'), world = { zone, effects: quiet, sound() {}, deed() {}, aim: () => null, aura: () => 0, petsNear: () => false, deny() {}, rumble() {}, shake() {}, say() {}, text() {}, powers: quiet, foes: quiet, fell() {}, target: () => null, camYaw: () => 0 };
  let deepest = 0, stuck = 0, runs = 0;
  for (const way of ['fly', 'glide', 'climb', 'dash']) for (let i = 0; i < 40; i++) {
    const me = new Me(world), hero = newHero('Ann', { kind: 'human' }); hero.owned = ['dex.mobility.quick-feet', 'dex.mobility.dash', 'dex.wings.fledgling', 'dex.wings.glide', 'dex.wings.flight']; me.become(hero); me.lose = () => {};
    const a = (i / 40) * Math.PI * 2, d = 60 + (i % 5) * 45, x = Math.cos(a) * d, z = Math.sin(a) * d, yaw = Math.atan2(-x, -z); me.place(x, zone.height(x, z) + 2.5, z, yaw); me.grounded = false;
    const held = way === 'climb' ? 'jump' : way === 'fly' ? 'none' : 'jump', input = { move: { x: 0, y: 1 }, look: { x: 0, y: 0 }, held: (k) => k === held, pressed: (k) => way === 'dash' && k === 'dash' };
    for (let t = 0; t < 240; t++) {
      if (way === 'fly' || way === 'climb') { me.gliding = me.flying = true; me.wind = 100; me.grounded = false; } if (way === 'fly' && t === 0) me.vy = 3; if (way === 'glide') me.wind = 0;
      me.update(1 / 30, input, yaw); deepest = Math.max(deepest, zone.height(me.x, me.z, me.y + 0.5) - me.y);
    }
    runs++; if (Math.hypot(me.x - x, me.z - z) < 1) stuck++; assert.ok(Number.isFinite(me.x + me.y + me.z));
  }
  assert.ok(deepest < 0.6, `at most this deep in the ground: ${deepest.toFixed(2)}`); assert.ok(stuck < runs / 4, `${stuck} of ${runs} did not get anywhere`);
});
